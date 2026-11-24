// tools/audio-sketches/drum.mjs and opening-v3b.mjs: a snare that sounds recorded (24 November 2026; Ingram asked
// for v3's snare to be "a little more real sounding"). Each test measures one of the things a real drum, a real
// place or a real player does that the first snare did not.

import { test } from "node:test";
import assert from "node:assert/strict";

import { REFLECTIONS, glue, humanise, parade, renderDrum } from "../../tools/audio-sketches/drum.mjs";
import { SNARE_PEAK_DB, renderSnareV3b, v3bAir, v3bStrokes } from "../../tools/audio-sketches/opening-v3b.mjs";
import { ACCENT, FADE_END, MIX_AT, peakTo, v3Strokes } from "../../tools/audio-sketches/opening-v3.mjs";

const SR = 44100;
const rms = (x, a, b) => { a = Math.round(a); b = Math.round(b); let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return Math.sqrt(e / (b - a)); };
const db = (v) => 20 * Math.log10(v + 1e-15);
const hfShare = (x) => { let e = 0, t = 0, p = 0, y = 0; for (let i = 0; i < x.length; i++) { y = 0.8 * (y + x[i] - p); p = x[i]; e += y * y; t += x[i] * x[i]; } return 10 * Math.log10(e / t); };
/** The strongest frequency between 150 and 210 Hz over a span, in 0.5 Hz steps. */
function pitch(x, a, b) {
  let best = 0, bf = 0;
  for (let f = 150; f <= 210; f += 0.5) {
    const w = (2 * Math.PI * f) / SR, c = 2 * Math.cos(w);
    let s1 = 0, s2 = 0;
    for (let i = Math.round(a * SR); i < Math.round(b * SR); i++) { const s = x[i] + c * s1 - s2; s2 = s1; s1 = s; }
    const p = s1 * s1 + s2 * s2 - c * s1 * s2;
    if (p > best) { best = p; bf = f; }
  }
  return bf;
}
const one = (vel, opts = {}) => renderDrum([{ at: 0.01, vel, hand: 0 }], SR, { sr: SR, ...opts });

test("one stroke: silent until the stick lands, the head's fundamental, the same every time", () => {
  const x = one(0.7);
  assert.equal(rms(x, 0, 0.0099 * SR), 0);
  assert.ok(Math.abs(pitch(x, 0.15, 0.3) - 176) < 2, "a 176 Hz field drum");
  assert.deepEqual(one(0.7), x);
});

test("a struck head is sharp for an instant, then settles", () => {
  const x = one(1);
  const early = pitch(x, 0.012, 0.06);
  const late = pitch(x, 0.2, 0.35);
  assert.ok(early > late + 2, `${early} Hz at first, ${late} Hz once it settles`);
});

test("harder is brighter (the first snare's brightness hardly changed); a cloth on the head is darker and shorter", () => {
  const soft = hfShare(one(0.3)), mid = hfShare(one(0.7)), hard = hfShare(one(1));
  assert.ok(soft < mid && mid < hard && hard - soft > 6, `${soft.toFixed(1)}, ${mid.toFixed(1)}, ${hard.toFixed(1)} dB`);
  assert.ok(hard > -7, "a field snare's wires are as loud as its head");
  const open = one(0.7), muffled = one(0.7, { muffle: () => 0.6 });
  assert.ok(hfShare(muffled) < hfShare(open) - 1.5);
  const tail = (y) => rms(y, 0.15 * SR, 0.4 * SR) / rms(y, 0.01 * SR, 0.1 * SR);
  assert.ok(tail(muffled) < tail(open) * 0.7);
});

test("a roll is one sound: the wires never fall silent between its strokes", () => {
  const strokes = Array.from({ length: 40 }, (_, k) => ({ at: 0.05 + k * 0.025, vel: 0.6, hand: k % 2 }));
  const x = renderDrum(strokes, SR, { sr: SR });
  const hp = new Float32Array(x.length);
  for (let i = 1, y = 0; i < x.length; i++) { y = 0.8 * (y + x[i] - x[i - 1]); hp[i] = y; }
  const windows = [];
  for (let t = 0.2; t < 0.95; t += 0.01) windows.push(rms(hp, t * SR, (t + 0.01) * SR));
  // Each stroke's attack stands 13 to 18 dB over the rattle between strokes; a gap would fall far further.
  assert.ok(Math.min(...windows) > Math.max(...windows) * 10 ** (-24 / 20), "no gap in the rattle");
});

