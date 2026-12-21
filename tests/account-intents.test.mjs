import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { test } from "node:test";

const { outputFiles: [bundle] } = await build({ entryPoints: ["src/index.ts"], external: ["node:crypto"], bundle: true, format: "esm", write: false, loader: { ".md": "text" } });
const { default: worker } = await import("data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64"));
const origin = "https://eds-fixture.invalid";
const hash = text => createHash("sha256").update(text).digest("hex");
const existing = "existing@example.invalid";
const fresh = "new@example.invalid";
function fixture(passwords = false) {
  const kv = new Map([["acct:e:" + hash("eds-acct-v1:" + existing), "ExistingAccount"]]);
  const writes = [], mail = [], credentials = new Map(), challenges = new Map(), budgets = new Map();
  const env = {
    PASSWORD_AUTH: passwords ? "1" : "0",
    ACCOUNT_OTP_KEY: "test key not used in production fixture 12345",
    CORE: { batch: async () => [], prepare(sql) { return {
      bind(...args) { this.args = args; return this; },
      async first() {
        if (sql.startsWith("INSERT INTO account_email_send_limits")) {
          const [eh,bucket,max]=this.args; const old=budgets.get(eh); const uses=old?.bucket===bucket?old.uses+1:1;
          if(uses>max)return null;budgets.set(eh,{bucket,uses});return {uses};
        }
        if (sql.startsWith("UPDATE account_email_challenges")) {
          const [hash,now,purpose,eh,check,max]=this.args; const c=challenges.get(purpose+":"+eh);
          if(!c||c.exp<=check||c.attempts>=max||c.used!==null)return null;
          c.attempts++; if(c.verifier===hash)c.used=now; return {used_at:c.used};
        }
        if (sql.startsWith("UPDATE account_credentials SET attempts=CASE")) {
          const [window,,account] = this.args; const c = credentials.get(account);
          if (!c || (c.window===window && c.attempts>=8)) return null;
          c.attempts=c.window===window ? c.attempts+1 : 1; c.window=window;
          return {...c};
        }
        if (sql.includes("SELECT changed_at FROM account_credentials")) return credentials.get(this.args[0]) ?? null;
        return null;
      },
      all: async () => ({ results: [] }),
      async run() {
        if (sql.startsWith("INSERT INTO account_email_challenges")) {
          const [purpose,eh,verifier,exp]=this.args;challenges.set(purpose+":"+eh,{verifier,exp,used:null,attempts:0});
          return {meta:{changes:1}};
        }
        if (sql.startsWith("INSERT INTO account_credentials")) {
          const [verifier,changed_at,acct] = this.args;
          credentials.set(acct,{verifier,changed_at,attempts:0,window:0});
        }
        if (sql.startsWith("UPDATE account_credentials SET attempts=0")) {
          const [acct,verifier] = this.args; const c=credentials.get(acct);
          if(c?.verifier===verifier)c.attempts=0;
        }
        writes.push([sql, this.args]); return { meta: { changes: 1 } };
      }
    }; } },
    VAULT: { get: async (k, kind) => kind === "json" && kv.has(k) ? JSON.parse(kv.get(k)) : kv.get(k) ?? null, put: async (k,v) => kv.set(k,v), delete: async k => kv.delete(k) },
    AUDIT: { put: async () => {} },
    EMAIL_PROVIDER: "resend", EMAIL_API_KEY: "synthetic-not-a-real-key", EMAIL_FROM: "fixture@example.invalid",
  };
  const req = (path, fields, requestOrigin = origin, cookie) => worker.fetch(new Request(origin+path, { ...(fields ? { method:"POST", body:new URLSearchParams(fields) } : {}), headers:{ ...(fields ? {origin:requestOrigin}:{}), ...(cookie ? {cookie}:{}) } }),env);
  return { kv, writes, mail, credentials, challenges, env, req, receive: async (_url, opts) => { const msg=JSON.parse(opts.body);mail.push(msg);return new Response("{}",{ status:200 }); } };
}
test("separate entry points have the right intent and never cache", async()=>{
  const x = fixture();
  for(const [p,title,other] of [["/account","Sign in","Create account"],["/account/create","Create account","Sign in"]]){
    const r=await x.req(p);assert.match(r.headers.get("cache-control"),/no-store/);
    const h=await r.text();assert.match(h,new RegExp("<h1[^>]*>"+title+"</h1>"));assert.ok(h.includes(">"+other+"</a>"));assert.match(h,/Report without an account/);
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

test("flagged password recovery requires its own email code, invalidates old sessions and preserves email access",async()=>{
  const x = fixture(true);
  const oldFetch=globalThis.fetch; globalThis.fetch=x.receive;
  const code=()=>x.mail.at(-1).text.match(/: (\d{6})/)[1];
  const pw="synthetic fixture words for Ed";
  const newer="a completely different synthetic phrase";
  try {
    const signIn=await (await x.req("/account")).text();
    assert.match(signIn,/autocomplete="current-password"/);assert.match(signIn,/Use an email code instead/);assert.match(signIn,/Forgot password/);assert.doesNotMatch(signIn,/aria-label="Main"|app\.js/);
    await x.req("/account",{action:"send",email:existing});const signinCode=code();
    const old=await x.req("/account",{action:"verify",email:existing,code:signinCode});
    const priorCookie=old.headers.get("set-cookie").split(";")[0];
    await x.req("/account/recover",{action:"send",email:existing});const recoveryCode=code();
    const wrongPurpose=await x.req("/account",{action:"verify",email:existing,code:recoveryCode});
    assert.equal(wrongPurpose.headers.has("set-cookie"),false);
    await new Promise(r=>setTimeout(r,5));
    const recovered=await x.req("/account/recover",{action:"verify",email:existing,code:recoveryCode,password:pw});
    assert.equal(recovered.status,303);
    assert.doesNotMatch(x.credentials.get("ExistingAccount").verifier,/synthetic fixture/);
    const revoked=await (await x.req("/account",null,origin,priorCookie)).text();
    assert.match(revoked,/<h1[^>]*>Sign in/);
    const auth=await x.req("/account",{action:"password",email:existing,password:pw});
    assert.equal(auth.status,303);
    const no=await x.req("/account",{action:"password",email:existing,password:newer});
    assert.equal(no.headers.has("set-cookie"),false);
    const replay=await x.req("/account/recover",{action:"verify",email:existing,code:recoveryCode,password:newer});
    assert.equal(replay.headers.has("set-cookie"),false);
  } finally {globalThis.fetch=oldFetch;}
});

test("each focused account page has a visible home link and contact and legal footer", async()=>{
  const x=fixture(true);
  for (const path of ["/account", "/account/create", "/account/recover", "/account/email"]) {
    const r=await x.req(path); assert.equal(r.status,200);
    const h=await r.text();
    assert.match(h, /<a class="auth-back" href="\/"[^>]*>[^<]*<span[^>]*>←<\/span> Back to Ed’s<\/a>/);
    const footer=h.match(/<footer class="auth-footer">([\s\S]+?)<\/footer>/)?.[1];
    assert.ok(footer);
    for (const part of ['href="/terms"', 'href="/privacy"', 'href="/consent"', 'Contact us', 'Global Panopticon LLC', 'mailto:hello@ethicaldatasource.com']) assert.ok(footer.includes(part),part);
    assert.match(h,/cursor:pointer/); assert.match(h,/a:focus-visible/);
  }
});

test("password sign-in stays enabled when deployment omits the redundant UI flag", async()=> {
  const x=fixture(true);
  delete x.env.PASSWORD_AUTH;
  assert.match(await (await x.req("/account")).text(), /autocomplete="current-password"/);
});
