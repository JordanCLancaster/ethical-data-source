import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
// Wrangler's checked-in dependency lock supplies this bundler; no Cloudflare process is started.
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const { outputFiles: [bundle] } = await build({
  absWorkingDir: root, entryPoints: ["src/index.ts"], bundle: true, format: "esm",
  loader: { ".md": "text" }, write: false,
});
const { default: worker } = await import("data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64"));
const topic = JSON.parse(readFileSync(new URL("../src/topics.json", import.meta.url), "utf8"))
  .find((t) => t.l === "appliances" && !t.f?.includes("emergency")).t;
const topicUrl = "/t/" + topic;
const origin = "https://eds-fixture.invalid";
const field = "save_to_account";
const sessionCookie = "eds_s=FixtureSession";
const keyFor = (token) => "sess:" + createHash("sha256").update(token).digest("hex");
const secondCookie = "eds_s=SecondFixtureSession";
const sessions = new Map([[keyFor("FixtureSession"), "fixture-account"], [keyFor("SecondFixtureSession"), "fixture-second"]]);

function fixture({ duplicate = false, human = false, sums = {} } = {}) {
  const writes = [], raw = [], audit = [], sessionReads = [];
  const preferences = new Map();
  const accounts = new Set(sessions.values());
  const env = {
    ...(human ? { TURNSTILE_SITE_KEY: "fixture-site", TURNSTILE_SECRET_KEY: "fixture-secret" } : {}),
    CORE: {
      prepare(sql) {
        return {
          args: [],
          bind(...args) { this.args = args; return this; },
          async run() {
            if (sql.startsWith("INSERT INTO account_report_preferences")) {
              const [choice, account] = this.args;
              if (!accounts.has(account)) return { meta: { changes: 0 } };
              preferences.set(account, choice);
            }
            if (sql.startsWith("INSERT OR IGNORE INTO account_reports") && !accounts.has(this.args[1])) return { meta: { changes: 0 } };
            writes.push({ sql, args: this.args });
            return { success: true, meta: { changes: 1 } };
          },
          async first() {
            if (sql.startsWith("SELECT COALESCE(p.save_by_default")) {
              const [account] = this.args;
              return accounts.has(account) ? { save_by_default: preferences.get(account) ?? 1 } : null;
            }
            return sql === "SELECT COUNT(*) AS n FROM topics" ? { n: 1 } : null;
          },
          async all() {
            return { results: duplicate && sql.startsWith("SELECT topic,title FROM topics_fts")
              ? [{ topic, title: "Fixture topic" }] : [] };
          },
        };
      },
      async batch(statements) { return statements.map(() => ({ success: true })); },
    },
    VAULT: {
      async get(key) {
        if (key.startsWith("mig:")) return "done";
        if (key.startsWith("sum:t:")) return sums[key.slice(6)] ?? null;
        if (key.startsWith("sess:")) {
          sessionReads.push(key);
          return sessions.has(key) ? { acct: sessions.get(key), at: Date.now() } : null;
        }
        return null;
      },
      async put() { throw Error("unexpected persistent KV write in fixture"); },
    },
    RAW: { async put(k, v) { raw.push(JSON.parse(v)); } },
    AUDIT: { async put(k, v) { audit.push(JSON.parse(v)); } },
  };
  const fetch = (path, data, cookie, requestOrigin = origin) => worker.fetch(new Request(origin + path, {
    method: data ? "POST" : "GET",
    headers: { ...(cookie ? { cookie } : {}), ...(data && requestOrigin ? { origin: requestOrigin } : {}) },
    body: data,
  }), env);
  return {
    fetch, raw, audit, sessionReads, preferences, writes,
    links: () => writes.filter((entry) => entry.sql.startsWith("INSERT OR IGNORE INTO account_reports")),
  };
}

