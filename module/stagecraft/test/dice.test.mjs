// Dice on the stage (design/stagecraft/dice.md): the solids and their symmetries, and the throw. Foundry's number is the one
// that comes up, on every die, for every seed; the throw is the same to the bit from the same seed; every die rests on the
// floor; a big throw is quick to work out; and nothing in the dice code picks a number of its own.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SHAPES, solid, relabel, apply, dot } from "../scripts/core/dice/solids.mjs";
import { planThrow, poseAt, qrot, hashString, rng, floorOf, DICE, placeRow, placeResult } from "../scripts/core/dice/throw.mjs";
import { makeRig } from "../scripts/core/rigspace.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const LIMITS = { x: [-1800, 1800], z: [-2300, 260] };
const CARDS = [{ id: "a", X: -300, Z: -900 }, { id: "b", X: 200, Z: -1000, yaw: 20 }, { id: "c", X: 700, Z: -700 }, { id: "d", X: -900, Z: -1300, down: true }];

test("each die has the right faces, numbers and turns onto itself", () => {
  const want = { d4: [4, 4, 12], d6: [6, 6, 24], d8: [8, 8, 24], d10: [10, 10, 10], d12: [12, 12, 60], d20: [20, 20, 60] };
  for (const k of SHAPES) {
    const s = solid(k);
    const [faces, features, turns] = want[k];
    assert.equal(s.faces.length, faces, `${k} faces`);
    assert.equal(s.labels.length, features, `${k} numbers`);
    assert.deepEqual([...s.labels].sort((a, b) => a - b), Array.from({ length: features }, (_, i) => i + 1), `${k} numbered 1 to ${features}`);
    assert.equal(s.symmetries.length, turns, `${k} symmetries`);
    for (const f of s.faces) assert.ok(dot(f.normal, f.centre) > 0, `${k}: a face normal points out`);
  }
});

test("every number can be carried onto every feature that lands up, by a turn that maps the solid onto itself", () => {
  for (const k of SHAPES) {
    const s = solid(k);
    for (let landed = 0; landed < s.dirs.length; landed++) for (const label of s.labels) {
      const m = relabel(s, landed, label);
      assert.ok(m, `${k}: ${label} onto feature ${landed}`);
      const moved = apply(m, s.dirs[s.labels.indexOf(label)]);
      assert.ok(dot(moved, s.dirs[landed]) > 0.99999);
      // a symmetry: every corner lands on a corner
      for (const v of s.verts) assert.ok(s.verts.some((w) => Math.hypot(...apply(m, v).map((x, i) => x - w[i])) < 1e-6));
    }
  }
});

test("Foundry's number is the one that comes up, on every kind of die, over many throws, and every die rests on the floor", () => {
  let n = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const dice = SHAPES.map((shape) => ({ shape, label: 1 + ((seed * 7 + shape.length) % solid(shape).labels.length) }));
    const plan = planThrow(dice, { limits: LIMITS, cards: CARDS }, hashString(`message-${seed}`));
    for (const d of plan.dice) {
      const s = solid(d.shape);
      const { p, q } = poseAt(d, plan.hz, d.rest / plan.hz);
      const up = qrot(q, s.dirs[s.labels.indexOf(d.label)])[1];
      assert.ok(up > (s.byCorner ? 0.9 : 0.96), `${d.shape} seed ${seed}: ${d.label} is up (${up.toFixed(3)})`);
      assert.ok(p[1] < 60, `${d.shape} seed ${seed}: on the floor (${p[1].toFixed(1)})`);
      assert.ok(p[0] >= LIMITS.x[0] && p[0] <= LIMITS.x[1] && p[2] >= LIMITS.z[0] && p[2] <= LIMITS.z[1] + 1, `${d.shape} seed ${seed}: within the floor`);
      n++;
    }
  }
  assert.equal(n, 120 * SHAPES.length);
});

test("the same seed gives the same throw to the bit; another seed does not", () => {
  const dice = Array.from({ length: 12 }, (_, i) => ({ shape: SHAPES[i % 6], label: 1 + (i % 4) }));
  const a = planThrow(dice, { limits: LIMITS, cards: CARDS }, 7);
  const b = planThrow(dice, { limits: LIMITS, cards: CARDS }, 7);
  const c = planThrow(dice, { limits: LIMITS, cards: CARDS }, 8);
  assert.ok(a.dice.every((d, i) => d.path.length === b.dice[i].path.length && d.path.every((x, k) => x === b.dice[i].path[k])));
  assert.ok(a.dice.some((d, i) => d.path[700] !== c.dice[i].path[700]));
});

