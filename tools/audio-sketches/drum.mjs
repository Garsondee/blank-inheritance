// A field snare that sounds recorded, not made (24 November 2026). Ingram, on the first synthesised snare of the
// opening titles: "Bet you could make the snare less artificial sounds with reverb and maybe you have other ideas how
// to make it a little more real sounding?" Pure functions, the same samples every run from a seed; tested in
// test/audio-sketches/drum.test.mjs. snare.mjs's simpler stroke() stays for what was made with it.
//
// What made the first snare sound made, and what this does instead:
// - Each stroke was a separate recording laid over the others. A real head is one drum: a stroke lands on a head
//   still ringing from the last, and in a roll it never stops. Here the head is one bank of resonators, struck again
//   and again, so a roll is one sound.
// - The stick's contact shapes the tone: a soft stroke rests on the head longer, which is darker; a hard one leaves
//   at once, which is brighter. Where it lands matters too: the middle sounds the fundamental, nearer the rim the
//   upper modes.
// - A struck head is sharp for an instant, then settles (its tension rises with its swing): here the pitch follows
//   the head's own swing.
// - The snare wires rattle because the head shakes them, so their buzz follows the head's motion, and stops when it
//   is too small to lift them; they slap once more as the stick lands.
// - The shell rings faintly under the head.
// Then the space (parade()): the ground's reflection, the buildings' slap-backs (different to each ear), a diffused
// tail, a little air between the strokes, and a microphone's gentle compression and a tape's soft saturation.

import { cityEcho, seeded } from "./bells.mjs";
import { HEAD_MODES } from "./snare.mjs";

/**
 * Plays `strokes` ({ at, vel, hand } in seconds and 0..1) on one drum, into a mono Float32Array of `length`.
 * `muffle(t)` 0 (open) .. 1 (cloth on the head); `tune` the head's fundamental.
 */
