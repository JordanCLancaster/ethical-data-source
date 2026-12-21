import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { build } from "esbuild";
import { Secret, TOTP } from "otpauth";
import { test } from "node:test";

const { outputFiles: [bundle] } = await build({ entryPoints:["src/index.ts"], external:["node:crypto"], bundle:true, format:"esm", write:false, loader:{".md":"text"} });
const { default: worker } = await import("data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64"));
const origin = "https://eds-fixture.invalid";
const email = "reader@example.invalid";
const oldPassword = "several old unrelated fixture words";
const newPassword = "several new unrelated fixture words";
const authCookie = res => res.headers.getSetCookie().find(s=>s.startsWith("eds_s="))?.split(";")[0];
const challengeCookie = res => res.headers.getSetCookie().find(s=>s.startsWith("__Host-eds_factor="))?.split(";")[0];
const sha = value => createHash("sha256").update(value).digest("hex");

function sqlite() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON");
  const api = {
    prepare(query) {
      return {
        values:[],
        bind(...values) { this.values=values; return this; },
        run() { return { success:true, meta:{changes:db.prepare(query).run(...this.values).changes} }; },
        first() { return db.prepare(query).get(...this.values) ?? null; },
        all() { return { results:db.prepare(query).all(...this.values) }; },
      };
    },
    async batch(statements) {
      db.exec("BEGIN");
      try { const r=statements.map(s=>s.run());db.exec("COMMIT");return r; }
      catch(e) {db.exec("ROLLBACK");throw e;}
    }
  };
  return { api, db };
}