test("dice knock off the cards, and settle within about two seconds", () => {
  let hits = 0;
  let longest = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const plan = planThrow([{ shape: "d20", label: 20 }, { shape: "d6", label: 3 }, { shape: "d8", label: 5 }], { limits: LIMITS, cards: CARDS }, seed);
    hits += plan.dice.reduce((s, d) => s + d.hits.length, 0);
    longest = Math.max(longest, plan.settle);
  }
  assert.ok(hits > 0, "some dice strike a card");
  assert.ok(longest < 3.6, `the longest throw settled in ${longest.toFixed(2)} s`);
});

test("forty dice are worked out in a few milliseconds", () => {
  const dice = Array.from({ length: 40 }, (_, i) => ({ shape: "d6", label: 1 + (i % 6) }));
  planThrow(dice, { limits: LIMITS, cards: CARDS }, 1);                 // warm up
  // the best of three, so the test measures the code and not how busy the machine is (the full suite runs files in parallel)
  let ms = Infinity;
  let plan;
  for (let k = 0; k < 3; k++) { const t0 = performance.now(); plan = planThrow(dice, { limits: LIMITS, cards: CARDS }, 2 + k); ms = Math.min(ms, performance.now() - t0); }
  assert.equal(plan.dice.length, 40);
  assert.ok(ms < 150, `${ms.toFixed(1)} ms at best of three`);
});

test("the seed is integer arithmetic only, and the same everywhere", () => {
  assert.equal(hashString("abc"), 440920331);
  const r = rng(12345);
  assert.deepEqual([r(), r(), r()].map((x) => Math.round(x * 1e9)), [979728268, 306752264, 484205422]);
});

test("nothing in the dice code makes up a number of its own", () => {
  const dir = path.join(here, "..", "scripts", "core", "dice");
  for (const f of readdirSync(dir)) assert.ok(!/Math\.random/.test(readFileSync(path.join(dir, f), "utf8")), `${f} calls Math.random`);
});

/* ------------------------------------------------------------------ reading Foundry's rolls, and who sees them */

import { diceOf, naturalOf, sightOf } from "../scripts/core/dice/read.mjs";

// a v14 Roll#toJSON() of 2d20kh+7 (fortune: the higher kept), and an SF2E-shaped damage roll with its nested instance pool
const CHECK = { class: "CheckRoll", formula: "2d20kh + 7", total: 24, evaluated: true, terms: [
  { class: "Die", number: 2, faces: 20, modifiers: ["kh"], results: [{ result: 4, active: false, discarded: true }, { result: 17, active: true }] },
  { class: "OperatorTerm", operator: "+" }, { class: "NumericTerm", number: 7 }] };
const DAMAGE = { class: "DamageRoll", formula: "(2d8 + 4)[slashing]", total: 13, evaluated: true, terms: [
  { class: "InstancePool", rolls: [{ class: "DamageInstance", terms: [{ class: "Grouping", term: { class: "ArithmeticExpression", operands: [
    { class: "Die", number: 2, faces: 8, results: [{ result: 3, active: true }, { result: 6, active: true }] }, { class: "NumericTerm", number: 4 }] } }] }] }] };

test("Foundry's roll data is read into dice, nested pools and dropped results included; a d100 is two d10s", () => {
  const { dice, other } = diceOf([JSON.stringify(CHECK), DAMAGE]);
  assert.deepEqual(dice.map((d) => [d.shape, d.label, d.kept, d.roll]), [["d20", 4, false, 0], ["d20", 17, true, 0], ["d8", 3, true, 1], ["d8", 6, true, 1]]);
  assert.deepEqual(other, []);
  assert.equal(naturalOf([CHECK]), 17);
  const pct = diceOf([{ terms: [{ class: "Die", faces: 100, results: [{ result: 47, active: true }] }] }]).dice;
  assert.deepEqual(pct.map((d) => [d.shape, d.face, d.label, d.show]), [["d10", "tens", 5, "40"], ["d10", "units", 8, "7"]]);
  const hundred = diceOf([{ terms: [{ class: "Die", faces: 100, results: [{ result: 100, active: true }] }] }]).dice;
  assert.deepEqual(hundred.map((d) => d.show), ["00", "0"]);
  const odd = diceOf([{ terms: [{ class: "Die", faces: 3, results: [{ result: 2, active: true }] }, { class: "Coin", faces: 2, results: [{ result: 1 }] }] }]);
  assert.deepEqual([odd.dice.length, odd.other], [0, [{ faces: 3, result: 2, kept: true }]]);
});

