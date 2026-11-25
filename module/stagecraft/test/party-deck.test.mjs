// core/party-deck.mjs: the party's deck, off the picture (Ingram, 2026-11-23: "a dedicated area for them which is
// out of the way"). Where its tiles stand for a window and the interface round it: never on the picture, in the rack's seat
// order, in the band that is already there when there is one.

import { test } from "node:test";
import assert from "node:assert/strict";
import { deckLayout, tileForSlot, overDeck, DECK } from "../scripts/core/party-deck.mjs";
import { homeLook } from "../scripts/core/look.mjs";
import { REF } from "../scripts/core/rigspace.mjs";

// the picture: the page the frame shows, less the plain strip its lift leaves at the bottom (core/diorama.mjs#coverMap); every
// 2.0 stage so far is lifted 250
const LIFT = 250;
const picture = (vw, vh, m) => {
  const l = homeLook(vw, vh, m);
  const left = vw / 2 - l.cx * l.s, top = vh / 2 - l.cy * l.s;
  return { left, top, right: left + REF.W * l.s, bottom: top + (REF.H - LIFT) * l.s };
};
const overlaps = (t, f) => t.x < f.right && t.x + t.w > f.left && t.y < f.bottom && t.y + t.h > f.top;
const layout = (vw, vh, m) => deckLayout(vw, vh, m, { lift: LIFT });

// windows as the table has them: a player on the rig's 1920 x 1080 (Foundry's controls, sidebar and the adventure's panel),
// Ingram's GM screen (2560 x 1271, her Book open down the left), a small laptop, a tall window, and one with no room at all
const SCREENS = [
  { name: "a player at 1920 x 1080", vw: 1920, vh: 1080, m: { left: 280, right: 270, bottom: 260 } },
  { name: "the GM at 2560 x 1271, Book open", vw: 2560, vh: 1271, m: { left: 560, right: 50, bottom: 300 } },
  { name: "a laptop at 1280 x 720", vw: 1280, vh: 720, m: { left: 50, right: 40, bottom: 220 } },
  { name: "a tall window", vw: 1200, vh: 1400, m: { bottom: 300 } },
  { name: "no room at all", vw: 1000, vh: 520, m: {} },
];

for (const sc of SCREENS) {
  test(`the deck on ${sc.name}: six tiles, none on the picture or each other, none under the interface, readable`, () => {
    const d = layout(sc.vw, sc.vh, sc.m);
    assert.equal(d.tiles.length, 6);
    const f = picture(sc.vw, sc.vh, { ...sc.m, bottom: (sc.m.bottom ?? 0) + d.reserve });
    for (const t of d.tiles) {
      assert.ok(!overlaps(t, f), `${t.side} ${t.seat} lies on the picture (${d.where})`);
      assert.ok(t.h >= DECK.least - 0.5 && t.h <= DECK.most, `a tile ${t.h.toFixed(0)} tall`);
      assert.ok(t.x >= (sc.m.left ?? 0) - 0.5 && t.x + t.w <= sc.vw - (sc.m.right ?? 0) + 0.5, "inside the window, clear of the side furniture");
      assert.ok(t.y >= 0 && t.y + t.h <= sc.vh - (sc.m.bottom ?? 0) + 0.5, "above the bottom furniture");
    }
    for (const a of d.tiles) for (const b of d.tiles) if (a !== b) assert.ok(!overlaps(a, { left: b.x, right: b.x + b.w, top: b.y, bottom: b.y + b.h }), "no tile on another");
  });
}

test("below the picture, in the strip its lift leaves, with no row of its own (Ingram: no row 'with very little on it')", () => {
  const d = layout(1920, 1080, { left: 280, right: 270, bottom: 260 });
  assert.equal(d.where, "below");
  assert.equal(d.reserve, 0);
});

