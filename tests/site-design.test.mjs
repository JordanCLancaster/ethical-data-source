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
