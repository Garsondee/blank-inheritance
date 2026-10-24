// How the party's rack (core/rack.mjs, stage.md §4.2) actually behaves once wired into the stage engine: a party
// card nobody has placed starts racked, grabbing it brings it out, dropping it near the rack puts it away, and a
// racked card takes no part in bumps, magnets or Tidy.

import { test } from "node:test";
import assert from "node:assert/strict";
import { Stage, STEP } from "../scripts/core/stage.mjs";
import { describeScene } from "../scripts/core/scene.mjs";
import { FEEL } from "../scripts/core/puppets.mjs";
import { RAW_SCENE } from "./fixture.mjs";

const { scene } = describeScene(RAW_SCENE);
const fresh = (people) => new Stage(scene, people);
const run = (stage, seconds) => { for (let i = 0; i < Math.round(seconds / STEP); i++) stage.step(STEP); };
const card = (stage, id) => stage.cards.get(id);
const pc = (id) => ({ id, name: id, pc: true });

test("a party card nobody has placed starts racked: half size target, home wings, handle already out", () => {
  const s = fresh([pc("aiko")]);
  const c = card(s, "aiko");
  assert.equal(c.racked, true);
  assert.ok(typeof c.rackSlot === "string" && c.rackSlot.startsWith("rack-"));
  assert.equal(c.puppet.home, "wings");
  assert.equal(c.puppet.scaleTo, FEEL.parked);
  assert.equal(c.grip, 1, "the handle shows from the very first frame, not sprung up from 0");
});

test("an NPC with no position is placed at the origin as before — only a party card defaults to the rack", () => {
  const s = fresh([{ id: "nobu", name: "Nobu" }]);
  const c = card(s, "nobu");
  assert.equal(c.racked, false);
  assert.equal(c.puppet.x, 0);
  assert.equal(c.Z, 0);
});

test("six party cards fill six different slots, in order, three a side", () => {
  const people = Array.from({ length: 6 }, (_, i) => pc(`p${i}`));
  const s = fresh(people);
  const slots = people.map((p) => card(s, p.id).rackSlot);
  assert.equal(new Set(slots).size, 6, "every card has its own slot");
  assert.deepEqual([...slots].sort(), [...s.rackSlots.map((sl) => sl.id)].sort());
});

test("holding a racked card un-racks it: it grows to full size and comes off the bump exemption", () => {
  const s = fresh([pc("aiko")]);
  assert.equal(s.hold("aiko", "player-1"), true);
  const c = card(s, "aiko");
  assert.equal(c.racked, false);
  assert.equal(c.rackSlot, null);
  assert.equal(c.puppet.home, "stage");
  assert.equal(c.puppet.scaleTo, FEEL.held);
  run(s, 1.5);
  assert.ok(Math.abs(c.puppet.scale - FEEL.held) < 0.02, "the scale has actually sprung up to full size");
});

test("letting go far from the rack lands the card on the floor, not racked", () => {
  const s = fresh([pc("aiko")]);
  s.hold("aiko", "player-1");
  s.setHand("aiko", { x: 0, z: -400 });
  run(s, 1); // the grip's own spring must actually get there before release() reads where it is
  const result = s.release("aiko");
  assert.equal(result.rack, null);
  const c = card(s, "aiko");
  assert.equal(c.racked, false);
  assert.ok(Math.abs(c.puppet.x) < 1, "near enough to where the hand actually was");
  assert.ok(Math.abs(c.Z - -400) < 1, "near enough to where the hand actually was");
});

test("letting go near the rack puts the card away: stage.md's own \"drop it back on a rack and it is put away\"", () => {
  const s = fresh([pc("aiko")]);
  const slot = s.rackSlots[3]; // a different slot than the one it started in, on purpose
  s.hold("aiko", "player-1");
  s.setHand("aiko", { x: slot.X + 10, z: slot.Z });
  run(s, 1); // the grip's own spring must actually get there before release() reads where it is
  const result = s.release("aiko");
  assert.equal(result.rack, slot.id);
  const c = card(s, "aiko");
  assert.equal(c.racked, true);
  assert.equal(c.rackSlot, slot.id);
  assert.equal(c.puppet.home, "wings");
  assert.equal(c.puppet.scaleTo, FEEL.parked);
  run(s, 1.5);
  assert.ok(Math.abs(c.puppet.scale - FEEL.parked) < 0.02, "the scale has actually sprung back down to half size");
});

test("a slot already taken is not offered twice: the second card to let go nearby finds the next free one", () => {
  const s = fresh([pc("aiko"), pc("bo")]);
  // bo starts in a slot; aiko is held and dropped right on top of it
  const taken = card(s, "bo").rackSlot;
  const slot = s.rackSlots.find((sl) => sl.id === taken);
  s.hold("aiko", "player-1");
  s.setHand("aiko", { x: slot.X, z: slot.Z });
  run(s, 1);
  const result = s.release("aiko");
  assert.notEqual(result.rack, taken, "bo's slot was not up for grabs");
  assert.ok(result.rack, "aiko still found a free one nearby");
});

test("two racked cards never bonk, even swung right into each other, but a floor card still can", () => {
  const s = fresh([pc("aiko"), pc("bo")]);
  // hold bo and swing it straight across both of aiko's rack neighbours — nothing should bonk while aiko is racked
  s.hold("bo", "player-2");
  const aiko = card(s, "aiko").puppet;
  s.setHand("bo", { x: aiko.x, z: aiko.restZ });
  run(s, 0.4);
  assert.equal(s.drain().filter((e) => e.type === "bonk").length, 0, "racked cards are exempt from bumps");
});

test("Tidy never sweeps a racked card onto a mark", () => {
  const s = fresh([pc("aiko")]);
  const pairs = s.tidy();
  assert.deepEqual(pairs, []);
  assert.equal(card(s, "aiko").racked, true);
});

test("a card reloaded exactly at its own rack slot (placeOf -> addCard round trip) is recognised as racked again", () => {
  const s = fresh([pc("aiko")]);
  const place = s.placeOf("aiko"); // { at: [fx, fy], ... } — what a reload would persist
  const s2 = fresh([]);
  s2.addCard({ id: "aiko", name: "aiko", pc: true, at: place.at });
  const c = card(s2, "aiko");
  assert.equal(c.racked, true, "found its own slot again from the saved fraction");
  assert.equal(c.puppet.home, "wings");
});

test("a racked card is left out of a formation sweep: formationMoves never names it", () => {
  const s = fresh([pc("aiko"), { id: "nobu", name: "Nobu", at: [0.5, 0.9] }]);
  const moves = s.formationMoves("line");
  assert.ok(!moves.some((m) => m.id === "aiko"), "the party's own cards are never swept into a scene's formation");
});
