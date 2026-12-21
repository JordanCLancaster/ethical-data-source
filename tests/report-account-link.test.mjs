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
const sessionKey = "sess:" + createHash("sha256").update("FixtureSession").digest("hex");

function fixture({ duplicate = false } = {}) {
  const writes = [], raw = [], audit = [], sessionReads = [];
  const env = {
    CORE: {
      prepare(sql) {
        return {
          args: [],
          bind(...args) { this.args = args; return this; },
          async run() { writes.push({ sql, args: this.args }); return { success: true }; },
          async first() {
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
        if (key.startsWith("sess:")) {
          sessionReads.push(key);
          return key === sessionKey ? { acct: "fixture-account", at: Date.now() } : null;
        }
        return null;
      },
      async put() { throw Error("unexpected persistent KV write in fixture"); },
    },
    RAW: { async put(k, v) { raw.push(JSON.parse(v)); } },
    AUDIT: { async put(k, v) { audit.push(JSON.parse(v)); } },
  };
  const fetch = (path, data, cookie) => worker.fetch(new Request(origin + path, {
    method: data ? "POST" : "GET",
    headers: cookie ? { cookie } : undefined,
    body: data,
  }), env);
  return {
    fetch, raw, audit, sessionReads,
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

test("both contribution pages show an unchecked opt-in only for a valid session", async () => {
  for (const path of ["/report", topicUrl]) {
    const fake = fixture();
    for (const cookie of [undefined, "eds_s=InvalidSession", sessionCookie]) {
      const response = await fake.fetch(path, null, cookie);
      assert.equal(response.status, 200);
      privateResponse(response);
      const html = await response.text(), input = checkbox(html, field);
      if (cookie === sessionCookie) {
        assert.ok(input);
        assert.doesNotMatch(input, /\b(?:checked|required)\b/);
        assert.match(html, /private link.*Public summaries never show your account or individual report/);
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
    if (link) assert.deepEqual(fake.links()[0].args, ["fixture-account", fake.raw[0].report_id]);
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
    const result = await fake.fetch("/report", confirmationFields(html), sessionCookie);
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
