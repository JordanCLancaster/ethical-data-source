import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const load=async(entry)=>{const {outputFiles:[f]}=await build({entryPoints:[entry],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});return import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));};
const {default:worker}=await load("src/index.ts");const {ARTICLES}=await load("src/articles.ts");
const topics=JSON.parse(readFileSync("src/topics.json","utf8")),ids=new Set(topics.map(t=>t.t));
const env=(rows=[])=>({CORE:{batch:async()=>[],prepare(sql){return {bind(){return this},first:async()=>null,run:async()=>({success:true}),all:async()=>({results:/FROM topics WHERE lane=\?/.test(sql)?rows:[]})}}},VAULT:{get:async k=>k.startsWith("mig:")?"done":null,put:async()=>{}}});
const get=(p,rows)=>worker.fetch(new Request("https://ethicaldatasource.com"+p),env(rows));
test("every guide points at real topics, cites its sources, and gives no dose", async()=>{
  for(const a of ARTICLES){
    for(const t of [a.topic,...(a.related??[])])assert.ok(ids.has(t),`${a.slug}: ${t}`);
    assert.ok(a.sources.length>=1,a.slug);assert.ok(a.description.length<=170,`${a.slug}: ${a.description.length}`);
    assert.doesNotMatch(a.body+a.short,/\b\d+(\.\d+)?\s?(mg|ml|mcg|g)\b/i,a.slug);
    const r=await get("/guides/"+a.slug);assert.equal(r.status,200);const html=await r.text();
    for(const s of a.sources)assert.ok(html.includes(s.url.replace(/&/g,"&amp;")),s.url);
    const person=a.lane!=="pets";assert.match(html,new RegExp(`how it went for ${person?"you":"your "+(a.topic.startsWith("pets/cats/")?"cat":"dog")},`));assert.doesNotMatch(html,/which result you see/);
    assert.match(html,person?/Not yet reviewed by a doctor/:/Not yet reviewed by a veterinarian/);if(person)assert.doesNotMatch(html,/\b(dogs?|cats?) like yours|your dog|24-hour vet/);
  }
});
test("no topic shows an internal note, even when the database copy is old", async()=>{
  for(const t of topics)assert.doesNotMatch(t.ti+" "+t.q,/\(restricted|no detail\)/i,t.t);
  const html=await (await get("/food",[{topic:"other/food/caffeine-pills-powder",title:"Caffeine pills or powder",question:"(restricted, no detail)"}])).text();
  assert.doesNotMatch(html,/restricted, no detail/);assert.match(html,/Caffeine pills or powder/);
});
test("each guide is linked from its own topic page and from close topics about the same animal", async()=>{
  const link=async t=>(await (await get("/t/"+t)).text()).match(/Our guide: <a href="\/guides\/([^"]+)"/)?.[1];
  for(const a of ARTICLES)assert.equal(await link(a.topic),a.slug,a.topic);
  assert.equal(await link("pets/dogs/rat-poison-bromethalin"),"dog-ate-rat-poison");
  assert.equal(await link("pets/cats/rat-or-mouse-poison"),undefined);
});
test("the rat poison guide keeps its safety steps for gas-forming bait", ()=>{
  const g=ARTICLES.find(a=>a.slug==="dog-ate-rat-poison");
  assert.match(g.body,/don't give any food/);assert.match(g.body,/windows open/);assert.match(g.body,/There is no antidote/);
});
test("the survey only promises a result when the topic has enough reports", async()=>{
  const at=n=>{const e=env();e.VAULT.get=async k=>k.startsWith("mig:")?"done":k==="sum:t:pets/dogs/raisins"?{n,o:{fine:n}}:null;return e;};
  const page=async n=>(await worker.fetch(new Request("https://ethicaldatasource.com/t/pets/dogs/raisins"),at(n))).text();
  const few=await page(3);assert.match(few,/Send my answers/);assert.doesNotMatch(few,/Show my result|see your result/);assert.match(few,/once a topic has 10 reports/);
  const many=await page(10);assert.match(many,/Show my result/);assert.doesNotMatch(many,/Send my answers|once a topic has 10 reports/);
});
test("the vitamin D guide puts emergency signs first and doesn't claim a cause", ()=>{
  const g=ARTICLES.find(a=>a.slug==="vitamin-d-heart-palpitations");
  assert.match(g.short,/Call 911/);assert.ok(g.body.indexOf("Call 911")<g.body.indexOf("Can vitamin D cause it"));assert.match(g.body,/small enough to be chance/);assert.match(g.body,/call them before you stop/);assert.doesNotMatch(g.short+g.body,/\bIU\b/);
});
