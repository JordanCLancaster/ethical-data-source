import assert from "node:assert/strict";
import test from "node:test";
import { labelOf, PORCH_THEFT_TOPIC, questionsFor, WRITE_IN } from "../src/survey.ts";

const set = questionsFor(PORCH_THEFT_TOPIC, "other");
const options = (id) => set.qs.find((q) => q.id === id).opts.map(([value]) => value);

test("porch theft has a short first-hand structured survey with no write-ins", () => {
  assert.equal(PORCH_THEFT_TOPIC, "other/delivery/porch-theft-camera-evidence");
  assert.equal(set.id, "other.delivery.porch-theft.v1");
  assert.deepEqual(set.qs.map(({ id }) => id), [
    "firsthand_role", "camera", "police_status", "suspect_status", "package_recovery",
  ]);
  assert.deepEqual(options("firsthand_role"), ["affected", "direct_witness"]);
  assert.deepEqual(options("camera"), ["yes", "no", "unsure"]);
  for (const question of set.qs) {
    assert.equal(WRITE_IN.has(question.id), false);
    assert.equal(question.opts.some(([value]) => value === "other"), false);
    assert.equal(question.only, undefined);
  }
});

test("not reported, reported and waiting, unknown, and not recovered are distinct", () => {
  assert.deepEqual(options("police_status"), ["not_reported", "no_response_yet", "responded", "unsure"]);
  assert.deepEqual(options("suspect_status"), ["not_identified", "identified_not_caught", "caught", "unsure"]);
  assert.deepEqual(options("package_recovery"), ["not_recovered", "recovered", "unsure"]);
  const label = labelOf(set, { police_status: "no_response_yet", suspect_status: "unsure" });
  assert.equal(label("police_status"), "Reported; no response yet");
  assert.equal(label("suspect_status"), "I don't know");
});

test("the incident template does not change other topic and lane question sets", () => {
  assert.equal(questionsFor("other/delivery/a-different-issue", "other").id, "other.default.v1");
  assert.equal(questionsFor("pets/dogs/sock", "pets").id, "pets.dog-sock.v1");
});