test("beside it when there is no strip below, and a strip of its own only when there is nowhere else", () => {
  const flat = deckLayout(1920, 1080, { left: 280, right: 270, bottom: 260 }, { lift: 0 });
  assert.notEqual(flat.where, "below", "a painting with no lift leaves no strip below it");
  assert.equal(layout(1000, 520, {}).where, "below", "a lifted painting leaves its strip at any size");
  const cramped = deckLayout(900, 500, { left: 0, right: 0 }, { lift: 0 });
  assert.equal(cramped.where, "reserve");
  assert.ok(cramped.reserve > 0);
});

test("the rack's seat order: the left three from their outer end, then the right three from theirs", () => {
  const d = layout(1920, 1080, { left: 280, right: 270, bottom: 260 });
  assert.equal(d.where, "below");
  assert.deepEqual(d.tiles.map((t) => `${t.side}-${t.seat}`), ["left-0", "left-1", "left-2", "right-0", "right-1", "right-2"]);
  const [l0, l1] = [tileForSlot(d, "rack-left-0"), tileForSlot(d, "rack-left-1")];
  const [r0, r1] = [tileForSlot(d, "rack-right-0"), tileForSlot(d, "rack-right-1")];
  assert.ok(l0.x < l1.x && r0.x > r1.x, "the first seat on each side is its outer end");
  assert.equal(tileForSlot(d, "nonsense"), null);
});

test("over the deck: on a tile or just round it, and nowhere else", () => {
  const d = layout(1920, 1080, { left: 280, right: 270, bottom: 260 });
  const t = d.tiles[0];
  assert.ok(overDeck(d, t.x + t.w / 2, t.y + t.h / 2));
  assert.ok(overDeck(d, t.x - 4, t.y));
  assert.ok(!overDeck(d, 960, 300), "the middle of the picture is not the deck");
});

test("only a card's own player may pull it from the deck, or the GM for anyone; never a card nobody owns, nor a non-party card", async () => {
  const { mayPull } = await import("../scripts/core/party-deck.mjs");
  const mine = { pc: true, owners: ["p1"] };
  assert.equal(mayPull(mine, { id: "p1" }), true);
  assert.equal(mayPull(mine, { id: "p2" }), false, "another player's card");
  assert.equal(mayPull({ pc: true, owners: [] }, { id: "p1" }), false, "a card nobody plays waits for the GM");
  assert.equal(mayPull({ pc: true, owners: [] }, { id: "gm", isGM: true }), true);
  assert.equal(mayPull(mine, { id: "p1" }, { handsOff: true }), false, "hands off the stage");
  assert.equal(mayPull({ pc: false, owners: ["p1"] }, { id: "p1" }), false);
});

test("below the picture, the whole strip between the outer seats is the deck, the gap between the two groups included", () => {
  const d = layout(1920, 1080, { left: 280, right: 270, bottom: 260 });
  const t = d.tiles[0];
  assert.ok(overDeck(d, 960, t.y + t.h / 2), "the middle of the strip");
  assert.ok(!overDeck(d, 960, t.y - 60), "above it is the picture");
});

test("a group with a seat under something in the window's corner steps inward until it is clear (Foundry's chat box)", async () => {
  const { nudgeClear } = await import("../scripts/core/party-deck.mjs");
  const d = layout(1920, 1080, { left: 280, right: 270, bottom: 260 });
  const box = { x: d.tiles.find((t) => t.side === "right" && t.seat === 0).x + 10, y: 0, w: 400, h: 2000 };
  const under = (t) => t.x < box.x + box.w && t.x + t.w > box.x;
  const n = nudgeClear(d, under);
  assert.ok(n.tiles.every((t) => !under(t)), "clear of it");
  assert.deepEqual(n.tiles.filter((t) => t.side === "left"), d.tiles.filter((t) => t.side === "left"), "the other group stays");
  const right = n.tiles.filter((t) => t.side === "right"), before = d.tiles.filter((t) => t.side === "right");
  assert.ok(right[0].x < before[0].x, "the right group moved left, inward");
  assert.deepEqual(nudgeClear(d, () => true).tiles, d.tiles, "never clear: left where it was");
});
