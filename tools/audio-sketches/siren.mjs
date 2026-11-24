// A distant 1950s civil-defence siren, and the hiss of a VHS tape (24 November 2026, for the opening titles, bi-aw6;
// Ingram: "Could you make a siren noise to play softly when the video starts"). Pure functions, the same samples
// every run from a seed; tested in test/audio-sketches/opening-v3.test.mjs.
//
// A mechanical siren is a rotor chopping air through ports: its pitch is its speed, so winding it up raises the note
// and letting it coast lowers it. Its tone is rich in harmonics, and a dual-tone siren sounds two rotors at once,
// here a minor third apart, which is what makes it sound like a warning. The horn turns, so from far away it swells
// and fades as it points towards you and away. Far off, the air takes its highs and the city gives it an echo.

import { cityEcho, seeded } from "./bells.mjs";

/** The rotor's speed, 0..1, at `t`: a slow, smooth wind-up to full at `peak` s, then a long coast down. */
export function sirenSpeed(t, { peak = 2.75, coast = 3.2 } = {}) {
  if (t <= 0) return 0;
  if (t <= peak) {
    const x = t / peak;
    return x * x * (3 - 2 * x); // smoothstep: slow to start, slow at the top
  }
  return Math.exp(-(t - peak) / coast);
}

/**
 * The siren as mono floats, `seconds` long: `top` Hz at full speed (the lower rotor), a second rotor a minor third
 * above, harmonics to 10 kHz, the horn turning every `turn` seconds, everything gone by `gone` seconds.
 */
export function siren({ seconds = 10, sr = 44100, top = 460, third = 1.19, turn = 4.5, peak = 2.75, coast = 3.2, gone = 9, rand = seeded(21) } = {}) {
  const n = Math.round(seconds * sr);
  const out = new Float32Array(n);
  let p1 = 0;
  let p2 = 0;
  let breath = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const s = sirenSpeed(t, { peak, coast });
    const f1 = top * s;
    const f2 = f1 * third;
    p1 += (2 * Math.PI * f1) / sr;
    p2 += (2 * Math.PI * f2) / sr;
    let v = 0;
    for (let h = 1; h <= 10; h++) {
      const a = 1 / h ** 1.15;
      if (h * f1 < 10000) v += a * Math.sin(h * p1);
      if (h * f2 < 10000) v += 0.8 * a * Math.sin(h * p2);
    }
    breath += 0.2 * (rand() * 2 - 1 - breath); // the rush of air through the ports
    const fade = t >= gone ? 0 : t > gone - 1.5 ? 0.5 + 0.5 * Math.cos((Math.PI * (t - (gone - 1.5))) / 1.5) : 1;
    const swell = 0.7 + 0.3 * Math.sin((2 * Math.PI * t) / turn - Math.PI / 2);
    out[i] = (v * 0.25 + breath * 0.15) * s ** 1.5 * swell * fade;
  }
  return out;
}

/** Two-pass one-pole low-pass, in place: the air's long reach takes the highs. */
export function darken(x, hz, sr = 44100) {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / sr);
  for (let pass = 0; pass < 2; pass++) {
    let y = 0;
    for (let i = 0; i < x.length; i++) {
      y += k * (x[i] - y);
      x[i] = y;
    }
  }
  return x;
}

/** The siren far across the city: darkened and lost in its echo. Stereo. */
export function distantSiren(opts = {}) {
  const sr = opts.sr ?? 44100;
  const dry = darken(siren(opts), 1400, sr);
  const [l, r] = cityEcho(dry, { sr, t60: 2.8, predelay: 0.06, damp: 0.5 });
  const left = new Float32Array(dry.length);
  const right = new Float32Array(dry.length);
  for (let i = 0; i < dry.length; i++) {
    left[i] = 0.45 * dry[i] + l[i];
    right[i] = 0.45 * dry[i] + r[i];
  }
  return [left, right];
}

/**
 * VHS tape hiss, stereo: noise without its lowest and highest bands, with the tape's slow flutter, faded in over
 * `fadeIn` s and out between `outFrom` and `seconds`.
 */
export function tapeHiss({ seconds = 2.6, sr = 44100, fadeIn = 0.04, outFrom = 1.6, rand = seeded(22) } = {}) {
  const n = Math.round(seconds * sr);
  const ch = [new Float32Array(n), new Float32Array(n)];
  for (const x of ch) {
    let lp = 0;
    let lo = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      lp += 0.55 * (rand() * 2 - 1 - lp); // about 8 kHz and down
      lo += 0.04 * (lp - lo); // and nothing much under 300 Hz
      const env = Math.min(1, t / fadeIn) * (t < outFrom ? 1 : Math.max(0, 0.5 + 0.5 * Math.cos((Math.PI * (t - outFrom)) / (seconds - outFrom))));
      const flutter = 1 + 0.08 * Math.sin(2 * Math.PI * 7.3 * t) + 0.05 * Math.sin(2 * Math.PI * 0.9 * t);
      x[i] = (lp - lo) * env * flutter;
    }
  }
  return ch;
}
