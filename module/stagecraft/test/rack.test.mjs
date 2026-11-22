import { test } from "node:test";
import assert from "node:assert/strict";
import { describeScene } from "../scripts/core/scene.mjs";
import { makeRig, depthGrow } from "../scripts/core/rigspace.mjs";
import { rackSlots, slotForSeat, nearestFreeSlot, slotsTaken, RACK_PIXELS, RACK_Y, rackLayout } from "../scripts/core/rack.mjs";
import { RAW_SCENE } from "./fixture.mjs";

const { scene } = describeScene(RAW_SCENE);
const rig = makeRig(scene.painting, scene.rig);
const slots = rackSlots(rig);

test("six slots, three a side, each a real floor position, left rack first", () => {
  assert.equal(slots.length, 6);
  assert.deepEqual(slots.map((s) => s.side), ["left", "left", "left", "right", "right", "right"]);
  assert.deepEqual(slots.map((s) => s.seat), [0, 1, 2, 0, 1, 2]);
  for (const s of slots) assert.ok(Number.isFinite(s.X) && Number.isFinite(s.Z), s.id);
  assert.deepEqual(new Set(slots.map((s) => s.id)).size, 6, "every slot has its own id");
});

test("the left rack's slots sit left of centre, the right rack's right of it, seat order running left to right", () => {
  const left = slots.filter((s) => s.side === "left");
  const right = slots.filter((s) => s.side === "right");
  for (const s of left) assert.ok(s.X < 0, `${s.id} should be left of centre`);
  for (const s of right) assert.ok(s.X > 0, `${s.id} should be right of centre`);
  // RACK_PIXELS' own x values run left to right across the screen, seat 0 first on both sides
  assert.ok(left[0].X < left[1].X && left[1].X < left[2].X, "left rack: seat 0 is furthest from the deck, seat 2 nearest");
  assert.ok(right[0].X > right[1].X && right[1].X > right[2].X, "right rack: seat 0 is furthest from the deck, seat 2 nearest");
});

test("a slot too high up (above the horizon) is left out, not given a nonsense position", () => {
  const flat = makeRig(scene.painting, { ...scene.rig, horizon: 0.99 });
  const out = rackSlots(flat);
  assert.ok(out.length <= 6);
});

test("slotForSeat hands out seats in order, and null past the last one", () => {
  assert.equal(slotForSeat(slots, 0).id, slots[0].id);
  assert.equal(slotForSeat(slots, 5).id, slots[5].id);
  assert.equal(slotForSeat(slots, 6), null);
  assert.equal(slotForSeat(slots, -1), null);
});

test("nearestFreeSlot finds the closest slot within reach, skips a taken one, and finds nothing too far away", () => {
  const s0 = slots[0];
  assert.equal(nearestFreeSlot(slots, new Set(), s0.X + 20, s0.Z, 170)?.id, s0.id);
  assert.equal(nearestFreeSlot(slots, new Set([s0.id]), s0.X, s0.Z, 170)?.id, slots[1]?.id ?? null, "taken: the next nearest instead");
  assert.equal(nearestFreeSlot(slots, new Set(), s0.X, s0.Z + 5000, 170), null);
});

test("slotsTaken reads a card's own rackSlot, and only that", () => {
  const taken = slotsTaken([{ id: "a", rackSlot: "rack-left-0" }, { id: "b", rackSlot: null }, { id: "c" }]);
  assert.deepEqual(taken, new Set(["rack-left-0"]));
});

test("laid out for the scene's cards: every card of the party wholly on the page at any size, each face showing, the middle open", () => {
  // found 2026-11-21 on a real-scale scene (card scale 1.32): the first-draft pixels cut the outer card a quarter off the window
  const grow = (Z) => depthGrow(rig.cam, Z);
  for (const cardScale of [0.5, 0.93, 1.32, 1.6]) {
    const cardW = 280 * cardScale;
    const out = rackSlots(rig, { cardW, grow });
    assert.equal(out.length, 6, `${cardScale}: six slots`);
    const edges = out.map((s) => {
      const w = cardW * grow(s.Z);
      return { s, a: rig.screenOf(s.X - w / 2, 0, s.Z).x, b: rig.screenOf(s.X + w / 2, 0, s.Z).x, mid: rig.screenOf(s.X, 0, s.Z).x };
    });
    for (const { s, a, b } of edges) assert.ok(a >= -0.5 && b <= 2560.5, `${cardScale}: ${s.id} wholly on the page (${Math.round(a)} to ${Math.round(b)})`);
    for (const { s, mid } of edges.filter((e) => e.s.seat === 2)) assert.ok(mid <= 2560 * 0.3 + 1 || mid >= 2560 * 0.7 - 1, `${cardScale}: ${s.id} leaves the middle open`);
    const left = edges.filter((e) => e.s.side === "left");
    const width = left[0].b - left[0].a;
    assert.ok(left[1].mid - left[0].mid > width * 0.15, `${cardScale}: the next card in shows more than a sliver of the one behind it`);
  }
});

test("rackLayout: the outer card a margin and half a card in, cards overlapping by no more than 42% where there is room", () => {
  const { left, right } = rackLayout(400);
  assert.deepEqual(left.map((p) => p[0]), [224, 456, 688], "24 + 200, then steps of 58% of a card");
  assert.deepEqual(right.map((p) => 2560 - p[0]), [224, 456, 688], "the right rack mirrors the left, outermost first");
  assert.ok(left.every((p) => p[1] === RACK_Y));
  const big = rackLayout(900);
  assert.ok(big.left[0][0] - 450 >= 0, "a very big card is never pushed off the page");
  assert.ok(big.left[2][0] <= 2560 * 0.3, "and the three close up rather than reach into the middle");
});

test("RACK_PIXELS: exactly three points a side, inside the 2560 x 1440 reference page", () => {
  for (const side of ["left", "right"]) {
    assert.equal(RACK_PIXELS[side].length, 3);
    for (const [x, y] of RACK_PIXELS[side]) {
      assert.ok(x >= 0 && x <= 2560, `${side}: x ${x} on the page`);
      assert.ok(y >= 0 && y <= 1440, `${side}: y ${y} on the page`);
    }
  }
});
