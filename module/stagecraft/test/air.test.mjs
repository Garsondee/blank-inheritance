// The dust and the shafts of light (core/air.mjs; Ingram, 2026-11-23): soft, faint, irregular and varied motes that fade in
// and out with no sudden removal, used sparingly, none in a scene where they look wrong, and, where a scene has shafts of
// light, living in the light.

import { test } from "node:test";
import assert from "node:assert/strict";
import { moteAt, shaftMoteAt, lifeFade, cleanShafts, shaftPoint, moteCount, LIFE, SIZE } from "../scripts/core/air.mjs";
import { describeScene } from "../scripts/core/scene.mjs";
import { tierSettings } from "../scripts/render/contract.mjs";

test("a mote fades in from nothing and out to nothing: no frame of its life jumps", () => {
  assert.equal(lifeFade(0), 0); assert.equal(lifeFade(1), 0); assert.ok(lifeFade(0.5) > 0.99);
  for (const i of [0, 3, 17, 99]) {
    let prev = moteAt(i, 0);
    for (let t = 1 / 30; t < 40; t += 1 / 30) {
      const m = moteAt(i, t);
      assert.ok(Math.abs(m.alpha - prev.alpha) < 0.06, `mote ${i} jumps in brightness at ${t.toFixed(2)}s`);
      // when it is born again somewhere new, it is invisible on both sides of the move
      if (Math.hypot(m.x - prev.x, m.y - prev.y) > 50) assert.ok(m.alpha < 0.01 && prev.alpha < 0.01, `mote ${i} moves while seen at ${t.toFixed(2)}s`);
      prev = m;
    }
  }
});

test("motes vary in size and turn, and the same clock gives the same air on every screen", () => {
  const sizes = new Set(); const turns = new Set();
  for (let i = 0; i < 40; i++) { const m = moteAt(i, 12.3); sizes.add(m.size.toFixed(2)); turns.add(m.rot.toFixed(1)); assert.ok(m.size >= SIZE[0] && m.size <= SIZE[1]); }
  assert.ok(sizes.size > 20 && turns.size > 20);
  assert.deepEqual(moteAt(7, 3.5), moteAt(7, 3.5));
  assert.ok(LIFE[0] >= 4, "long enough to fade in and out softly");
});

test("used sparingly: the tiers' budgets are about a third of what they were, and a scene's dust 0 means none", () => {
  assert.ok(tierSettings("high").dust <= 130 && tierSettings("low").dust <= 40);
  assert.equal(moteCount(120, 0), 0);
  assert.equal(moteCount(120, 1), 120);
  const base = { painting: { src: "x.webp", size: [1920, 960] }, rig: { horizon: 0.5, floorFront: 0.99, depth: 1.1, vanish: 0.5, lift: 250 } };
  assert.equal(describeScene(base).scene.dust, 1);
  assert.equal(describeScene({ ...base, dust: 0 }).scene.dust, 0);
});

test("shafts of light: read from a description, a point in one lies between its two ends, and its motes stay in the light", () => {
  const [s] = cleanShafts([{ from: [0.8, 0.1], to: [0.6, 0.8], width: [0.06, 0.16] }, { from: "nope" }]);
  assert.equal(cleanShafts([{ from: "nope" }]).length, 0);
  assert.deepEqual(s.from, [0.8, 0.1]); assert.equal(s.strength, 0.6);
  assert.deepEqual(shaftPoint(s, 0, 0), [0.8, 0.1]);
  assert.deepEqual(shaftPoint(s, 1, 0).map((v) => +v.toFixed(6)), [0.6, 0.8]);
  for (let i = 0; i < 60; i++) {
    const m = shaftMoteAt(i, 9.1, 2);
    assert.ok(m.shaft === i % 2 && m.along > 0 && m.along < 1 && Math.abs(m.across) <= 0.8);
  }
  const base = { painting: { src: "x.webp", size: [1920, 960] }, rig: { horizon: 0.5, floorFront: 0.99, depth: 1.1, vanish: 0.5, lift: 250 } };
  assert.equal(describeScene({ ...base, shafts: [{ from: [0.8, 0.1], to: [0.6, 0.8] }] }).scene.shafts.length, 1);
});