const generic = (attrs = {}) => new URLSearchParams({
  topic, outcome: "fine", story: "A fixture report.", age_ok: "1", consent_ok: "1", ...attrs,
});
function checkbox(html, name) {
  return (html.match(/<input\b[^>]*>/g) || []).find((tag) => tag.includes('type="checkbox"') && tag.includes('name="' + name + '"'));
}
function hidden(html, name) {
  return (html.match(/<input\b[^>]*>/g) || []).find((tag) => tag.includes('type="hidden"') && tag.includes('name="' + name + '"'));
}
/** Submit the second screen as a browser would, from its actual hidden fields. */
function confirmationFields(html) {
  const form = new URLSearchParams();
  for (const input of html.matchAll(/<input\b[^>]*>/g)) {
    if (!input[0].includes('type="hidden"')) continue;
    const name = input[0].match(/\bname="([^"]+)"/)?.[1];
    const value = input[0].match(/\bvalue="([^"]*)"/)?.[1];
    if (name && value !== undefined) form.append(name, value);
  }
  return form;
}
function privateResponse(response) {
  assert.equal(response.headers.get("cache-control"), "private, no-store");
}

test("both contribution pages default signed-in profiles on and omit saving while signed out", async () => {
  for (const path of ["/report", topicUrl]) {
    const fake = fixture();
    for (const cookie of [undefined, "eds_s=InvalidSession", sessionCookie]) {
      const response = await fake.fetch(path, null, cookie);
      assert.equal(response.status, 200);
      privateResponse(response);
      const html = await response.text(), input = checkbox(html, field);
      if (cookie === sessionCookie) {
        assert.ok(input);
        assert.match(input, /\bchecked\b/);
        assert.doesNotMatch(input, /\brequired\b/);
        assert.match(html, /privately links it to your profile.*does not change what appears in public summaries/);
      } else {
        assert.equal(input, undefined);
      }
    }
    assert.equal(fake.raw.length, 0);
  }
});

test("full report requires explicit opt-in plus a live session, independent of research consent", async () => {
  const cases = [
    [sessionCookie, undefined, false, "isn't linked"], [sessionCookie, "on", false, "isn't linked"],
    [undefined, "1", false, "wasn't added to an account"], [sessionCookie, "1", true, "saved privately"],
    ["eds_s=InvalidSession", "1", false, "wasn't added to an account"],
  ];
  for (const [cookie, choice, link, receipt] of cases) {
    const fake = fixture(), form = generic({ research_ok: "1" });
    if (choice !== undefined) form.set(field, choice);
    const res = await fake.fetch("/report", form, cookie);
    assert.equal(res.status, 200);
    privateResponse(res);
    const html = await res.text();
    assert.ok(html.includes(receipt));
    assert.match(html, /private code/i);
    assert.equal(fake.raw.length, 1);
    assert.equal(fake.raw[0].research_ok, true);
    assert.equal(fake.audit[0].consent_ok, true);
    assert.equal(fake.raw[0].account_id, undefined);
    assert.equal(fake.links().length, Number(link));
    if (link) assert.deepEqual(fake.links()[0].args, [fake.raw[0].report_id, "fixture-account"]);
    if (choice === undefined) assert.equal(fake.sessionReads.length, 0);
  }
  const invalid = fixture(), incomplete = generic({ [field]: "1" });
  incomplete.delete("consent_ok");
  assert.equal((await invalid.fetch("/report", incomplete, sessionCookie)).status, 400);
  assert.equal(invalid.raw.length, 0);
  assert.equal(invalid.links().length, 0);
});

test("new-topic duplicate check preserves a chosen link and independent research preference only on confirmation", async () => {
  for (const link of [true, false]) {
    const fake = fixture({ duplicate: true });
    const form = generic({ lane: "other", new_title: "Fixture duplicate", research_ok: "1" });
    form.delete("topic");
    if (link) form.set(field, "1");
    const preview = await fake.fetch("/report", form, sessionCookie);
    const html = await preview.text();
    privateResponse(preview);
    assert.match(html, /Before we add a new topic/);
    assert.equal(Boolean(hidden(html, field)), link);
    assert.ok(hidden(html, "research_ok"));
    assert.equal(fake.raw.length, 0);
    assert.equal(fake.links().length, 0);
    const next = confirmationFields(html);
    next.set("confirm_new", "1"); // The explicit submit button, not a hidden choice.
    const result = await fake.fetch("/report", next, sessionCookie);
    assert.equal(result.status, 200);
    assert.equal(fake.raw[0].research_ok, true);
    assert.equal(fake.links().length, Number(link));
  }
});

