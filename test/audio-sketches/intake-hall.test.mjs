// tools/audio-sketches/intake-hall.mjs: the made sounds of the intake hall (B1.C1.E1.S3, 24 November 2026). The
// loops must loop without a seam, the clock must tick once a second, the fan must turn whole turns, and the glass
// must sound like glass on wood. The ids are the ones the Stagecraft and Scene Agent's soundscape names.

import { test } from "node:test";
import assert from "node:assert/strict";

import { CLINKS, FAN, LOOP_SECONDS, SR, ceilingFan, clink, renderAll, tubeCap, wallClock } from "../../tools/audio-sketches/intake-hall.mjs";

const rms = (x, a, b) => { a = Math.round(a); b = Math.round(b); let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return Math.sqrt(e / (b - a)); };
const db = (v) => 20 * Math.log10(v + 1e-15);
const highShare = (x) => { let e = 0, t = 0, p = 0, y = 0; for (let i = 0; i < x.length; i++) { y = 0.88 * (y + x[i] - p); p = x[i]; e += y * y; t += x[i] * x[i]; } return e / t; };
/** Power at one frequency over a span (Goertzel). */
const power = (x, hz, a, b) => {
  const c = 2 * Math.cos((2 * Math.PI * hz) / SR);
  let s1 = 0, s2 = 0;
  for (let i = a; i < b; i++) { const s = x[i] + c * s1 - s2; s2 = s1; s1 = s; }
  return (s1 * s1 + s2 * s2 - c * s1 * s2) / (b - a) ** 2;
};

const clock = wallClock();
const fan = ceilingFan();

test("the files are the ids the soundscape names", () => {
  assert.deepEqual(renderAll().map(([name]) => name.replace(/\.wav$/, "")), [
    "intake-hall-wall-clock", "intake-hall-ceiling-fan",
    "intake-glass-tube-clink-1", "intake-glass-tube-clink-2", "intake-glass-tube-clink-3", "intake-glass-tube-clink-4",
    "intake-tube-cap"
  ]);
});

test("the clock: exactly 60 s, one tick each second, tick and tock a shade apart", () => {
  const [l] = clock;
  assert.equal(l.length, LOOP_SECONDS * SR);
  // The loudest 20 ms of each second sits where its tick lands.
  for (const s of [0, 1, 17, 59]) {
    let best = 0, at = 0;
    for (let t = s * SR; t < (s + 1) * SR - 960; t += 480) { const v = rms(l, t, t + 960); if (v > best) { best = v; at = t; } }
    assert.ok(Math.abs(at - (s * SR + 0.02 * SR)) <= 960, `second ${s}'s tick at ${at / SR} s`);
  }
  const tick = power(l, 2650, 0.02 * SR, 0.035 * SR) / power(l, 2465, 0.02 * SR, 0.035 * SR);
  const tock = power(l, 2650, 1.02 * SR, 1.035 * SR) / power(l, 2465, 1.02 * SR, 1.035 * SR);
  assert.ok(tick > tock * 1.5, "the tock is lower than the tick");
});

test("the clock loops with no seam: the end is the steady state any second ends in", () => {
  for (const ch of clock) {
    // Each tick is a little louder or softer than the last, so the wrapped end and start are held to the range
    // that the 59 joins inside the loop span.
    const seconds = Array.from({ length: LOOP_SECONDS - 1 }, (_, k) => k + 1);
    const tails = seconds.map((k) => db(rms(ch, k * SR - 0.4 * SR, k * SR)));
    const heads = seconds.map((k) => db(rms(ch, k * SR, k * SR + 0.015 * SR)));
    const within = (v, list) => v >= Math.min(...list) - 0.2 && v <= Math.max(...list) + 0.2;
    assert.ok(within(db(rms(ch, ch.length - 0.4 * SR, ch.length)), tails), "the tail before tick 0, wrapped round");
    assert.ok(within(db(rms(ch, 0, 0.015 * SR)), heads), "the first second starts as every second starts");
  }
});

test("the fan: whole turns, three blades sweeping by, the motor's hum, and no seam", () => {
  assert.ok(Number.isInteger((LOOP_SECONDS * FAN.turnsPerSec)));
  const [l, r] = fan;
  assert.equal(l.length, LOOP_SECONDS * SR);
  // The swish swells at the blade rate (2.4 a second): its envelope, sampled every 10 ms, repeats at that period.
  const env = [];
  for (let t = 0; t + 480 < l.length; t += 480) env.push(rms(l, t, t + 480));
  const mean = env.reduce((m, v) => m + v, 0) / env.length;
  const lag = (k) => { let s = 0; for (let i = 0; i + k < env.length; i++) s += (env[i] - mean) * (env[i + k] - mean); return s; };
  const bladeLag = Math.round(100 / (FAN.turnsPerSec * FAN.blades)); // about 42 steps of 10 ms
  assert.ok(lag(bladeLag) > lag(Math.round(bladeLag / 2)), "a swell every blade, a lull between");
  assert.ok(power(l, 100, 0, 4 * SR) > power(l, 137, 0, 4 * SR) * 20, "the motor's 100 Hz");
  for (const ch of [l, r]) {
    const first = db(rms(ch, 0, SR)), last = db(rms(ch, ch.length - SR, ch.length)), mid = db(rms(ch, 30 * SR, 31 * SR));
    assert.ok(Math.abs(first - mid) < 1 && Math.abs(last - mid) < 1, `${first.toFixed(1)}, ${mid.toFixed(1)}, ${last.toFixed(1)} dB`);
    // The join is no bigger a step than the sound takes anywhere else.
    let typical = 0;
    for (let i = 30 * SR; i < 31 * SR; i++) typical = Math.max(typical, Math.abs(ch[i] - ch[i - 1]));
    assert.ok(Math.abs(ch[0] - ch[ch.length - 1]) < typical);
  }
});

test("a clink: silent until it lands, mostly glass ringing high, gone by the end, the same every time", () => {
  const x = clink({ f1: CLINKS[0].f1 });
  assert.equal(rms(x, 0, 0.0099 * SR), 0);
  assert.ok(highShare(x.slice(0.03 * SR)) > 0.6, "after the knock, the glass's highs carry it");
  assert.ok(db(rms(x, 1.4 * SR, 1.6 * SR)) < db(rms(x, 0.01 * SR, 0.1 * SR)) - 45, "rung out");
  assert.deepEqual(clink({ f1: CLINKS[0].f1 }), x);
  const others = CLINKS.map((c) => clink({ f1: c.f1, soft: c.soft }));
  assert.notDeepEqual(others[1], others[0], "four different clinks");
});

test("the cap: a pop, a breath, then the tube into the rack", () => {
  const x = tubeCap();
  const win = (t) => db(rms(x, t * SR, (t + 0.03) * SR));
  assert.ok(win(0.1) > win(0.4) + 12, "the pop, then quiet");
  assert.ok(win(0.5) > win(0.4) + 12, "then the clink");
  assert.ok(win(1.6) < win(0.5) - 40, "and it is over");
});