test("who sees what, as Ingram answered (dice.md §3)", () => {
  const gm = "gm";
  const base = { gmIds: [gm] };
  const see = (m, viewer, readable) => sightOf({ ...base, ...m, viewer, viewerIsGM: viewer === gm, readable });
  // anyone's public roll: solid and read everywhere
  assert.deepEqual(see({ author: "p1" }, "p2", true), { look: "solid", read: true });
  // the GM's hidden roll: players see nothing
  assert.deepEqual(see({ author: gm, authorIsGM: true, whisper: [gm] }, "p1", false), { look: "none", read: false });
  assert.deepEqual(see({ author: gm, authorIsGM: true, whisper: [gm], blind: true }, gm, true), { look: "solid", read: true });
  // a player's roll to the GM: ethereal on every screen; read only where Foundry lets it be
  assert.deepEqual(see({ author: "p1", whisper: [gm] }, "p1", true), { look: "ethereal", read: true });
  assert.deepEqual(see({ author: "p1", whisper: [gm] }, "p2", false), { look: "ethereal", read: false });
  assert.deepEqual(see({ author: "p1", whisper: [gm] }, gm, true), { look: "ethereal", read: true });
  // a blind roll: the roller sees it fall but not the number
  assert.deepEqual(see({ author: "p1", whisper: [gm], blind: true }, "p1", false), { look: "ethereal", read: false });
  // a roll to oneself only
  assert.deepEqual(see({ author: "p1", whisper: ["p1"] }, "p1", true), { look: "solid", read: true });
  assert.deepEqual(see({ author: "p1", whisper: ["p1"] }, "p2", false), { look: "none", read: false });
});

test("a roll's dice come as a group from a point of its own, above the floor, the same on every screen (Ingram, 2026-11-29)", () => {
  const dice = [{ shape: "d20", label: 7 }, { shape: "d6", label: 2 }, { shape: "d8", label: 4 }];
  const starts = [];
  for (let seed = 1; seed <= 30; seed++) {
    const plan = planThrow(dice, { limits: LIMITS, cards: CARDS }, hashString(`message-${seed}`));
    const first = plan.dice.map((d) => [d.path[0], d.path[1], d.path[2]]);
    for (const p of first) assert.ok(p[1] >= 400, `seed ${seed}: thrown in from above the floor (${p[1].toFixed(0)})`);
    const xs = first.map((p) => p[0]);
    assert.ok(Math.max(...xs) - Math.min(...xs) < 6 * DICE.size, `seed ${seed}: the dice leave together, as one handful`);
    starts.push(xs.reduce((a, b) => a + b, 0) / xs.length);
    const again = planThrow(dice, { limits: LIMITS, cards: CARDS }, hashString(`message-${seed}`));
    assert.deepEqual([...again.dice[0].path.slice(0, 3)], [...plan.dice[0].path.slice(0, 3)], "the same roll starts at the same point on every screen");
  }
  const w = LIMITS.x[1] - LIMITS.x[0];
  assert.ok(Math.max(...starts) - Math.min(...starts) > w * 0.3, "from a different point roll to roll, not always the same place");
});

test("a roll thrown while another's dice still lie lands clear of them: its dice and its numbers never on theirs (Ingram, 2026-11-29)", () => {
  const dice = [{ shape: "d20", label: 11 }, { shape: "d20", label: 5 }];
  for (let seed = 1; seed <= 20; seed++) {
    const first = planThrow(dice, { limits: LIMITS, cards: CARDS }, hashString(`first-${seed}`));
    const lying = first.dice.map((d) => ({ X: d.path[d.rest * 7], Z: d.path[d.rest * 7 + 2] }));
    const second = planThrow(dice, { limits: LIMITS, cards: CARDS, avoid: lying }, hashString(`second-${seed}`));
    const near = Math.min(...second.dice.flatMap((d) => lying.map((a) => Math.hypot(d.path[d.rest * 7] - a.X, d.path[d.rest * 7 + 2] - a.Z))));
    assert.ok(near > DICE.size * 2, `seed ${seed}: the second roll's dice lie clear of the first's (nearest ${near.toFixed(0)}, a die is ${DICE.size})`);
  }
});

