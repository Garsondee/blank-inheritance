// The made sounds of the intake hall (B1.C1.E1.S3, Intake Medicals; 24 November 2026). The Stagecraft and Scene
// Agent's brief: a big old hall, half school and half passport office, quiet, slightly bored, official, with "a
// ceiling fan turns slowly", "a clock on the wall", and a doctor's desk with glass sample tubes in a rack. Only the
// small mechanical sounds are made here, where synthesis convinces; the stamps, paper, benches, coughs, the screen
// and the clerk's hum are to be found as real recordings (Ingram heard a made snare as "artificial").
//
//   node tools/audio-sketches/intake-hall.mjs [out dir]      (default audio/in-tray/made)
//
// Writes, at 48 kHz:
//   intake-hall-wall-clock.wav   loop, exactly 60 s: a wall clock across the hall, tick and tock once a second each
//   intake-hall-ceiling-fan.wav  loop, exactly 60 s: a slow three-bladed fan, 48 whole turns, its motor and bearing
//   intake-glass-tube-clink-1..4.wav  one-shots: a glass tube set down into a wooden rack, knocking its neighbours
//   intake-tube-cap.wav          one-shot, the cue: a rubber cap pulled off a tube, then the tube into the rack
//
// Pure functions, the same bytes every run (seeded); tested in test/audio-sketches/intake-hall.test.mjs.
//
// Two things make a loop seamless here. Everything dry is laid into a buffer of exactly the loop's length, and
// anything that would run past its end wraps round to its start (the clock's last tick rings into its first second).
// The hall's echo is then run over two copies of the loop, end to end, and only the second copy is kept: by then the
// echo is in its steady state, so the loop's end flows into its start exactly as one second flows into the next.
// Noise, which never repeats, is made a little longer than the loop and its extra tail cross-faded into its start.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { cityEcho, lowpass, seeded, stereoWav } from "./bells.mjs";
import { allpass } from "./drum.mjs";

export const SR = 48000;
export const LOOP_SECONDS = 60;
/** The fan: 0.8 turns a second, so 48 whole turns in the 60 s loop; three blades. */
export const FAN = Object.freeze({ turnsPerSec: 0.8, blades: 3 });

/**
 * Adds a struck object's decaying modes into `buf` at sample `at`, wrapping past the end when `wrap` is set.
 * `modes` are [hz, amplitude, seconds to fall by 60 dB].
 */
export function strike(buf, at, modes, { sr = SR, gain = 1, wrap = false, phase = 0 } = {}) {
  const n = buf.length;
  for (const [hz, amp, t60] of modes) {
    const len = Math.min(Math.round(t60 * sr), wrap ? n : n - at);
    const k = 6.9078 / (t60 * sr);
    const w = (2 * Math.PI * hz) / sr;
    for (let i = 0; i < len; i++) {
      const j = at + i;
      if (j >= n && !wrap) break;
      buf[j % n] += gain * amp * Math.exp(-k * i) * Math.sin(w * i + phase);
    }
  }
}

/** A click: a millisecond or two of noise, falling fast. */
function click(buf, at, { sr = SR, gain = 1, ms = 1.2, rand, wrap = false } = {}) {
  const len = Math.round((ms / 1000) * sr);
  for (let i = 0; i < len; i++) {
    const j = at + i;
    if (j >= buf.length && !wrap) break;
    buf[j % buf.length] += gain * (rand() * 2 - 1) * (1 - i / len) ** 2;
  }
}

/**
 * The hall: hard floor, plaster, tall windows. A little diffusion and an eight-line echo, about 1.6 s to die, that
 * follows a direct sound panned `pan` (-1 left .. 1 right) with `wet` of the echo. Over a loop, pass `loop: true`.
 */
export function hall(dry, { sr = SR, pan = 0, wet = 0.6, t60 = 1.6, loop = false } = {}) {
  const n = dry.length;
  const src = loop ? Float32Array.from({ length: 2 * n }, (_, i) => dry[i % n]) : dry;
  const send = Float32Array.from(src);
  for (const [ms, g] of [[4.7, 0.6], [8.3, 0.55], [12.9, 0.5]]) allpass(send, Math.round((ms / 1000) * sr), g);
  const [el, er] = cityEcho(send, { sr, t60, damp: 0.45, predelay: 0.018 });
  const gl = Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = Math.sin(((pan + 1) * Math.PI) / 4);
  const off = loop ? n : 0;
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    left[i] = src[off + i] * gl * Math.SQRT2 * (1 - 0.5 * wet) + el[off + i] * wet * 2;
    right[i] = src[off + i] * gr * Math.SQRT2 * (1 - 0.5 * wet) + er[off + i] * wet * 2;
  }
  return [left, right];
}