test("topic survey carries opt-in through answer review and needs both a current session and affirmative choice", async () => {
  for (const [choice, cookie, link] of [[false, sessionCookie, false], [true, sessionCookie, true], [true, "eds_s=InvalidSession", false]]) {
    const fake = fixture();
    const { steps } = await (await fake.fetch("/api/ed/questions?topic=" + encodeURIComponent(topic))).json();
    const form = new URLSearchParams({ mode: "now", age_ok: "1", consent_ok: "1", release_ok: "1", t0: String(Date.now() - 1000), ms: "1" });
    for (const { name, opts } of steps) if (name.startsWith("a_")) form.set(name, opts[0][0]);
    if (choice) form.set(field, "1");
    const review = await fake.fetch(topicUrl, form, cookie);
    const html = await review.text();
    privateResponse(review);
    assert.match(html, /Check your answers/);
    assert.equal(Boolean(hidden(html, field)), choice);
    assert.equal(fake.raw.length, 0);
    assert.equal(fake.links().length, 0);
    const result = await fake.fetch(topicUrl, confirmationFields(html), cookie);
    assert.equal(result.status, 200);
    const receipt = await result.text();
    privateResponse(result);
    assert.match(receipt, /private code/i);
    assert.ok(receipt.includes(link ? "saved privately" : choice ? "wasn't added to an account" : "isn't linked"));
    assert.equal(fake.raw.length, 1);
    assert.equal(fake.links().length, Number(link));
  }
});

test("profile preference is persistent, scoped to the account, and does not change existing links", async () => {
  const fake = fixture();
  await fake.fetch("/report", generic({ [field]: "1" }), sessionCookie);
  assert.equal(fake.links().length, 1);
  const off = new URLSearchParams({ action: "report_preference", account_id: "fixture-second" });
  assert.equal((await fake.fetch("/account", off, sessionCookie, "https://elsewhere.invalid")).status, 403);
  assert.equal((await fake.fetch("/account", off, sessionCookie, "")).status, 403);
  await fake.fetch("/account", off);
  assert.equal(fake.preferences.size, 0);
  const saved = await fake.fetch("/account", off, sessionCookie);
  assert.match(await saved.text(), /Preference saved/);
  assert.equal(fake.preferences.get("fixture-account"), 0);
  assert.equal(fake.preferences.has("fixture-second"), false);
  assert.equal(fake.links().length, 1);
  for (const path of ["/report", topicUrl]) {
    const first = checkbox(await (await fake.fetch(path, null, sessionCookie)).text(), field);
    const second = checkbox(await (await fake.fetch(path, null, secondCookie)).text(), field);
    assert.ok(first && second);
    assert.doesNotMatch(first, /\bchecked\b/);
    assert.match(second, /\bchecked\b/);
  }
  // An individual choice overrides the saved default in either direction.
  await fake.fetch("/report", generic({ [field]: "1" }), sessionCookie);
  await fake.fetch("/report", generic(), secondCookie);
  assert.equal(fake.links().length, 2);
  const on = new URLSearchParams({ action: "report_preference", save_by_default: "1" });
  await fake.fetch("/account", on, sessionCookie);
  assert.equal(fake.preferences.get("fixture-account"), 1);
  const defaultReport = checkbox(await (await fake.fetch("/report", null, sessionCookie)).text(), field);
  const unlinkedReport = checkbox(await (await fake.fetch("/report?anonymous=1", null, sessionCookie)).text(), field);
  assert.match(defaultReport, /\bchecked\b/);
  assert.doesNotMatch(unlinkedReport, /\bchecked\b/);
});

