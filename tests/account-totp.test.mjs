import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Miniflare } from "miniflare";
import { URI } from "otpauth";
import { FACTOR_SCHEMA, accountTotp } from "../src/account-totp.ts";

async function fixture(t) {
  const mf = new Miniflare({ workers: [{ config: {
    name: "totp-fixture", compatibilityDate: "2025-01-01",
    manifest: { mainModule: "fixture.js", modulesRoot: process.cwd(), modules: {
      "fixture.js": { type: "esm", contents: "export default { fetch: () => new Response('fixture') }" },
    } },
    env: { FACTOR: { type: "d1", id: "totp-fixture-d1" } },
  } }] });
  t.after(() => mf.dispose());
  const db = await mf.getD1Database("FACTOR");
  await db.prepare("CREATE TABLE accounts (account_id TEXT PRIMARY KEY)").run();
  await db.prepare("INSERT INTO accounts VALUES (?)").bind("one").run();
  await db.prepare(FACTOR_SCHEMA).run();
  // Ephemeral test-only fixture. No production key or key material on disk.
  const key = randomBytes(32);
  const box = {
    async seal(data, context) {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      cipher.setAAD(context);
      const ct = Buffer.concat([cipher.update(data), cipher.final()]);
      return Buffer.concat([iv, cipher.getAuthTag(), ct]).toString("base64url");
    },
    async open(data, context) {
      const b = Buffer.from(data, "base64url");
      const cipher = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
      cipher.setAAD(context);
      cipher.setAuthTag(b.subarray(12, 28));
      return Buffer.concat([cipher.update(b.subarray(28)), cipher.final()]);
    },
  };
  const baseline = 1_700_000_000_000;
  let clock = baseline;
  const service = accountTotp(db, box, () => clock);
  return { db, service, setClock(t) { clock = t; }, baseline };
}

test("requires a configured encryption binding", () => {
  assert.throws(() => accountTotp({}, undefined), /encryption binding/);
});

test("session-bound enrollment stays pending and honors original expiry", async t => {
  const { service, baseline, setClock } = await fixture(t);
  const setup = await service.begin("one", "session-1", "fixture@example.test");
  const token = URI.parse(setup.uri).generate({ timestamp: baseline });
  assert.equal(await service.state("one"), "pending");
  assert.equal(await service.begin("one", "session-1", "fixture@example.test"), null);
  assert.equal(await service.abort("one", "different-session", setup.id), false);
  assert.equal(await service.confirm("one", "different-session", setup.id, token), null);
  assert.equal(await service.confirm("one", "session-1", setup.id, "invalid"), null);
  setClock(setup.expiresAt);
  assert.equal(await service.state("one"), null);
  assert.equal(await service.confirm("one", "session-1", setup.id, token), null);
  const replacement = await service.begin("one", "session-2", "fixture@example.test");
  assert.notEqual(replacement.id, setup.id);
  assert.equal(await service.abort("one", "session-2", replacement.id), true);
  assert.equal(await service.state("one"), null);
});

test("activation yields backup codes once; one authenticator step and each backup code are single use", async t => {
  const { db, service, setClock, baseline } = await fixture(t);
  const setup = await service.begin("one", "session", "fixture@example.test");
  const app = URI.parse(setup.uri);
  const original = app.generate({ timestamp: baseline });
  const activation = await service.confirm("one", "session", setup.id, original);
  assert.equal(activation.recoveryCodes.length, 8);
  assert.equal(await service.state("one"), "active");
  assert.equal(await service.confirm("one", "session", setup.id, original), null);
  assert.equal(await service.begin("one", "session", "fixture@example.test"), null);
  assert.equal(await service.authenticator("one", original), false);
  setClock(baseline + 30000);
  const next = app.generate({ timestamp: baseline + 30000 });
  assert.deepEqual((await Promise.all([
    service.authenticator("one", next), service.authenticator("one", next),
  ])).sort(), [false, true]);
  const code = activation.recoveryCodes[0];
  assert.equal(await service.recovery("wrong-account", code), false);
  const row = await db.prepare("SELECT ciphertext, recovery_json FROM account_totp").first();
  // Check booleans only: a failed test must not print seed or recovery values.
  assert.equal(row.ciphertext.includes(app.secret.base32), false);
  assert.equal(row.recovery_json.includes(code.replaceAll("-", "")), false);
  assert.deepEqual((await Promise.all([
    service.recovery("one", code), service.recovery("one", code.toUpperCase()),
  ])).sort(), [false, true]);
  assert.equal(await service.recovery("one", activation.recoveryCodes[1]), true);
  assert.equal(await service.recovery("one", code), false);
});

test("five failed confirmations lock a pending enrollment until its original expiry", async t => {
  const { service, baseline } = await fixture(t);
  const setup = await service.begin("one", "session", "fixture@example.test");
  const token = URI.parse(setup.uri).generate({ timestamp: baseline });
  for (let i = 0; i < 5; i++) assert.equal(await service.confirm("one", "session", setup.id, "invalid"), null);
  assert.equal(await service.confirm("one", "session", setup.id, token), null);
  assert.equal(await service.state("one"), "pending");
  assert.equal(await service.abort("one", "session", setup.id), true);
});
