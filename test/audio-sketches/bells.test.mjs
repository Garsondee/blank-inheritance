// tools/audio-sketches/bells.mjs and many-bells.mjs: the cold open's bells (bi-a67.31), made by modal synthesis.
// Each test sets one property the brief or the physics asks for, and measures it. The full 80-second render is not
// run here (it takes about nine seconds); its measurements are in the card's notes.

import { test } from "node:test";
import assert from "node:assert/strict";

import { bellModes, cityEcho, distance, mixTowers, ringBell, seeded, stereoWav, swingStrikes, tocsinStrikes } from "../../tools/audio-sketches/bells.mjs";
import { LENGTH_S, leadOf, planScene, renderScene } from "../../tools/audio-sketches/many-bells.mjs";

const SR = 48000;

/** Energy at one frequency over a span (Goertzel), as power per sample. */
function powerAt(x, hz, from = 0, to = x.length) {
  const w = (2 * Math.PI * hz) / SR;
  const c = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = from; i < to; i++) {
    const s = x[i] + c * s1 - s2;
    s2 = s1; s1 = s;
  }
  return (s1 * s1 + s2 * s2 - c * s1 * s2) / (to - from) ** 2;
}
const energy = (x, from = 0, to = x.length) => {
  let e = 0;
  for (let i = from; i < to; i++) e += x[i] * x[i];
  return e;
};

test("the same seed makes the same bells; another seed makes others", () => {
  const a = planScene(7), b = planScene(7), c = planScene(8);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.towers[3].bells[0].strikes, c.towers[3].bells[0].strikes);
  const r = seeded(1), s = seeded(1);
  for (let i = 0; i < 5; i++) assert.equal(r(), s());
});

test("a bell's modes: the strike note at twice the prime, each partial a doublet, the upper ones dying sooner", () => {
  const tuned = bellModes(200, { detune: 0, ring: 14 });
  const centres = [];
  for (let i = 0; i < tuned.length; i += 2) centres.push((tuned[i].hz + tuned[i + 1].hz) / 2);
  assert.deepEqual(centres.map((h) => Math.round(h)), [100, 200, 240, 300, 400, 500, 534, 600, 800], "a tuned bell's partials");
  for (let i = 0; i < tuned.length; i += 2) {
    const split = tuned[i + 1].hz - tuned[i].hz;
    assert.ok(split >= 0.25 && split <= 1.45, `a doublet ${split.toFixed(2)} Hz apart: the warble`);
  }
  assert.ok(tuned[0].t60 > tuned[8].t60 && tuned[8].t60 > tuned[16].t60, "the hum outlasts the nominal, which outlasts the top");
  assert.ok(tuned.every((m) => m.t60 >= 1.5 * 0.92));
  const old = bellModes(200, { detune: 0.04, rand: seeded(9) });
  const nominal = (old[8].hz + old[9].hz) / 2;
  assert.ok(Math.abs(nominal - 400) < 1e-9, "an untuned bell keeps its strike note");
  const tierce = (old[4].hz + old[5].hz) / 2;
  assert.ok(Math.abs(tierce - 240) > 0.01 && Math.abs(tierce / 240 - 1) <= 0.04, `but its tierce strays (${tierce.toFixed(1)} Hz)`);
});

test("one stroke rings at the bell's partials, not between them, starts on the stroke and dies away", () => {
  const modes = bellModes(300, { detune: 0, ring: 8 });
  const x = ringBell(modes, [{ at: 0.1, strength: 1 }], 3 * SR, { clang: 0 });
  assert.equal(energy(x, 0, Math.floor(0.1 * SR) - 1), 0, "silent before the stroke");
  const on = powerAt(x, 600, 0.1 * SR, 0.6 * SR);
  const off = powerAt(x, 690, 0.1 * SR, 0.6 * SR);
  assert.ok(on > 100 * off, `the strike note stands out (${(10 * Math.log10(on / off)).toFixed(0)} dB over the gap beside it)`);
  assert.ok(powerAt(x, 360, 0.1 * SR, 0.6 * SR) > 30 * powerAt(x, 330, 0.1 * SR, 0.6 * SR), "so does the tierce");
  assert.ok(energy(x, 0.1 * SR, 0.6 * SR) > 4 * energy(x, 2.4 * SR, 2.9 * SR), "and it dies away");
});

