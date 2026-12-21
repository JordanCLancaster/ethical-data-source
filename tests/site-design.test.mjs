import assert from "node:assert/strict";
import { build } from "esbuild";
import { test } from "node:test";
const {outputFiles:[f]}=await build({entryPoints:["src/index.ts"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));
const fake=(summary)=>({CORE:{batch:async()=>[],prepare(){return {bind(){return this},first:async()=>null,all:async()=>({results:[]}),run:async()=>({success:true})}}},VAULT:{get:async k=>k.startsWith("mig:")?"done":k.startsWith("sum:t:")?summary:null,put:async()=>{}},MIN_REPORTS_TO_PUBLISH:"10"});
const request=async (path,source)=>worker.fetch(new Request("https://ethicaldatasource.com"+path),fake(source));
test("homepage, search, topic, report, and account share the site design and preserve Ed branding", async()=>{
  for(const path of ["/","/explore","/search?q=grape","/t/pets/dogs/single-grape","/report","/account"]){
    const r=await request(path);assert.equal(r.status,200,path);const html=await r.text();
    assert.match(html,/<body class="site-design">/);assert.match(html,/class="logo"[^>]*>[\s\S]*?Ed's Ethical Data Source<\/a>/);
    assert.match(html,/<script src="\/app\.js" defer>/);
    if(path==="/")assert.equal((html.match(/role="search"/g)||[]).length,1);
  }
});
test("the approved topic layout keeps safety, outcomes and report choices independent", async()=>{
  const r=await request("/t/pets/dogs/single-grape",{n:9,o:{fine:9}});const html=await r.text();
  assert.equal(r.headers.get("x-robots-tag"),"noindex, follow");
  assert.ok(html.indexOf("Grapes can be toxic to dogs")< html.indexOf("tel:+18884264435"));
  assert.match(html,/ASPCA source/); assert.match(html,/Call local clinics to confirm availability/);
  assert.match(html,/Alternative: <a href="tel:\+18557647661">Pet Poison Helpline/);
  assert.match(html,/id="reported-outcomes"/);assert.match(html,/<details class="report-accordion" id="survey"><summary><strong>Start a report<\/strong>/);
  assert.equal((html.match(/>Start a report</g)||[]).length,1);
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
  assert.match(html,/171 topics with source-linked records/);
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
  assert.match(result,/1 matching topic/);
  assert.match(result,/href="\/t\/appliances\/charger\/power-bank-overheated\?via=records#public-records"/);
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

test("mobile navigation identifies the current destination without changing the owl", async () => {
  const h=await (await request("/account")).text();
  assert.match(h,/<a href="\/account" aria-current="page">/);
  assert.match(h,/<span>Privacy<\/span>/);
  assert.ok(h.indexOf("Email me a code") < h.indexOf("manage a report using its private code"));
});
test("package theft shows reporting rather than unrelated poison-control actions", async () => {
  const h=await (await request("/t/other/delivery/porch-theft-camera-evidence")).text();
  assert.doesNotMatch(h,/class="paths-help care-contact"|<h2>Emergency services<\/h2>/);
  assert.match(h,/class="report-accordion" id="survey"><summary><strong>Start a report/);
  assert.match(h,/Send report for review/);
});

test("only public report totals enter structured topic metadata", async () => {
  const low=await (await request("/t/appliances/washer/front-load-mold-smell",{n:6,o:{fine:6}})).text();
  assert.doesNotMatch(low,/6 reports so far|6 published reports/);
  const high=await (await request("/t/appliances/washer/front-load-mold-smell",{n:10,o:{fine:10}})).text();
  assert.match(high,/10 reports so far/);
});
test("records open the source on the topic and offer a category return without opening the report", async () => {
  const directory=await request("/public-records?lane=appliances");
  const h=await directory.text();
  assert.equal(directory.headers.get("x-robots-tag"),"noindex");
  assert.match(h,/1 matching topic in Appliances and electronics/);
  assert.doesNotMatch(h,/<details class="evidence-group"[^>]*><summary>Pets/);
  assert.match(h,/power-bank-overheated\?via=records#public-records/);
  const topic=await (await request("/t/appliances/charger/power-bank-overheated?via=records")).text();
  assert.match(topic,/href="\/public-records\?lane=appliances">Back to public records in Appliances and electronics/);
  assert.match(topic,/<details class="report-accordion" id="survey">/);
});
test("a guide gives the short answer and sources without requiring a report",async()=>{
  const h=await (await request("/guides/dog-ate-chocolate")).text();
  assert.match(h,/id="short-answer">The short answer/);
  assert.ok(h.indexOf("id=\"short-answer\"")<h.indexOf("<h2>Sources</h2>"));
  assert.match(h,/#reported-outcomes">See reported outcomes/);
  assert.match(h,/#survey">Start a report/);
  assert.doesNotMatch(h,/Your answers decide which result you see/);
});
test("privacy instructions reflect the report modes and preserve the guest entry",async()=>{
  const h=await (await request("/anonymous")).text();
  assert.match(h,/href="\/report\?anonymous=1">Start an anonymous report/);
  assert.match(h,/Stay anonymous with follow-up/);
  assert.match(h,/doesn’t hide your activity from every service/);
  assert.doesNotMatch(h,/uncheck|hides your internet address from any site/);
});

test("a recall is searchable by brand, model, and notice number without escaping the category",async()=>{
  for(const q of ["Anker","A1647","25-466"]){
    const h=await (await request("/public-records?q="+q+"&lane=appliances")).text();
    assert.match(h,/1 matching topic in Appliances and electronics/);
    assert.match(h,/power-bank-overheated\?via=records#public-records/);
  }
  const wrong=await (await request("/public-records?q=A1647&lane=pets")).text();
  assert.match(wrong,/0 matching topics in Pets/);
  assert.doesNotMatch(wrong,/power-bank-overheated/);
});
