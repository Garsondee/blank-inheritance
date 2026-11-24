// A rudimental field snare, made by synthesis (24 November 2026, for the Video Director Agent's opening titles,
// bi-aw6). Pure functions, the same samples every run from a seed; tested in test/audio-sketches/snare.test.mjs. The
// pattern itself is snare-intro.mjs.
//
// A snare stroke is three sounds at once: the drum head (a handful of inharmonic membrane modes, whose pitch drops a
// little as the first shock of the stick passes), the snare wires buzzing against the lower head (bright noise, a
// little longer than the head), and the click of the stick. A harder stroke is louder and brighter; a muffled drum
// (a cloth on the head, as for a funeral march) is shorter and darker.
//
// The rudiments: a flam is a soft grace note just before the main stroke; a double stroke is two strokes from one
// hand, the second a little softer; a five-stroke roll is two doubles and an accent; a closed (buzz) roll is every
// hand stroke pressed into the head so that it bounces three or four times, the strokes overlapping into one sound.

import { seeded } from "./bells.mjs";

export { seeded };

/** A field snare's membrane modes: [ratio to its fundamental, strength, share of the fundamental's ring]. */
export const HEAD_MODES = Object.freeze([
  [1.0, 1.0, 1.0],
  [1.59, 0.62, 0.7],
  [2.14, 0.45, 0.55],
  [2.3, 0.36, 0.5],
  [2.65, 0.3, 0.42],
  [2.92, 0.24, 0.36],
  [3.16, 0.2, 0.32],
  [3.5, 0.15, 0.28]
]);

/**
 * Adds one stroke into the mono buffer `buf` at `at` seconds. `vel` 0..1; `muffle` 0 (open) .. 1 (a cloth on the
 * head); `tune` the head's fundamental in Hz; `hand` 0 or 1 (each hand strikes a little differently).
 */
export function stroke(buf, at, { sr = 44100, vel = 0.7, muffle = 0, tune = 178, hand = 0, gain = 1, rand = seeded(11) } = {}) {
  const start = Math.round(at * sr);
  if (vel <= 0 || gain <= 0 || start < 0 || start >= buf.length) return;
  const ring = 0.32 * (1 - 0.65 * muffle); // the fundamental's ring, -60 dB, in seconds
  const length = Math.min(buf.length - start, Math.ceil(Math.max(ring, 0.3) * 1.4 * sr));
  const f0 = tune * (1 + (hand ? 0.008 : -0.006));
  const drop = 0.06 * vel; // the pitch starts this much sharp and settles within 25 ms
  const loud = vel ** 1.6 * gain;
  // The head.
  for (const [ratio, amp, share] of HEAD_MODES) {
    const t60 = ring * share;
    const decay = 6.9078 / (t60 * sr);
    const level = loud * amp * (0.55 + 0.45 * vel ** (0.5 * ratio)); // harder strokes bring the upper modes out
    let phase = rand() * 0.3;
    for (let i = 0; i < length; i++) {
      const bend = 1 + drop * Math.exp(-i / (0.008 * sr));
      phase += (2 * Math.PI * f0 * ratio * bend) / sr;
      buf[start + i] += 0.38 * level * Math.sin(phase) * Math.exp(-i * decay);
    }
  }
  // The wires: noise, high-passed against the head's band, darker and shorter when muffled.
  const wireT60 = (0.26 + 0.06 * vel) * (1 - 0.55 * muffle);
  const wireDecay = 6.9078 / (wireT60 * sr);
  const cut = (2 * Math.PI * (7500 - 4500 * muffle + 2500 * vel)) / sr;
  const lpA = Math.min(1, cut / (1 + cut));
  let lp = 0;
  let hp = 0;
  let prev = 0;
  for (let i = 0; i < length; i++) {
    const noise = rand() * 2 - 1;
    lp += lpA * (noise - lp);
    hp = 0.94 * (hp + lp - prev); // a gentle high-pass, about 400 Hz
    prev = lp;
    const attack = Math.min(1, i / (0.0015 * sr));
    buf[start + i] += 0.55 * loud * (0.8 + 0.4 * vel) * hp * attack * Math.exp(-i * wireDecay);
  }
  // The stick.
  const click = Math.floor(0.002 * sr);
  for (let i = 0; i < click && start + i < buf.length; i++) {
    buf[start + i] += 0.25 * loud * vel * (rand() * 2 - 1) * (1 - i / click) * (1 - 0.5 * muffle);
  }
}

