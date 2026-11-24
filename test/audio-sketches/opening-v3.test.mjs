// tools/audio-sketches/siren.mjs and opening-v3.mjs: the opening titles' third version (24 November 2026). Ingram
// asked for the energy first, dying into a slow march under the song, and a soft siren at the start. Each test
// measures one part of that shape.

import { test } from "node:test";
import assert from "node:assert/strict";

import { darken, distantSiren, siren, sirenSpeed, tapeHiss } from "../../tools/audio-sketches/siren.mjs";
import {
  ACCENT, ERHU_AT, FADE_END, FADE_FROM, MIX_AT, MIX_FRAMES, loudestAt, peakTo, renderSnare, strokeMap, v3Fade, v3Place, v3Strokes
} from "../../tools/audio-sketches/opening-v3.mjs";
import { BAR, BEAT, SR } from "../../tools/audio-sketches/snare-intro.mjs";

const rms = (x, a, b) => { a = Math.round(a); b = Math.round(b); let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return Math.sqrt(e / (b - a)); };
const db = (v) => 20 * Math.log10(v + 1e-15);

/** The strongest frequency from 40 to 700 Hz in 4096 samples from `t` (a coarse Goertzel scan). */
function strongest(x, t, sr = SR) {
  const a = Math.round(t * sr);
  let best = 0, bf = 0;
  for (let f = 40; f < 700; f += 4) {
    const w = (2 * Math.PI * f) / sr, c = 2 * Math.cos(w);
    let s1 = 0, s2 = 0;
    for (let i = a; i < a + 4096; i++) { const s = x[i] + c * s1 - s2; s2 = s1; s1 = s; }
    const p = s1 * s1 + s2 * s2 - c * s1 * s2;
    if (p > best) { best = p; bf = f; }
  }
  return bf;
}

test("the timeline: the mix starts one bar after the accent, to the frame, and the whole is 87.754 s", () => {
  assert.ok(Math.abs(MIX_AT - 4.6769) < 1e-4);
  assert.equal(MIX_FRAMES, 206252);
  assert.ok(Math.abs(ERHU_AT - 7.342) < 1e-3);
  assert.equal(MIX_FRAMES + 3663693, 3869945, "frames: the lead, then all of Heroes");
  assert.ok(Math.abs(FADE_END - 13.908) < 1e-3 && FADE_FROM < FADE_END);
});

test("the siren winds up slowly from silence, is full at 2.75 s, and coasts down", () => {
  assert.equal(sirenSpeed(0), 0);
  assert.ok(sirenSpeed(0.5) < 0.15, "slow to start");
  assert.equal(sirenSpeed(2.75), 1);
  assert.ok(sirenSpeed(4) < 1 && sirenSpeed(8) < sirenSpeed(4) && sirenSpeed(8) > 0);
  const x = siren({ seconds: 10 });
  const pitches = [1, 2, 2.75, 4.5, 7].map((t) => strongest(x, t));
  assert.ok(pitches[0] < pitches[1] && pitches[1] < pitches[2], `rising (${pitches.join(", ")} Hz)`);
  assert.ok(Math.abs(pitches[2] - 460) < 20, "460 Hz at full speed");
  assert.ok(pitches[3] < pitches[2] && pitches[4] < pitches[3], "falling");
  assert.ok(db(rms(x, 0, 0.3 * SR)) < db(rms(x, 2.5 * SR, 3 * SR)) - 30, "from silence");
  assert.equal(rms(x, 9.05 * SR, 10 * SR), 0, "gone by 9 s");
});

test("far away: the siren is darkened, and its loudest moment is near its full speed", () => {
  const x = siren({ seconds: 4 });
  // At full speed (2.65 to 2.85 s) the lower rotor sounds 460 Hz; its sixth harmonic is 2760 Hz.
  const at = (y, hz) => {
    const w = (2 * Math.PI * hz) / SR, c = 2 * Math.cos(w);
    let s1 = 0, s2 = 0;
    for (let i = Math.round(2.65 * SR); i < Math.round(2.85 * SR); i++) { const v = y[i] + c * s1 - s2; s2 = s1; s1 = v; }
    return s1 * s1 + s2 * s2 - c * s1 * s2;
  };
  const tilt = (y) => 10 * Math.log10(at(y, 2760) / at(y, 460));
  const far = darken(Float32Array.from(x), 1400);
  assert.ok(tilt(far) < tilt(x) - 10, `the air takes its highs (${tilt(x).toFixed(1)} dB, far ${tilt(far).toFixed(1)} dB)`);
  const loud = loudestAt(distantSiren({ seconds: 10 }));
  assert.ok(loud > 2 && loud < 4, `loudest at ${loud} s`);
});

