import assert from "node:assert/strict";
import { build } from "esbuild";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
const {outputFiles:[f]}=await build({entryPoints:["src/index.ts"],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});let made=0;
async function world(){
  const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(`${f.text}\n//${made++}`).toString("base64"));
  const db=new DatabaseSync(":memory:"),raw=new Map(),seen=[];
  const stmt=(sql,b=[])=>({bind:(...x)=>stmt(sql,x),first:async()=>db.prepare(sql).get(...b)??null,all:async()=>({results:db.prepare(sql).all(...b)}),run:async()=>{const r=db.prepare(sql).run(...b);return {success:true,meta:{changes:Number(r.changes)}}}});
  const env={CORE:{prepare:s=>stmt(s),batch:async l=>{const o=[];for(const s of l)o.push(await s.run());return o}},VAULT:{list:async()=>({keys:[],list_complete:true}),get:async k=>k.startsWith("mig:")?"done":null,put:async()=>{},delete:async()=>{}},
    RAW:{put:async(k,v)=>{raw.set(k,v)}},AUDIT:{put:async()=>{}},PRIVATE:{checkSubmissionIntegrity:async i=>{seen.push(i);return {weight:1,hold:false}},evaluateRestrictedTopic:async()=>({restricted:false,publicSummary:true})}};
  const page=async(path,form)=>(await worker.fetch(new Request("https://ethicaldatasource.com"+path,form?{method:"POST",body:new URLSearchParams(form)}:{}),env,{waitUntil(){}})).text();
  await page("/pets");return {db,raw,seen,page,rows:()=>db.prepare("SELECT * FROM reports").all()};
}
const T="/t/pets/dogs/raisins",ok={age_ok:"1",consent_ok:"1",release_ok:"1",t0:String(Date.now()-60000),ms:"60000"};

test("how it turned out is asked second, before the details", async()=>{
  const h=await (await world()).page(T),q=[...h.matchAll(/<fieldset class="qstep card[^>]*><legend>([^<]*)/g)].map(m=>m[1].trim());
  assert.match(q[0],/where are you with this/);assert.equal(q[1],"How did it turn out?");assert.match(q[2],/How big/);assert.match(h,/class="qshort" hidden>Finish early</);
});
test("finishing early saves the report with only what was answered", async()=>{
  const w=await world(),h=await w.page(T,{...ok,mode:"done",outcome:"fine",a_size:"medium",short:"1"});
  assert.match(h,/We have your answers/);assert.match(h,/How did it turn out\? <strong>/);assert.doesNotMatch(h,/How much did it get\?/);
  const [r]=w.rows();assert.equal(w.rows().length,1);assert.equal(r.status,"live");assert.equal(r.outcome,"fine");assert.deepEqual(JSON.parse(r.subject_json),{size:"medium"});assert.equal(r.trust_weight,1);
  assert.deepEqual(JSON.parse(r.extra_json??"{}"),{});assert.equal(w.seen[0].nq,3,"the speed check only counts questions they answered");
});
test("finishing early still needs the outcome, real options and all three boxes", async()=>{
  const w=await world();
  for(const bad of [{...ok,mode:"done",short:"1"},{...ok,mode:"done",outcome:"fine",short:"1",a_size:"made-up"},{...ok,mode:"done",outcome:"fine",care:"made-up",short:"1"},{...ok,mode:"done",outcome:"fine",short:"1",consent_ok:""},{...ok,mode:"done",outcome:"fine"}]){await w.page(T,bad);assert.equal(w.rows().length,0,JSON.stringify(bad));}
});
test("a report still in progress can finish early too, and waits for its outcome", async()=>{
  const w=await world();await w.page(T,{...ok,mode:"now",a_size:"medium",short:"1"});assert.equal(w.rows()[0].status,"pending");
});
