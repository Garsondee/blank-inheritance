// The Music Lab's sample-accurate offline mixer (tools/music-lab/core/mix-pcm.mjs), checked against synthetic PCM
// buffers whose exact output is known by hand.

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildEnvelope, clamp, mixStems, peakOf } from "../../tools/music-lab/core/mix-pcm.mjs";

test("buildEnvelope is flat within a segment and clamps to the array's own length", () => {
  const env = buildEnvelope([{ fromSec: 0, toSec: 1, level: 0.5 }, { fromSec: 1, toSec: 2, level: 0.5 }], 2, 10, { edgeSec: 0 });
  assert.equal(env.length, 20);
  assert.ok(env.every((v) => v === 0.5), "no boundary ramp when the level either side is the same");
});

test("buildEnvelope ramps linearly across a boundary where the level actually changes", () => {
  const env = buildEnvelope([{ fromSec: 0, toSec: 1, level: 0 }, { fromSec: 1, toSec: 2, level: 1 }], 2, 10, { edgeSec: 0.1 });
  // boundary at sample 10, edge 1 sample either side (0.1s * 10Hz): a short ramp through it
  assert.equal(env[8], 0, "well before the ramp");
  assert.ok(env[10] > 0 && env[10] < 1, "mid-ramp");
  assert.equal(env[12], 1, "settled after the ramp");
});

test("mixStems places a stem's loop at exactly the right sample, scaled by its own gain segment", () => {
  const sampleRate = 10;
  const bpm = 60; // 1 beat/sec, 4 beats/bar = 4s/bar
  const bars = 1; // 4s loop, 40 frames at 10Hz
  const pcm = new Float32Array(40).fill(1); // mono-as-stereo? use channels=1 for simplicity below
  const stems = { a: { pcm, bars, gainTimeline: [{ fromSec: 0, toSec: 4, level: 0.5 }, { fromSec: 4, toSec: 8, level: 1 }] } };
  const out = mixStems({ stems, setGain: 2, bpm, sampleRate, channels: 1, durationSec: 8 });
  assert.equal(out.length, 80);
  // first iteration (0..4s): gain 0.5 * setGain 2 = 1 (away from the edge ramp)
  assert.ok(Math.abs(out[15] - 1) < 1e-6, `frame 15: ${out[15]}`);
  // second iteration (4..8s): gain 1 * setGain 2 = 2
  assert.ok(Math.abs(out[55] - 2) < 1e-6, `frame 55: ${out[55]}`);
});

test("mixStems sums overlapping stems rather than replacing them", () => {
  const sampleRate = 10;
  const bpm = 60;
  const bars = 1; // 4s loop
  const a = new Float32Array(40).fill(1);
  const b = new Float32Array(40).fill(2);
  const full = [{ fromSec: 0, toSec: 8, level: 1 }];
  const out = mixStems({ stems: { a: { pcm: a, bars, gainTimeline: full }, b: { pcm: b, bars, gainTimeline: full } }, bpm, sampleRate, channels: 1, durationSec: 8 });
  assert.ok(Math.abs(out[20] - 3) < 1e-6, "1 + 2, summed");
});

test("mixStems skips a stem with no bar count (a one-shot or a full mix) rather than guessing how to loop it", () => {
  const out = mixStems({ stems: { a: { pcm: new Float32Array(10).fill(1), bars: null, gainTimeline: [{ fromSec: 0, toSec: 1, level: 1 }] } }, bpm: 60, sampleRate: 10, channels: 1, durationSec: 1 });
  assert.ok(out.every((v) => v === 0));
});

test("a gain of 0 across an entire segment contributes nothing at all, not even silent additions", () => {
  const out = mixStems({
    stems: { a: { pcm: new Float32Array(10).fill(5), bars: 1, gainTimeline: [{ fromSec: 0, toSec: 1, level: 0 }] } },
    bpm: 600, sampleRate: 10, channels: 1, durationSec: 1
  });
  assert.ok(out.every((v) => v === 0));
});

test("peakOf and clamp agree on what needed clamping", () => {
  const buf = new Float32Array([0.2, -0.5, 1.4, -1.9, 0.9]);
  assert.ok(Math.abs(peakOf(buf) - 1.9) < 1e-5);
  const touched = clamp(buf);
  assert.equal(touched, 2);
  const expected = [0.2, -0.5, 1, -1, 0.9];
  [...buf].forEach((v, i) => assert.ok(Math.abs(v - expected[i]) < 1e-5, `sample ${i}: ${v}`));
  assert.equal(peakOf(buf), 1);
});
