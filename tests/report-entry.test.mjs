import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const {outputFiles:[f]} = await build({entryPoints:["src/index.ts"],external:["node:crypto"],bundle:true,format:"esm",loader:{".md":"text"},write:false});
const {default: worker} = await import("data:text/javascript;base64,"+Buffer.from(f.contents).toString("base64"));
const origin = "https://ethicaldatasource.com";
const porch = {topic:"other/delivery/porch-theft-camera-evidence", title:"Package stolen from porch (on camera)"};
const ice = {topic:"appliances/refrigerator/samsung-ice-maker-freezing-leaking", title:"Samsung French-door ice maker freezing over or leaking"};
function fixture(rows=[]) {
  let writes=0, searches=0;
  const env={CORE:{batch:async()=>[],prepare(sql){return {bind(){return this;},first:async()=>null,all:async()=>{if(sql.includes("topics_fts")){searches++;return {results:rows};}return {results:[]};},run:async()=>{writes++;return {success:true};}};}},VAULT:{get:async()=>null,put:async()=>{writes++;}}};
  return {call:(p,q)=>worker.fetch(new Request(origin+p,q===undefined?{}:{method:"POST",headers:{origin},body:new URLSearchParams({q})}),env), counts:()=>[searches,writes]};
}
test("header report link lands on search first and a distinct optional anonymous new-topic path", async()=>{
  const f = fixture();
  const home = await (await f.call("/")).text();
  const href = [...home.matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].find(([, , contents])=>contents.includes('<span class="lg">Add a report</span>'))?.[1];
  assert.equal(href,"/report");
  const page = await f.call(href); const html = await page.text();
  assert.match(page.headers.get("cache-control"),/private, no-store/);
  assert.ok(html.indexOf('id="report-topic-query"') < html.indexOf('class="start-topic-link"'));
  assert.match(html,/You don’t need an account/);
  assert.doesNotMatch(html,/name="new_title"|name="story"/);
  const hrefNew=html.match(/class="start-topic-link" href="([^"]+)"/)?.[1];
  const form=await (await f.call(hrefNew)).text();
  assert.match(form,/name="new_title"/);
  assert.doesNotMatch(form,/name="save_to_account"/);
});
test("real report search posts no report and opens the existing topic before its short questionnaire",async()=>{
  const f = fixture([ice,porch]);
  const landing = await (await f.call("/report")).text();
  const action=landing.match(/<form method="post" action="([^"]+)" role="search"/)?.[1];
  const response = await f.call(action,"package stolen from porch");
  assert.match(response.headers.get("cache-control"),/no-store/);
  const results = await response.text();
  assert.doesNotMatch(results,/Samsung French-door ice maker/);
  const match=results.match(/href="(\/t\/[^"]+)">Package stolen from porch/);
  assert.equal(match?.[1],"/t/"+porch.topic);
  assert.deepEqual(f.counts(),[1,0]);
  const topic=await (await f.call(match[1])).text();
  assert.match(topic,/id="survey"/);
  assert.doesNotMatch(topic,/<textarea/);
});
test("no match surfaces the plum action without embedding the typed query in its URL",async()=>{
  const f = fixture([ice]);
  const html=await (await f.call("/report/search","Label maker keeps freezing")).text();
  assert.match(html,/No close match/); assert.match(html,/class="start-topic-notice"/);
  assert.match(html,/href="\/report\?new=1"/);
  assert.doesNotMatch(html,/Samsung French-door ice maker|new=1&amp;q/);
  assert.deepEqual(f.counts(),[1,0]);
});
test("immediate danger prioritizes the call with no catalog search or new-topic prompt",async()=>{
  const f=fixture();
  const html=await (await f.call("/report/search","My dog can’t breathe")).text();
  assert.match(html,/Get help now/); assert.doesNotMatch(html,/No close match|class="start-topic-link"/);
  assert.deepEqual(f.counts(),[0,0]);
});