/** Noise that loops: `n` samples made from n + `fade` of filtered noise, the extra cross-faded into the start. */
export function loopNoise(n, { sr = SR, fade = 1.5, filter = (x) => x, rand } = {}) {
  const f = Math.round(fade * sr);
  const raw = Float32Array.from({ length: n + f }, () => rand() * 2 - 1);
  const x = filter(raw);
  const out = x.slice(0, n);
  for (let i = 0; i < f; i++) {
    const a = (Math.PI / 2) * (i / f);
    out[i] = x[i] * Math.sin(a) + x[n + i] * Math.cos(a); // equal power: noise against noise keeps its level
  }
  return out;
}

/** One tick of an escapement: a small bright click, then the case answering. Tock is a shade lower than tick. */
export function tickModes(tock, rand) {
  const d = tock ? 0.93 : 1;
  const v = () => 0.9 + 0.2 * rand();
  return [
    [2650 * d, 1 * v(), 0.012], [4120 * d, 0.7 * v(), 0.009], [6380 * d, 0.45 * v(), 0.006], [9100 * d, 0.25 * v(), 0.004],
    [610 * d, 0.35 * v(), 0.035], [1330 * d, 0.22 * v(), 0.022]
  ];
}

/** The wall clock: one tick a second for `seconds`, heard across the hall. Stereo, a seamless loop. */
export function wallClock({ seconds = LOOP_SECONDS, sr = SR, rand = seeded(0x636c6f63) } = {}) {
  const n = seconds * sr;
  const dry = new Float32Array(n);
  for (let s = 0; s < seconds; s++) {
    const at = s * sr + Math.round(0.02 * sr);
    click(dry, at, { sr, gain: 0.5, rand, wrap: true });
    strike(dry, at, tickModes(s % 2 === 1, rand), { sr, gain: 0.5, wrap: true });
  }
  // Across the hall: the air takes the top off.
  const far = lowpass(loopWrapLowpass(dry, sr), 4200, sr);
  return hall(far.slice(sr, sr + n), { sr, pan: -0.35, wet: 0.88, loop: true });
}

/** Three copies end to end, so a filter run over them settles before the middle one (taken back with slice). */
function loopWrapLowpass(x, sr) {
  const n = x.length;
  return Float32Array.from({ length: n + 2 * sr }, (_, i) => x[(i - sr + n) % n]);
}

/** The ceiling fan: blades swishing past, a little unequal, its motor's hum, and the bearing's tick once a turn. */
export function ceilingFan({ seconds = LOOP_SECONDS, sr = SR, rand = seeded(0x66616e21) } = {}) {
  const n = seconds * sr;
  const turn = sr / FAN.turnsPerSec;
  if (!Number.isInteger(turn) || !Number.isInteger(n / turn)) throw new Error("the loop must hold whole turns");
  // The swish: broad, soft noise between about 250 Hz and 1.4 kHz, each blade passing makes it swell.
  const air = loopNoise(n, {
    sr, rand,
    filter: (x) => {
      // lowpass() filters in place, so the band's floor is taken from a copy.
      const lo = lowpass(x, 1400, sr);
      const hi = lowpass(Float32Array.from(lo), 250, sr);
      return lo.map((v, i) => v - hi[i]);
    }
  });
  const bladeGain = [1, 0.84, 0.93];
  const dry = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const phase = (i % turn) / turn; // 0..1 round one turn
    const b = Math.floor(phase * FAN.blades);
    const within = phase * FAN.blades - b;
    const pass = (0.5 + 0.5 * Math.cos(2 * Math.PI * within)) ** 3; // swells as each blade comes by
    const swish = air[i] * (0.35 + 0.65 * pass * bladeGain[b]);
    // The motor: 100 Hz and a little of its harmonics, wavering faintly with each turn.
    const t = i / sr;
    const wob = 1 + 0.08 * Math.sin(2 * Math.PI * phase);
    const hum = (Math.sin(2 * Math.PI * 100 * t) + 0.35 * Math.sin(2 * Math.PI * 200 * t + 0.4) + 0.15 * Math.sin(2 * Math.PI * 300 * t + 1.1)) * wob;
    dry[i] = swish * 0.8 + hum * 0.012;
  }
  // The bearing: a soft dry tick once a turn, never quite the same.
  for (let k = 0; k < n / turn; k++) {
    const at = k * turn + Math.round(0.37 * turn);
    strike(dry, at, [[3300, 1, 0.006], [5100, 0.5, 0.004], [880, 0.4, 0.015]], { sr, gain: 0.03 * (0.7 + 0.6 * rand()), wrap: true });
  }
  // Overhead and a little off centre, high up in the hall.
  return hall(dry, { sr, pan: 0.1, wet: 0.45, loop: true });
}

/** Glass tube modes: a free-free bar's inharmonic series, each mode a close pair that beats (no tube is perfect). */
export function tubeModes(f1, rand) {
  const out = [];
  for (const [ratio, amp, t60] of [[1, 1, 0.55], [2.756, 0.6, 0.32], [5.404, 0.35, 0.16], [8.933, 0.18, 0.08]]) {
    const beat = 1 + (0.6 + 0.8 * rand()) / 1000;
    out.push([f1 * ratio, amp * 0.6, t60], [f1 * ratio * beat, amp * 0.4, t60 * 0.9]);
  }
  return out;
}