test("the place: the buildings answer at different times in each ear, and the air is there only where asked", () => {
  const x = new Float32Array(SR);
  x[100] = 1;
  const [l, r] = parade(Float32Array.from(x), { sr: SR, air: () => 0 });
  const near = (y, ms) => { const i = 100 + Math.round((ms / 1000) * SR); let m = 0; for (let k = i - 3; k < i + 40; k++) m = Math.max(m, Math.abs(y[k])); return m; };
  assert.ok(REFLECTIONS.left[1][0] !== REFLECTIONS.right[1][0]);
  assert.ok(near(l, REFLECTIONS.left[1][0]) > 0 && near(r, REFLECTIONS.right[1][0]) > 0);
  assert.notDeepEqual(Array.from(l.slice(0, 9000)), Array.from(r.slice(0, 9000)), "two ears, not one");
  assert.ok(rms(l, 0.3 * SR, 0.5 * SR) > 0, "a tail");
  const silent = parade(new Float32Array(SR), { sr: SR, air: () => 0 });
  assert.equal(rms(silent[0], 0, SR), 0, "no air where none is asked for");
  const airy = parade(new Float32Array(SR), { sr: SR, air: () => 1, airDb: -60 });
  assert.ok(rms(airy[0], 0.2 * SR, SR) > 0, "air where it is");
});

test("the microphone and tape never make it louder than it was, and bring the loud and soft closer", () => {
  const x = new Float32Array(SR);
  for (let i = 0; i < SR; i++) x[i] = Math.sin(i / 7) * (i < SR / 2 ? 1 : 0.1);
  const y = Float32Array.from(x);
  glue([y, Float32Array.from(x)], SR);
  const peak = (z) => z.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.ok(peak(y) <= peak(x) + 1e-6);
  const range = (z) => db(rms(z, 0.1 * SR, 0.45 * SR)) - db(rms(z, 0.6 * SR, 0.95 * SR));
  assert.ok(range(y) < range(x) - 1, `${range(x).toFixed(1)} dB of range becomes ${range(y).toFixed(1)}`);
  assert.ok(y.every(Number.isFinite));
});

test("a player's hands: strokes a few ms either way, except the ones marked exact", () => {
  const s = [{ at: 1, vel: 0.5, exact: true }, { at: 2, vel: 0.5 }, { at: 3, vel: 0.5 }];
  const h = humanise(s, { ms: 4 });
  assert.equal(h[0].at, 1);
  assert.equal(h[0].vel, 0.5);
  assert.ok(h.slice(1).every((x, i) => Math.abs(x.at - s[i + 1].at) <= 0.004 && x.vel > 0.45 && x.vel < 0.56));
  assert.deepEqual(humanise(s), humanise(s));
});

test("v3b keeps v3's first accent and every march stroke to the sample, so the picture's cuts still land", () => {
  const exact = (list) => list.filter((x) => x.march || x.at === ACCENT).map((x) => x.at);
  assert.deepEqual(exact(v3bStrokes()), exact(v3Strokes()));
  const moved = v3bStrokes().filter((x) => !x.exact && !x.roll);
  assert.ok(moved.length > 5);
  assert.equal(v3bAir(0.5), 0, "no air in the pre-roll: the tape hiss is there");
  assert.equal(v3bAir(3), 1);
  assert.equal(v3bAir(FADE_END + 0.1), 0);
});

test("v3b rendered: nothing before the accent, the energy dying, the march heard over air, then gone", () => {
  const [l] = peakTo(renderSnareV3b(), -4);
  const win = (t, d) => db(rms(l, t * SR, (t + d) * SR));
  assert.ok(win(0, 1.4) < -100);
  assert.ok(win(1.55, 0.4) > win(3.6, 1) + 15, "the energy dies");
  const between = [];
  for (let t = MIX_AT + 0.25; t < MIX_AT + 0.7; t += 0.05) between.push(win(t, 0.05));
  assert.ok(Math.min(...between) > -80 && Math.min(...between) < -40, "air between the strokes, not digital silence");
  assert.ok(win(FADE_END + 0.1, 0.4) < -100, "gone after the fade");
});

test("v3b's snare sits lower in the mix than v3's, as Ingram asked", () => {
  assert.ok(SNARE_PEAK_DB <= -10, "at least 6 dB under v3's -4 dBFS");
});
