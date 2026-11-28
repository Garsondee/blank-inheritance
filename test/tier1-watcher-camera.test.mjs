// The Watcher's camera pulls (tools/live-play/camera.mjs): Ingram, 2026-11-28, use the pull "so that the cameras of
// all the players are positioned to see the action"; and never a camera that jerks about.

import { test } from "node:test";
import assert from "node:assert/strict";
import { FRAME_TOGETHER_PX, MIN_GAP_MS, SAME_PLACE_PX, framePoint, pullZoom, shouldPull } from "../tools/live-play/camera.mjs";

test("an enemy's turn always pulls, unless everyone is already looking there", () => {
  assert.deepEqual(shouldPull(null, { point: { x: 100, y: 100 }, reason: "turn" }, 0), { pull: true, why: "turn" });
  const last = { x: 1000, y: 1000, at: 0 };
  assert.equal(shouldPull(last, { point: { x: 3000, y: 1000 }, reason: "turn" }, 100).pull, true, "a new turn even right after a pull");
  assert.equal(shouldPull(last, { point: { x: 1000 + SAME_PLACE_PX - 1, y: 1000 }, reason: "turn" }, 99999).pull, false);
});

test("attacks and moves never pull twice in a rush, nor to the same place", () => {
  const last = { x: 0, y: 0, at: 10_000 };
  assert.equal(shouldPull(last, { point: { x: 2000, y: 0 }, reason: "attack" }, 10_000 + MIN_GAP_MS - 1).pull, false);
  assert.equal(shouldPull(last, { point: { x: 2000, y: 0 }, reason: "attack" }, 10_000 + MIN_GAP_MS).pull, true);
  assert.equal(shouldPull(last, { point: { x: 100, y: 100 }, reason: "move" }, 99_999).pull, false, "already there");
  assert.equal(shouldPull(last, { point: null, reason: "move" }, 99_999).pull, false);
});

test("an attack is framed between attacker and target when both fit, else on the target", () => {
  assert.deepEqual(framePoint({ x: 0, y: 0 }, { x: 600, y: 200 }), { x: 300, y: 100 });
  assert.deepEqual(framePoint({ x: 0, y: 0 }, { x: FRAME_TOGETHER_PX + 1, y: 0 }), { x: FRAME_TOGETHER_PX + 1, y: 0 });
  assert.deepEqual(framePoint(null, { x: 5, y: 6 }), { x: 5, y: 6 });
});

test("the pull asks for a steady table zoom, never the agent's own", () => {
  assert.equal(pullZoom(undefined), 0.85);
  assert.equal(pullZoom(0), 0.85);
  assert.equal(pullZoom(3), 1.25);
  assert.equal(pullZoom(0.1), 0.5);
  assert.equal(pullZoom(0.9), 0.9);
});
