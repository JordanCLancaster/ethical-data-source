import assert from "node:assert/strict";
import { build } from "esbuild";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
const bundle=async(o)=>(await build({external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false,...o})).outputFiles[0].text;
const site=await bundle({entryPoints:["src/index.ts"]});
const {SHAREABLE_SQL,dataLimits}=await import("data:text/javascript;base64,"+Buffer.from(await bundle({entryPoints:["src/via.ts"]})).toString("base64"));let made=0;
async function world(){
  const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(`${site}\n//${made++}`).toString("base64"));
  const db=new DatabaseSync(":memory:"),raw=[];
  const stmt=(sql,b=[])=>({bind:(...x)=>stmt(sql,x),first:async()=>db.prepare(sql).get(...b)??null,all:async()=>({results:db.prepare(sql).all(...b)}),run:async()=>{const r=db.prepare(sql).run(...b);return {success:true,meta:{changes:Number(r.changes)}}}});
  const env={CORE:{prepare:s=>stmt(s),batch:async l=>{const o=[];for(const s of l)o.push(await s.run());return o}},VAULT:{list:async()=>({keys:[],list_complete:true}),get:async k=>k.startsWith("mig:")?"done":null,put:async()=>{},delete:async()=>{}},
    RAW:{put:async(_k,v)=>{raw.push(JSON.parse(v))}},AUDIT:{put:async()=>{}},PRIVATE:{checkSubmissionIntegrity:async()=>({weight:1,hold:false}),evaluateRestrictedTopic:async()=>({restricted:false,publicSummary:true})}};
  const page=async(path,form)=>(await worker.fetch(new Request("https://ethicaldatasource.com"+path,form?{method:"POST",body:new URLSearchParams(form)}:{}),env,{waitUntil(){}})).text();
  await page("/pets");return {db,raw,page,extra:()=>db.prepare("SELECT extra_json x FROM reports").all().map(r=>JSON.parse(r.x??"{}")),share:()=>db.prepare(`SELECT COUNT(*) n FROM reports WHERE ${SHAREABLE_SQL}`).get().n};
}
const full={topic:"pets/dogs/raisins",lane:"pets",outcome:"fine",story:"Ate three raisins and was fine the next day.",age_ok:"1",consent_ok:"1",research_ok:"1"};
const quick={mode:"done",outcome:"fine",a_size:"medium",short:"1",age_ok:"1",consent_ok:"1",release_ok:"1",t0:String(Date.now()-60000),ms:"60000"};

test("a report through Grok is never shareable, even if the research box is sent", async()=>{
  const w=await world();await w.page("/report",{...full,via:"grok"});
  assert.equal(w.raw.length,1);assert.equal(w.raw[0].limits,"own-use-only");assert.equal(w.raw[0].research_ok,false);assert.equal(w.extra()[0].limits,"own-use-only");assert.equal(w.share(),0);
});
test("the short survey keeps the same mark, and the report still counts", async()=>{
  const w=await world();await w.page("/t/pets/dogs/raisins",{...quick,via:"grok"});
  assert.equal(w.raw[0].limits,"own-use-only");assert.equal(w.extra()[0].limits,"own-use-only");assert.equal(w.db.prepare("SELECT status s FROM reports").get().s,"live");
});
test("other reports are untouched, and only opted-in ones are shareable", async()=>{
  const w=await world();await w.page("/report",{...full,via:"claude"});await w.page("/report",{...full,story:"A different story with no box ticked.",research_ok:""});
  assert.equal(w.raw.length,2);for(const r of w.raw)assert.equal(r.limits,undefined);assert.equal(w.share(),1);
  assert.equal(dataLimits("GROK"),undefined);assert.equal(dataLimits(null),undefined);
});
test("people arriving from Grok aren't asked to share with researchers; everyone else still is", async()=>{
  const w=await world(),q="/report?topic=pets/dogs/raisins";
  const grok=await w.page(q+"&via=grok");assert.doesNotMatch(grok,/research_ok/);assert.match(grok,/id="consent_ok"/);assert.match(grok,/id="age_ok"/);
  for(const other of [q,q+"&via=claude"])assert.match(await w.page(other),/id="research_ok"/);
});
