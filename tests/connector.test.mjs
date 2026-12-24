import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const {outputFiles:[f]}=await build({entryPoints:["src/index.ts"],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default:worker}=await import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));
const env=(n=0)=>({CORE:{batch:async()=>[],prepare(sql){return {bind(){return this},first:async()=>null,run:async()=>({success:true}),all:async()=>({results:/topics_fts/.test(sql)?[{topic:"other/food/expired-milk",title:"Drank milk past its date or sour milk"}]:[]})}}},
  VAULT:{get:async k=>k.startsWith("mig:")?"done":k==="sum:t:pets/dogs/raisins"?{n,o:{fine:n}}:null,put:async()=>{}}});
const call=async(method,params,n)=>(await (await worker.fetch(new Request("https://ethicaldatasource.com/mcp",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})}),env(n))).json());
const tool=async(name,args,n)=>(await call("tools/call",{name,arguments:args},n)).result;
test("every connector tool is titled, read-only and within the directory's name limit", async()=>{
  const {tools}=(await call("tools/list",{})).result;assert.equal(tools.length,3);
  for(const t of tools){assert.ok(t.name.length<=64);assert.ok(t.annotations.title);assert.equal(t.annotations.readOnlyHint,true);assert.equal(t.annotations.destructiveHint,false);}
});
test("a topic result gives emergency help first, then published records with their limits and sources, and our guide", async()=>{
  const r=await tool("get_topic_result",{topic:"pets/dogs/raisins"}),text=r.content[0].text,s=r.structuredContent;
  assert.match(text.split("\n")[0],/888\) 426-4435/);
  assert.equal(s.records.length,2);assert.match(text,/31,425/);assert.match(text,/don't prove grapes caused/);assert.match(text,/Source: Front Vet Sci/);
  assert.match(text,/guides\/dog-ate-grapes-or-raisins/);assert.match(text,/once a topic has 10 reports/);assert.doesNotMatch(text,/full breakdown/);assert.equal(s.enough,false);
  assert.ok(text.length<6000,String(text.length));
  const many=await tool("get_topic_result",{topic:"pets/dogs/raisins"},10);assert.match(many.content[0].text,/From our reporters: Most people/);assert.match(many.content[0].text,/full breakdown/);
});
test("the connector stays small for every topic and never fails on a real one", async()=>{
  for(const t of JSON.parse(readFileSync("src/topics.json","utf8"))){const r=await tool("get_topic_result",{topic:t.t});assert.ok(!r.isError,t.t);assert.ok(r.content[0].text.length<9000,`${t.t} ${r.content[0].text.length}`);}
  const bad=await tool("get_topic_result",{topic:"nope"});assert.equal(bad.isError,true);assert.match(bad.content[0].text,/search_topics/);
});
test("search names the shelf a topic sits on", async()=>{assert.equal((await tool("search_topics",{query:"old milk"})).structuredContent.results[0].area,"Food and drink");});
test("the setup page has the install link, the address, examples and support", async()=>{
  const r=await worker.fetch(new Request("https://ethicaldatasource.com/connect"),env());assert.equal(r.status,200);const h=await r.text();
  assert.match(h,/modal=add-custom-connector&(amp;)?connectorName=Ethical%20Data%20Source&(amp;)?connectorUrl=https%3A%2F%2Fethicaldatasource\.com%2Fmcp%2Fclaude/);
  assert.match(h,/part of any of them/);assert.match(h,/hello@ethicaldatasource\.com/);
  assert.match(await (await worker.fetch(new Request("https://ethicaldatasource.com/sitemap.xml"),env())).text(),/ethicaldatasource\.com\/connect</);
});
test("the card never gives Claude an address it would refuse", async()=>{
  const c=(await call("resources/read",{uri:"ui://widget/eds-card-v11.html"})).result.contents[0],d=c._meta.ui.domain;
  assert.ok(d===undefined||/^[0-9a-f]{32}\.claudemcpcontent\.com$/.test(d),String(d));assert.equal(c._meta["openai/widgetDomain"],"https://ethicaldatasource.com");
});
test("search answers without a card of its own, and points on to the topic's card", async()=>{
  const {tools}=(await call("tools/list",{})).result,by=Object.fromEntries(tools.map(t=>[t.name,t]));
  assert.equal(by.search_topics._meta,undefined);for(const n of ["get_topic_result","start_report"])assert.equal(by[n]._meta.ui.resourceUri,"ui://widget/eds-card-v11.html");
  assert.match((await tool("search_topics",{query:"old milk"})).content[0].text,/open it with get_topic_result/);
  for(const v of [2,3,4,5,9,11])assert.ok((await call("resources/read",{uri:`ui://widget/eds-card-v${v}.html`})).result.contents[0].text.includes("What studies say"));
});
test("emergency help is one short line on the card, and every number stays in the app's own answer", async()=>{
  const r=await tool("get_topic_result",{topic:"pets/dogs/raisins"});assert.equal(r.structuredContent.emergency.brief.length,2);
  for(const n of [/24-hour vet/,/\(888\) 426-4435/,/\(855\) 764-7661/,/may charge a fee/])assert.match(r.content[0].text.split("\n")[0],n);
});
