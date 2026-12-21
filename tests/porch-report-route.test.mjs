import assert from "node:assert/strict";
import { build } from "esbuild";
import { test } from "node:test";
const path="/t/other/delivery/porch-theft-camera-evidence", origin="https://ethicaldatasource.com";
const {outputFiles:[f]}=await build({entryPoints:["src/index.ts"], external: ["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));
function fixture(){
 const raw=[],sql=[];
 const env={CORE:{batch:async()=>[],prepare(s){return {args:[],bind(...v){this.args=v;return this},first:async()=>null,all:async()=>({results:[]}),async run(){sql.push([s,this.args]);return {success:true,meta:{changes:1}}}}}},VAULT:{get:async k=>k.startsWith("mig:")?"done":null,put:async()=>{}},RAW:{put:async(k,v)=>raw.push(JSON.parse(v))},AUDIT:{put:async()=>{}}};
 return {raw,sql,call:(url,body)=>worker.fetch(new Request(origin+url,body?{method:"POST",headers:{origin},body:new URLSearchParams(body)}:undefined),env)};
}
const good={a_firsthand_role:"affected",a_camera:"yes",a_police_status:"no_response_yet",a_suspect_status:"unsure",a_package_recovery:"not_recovered",age_ok:"1",consent_ok:"1",release_ok:"1"};
test("the topic report is structured and is not a form to contact police",async()=>{
 const f=fixture(),res=await f.call(path);const html=await res.text();assert.match(html,/This does not file a police report/);
 assert.match(html,/a_police_status/);assert.match(html,/no_response_yet/);
 assert.doesNotMatch(html,/name="story"|name="care"|name="lasting"|type="file"/);
 const ed=await f.call("/api/ed/questions?topic="+encodeURIComponent(path.slice(3)));assert.equal(ed.status,409);
 const general=await f.call("/report?topic="+encodeURIComponent(path.slice(3)));assert.match(general.headers.get("location")??"",/#survey$/);
});
test("valid short theft report saves only enum responses and starts held",async()=>{
 const f=fixture(),res=await f.call(path,good);assert.match(await res.text(),/Report awaiting review/);assert.match(res.headers.get("cache-control")??"",/no-store/);
 assert.equal(f.raw.length,1);assert.equal(f.raw[0].answers.police_status,"no_response_yet");assert.equal(f.raw[0].outcome,"porch-not_recovered");assert.equal(f.raw[0].story,undefined);
 assert.ok(f.sql.some(([s])=>s.startsWith("INSERT INTO reports")&&s.includes("'held'")));
});
test("secondhand, invalid states, missing consent and free text cannot be submitted here",async()=>{
 for(const p of [{a_firsthand_role:"heard_about_it"},{a_police_status:"unlisted"},{story:"This does not belong in a short report."},{age_ok:"0"},{consent_ok:"0"}]){
  const f=fixture(),resp=await f.call(path,{...good,...p});assert.match(await resp.text(),/Nothing was saved/);assert.equal(f.raw.length,0);assert.equal(f.sql.filter(([s])=>s.startsWith("INSERT INTO reports")).length,0);
 }
});
