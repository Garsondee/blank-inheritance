// The opening titles' sound before and under "Heroes", third version (24 November 2026, for the Video Director
// Agent, bi-aw6). Ingram on the second: the snares "build tons of energy and then stop completely", which is "very
// wierd" before a slow song; "If they could transition out of this high energy into a pace that compliments the
// slow somber vibe that would be great." And: "Could you make a siren noise to play softly when the video starts."
//
// So the shape is turned round: the energy comes first and dies into a slow funeral march that goes on under the
// song. Track times (a bar at 78 bpm is 3.0769 s):
//   0.00        tape hiss, and a distant civil-defence siren winding up from silence (full at 2.75 s, gone by 9 s)
//   1.60        the first and biggest snare accent
//   1.60-4.68   one bar that starts at full energy (a flam, a rush of roll, rudiments) and thins out, beat by beat
//   4.68        the mix starts (its own bar 1 is silent); a muffled funeral march, a stroke on 1, a flam on 3, taps
//   7.34        the erhu comes in; the march goes on softly under the song's bars 2 and 3
//   13.91       the march has faded out (the song's bar 4)
// 87.754 s in all. Everything is synthesised (snare.mjs, siren.mjs), the same bytes every run.
//
//   node tools/audio-sketches/opening-v3.mjs <out dir> [--mix <the Heroes WAV>]
//
// Writes, 44.1 kHz stereo 24-bit: opening-v3-snare.wav, opening-v3-siren.wav, opening-v3-hiss.wav (stems, all from
// 0 s), opening-v3-strokes.json (every stroke, the rolls, the siren's peak), and with --mix heroes-v3.wav, the whole.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { distantSiren, tapeHiss } from "./siren.mjs";
import { buzzRoll, fiveStroke, flam, seeded, stereoWav24 } from "./snare.mjs";
import { BAR, BEAT, ERHU_IN, SIXTEENTH, SR, renderStrokes } from "./snare-intro.mjs";

export const ACCENT = 1.6;
export const MIX_AT = ACCENT + BAR; // 4.6769 s
export const MIX_FRAMES = Math.round(MIX_AT * SR);
export const ERHU_AT = MIX_AT + ERHU_IN; // 7.342 s
export const FADE_FROM = MIX_AT + BAR; // the song's bar 2
export const FADE_END = MIX_AT + 3 * BAR; // the song's bar 4: 13.908 s
export const SNARE_SECONDS = 14.5;
export const SIREN_SECONDS = 10;
export const HISS_SECONDS = 2.6;

/**
 * Every stroke, in track time, as { at, vel, hand, accent?, grace?, roll?, march? }: the burst at 1.6 s thinning
 * over one bar, then the march from the mix's start to its fade.
 */
export function v3Strokes({ seed = 0x76330001, rollShrink = 1 } = {}) {
  const rand = seeded(seed);
  const s = SIXTEENTH;
  const t0 = ACCENT;
  const mark = (list, extra) => list.map((x) => ({ ...x, ...extra }));
  const out = [];
  // Beat 1: the biggest accent, a flam, then a rush of closed roll that already falls away.
  const [g, a] = flam(t0, 1.0, { grace: 0.4 });
  out.push({ ...g, grace: true }, { ...a, accent: true });
  out.push(...mark(buzzRoll(t0 + 0.05, t0 + 0.72, (x) => 0.85 - 0.35 * x, { rand, every: 0.085, shrink: rollShrink }), { roll: true }));
  // Beat 2: an accent, then a paradiddle in sixteenths (RLRR), softer as it goes.
  const b2 = t0 + BEAT;
  out.push({ at: b2, vel: 0.72, hand: 0, accent: true });
  [[1, 0.5, 1], [2, 0.46, 0], [3, 0.4, 0]].forEach(([k, vel, hand]) => out.push({ at: b2 + k * s, vel, hand }));
  // Beat 3: a five-stroke roll into a flam on beat 3's second half, then nothing until 4.
  const b3 = t0 + 2 * BEAT;
  out.push(...fiveStroke(b3, s / 2, 0.42, 0.55).map((x, i) => (i === 4 ? { ...x, accent: true } : x)));
  // Beat 4: one stroke, then a ghost: the pace has fallen to the march's.
  const b4 = t0 + 3 * BEAT;
  out.push({ at: b4, vel: 0.5, hand: 1 }, { at: b4 + 2 * s, vel: 0.2, hand: 0 });
  // The march: a bar for the mix's silent bar 1, then under the song's bars 2 and 3.
  for (let bar = 0; bar < 3; bar++) {
    const m = MIX_AT + bar * BAR;
    // Loud enough to be heard under the erhu: the first draft's march (0.45 and taps at 0.2) peaked 32 dB under the
    // accent, and would have vanished under the song.
    out.push({ at: m, vel: 0.62, hand: 0, march: true, accent: true });
    out.push({ at: m + BEAT, vel: 0.3, hand: 1, march: true });
    const [mg, ma] = flam(m + 2 * BEAT, 0.56);
    out.push({ ...mg, grace: true, march: true }, { ...ma, march: true });
    out.push({ at: m + 3 * BEAT, vel: 0.3, hand: 1, march: true });
    out.push({ at: m + 3 * BEAT + 2 * s, vel: 0.18, hand: 0, march: true });
  }
  return out.sort((x, y) => x.at - y.at);
}