export function renderDrum(strokes, length, { sr = 44100, tune = 176, muffle = () => 0, rand = seeded(31) } = {}) {
  const out = new Float32Array(length);
  // The excitation each stroke puts into the head (the stick's contact) and into the wires (their slap).
  const contact = new Float32Array(length);
  const slap = new Float32Array(length);
  const weights = []; // per stroke, how strongly each mode is struck
  const hits = strokes.filter((s) => s.vel > 0).map((s) => ({ ...s, i: Math.round(s.at * sr) })).filter((s) => s.i >= 0 && s.i < length);
  hits.sort((a, b) => a.i - b.i);
  const modeDrive = HEAD_MODES.map(() => new Float32Array(length));
  for (const h of hits) {
    const v = Math.min(1, h.vel * (0.94 + 0.12 * rand()));
    const pos = Math.min(0.9, Math.max(0, 0.28 + 0.12 * (rand() * 2 - 1) + (h.hand ? 0.04 : 0))); // 0 the middle .. 1 the rim
    const ms = 2.6 - 1.9 * v; // contact time: soft strokes linger
    const n = Math.max(2, Math.round((ms / 1000) * sr));
    const level = v ** 1.35;
    for (let k = 0; k < n && h.i + k < length; k++) {
      const pulse = Math.sin((Math.PI * k) / n) * level;
      contact[h.i + k] += pulse;
      HEAD_MODES.forEach(([ratio, amp], m) => {
        const w = m === 0 ? 1 - 0.45 * pos : 1 + pos * (0.6 + 0.25 * m);
        modeDrive[m][h.i + k] += pulse * amp * w;
      });
    }
    const slapN = Math.round(0.004 * sr);
    for (let k = 0; k < slapN && h.i + k < length; k++) slap[h.i + k] += level * (1 - k / slapN);
    weights.push(pos);
  }
  // The head: one resonator per mode, its pitch lifted by each stroke's tension, which settles in about 50 ms.
  const head = new Float32Array(length);
  const lift = new Float32Array(length);
  for (const h of hits) lift[h.i] += h.vel ** 1.2;
  const settle = Math.exp(-1 / (0.05 * sr));
  let swing = 0;
  const states = HEAD_MODES.map(() => [0, 0]);
  for (let i = 0; i < length; i++) {
    const mu = muffle(i / sr);
    const ring = 0.34 * (1 - 0.62 * mu);
    let sum = 0;
    for (let m = 0; m < HEAD_MODES.length; m++) {
      const [ratio, , share] = HEAD_MODES[m];
      const f = tune * ratio * (1 + 0.05 * Math.min(1, swing));
      const w = (2 * Math.PI * f) / sr;
      const r = Math.exp(-6.9078 / (ring * share * sr));
      const st = states[m];
      const y = modeDrive[m][i] * Math.sin(w) * 40 + 2 * r * Math.cos(w) * st[0] - r * r * st[1];
      st[1] = st[0];
      st[0] = y;
      sum += y;
    }
    head[i] = sum;
    swing = swing * settle + lift[i];
  }
  // The shell: two broad resonances, faint.
  const shell = [[430, 6], [960, 9]].map(([f, q]) => {
    const w = (2 * Math.PI * f) / sr, al = Math.sin(w) / (2 * q);
    const b0 = al, a0 = 1 + al, a1 = -2 * Math.cos(w), a2 = 1 - al;
    const y = new Float32Array(length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < length; i++) {
      const v = (b0 * contact[i] - b0 * x2 - a1 * y1 - a2 * y2) / a0;
      x2 = x1; x1 = contact[i]; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  });
  // The wires: bright noise, rattling as the head moves them, only when it moves them enough.
  let env = 0, prev = 0, lp = 0, lo = 0, peak = 1e-9;
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(head[i]));
  for (let i = 0; i < length; i++) {
    const mu = muffle(i / sr);
    const motion = Math.abs(head[i] - prev) / peak;
    prev = head[i];
    env += (motion > env ? 0.5 : 0.0045) * (motion - env);
    const rattle = Math.max(0, env - 0.002) ** 0.75 + 0.6 * slap[i];
    const noise = rand() * 2 - 1;
    lp += 0.62 * (noise - lp); // under about 9 kHz
    lo += 0.2 * (lp - lo); // over about 1.5 kHz
    const wires = (lp - lo) * rattle * (1 - 0.7 * mu);
    out[i] = (head[i] / peak) * 0.55 + wires * 2.6 + (shell[0][i] + shell[1][i]) * 0.06 + 0.15 * (contact[i] - (i ? contact[i - 1] : 0));
  }
  return out;
}

/** A Schroeder all-pass, in place: smears an echo into a wash without colouring it. */
export function allpass(x, delaySamples, g) {
  const buf = new Float32Array(delaySamples);
  let p = 0;
  for (let i = 0; i < x.length; i++) {
    const d = buf[p];
    const v = x[i] + g * d;
    x[i] = d - g * v;
    buf[p] = v;
    p = (p + 1) % delaySamples;
  }
  return x;
}

/** Slap-backs from the buildings round a parade ground, [ms, gain] for each ear: never the same on both sides. */
export const REFLECTIONS = Object.freeze({
  left: [[4.1, -0.45], [31, 0.34], [47, 0.22], [83, 0.2], [121, 0.13], [167, 0.1], [212, 0.07]],
  right: [[4.6, -0.42], [27, 0.3], [58, 0.25], [76, 0.16], [133, 0.14], [149, 0.09], [231, 0.06]]
});

/**
 * Puts a close, dry drum (mono) into a place, stereo: the ground's reflection and the buildings' slap-backs (darker
 * as they travel), a diffused tail, faint outdoor air between the strokes, then a microphone's gentle compression
 * and a tape's soft saturation. `far(t)` 0 (close) .. 1 (far off): darker, quieter, and more of the place than of
 * the drum. `air(t)` 0..1 shapes the outdoor air (silence where nothing should sound).
 */
