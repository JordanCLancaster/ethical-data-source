import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";
const { outputFiles: [f] } = await build({ entryPoints: ["src/index.ts"], external: ["node:crypto"], bundle: true, format: "esm", loader: { ".md": "text" }, write: false });
const { default: worker } = await import("data:text/javascript;base64," + Buffer.from(f.contents).toString("base64"));
const env = { CORE: { batch: async () => [], prepare() { return { bind() { return this; }, first: async () => null, all: async () => ({ results: [] }), run: async () => ({ success: true }) }; } }, VAULT: { get: async (k) => k.startsWith("mig:") ? "done" : null, put: async () => {} }, MIN_REPORTS_TO_PUBLISH: "10" };
const get = async (p) => (await worker.fetch(new Request("https://ethicaldatasource.com" + p), env)).text();
const keys = (html, name) => [...html.matchAll(new RegExp(`name="${name}" value="([a-z]+)"`, "g"))].map((m) => m[1]);
test("only pet pages mention a vet in the outcome questions; stored keys are the same everywhere", async () => {
  const pages = { pet: "/t/pets/dogs/sock", car: "/t/cars/engine/bmw-n20-timing-chain", appliance: "/t/appliances/dryer/dryer-fire", fumes: "/t/diy/exposure/bleach-ammonia-fumes", deck: "/t/diy/deck/deck-stain-peeling-first-year", food: "/t/other/food/raw-oysters", package: "/t/other/delivery/package-delivered-not-received" };
  const html = Object.fromEntries(await Promise.all(Object.entries(pages).map(async ([k, p]) => [k, await get(p)])));
  assert.match(html.pet, /Needed a vet or doctor/);
  for (const k of Object.keys(pages).filter((k) => k !== "pet")) {
    assert.doesNotMatch(html[k], /Needed a vet|Clinic or vet visit|emergency vet<|what the vet or doctor said/, k);
    assert.deepEqual(keys(html[k], "outcome"), keys(html.pet, "outcome"), k);
    assert.deepEqual(keys(html[k], "care"), keys(html.pet, "care"), k);
  }
  assert.match(html.car, /Sorted out, nobody hurt/); assert.match(html.car, /Was anyone hurt\?/);
  assert.match(html.package, /what the company or repair shop said/);
  assert.match(html.food, /Needed a doctor/); assert.doesNotMatch(html.food, /Was anyone hurt\?/);
  assert.match(html.fumes, /What was the most care needed\?/);
});
