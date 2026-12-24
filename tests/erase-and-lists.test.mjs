import assert from "node:assert/strict";
import { build } from "esbuild";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { test } from "node:test";
const desk={name:"desk",setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:"w",namespace:"cf"}));b.onLoad({filter:/.*/,namespace:"cf"},()=>({contents:"export class WorkerEntrypoint{constructor(ctx,env){this.ctx=ctx;this.env=env}}",loader:"js"}))}};
const {outputFiles:[f]}=await build({plugins:[desk],entryPoints:["src/worker.ts"],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});let made=0;
const sha=(s)=>createHash("sha256").update(s).digest("hex"),day=86400000,now=()=>new Date().toISOString().slice(0,7);
async function world(){
  const {default:worker,AdminDesk}=await import("data:text/javascript;base64,"+Buffer.from(`${f.text}\n//${made++}`).toString("base64"));
  const db=new DatabaseSync(":memory:"),kv=new Map(),raw=new Map(),audit=new Map();
  const stmt=(sql,b=[])=>({bind:(...x)=>stmt(sql,x),first:async()=>db.prepare(sql).get(...b)??null,all:async()=>({results:db.prepare(sql).all(...b)}),run:async()=>{const r=db.prepare(sql).run(...b);return {success:true,meta:{changes:Number(r.changes)}}}});
  const bucket=(m)=>({put:async(k,v)=>{m.set(k,v)},get:async()=>null,delete:async k=>{if(m.fail===k)throw new Error("storage down");m.delete(k)},list:async({prefix=""}={})=>({objects:[...m.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false})});
  const env={ADMIN_EMAILS:"tester@example.com",CORE:{prepare:s=>stmt(s),batch:async l=>{const o=[];for(const s of l)o.push(await s.run());return o}},
    VAULT:{list:async({prefix=""}={})=>({keys:[...kv.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true}),get:async(k,t)=>{const v=k.startsWith("mig:")?"done":kv.get(k)??null;return v!==null&&t==="json"?JSON.parse(v):v},put:async(k,v)=>{kv.set(k,v)},delete:async k=>{kv.delete(k)}},
    RAW:bucket(raw),AUDIT:bucket(audit)};
  const page=async(path,form)=>(await worker.fetch(new Request("https://ethicaldatasource.com"+path,form?{method:"POST",body:new URLSearchParams(form)}:{}),env,{waitUntil(){}})).text();
  await page("/pets"); // the first page that reads topics sets the tables up
  const add=(id,{status="held",topic="pets/dogs/raisins",months=now()}={})=>{
    raw.set(`reports/${months}/${id}.json`,"{}");raw.set(`followups/${now()}/${id}-1.json`,"note");
    db.prepare("INSERT INTO reports (report_id,raw_key,lane,topic,template_id,template_ver,source,age_ok,status,free_text_scrub) VALUES (?,?,'pets',?,'t',1,'web',1,?,'words')").run(id,`reports/${months}/${id}.json`,topic,status);
    db.prepare("INSERT INTO account_reports VALUES ('acct',?)").run(id);
    db.prepare("INSERT INTO tokens VALUES (?,?)").run("code:"+sha("CODE"+id),id);
    db.prepare("INSERT INTO tokens VALUES (?,?)").run("fu:"+sha("F"+id),JSON.stringify({id,topic,mode:"done"}));
    kv.set(`fq:${id}`,JSON.stringify({e:"a@b.co",v:"now-a",tok:"x",due:[Date.now()+9*day],i:0}));
  };
  const left=(id)=>({raw:[...raw.keys()].filter(k=>k.includes(id)).length,kv:[...kv.keys()].filter(k=>k.includes(id)).length,row:db.prepare("SELECT COUNT(*) n FROM reports WHERE report_id=?").get(id).n,acct:db.prepare("SELECT COUNT(*) n FROM account_reports WHERE report_id=?").get(id).n,fu:db.prepare("SELECT COUNT(*) n FROM tokens WHERE h LIKE 'fu:%' AND val LIKE ?").get(`%${id}%`).n});
  const door=new AdminDesk({},env),view=()=>door.view("tester@example.com"),act=async(f)=>(await door.act("tester@example.com",f)).msg;
  return {db,kv,raw,audit,env,page,view,act,add,left,cron:()=>worker.scheduled({},env)};
}
const none={raw:0,kv:0,row:0,acct:0,fu:0},all={raw:2,kv:1,row:1,acct:1,fu:1};

test("erasing a report removes every copy, only that report's, and only after the box is ticked", async()=>{
  const w=await world();w.add("AAA");w.add("AAAB");
  assert.deepEqual((await w.view()).held.map(r=>r.id),["AAAB","AAA"]);
  assert.match(await w.act({action:"report_erase",id:"AAA"}),/Nothing was erased/);assert.deepEqual(w.left("AAAB"),all);
  assert.match(await w.act({action:"report_erase",id:"AAA",sure:"1"}),/Report erased for good/);
  assert.equal(w.raw.has(`reports/${now()}/AAA.json`),false);assert.equal(w.raw.has(`followups/${now()}/AAA-1.json`),false);assert.deepEqual(w.left("AAAB"),all);
  assert.match(await w.page("/my",{code:"CODEAAA",action:"status"}),/permanently erased/);
});
test("a private code sent by email can erase a counted report, and a wrong code erases nothing", async()=>{
  const w=await world();w.add("LIVE",{status:"live",months:"2026-12"});
  assert.match(await w.act({action:"code_erase",code:"nope",sure:"1"}),/match a report/);assert.deepEqual(w.left("LIVE"),all);
  assert.match(await w.act({action:"code_erase",code:" codelive ",sure:"1"}),/erased for good/);assert.deepEqual(w.left("LIVE"),none);
  assert.ok(![...w.audit].join().includes("CODELIVE"));
});
test("the nightly run erases old deletions completely, and one failure doesn't hold up the rest", async()=>{
  const w=await world();for(const id of ["OLD1","OLD2","NEW1"])w.add(id,{status:"withdrawn_pending"});
  for(const id of ["OLD1","OLD2"])w.kv.set(`del:${id}`,JSON.stringify({at:Date.now()-40*day,prev:"live",frozen:false}));w.kv.set("del:NEW1",JSON.stringify({at:Date.now(),prev:"live",frozen:false}));
  w.raw.fail=`reports/${now()}/OLD1.json`;await w.cron();
  assert.deepEqual(w.left("OLD2"),none);assert.equal(w.left("OLD1").row,1);assert.ok(w.kv.has("del:OLD1"));assert.equal(w.left("NEW1").row,1);
  w.raw.fail=null;await w.cron();assert.deepEqual(w.left("OLD1"),none);
});
test("paused deletions show up, wait, and are erased once released", async()=>{
  const w=await world();assert.equal((await w.view()).paused.n,0);
  w.add("ICE",{status:"withdrawn_pending"});w.kv.set("del:ICE",JSON.stringify({at:Date.now()-40*day,prev:"live",frozen:true}));w.kv.set("delacct:acct",JSON.stringify({at:Date.now(),frozen:true}));
  await w.cron();assert.equal(w.left("ICE").row,1);assert.deepEqual((await w.view()).paused,{n:2,perHour:25,days:14});
  assert.match(await w.act({action:"release_deletions"}),/2 deletions released/);assert.equal(JSON.parse(w.kv.get("del:ICE")).prev,"live");
  await w.cron();assert.deepEqual(w.left("ICE"),none);assert.ok(w.kv.has("delacct:acct"),"the account still has its waiting time");
});
test("a new-topic request goes with its only report, but stays when others reported it", async()=>{
  const w=await world(),q=()=>w.db.prepare("SELECT COUNT(*) n FROM topic_candidates").get().n;w.add("T1",{topic:"pets/new/x"});w.add("T2",{topic:"pets/new/x"});
  w.db.exec("INSERT INTO topic_candidates (candidate_id,proposed_topic,lane,source,draft_json,status,created_at) VALUES ('c','pets/new/x','pets','user_new','{}','queued',1)");
  await w.act({action:"report_erase",id:"T1",sure:"1"});assert.equal(q(),1);await w.act({action:"report_erase",id:"T2",sure:"1"});assert.equal(q(),0);
});
test("long topic lists are short to scroll but still hold every topic once", async()=>{
  const w=await world(),h=await w.page("/pets"),links=[...h.matchAll(/class="trow" href="(\/t\/[^"]+)"/g)].map(m=>m[1]);
  assert.ok(links.length>300);assert.equal(new Set(links).size,links.length);assert.match(h,/<details class="tmore"><summary>Show \d+ more in Dogs<\/summary>/);
  const shown=h.replace(/<details class="tmore">[^]*?<\/details>/g,"");assert.ok((shown.match(/class="trow"/g)??[]).length<100);
});
test("guides and topic pages carry the reading-time report button, and other pages don't", async()=>{
  const w=await world(),fab=(h)=>h.match(/<a class="reportfab" href="([^"]*)" hidden>/)?.[1];
  assert.equal(fab(await w.page("/guides/vitamin-d-heart-palpitations")),"/t/supplements/vitamin-d/heart-palpitations#survey");assert.equal(fab(await w.page("/t/pets/dogs/raisins")),"#survey");
  for(const p of ["/","/pets","/privacy"])assert.equal(fab(await w.page(p)),undefined,p);
});
test("the private-code page says truthfully whether a report counts", async()=>{
  const w=await world();for(const [id,status,want] of [["S1","live",/<strong>Counted</],["S2","removed",/Not counted/],["S3","held",/Waiting for review/],["S4","pending",/once you tell us how it turned out/]]){w.add(id,{status});assert.match(await w.page("/my",{code:"CODE"+id,action:"status"}),want);}
});