/** How near and open the drum is at `t`: right on top of us at the accent, settling far and muffled for the march. */
export function v3Place(t) {
  if (t <= ACCENT) return 1;
  if (t >= MIX_AT) return 0.45;
  const x = (t - ACCENT) / (MIX_AT - ACCENT);
  return 1 - 0.55 * x * x * (3 - 2 * x);
}

/** The march's fade: full until the song's bar 2, gone by its bar 4 (a cosine, so it never seems to stop). */
export function v3Fade(t) {
  if (t <= FADE_FROM) return 1;
  if (t >= FADE_END) return 0;
  return 0.5 + 0.5 * Math.cos((Math.PI * (t - FADE_FROM)) / (FADE_END - FADE_FROM));
}

/** The snare stem, stereo floats from 0 s. */
export function renderSnare({ seconds = SNARE_SECONDS, sr = SR } = {}) {
  const [l, r] = renderStrokes(v3Strokes(), { seconds, place: v3Place, sr });
  for (let i = 0; i < l.length; i++) {
    const f = v3Fade(i / sr);
    l[i] *= f;
    r[i] *= f;
  }
  return [l, r];
}

/** Scales stereo floats in place so the sample peak is `db` dBFS. */
export function peakTo(ch, db) {
  let top = 0;
  for (const x of ch) for (let i = 0; i < x.length; i++) top = Math.max(top, Math.abs(x[i]));
  const g = 10 ** (db / 20) / Math.max(top, 1e-12);
  for (const x of ch) for (let i = 0; i < x.length; i++) x[i] *= g;
  return ch;
}

/** Scales stereo floats in place so their RMS is `db` dBFS. */
export function rmsTo(ch, db) {
  let e = 0, n = 0;
  for (const x of ch) for (let i = 0; i < x.length; i++) { e += x[i] * x[i]; n++; }
  const g = 10 ** (db / 20) / Math.sqrt(e / Math.max(n, 1) || 1e-24);
  for (const x of ch) for (let i = 0; i < x.length; i++) x[i] *= g;
  return ch;
}

/** When a stereo sound is loudest, in 50 ms windows: the siren's audible peak, for the picture. */
export function loudestAt([l, r], sr = SR) {
  const w = Math.round(0.05 * sr);
  let best = 0, at = 0;
  for (let i = 0; i + w <= l.length; i += w) {
    let e = 0;
    for (let k = 0; k < w; k++) e += l[i + k] ** 2 + r[i + k] ** 2;
    if (e > best) { best = e; at = (i + w / 2) / sr; }
  }
  return Math.round(at * 1000) / 1000;
}