export function parade(dry, { sr = 44100, far = () => 0, air = () => 1, airDb = -60, rand = seeded(32) } = {}) {
  const n = dry.length;
  const close = new Float32Array(n);
  const send = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const f = Math.min(1, Math.max(0, far(i / sr)));
    const fc = 12000 * (2200 / 12000) ** f;
    lp += (1 - Math.exp((-2 * Math.PI * fc) / sr)) * (dry[i] - lp);
    const g = 10 ** ((-8 * f) / 20);
    close[i] = lp * g * (1 - 0.45 * f);
    send[i] = lp * g * (0.3 + 0.55 * f);
  }
  const ear = (taps) => {
    const y = new Float32Array(n);
    for (const [ms, gain] of taps) {
      const d = Math.round((ms / 1000) * sr);
      const k = 1 - Math.exp((-2 * Math.PI * (9000 - 30 * ms)) / sr); // farther walls, darker returns
      let s = 0;
      for (let i = d; i < n; i++) {
        s += k * (close[i - d] - s);
        y[i] += gain * s;
      }
    }
    return y;
  };
  const erL = ear(REFLECTIONS.left);
  const erR = ear(REFLECTIONS.right);
  const diffuse = Float32Array.from(send);
  for (const [ms, g] of [[5.3, 0.6], [7.7, 0.6], [11.3, 0.55], [17.1, 0.5]]) allpass(diffuse, Math.round((ms / 1000) * sr), g);
  const [tl, tr] = cityEcho(diffuse, { sr, t60: 1.7, predelay: 0.045, damp: 0.42 });
  // The air: soft, dark, slightly different in each ear.
  const airAmp = 10 ** (airDb / 20);
  let al = 0, ar = 0;
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    al += 0.03 * (rand() * 2 - 1 - al);
    ar += 0.03 * (rand() * 2 - 1 - ar);
    const a = air(i / sr) * airAmp * 12;
    left[i] = close[i] + erL[i] + tl[i] + al * a;
    right[i] = close[i] + erR[i] + tr[i] + ar * a;
  }
  return glue([left, right], sr);
}

/**
 * A microphone and a tape: a gentle compressor on the loudest moments (2:1, quick to catch, slow to let go), then
 * soft saturation, and the tape's top end rolled off above 15 kHz. Stereo-linked, in place.
 */
export function glue([left, right], sr = 44100) {
  let peak = 1e-9;
  for (let i = 0; i < left.length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  const threshold = peak * 10 ** (-10 / 20);
  const atk = 1 - Math.exp(-1 / (0.004 * sr));
  const rel = 1 - Math.exp(-1 / (0.15 * sr));
  let env = 0, lpL = 0, lpR = 0;
  const k = 1 - Math.exp((-2 * Math.PI * 15000) / sr);
  for (let i = 0; i < left.length; i++) {
    const level = Math.max(Math.abs(left[i]), Math.abs(right[i]));
    env += (level > env ? atk : rel) * (level - env);
    const over = env > threshold ? env / threshold : 1;
    const gain = over ** (1 / 2 - 1);
    const sat = (v) => Math.tanh((1.3 * v * gain) / peak) * (peak / Math.tanh(1.3));
    lpL += k * (sat(left[i]) - lpL);
    lpR += k * (sat(right[i]) - lpR);
    left[i] = lpL;
    right[i] = lpR;
  }
  return [left, right];
}

/**
 * A player's hands: every stroke a few milliseconds early or late and a little louder or softer, except those marked
 * `exact` (the beats the picture cuts to). Returns new strokes.
 */
export function humanise(strokes, { ms = 4, rand = seeded(33) } = {}) {
  return strokes.map((s) => (s.exact ? { ...s } : { ...s, at: Math.max(0, s.at + ((rand() * 2 - 1) * ms) / 1000), vel: Math.min(1, s.vel * (0.94 + 0.12 * rand())) }));
}
