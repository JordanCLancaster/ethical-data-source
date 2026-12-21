import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { build } from "esbuild";

const { outputFiles: [bundle] } = await build({entryPoints:["src/index.ts"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker} = await import("data:text/javascript;base64,"+Buffer.from(bundle.contents).toString("base64"));
const origin="https://eds-fixture.invalid";
const cookie1="eds_s=FixtureSession", cookie2="eds_s=OtherSession";
const key=x=>"sess:"+createHash("sha256").update(x).digest("hex");
const sessions = new Map([[key("FixtureSession"),"one"],[key("OtherSession"),"two"]]);
const db=new DatabaseSync(":memory:");
const RAW=[], contacts=new Map();
function stmt(sql) {
  return { args:[],bind(...v){this.args=v;return this}, async first(){return db.prepare(sql).get(...this.args)??null}, async all(){return {results:db.prepare(sql).all(...this.args)}}, async run(){const r=db.prepare(sql).run(...this.args);return {success:true,meta:{changes:r.changes}}}, sql };
}
const env={
  CORE:{prepare:stmt,async batch(stmts){db.exec("BEGIN");try{const values=[];for(const s of stmts) values.push(await s.run());db.exec("COMMIT");return values;} catch(e){db.exec("ROLLBACK");throw e;}}},
  VAULT:{async get(k,format){if(k.startsWith("mig:"))return "done"; if(sessions.has(k))return {acct:sessions.get(k),at:Date.now()}; const value=contacts.get(k)??null;return format==="json" && typeof value==="string" ? JSON.parse(value) : value},async put(k,v){contacts.set(k,v)},async delete(k){contacts.delete(k)}},
  RAW:{async put(_k,v){RAW.push(JSON.parse(v))}},AUDIT:{async put(){}}
};
const request=(path,params,cookie,from=origin)=>worker.fetch(new Request(origin+path,{method:params?"POST":"GET",headers:{...(params?{origin:from}:{}),...(cookie?{cookie}:{})},body:params}),env);
const draft=(report_mode,title="Cat ate cooked chicken bones")=>new URLSearchParams({new_title:title,lane:"pets",outcome:"fine",story:"No problem noticed at the time.",age_ok:"1",consent_ok:"1",confirm_new:"1",report_mode});
const count=name=>db.prepare("SELECT COUNT(*) AS n FROM "+name).get().n;
const radio=(html,value)=>html.match(new RegExp('<input type="radio" name="report_mode" value="'+value+'"[^>]*>'))?.[0];
await request("/report?new=1");
db.exec("INSERT INTO accounts VALUES ('one','e1','2026-12'),('two','e2','2026-12')");

test("three report modes are clearly labeled, signed-out default is private and account opens separately",async()=>{
  const h=await (await request("/report?new=1")).text();
  assert.match(radio(h,"anonymous"),/checked/);assert.doesNotMatch(radio(h,"followup"),/checked/);assert.doesNotMatch(radio(h,"account"),/checked/);
  assert.match(h,/Stay anonymous with follow-up/);assert.match(h,/href="\/account" target="_blank" rel="noopener noreferrer"/);
  assert.match(radio(await (await request("/report?new=1",null,cookie1)).text(),"account"),/checked/);
});
test("account without session or duplicate mode cannot write, and drafts stay in the form",async()=>{
  for(const values of [draft("account"),draft("anonymous")]){
    if(values.get("report_mode")==="anonymous")values.append("report_mode","account");
    const resp=await request("/report",values), h=await resp.text();
    assert.match(h,/Nothing was submitted|nothing was submitted/);assert.match(h,/No problem noticed at the time/);
    assert.equal(resp.headers.get("cache-control"),"private, no-store");
  }
  assert.equal(count("reports"),0);assert.equal(count("topic_candidates"),0);
});
test("anonymous overrides a signed-in profile and does not create follows or contacts",async()=>{
  const h=await (await request("/report",draft("anonymous"),cookie1)).text();
  assert.match(h,/isn't linked to an account/);assert.doesNotMatch(h,/Open your private follow-up link/);
  assert.equal(count("account_reports"),0);assert.equal(count("account_topic_follows"),0);assert.equal(contacts.size,0);
});
test("anonymous follow-up is private and read-only, and does not approve a report",async()=>{
  const h=await (await request("/report",draft("followup","Private fixture: cat ate bread roll"),cookie1)).text();
  const href=h.match(/href="(\/f\/[a-z0-9]+)">Open your private follow-up link/i)?.[1];assert.ok(href);
  const check=await request(href), page=await check.text();
  assert.match(page,/Waiting for review/);assert.doesNotMatch(page,/Private fixture|type="email"/);
  assert.equal(check.headers.get("cache-control"),"private, no-store");
  assert.equal((await request(href,new URLSearchParams({action:"optin",email:"not-real@example.invalid",fu_ok:"1"}))).status,405);
  assert.equal(count("account_reports"),0);assert.equal(count("account_topic_follows"),0);assert.equal(contacts.size,0);
  assert.equal(db.prepare("SELECT status FROM reports ORDER BY rowid DESC LIMIT 1").get().status,"held");
});
test("creating a topic through an account follows it once, records review status and scopes unfollow",async()=>{
  const h=await (await request("/report",draft("account","Fixture: a parrot ate a blackberry"),cookie1)).text();
  assert.match(h,/You’re following this topic/);assert.equal(count("account_reports"),1);assert.equal(count("account_topic_follows"),1);
  const {candidate_id:id}=db.prepare("SELECT candidate_id FROM account_topic_follows").get();
  assert.match(await (await request("/account",null,cookie1)).text(),/a parrot ate a blackberry.*Waiting for review/);
  assert.doesNotMatch(await (await request("/account",null,cookie2)).text(),/a parrot ate a blackberry/);
  const unfollow=new URLSearchParams({action:"unfollow_topic",candidate:id});
  assert.equal((await request("/account",unfollow,cookie1,"https://other.invalid")).status,403);
  await request("/account",unfollow,cookie2);assert.equal(count("account_topic_follows"),1);
  db.prepare("UPDATE topic_candidates SET status='merged',merged_into=? WHERE candidate_id=?").run("pets/dogs/single-grape",id);
  assert.match(await (await request("/account",null,cookie1)).text(),/href="\/t\/pets\/dogs\/single-grape"/);
  assert.match(await (await request("/account",unfollow,cookie1)).text(),/Topic unfollowed/);
  assert.equal(count("account_topic_follows"),0);assert.equal(count("account_reports"),1);
});

test("historic later outcome stays separate from the initial outcome",async()=>{
 const form=draft("anonymous","Fixture: cat ate chicken leg bones");
 form.set("later_note","Died months later. Cause unknown.");
 form.set("later_when","year");
 await request("/report",form);
 const saved=RAW.at(-1);
 assert.equal(saved.outcome,"fine");
 assert.deepEqual(saved.later_observation,{note:"Died months later. Cause unknown.",when:"year",relation:"unknown"});
 assert.equal(db.prepare("SELECT outcome_final FROM reports ORDER BY rowid DESC LIMIT 1").get().outcome_final,null);
});

test("account shows saved-report status, without links to unpublished or deleted topics",async()=>{
 const f=draft("account","Fixture: report pending outcome");
 await request("/report",f,cookie1);
 const {report_id,topic}=db.prepare("SELECT r.report_id,r.topic FROM account_reports a JOIN reports r ON r.report_id=a.report_id WHERE a.account_id=? ORDER BY r.rowid DESC LIMIT 1").get("one");
 db.prepare("UPDATE reports SET status='pending' WHERE report_id=?").run(report_id);
 const h=await (await request("/account",null,cookie1)).text();
 assert.match(h,/Waiting for an outcome/);assert.doesNotMatch(h,new RegExp('href="/t/'+topic+'"'));
 assert.ok(h.indexOf('id="followed-topics"')<h.indexOf('class="account-disclosure account-settings"'));
 assert.match(h,/<summary>Add a past report with a private code<\/summary>/);
 db.prepare("UPDATE reports SET status='withdrawn_pending' WHERE report_id=?").run(report_id);
 const after=await (await request("/account",null,cookie1)).text();
 assert.match(after,/Deleted, waiting to be erased/);
 assert.doesNotMatch(after,new RegExp('href="/t/'+topic+'"'));
});

test("category filtering stays in its category and carries an unmatched query into an unsent draft",async()=>{
 const hit=await request("/pets?q=grape"), h=await hit.text();
 assert.match(h,/<form class="browse-filter" method="get" action="\/pets"/);
 assert.match(h,/href="\/t\/pets\/dogs\/single-grape"/);
 assert.doesNotMatch(h,/href="\/t\/appliances\/charger\/power-bank-overheated"/);
 assert.equal(hit.headers.get("x-robots-tag"),"noindex");
 const empty=await (await request("/pets?q=fixtureunmatched")).text();
 assert.match(empty,/0 matching topics/);assert.match(empty,/name="lane" value="pets"/);
 const prefill=await (await request("/report/start",new URLSearchParams({title:"fixture unmatched",lane:"pets"}))).text();
 assert.match(prefill,/<option value="pets" selected>Pets/);
 assert.match(prefill,/name="new_title" value="fixture unmatched"/);
});

test("public records directory indexes vetted imports but not unchecked or unpublished topics",async()=>{
 const put=db.prepare("INSERT INTO topics(topic,lane,title,question,status) VALUES(?,'cars',?,? ,?)");
 const ref=db.prepare("INSERT INTO ref_records(id,topic,source,source_url,title,summary_json,verdict,imported_at) VALUES(?,?,'Fixture source','https://example.invalid','Fixture record','{}',?,1)");
 for(const [name,status,verdict] of [["verified","live","supported"],["unchecked","live","unchecked"],["unpublished","hidden","supported"]]){
   const topic="cars/fixture/"+name;put.run(topic,"Fixture "+name,"Fixture "+name,status);ref.run(name,topic,verdict);
 }
 const h=await (await request("/public-records?lane=cars&q=fixture")).text();
 assert.match(h,/1 matching topic in Cars/);
 assert.match(h,/href="\/t\/cars\/fixture\/verified\?via=records#public-records"/);
 assert.doesNotMatch(h,/cars\/fixture\/(unchecked|unpublished)/);
 const front=await (await request("/")).text();assert.match(front,/172 topics with source-linked records/);
 contacts.set("sum:counts",{"cars/fixture/verified":1});
 const browse=await (await request("/cars?q=verified")).text();
 assert.match(browse,/class="row-evidence">Public records/);assert.doesNotMatch(browse,/1 published report|Growing/);
});

test("report code truthfully shows pending status and asks before deleting",async()=>{
 const h=await (await request("/report",draft("anonymous","Fixture deletion confirmation"))).text();
 const code=h.match(/<div class="code">([^<]+)<\/div>/)?.[1];assert.ok(code);
 const {report_id:id}=db.prepare("SELECT report_id FROM reports ORDER BY rowid DESC LIMIT 1").get();
 db.prepare("UPDATE reports SET status='pending' WHERE report_id=?").run(id);
 const requestCode=action=>request("/my",new URLSearchParams({code,action}));
 const status=await requestCode("status");
 assert.equal(status.headers.get("cache-control"),"private, no-store");
 assert.match(await status.text(),/Waiting for an outcome/);
 const confirmation=await requestCode("delete");
 assert.match(await confirmation.text(),/Delete this report\?/);
 assert.equal(db.prepare("SELECT status FROM reports WHERE report_id=?").get(id).status,"pending");
 const deleted=await requestCode("delete_confirm");assert.match(await deleted.text(),/Your report is deleted/);
 assert.equal(db.prepare("SELECT status FROM reports WHERE report_id=?").get(id).status,"withdrawn_pending");
 const restore=await requestCode("undo");assert.match(await restore.text(),/Your report is back/);
 assert.equal(db.prepare("SELECT status FROM reports WHERE report_id=?").get(id).status,"pending");
});
