import assert from "node:assert/strict";
import { build } from "esbuild";
import { test } from "node:test";
const load=async e=>{const {outputFiles:[f]}=await build({entryPoints:[e],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});return import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));};
const {default:worker}=await load("src/index.ts");const {viaFromCall,withVia}=await load("src/via.ts");
const O="https://ethicaldatasource.com";
function env(){const saved=[],raw=[];return {saved,raw,CORE:{batch:async()=>[],prepare(sql){let a=[];return {bind(...x){a=x;return this},first:async()=>null,run:async()=>{if(/INSERT INTO reports/.test(sql))saved.push(a);return {success:true}},all:async()=>({results:/topics_fts/.test(sql)?[{topic:"pets/dogs/sock",title:"Dog swallowed a sock"}]:[]})}}},
  VAULT:{get:async k=>k.startsWith("mig:")?"done":null,put:async()=>{},delete:async()=>{}},RAW:{put:async(k,v)=>raw.push(JSON.parse(v))},AUDIT:{put:async()=>{}}};}
const rpc=async(path,name,args,{ua="node",meta}={})=>(await (await worker.fetch(new Request(O+path,{method:"POST",headers:{"content-type":"application/json","user-agent":ua},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name,arguments:args,_meta:meta}})}),env())).json()).result;
const get=async p=>worker.fetch(new Request(O+p),env());
test("each app's own address decides the tag, then what the request says, then a plain fallback",()=>{
  assert.equal(viaFromCall("/mcp/grok","Claude-User",null),"grok");assert.equal(viaFromCall("/mcp","x",{"openai/userAgent":"ChatGPT"}),"chatgpt");
  assert.equal(viaFromCall("/mcp","Claude-User/1.0",null),"claude");assert.equal(viaFromCall("/mcp","python-httpx",undefined),"ai-app");
  assert.equal(withVia(O+"/t/a?x=1#survey","claude"),O+"/t/a?x=1&via=claude#survey");assert.equal(withVia(O+"/t/a?via=grok","claude"),O+"/t/a?via=claude");
});
test("every link in every tool, in the text and on the card, carries the tag",async()=>{
  for(const [path,tag] of [["/mcp/claude","claude"],["/mcp/chatgpt","chatgpt"],["/mcp/grok","grok"],["/mcp","ai-app"]])
    for(const [n,a] of [["search_topics",{query:"sock"}],["get_topic_result",{topic:"pets/dogs/raisins"}],["start_report",{topic:"pets/dogs/sock"}],["start_report",{}]]){
      const r=await rpc(path,n,a);
      for(const s of [r.content[0].text,JSON.stringify(r.structuredContent)]){const urls=s.match(/https:\/\/ethicaldatasource\.com\/[^\s"\\]*/g);assert.ok(urls.length);for(const u of urls)assert.ok(u.includes("via="+tag),`${path} ${n} ${u}`);}
    }
  assert.equal((await worker.fetch(new Request(O+"/mcp/nonsense",{method:"POST",body:"{}"}),env())).status,404);
});
test("the tag follows the visitor through links and forms, says so, and can be left out",async()=>{
  for(const p of ["/t/pets/dogs/raisins","/report?topic=pets%2Fdogs%2Fsock"]){
    const h=await (await get(p+(p.includes("?")?"&":"?")+"via=claude")).text();
    assert.equal((h.match(/name="via" value="claude"/g)||[]).length,1,p);assert.match(h,/<input type="checkbox" name="via" value="claude" checked>/);
    assert.ok(h.indexOf("Include the app name (Claude)")<h.indexOf('id="consent-box"'),p);assert.match(h,/Uncheck to leave it out/);
    const plain=await (await get(p)).text();assert.doesNotMatch(plain,/name="via"|Include the app name/);
  }
  const g=await (await get("/guides/dog-ate-grapes-or-raisins?via=chatgpt")).text();assert.match(g,/href="\/t\/pets\/dogs\/raisins\?via=chatgpt#survey"/);assert.match(g,/rel="canonical" href="https:\/\/ethicaldatasource\.com\/guides\/dog-ate-grapes-or-raisins"/);
  assert.doesNotMatch(await (await get('/t/pets/dogs/raisins?via="><script>x')).text(),/name="via"/);
});
const send=async(path,fields)=>{const e=env();const r=await worker.fetch(new Request(O+path,{method:"POST",headers:{origin:O,"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams(fields)}),e);return {e,r};};
test("the tag is saved with a full report, unknown tags are dropped, and no tag means nothing extra",async()=>{
  const base={topic:"pets/dogs/sock",outcome:"fine",age_ok:"1",consent_ok:"1"};
  let {e}=await send("/report",{...base,via:"claude"});assert.equal(e.raw[0].via,"claude");assert.ok(e.saved[0].some(x=>typeof x==="string"&&x.includes('"via":"claude"')));
  ({e}=await send("/report",{...base,via:"evil<b>"}));assert.equal(e.raw[0].via,undefined);assert.ok(!JSON.stringify(e.saved).includes("evil"));
  ({e}=await send("/report",base));assert.ok(!("via" in e.raw[0]));
});
test("the tag survives the survey, including its check-your-answers page, and the package theft form",async()=>{
  const names=h=>[...new Set([...h.matchAll(/<input type="radio" name="(a_[a-z0-9_]+)" value="([^"]+)"/g)].map(m=>m[1]))];
  const page=await (await get("/t/pets/dogs/raisins?via=grok")).text(),first=n=>page.match(new RegExp(`name="${n}" value="([^"]+)"`))[1];
  const f={mode:"done",via:"grok",age_ok:"1",consent_ok:"1",release_ok:"1",t0:String(Date.now()-600000),outcome:first("outcome"),care:first("care"),lasting:first("lasting"),...Object.fromEntries(names(page).map(n=>[n,first(n)]))};
  let {r,e}=await send("/t/pets/dogs/raisins",{...f,t0:String(Date.now()-500)});assert.match(await r.text(),/<input type="checkbox" name="via" value="grok" checked>/);assert.equal(e.raw.length,0);
  const {via,...withoutVia}=f;({e}=await send("/t/pets/dogs/raisins",{...withoutVia,checked:"1"}));assert.equal(e.raw[0].via,undefined);
  ({e}=await send("/t/pets/dogs/raisins",f));assert.equal(e.raw[0].via,"grok");
});

test("search retains attribution and final unselected report POST stores no tag",async()=>{
 const landing=await (await get("/report?via=chatgpt")).text();
 assert.match(landing,/action="\/report\/search\?via=chatgpt"/);
 const {r}=await send("/report/search?via=chatgpt",{q:"Dog swallowed a sock"});
 const results=await r.text();assert.match(results,/href="\/t\/pets\/dogs\/sock\?via=chatgpt"/);
 const {e}=await send("/report?via=chatgpt",{topic:"pets/dogs/sock",outcome:"fine",age_ok:"1",consent_ok:"1"});
 assert.equal(e.raw[0].via,undefined);
});
