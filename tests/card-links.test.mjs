import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
// Jordan, 24 Dec: "it says continue on ethical data source and I can't click it".
test("a link an app won't open always leaves an address to copy", () => {
  const src = readFileSync(new URL("../src/mcp.ts", import.meta.url), "utf8");
  assert.equal((src.match(/setTimeout\(function\(\)\{stuck\(u\)\},1500\)/g) ?? []).length, 2); // the app said nothing, or said it worked
  assert.match(src, /if\(t\.id==="lnko"\)return;/); assert.match(src, /id="lnko" href="'\+e\(u\)\+'" target="_blank"/); // one tap in the browser, not only copy and paste
  assert.match(src, /r===null\|\|r\.isError/); // the app refused
  assert.match(src, /id="lnku" aria-label="Link to copy" readonly value="'\+e\(u\)\+'"/); // escaped, and only from an address safe\(\) allowed
});