test("a harder stroke is brighter, and the clang is short", () => {
  const modes = bellModes(300, { detune: 0, ring: 8 });
  const soft = ringBell(modes, [{ at: 0, strength: 0.3 }], SR, { clang: 0 });
  const hard = ringBell(modes, [{ at: 0, strength: 1 }], SR, { clang: 0 });
  const tilt = (x) => powerAt(x, 1200, 0, SR / 2) / powerAt(x, 150, 0, SR / 2);
  assert.ok(tilt(hard) > 1.5 * tilt(soft), "the upper partials come out with force");
  assert.equal(energy(ringBell(modes, [{ at: 5, strength: 1 }], SR)), 0, "a stroke after the render's end rings nothing, and breaks nothing");
  const clang = ringBell([], [{ at: 0, strength: 1 }], SR, { clang: 1 });
  assert.ok(energy(clang, 0, 0.03 * SR) > 0 && energy(clang, 0.04 * SR) === 0, "a 30 ms clang, then nothing");
});

test("a swung bell: brought up weak and one-sided, rung full and alternating, rung down after its stop", () => {
  const strikes = swingStrikes({ start: 1, stop: 30, period: 2, rand: seeded(4), build: 4, down: 5, lean: 0.05, jitter: 0.03 });
  assert.ok(strikes[0].at >= 1);
  assert.ok(strikes[0].strength < strikes[12].strength, "the first strokes are weaker than the full ones");
  const full = strikes.filter((s) => s.at > 8 && s.at < 28);
  for (let i = 1; i < full.length; i++) {
    const gap = full[i].at - full[i - 1].at;
    assert.ok(gap > 0.85 && gap < 1.15, `a stroke each half swing (${gap.toFixed(3)} s)`);
  }
  const last = strikes.at(-1);
  assert.ok(last.at >= 30 && last.at < 30 + 6 * 1.1, "it is rung down within its last half swings");
  assert.ok(last.strength < 0.7, "and the last strokes are weak");
  for (let i = 1; i < strikes.length; i++) assert.ok(strikes[i].at > strikes[i - 1].at, "in time order");
});

test("a tocsin is hammered fast and unevenly until its stop", () => {
  const strikes = tocsinStrikes({ start: 0.5, stop: 20, every: 0.45, rand: seeded(5) });
  assert.ok(strikes.length > 25);
  assert.ok(strikes.every((s) => s.at >= 0.5 && s.at < 20 && s.strength >= 0.55 && s.strength <= 1));
  const gaps = strikes.slice(1).map((s, i) => s.at - strikes[i].at);
  assert.ok(Math.min(...gaps) >= 0.45 * 0.82 - 1e-9, "never faster than a hand can hammer");
  assert.ok(new Set(gaps.map((g) => g.toFixed(3))).size > gaps.length * 0.8, "and not like a clock");
});

test("distance: a far tower is quieter, later, darker and more echo than bell", () => {
  const near = distance(400), far = distance(2400);
  assert.ok(far.gain < near.gain / 5);
  assert.ok(far.delaySec > near.delaySec);
  assert.ok(far.cutoffHz < near.cutoffHz);
  assert.ok(far.wet > near.wet);
  assert.equal(distance(1000, { spread: 0.35 }).delaySec, (1000 / 343) * 0.35);
});

test("the city's echo rings on after its input stops, and dies away", () => {
  const x = new Float32Array(4 * SR);
  x[0] = 1;
  const [l, r] = cityEcho(x, { t60: 1.5 });
  assert.equal(energy(l, 0, 0.03 * SR), 0, "the pre-delay");
  assert.ok(energy(l, 0.1 * SR, 0.6 * SR) > 0 && energy(r, 0.1 * SR, 0.6 * SR) > 0, "both sides");
  assert.ok(energy(l, 0.1 * SR, 0.6 * SR) > 100 * energy(l, 3 * SR, 3.5 * SR), "and it dies away");
});

