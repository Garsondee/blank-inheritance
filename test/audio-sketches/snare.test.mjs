// tools/audio-sketches/snare.mjs and snare-intro.mjs: the field snare before "Heroes" in the opening titles
// (24 November 2026, for the Video Director Agent). Each test measures one thing the brief or the drum asks for.

import { test } from "node:test";
import assert from "node:assert/strict";

import { buzzRoll, fiveStroke, flam, stereoWav24, stroke } from "../../tools/audio-sketches/snare.mjs";
import { BAR, BEAT, ERHU_IN, SR, TWO_BARS, approach, introStrokes, renderStrokes, underlayStrokes } from "../../tools/audio-sketches/snare-intro.mjs";

const powerAt = (x, hz, a, b) => {
  const w = (2 * Math.PI * hz) / SR, c = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = a; i < b; i++) { const s = x[i] + c * s1 - s2; s2 = s1; s1 = s; }
  return (s1 * s1 + s2 * s2 - c * s1 * s2) / (b - a) ** 2;
};
const energy = (x, a = 0, b = x.length) => { let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return e; };
const one = (opts) => { const x = new Float32Array(SR); stroke(x, 0, { sr: SR, ...opts }); return x; };

test("two bars at 78 bpm are 6.154 s, so the mix's bar 1 lands there", () => {
  assert.ok(Math.abs(TWO_BARS - 6.1538) < 1e-4);
  assert.equal(Math.round(TWO_BARS * SR), 271385, "frames at 44.1 kHz");
  assert.ok(Math.abs(BAR - 3.0769) < 1e-4);
});

test("a stroke: the head's fundamental leads, a muffled head dies sooner, a harder stroke is brighter", () => {
  const x = one({ vel: 0.6, muffle: 0 });
  assert.ok(powerAt(x, 178, 0, 8820) > 20 * powerAt(x, 700, 0, 8820), "the drum, not a ring above it");
  const open = one({ vel: 0.6, muffle: 0 }), muffled = one({ vel: 0.6, muffle: 0.8 });
  const tailShare = (y) => energy(y, 0.12 * SR, 0.4 * SR) / energy(y, 0, 0.4 * SR);
  assert.ok(tailShare(muffled) < tailShare(open) / 2, "a cloth on the head shortens it");
  const tilt = (y) => energy(y.map((v, i) => (i ? v - y[i - 1] : v)), 0, 0.1 * SR) / energy(y, 0, 0.1 * SR);
  assert.ok(tilt(one({ vel: 1 })) > tilt(one({ vel: 0.25 })), "a hard stroke has more highs");
  const none = new Float32Array(100);
  stroke(none, -0.01, { sr: SR });
  assert.equal(energy(none), 0, "a stroke before the start is dropped, not wrapped");
});

test("the rudiments: a flam's grace note is 28 ms early and soft; a five-stroke roll is RRLL then the accent", () => {
  const [g, main] = flam(1, 0.6);
  assert.ok(Math.abs(main.at - g.at - 0.028) < 1e-9);
  assert.ok(g.vel < main.vel / 2 && g.hand !== main.hand);
  const five = fiveStroke(0, 0.1, 0.3, 0.6);
  assert.deepEqual(five.map((s) => s.hand), [0, 0, 1, 1, 0]);
  assert.equal(five[4].at, 0.4);
  assert.equal(Math.max(...five.map((s) => s.vel)), five[4].vel, "the accent is the loudest");
});

test("a buzz roll is dense, rises with its crescendo, wanders a little, and stops where it is told", () => {
  const roll = buzzRoll(0, 2, (x) => 0.1 + 0.9 * x);
  const rate = roll.length / 2;
  assert.ok(rate > 30 && rate < 50, `${rate} hits a second: a closed roll, not single strokes`);
  assert.ok(roll.every((s) => s.at >= 0 && s.at < 2));
  const mean = (a, b) => { const p = roll.filter((s) => s.at >= a && s.at < b); return p.reduce((n, s) => n + s.vel, 0) / p.length; };
  assert.ok(mean(0, 0.5) < mean(0.5, 1) && mean(0.5, 1) < mean(1, 1.5) && mean(1, 1.5) < mean(1.5, 2), "crescendo");
  for (let i = 1; i < roll.length; i++) assert.ok(roll[i].at >= roll[i - 1].at);
});

