// A stage the party is not in (2026-11-23): `party: "none"` in a description means none of the players' cards stands on it
// (a flashback, a glimpse of other people). Written as a mode so a later one can name other cards for the corners.

import { test } from "node:test";
import assert from "node:assert/strict";
import { describeScene, peopleOnStage, PARTY_MODES } from "../scripts/core/scene.mjs";

const base = { painting: { src: "x.webp", size: [1920, 960] }, rig: { horizon: 0.5, floorFront: 0.99, depth: 1.1, vanish: 0.5, lift: 250 } };

test("party: \"rack\" by default, \"none\" when the description says so, and anything else is a problem that falls back to the rack", () => {
  assert.deepEqual(PARTY_MODES, ["rack", "none"]);
  assert.equal(describeScene(base).scene.party, "rack");
  const none = describeScene({ ...base, party: "none" });
  assert.equal(none.scene.party, "none");
  assert.deepEqual(none.problems.filter((p) => p.startsWith("party")), []);
  const odd = describeScene({ ...base, party: { cards: ["a"] } });
  assert.equal(odd.scene.party, "rack", "naming other cards is not built yet");
  assert.ok(odd.problems.some((p) => p.startsWith("party: \"an object\"")));
});

test("peopleOnStage leaves out the party's own cards on a stage the party is not in, and only there", () => {
  const people = [{ id: "a" }, { id: "p1", pc: true }, { id: "b", pc: false }];
  assert.deepEqual(peopleOnStage(people, { party: "none" }).map((p) => p.id), ["a", "b"]);
  assert.deepEqual(peopleOnStage(people, { party: "rack" }).map((p) => p.id), ["a", "p1", "b"]);
  assert.deepEqual(peopleOnStage(people, null).map((p) => p.id), ["a", "p1", "b"]);
  assert.deepEqual(peopleOnStage(null, { party: "none" }), []);
});
