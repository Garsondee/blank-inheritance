// Many bells: the cold open's sound (bi-a67.31, 24 November 2026). DEPTH.md, Cold open · First light: "For
// seventeen days there has been a sound in the world like a river going over a weir, and this morning it has
// stopped. Across the fields, every tower in the city is ringing its bells, all at once."
//
// The Stagecraft and Scene Agent's brief: swung tower bells, a ragged clamour, every tower at once, near and far,
// starting together and out of step; alarm and wonder, not joy and not a change-ringing peal; a one-shot of 60 to 90
// seconds with a long tail to crossfade under the birds; no loop. The city is never named to the players, so neither
// is this file: its id is "bells-many-towers".
//
//   node tools/audio-sketches/many-bells.mjs [out.wav] [--seed N]
//
// Sixteen towers across the fields, 380 m to 2.6 km away, spread across the view; one great bell, deep and slow;
// two tocsins, the alarm, hammered fast. The bells are untuned and keep to no scale, so they clash. Every ringer
// starts within two seconds of the others, each brings a bell up its own way, and they stop one by one from 38 s,
// leaving the city's echo and the great bell's hum to die away. 80 s, 48 kHz stereo, the same bytes every run.
//
// A made sound: written by default to audio/in-tray/made/bells-many-towers.wav, held out of the shipped library until
// Ingram confirms it by ear (tools/audio-pipeline/core/made.mjs).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { bellModes, distance, mixTowers, ringBell, seeded, stereoWav, swingStrikes, tocsinStrikes } from "./bells.mjs";

export const SR = 48000;
export const LENGTH_S = 80;
export const FADE_S = 5;
// Sound from the farthest tower would come ten seconds after the nearest. The brief is "all at once", so the
// arrivals are drawn to about a third of that: still near and far, and still together.
export const SPREAD = 0.35;

/** The scene as data: towers, each with its distance, place in the view and bells (prime, modes' settings, strikes). */
export function planScene(seed = 0x62656c6c /* "bell" */) {
  const rand = seeded(seed);
  const between = (a, b) => a + (b - a) * rand();
  const towers = [];

  // The great bell: the deepest, slowest and longest-ringing, a little left of the middle.
  towers.push({
    name: "great bell",
    metres: 900,
    pan: -0.12,
    bells: [{ prime: 98, detune: 0.012, ring: 18, strikes: swingStrikes({ start: 0.15, stop: 52, period: 3.4, rand, build: 3, down: 6, lean: 0.03 }) }]
  });

  for (let k = 0; k < 15; k++) {
    const metres = 380 + 2220 * rand() ** 1.3; // more far than near
    const pan = between(-0.9, 0.9);
    const count = 1 + Math.floor(rand() * 3);
    const start = between(0, 1.8);
    const stop = between(38, 56);
    const ragged = between(0.02, 0.1);
    const bells = [];
    for (let b = 0; b < count; b++) {
      const prime = Math.exp(between(Math.log(150), Math.log(640)));
      const size = (150 / prime) ** 0.5;
      bells.push({
        prime,
        detune: between(0.02, 0.05),
        ring: 6 + 10 * size,
        strikes: swingStrikes({
          start: start + between(0, 1.2),
          stop: stop + between(-2, 2),
          period: (1.1 + 1.9 * size) * between(0.92, 1.08),
          rand,
          build: 3 + Math.floor(rand() * 4),
          down: 4 + Math.floor(rand() * 4),
          lean: ragged,
          jitter: between(0.02, 0.06)
        })
      });
    }
    towers.push({ name: `tower ${k + 1}`, metres, pan, bells });
  }

  // Two tocsins: the alarm, a small bell hammered, one near and one far.
  for (const [metres, pan, every, stop] of [[520, 0.55, 0.42, 44], [1900, -0.7, 0.5, 36]]) {
    const prime = between(420, 560);
    towers.push({
      name: "tocsin",
      metres,
      pan,
      bells: [{ prime, detune: 0.04, ring: 4, strikes: tocsinStrikes({ start: between(0.3, 1.5), stop, every, rand }) }]
    });
  }
  return { seed, towers };
}

/** Renders a planned scene to stereo floats of `seconds`. */
export function renderScene(plan, { seconds = LENGTH_S, sr = SR } = {}) {
  const length = Math.round(seconds * sr);
  const rand = seeded(plan.seed ^ 0x5eed);
  const towers = plan.towers.map((t) => ({
    metres: t.metres,
    pan: t.pan,
    render: () => {
      const mono = new Float32Array(length);
      for (const b of t.bells) {
        const modes = bellModes(b.prime, { detune: b.detune, ring: b.ring, rand, sr });
        const rung = ringBell(modes, b.strikes, length, { sr, rand });
        for (let i = 0; i < length; i++) mono[i] += rung[i];
      }
      return mono;
    }
  }));
  return mixTowers(towers, length, { sr, distanceOptions: { spread: SPREAD }, lead: leadOf(plan) });
}

/** Seconds of silence before the first stroke reaches the listener, less 50 ms: taken off, so the file starts on it. */
export function leadOf(plan) {
  let first = Infinity;
  for (const t of plan.towers) {
    const { delaySec } = distance(t.metres, { spread: SPREAD });
    for (const b of t.bells) if (b.strikes.length) first = Math.min(first, b.strikes[0].at + delaySec);
  }
  return Number.isFinite(first) ? Math.max(0, first - 0.05) : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const seedAt = args.indexOf("--seed");
  const seed = seedAt >= 0 ? Number(args[seedAt + 1]) : undefined;
  const out = args.filter((_, i) => seedAt < 0 || (i !== seedAt && i !== seedAt + 1))[0] ?? "audio/in-tray/made/bells-many-towers.wav";
  const started = Date.now();
  const plan = planScene(seed);
  const strikes = plan.towers.reduce((n, t) => n + t.bells.reduce((m, b) => m + b.strikes.length, 0), 0);
  const bells = plan.towers.reduce((n, t) => n + t.bells.length, 0);
  const wav = stereoWav(renderScene(plan), { sr: SR, fadeSec: FADE_S });
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, wav);
  console.log(`wrote ${out}: ${LENGTH_S} s, ${SR} Hz stereo, ${plan.towers.length} towers, ${bells} bells, ${strikes} strokes, ${((Date.now() - started) / 1000).toFixed(1)} s to make`);
}