test("signup, opt-in, old session revocation, password/email/reset gates and recovery lifecycle share real SQL", async () => {
  const { api, db } = sqlite();
  const kv = new Map(), mail=[];
  const env = {
    CORE:api,
    VAULT:{
      async get(key,format) { const v=kv.get(key); return v && format==="json"?JSON.parse(v):v??null; },
      async put(key,v) {kv.set(key,v);},
      async delete(key) {kv.delete(key);}
    },
    AUDIT:{async put(){}}, EMAIL_PROVIDER:"resend", EMAIL_API_KEY:"synthetic-local",
    EMAIL_FROM:"fixture@example.invalid", PASSWORD_AUTH:"1", ACCOUNT_OTP_KEY:randomBytes(32).toString("hex"),
    ACCOUNT_TOTP_ENROLL:"1", ACCOUNT_TOTP_KEY:randomBytes(32).toString("hex"),
  };
  const fetchOriginal = globalThis.fetch;
  globalThis.fetch = async (url, opts) => { assert.match(String(url),/^https:\/\/api\.resend\.com/);mail.push(JSON.parse(opts.body)); return new Response("{}"); };
  const request = (path, fields, cookie, source = origin) => worker.fetch(new Request(origin+path, {
    method:fields?"POST":"GET", headers:{ ...(fields?{origin:source}:{}), ...(cookie?{cookie}:{}) },
    ...(fields?{body:new URLSearchParams(fields)}:{})
  }),env);
  const emailCode = () => mail.at(-1).text.match(/: (\d{6})/)[1];
  const send = p => request(p,{action:"send",email});
  const pass = password => request("/account",{action:"password",email,password});
  const verify = (cookie,code,source=origin) => request("/account/verify",{code},cookie,source);
  const backToAccount = async (res) => { assert.equal(res.status,303);assert.equal(res.headers.get("location"),"/account");assert.ok(authCookie(res));return authCookie(res); };
  const pending = async (res) => {
    assert.equal(res.status,303);assert.equal(res.headers.get("location"),"/account/verify");assert.equal(authCookie(res),undefined);
    assert.match(res.headers.get("set-cookie"),/Secure; SameSite=Strict/);return challengeCookie(res);
  };
  try {
    await send("/account/create");
    const signup=await backToAccount(await request("/account/create",{action:"verify",email,code:emailCode(),password:oldPassword,age_ok:"1",consent_ok:"1"}));
    const other=await backToAccount(await pass(oldPassword));
    const setup=await request("/account/security",{action:"begin",password:oldPassword},signup);
    assert.match(setup.headers.get("cache-control"),/no-store/);
    const h=await setup.text(), id=h.match(/name="id" value="([a-f0-9]{32})"/)?.[1], seed=h.match(/<code[^>]*>([A-Z2-7]+)<\/code>/)?.[1];
    assert.ok(id && seed,"setup key and enrollment identifier shown");
    assert.match(h,/<svg[^>]*xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    const app=new TOTP({secret:Secret.fromBase32(seed)});
    const code=app.generate();
    const someoneElse=await request("/account/security",{action:"confirm",id,code},other);
    assert.match(await someoneElse.text(),/Check your authenticator code/);
    const enabled=await request("/account/security",{action:"confirm",id,code},signup);
    assert.match(enabled.headers.get("cache-control"),/no-store/);
    const codes=Array.from((await enabled.text()).matchAll(/<li><code>([a-f0-9-]{35})<\/code><\/li>/g),m=>m[1]);
    assert.equal(codes.length,8);
    const newSession=authCookie(enabled);
    assert.ok(newSession);
    for(const outdated of [signup,other]) assert.match(await (await request("/account",null,outdated)).text(),/<h1[^>]*>Sign in/);
    assert.match(await (await request("/account",null,newSession)).text(),/<h1>Your account/);
    const byPassword=await pending(await pass(oldPassword));
    const challenge=await request("/account/verify",null,byPassword);
    assert.match(challenge.headers.get("cache-control"),/no-store/);
    assert.match(await challenge.text(),/Two-step verification/);
    assert.equal((await verify(byPassword,codes[0],"https://another-site.invalid")).status,403);
    assert.equal(authCookie(await verify(byPassword,code)),undefined,"enrollment code cannot be replayed");
    await backToAccount(await verify(byPassword,codes[0]));
    assert.equal(authCookie(await verify(byPassword,codes[1])),undefined,"challenge is single-use");
    const unused=await pending(await pass(oldPassword));
    assert.equal(authCookie(await verify(unused,codes[0])),undefined,"recovery code cannot be reused");

    await send("/account/email");
    const byEmail=await pending(await request("/account/email",{action:"verify",email,code:emailCode()}));
    await backToAccount(await verify(byEmail,codes[1]));

    const acct=kv.get("acct:e:"+sha("eds-acct-v1:"+email));
    const readVerifier=()=>db.prepare("SELECT verifier FROM account_credentials WHERE account_id=?").get(acct).verifier;
    const previous=readVerifier();
    await send("/account/recover");
    const reset=await pending(await request("/account/recover",{action:"verify",email,code:emailCode(),password:newPassword}));
    assert.equal(readVerifier()===previous,true,"email code alone did not change the password");
    await backToAccount(await verify(reset,codes[2]));
    assert.equal(readVerifier()!==previous,true,"the second factor authorizes the password change");
    assert.equal(authCookie(await pass(oldPassword)),undefined);
    const after=await pending(await pass(newPassword));
    const afterSession=await backToAccount(await verify(after,codes[3]));
    const disableKey=env.ACCOUNT_TOTP_KEY;
    env.ACCOUNT_TOTP_KEY=undefined;
    assert.equal((await pass(newPassword)).status,503,"missing encryption secret never skips an enrolled factor");
    env.ACCOUNT_TOTP_KEY=disableKey;
    env.ACCOUNT_TOTP_ENROLL="0";
    await pending(await pass(newPassword));
    const removed=await backToAccount(await request("/account/security",{action:"remove",password:newPassword,code:codes[4]},afterSession));
    assert.match(await (await request("/account",null,afterSession)).text(),/<h1[^>]*>Sign in/);
    assert.match(await (await request("/account",null,removed)).text(),/<h1>Your account/);
    await backToAccount(await pass(newPassword));
    assert.equal((await request("/report")).status,200,"anonymous reporting stays available");
  } finally { globalThis.fetch=fetchOriginal;db.close(); }
});
