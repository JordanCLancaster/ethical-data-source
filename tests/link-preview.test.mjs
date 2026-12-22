import assert from "node:assert/strict";
import { build } from "esbuild";
import { test } from "node:test";
const {outputFiles:[f]}=await build({entryPoints:["src/index.ts"],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));
const env={CORE:{batch:async()=>[],prepare(){return {bind(){return this},first:async()=>null,all:async()=>({results:[]}),run:async()=>({success:true})}}},VAULT:{get:async k=>k.startsWith("mig:")?"done":null,put:async()=>{}},MIN_REPORTS_TO_PUBLISH:"10"};
const get=async p=>worker.fetch(new Request("https://ethicaldatasource.com"+p),env);
const tags=(h,k)=>[...h.matchAll(new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)">`,"g"))].map(m=>m[1]);
test("public pages carry one full set of link preview tags in the raw HTML",async()=>{
  for(const p of ["/","/guides","/guides/dog-ate-chocolate","/explore","/privacy","/terms","/support","/t/pets/dogs/single-grape","/t/appliances/tv/repair-vs-replace"]){
    const r=await get(p);assert.equal(r.status,200,p);const h=await r.text();const head=h.slice(0,h.indexOf("</head>"));
    for(const k of ["og:title","og:description","og:url","og:image","og:image:alt","twitter:card","twitter:title","twitter:description","twitter:image","twitter:image:alt"])assert.equal(tags(head,k).length,1,`${p} ${k}`);
    assert.equal(tags(head,"og:url")[0],"https://ethicaldatasource.com"+p);
    const c=head.match(/<link rel="canonical" href="([^"]+)">/);if(c)assert.equal(tags(head,"og:url")[0],c[1],p);
    assert.equal(tags(head,"twitter:title")[0],tags(head,"og:title")[0]);assert.equal(tags(head,"twitter:description")[0],tags(head,"og:description")[0]);
    const pic="https://ethicaldatasource.com"+(p==="/guides/dog-ate-chocolate"?"/og/t/pets/dogs/dark-chocolate.png":p.startsWith("/t/")?`/og${p}.png`:"/brand/og.png");assert.equal(tags(head,"twitter:image")[0],pic,p);assert.equal(tags(head,"og:image")[0],pic,p);assert.doesNotMatch(h,/<!--card:/);assert.equal(tags(head,"twitter:card")[0],"summary_large_image");
    assert.doesNotMatch(h,/<!--og:url-->/);
  }
});
test("the address tag drops query strings, and missing pages don't get one",async()=>{
  assert.equal(tags(await (await get("/privacy?utm_source=x")).text(),"og:url")[0],"https://ethicaldatasource.com/privacy");
  const r=await get("/no-such-page");assert.equal(r.status,404);const h=await r.text();assert.equal(tags(h,"og:url").length,0);assert.doesNotMatch(h,/<!--og:url-->/);
});
