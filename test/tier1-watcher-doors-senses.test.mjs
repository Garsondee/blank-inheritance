// Doors and senses for the Watcher's enemies (tools/live-play/doors.mjs, senses.mjs): Ingram, 2026-11-28, "Opening a
// door costs an action I believe" (it does: Interact, Player Core pg. 408), and "baddies which cannot currently see
// players". Tremorsense per the Rules Agent's ruling of the same day.

import { test } from "node:test";
import assert from "node:assert/strict";
import { DOOR, STATE, classifyCrossing, planTurn } from "../tools/live-play/doors.mjs";
import { lastKnown, perceive, remember } from "../tools/live-play/senses.mjs";

test("a step through a closed door is a door to open; a wall, a locked or an unknown secret door blocks", () => {
  assert.deepEqual(classifyCrossing([]), { kind: "clear" });
  assert.deepEqual(classifyCrossing([{ id: "d1", door: DOOR.DOOR, ds: STATE.CLOSED }]), { kind: "door", ids: ["d1"] });
  assert.deepEqual(classifyCrossing([{ id: "d1", door: DOOR.DOOR, ds: STATE.OPEN }]), { kind: "clear" });
  assert.equal(classifyCrossing([{ id: "d1", door: DOOR.DOOR, ds: STATE.LOCKED }]).why, "a locked door");
  assert.equal(classifyCrossing([{ id: "w", door: DOOR.NONE, ds: 0 }]).kind, "blocked");
  assert.equal(classifyCrossing([{ id: "s", door: DOOR.SECRET, ds: STATE.CLOSED }]).why, "a secret door it doesn't know");
  assert.deepEqual(classifyCrossing([{ id: "s", door: DOOR.SECRET, ds: STATE.CLOSED }], { knowsSecrets: true }), { kind: "door", ids: ["s"] });
  assert.equal(classifyCrossing([{ id: "d1", door: 1, ds: 0 }, { id: "w", door: 0, ds: 0 }]).kind, "blocked", "a door beside a wall");
});

const line = (n, startJ = 1, doorAt = null) => Array.from({ length: n }, (_, k) => ({ i: 0, j: startJ + k, ...(k === doorAt ? { doorIds: ["d1"] } : {}) }));

test("a turn spends Strides of its Speed, and an Interact for each closed door, within three actions", () => {
  const plain = planTurn(line(12), { speed: 25, from: { i: 0, j: 0 } });
  assert.deepEqual(plain.actions.map((a) => a.type), ["stride", "stride", "stride"]);
  assert.deepEqual(plain.actions.map((a) => a.feet), [25, 25, 10]);
  assert.equal(plain.reached, 12);

  const door = planTurn(line(12, 1, 3), { speed: 25, from: { i: 0, j: 0 } });
  assert.deepEqual(door.actions.map((a) => a.type), ["stride", "interact", "stride"]);
  assert.deepEqual(door.actions[0].squares.map((s) => s.j), [1, 2, 3], "it stops at the door's square");
  assert.deepEqual(door.actions[1], { type: "interact", doorIds: ["d1"] });
  assert.equal(door.actions[2].squares[0].j, 4, "then walks through");
  assert.equal(door.reached, 8);
  assert.equal(door.actionsUsed, 3);
});

test("a door right ahead costs the first action; diagonals cost 5 then 10 within each Stride", () => {
  const ahead = planTurn(line(4, 1, 0), { speed: 25, from: { i: 0, j: 0 } });
  assert.deepEqual(ahead.actions.map((a) => a.type), ["interact", "stride"]);
  const diag = [{ i: 1, j: 1 }, { i: 2, j: 2 }, { i: 3, j: 3 }, { i: 4, j: 4 }];
  assert.deepEqual(planTurn(diag, { speed: 15, actions: 1, from: { i: 0, j: 0 } }).actions[0], { type: "stride", squares: [{ i: 1, j: 1 }, { i: 2, j: 2 }], feet: 15 });
  assert.equal(planTurn(line(3), { speed: 0, from: { i: 0, j: 0 } }).actions.length, 0);
});

const drillworm = { senses: [{ type: "tremorsense", acuity: "precise", range: 90 }], noVision: true };
const gunner = { senses: [{ type: "darkvision", acuity: "precise", range: Infinity }] };
const khefak = { senses: [{ type: "darkvision", acuity: "precise", range: Infinity }, { type: "tremorsense", acuity: "imprecise", range: 30 }] };

test("sight: line of sight, minus invisible and undetected; hidden is only imprecise", () => {
  assert.deepEqual(perceive(gunner, { distance: 60, sightBlocked: false }), { level: "precise", by: "sight" });
  assert.deepEqual(perceive(gunner, { distance: 60, sightBlocked: true }), { level: null, by: null });
  assert.equal(perceive(gunner, { distance: 60, sightBlocked: false, hidden: true }).level, "imprecise");
  assert.equal(perceive(gunner, { distance: 60, sightBlocked: false, invisible: true }).level, null);
  assert.equal(perceive({ ...gunner, blinded: true }, { distance: 5, sightBlocked: false }).level, null);
});

test("tremorsense feels only what moves on the ground, in range (the Drillworm ruling)", () => {
  const moving = { distance: 60, sightBlocked: true, onGround: true, moved: true };
  assert.deepEqual(perceive(drillworm, moving), { level: "precise", by: "tremorsense" });
  assert.equal(perceive(drillworm, { ...moving, moved: false }).level, null, "a still PC is not sensed");
  assert.equal(perceive(drillworm, { ...moving, onGround: false }).level, null, "a flier is not sensed");
  assert.equal(perceive(drillworm, { ...moving, distance: 95 }).level, null, "out of range");
  assert.equal(perceive(drillworm, { ...moving, sightBlocked: false }).by, "tremorsense", "it has no eyes to use");
  assert.equal(perceive({ ...drillworm, flying: true }, moving).level, null);
  assert.deepEqual(perceive(khefak, { distance: 20, sightBlocked: true, onGround: true, moved: true }), { level: "imprecise", by: "tremorsense" });
  assert.equal(perceive(khefak, { distance: 20, sightBlocked: false, onGround: true, moved: true }).level, "precise", "the best sense wins");
});

test("an enemy remembers where it last sensed each PC", () => {
  let m = remember({}, "gunner", "dae", { square: { i: 24, j: 14 }, round: 1, level: "precise" });
  m = remember(m, "gunner", "dae", { square: { i: 20, j: 15 }, round: 2, level: "imprecise" });
  m = remember(m, "khefak", "iseph", { square: { i: 24, j: 18 }, round: 2, level: "precise" });
  assert.deepEqual(lastKnown(m, "gunner", "dae"), { square: { i: 20, j: 15 }, round: 2, level: "imprecise" });
  assert.equal(lastKnown(m, "gunner", "iseph"), null, "never sensed: no memory");
});
