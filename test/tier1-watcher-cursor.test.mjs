// The Watcher's cursor (tools/live-play/cursor.mjs): Ingram, 2026-11-28, "it needs life and a bit more randomness",
// and earlier "it should feel organic". The hand curves, lands softly, varies, fidgets and glances; a seed replays it.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chooseIdle, fidgetPath, gestureDuration, gesturePath, minimumJerk, seeded, wanderTarget
} from "../tools/live-play/cursor.mjs";

const chordDistance = (a, b, p) => {
  const dx = b.x - a.x, dy = b.y - a.y;
  return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / Math.hypot(dx, dy);
};

test("a seed replays the same hand; different seeds move differently", () => {
  const from = { x: 100, y: 100 }, to = { x: 900, y: 500 };
  assert.deepEqual(gesturePath(from, to, { rng: seeded(7) }), gesturePath(from, to, { rng: seeded(7) }));
  assert.notDeepEqual(gesturePath(from, to, { rng: seeded(7) }), gesturePath(from, to, { rng: seeded(8) }));
});

test("a move lands where it meant to, in time order, and never runs in a straight line", () => {
  const from = { x: 200, y: 800 }, to = { x: 1400, y: 300 };
  for (let seed = 1; seed <= 40; seed++) {
    const path = gesturePath(from, to, { rng: seeded(seed) });
    assert.deepEqual({ x: path.at(-1).x, y: path.at(-1).y }, to, `seed ${seed} lands on its target`);
    for (let k = 1; k < path.length; k++) assert.ok(path[k].t > path[k - 1].t, `seed ${seed}: time runs forward`);
    const bend = Math.max(...path.map((p) => chordDistance(from, to, p)));
    assert.ok(bend > 15, `seed ${seed}: the path bends (${bend.toFixed(1)} px off the straight line)`);
  }
});

test("longer moves take longer, but not proportionally, and every move varies", () => {
  const mean = (d) => { const r = seeded(3); let s = 0; for (let k = 0; k < 200; k++) s += gestureDuration(d, r); return s / 200; };
  const short = mean(60), mid = mean(600), long = mean(2400);
  assert.ok(short < mid && mid < long, `${short} < ${mid} < ${long}`);
  assert.ok(long / short < 6, "forty times the distance is nowhere near forty times the time");
  const r = seeded(11);
  assert.ok(new Set(Array.from({ length: 20 }, () => gestureDuration(500, r))).size > 10, "the same move varies");
});

test("the hand starts quickly and lands softly (minimum jerk)", () => {
  assert.equal(minimumJerk(0), 0);
  assert.equal(minimumJerk(1), 1);
  assert.ok(minimumJerk(0.5) > 0.49 && minimumJerk(0.5) < 0.51);
  assert.ok(minimumJerk(0.95) - minimumJerk(0.9) < minimumJerk(0.55) - minimumJerk(0.5), "slower at the end than the middle");
});

test("some long moves overshoot and correct; short ones never do", () => {
  const from = { x: 0, y: 0 }, to = { x: 1000, y: 0 };
  let overshoots = 0;
  for (let seed = 1; seed <= 200; seed++) if (gesturePath(from, to, { rng: seeded(seed) }).some((p) => p.x > 1010)) overshoots++;
  assert.ok(overshoots > 30 && overshoots < 120, `about a third overshoot (${overshoots}/200)`);
  for (let seed = 1; seed <= 100; seed++) assert.ok(!gesturePath(from, { x: 120, y: 0 }, { rng: seeded(seed) }).some((p) => p.x > 125));
});

test("moves and wanders stay on the canvas", () => {
  const bounds = { width: 2520, height: 3780 };
  for (let seed = 1; seed <= 50; seed++) {
    const rng = seeded(seed);
    for (const p of gesturePath({ x: 5, y: 5 }, { x: 0, y: 0 }, { rng, jitter: 40, bounds })) assert.ok(p.x >= 0 && p.y >= 0);
    const w = wanderTarget({ x: 2500, y: 3770 }, { rng, bounds });
    assert.ok(w.x <= bounds.width && w.y <= bounds.height);
  }
});

test("a fidget stays close to where the hand rests, in several little moves", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const at = { x: 500, y: 500 }, f = fidgetPath(at, { rng: seeded(seed) });
    assert.ok(f.length >= 6);
    assert.ok(f.every((p) => Math.hypot(p.x - at.x, p.y - at.y) < 25), `seed ${seed} stays within reach`);
  }
});

test("idle chooses among rest, fidget, wander and glances, only at what is on the board", () => {
  const rng = seeded(5), seen = {};
  const ctx = { current: { x: 1, y: 1 }, next: { x: 2, y: 2 }, recent: { x: 3, y: 3 }, tokens: [{ x: 4, y: 4 }] };
  for (let k = 0; k < 2000; k++) { const c = chooseIdle(ctx, rng); seen[c.kind] = (seen[c.kind] ?? 0) + 1; assert.ok(c.waitMs >= 1200 && c.waitMs <= 14000); }
  for (const kind of ["rest", "fidget", "wander", "glance", "ahead", "follow", "browse"]) assert.ok(seen[kind] > 40, `${kind} happens (${seen[kind]})`);
  const lone = seeded(6);
  for (let k = 0; k < 500; k++) assert.ok(["rest", "fidget", "wander"].includes(chooseIdle({}, lone).kind), "nothing to look at: no glance");
  const glance = Array.from({ length: 400 }, () => chooseIdle(ctx, rng)).find((c) => c.kind === "glance");
  assert.deepEqual(glance.target, ctx.current);
});

test("now and then the hand holds still a long while, as a person reading the board", () => {
  const rng = seeded(9), waits = Array.from({ length: 1000 }, () => chooseIdle({}, rng).waitMs);
  const long = waits.filter((w) => w >= 6000).length;
  assert.ok(long > 60 && long < 200, `${long} long stillnesses in 1000`);
});
