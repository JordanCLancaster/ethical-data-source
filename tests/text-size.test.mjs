import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Jordan, 19 Dec: text follows the phone's own size. A later redesign brought back 57px headings; this keeps them down.
const MAX_REM = 2.25;
for (const file of ["../src/site-design.ts", "../src/account-screen.ts"]) {
  test(`main headings stay a normal size in ${file}`, () => {
    const css = readFileSync(new URL(file, import.meta.url), "utf8");
    const rules = [...css.matchAll(/h1\{([^}]*)\}/g)].map((m) => m[1]);
    assert.ok(rules.length);
    for (const rule of rules) {
      const size = rule.match(/font(?:-size)?:([^;]*)/)?.[1];
      if (!size || size === "inherit") continue;
      assert.doesNotMatch(size, /\d+px/, rule);
      for (const [, n] of size.matchAll(/([\d.]+)rem/g)) assert.ok(Number(n) <= MAX_REM, rule);
    }
  });
}
