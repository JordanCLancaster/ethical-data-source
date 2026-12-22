import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const {outputFiles:[f]}=await build({entryPoints:["src/index.ts"], external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));
const topics=JSON.parse(readFileSync("src/topics.json","utf8"));
const covered=new Set(JSON.parse(readFileSync("src/public-records.json","utf8")).flatMap(r=>r.topics));
// Fake storage that answers the category page's topic list from the built-in topics.
const env=(extra=[])=>({CORE:{batch:async()=>[],prepare(sql){let args=[];return {bind(...a){args=a;return this},first:async()=>null,run:async()=>({success:true}),
  all:async()=>({results:/FROM topics WHERE lane=\?/.test(sql)?[...topics.filter(t=>t.l===args[0]).map(t=>({topic:t.t,title:t.ti,question:t.q})),...extra]:[]})}}},
  VAULT:{get:async k=>k.startsWith("mig:")?"done":null,put:async()=>{}},ASSETS:{fetch:async()=>new Response("",{status:404})}});
const get=(path,extra)=>worker.fetch(new Request("https://ethicaldatasource.com"+path),env(extra));
const SHELVES={food:["food"],beauty:["nails","hair","hair-dye","lashes","brows","skincare","sunscreen","deodorant","cosmetics","tattoo","piercing","laser","injectables"],
  shopping:["delivery","returns","payments","subscriptions","warranty","insurance","telecom","housing","moving"]};
const ldOf=html=>[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>JSON.parse(m[1]));

test("every topic that was under Something else sits on exactly one named shelf", async()=>{
  const seen=new Map();
  for(const [k,groups] of Object.entries(SHELVES)){
    const r=await get("/"+k);assert.equal(r.status,200,k);const html=await r.text();
    const want=topics.filter(t=>t.l==="other"&&groups.includes(t.t.split("/")[1])).map(t=>t.t).sort();
    const got=[...html.matchAll(/class="trow" href="\/t\/([^"]+)"/g)].map(m=>m[1]).sort();
    assert.deepEqual(got,want,k);for(const t of got){assert.ok(!seen.has(t),t);seen.set(t,k);}
  }
  assert.equal(seen.size,topics.filter(t=>t.l==="other").length);
});
test("category pages have their own title, description, canonical address and breadcrumb", async()=>{
  const titles=new Set();
  for(const p of ["pets","supplements","prescriptions","cars","appliances","diy","food","beauty","shopping"]){
    const html=await (await get("/"+p)).text();
    const title=html.match(/<title>([^<]+) \| /)[1];titles.add(title);assert.ok(title.length<=62,`${p}: ${title.length}`);
    const desc=html.match(/<meta name="description" content="([^"]+)"/)[1];assert.ok(desc.length>=100&&desc.length<=175,`${p}: ${desc.length}`);
    assert.match(html,new RegExp(`<link rel="canonical" href="https://ethicaldatasource\\.com/${p}">`));
    const ld=ldOf(html);assert.ok(ld.some(x=>x["@type"]==="BreadcrumbList"));assert.ok(ld.some(x=>x["@type"]==="CollectionPage"));
    assert.equal((html.match(/<h1\b/g)||[]).length,1);
  }
  assert.equal(titles.size,9);
});
test("the old address still works, and topics people start themselves still have a home", async()=>{
  const empty=await get("/other");assert.equal(empty.status,200);assert.equal(empty.headers.get("x-robots-tag"),"noindex, follow");
  const html=await empty.text();for(const k of Object.keys(SHELVES))assert.match(html,new RegExp(`href="/${k}"`));
  const own=await get("/other",[{topic:"other/new/odd-thing",title:"An odd thing happened",question:"Has it happened to you?"}]);
  assert.equal(own.headers.get("x-robots-tag"),null);assert.match(await own.text(),/An odd thing happened/);
});
test("home, explore and sitemap show the named categories, and no made-up lane address resolves", async()=>{
  for(const p of ["/","/explore"]){const html=await (await get(p)).text();
    for(const k of Object.keys(SHELVES))assert.match(html,new RegExp(`class="tile" href="/${k}"`),p);
    assert.doesNotMatch(html,/class="tile" href="\/other"/);
    const n=[...html.matchAll(/class="tile"[\s\S]*?class="tq">(\d+) topics/g)].reduce((s,m)=>s+Number(m[1]),0);assert.equal(n,topics.length,p);}
  const xml=await (await get("/sitemap.xml")).text();
  for(const k of Object.keys(SHELVES))assert.match(xml,new RegExp(`<loc>https://ethicaldatasource\\.com/${k}</loc>`));
  assert.doesNotMatch(xml,/ethicaldatasource\.com\/other<\/loc>/);
  for(const p of ["/constructor","/toString","/money"])assert.equal((await get(p)).status,404,p);
});
test("a topic links to its category and to related topics that already have a record", async()=>{
  for(const [t,place] of [["other/food/expired-milk","food"],["pets/dogs/sock","pets"],["other/insurance/renters-theft-from-car","shopping"]]){
    const r=await get("/t/"+t);assert.equal(r.status,200);const html=await r.text();
    assert.match(html,new RegExp(`class="topic-tag"><a href="/${place}">`));
    const rel=[...html.slice(html.indexOf('id="related-title"')).matchAll(/class="trow" href="\/t\/([^"]+)"/g)].map(m=>m[1]);
    assert.ok(rel.length>=3&&rel.length<=5,t);assert.ok(!rel.includes(t));for(const x of rel)assert.ok(covered.has(x),x);
    const trail=ldOf(html).find(x=>x["@type"]==="BreadcrumbList").itemListElement;
    assert.equal(trail[1].item,`https://ethicaldatasource.com/${place}`);assert.equal(trail[2].item,`https://ethicaldatasource.com/t/${t}`);
  }
});
test("related topics are close ones, not just the same animal in alphabetical order", async()=>{
  const rel=async t=>{const h=await (await get("/t/"+t)).text(),i=h.indexOf('id="related-title"');return i<0?[]:[...h.slice(i).matchAll(/class="trow" href="\/t\/([^"]+)"/g)].map(m=>m[1]);};
  const raisins=await rel("pets/dogs/raisins");assert.equal(raisins[0],"pets/dogs/single-grape");assert.ok(!raisins.includes("pets/dogs/anxious-itchy-after-dental"));
  assert.ok((await rel("pets/dogs/xylitol-gum")).slice(0,3).every(t=>t.startsWith("pets/dogs/xylitol-")));
  assert.ok((await rel("other/food/expired-milk")).every(t=>t.startsWith("other/food/")));
});
test("sitemap dates come from each topic's own records", async()=>{
  const xml=await (await get("/sitemap.xml")).text();
  const dates=new Set([...xml.matchAll(/\/t\/[^<]+<\/loc><lastmod>([^<]+)/g)].map(m=>m[1]));
  assert.ok(dates.size>1);for(const d of dates)assert.match(d,/^2026-\d\d-\d\d$/);
});