test("mixing: a tower arrives at its delay, panned to its side; lead takes only silence off the front", () => {
  const bell = () => ringBell(bellModes(400, { ring: 3 }), [{ at: 0.2, strength: 1 }], 2 * SR, { clang: 0 });
  const opts = { distanceOptions: { spread: 1 }, echo: { t60: 0.5 } };
  const [l, r] = mixTowers([{ metres: 343, pan: -1, render: bell }], 2 * SR, opts);
  const firstSound = (x) => x.findIndex((v) => Math.abs(v) > 1e-6);
  assert.ok(Math.abs(firstSound(l) / SR - 1.2) < 0.01, "343 m away: a second late, after its own 0.2 s");
  assert.ok(energy(l) > 50 * energy(r, 0, 1.2 * SR + 0.04 * SR), "hard left, until the echo comes back on both sides");
  const [ll] = mixTowers([{ metres: 343, pan: -1, render: bell }], 2 * SR, { ...opts, lead: 1.15 });
  assert.ok(Math.abs(firstSound(ll) / SR - 0.05) < 0.01, "with the lead taken, it starts 50 ms in");
});

test("the scene: every tower starts within seconds of the others and stops one by one, out of step", () => {
  const plan = planScene();
  assert.equal(plan.towers.length, 18);
  const firsts = plan.towers.map((t) => Math.min(...t.bells.map((b) => b.strikes[0]?.at ?? Infinity)));
  assert.ok(Math.max(...firsts) < 3.1, "all at once: every ringer starts within three seconds");
  const lasts = plan.towers.map((t) => Math.max(...t.bells.map((b) => b.strikes.at(-1).at)));
  assert.ok(Math.min(...lasts) > 30 && Math.max(...lasts) < 70, "they stop between 30 s and 70 s");
  assert.ok(Math.max(...lasts) - Math.min(...lasts) >= 20, "the city falls quiet over twenty seconds or more");
  const crowd = Math.max(...lasts.map((t) => lasts.filter((u) => u >= t && u < t + 1).length));
  assert.ok(crowd <= 4, `one by one: never more than four towers fall silent in the same second (${crowd})`);
  const primes = plan.towers.flatMap((t) => t.bells.map((b) => b.prime));
  assert.equal(Math.min(...primes), 98, "the great bell is the deepest");
  assert.ok(Math.min(...plan.towers.map((t) => t.metres)) >= 380 && Math.max(...plan.towers.map((t) => t.metres)) <= 2600);
  const lead = leadOf(plan);
  assert.ok(lead > 0 && lead < 2, `the silence before the first arrival is taken off (${lead.toFixed(2)} s)`);
  assert.ok(LENGTH_S >= 60 && LENGTH_S <= 90, "60 to 90 s, as briefed");
});

test("a short render: stereo, the same samples twice, and a WAV that fades to its end", () => {
  const plan = planScene(3);
  plan.towers = plan.towers.slice(0, 2);
  const a = renderScene(plan, { seconds: 2 });
  const b = renderScene(plan, { seconds: 2 });
  assert.equal(a.length, 2);
  assert.equal(a[0].length, 2 * SR);
  assert.deepEqual(a[0], b[0]);
  assert.ok(energy(a[0]) > 0 && energy(a[1]) > 0);
  const wav = stereoWav(a, { fadeSec: 0.5 });
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.equal(wav.readUInt16LE(22), 2);
  assert.equal(wav.readUInt32LE(24), SR);
  assert.equal(wav.length, 44 + 2 * SR * 4);
  let peak = 0;
  for (let i = 44; i < wav.length; i += 2) peak = Math.max(peak, Math.abs(wav.readInt16LE(i)));
  assert.ok(peak > 28000 && peak <= 29200, `peak about -1 dBFS (${peak})`);
  assert.ok(Math.abs(wav.readInt16LE(wav.length - 4)) <= 2, "faded to nothing at the end (bar the dither)");
});
