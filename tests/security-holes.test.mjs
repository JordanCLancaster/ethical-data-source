// The holes found and closed in the security review of 26 Dec 2026. Each test fails on the code as it was before.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { build } from "esbuild";

const bundle = async (entry) => {
  const { outputFiles: [f] } = await build({ entryPoints: [entry], external: ["node:crypto"], bundle: true, format: "esm", loader: { ".md": "text" }, write: false });
  return import("data:text/javascript;base64," + Buffer.from(f.contents).toString("base64"));
};
const { clientKey, capBody } = await bundle("src/guard.ts");
const { default: worker } = await bundle("src/index.ts");
const origin = "https://ethicaldatasource.com", topic = "pets/dogs/raisins";
const sha = (s) => createHash("sha256").update(s).digest("hex");
const known = "known@example.invalid", stranger = "stranger@example.invalid";

const db = new DatabaseSync(":memory:"), kv = new Map(), limited = [], late = [];
const stmt = (sql, b = []) => ({ bind: (...x) => stmt(sql, x), first: async () => db.prepare(sql).get(...b) ?? null, all: async () => ({ results: db.prepare(sql).all(...b) }), run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...b).changes) } }) });
const bucket = { put: async () => {}, get: async () => null, delete: async () => {}, list: async () => ({ objects: [] }) };
let checks = { hold: false, down: false };
const env = {
  CORE: { prepare: (s) => stmt(s), batch: async (l) => { const o = []; for (const s of l) o.push(await s.run()); return o; } },
  VAULT: { get: async (k, t) => { const v = k.startsWith("mig:") ? "done" : kv.get(k) ?? null; return v && t === "json" ? JSON.parse(v) : v; }, put: async (k, v) => { kv.set(k, v); }, delete: async (k) => { kv.delete(k); }, list: async () => ({ keys: [], list_complete: true }) },
  RAW: bucket, AUDIT: bucket, ACCOUNT_OTP_KEY: "k".repeat(40), EMAIL_PROVIDER: "resend", EMAIL_API_KEY: "test", EMAIL_FROM: "a@example.invalid",
  TURNSTILE_SITE_KEY: "site", TURNSTILE_SECRET_KEY: "secret",
  RL_WRITE: { limit: async ({ key }) => { limited.push(key); return { success: true }; } },
  PRIVATE: {
    evaluateRestrictedTopic: async () => { if (checks.down) throw Error("down"); return { restricted: false, publicSummary: true }; },
    checkSubmissionIntegrity: async () => { if (checks.down) throw Error("down"); return { weight: 1, flags: [], hold: checks.hold }; },
  },
};
const ctx = { waitUntil: (p) => late.push(p) };
const send = (path, form, headers = {}) => worker.fetch(new Request(origin + path, form ? { method: "POST", headers: { origin, ...headers }, body: new URLSearchParams(form) } : { headers }), env, ctx);
await send("/pets");
db.prepare("INSERT INTO accounts VALUES ('Aknown',?,'2026-12')").run(sha("eds-acct-v1:" + known));
kv.set("acct:e:" + sha("eds-acct-v1:" + known), "Aknown");
const reports = () => db.prepare("SELECT status FROM reports ORDER BY rowid").all().map((r) => r.status);
const turnstile = (t) => t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
const report = { topic, outcome: "fine", age_ok: "1", consent_ok: "1", story: "It was fine." };

test("a rate limit follows the whole IPv6 network, not one of its addresses", async () => {
  const key = (ip) => clientKey(new Request(origin, { headers: ip ? { "cf-connecting-ip": ip } : {} }));
  assert.equal(key("2001:db8:1:2:aaaa::1"), key("2001:DB8:0001:2:bbbb:cccc:dddd:eeee"));
  assert.notEqual(key("2001:db8:1:2::1"), key("2001:db8:1:3::1"));
  assert.equal(key("2001:db8::5"), "2001:db8:0:0::/64");
  assert.equal(key("192.0.2.7"), "192.0.2.7"); assert.equal(key(""), "unknown");
  await send("/my", { code: "x" }, { "cf-connecting-ip": "2001:db8:1:2::1" }); await send("/my", { code: "x" }, { "cf-connecting-ip": "2001:db8:1:2::2" });
  assert.equal(new Set(limited.slice(-2)).size, 1);
});

