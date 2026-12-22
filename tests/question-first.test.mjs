import {test} from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {readFile} from "node:fs/promises";
const {outputFiles:[f]}=await build({entryPoints:["src/index.ts"], external: ["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));
const HELD=["diy/roofing/roof-over-existing-layer","diy/waterproofing/flex-seal-roof-leak"];
const withoutHeld={name:"without-held-topics",setup(b){b.onLoad({filter:/public-records\.json$/},async(a)=>({loader:"json",contents:JSON.stringify(JSON.parse(await readFile(a.path,"utf8")).map(r=>({...r,topics:r.topics.filter(t=>!HELD.includes(t))})).filter(r=>r.topics.length))}))}};
const {outputFiles:[g]}=await build({entryPoints:["src/index.ts"], external: ["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false,plugins:[withoutHeld]});
const {default:heldWorker}=await import("data:text/javascript;base64,"+Buffer.from(g.contents).toString("base64"));
const origin="https://ethicaldatasource.com";
const bank={topic:"appliances/charger/power-bank-overheated",title:"Power bank overheated, melted or caught fire"};
const sock={topic:"pets/dogs/sock",title:"Dog swallowed a sock"};
const ice={topic:"appliances/refrigerator/samsung-ice-maker-freezing-leaking",title:"Samsung French-door ice maker freezing over or leaking"};
const grape={topic:"pets/dogs/single-grape",title:"Dog ate one or two grapes"};
const fixture=(rows=[],model,records=[],site=worker)=>{
  let reads=0,calls=0;
  const env={CORE:{batch:async()=>[],prepare(sql){
    let params=[];
    return {bind(...p){params=p;return this},first:async()=>null,all:async()=>{
      if(sql.includes("topics_fts")){reads++;return {results:[...rows]}}
      if(sql.includes("FROM ref_records")&&sql.includes("verdict IN ('supported','partly')")){
        if(records instanceof Error)throw records;
        const accepted=records.filter(r=>["supported","partly"].includes(r.verdict));
        return {results:sql.includes("DISTINCT")?accepted.map(({topic})=>({topic})):accepted.filter(r=>params.includes(r.topic)).slice(0,1)};
      }
      return {results:[]};
    },run:async()=>({success:true})}
  }},VAULT:{get:async()=>null,put:async()=>{}},AI:{run:async()=>{calls++;return {response:model}}}};
  return {get:(p)=>site.fetch(new Request(origin+p),env),find:q=>site.fetch(new Request(origin+"/find",{method:"POST",headers:{origin},body:new URLSearchParams({q})}),env),counts:()=>[reads,calls]};
};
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

test("checked-only evidence appears in question results and the public directory without surfacing unapproved entries", async()=>{
  // Build a copy of the site without these two topics' public records, so only the checked table can supply evidence.
  const topic="diy/roofing/roof-over-existing-layer";
  const question="My shingles were installed over an old layer";
  const row={topic,title:"Shingles installed over an old layer"};
  const entry={topic,source:"Example checked source",title:"Sample evidence about roof layers",verdict:"partly"};
  const pending={...entry,topic:"diy/waterproofing/flex-seal-roof-leak",title:"Unapproved evidence",verdict:"rejected"};
  const {find,get}=fixture([row],undefined,[entry,entry,pending,{...entry,topic:"missing/topic"}],heldWorker);
  const result=await (await find(question)).text();
  assert.match(result,/Example checked source/);
  assert.match(result,/Sample evidence about roof layers/);
  assert.match(result,/\/t\/diy\/roofing\/roof-over-existing-layer#public-records/);
  assert.doesNotMatch(result,/Unapproved evidence/);
  const directory=await (await get("/public-records")).text();
  assert.equal([...directory.matchAll(/\/t\/diy\/roofing\/roof-over-existing-layer#public-records/g)].length,1);
  assert.doesNotMatch(directory,/\/t\/diy\/waterproofing\/flex-seal-roof-leak#public-records|missing\/topic/);
  const down=fixture([row],undefined,new Error("unavailable"),heldWorker);
  const fallback=await (await down.find(question)).text();
  assert.match(fallback,/Shingles installed over an old layer/);
  assert.doesNotMatch(fallback,/Example checked source/);
  assert.equal((await down.get("/public-records")).status,200);
});