test("each roll's risen row takes a place of its own, clear of the rows still showing and inside the span (Ingram, 2026-11-29)", () => {
  const clear = (a, b, gap) => Math.abs(a.x - b.x) >= (a.w + b.w) / 2 + gap - 1e-6;
  const within = (r, span) => r.x - r.w / 2 >= span[0] - 1e-6 && r.x + r.w / 2 <= span[1] + 1e-6;
  // alone: the view's middle
  assert.deepEqual(placeRow(331, [], 926, [88, 1424], 67), { x: 926, k: 1 });
  // the rig's own numbers (Dawn, 2026-11-29): the view's middle right of the span's, a check's plate there, then 2d6 + 3,
  // whose row is wider. Pushed right by a lane's width, the rack's margin pulled it back onto the first; now it goes left
  const span = [87.7, 1424.1];
  const first = { x: 926, w: 331 };
  const second = placeRow(598, [first], 926, span, 67);
  assert.equal(second.k, 1, "both fit at full size");
  assert.ok(second.x < first.x, `the free side is the left (got ${second.x.toFixed(0)})`);
  assert.ok(clear({ ...second, w: 598 }, first, 67) && within({ ...second, w: 598 }, span));
  // a third while both show: wherever is free, smaller if it must be, never on either
  const third = placeRow(331, [first, { x: second.x, w: 598 }], 926, span, 67);
  const t3 = { x: third.x, w: 331 * third.k };
  assert.ok(third.k < 1 && third.k >= 0.55, `shrunk to fit (k ${third.k})`);
  assert.ok(clear(t3, first, 67) && clear(t3, { x: second.x, w: 598 }, 67) && within(t3, span));
  // with room on both sides, the nearer to the middle, and the right when they are as near
  assert.ok(placeRow(200, [{ x: 0, w: 200 }], 0, [-1000, 1000], 20).x > 0);
  assert.equal(placeRow(200, [{ x: -300, w: 200 }], 0, [-1000, 1000], 20).x, 0, "the first one gone from the middle: the middle again");
  // no room anywhere: half size, where it lies least on the others, still inside the span
  const crowded = placeRow(400, [{ x: -300, w: 400 }, { x: 300, w: 400 }], 0, [-500, 500], 20);
  assert.equal(crowded.k, 0.55);
  assert.ok(within({ x: crowded.x, w: 400 * 0.55 }, [-500, 500]));
  // without a span (no rack): never shrinks
  assert.equal(placeRow(500, [{ x: 0, w: 500 }, { x: 600, w: 500 }], 0, null, 50).k, 1);
});

test("results stand side by side, then a tier up while the view has room; full size or not at all when asked (2026-11-29)", () => {
  const span = [88, 1424];
  const first = { x: 926, w: 600, tier: 0 };
  // one tier only, and no room beside the first at full size: nothing, so the roll waits its turn
  assert.equal(placeResult(600, [first, { x: 300, w: 400, tier: 0 }], 926, span, 60, 1, { shrink: false }), null);
  // a second tier: the result goes up, at full size
  const up = placeResult(600, [first, { x: 300, w: 400, tier: 0 }], 926, span, 60, 2, { shrink: false });
  assert.equal(up.tier, 1);
  assert.equal(up.k, 1);
  // room beside: the same tier, beside it
  const beside = placeResult(400, [first], 926, span, 60, 3, { shrink: false });
  assert.equal(beside.tier, 0);
  assert.ok(Math.abs(beside.x - first.x) >= (400 + 600) / 2 + 60 - 1e-6);
  // allowed to shrink at last: the lowest tier, smaller
  const small = placeResult(600, [first, { x: 300, w: 400, tier: 0 }], 926, span, 60, 1);
  assert.equal(small.tier, 0);
  assert.ok(small.k < 1);
});

test("the dice's floor is the painted floor: never in front of the picture or past its sides", () => {
  const rig = makeRig({ size: [1920, 960] }, { horizon: 0.56, floorFront: 0.935, depth: 1.1, vanish: 0.52, lift: 250 });
  const floor = floorOf(rig, LIMITS);
  const front = rig.standing([0.5, 0.955]);
  assert.ok(floor.z[1] < front.Z && floor.z[1] <= LIMITS.z[1], `front ${floor.z[1]} behind the picture's edge ${front.Z.toFixed(0)}`);
  assert.ok(floor.x[0] >= LIMITS.x[0] && floor.x[1] <= LIMITS.x[1] && floor.x[0] < floor.x[1]);
  const cards = [{ id: "a", X: 0, Z: floor.z[1] - 40 }, { id: "b", X: 300, Z: floor.z[1] - 300 }];
  for (let seed = 1; seed <= 20; seed++) {
    const plan = planThrow([{ shape: "d20", label: 7 }, { shape: "d6", label: 2 }], { limits: floor, cards }, seed);
    assert.ok(plan.tries <= 3, `seed ${seed}: ${plan.tries} tries, ${plan.why}`);
    for (const d of plan.dice) { const o = d.rest * 7; assert.ok(d.path[o + 2] <= floor.z[1] + 1); }
  }
});