test("suggested-topic switch restores the draft and waits for a separately verified final Send", async (t) => {
  const fake = fixture({ duplicate: true, human: true });
  const verification = t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
    return Response.json({ success: true });
  });
  const form = generic({ lane: "appliances", new_title: "Fixture-only title", story: "A private draft.", difference: "A private note.", found: "friend", research_ok: "1", "cf-turnstile-response": "mock-initial-token" });
  form.delete("topic");
  const preview = await fake.fetch("/report", form, sessionCookie);
  const previewHtml = await preview.text();
  assert.match(previewHtml, /name="use_existing_topic"/);
  assert.doesNotMatch(previewHtml, /href="[^"]*A private draft/);
  const switchForm = confirmationFields(previewHtml);
  assert.ok(switchForm.has("hv"));
  switchForm.set("use_existing_topic", topic);
  const switchResponse = await fake.fetch("/report", switchForm, sessionCookie);
  assert.equal(switchResponse.status, 200);
  assert.equal(switchResponse.headers.has("location"), false);
  privateResponse(switchResponse);
  const html = await switchResponse.text();
  assert.match(html, /Review your answers for this topic/);
  assert.match(html, /name="story" maxlength="8000">A private draft\.<\/textarea>/);
  assert.match(html, /name="difference" maxlength="2000">A private note\.<\/textarea>/);
  assert.match(html, /name="outcome" value="fine"[^>]* checked/);
  assert.match(html, /value="friend" selected/);
  for (const consent of ["age_ok", "consent_ok", "research_ok"]) assert.match(checkbox(html, consent), /\bchecked\b/);
  assert.doesNotMatch(checkbox(html, field), /\bchecked\b/); // Off survives even when the profile default is on.
  assert.match(html, /class="cf-turnstile"/);
  assert.match(html, />Send my report</);
  assert.equal(hidden(html, "hv"), undefined);
  assert.equal(fake.raw.length, 0);
  assert.equal(fake.audit.length, 0);
  assert.equal(fake.links().length, 0);
  assert.equal(fake.writes.some((entry) => /INSERT INTO (?:reports|topic_candidates)/.test(entry.sql)), false);
  assert.equal(verification.mock.callCount(), 1);
  const final = confirmationFields(html);
  for (const key of ["story", "difference", "found", "outcome", "age_ok", "consent_ok", "research_ok"]) final.set(key, form.get(key));
  const notVerified = await fake.fetch("/report", final, sessionCookie);
  assert.match(await notVerified.text(), /human|verify|check/i);
  assert.equal(fake.raw.length, 0);
  final.set("cf-turnstile-response", "mock-fresh-token");
  const res = await fake.fetch("/report", final, sessionCookie);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /isn't linked/);
  assert.equal(verification.mock.callCount(), 2);
  assert.equal(fake.raw.length, 1);
  assert.equal(fake.raw[0].topic, topic);
  assert.equal(fake.raw[0].story, "A private draft.");
  assert.equal(fake.raw[0].research_ok, true);
  assert.equal(fake.links().length, 0);
});


test("sparse topic explains the unknown before questions and offers a report without sign-in", async () => {
  const f = fixture({ sums: { [topic]: { n: 7, o: { fine: 7 } } } });
  const response = await f.fetch(topicUrl);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-robots-tag"), "noindex, follow");
  const html = await response.text();
  assert.ok(html.indexOf('id="topic-evidence"') >= 0 && html.indexOf('id="topic-evidence"') < html.indexOf('id="qform"'));
  assert.match(html, /Not enough reports yet to show a summary/);
  assert.match(html, /not a random sample/);
  assert.match(html, /Bookmark this topic page/);
  assert.match(html, /href="#survey">Answer the questions/);
  assert.ok(html.includes('/report?topic=' + encodeURIComponent(topic) + '">Write a full report'));
  const structured = html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)?.[1];
  assert.ok(structured);
  assert.equal(JSON.parse(structured).mainEntity, undefined);
  const teaser = await (await f.fetch(topicUrl + "?view=teaser")).text();
  assert.match(teaser, /Not enough reports yet to show even a short version/);
  assert.doesNotMatch(teaser, /most commonly reported outcome/);
  assert.equal(f.raw.length, 0);
});