test("an oversized body is refused, with or without a stated length", async () => {
  assert.equal((await send("/feedback", { text: "x".repeat(300_000) })).status, 413);
  const post = (n, headers = {}) => new Request(origin, { method: "POST", headers, body: "x".repeat(n) });
  assert.equal(await capBody(post(5, { "content-length": "999999999" })), null);
  assert.equal(await capBody(post(50), 10), null);
  assert.equal(await (await capBody(post(10), 10)).text(), "x".repeat(10));
});

test("a broken or odd address is a missing page, not a crash", async () => {
  for (const p of ["/t/%zz", "/t/constructor", "/t/__proto__"]) assert.equal((await send(p)).status, 404, p);
});

test("account pages never tell a stranger whether an address has an account", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Promise(() => {})); // an email service that never answers
  const text = async (path, email, f) => (await (await send(path, { email, ...f })).text()).replaceAll(email, "EMAIL");
  for (const path of ["/account/recover", "/account/create", "/account/email"]) for (const f of [
    { action: "send" }, { action: "verify", code: "123456", password: "short", age_ok: "1", consent_ok: "1" },
    { action: "verify", code: "123456", password: "long enough to be a password", age_ok: "1", consent_ok: "1" }])
    assert.equal(await text(path, known, f), await text(path, stranger, f), `${path} ${f.action}`);
  assert.ok(late.length >= 2, "the email goes out after the page has answered");
});

test("one solved person check saves one report", async (t) => {
  turnstile(t);
  const before = reports().length;
  // A rushed set of answers gets the review page, which carries the pass.
  const form = { short: "1", mode: "done", outcome: "fine", age_ok: "1", consent_ok: "1", release_ok: "1", t0: String(Date.now() - 500), ms: "400", "cf-turnstile-response": "t" };
  const hv = (await (await send("/t/" + topic, form)).text()).match(/name="hv" value="([^"]+)"/)?.[1];
  assert.ok(hv); assert.equal(reports().length, before);
  delete form["cf-turnstile-response"];
  await send("/t/" + topic, { ...form, hv, checked: "1" });
  assert.equal(reports().length, before + 1);
  assert.match(await (await send("/t/" + topic, { ...form, hv, checked: "1" })).text(), /Nothing was saved/);
  assert.match(await (await send("/report", { ...report, hv })).text(), /Nothing was saved/);
  assert.equal(reports().length, before + 1);
});

test("the written report form gets the same fraud checks, and a report nobody could check waits for a person", async (t) => {
  turnstile(t);
  const last = async () => { await send("/report", { ...report, "cf-turnstile-response": "t" }); return reports().at(-1); };
  assert.equal(await last(), "live");
  checks = { hold: true, down: false }; assert.equal(await last(), "held");
  checks = { hold: false, down: true }; assert.equal(await last(), "held");
  checks = { hold: false, down: false };
});

test("sign-ins stop working once the account is erased", async () => {
  kv.set("sess:" + sha("TOKEN"), JSON.stringify({ acct: "Aknown", at: Date.now() }));
  const page = async () => (await send("/account", null, { cookie: "eds_s=TOKEN" })).text();
  assert.match(await page(), /Your account/);
  db.prepare("DELETE FROM accounts WHERE account_id='Aknown'").run();
  assert.doesNotMatch(await page(), /Your account/);
});

test("a search with contact details in it is not kept", async () => {
  await send("/search?q=zzqx+586-555-0142"); await send("/search?q=zzqx+wibble");
  assert.deepEqual(db.prepare("SELECT phrase_norm FROM search_misses").all().map((r) => r.phrase_norm), ["zzqx wibble"]);
});
