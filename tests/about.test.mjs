import assert from "node:assert/strict";
import { build } from "esbuild";
import { test } from "node:test";
const {outputFiles:[f]}=await build({entryPoints:["src/index.ts"],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));
const env={CORE:{batch:async()=>[],prepare(){return {bind(){return this},first:async()=>null,run:async()=>({success:true}),all:async()=>({results:[]})}}},VAULT:{get:async k=>k.startsWith("mig:")?"done":null,put:async()=>{}}};
const get=async p=>{const r=await worker.fetch(new Request("https://ethicaldatasource.com"+p),env);return {r,html:await r.text()};};
test("About and the health data policy are live, linked from the home page and in the sitemap", async()=>{
  const home=(await get("/")).html,xml=(await get("/sitemap.xml")).html;
  for(const p of ["/about","/health-data-privacy"]){
    const {r,html}=await get(p);assert.equal(r.status,200,p);assert.equal(r.headers.get("x-robots-tag"),null);
    assert.equal((html.match(/<h1\b/g)||[]).length,1,p);
    assert.match(html,/Global Panopticon LLC, doing business as Ethical Data Source/);
    assert.match(html,/hello@ethicaldatasource\.com/);
    assert.ok(home.includes(`href="${p}"`),p);assert.ok(xml.includes(`https://ethicaldatasource.com${p}</loc>`),p);
    assert.doesNotMatch(html,/\[ \]|DRAFT|\bregistered DBA\b|Olive Ave|Lancaster/);
  }
});
test("internal links on both pages resolve", async()=>{
  for(const p of ["/about","/health-data-privacy"]){
    const {html}=await get(p);const main=html.slice(html.indexOf("<main"),html.indexOf("</main>"));
    for(const m of main.matchAll(/href="(\/[^"#]*)/g)){const {r}=await get(m[1]);assert.ok(r.status<400,`${p} -> ${m[1]} ${r.status}`);}
  }
});
test("the Terms, like the Privacy Policy, only allow research sharing when the optional box is ticked", async()=>{
  const {readFileSync}=await import("node:fs");const legal=readFileSync("src/legal.md","utf8");
  assert.match(legal,/Only if you ticked the optional research box, your de-identified/);assert.doesNotMatch(legal,/research access\.\*\* De-identified/);
});
