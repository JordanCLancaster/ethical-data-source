import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { syntheticWorker } from "../dev/use-synthetic.mjs";

const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8");
const config = JSON.parse(read("../dev/wrangler.json"));
const pkg = JSON.parse(read("../package.json"));
const bindings = ["CORE", "VAULT", "RAW", "PHOTO_TMP", "RESEARCH", "AUDIT"];

test("local config is loopback only with no production service, routes or IDs", () => {
  assert.equal(pkg.scripts.dev, "node dev/start.mjs");
  assert.equal(pkg.scripts.deploy, "wrangler deploy -c wrangler.toml");
  assert.equal(config.name, "eds-local-synthetic");
  assert.equal(config.main, "./worker.mjs");
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  assert.equal(config.send_metrics, false);
  assert.deepEqual(config.dev, { ip: "127.0.0.1", port: 8787 });
  assert.deepEqual(config.assets, { directory: "../public" });
  assert.deepEqual(Object.keys(config).sort(), [
    "$schema", "assets", "compatibility_date", "d1_databases", "dev", "kv_namespaces", "main",
    "name", "preview_urls", "r2_buckets", "rules", "send_metrics", "workers_dev",
  ]);
  assert.deepEqual(config.d1_databases, [{
    binding: "CORE", database_name: "eds-local-synthetic-core",
    database_id: "00000000-0000-4000-8000-000000000001", remote: false,
  }]);
  assert.deepEqual(config.kv_namespaces, [{
    binding: "VAULT", id: "00000000000000000000000000000001", remote: false,
  }]);
  assert.deepEqual(config.r2_buckets, [
    { binding: "RAW", bucket_name: "eds-local-synthetic-raw", remote: false },
    { binding: "PHOTO_TMP", bucket_name: "eds-local-synthetic-photo-tmp", remote: false },
    { binding: "RESEARCH", bucket_name: "eds-local-synthetic-research", remote: false },
    { binding: "AUDIT", bucket_name: "eds-local-synthetic-audit", remote: false },
  ]);
});

test("launcher refuses overrides without starting Wrangler", () => {
  const entry = fileURLToPath(new URL("../dev/start.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [entry, "--remote"], { encoding: "utf8" });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /without arguments/);
});

test("launcher passes only the isolated dev command to Wrangler", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "eds-local-fixture-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "dev"));
  fs.mkdirSync(path.join(root, "node_modules", "wrangler", "bin"), { recursive: true });
  fs.writeFileSync(path.join(root, "dev", "start.mjs"), read("../dev/start.mjs"));
  fs.writeFileSync(path.join(root, "node_modules", "wrangler", "bin", "wrangler.js"), `
console.log(JSON.stringify({ args: process.argv.slice(2), cwd: process.cwd(), leaked: process.env.CLOUDFLARE_API_TOKEN || process.env.EMAIL_API_KEY || process.env.NODE_OPTIONS, dotenv: process.env.CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV, metrics: process.env.WRANGLER_SEND_METRICS }));
`);
  const result = spawnSync(process.execPath, [path.join(root, "dev", "start.mjs")], {
    encoding: "utf8",
    env: { ...process.env, CLOUDFLARE_API_TOKEN: "synthetic-token", EMAIL_API_KEY: "synthetic-key" },
  });
  assert.equal(result.status, 0, result.stderr);
  const observed = JSON.parse(result.stdout);
  assert.deepEqual(observed.args, ["dev", "--config", "wrangler.json", "--local", "--ip", "127.0.0.1",
    "--persist-to", ".wrangler/state", "--test-scheduled"]);
  assert.equal(fs.realpathSync(observed.cwd), fs.realpathSync(path.join(root, "dev")));
  assert.equal(observed.leaked, undefined);
  assert.equal(observed.dotenv, "false");
  assert.equal(observed.metrics, "false");
});

test("only synthetic storage and disabled email reach the app, even in scheduled work", async () => {
  const fixture = Object.fromEntries(bindings.map((key) => [key, { fixture: key }]));
  const extra = Object.fromEntries([
    "EMAIL_API_KEY", "EMAIL_FALLBACK_API_KEY", "STRIPE_SECRET_KEY", "TURNSTILE_SECRET_KEY",
    "ADMIN_EMAILS", "ACCESS_TEAM_DOMAIN", "ACCESS_AUD", "AI", "PRIVATE",
  ].map((key) => [key, "fixture-must-not-be-forwarded"]));
  const input = { ...fixture, ...extra, EMAIL_PROVIDER: "resend", EMAIL_FROM: "fixture@example.invalid" };
  const seen = [];
  const worker = syntheticWorker({
    fetch(_request, env) { seen.push(env); return new Response("fixture"); },
    scheduled(_controller, env) { seen.push(env); },
  });
  const response = await worker.fetch(new Request("http://127.0.0.1:8787/"), input);
  assert.equal(await response.text(), "fixture");
  await worker.scheduled({ cron: "fixture" }, input);
  assert.equal(seen.length, 2);
  for (const env of seen) {
    assert.deepEqual(env, { ...fixture, EMAIL_PROVIDER: "disabled", EMAIL_FROM: "Synthetic EDS <no-reply@example.invalid>" });
  }
});

test("development does not serve a remote hostname or leave loopback on redirect", async () => {
  let seen = 0;
  const worker = syntheticWorker({
    fetch(req) {
      seen++;
      return Response.redirect(new URL(req.url).pathname === "/blocked"
        ? "https://unrelated.example.invalid/" : "https://ethicaldatasource.com/support?test=1", 302);
    },
  });
  assert.equal((await worker.fetch(new Request("https://eds-local-synthetic.example.invalid/"), {})).status, 404);
  assert.equal(seen, 0);
  const rewritten = await worker.fetch(new Request("http://127.0.0.1:8787/donate"), {});
  assert.equal(rewritten.headers.get("location"), "http://127.0.0.1:8787/support?test=1");
  assert.equal((await worker.fetch(new Request("http://localhost:8787/blocked"), {})).status, 400);
});
