// The glow round a chosen card (core/halo.mjs, render/three/halo.mjs). Ingram, 2026-11-29, first: "The highlight for when a
// card is selected is badly aligned with the card and has cut off hard edges on the blurs"; then: "The glow still isn't very
// bright or attractive. Notice the gap between the two different radii on the edges." The shader is core/halo.mjs#haloAt
// written again in GLSL, so these hold what it draws without a graphics card.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HALO, haloAt, roundBox, cornerOf } from "../scripts/core/halo.mjs";

const cards = readFileSync(new URL("../scripts/render/three/cards.mjs", import.meta.url), "utf8");
const shader = readFileSync(new URL("../scripts/render/three/halo.mjs", import.meta.url), "utf8");
const CARD = { w: 280, h: 468, radius: 13 };

test("the rim runs the same distance outside the card all the way round: along an edge and round a corner alike", () => {
  for (const d of [HALO.gap + HALO.rim / 2, 6, 15]) {
    const side = haloAt(0, CARD.h / 2 + d, CARD);                     // straight out from the top edge
    const c = [CARD.w / 2 - CARD.radius, CARD.h / 2 - CARD.radius];   // the corner's centre
    const corner = haloAt(c[0] + (CARD.radius + d) * Math.SQRT1_2, c[1] + (CARD.radius + d) * Math.SQRT1_2, CARD);
    assert.ok(Math.abs(side.d - corner.d) < 1e-9, `${d} units out: ${side.d} along the edge, ${corner.d} at the corner`);
    assert.ok(Math.abs(side.rim - corner.rim) < 1e-9 && Math.abs(side.glow - corner.glow) < 1e-9);
  }
});

test("nothing inside the card, which covers its middle; the rim close outside its edge", () => {
  assert.deepEqual([haloAt(0, 0, CARD).rim, haloAt(0, 0, CARD).glow], [0, 0]);
  assert.equal(haloAt(CARD.w / 2 - 1, 0, CARD).rim, 0, "just inside the edge");
  assert.ok(haloAt(CARD.w / 2 + HALO.gap + HALO.rim / 2, 0, CARD).rim > 0.99, "the rim, just outside");
});

test("the glow is gone well before the edge of its own plane: never cut off square", () => {
  const edge = haloAt(CARD.w / 2 + HALO.pad * 0.97, 0, CARD).glow;
  assert.ok(edge < 0.002, `at the plane's edge ${edge}`);
  // and it falls away smoothly: each step out is dimmer than the last
  let last = Infinity;
  for (let d = HALO.gap + HALO.rim + 1; d < HALO.pad; d += 2) {
    const g = haloAt(CARD.w / 2 + d, 0, CARD).glow;
    assert.ok(g <= last, `${d} units out`);
    last = g;
  }
});

test("impressive, not glaring: the rim at most a little over full where the gleam passes, the glow round it soft and quickly gone", () => {
  // the shader's light, as it adds them: the rim (0.85, up to 1.6 in the gleam) and the glow (0.5, up to 0.95 in it)
  let rim = 0;
  let glow = 0;
  for (let k = 0; k < 200; k++) {
    const t = (k / 200) * HALO.period;
    for (const d of [HALO.gap + HALO.rim / 2, HALO.gap + HALO.rim + 1]) {
      const h = haloAt(CARD.w / 2 + d, 0, { ...CARD, t });
      rim = Math.max(rim, h.rim * (0.85 + 0.75 * h.gleam));
      glow = Math.max(glow, h.glow * (0.5 + 0.45 * h.gleam));
    }
  }
  assert.ok(rim <= 1.6 + 1e-9, `the rim's brightest: ${rim.toFixed(3)}`);
  assert.ok(glow <= 0.95, `the glow's brightest: ${glow.toFixed(3)}`);
  const out = haloAt(CARD.w / 2 + 14, 0, { ...CARD, t: 0 });
  assert.ok(out.glow * 0.95 < 0.15, `fourteen units out it is nearly gone: ${(out.glow * 0.95).toFixed(3)}`);
});

test("a gleam goes round, and comes back to where it was after a period", () => {
  const at = (t) => haloAt(CARD.w / 2 + HALO.gap + 1, 0, { ...CARD, t }).gleam;
  assert.ok(Math.abs(at(1) - at(1 + HALO.period)) < 1e-9);
  const round = Array.from({ length: 40 }, (_, k) => at((k / 40) * HALO.period));
  assert.ok(Math.max(...round) > 0.95 && Math.min(...round) < 0.05, "it passes a point and moves on");
});

test("the card's corner is read off its own face: a rounded corner's radius, a square corner's fallback", () => {
  // a face as the brass skin draws it: 560 x 936 at twice the card's size, corners of 26
  const W = 560;
  const H = 936;
  const r = 26;
  const alpha = (x, y) => (roundBox(x + 0.5 - W / 2, y + 0.5 - H / 2, W / 2, H / 2, r) <= 0 ? 255 : 0);
  const found = cornerOf(alpha, W, H, 0);
  assert.ok(Math.abs(found - r) < 1.5, `read ${found.toFixed(2)} for ${r}`);
  assert.equal(cornerOf(() => 255, W, H, 13), 13, "square corners: the fallback");
  // the shader's corner is the card's (regression: a fixed radius of 10 round corners of 13 stood off the card at its corners)
  assert.match(cards, /cornerOf\(cornerAlpha\(faceCanvas\)/);
  assert.match(cards, /haloMaterial\(\{ w: W, h: H, radius/);
});

test("the shader draws what haloAt says: the same numbers, written as floats", () => {
  for (const k of ["soft", "period", "gleam", "breathe"]) assert.match(shader, new RegExp(`f\\(HALO\\.${k}\\)`), k);
  assert.match(shader, /AdditiveBlending/, "light added, so it shines on a dark scene and only warms a bright one");
  assert.match(shader, /if \(d < 0\.0\) discard;/, "nothing drawn inside the card");
});

test("the glow's plane is its own size, and it lies in the card face's own plane, just behind the face", () => {
  assert.match(cards, /PlaneGeometry\(W \+ 2 \* HALO\.pad, H \+ 2 \* HALO\.pad\)/);
  const face = Number(cards.match(/face\.position\.set\(0, H \/ 2, skin\.thickness \/ 2 \+ (\d+(?:\.\d+)?)\);/)[1]);
  const halo = Number(cards.match(/this\.halo\.position\.set\(0, H \/ 2, skin\.thickness \/ 2 \+ (\d+(?:\.\d+)?)\);/)[1]);
  assert.ok(halo < face, "behind the face, which covers its middle");
  assert.ok(face - halo <= 0.2, "and no deeper: set behind the whole card, the outline slid off the card's edge (regression)");
  assert.doesNotMatch(cards, /this\.halo\.position\.set\(0, H \/ 2, -\(/, "never at the card's back again");
});
