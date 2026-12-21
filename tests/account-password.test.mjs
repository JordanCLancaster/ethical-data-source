import assert from "node:assert/strict";
import { test } from "node:test";
import { protectPassword, verifyPassword, validPassword } from "../src/account-password.ts";

test("passwords use salted built-in verification; wrong, invalid and absent records fail closed", async()=>{
  const pw="fixture phrase with five words";
  const a=await protectPassword(pw);
  const b=await protectPassword(pw);
  assert.match(a,/^pbkdf2-sha256:600000:[0-9a-f]{32}:[0-9a-f]{64}$/);
  assert.notEqual(a,b);
  assert.equal(await verifyPassword(pw,a),true);
  assert.equal(await verifyPassword(pw+"!",a),false);
  assert.equal(await verifyPassword(pw,null),false);
  assert.equal(await verifyPassword(pw,"unknown"),false);
  assert.equal(validPassword("too short"),false);
  assert.rejects(protectPassword("too short"));
});
