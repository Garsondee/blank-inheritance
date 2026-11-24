// Bells, made by modal synthesis (bi-a67.31, 24 November 2026): the cold open's "every tower in the city is ringing
// its bells, all at once". Pure functions, the same samples every run from a seed; tested in
// test/audio-sketches/bells.test.mjs. The scene itself (which towers, where, when) is many-bells.mjs.
//
// A bell is a handful of inharmonic partials, each ringing and dying at its own rate. A tuned church bell's are
// close to hum 0.5, prime 1, tierce 1.2 (a minor third), quint 1.5, nominal 2, then 2.5, 2.67, 3 and 4 times its
// prime; the nominal is the strike note the ear hears. Old, untuned bells sit off those ratios, which is what makes a
// city's bells clash. Each partial is really two close modes (the bell is never perfectly round), and their beating
// is a bell's warble. Here each mode is a two-pole resonator, struck by an impulse each time the clapper hits.
//
// A swung bell is struck once each time it swings to a side: slowly built up by its ringer, weak and one-sided at
// first, then full and alternating, then rung down. A tocsin, the alarm, is one bell hammered fast and unevenly.
// Distance is a delay, a fall in level, the air taking the highs away, and more of the city's echo than of the bell.

/** mulberry32: a small seeded generator, so every run makes the same file. */
export function seeded(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The partials of a church bell, as [ratio to the prime, relative strength]. */
export const BELL_PARTIALS = Object.freeze([
  // The hum and prime ring longest, so over many strokes they pile up into a boom under the strike notes: kept low
  // (the first draft, at 0.55 and 0.45, measured louder from 120 to 400 Hz than from 400 to 1500).
  [0.5, 0.3], // hum
  [1.0, 0.35], // prime
  [1.2, 0.7], // tierce, the minor third that gives a bell its mournful colour
  [1.5, 0.3], // quint
  [2.0, 1.0], // nominal: the strike note
  [2.5, 0.45],
  [2.67, 0.35],
  [3.0, 0.3],
  [4.0, 0.18]
]);

/**
 * The modes of one bell: { hz, amp, t60 } each, two per partial. `prime` in Hz; `detune` how far an untuned bell's
 * partials stray (0.03: up to 3% either way); `ring` its longest ring, in seconds, for the hum. Higher partials die
 * sooner, about as frequency to the power -0.8, never under 1.5 s.
 */
export function bellModes(prime, { detune = 0, ring = 14, rand = seeded(1), sr = 48000 } = {}) {
  const modes = [];
  for (const [ratio, amp] of BELL_PARTIALS) {
    const stray = ratio === 2.0 ? 1 : 1 + detune * (rand() * 2 - 1); // the strike note stays where it is
    const hz = prime * ratio * stray;
    if (hz >= sr * 0.45) continue;
    const t60 = Math.max(1.5, ring * (ratio / 0.5) ** -0.8);
    const split = 0.25 + rand() * 1.2; // Hz between the doublet's two modes: the warble
    modes.push({ hz: hz - split / 2, amp: amp * 0.62, t60 });
    modes.push({ hz: hz + split / 2, amp: amp * 0.38, t60: t60 * 0.92 });
  }
  return modes;
}

/**
 * The strikes of a swung bell, as [{ at, strength }] in seconds and 0..1. `period` is a full swing (both sides);
 * the ringer takes `build` half-swings to bring it up, it rings full from then until `stop`, and dies away over
 * `down` half-swings. The two sides are a little uneven (`lean`), and every stroke a little late or early.
 */
export function swingStrikes({ start, stop, period, rand, build = 4, down = 5, lean = 0.05, jitter = 0.03, until = Infinity }) {
  const strikes = [];
  const half = period / 2;
  let t = start;
  let side = 0;
  let k = 0;
  let after = null; // half-swings since stop
  while (t < until) {
    if (after === null && t >= stop) after = 0;
    if (after !== null && after > down) break;
    const rise = 1 - Math.exp(-(k + 1) / Math.max(0.5, build / 2.5));
    const fall = after === null ? 1 : Math.max(0, 1 - after / (down + 1));
    let strength = rise * fall * (0.82 + 0.18 * rand());
    // While it is brought up or rung down, the clapper reaches one side before the other.
    if ((k < build && side === 1 && rand() < 0.6) || (after !== null && side === 1 && rand() < 0.5)) strength = 0;
    if (strength > 0.02) strikes.push({ at: t, strength: Math.min(1, strength) });
    const step = half * (1 + (side === 0 ? lean : -lean)) * (1 + jitter * (rand() * 2 - 1));
    t += step;
    side ^= 1;
    k += 1;
    if (after !== null) after += 1;
  }
  return strikes;
}

/** The strikes of a tocsin: one bell hammered every `every` seconds or so, unevenly, in bursts, from start to stop. */
export function tocsinStrikes({ start, stop, every, rand, jitter = 0.18, gap = 0.12 }) {
  const strikes = [];
  let t = start;
  while (t < stop) {
    strikes.push({ at: t, strength: 0.55 + 0.45 * rand() });
    t += every * (1 + jitter * (rand() * 2 - 1));
    if (rand() < gap) t += every * (1.5 + rand() * 2); // the ringer pauses, and starts again
  }
  return strikes;
}

/**
 * Rings one bell: its modes struck at `strikes`, into a new mono Float32Array of `length` samples. A harder stroke is
 * brighter (the upper modes are struck relatively harder), and each stroke carries a short metallic clang.
 */
export function ringBell(modes, strikes, length, { sr = 48000, rand = seeded(2), clang = 0.25 } = {}) {
  const out = new Float32Array(length);
  if (!strikes.length) return out;
  const hits = strikes.map((s) => ({ i: Math.round(s.at * sr), strength: s.strength })).filter((h) => h.i >= 0 && h.i < length);
  if (!hits.length) return out; // every stroke falls outside this render
  const top = Math.max(...modes.map((m) => m.hz));
  for (const m of modes) {
    const w = (2 * Math.PI * m.hz) / sr;
    const r = Math.exp(-6.9078 / (m.t60 * sr)); // -60 dB over t60
    const a1 = 2 * r * Math.cos(w);
    const a2 = -r * r;
    const norm = Math.sin(w); // an impulse of 1 then rings at an amplitude of about 1
    const bright = m.hz / top;
    const lastHit = hits.length ? hits[hits.length - 1].i : 0;
    const end = Math.min(length, lastHit + Math.ceil(m.t60 * sr * 1.2));
    let y1 = 0;
    let y2 = 0;
    let h = 0;
    for (let i = hits[0].i; i < end; i++) {
      let x = 0;
      while (h < hits.length && hits[h].i === i) {
        const s = hits[h].strength;
        x += m.amp * norm * s * s ** (0.6 * bright); // hard strokes bring the upper partials out
        h += 1;
      }
      const y = x + a1 * y1 + a2 * y2;
      out[i] += y;
      y2 = y1;
      y1 = y;
    }
  }
  if (clang > 0) {
    for (const hit of hits) {
      const n = Math.floor(0.03 * sr);
      let lp = 0;
      for (let k = 0; k < n && hit.i + k < length; k++) {
        const noise = rand() * 2 - 1;
        lp += 0.35 * (noise - lp);
        out[hit.i + k] += (noise - lp) * clang * hit.strength * Math.exp(-k / (0.006 * sr));
      }
    }
  }
  return out;
}

/** A second-order low-pass (RBJ), in place, at `hz`. */
export function lowpass(x, hz, sr = 48000, q = Math.SQRT1_2) {
  const w = (2 * Math.PI * Math.min(hz, sr * 0.45)) / sr;
  const c = Math.cos(w);
  const al = Math.sin(w) / (2 * q);
  const a0 = 1 + al;
  const b0 = (1 - c) / 2 / a0;
  const b1 = (1 - c) / a0;
  const b2 = b0;
  const a1 = (-2 * c) / a0;
  const a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; x[i] = v;
  }
  return x;
}

