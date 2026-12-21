import {test} from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
const {outputFiles:[f]}=await build({entryPoints:["src/index.ts"], external: ["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));
const origin="https://ethicaldatasource.com";
const bank={topic:"appliances/charger/power-bank-overheated",title:"Power bank overheated, melted or caught fire"};
const sock={topic:"pets/dogs/sock",title:"Dog swallowed a sock"};
const ice={topic:"appliances/refrigerator/samsung-ice-maker-freezing-leaking",title:"Samsung French-door ice maker freezing over or leaking"};
const grape={topic:"pets/dogs/single-grape",title:"Dog ate one or two grapes"};
const fixture=(rows=[],model)=>{let reads=0,calls=0;const env={CORE:{batch:async()=>[],prepare(sql){return {bind(){return this},first:async()=>null,all:async()=>{if(sql.includes("topics_fts")){reads++;return {results:[...rows]}}return {results:[]}},run:async()=>({success:true})}}},VAULT:{get:async()=>null,put:async()=>{}},AI:{run:async()=>{calls++;return {response:model}}}};return {get:(p)=>worker.fetch(new Request(origin+p),env),find:q=>worker.fetch(new Request(origin+"/find",{method:"POST",headers:{origin},body:new URLSearchParams({q})}),env),counts:()=>[reads,calls]}};
test("home has one question field, a no-JavaScript search alternative, and a visible new-topic option",async()=>{
 const html=await (await fixture().get("/")).text();assert.match(html,/method="post" action="\/find"/);assert.match(html,/for="what-happened">What happened\?/);assert.equal((html.match(/name="q"/g)||[]).length,1);
 assert.match(html,/formmethod="get" formaction="\/search"/);assert.match(html,/Don’t see yours\?/);assert.ok(html.indexOf('class="start-topic-link"') < html.indexOf("Example topics"));assert.match(html,/href="tel:911"/);assert.match(html,/href="tel:\+18884264435"/);
});
test("a relevant result displays original public evidence without opening chat or redirecting to a weak candidate",async()=>{
 const x=fixture([sock,bank]),r=await x.find("My power bank overheated");const h=await r.text();
 assert.match(h,/1 close match/);assert.match(h,/Official source · U.S. CPSC/);assert.match(h,/charger\/power-bank-overheated#public-records/);assert.doesNotMatch(h,/Dog swallowed a sock|<textarea/);assert.match(h,/data-ed-refine/);
 assert.match(r.headers.get("cache-control")??"",/no-store/);assert.equal(r.headers.get("location"),null);assert.deepEqual(x.counts(),[1,0]);
});
test("no match offers starting a topic but never attaches the question to the link",async()=>{
 const x=fixture([sock,ice]),h=await (await x.find("Label maker keeps freezing")).text();
 assert.match(h,/No close match/);assert.ok(h.indexOf('href="/report?new=1"') < h.indexOf('id="what-happened"'));assert.match(h,/href="\/report\?new=1"/);assert.doesNotMatch(h,/Dog swallowed a sock|French-door ice maker|new=1&amp;q=/);assert.deepEqual(x.counts(),[1,0]);
});
test("immediate danger bypasses retrieval and AI, and matched grape exposure shows urgent help before evidence",async()=>{
 const a=fixture([sock]);const h=await (await a.find("My dog can’t breathe")).text();
 assert.match(h,/Get help now/);assert.match(h,/tel:\+18884264435/);assert.doesNotMatch(h,/No close match|Dog swallowed a sock/);assert.deepEqual(a.counts(),[0,0]);
 const b=fixture([grape]);const p=await (await b.find("My dog ate grapes")).text();
 assert.ok(p.indexOf('tel:+18884264435')>0 && p.indexOf('tel:+18884264435')<p.indexOf("1 close match"));
 assert.deepEqual(b.counts(),[1,0]);
});

test("an explicit ice-maker query still returns the matching model family",async()=>{
 const x=fixture([ice]),h=await (await x.find("My ice maker froze")).text();
 assert.match(h,/1 close match/);assert.match(h,/French-door ice maker/);
});

test("the directory and question results can surface checked records added after deployment", async () => {
 const fresh = {topic:"appliances/label-maker/roller-jam",lane:"appliances",title:"Label maker roller jammed",question:"What happened when a label maker roller jammed?"};
 const existing = bank;
 const queries = [];
 const env = {CORE:{batch:async()=>[],prepare(sql) {
   queries.push(sql);
   return {bind(){return this},run:async()=>({success:true}),
     first:async()=>sql.includes("SELECT source,title FROM ref_records") ? {source:"Fixture agency",title:"Fixture checked record"} : null,
     all:async()=>({results:sql.includes("JOIN ref_records") ? [fresh,{...existing,lane:"appliances",question:"existing"}] : sql.includes("topics_fts") ? [fresh] : []})};
 }},VAULT:{get:async()=>null,put:async()=>{}}};
 const get=async(path)=> (await worker.fetch(new Request(origin+path),env)).text();
 const html=await get("/public-records?q=label+maker+roller");
 assert.match(html,/1 matching topics/);
 assert.match(html,new RegExp(fresh.topic+"#public-records"));
 assert.ok(queries.some(sql=>sql.includes("t.status='live' AND r.verdict IN ('supported','partly')")));
 const response=await worker.fetch(new Request(origin+"/find",{method:"POST",headers:{origin},body:new URLSearchParams({q:"My label maker roller jammed"})}),env);
 const matches=await response.text();
 assert.match(matches,/Published source · Fixture agency/);
 assert.match(matches,/Fixture checked record/);
 assert.match(matches,new RegExp(fresh.topic+"#public-records"));
 queries.length=0;
 await get("/");
 assert.equal(queries.length,0,"homepage still does not touch D1");
});