test("tape hiss: steady, without its lows, faded in at once and out after the accent", () => {
  const [l] = tapeHiss({ seconds: 2.6 });
  assert.ok(rms(l, 0.1 * SR, 1.5 * SR) > 0);
  assert.ok(rms(l, 2.55 * SR, 2.6 * SR) < rms(l, 0.1 * SR, 1.5 * SR) / 20, "gone by the end");
  const low = [];
  let y = 0;
  for (let i = 0.1 * SR; i < 1.5 * SR; i++) { y += 0.002 * (l[i] - y); low.push(y); }
  assert.ok(rms(Float32Array.from(low), 0, low.length) < rms(l, 0.1 * SR, 1.5 * SR) / 10, "little under 300 Hz");
});

test("the strokes: the biggest accent at 1.6 s, energy thinning beat by beat, then a march on the bar lines", () => {
  const s = v3Strokes();
  const loudest = s.reduce((a, b) => (b.vel > a.vel ? b : a));
  assert.equal(loudest.at, ACCENT, "the first accent is the biggest");
  assert.ok(s.every((x) => x.at >= ACCENT - 0.03), "nothing before it but its own grace note");
  const beat = (k) => s.filter((x) => x.at >= ACCENT + k * BEAT - 0.03 && x.at < ACCENT + (k + 1) * BEAT - 0.03);
  const counts = [0, 1, 2, 3].map((k) => beat(k).length);
  const energy = [0, 1, 2, 3].map((k) => beat(k).reduce((n, x) => n + x.vel ** 2, 0));
  assert.ok(counts[0] > counts[1] && counts[1] >= counts[3], `fewer notes (${counts.join(", ")})`);
  for (let k = 1; k < 4; k++) assert.ok(energy[k] < energy[k - 1], `softer, beat by beat (${energy.map((e) => e.toFixed(2)).join(", ")})`);
  const march = s.filter((x) => x.march && x.accent);
  assert.deepEqual(march.map((x) => Math.round((x.at - MIX_AT) / BAR * 1000) / 1000), [0, 1, 2], "a downbeat on each of three bars");
  assert.ok(s.filter((x) => x.march).every((x) => x.vel <= 0.62));
  assert.deepEqual(v3Strokes(), v3Strokes(), "the same every time");
});

test("near at the accent, far and muffled for the march; the march fades out by the song's bar 4", () => {
  assert.equal(v3Place(ACCENT), 1);
  assert.ok(v3Place(3) < 1 && v3Place(3) > v3Place(MIX_AT));
  assert.equal(v3Place(10), v3Place(MIX_AT));
  assert.equal(v3Fade(FADE_FROM), 1);
  assert.equal(v3Fade(FADE_END), 0);
  assert.ok(v3Fade((FADE_FROM + FADE_END) / 2) > 0.4 && v3Fade((FADE_FROM + FADE_END) / 2) < 0.6);
});

test("rendered: silent before the accent, loudest on it, decaying through its bar, the march heard, then gone", () => {
  const [l] = peakTo(renderSnare(), -4);
  const win = (t, d) => db(rms(l, Math.round(t * SR), Math.round((t + d) * SR)));
  assert.ok(win(0, 1.5) < -100, "no drum in the pre-roll");
  const burst = win(1.6, 0.4), later = win(3.2, 0.4), march = win(MIX_AT, BAR), gone = win(FADE_END + 0.05, 0.4);
  assert.ok(burst > later + 10, `the energy dies (${burst.toFixed(1)} then ${later.toFixed(1)} dB)`);
  assert.ok(march > -60 && march < burst - 15, `the march is heard, and soft (${march.toFixed(1)} dB)`);
  assert.ok(gone < -100, "and nothing after its fade");
});

test("the stroke map: every hand stroke with its time, accents and graces marked, rolls as spans, the landmarks", () => {
  const map = strokeMap(v3Strokes(), { sirenPeak: 2.875 });
  assert.equal(map.mixStartFrame, 206252);
  assert.equal(map.strokes[1].t, ACCENT);
  assert.ok(map.strokes[1].accent);
  assert.ok(map.strokes[0].grace);
  assert.equal(map.rolls.length, 1);
  assert.ok(map.rolls[0].from > ACCENT && map.rolls[0].to < ACCENT + BEAT);
  assert.equal(map.strokes.filter((s) => s.march && s.accent).length, 3);
  assert.ok(map.strokes.every((s, i) => i === 0 || s.t >= map.strokes[i - 1].t));
  assert.equal(map.siren.loudest, 2.875);
  assert.ok(map.strokes.filter((s) => s.t > FADE_FROM).every((s) => s.heard < 1), "how much of each faded stroke is heard");
});