/**
 * How a tower `metres` away is heard: { gain, delaySec, cutoffHz, wet }. Level falls as 1/distance from `near`
 * metres; the air takes the highs (the cut-off falls from 9 kHz); the farther, the more of it is echo. The delay is
 * the speed of sound scaled by `spread` (1 for the truth; less to draw the city's arrivals closer together).
 */
export function distance(metres, { near = 350, far = 2600, spread = 1 } = {}) {
  const d = Math.max(near, metres);
  const along = Math.min(1, (d - near) / (far - near));
  return {
    gain: near / d,
    delaySec: (metres / 343) * spread,
    cutoffHz: Math.max(1400, 9000 * (near / d) ** 0.85),
    wet: 0.2 + 0.55 * along
  };
}

/**
 * A city's echo: an eight-line feedback delay network, decaying by 60 dB over `t60` seconds, darker as it goes.
 * Mono in, [left, right] out.
 */
export function cityEcho(x, { sr = 48000, t60 = 3.2, damp = 0.35, predelay = 0.04 } = {}) {
  const ms = [43, 53, 67, 79, 89, 101, 113, 131];
  const lines = ms.map((m) => new Float32Array(Math.round((m / 1000) * sr)));
  const pos = new Array(8).fill(0);
  const g = lines.map((l) => 10 ** ((-3 * l.length) / (t60 * sr)));
  const lp = new Array(8).fill(0);
  const pre = Math.round(predelay * sr);
  const left = new Float32Array(x.length);
  const right = new Float32Array(x.length);
  const outs = new Array(8);
  for (let i = 0; i < x.length; i++) {
    const input = i >= pre ? x[i - pre] : 0;
    let sum = 0;
    for (let k = 0; k < 8; k++) {
      const v = lines[k][pos[k]];
      lp[k] += (1 - damp) * (v - lp[k]);
      outs[k] = lp[k] * g[k];
      sum += outs[k];
    }
    const house = (2 / 8) * sum; // Householder: every line feeds every other, energy kept
    let l = 0;
    let r = 0;
    for (let k = 0; k < 8; k++) {
      lines[k][pos[k]] = input * 0.35 + outs[k] - house;
      pos[k] = (pos[k] + 1) % lines[k].length;
      if (k % 2) r += outs[k];
      else l += outs[k];
    }
    left[i] = l * 0.5;
    right[i] = r * 0.5;
  }
  return [left, right];
}