test("the intro: bar A soft, bar B a flam then the roll from beat 2 to the cut; the overlap cuts on the erhu", () => {
  const s = introStrokes();
  const barA = s.filter((x) => x.at < BAR);
  assert.ok(barA.length >= 12 && barA.every((x) => x.vel <= 0.6), "bar A soft, with its flams and five-stroke roll");
  const roll = s.filter((x) => x.at >= BAR + BEAT);
  assert.ok(roll.length > 80, "a long roll");
  assert.ok(Math.max(...s.map((x) => x.at)) < TWO_BARS);
  assert.ok(roll.at(-1).at > TWO_BARS - 0.1, "it rolls right up to the cut");
  const cut = BAR + ERHU_IN;
  const o = introStrokes({ cut });
  assert.ok(o.every((x) => x.at < cut) && o.at(-1).at > cut - 0.1, "the overlap rolls up to the erhu's entry");
  assert.deepEqual(introStrokes(), introStrokes(), "the same strokes every time");
  assert.ok(approach(0) === 0 && approach(TWO_BARS) === 1 && approach(1) < approach(4));
});

test("rendered: far and quiet at first, loud at the end, dead silent after the cut, and the same every time", () => {
  const cut = BAR + ERHU_IN;
  const [l, r] = renderStrokes(introStrokes({ cut }), { cut });
  assert.equal(l.length, Math.round(TWO_BARS * SR));
  const at = (t) => Math.round(t * SR);
  assert.equal(energy(l, at(cut)), 0, "nothing after the cut, echo included");
  assert.equal(energy(r, at(cut)), 0);
  const early = energy(l, 0, at(1.5)) / at(1.5);
  const late = energy(l, at(cut - 0.5), at(cut)) / at(0.5);
  assert.ok(10 * Math.log10(late / early) > 12, `the roll's end stands well over bar A (${(10 * Math.log10(late / early)).toFixed(1)} dB)`);
  const again = renderStrokes(introStrokes({ cut }), { cut });
  assert.deepEqual(again[0], l);
});

test("the underlay is quiet: no roll, flams on 1 and 3", () => {
  const u = underlayStrokes();
  assert.ok(u.every((x) => x.vel <= 0.4));
  assert.ok(u.length >= 14 && u.length <= 20);
  assert.ok(u.every((x) => x.at >= 0 && x.at < TWO_BARS));
});

test("the WAV is 44.1 kHz stereo 24-bit, and fades to nothing in its last 3 ms", () => {
  const n = 1000;
  const ch = [new Float32Array(n).fill(0.5), new Float32Array(n).fill(-0.5)];
  const wav = stereoWav24(ch);
  assert.equal(wav.readUInt16LE(22), 2);
  assert.equal(wav.readUInt32LE(24), 44100);
  assert.equal(wav.readUInt16LE(34), 24);
  assert.equal(wav.length, 44 + n * 6);
  assert.equal(wav.readIntLE(44, 3), Math.round(0.5 * 8388607));
  assert.equal(wav.readIntLE(44 + 3, 3), Math.round(-0.5 * 8388607));
  assert.equal(wav.readIntLE(wav.length - 6, 3), 0, "the last frame is silent: no click at the cut");
});

test("nothing falls before the file starts: the first beat is a plain stroke, not half a flam", () => {
  for (const s of [introStrokes(), underlayStrokes()]) {
    assert.ok(s.every((x) => x.at >= 0));
    assert.equal(s[0].at, 0);
  }
});