/** The map the picture lands on: every stroke but a roll's bounces, the rolls as spans, and the landmarks. */
export function strokeMap(strokes, { sirenPeak }) {
  const r3 = (t) => Math.round(t * 10000) / 10000;
  const rolls = [];
  for (const x of strokes.filter((s) => s.roll)) {
    const last = rolls.at(-1);
    if (last && x.at - last.to < 0.2) last.to = x.at;
    else rolls.push({ from: x.at, to: x.at });
  }
  return {
    about: "Opening titles v3 (bi-aw6): track times in seconds at 44.1 kHz; the stems and heroes-v3.wav all start at 0.",
    bpm: 78,
    barSeconds: r3(BAR),
    mixStart: r3(MIX_AT),
    mixStartFrame: MIX_FRAMES,
    erhuIn: r3(ERHU_AT),
    firstAccent: ACCENT,
    marchFadesFrom: r3(FADE_FROM),
    marchGoneBy: r3(FADE_END),
    siren: { windUpPeak: 2.75, loudest: sirenPeak, goneBy: 9 },
    rolls: rolls.map((x) => ({ from: r3(x.from), to: r3(x.to) })),
    strokes: strokes
      .filter((s) => !s.roll)
      .map((s) => ({
        t: r3(s.at),
        vel: Math.round(s.vel * 100) / 100,
        ...(s.accent ? { accent: true } : {}),
        ...(s.grace ? { grace: true } : {}),
        ...(s.march ? { march: true } : {}),
        heard: Math.round(v3Fade(s.at) * 100) / 100
      }))
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const mixAt = args.indexOf("--mix");
  const mix = mixAt >= 0 ? args[mixAt + 1] : null;
  const dir = args.filter((_, i) => mixAt < 0 || (i !== mixAt && i !== mixAt + 1))[0];
  if (!dir) throw new Error("usage: opening-v3.mjs <out dir> [--mix <Heroes WAV>]");
  mkdirSync(dir, { recursive: true });

  const snare = peakTo(renderSnare(), -4); // the first accent is the loudest thing here; the erhu peaks at -4.6
  const sirenCh = peakTo(distantSiren({ seconds: SIREN_SECONDS, sr: SR }), -24); // from across the city, far under the snare
  const hiss = rmsTo(tapeHiss({ seconds: HISS_SECONDS, sr: SR }), -50);
  const sirenPeak = loudestAt(sirenCh);
  const files = {
    "opening-v3-snare.wav": stereoWav24(snare),
    "opening-v3-siren.wav": stereoWav24(sirenCh),
    "opening-v3-hiss.wav": stereoWav24(hiss)
  };
  for (const [name, wav] of Object.entries(files)) {
    writeFileSync(path.join(dir, name), wav);
    console.log(`wrote ${path.join(dir, name)}: ${((wav.length - 44) / 6 / SR).toFixed(3)} s`);
  }
  const map = strokeMap(v3Strokes(), { sirenPeak });
  writeFileSync(path.join(dir, "opening-v3-strokes.json"), JSON.stringify(map, null, 1) + "\n");
  console.log(`wrote opening-v3-strokes.json: ${map.strokes.length} strokes, ${map.rolls.length} roll(s), the siren loudest at ${sirenPeak} s`);

  if (mix) {
    const ffmpegDir = process.env.BI_FFMPEG_DIR ?? path.join(process.env.USERPROFILE ?? "", "tools", "ffmpeg-master-latest-win64-gpl", "bin");
    const ffmpeg = path.join(ffmpegDir, process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
    const stems = Object.keys(files).map((f) => path.join(dir, f));
    // The mix delayed to the frame, then everything summed as it is: nothing rescaled, the mix's samples untouched
    // wherever nothing else sounds.
    const graph = `[0:a]adelay=delays=${MIX_FRAMES}S:all=1[m];[m][1:a][2:a][3:a]amix=inputs=4:duration=first:normalize=0[a]`;
    execFileSync(ffmpeg, ["-v", "error", "-y", "-i", mix, ...stems.flatMap((s) => ["-i", s]), "-filter_complex", graph, "-map", "[a]", "-c:a", "pcm_s24le", "-ar", String(SR), "-bitexact", path.join(dir, "heroes-v3.wav")], { stdio: "inherit" });
    console.log(`wrote ${path.join(dir, "heroes-v3.wav")}`);
  }
}
