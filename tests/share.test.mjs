import assert from "node:assert/strict";
import { build } from "esbuild";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
const {outputFiles:[f]}=await build({entryPoints:["src/index.ts"],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));
const {outputFiles:[g]}=await build({entryPoints:["src/share.ts"],bundle:true,format:"esm",write:false});
const share=await import("data:text/javascript;base64,"+Buffer.from(g.contents).toString("base64"));
const env={CORE:{batch:async()=>[],prepare(){return {bind(){return this},first:async()=>null,all:async()=>({results:[]}),run:async()=>({success:true})}}},VAULT:{get:async k=>k.startsWith("mig:")?"done":null,put:async()=>{}},MIN_REPORTS_TO_PUBLISH:"10"};
const get=async p=>(await worker.fetch(new Request("https://ethicaldatasource.com"+p),env)).text();
const topics=JSON.parse(readFileSync("src/topics.json","utf8"));
const urls=h=>[...h.matchAll(/data-share-url="([^"]*)"/g)].map(m=>m[1]);
test("public pages have a share button that points at the page itself",async()=>{
  for(const p of ["/","/explore","/pets","/guides","/public-records","/support","/witness"]){
    const h=await get(p);assert.deepEqual(urls(h),["https://ethicaldatasource.com"+p],p);assert.doesNotMatch(h,/<!--share-->/);
  }
  const t=urls(await get("/t/pets/dogs/sock"));assert.ok(t.length>=2);for(const u of t)assert.equal(u,"https://ethicaldatasource.com/t/pets/dogs/sock?from=share");
});
test("a guide asks the same question as its topic, and a shared guide link leads to the survey",async()=>{
  const n=await get("/guides/dog-swallowed-a-sock"),s=await get("/guides/dog-swallowed-a-sock?from=share");
  assert.deepEqual(urls(n),["https://ethicaldatasource.com/guides/dog-swallowed-a-sock?from=share"]);
  assert.match(n,/counts how it turned out for real people\. Can you answer a few quick questions/);assert.doesNotMatch(n,/in plain words and shows/);
  assert.match(n,/Been through this\? <a href="\/t\/pets\/dogs\/sock#survey">/);assert.doesNotMatch(n,/Someone shared this with you/);
  assert.match(s,/Someone shared this with you/);assert.match(s,/class="btn" href="\/t\/pets\/dogs\/sock#survey">Yes, I'll answer/);
  assert.match(s,/<link rel="canonical" href="https:\/\/ethicaldatasource\.com\/guides\/dog-swallowed-a-sock">/);
  assert.ok(existsSync("public"+n.match(/og:image" content="https:\/\/ethicaldatasource\.com([^"]+)"/)[1]));assert.match(n,/og\/t\/pets\/dogs\/sock\.png/);
});
test("the share button at the top of a page is a small labelled symbol",async()=>{
  for(const p of ["/","/pets","/guides/dog-swallowed-a-sock","/t/pets/dogs/sock"]){const h=await get(p);assert.match(h,/<button aria-label="Share this page"[^>]*share-icon[^>]*><svg[\s\S]*?<\/svg><\/button>/,p);}
});
test("private and one-person pages have no share button",async()=>{
  for(const p of ["/my","/account","/report","/report?new=1","/search?q=grape","/api/suggest?q=grape","/not-a-page"]){const h=await get(p);assert.equal(urls(h).length,0,p);assert.doesNotMatch(h,/<!--share-->/);}
});
test("a shared topic link asks the question up top and opens the answers; the normal page doesn't",async()=>{
  const s=await get("/t/pets/dogs/sock?from=share");assert.match(s,/Someone shared this with you/);assert.match(s,/id="survey" open/);
  assert.ok(s.indexOf("tel:+18884264435")<s.indexOf("Someone shared this with you"),"emergency help stays first");
  assert.match(s,/<link rel="canonical" href="https:\/\/ethicaldatasource\.com\/t\/pets\/dogs\/sock">/);
  assert.doesNotMatch(await get("/t/pets/dogs/sock"),/Someone shared this with you/);
});
test("the ready-made message fits in one X post for every topic",()=>{
  for(const t of topics){const d=share.topicShareData("https://ethicaldatasource.com",t);assert.ok(d.text.length<=256,`${t.t}: ${d.text.length}`);}
});
test("every topic has its own preview picture, drawn with its current title",()=>{
  const list=JSON.parse(readFileSync("scripts/share-cards.json","utf8"));
  for(const t of topics){assert.ok(existsSync(`public/og/t/${t.t}.png`),`${t.t}: run node scripts/share-cards.mjs`);assert.equal(list[t.t]?.split("|").slice(1).join("|"),t.ti,`${t.t}: renamed, run node scripts/share-cards.mjs`);}
});
test("the share sheet loads nothing from a social app",()=>{
  const js=readFileSync("public/share.js","utf8");
  assert.doesNotMatch(js,/createElement\("script"|createElement\("iframe"|fetch\(|sdk\.|innerHTML/);
  for(const s of ["facebook.com/sharer","x.com/intent/post","wa.me/","t.me/share/url","snapchat.com/scan?attachmentUrl=","sms:","mailto:","threads.com/intent/post","bsky.app/intent/compose","reddit.com/submit","nextdoor.com/sharekit"])assert.ok(js.includes(s),s);
  assert.match(js,/noopener noreferrer/);
});
