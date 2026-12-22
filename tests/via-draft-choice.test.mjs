import test from "node:test";
import assert from "node:assert/strict";
import { viaOf, viaField, viaPage } from "../src/via.ts";

test("tagged report form presents a single editable checked attribution control", async () => {
  const req = new Request("https://ethicaldatasource.com/report?via=claude");
  const res = new Response('<form method="post" action="/report"><fieldset><input name="story"></fieldset></form>', { headers: {"content-type":"text/html"} });
  const html = await (await viaPage(req, res)).text();
  assert.equal((html.match(/name="via"/g)||[]).length, 1);
  assert.match(html, /<input type="checkbox" name="via" value="claude" checked>/);
  assert.match(html, /Uncheck to leave it out/);
  assert.doesNotMatch(html, /href="\/report">Leave it out/);
});
test("reopened drafts retain an editable control if chosen, never re-add an omitted tag", () => {
  const draft = new FormData();
  draft.set("via","chatgpt");
  assert.match(viaField(viaOf(draft.get("via"))), /type="checkbox".*name="via".*value="chatgpt".*checked/);
  draft.delete("via");
  assert.equal(viaField(viaOf(draft.get("via"))),"");
  assert.equal(viaField('"><script>'),"");
});
test("topic forms and links keep the known attribution without forcing it", async () => {
  const req = new Request("https://ethicaldatasource.com/t/a?via=grok");
  const res = new Response('<a href="/report?topic=a">Report</a><form method="post" action="/t/a"><input name="answer"></form>', { headers: {"content-type":"text/html"} });
  const html = await (await viaPage(req, res)).text();
  assert.match(html, /href="\/report\?topic=a&amp;via=grok"/);
  assert.match(html, /type="checkbox" name="via" value="grok" checked/);
});

test("search retains the tag on POST results and matching topic links", async () => {
  const headers = { "content-type":"text/html" };
  const start = new Request("https://ethicaldatasource.com/report?via=claude");
  const startHtml = await (await viaPage(start,new Response('<form method="post" action="/report/search"><input name="q"></form>', {headers}))).text();
  assert.match(startHtml, /action="\/report\/search\?via=claude"/);
  const search = new Request("https://ethicaldatasource.com/report/search?via=claude",{method:"POST",body:"q=synthetic"});
  const results = await (await viaPage(search,new Response('<a href="/t/a">Topic</a><a href="/report?new=1">New</a>',{headers}))).text();
  assert.match(results, /href="\/t\/a\?via=claude"/);
  assert.match(results, /href="\/report\?new=1&amp;via=claude"/);
});
test("redirected topics preserve tags but an unselected raw report POST does not reinsert one", async () => {
  // Production uses relative Location headers.
  const relative = await viaPage(new Request("https://ethicaldatasource.com/t/old?via=gemini"),new Response(null,{status:302,headers:{location:"/t/new"}}));
  assert.equal(relative.headers.get("location"), "/t/new?via=gemini");
  const draft = new Response('<form method="post" action="/report"><input name="story"></form>',{headers:{"content-type":"text/html"}});
  const rawPost = new Request("https://ethicaldatasource.com/report?via=gemini", {method:"POST",body:"story=synthetic"});
  const result = await viaPage(rawPost,draft);
  assert.equal(result,draft);
  assert.doesNotMatch(await result.text(), /name="via"/);
});