test("existing public records are visible ahead of the survey and still make a sparse topic indexable", async () => {
  const records = JSON.parse(readFileSync(new URL("../src/public-records.json", import.meta.url), "utf8"));
  const allTopics = JSON.parse(readFileSync(new URL("../src/topics.json", import.meta.url), "utf8"));
  const entry = records.find((r) => allTopics.some((t) => t.t === r.topics[0]));
  assert.ok(entry);
  const publicTopic = entry.topics[0];
  const f = fixture();
  const response = await f.fetch("/t/" + publicTopic);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-robots-tag"), null);
  const html = await response.text();
  assert.ok(html.indexOf(">Public records<") >= 0 && html.indexOf(">Public records<") < html.indexOf('id="topic-evidence"'));
  assert.ok(html.includes("From government and published sources, not from our reporters."));
  assert.ok(html.includes(entry.source));
  assert.match(html, /Not enough reports yet to show a summary/);
  const sitemap = await (await f.fetch("/sitemap.xml")).text();
  assert.ok(sitemap.includes("/t/" + publicTopic + "</loc>"));
  assert.equal(f.raw.length, 0);
});

test("short summary stays optional and its most-common wording is not a majority claim", async () => {
  const f = fixture({ sums: { [topic]: { n: 10, o: { fine: 4, vet: 3, worse: 3 } } } });
  const response = await f.fetch(topicUrl);
  assert.equal(response.headers.get("x-robots-tag"), null);
  const html = await response.text();
  assert.match(html, /Read the short version/);
  assert.doesNotMatch(html, /most commonly reported outcome was/);
  const teasePage = await f.fetch(topicUrl + "?view=teaser");
  assert.equal(teasePage.headers.get("x-robots-tag"), "noindex");
  assert.match(await teasePage.text(), /The most commonly reported outcome was/);
  assert.equal(f.raw.length, 0);
});

