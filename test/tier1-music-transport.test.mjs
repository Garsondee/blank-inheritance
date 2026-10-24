// Tier 1 — the dynamic-music shared bar grid (scripts/core/music-transport.mjs):
// bars, loop iterations, the two-clock mapping, and when a change is allowed to land.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  BEATS_PER_BAR,
  MUSIC_STEPS,
  audioTimeFor,
  barDurationSec,
  catchUpStart,
  clockOrigin,
  driftSec,
  iterationsInWindow,
  loopDurationSec,
  loopPhaseAt,
  loopPositionAt,
  loopStartTime,
  needsResync,
  nextChangeBoundary
} from "../module/blank-inheritance/scripts/core/music-transport.mjs";

test("MUSIC_STEPS is the six-step ladder, in order", () => {
  assert.deepEqual(MUSIC_STEPS, ["hush", "hint", "undercurrent", "tension", "drive", "full"]);
});

test("barDurationSec and loopDurationSec match the spike gate's own numbers (109 BPM, 8 bars)", () => {
  assert.ok(Math.abs(barDurationSec(109) - 4 * 60 / 109) < 1e-9);
  assert.equal(BEATS_PER_BAR, 4);
  assert.ok(Math.abs(loopDurationSec(109, 8) - 17.614678899082568) < 1e-9);
});

test("loopPositionAt counts whole loops from the epoch, fractionally", () => {
  const epoch = 1000;
  const dur = loopDurationSec(120, 4); // 8s
  assert.equal(loopPositionAt(epoch, 120, 4, epoch), 0);
  assert.equal(loopPositionAt(epoch, 120, 4, epoch + dur), 1);
  assert.equal(loopPositionAt(epoch, 120, 4, epoch + dur * 1.5), 1.5);
  assert.ok(loopPositionAt(epoch, 120, 4, epoch - 1) < 0, "before the epoch is negative");
});

test("loopStartTime and loopPhaseAt agree with each other", () => {
  const epoch = 0;
  const bpm = 120;
  const bars = 4; // 8s per loop
  for (const t of [0, 3, 8, 8.001, 19.999, 20]) {
    const phase = loopPhaseAt(epoch, bpm, bars, t);
    assert.equal(phase.startTime, loopStartTime(epoch, bpm, bars, phase.iteration));
    assert.ok(phase.u >= 0 && phase.u < 1, `u=${phase.u} out of range at t=${t}`);
    assert.ok(Math.abs(phase.startTime + phase.u * loopDurationSec(bpm, bars) - t) < 1e-9);
  }
});

test("a 4-bar stem restarts twice for every once an 8-bar stem does, from the same epoch", () => {
  const epoch = 500;
  const bpm = 100;
  const fourBar = iterationsInWindow(epoch, bpm, 4, epoch, loopDurationSec(bpm, 8));
  const eightBar = iterationsInWindow(epoch, bpm, 8, epoch, loopDurationSec(bpm, 8));
  assert.equal(fourBar.length, 2);
  assert.equal(eightBar.length, 1);
  assert.equal(fourBar[0].when, epoch);
  assert.equal(fourBar[1].when, epoch + loopDurationSec(bpm, 4));
  assert.equal(eightBar[0].when, epoch);
});

test("iterationsInWindow only returns starts actually inside [from, from+lookAhead)", () => {
  const epoch = 0;
  const its = iterationsInWindow(epoch, 120, 2, 10.5, 4); // 2-bar loop at 120 BPM = 4s
  for (const it of its) assert.ok(it.when >= 10.5 && it.when < 14.5);
});

test("nextChangeBoundary lands on the phrase grid, at least minLeadSec after `from`", () => {
  const epoch = 0;
  const bpm = 120; // bar = 2s
  const boundary = nextChangeBoundary(epoch, bpm, 4, 3, 0.5); // 4-bar phrase = 8s grid: 0, 8, 16...
  assert.equal(boundary, 8);
  assert.ok(boundary >= 3 + 0.5);
});

test("nextChangeBoundary never lands earlier than the minimum lead, even right on a grid line", () => {
  const epoch = 0;
  const bpm = 120;
  // from is exactly on a grid line (8s); with a 0.5s lead the earliest allowed is 8.5s, so the next boundary is 16s.
  const boundary = nextChangeBoundary(epoch, bpm, 4, 8, 0.5);
  assert.equal(boundary, 16);
});

test("the two-clock mapping: origin, translating shared time, and measuring drift", () => {
  const origin = clockOrigin(/* sharedNow */ 100, /* audioNow */ 250);
  assert.equal(origin, 150);
  assert.equal(audioTimeFor(origin, 100), 250);
  assert.equal(audioTimeFor(origin, 110), 260);
  assert.equal(driftSec(origin, 110, 260), 0, "no drift when the mapping still predicts correctly");
  assert.ok(Math.abs(driftSec(origin, 110, 260.06) - 0.06) < 1e-9);
});

test("needsResync only trips past the 40ms threshold", () => {
  const origin = clockOrigin(0, 0);
  assert.equal(needsResync(origin, 10, 10.03), false);
  assert.equal(needsResync(origin, 10, 10.05), true);
  assert.equal(needsResync(origin, 10, 9.95), true, "drift the other way counts too");
});

test("catchUpStart gives a newly-joined client the right offset into the loop it already missed", () => {
  const epoch = 0;
  const bpm = 120;
  const bars = 4; // 8s loop
  const sharedNow = 10; // 2s into the second iteration (8..16)
  const { when, offset } = catchUpStart(epoch, bpm, bars, sharedNow, /* audioNow */ 99.5);
  assert.equal(when, 99.5, "starts right now on this client's own audio clock");
  assert.ok(Math.abs(offset - 2) < 1e-9, "2 seconds into the loop, not restarted from its top");
});