/** A flam: a grace note from the other hand, `gap` seconds before the main stroke, at `grace` of its strength. */
export function flam(at, vel, { gap = 0.028, grace = 0.32 } = {}) {
  return [
    { at: at - gap, vel: vel * grace, hand: 1 },
    { at, vel, hand: 0 }
  ];
}

/** A five-stroke roll from `at`, its strokes `step` seconds apart: two doubles (RRLL), then the accent (R). */
export function fiveStroke(at, step, vel, accent) {
  return [
    { at, vel, hand: 0 },
    { at: at + step, vel: vel * 0.85, hand: 0 },
    { at: at + 2 * step, vel, hand: 1 },
    { at: at + 3 * step, vel: vel * 0.85, hand: 1 },
    { at: at + 4 * step, vel: accent, hand: 0 }
  ];
}

/**
 * A closed (buzz) roll from `from` to `to` seconds: hand strokes every `every` seconds, hands alternating, each
 * pressed so that it bounces `bounces` times, `bounce` seconds apart, each bounce weaker. `vel(t)` gives the
 * loudness over the roll (a crescendo is a rising function). Timing wanders a little, as a player's does. `shrink`
 * (below 1) makes each bounce of a stroke come a little sooner than the last.
 */
export function buzzRoll(from, to, vel, { every = 0.096, bounces = 4, bounce = 0.024, rand = seeded(12), wander = 0.06, shrink = 1 } = {}) {
  const strokes = [];
  let hand = 0;
  for (let t = from; t < to; t += every * (1 + wander * (rand() * 2 - 1))) {
    const v = vel((t - from) / (to - from));
    for (let k = 0; k < bounces; k++) {
      // Each bounce a little quicker than the last when `shrink` < 1, as a stick pressed into a head bounces.
      const span = shrink === 1 ? k * bounce : (bounce * (1 - shrink ** k)) / (1 - shrink);
      const at = t + span * (1 + 0.15 * (rand() * 2 - 1));
      if (at >= to) break;
      strokes.push({ at, vel: v * 0.72 ** k * (0.9 + 0.2 * rand()), hand });
    }
    hand ^= 1;
  }
  return strokes.sort((a, b) => a.at - b.at);
}

/** Stereo floats to a 24-bit PCM WAV, times `gain`, its last `fadeMs` faded to nothing so it never ends on a click. */
export function stereoWav24([left, right], { sr = 44100, gain = 1, fadeMs = 3 } = {}) {
  const n = left.length;
  const fade = Math.max(1, Math.round((fadeMs / 1000) * sr));
  const pcm = Buffer.alloc(n * 6);
  const put = (v, at) => {
    const s = Math.round(Math.max(-1, Math.min(8388607 / 8388608, v)) * 8388607);
    pcm.writeIntLE(s, at, 3);
  };
  for (let i = 0; i < n; i++) {
    const f = n - i <= fade ? (n - 1 - i) / fade : 1;
    put(left[i] * gain * f, i * 6);
    put(right[i] * gain * f, i * 6 + 3);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0); header.writeUInt32LE(36 + pcm.length, 4); header.write("WAVE", 8);
  header.write("fmt ", 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(2, 22);
  header.writeUInt32LE(sr, 24); header.writeUInt32LE(sr * 6, 28); header.writeUInt16LE(6, 32); header.writeUInt16LE(24, 34);
  header.write("data", 36); header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}
