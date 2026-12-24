import assert from "node:assert/strict";
import { build } from "esbuild";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
const desk={name:"desk",setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:"w",namespace:"cf"}));b.onLoad({filter:/.*/,namespace:"cf"},()=>({contents:"export class WorkerEntrypoint{constructor(ctx,env){this.ctx=ctx;this.env=env}}",loader:"js"}))}};
const {outputFiles:[f]}=await build({plugins:[desk],entryPoints:["src/worker.ts"],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});let made=0;
async function world(broken=false){
  const {default:worker,AdminDesk}=await import("data:text/javascript;base64,"+Buffer.from(`${f.text}\n//${made++}`).toString("base64"));
  const db=new DatabaseSync(":memory:"),later=[];
  const stmt=(sql,b=[])=>({bind:(...x)=>stmt(sql,x),first:async()=>db.prepare(sql).get(...b)??null,all:async()=>({results:db.prepare(sql).all(...b)}),run:async()=>{if(broken&&/INTO connector_use/.test(sql))throw new Error("down");const r=db.prepare(sql).run(...b);return {success:true,meta:{changes:Number(r.changes)}}}});
  const env={ADMIN_EMAILS:"tester@example.com",CORE:{prepare:s=>stmt(s),batch:async l=>{const o=[];for(const s of l)o.push(await s.run());return o}},VAULT:{list:async()=>({keys:[],list_complete:true}),get:async k=>k.startsWith("mig:")?"done":null,put:async()=>{},delete:async()=>{}},RAW:{put:async()=>{}},AUDIT:{put:async()=>{}}};
  const fetch=async(path,init)=>{const r=await worker.fetch(new Request("https://ethicaldatasource.com"+path,init),env,{waitUntil(p){later.push(p)}});const t=await r.text();await Promise.all(later);return t};
  const post=(path,body)=>fetch(path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
  const msg=(name,args)=>({jsonrpc:"2.0",id:1,method:"tools/call",params:{name,arguments:args}});
  const view=()=>new AdminDesk({},env).view("tester@example.com");
  return {db,view,fetch,post,msg,call:(path,name,args)=>post(path,msg(name,args)),rows:()=>db.prepare("SELECT * FROM connector_use ORDER BY app,tool").all().map(r=>({...r}))};
}
test("each app's use is counted by day and tool, and nothing about the question is kept", async()=>{
  const w=await world();
  await w.call("/mcp/claude","search_topics",{query:"dog ate raisins zebrawords"});await w.call("/mcp/claude","search_topics",{query:"heart palpitations"});
  await w.call("/mcp/grok","get_topic_result",{topic:"pets/dogs/raisins"});await w.call("/mcp","start_report",{topic:"pets/dogs/raisins"});
  const day=new Date().toLocaleDateString("en-CA",{timeZone:"America/New_York"});
  assert.deepEqual(w.rows(),[{day,app:"ai-app",tool:"start_report",n:1},{day,app:"claude",tool:"search_topics",n:2},{day,app:"grok",tool:"get_topic_result",n:1}]);
  assert.doesNotMatch(JSON.stringify(w.rows()),/raisins|zebra|palpitations/);
});
test("setup calls, mistakes and made-up tools aren't counted; a batch counts each question", async()=>{
  const w=await world();
  for(const method of ["initialize","tools/list","ping"])await w.post("/mcp/claude",{jsonrpc:"2.0",id:1,method,params:{}});
  await w.call("/mcp/claude","get_topic_result",{topic:"nope"});await w.call("/mcp/claude","'; DROP TABLE x",{});assert.equal(w.rows().length,0);
  await w.post("/mcp/claude",[w.msg("search_topics",{query:"dog"}),w.msg("search_topics",{query:"cat"})]);assert.equal(w.rows()[0].n,2);
});
test("a failed count never costs someone their answer", async()=>{
  const w=await world(true);assert.match(await w.call("/mcp/claude","get_topic_result",{topic:"pets/dogs/raisins"}),/888\) 426-4435/);assert.equal(w.rows().length,0);
});
test("the back end gets totals for today, 7 days, 30 days and all time, busiest app first", async()=>{
  const w=await world();await w.fetch("/pets");assert.deepEqual((await w.view()).apps,[]);
  const ago=(n)=>new Date(Date.now()-n*86400000).toLocaleDateString("en-CA",{timeZone:"America/New_York"}),add=(d,a,t,n)=>w.db.prepare("INSERT INTO connector_use VALUES (?,?,?,?)").run(ago(d),a,t,n);
  add(0,"claude","search_topics",3);add(6,"claude","get_topic_result",4);add(7,"claude","get_topic_result",5);add(29,"claude","start_report",6);add(40,"claude","search_topics",1000);add(1,"grok","search_topics",50);
  w.db.exec("INSERT INTO reports (report_id,raw_key,lane,topic,template_id,template_ver,source,age_ok,status,extra_json) VALUES ('r','k','pets','pets/dogs/raisins','t',1,'web',1,'live','{\"via\":\"chatgpt\"}')");
  const rows=(await w.view()).apps.map(a=>[a.name,a.today,a.week,a.month,a.total,a.searches,a.topics,a.reports,a.sent]);
  assert.deepEqual(rows,[["Grok",0,50,50,50,50,0,0,0],["Claude",3,7,18,1018,1003,9,6,0],["ChatGPT",0,0,0,0,0,0,0,1]]);
});