test("pilot guide is readable without an account and keeps sparse topic and report routes separate", async () => {
  const f = fixture();
  const path = "/guides/washer-odors-and-battery-aging";
  const response = await f.fetch(path);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-robots-tag"), null);
  const guide = await response.text();
  for (const name of ["Whirlpool:", "Apple Support:", "Nissan:"]) assert.ok(guide.includes(name));
  assert.equal((guide.match(/What we don't know yet:/g) || []).length, 3);
  const linkedTopics = [...guide.matchAll(/href="\/t\/([^"]+)">Open the topic/g)].map((m) => m[1]);
  assert.equal(linkedTopics.length, 3);
  const sitemap = await (await f.fetch("/sitemap.xml")).text();
  assert.ok(sitemap.includes(path + "</loc>"));
  for (const slug of linkedTopics) {
    assert.ok((await f.fetch("/t/" + slug)).ok);
    assert.equal((await f.fetch("/t/" + slug)).headers.get("x-robots-tag"), "noindex, follow");
    assert.ok(!sitemap.includes("/t/" + slug + "</loc>"));
    const reportUrl = "/report?topic=" + encodeURIComponent(slug);
    assert.ok(guide.includes(reportUrl + '">Report what happened'));
    const report = await (await f.fetch(reportUrl)).text();
    assert.match(report, /name="consent_ok"/);
    assert.equal(checkbox(report, field), undefined);
  }
  assert.ok((await (await f.fetch("/guides")).text()).includes(path));
  assert.equal(f.raw.length, 0);
});

function copiedPublicUrl(html) {
  const controls = html.match(/<div class="topic-share" data-topic-share>[\s\S]*?<\/div>/)?.[0];
  assert.ok(controls);
  assert.match(controls, /Copy topic link/);
  assert.match(controls, /Show public topic link/);
  assert.match(controls, /readonly/);
  return controls.match(/value="([^"]+)"/)?.[1];
}

test("public sharing uses one canonical URL and does not include query strings, signed-in state or private receipt codes", async () => {
  const f = fixture();
  const expected = "https://ethicaldatasource.com" + topicUrl;
  const topicPage = await f.fetch(topicUrl + "?draft=private-fixture&ref=private-referral", null, sessionCookie);
  const html = await topicPage.text();
  assert.equal(copiedPublicUrl(html), expected);
  assert.match(html, /Bookmark this topic page/);
  assert.equal(topicPage.headers.get("x-robots-tag"), "noindex, follow");
  const receipt = await f.fetch("/report", generic(), sessionCookie);
  const receiptPage = await receipt.text();
  assert.match(receiptPage, /private code/i);
  assert.equal(copiedPublicUrl(receiptPage), expected);
  assert.notEqual(copiedPublicUrl(receiptPage), receiptPage.match(/<div class="code">([^<]+)/)?.[1]);
  const pending = await f.fetch("/report", new URLSearchParams({lane:"other", new_title:"Fixture topic", outcome:"fine", story:"Fixture", age_ok:"1", consent_ok:"1"}));
  assert.doesNotMatch(await pending.text(), /data-copy-topic/);
});

test("research information is separate from checked papers and offers only the existing public contact", async () => {
  const f = fixture();
  const response = await f.fetch("/research-access");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Public summaries are free/);
  assert.match(html, /separately opted in/);
  assert.match(html, /No dataset is offered here/);
  assert.match(html, /mailto:hello@ethicaldatasource\.com\?subject=Research%20access/);
  assert.doesNotMatch(html, /<form\b/);
  assert.equal((await f.fetch("/research")).status, 302);
  assert.ok((await (await f.fetch(topicUrl)).text()).includes('href="/research-access"'));
  assert.equal(f.raw.length, 0);
});

test("Field Guide is limited to homepage and topic landings without changing navigation or starting a report", async () => {
  const f = fixture();
  const home = await (await f.fetch("/")).text();
  assert.match(home, /class="field-guide field-home"/);
  assert.equal((home.match(/role="search"/g) || []).length, 1);
  assert.match(home, /Questions to start with/);
  assert.match(home, /Browse categories/);
  assert.match(home, /href="\/guides"/);
  assert.match(home, /data-font="lx"/);
  const urgent = await f.fetch("/t/appliances/phone/swollen-battery");
  const html = await urgent.text();
  assert.match(html, /class="field-guide field-topic"/);
  assert.equal(urgent.headers.get("x-robots-tag"), "noindex, follow");
  const positions = ['aria-label="Emergency help"', 'id="topic-evidence"', 'aria-label="Contribute or share"', 'id="survey"', 'id="qform"'].map((token) => html.indexOf(token));
  assert.ok(positions.every((position, i) => position >= 0 && (!i || position > positions[i-1])));
  assert.ok(copiedPublicUrl(html).endsWith("/t/appliances/phone/swollen-battery"));
  const article = await (await f.fetch("/research-access")).text();
  assert.doesNotMatch(article, /<body class="field-guide/);
  const report = await (await f.fetch("/report")).text();
  assert.doesNotMatch(report, /<body class="field-guide/);
  assert.equal(f.raw.length, 0);
  assert.equal(f.audit.length, 0);
});

test("dog-grape landing gives the cited urgent action before outcomes without changing contact links", async () => {
  const f = fixture();
  const grape = await (await f.fetch("/t/pets/dogs/single-grape")).text();
  const safety = grape.indexOf("Grapes can be toxic to dogs.");
  assert.ok(safety > 0 && safety < grape.indexOf('id="topic-evidence"'));
  assert.match(grape, /contact a veterinarian or animal poison control now/);
  assert.match(grape, /Source: ASPCA Poison Control/);
  assert.ok(grape.includes('href="tel:+18884264435"'));
  assert.ok(grape.includes('href="tel:+18557647661"'));
  const another = await (await f.fetch("/t/pets/dogs/ibuprofen")).text();
  assert.doesNotMatch(another, /Grapes can be toxic to dogs/);
});