/**
 * Mixes towers into stereo, `length` samples: each { render() -> mono Float32Array, metres, pan (-1 left .. 1
 * right) }, rendered one at a time so that a whole city never sits in memory at once. Each tower is delayed, dimmed
 * and darkened by its distance, panned with equal power, and sent to the echo. `lead` seconds are taken off the
 * front of every tower, so that the first sound to arrive starts the file (only silence is ever taken).
 */
export function mixTowers(towers, length, { sr = 48000, distanceOptions = {}, echo = {}, lead = 0 } = {}) {
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  const send = new Float32Array(length);
  for (const t of towers) {
    const d = distance(t.metres, distanceOptions);
    const mono = lowpass(t.render(), d.cutoffHz, sr);
    const shift = Math.round((d.delaySec - lead) * sr);
    const angle = ((Math.max(-1, Math.min(1, t.pan)) + 1) * Math.PI) / 4;
    const gl = Math.cos(angle) * d.gain * (1 - d.wet * 0.6);
    const gr = Math.sin(angle) * d.gain * (1 - d.wet * 0.6);
    for (let j = Math.max(0, shift); j < length && j - shift < length; j++) {
      const v = mono[j - shift];
      left[j] += v * gl;
      right[j] += v * gr;
      send[j] += v * d.gain * d.wet;
    }
  }
  const [el, er] = cityEcho(send, { sr, ...echo });
  for (let i = 0; i < length; i++) {
    left[i] += el[i];
    right[i] += er[i];
  }
  return [left, right];
}

/**
 * Stereo floats to a 16-bit PCM WAV, scaled so the peak sits at `peak` (0.89, about -1 dBFS), with seeded triangular
 * dither so a long quiet tail fades smoothly, and the last `fadeSec` faded out.
 */
export function stereoWav([left, right], { sr = 48000, peak = 0.89, fadeSec = 0, rand = seeded(3) } = {}) {
  const n = left.length;
  let top = 0;
  for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(left[i]), Math.abs(right[i]));
  const scale = peak / Math.max(top, 1e-9);
  const fade = Math.floor(fadeSec * sr);
  const pcm = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    const f = fade && n - i <= fade ? 0.5 - 0.5 * Math.cos((Math.PI * (n - i)) / fade) : 1;
    const l = Math.max(-1, Math.min(32767 / 32768, left[i] * scale * f + (rand() - rand()) / 32768));
    const r = Math.max(-1, Math.min(32767 / 32768, right[i] * scale * f + (rand() - rand()) / 32768));
    pcm.writeInt16LE(Math.round(l * 32767), i * 4);
    pcm.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0); header.writeUInt32LE(36 + pcm.length, 4); header.write("WAVE", 8);
  header.write("fmt ", 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(2, 22);
  header.writeUInt32LE(sr, 24); header.writeUInt32LE(sr * 4, 28); header.writeUInt16LE(4, 32); header.writeUInt16LE(16, 34);
  header.write("data", 36); header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}
