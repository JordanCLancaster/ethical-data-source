import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { test } from "node:test";

const { outputFiles: [bundle] } = await build({ entryPoints: ["src/index.ts"], bundle: true, format: "esm", write: false, loader: { ".md": "text" } });
const { default: worker } = await import("data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64"));
const origin = "https://eds-fixture.invalid";
const hash = text => createHash("sha256").update(text).digest("hex");
const existing = "existing@example.invalid";
const fresh = "new@example.invalid";
function fixture() {
  const kv = new Map([["acct:e:" + hash("eds-acct-v1:" + existing), "ExistingAccount"]]);
  const writes = [], mail = [];
  const env = {
    CORE: { batch: async () => [], prepare(sql) { return { bind(...args) { this.args = args; return this; }, first: async () => null, all: async () => ({ results: [] }), async run() { writes.push([sql, this.args]); return { meta: { changes: 1 } }; } }; } },
    VAULT: { get: async (k, kind) => kind === "json" && kv.has(k) ? JSON.parse(kv.get(k)) : kv.get(k) ?? null, put: async (k,v) => kv.set(k,v), delete: async k => kv.delete(k) },
    AUDIT: { put: async () => {} },
    EMAIL_PROVIDER: "resend", EMAIL_API_KEY: "synthetic-not-a-real-key", EMAIL_FROM: "fixture@example.invalid",
  };
  const req = (path, fields, requestOrigin = origin) => worker.fetch(new Request(origin+path, { ...(fields ? { method:"POST", body:new URLSearchParams(fields), headers:{ origin: requestOrigin } } : {}) }),env);
  return { kv, writes, mail, req, receive: async (_url, opts) => { const msg=JSON.parse(opts.body);mail.push(msg);return new Response("{}",{ status:200 }); } };
}
test("separate entry points have the right intent and never cache", async()=>{
  const x = fixture();
  for(const [p,title,other] of [["/account","Sign in","Create account"],["/account/create","Create account","Sign in"]]){
    const r=await x.req(p);assert.match(r.headers.get("cache-control"),/no-store/);
    const h=await r.text();assert.match(h,new RegExp("<h1>"+title+"</h1>"));assert.ok(h.includes(">"+other+"</a>"));assert.match(h,/No account needed to read/);
  }
});
test("sign-in cannot create accounts; creation requires a dedicated code and affirmative consent",async()=>{
  const x = fixture();
  const oldFetch = globalThis.fetch;
  globalThis.fetch = x.receive;
  try {
    const notKnown=await x.req("/account",{action:"send",email:fresh});
    assert.match(await notKnown.text(),/If this address can be used to sign in/);
    assert.equal(x.mail.length,0);
    const draft=await x.req("/account/create",{action:"send",email:fresh});
    assert.match(await draft.text(),/Check your email/);
    assert.equal(x.mail.length,1);
    const newCode=x.mail[0].text.match(/: (\d{6})/)[1];
    for(const [p,extra] of [["/account",{age_ok:"1",consent_ok:"1"}],["/account/create",{}]]) {
      const r=await x.req(p,{action:"verify",email:fresh,code:newCode,...extra});assert.equal(r.headers.has("set-cookie"),false);
    }
    assert.equal(x.writes.length,0);
    const created=await x.req("/account/create",{action:"verify",email:fresh,code:newCode,age_ok:"1",consent_ok:"1"});
    assert.equal(created.status,303);assert.match(created.headers.get("set-cookie"),/HttpOnly; Secure; SameSite=Lax/);
    assert.equal(x.writes.length,1);
    assert.ok(x.kv.has("acct:e:"+hash("eds-acct-v1:"+fresh)));
    const replay=await x.req("/account/create",{action:"verify",email:fresh,code:newCode,age_ok:"1",consent_ok:"1"});
    assert.equal(replay.headers.has("set-cookie"),false);
    assert.equal(x.writes.length,1);
    await x.req("/account",{action:"send",email:existing});
    const oldCode=x.mail[1].text.match(/: (\d{6})/)[1];
    const signedIn=await x.req("/account",{action:"verify",email:existing,code:oldCode});
    assert.equal(signedIn.status,303);assert.match(signedIn.headers.get("set-cookie"),/eds_s=/);
    assert.equal(x.writes.length,1);
    assert.equal((await x.req("/account/create",{action:"send",email:"third@example.invalid"},"https://different.invalid")).status,403);
  } finally { globalThis.fetch=oldFetch; }
});