const WOOD = [[290, 1, 0.035], [655, 0.5, 0.022], [1180, 0.3, 0.012], [2100, 0.15, 0.006]];

/**
 * A glass tube set down into a wooden rack: the wood's knock, then the glass ringing as it settles against its
 * neighbours in two or three small bounces. Returns a mono buffer of `seconds`.
 */
export function clink({ seconds = 1.6, sr = SR, rand = seeded(1), f1 = 1900, soft = 1, startAt = 0.01 } = {}) {
  const buf = new Float32Array(Math.round(seconds * sr));
  const at = Math.round(startAt * sr);
  click(buf, at, { sr, gain: 0.25 * soft, rand });
  strike(buf, at, WOOD, { sr, gain: 0.45 * soft });
  const own = tubeModes(f1, rand);
  const neighbour = tubeModes(f1 * (1.07 + 0.1 * rand()), rand);
  const bounces = 2 + Math.floor(rand() * 2);
  let t = at + Math.round((0.006 + 0.01 * rand()) * sr);
  let g = 0.5 * soft;
  for (let k = 0; k < bounces; k++) {
    click(buf, t, { sr, gain: g * 0.4, ms: 0.5, rand });
    strike(buf, t, own, { sr, gain: g, phase: rand() * 0.3 });
    strike(buf, t, neighbour, { sr, gain: g * 0.6, phase: rand() * 0.3 });
    t += Math.round((0.018 + 0.03 * rand()) * sr * (1 - 0.25 * k));
    g *= 0.35 + 0.2 * rand();
  }
  return buf;
}

/**
 * The cue: a rubber cap squeaks and pops off a glass tube, a breath, then the tube is set into the rack. Mono.
 */
export function tubeCap({ sr = SR, rand = seeded(0x63617021) } = {}) {
  const buf = new Float32Array(Math.round(1.7 * sr));
  // The squeak of rubber on glass: a narrow band of friction, rising, 80 ms.
  const sq0 = Math.round(0.02 * sr), sqN = Math.round(0.08 * sr);
  let ph = 0;
  for (let i = 0; i < sqN; i++) {
    const e = Math.sin((Math.PI * i) / sqN) ** 2;
    ph += (2 * Math.PI * (1500 + 900 * (i / sqN) + 120 * (rand() * 2 - 1))) / sr;
    buf[sq0 + i] += 0.06 * e * Math.sin(ph) * (0.6 + 0.4 * rand());
  }
  // The pop: air rushing into the tube's mouth, a resonance falling in pitch as it opens, and a click.
  const pop = sq0 + sqN;
  click(buf, pop, { sr, gain: 0.5, ms: 0.8, rand });
  const popN = Math.round(0.045 * sr);
  ph = 0;
  for (let i = 0; i < popN; i++) {
    ph += (2 * Math.PI * (950 - 380 * (i / popN))) / sr;
    buf[pop + i] += 0.6 * Math.exp((-i / sr) / 0.009) * Math.sin(ph);
  }
  strike(buf, pop, tubeModes(2100, rand).map(([f, a, t]) => [f, a * 0.25, t * 0.5]), { sr, gain: 0.3 });
  // Then the tube into the rack.
  const set = clink({ seconds: 1.2, sr, rand, f1: 2100, soft: 0.8, startAt: 0 });
  const at = Math.round(0.5 * sr);
  for (let i = 0; i < set.length && at + i < buf.length; i++) buf[at + i] += set[i];
  return buf;
}

/** The four scatter clinks: different tubes, different hands. */
export const CLINKS = Object.freeze([
  { f1: 1850, soft: 1, seed: 11 }, { f1: 2040, soft: 0.7, seed: 12 }, { f1: 1720, soft: 0.85, seed: 13 }, { f1: 2230, soft: 0.6, seed: 14 }
]);

/** Every file this tool writes, as [file name, stereo floats]. */
export function renderAll() {
  const desk = (mono) => hall(mono, { pan: 0.25, wet: 0.3 }); // the doctor's desk, near
  return [
    ["intake-hall-wall-clock.wav", wallClock()],
    ["intake-hall-ceiling-fan.wav", ceilingFan()],
    ...CLINKS.map((c, i) => [`intake-glass-tube-clink-${i + 1}.wav`, desk(clink({ f1: c.f1, soft: c.soft, rand: seeded(c.seed) }))]),
    ["intake-tube-cap.wav", desk(tubeCap())]
  ];
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? path.join("audio", "in-tray", "made");
  mkdirSync(dir, { recursive: true });
  for (const [name, stereo] of renderAll()) {
    // Loops keep their exact length; the one-shots fade their last 50 ms so no tail is cut.
    writeFileSync(path.join(dir, name), stereoWav(stereo, { sr: SR, peak: 0.7, fadeSec: name.includes("-hall-") ? 0 : 0.05 }));
    console.log(`wrote ${path.join(dir, name)}`);
  }
}
