import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const {outputFiles:[f]}=await build({entryPoints:["src/index.ts"], external: ["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));
const fake=(summary)=>({CORE:{batch:async()=>[],prepare(){return {bind(){return this},first:async()=>null,all:async()=>({results:[]}),run:async()=>({success:true})}}},VAULT:{get:async k=>k.startsWith("mig:")?"done":k.startsWith("sum:t:")?summary:null,put:async()=>{}},MIN_REPORTS_TO_PUBLISH:"10"});
const request=async (path,source)=>worker.fetch(new Request("https://ethicaldatasource.com"+path),fake(source));
test("homepage, search, topic, and report share the site design and preserve Ed branding", async()=>{
  for(const path of ["/","/explore","/search?q=grape","/t/pets/dogs/single-grape","/report"]){
    const r=await request(path);assert.equal(r.status,200,path);const html=await r.text();
    assert.match(html,/<body class="site-design">/);assert.match(html,/class="logo"[^>]*>[\s\S]*?Ed's Ethical Data Source<\/a>/);
    assert.match(html,/<script src="\/app\.js" defer>/);
    if(path==="/")assert.equal((html.match(/role="search"/g)||[]).length,1);
  }
});
test("the approved topic layout keeps safety, outcomes and report choices independent", async()=>{
  const r=await request("/t/pets/dogs/single-grape",{n:9,o:{fine:9}});const html=await r.text();
  // Topics with a public record can be indexed. Below the threshold and with no record, a topic stays "noindex".
  const covered=new Set(JSON.parse(readFileSync("src/public-records.json","utf8")).flatMap(x=>x.topics));
  assert.equal(r.headers.get("x-robots-tag"),covered.has("pets/dogs/single-grape")?null:"noindex, follow");
  const empty=JSON.parse(readFileSync("src/topics.json","utf8")).find(t=>t.t.startsWith("pets/dogs/")&&!covered.has(t.t));
  if(empty)assert.equal((await request("/t/"+empty.t,{n:9,o:{fine:9}})).headers.get("x-robots-tag"),"noindex, follow",empty.t);
  assert.ok(html.indexOf("Grapes can be toxic to dogs")< html.indexOf("tel:+18884264435"));
  assert.match(html,/ASPCA source/); assert.match(html,/Call local clinics to confirm availability/);
  assert.match(html,/Alternative: <a href="tel:\+18557647661">Pet Poison Helpline/);
  assert.match(html,/id="reported-outcomes"/);assert.match(html,/href="#survey"/);
  assert.ok(html.indexOf('id="reported-outcomes"')< html.indexOf('id="qform"'));
  assert.match(html,/Not enough firsthand reports to show outcomes yet/);assert.doesNotMatch(html,/9 published reports/);
  assert.match(html,/data-topic-share="https:\/\/ethicaldatasource\.com\/t\/pets\/dogs\/single-grape"/);
  assert.match(html,/data-eds-map="24-hour emergency veterinarian"/);
  assert.match(html,/name="consent_ok"/);
});
test("public outcomes still observe the configured threshold; non-urgent appliance pages have no urgent banner", async()=>{
  const r=await request("/t/appliances/washer/front-load-mold-smell",{n:10,o:{fine:10}});const html=await r.text();
  assert.match(html,/10 published reports/);assert.doesNotMatch(html,/aria-label="Emergency help"/);
});

test("home features public evidence, not a misleading community-only metric or hazardous search examples", async()=>{
  const html=await (await request("/")).text();
  assert.match(html,/Find out what happened to others/);
  // The count grows as public records are added, so check it against the data instead of a fixed number.
  const withData=new Set(JSON.parse(readFileSync("src/public-records.json","utf8")).flatMap(r=>r.topics)).size;
  const shown=Number(html.match(/Browse ([\d,]+) topics with summaries from government sources and published studies/)?.[1].replace(",",""));
  assert.ok(shown>=171&&shown<=withData+1,`shown ${shown}, in data ${withData}`);
  assert.match(html,/href="\/public-records"/);
  assert.doesNotMatch(html,/Across the whole site:|Mixed bleach and ammonia|Reading font:/);
  assert.match(html,/href="\/accessibility"/);
  assert.match(html,/Ethical Data Source is operated by Global Panopticon LLC/);
  assert.doesNotMatch(html,/doing business as|registered DBA/i);
});
test("official directory exposes source, date and units without treating recall coverage as case counts", async()=>{
  const html=await (await request("/public-records")).text();
  assert.match(html,/About 481,000/);
  assert.match(html,/Fire or explosion reports received by Anker/);
  assert.match(html,/>33<\/dd>/);
  assert.match(html,/September 18, 2025/);
  assert.match(html,/www\.cpsc\.gov\/Recalls\/2025\//);
  assert.match(html,/not units that failed/);
  const result=await (await request("/public-records?q=power+bank")).text();
  assert.match(result,/\d+ matching topics? for “power bank”/);
  assert.match(result,/href="\/t\/appliances\/charger\/power-bank-overheated#public-records"/);
  const h=await (await request("/t/appliances/charger/power-bank-overheated")).text();
  assert.match(h,/Official recall notice/);
  assert.match(h,/Not enough firsthand reports/);
  assert.ok(h.indexOf('id="public-records"')<h.indexOf('id="reported-outcomes"'));
});
test("display controls are available without putting unexplained font switches in every footer", async()=>{
  const html=await (await request("/accessibility")).text();
  assert.match(html,/Display settings/);
  assert.match(html,/data-font="std"/);
  assert.match(html,/data-font="lx"/);
  assert.match(html,/Your preference is saved in this browser/);
});

test("functional icons keep accessible text and distinguish checking states by shape", async()=>{
  const home=await (await request("/")).text();
  assert.match(home,/href="\/report"><svg data-ui-icon="pen-line"[^>]*aria-hidden="true"/);
  assert.match(home,/data-ui-icon="search"/);
  assert.match(home,/class="start-topic-link"/);
  assert.match(home,/--topic-ink:#493452;--topic-bg:#f5eef7/);
  assert.doesNotMatch(home,/start-topic-notice\{border-left:3px solid var\(--slate\)/);
  const topic=await (await request("/t/pets/dogs/single-grape")).text();
  for(const name of ["phone","locate","map-pin","link","bar-chart-3","pen-line"]) {
    assert.ok(topic.includes('data-ui-icon="'+name+'"'),name);
  }
  const legend=await (await request("/how-we-check")).text();
  for(const [cls,name,label] of [["vok","check","Confirmed"],["vpart","attention","Partial support"],["vbad","x","Not supported"],["vpend","clock","Pending"]]){
    assert.match(legend,new RegExp('class="vd '+cls+'"[^>]*><svg data-ui-icon="'+name+'"[^>]*aria-hidden="true"[^>]*>[\\s\\S]*?<strong>'+label+':'));
  }
});
