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
