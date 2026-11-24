// The military snare before "Heroes" in the opening titles (24 November 2026; asked by the Video Director Agent,
// bi-aw6). Ingram wants a snare intro before DBM_TC_78_Music_One_Shot_Heroes_D#min.wav (78 bpm, a bar 3.0769 s).
//
// The brief: exactly two bars at 78 bpm (6.154 s), so that the mix's bar 1 lands on 6.154 s. A rudimental field
// snare with a funeral-march feel, sombre and proud, not a pop fill. Bar A soft and far, muffled, with flams and a
// five-stroke roll; bar B builds, ending in a long roll crescendo that cuts dead on the downbeat. Optionally a quiet
// pattern to go under the song's first two bars.
//
// Measured on the mix, 24 November: its first 2.66 s are silence (about -70 dB); the erhu comes in at 2.665 s, a
// bowed eighth-note pickup into its bar 2. So the roll, cut dead on the mix's bar 1, is followed by 2.66 s of silence
// before the erhu. The "overlap" variant moves the mix one bar earlier, so the snare's bar B plays over the mix's
// silent bar 1, and cuts dead on the erhu's pickup instead.
//
//   node tools/audio-sketches/snare-intro.mjs <out dir> [--mix <the Heroes WAV>]
//
// Writes, 44.1 kHz stereo 24-bit WAV: snare-intro-2bars.wav, snare-intro-overlap.wav, snare-underlay-2bars.wav; and
// with --mix, the joined tracks heroes-with-snare-intro.wav and heroes-with-snare-intro-overlap.wav (by ffmpeg, the
// mix's samples untouched). The same bytes every run.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { cityEcho } from "./bells.mjs";
import { buzzRoll, fiveStroke, flam, seeded, stereoWav24, stroke } from "./snare.mjs";

export const SR = 44100;
export const BPM = 78;
export const BEAT = 60 / BPM;
export const BAR = 4 * BEAT;
export const SIXTEENTH = BEAT / 4;
export const TWO_BARS = 2 * BAR; // 6.1538 s
/** Where the erhu comes in, measured on the mix: its bowed pickup into bar 2 begins 2.665 s after the file starts. */
export const ERHU_IN = 2.665;

/** How far the drum has come, 0 (far, muffled) to 1 (near, open), at `t` seconds of the two bars. */
export const approach = (t) => Math.min(1, Math.max(0, t / TWO_BARS)) ** 1.6;

/**
 * The intro's strokes, as { at, vel, hand }: bar A soft (a stroke on 1, a flam on 3, a five-stroke roll from 3& into 4, taps);
 * bar B a flam accent on 1, then a closed roll from beat 2 rising to the cut. `cut` is where it stops dead.
 */
export function introStrokes({ cut = TWO_BARS, seed = 0x736e6172 /* "snar" */ } = {}) {
  const rand = seeded(seed);
  const s = SIXTEENTH;
  const a = 0;
  const b = BAR;
  const strokes = [
    { at: a, vel: 0.5, hand: 0 }, // a plain stroke: a flam's grace note would fall before the file starts
    { at: a + 3 * s, vel: 0.2, hand: 1 },
    { at: a + BEAT, vel: 0.32, hand: 0 },
    { at: a + BEAT + 2 * s, vel: 0.18, hand: 1 },
    ...flam(a + 2 * BEAT, 0.52),
    ...fiveStroke(a + 2 * BEAT + 2 * s, s / 2, 0.3, 0.58),
    { at: a + 3 * BEAT + 2 * s, vel: 0.28, hand: 1 },
    { at: a + 3 * BEAT + 3 * s, vel: 0.2, hand: 0 },
    ...flam(b, 0.7),
    { at: b + 2 * s, vel: 0.38, hand: 1 },
    { at: b + 3 * s, vel: 0.24, hand: 0 },
    // The roll: from pianissimo on beat 2 to fortissimo at the cut, slowly at first, then all at once.
    ...buzzRoll(b + BEAT, cut, (x) => 0.16 + 0.84 * x ** 1.8, { rand })
  ];
  return strokes.filter((st) => st.at < cut).sort((x, y) => x.at - y.at);
}

/** The quiet pattern for under the song's first two bars: far and muffled, flams on 1 and 3, taps between, no roll. */
export function underlayStrokes() {
  const s = SIXTEENTH;
  const out = [];
  for (const bar of [0, BAR]) {
    out.push(...(bar === 0 ? [{ at: 0, vel: 0.4, hand: 0 }] : flam(bar, 0.4)), { at: bar + BEAT, vel: 0.24, hand: 0 }, { at: bar + BEAT + 2 * s, vel: 0.14, hand: 1 });
    out.push(...flam(bar + 2 * BEAT, 0.4), { at: bar + 3 * BEAT, vel: 0.24, hand: 0 }, { at: bar + 3 * BEAT + 2 * s, vel: 0.16, hand: 1 });
  }
  return out.sort((x, y) => x.at - y.at);
}

/**
 * Renders strokes to stereo floats of `seconds`: each stroke between a far, muffled drum and a near, open one by
 * `place(t)` (0..1), the far one darker, quieter and wetter; then the parade ground's echo; then everything after
 * `cut` silenced (with a 3 ms fade, so the cut is dead but never a click).
 */
export function renderStrokes(strokes, { seconds = TWO_BARS, cut = Infinity, place = approach, seed = 0x6472756d, sr = SR } = {}) {
  const n = Math.round(seconds * sr);
  const rand = seeded(seed);
  const dry = new Float32Array(n);
  const send = new Float32Array(n);
  for (const st of strokes) {
    const p = place(st.at);
    // From 7 dB down, far off, to full, near (14 dB left bar A some 30 dB under the roll: too faint to hear).
    const gain = 10 ** ((-7 + 7 * p) / 20);
    const muffle = 0.7 - 0.55 * p;
    const one = new Float32Array(Math.min(n, Math.round(0.6 * sr)));
    stroke(one, 0, { sr, vel: st.vel, muffle, hand: st.hand, gain, rand });
    const start = Math.round(st.at * sr);
    const wet = 0.55 - 0.4 * p;
    // The far drum loses its highs: a one-pole low-pass from about 2.5 kHz (far) to 14 kHz (near).
    const fc = 2500 * (14000 / 2500) ** p;
    const k = 1 - Math.exp((-2 * Math.PI * fc) / sr);
    let lp = 0;
    for (let i = 0; i < one.length && start + i < n; i++) {
      if (start + i < 0) continue;
      lp += k * (one[i] - lp);
      dry[start + i] += lp * (1 - wet * 0.5);
      send[start + i] += lp * wet;
    }
  }
  const [el, er] = cityEcho(send, { sr, t60: 1.6, predelay: 0.03, damp: 0.45 });
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const stop = Number.isFinite(cut) ? Math.round(cut * sr) : n;
  const fade = Math.round(0.003 * sr);
  for (let i = 0; i < n; i++) {
    const f = i >= stop ? 0 : stop - i < fade ? (stop - i) / fade : 1;
    left[i] = (dry[i] + el[i]) * f;
    right[i] = (dry[i] + er[i]) * f;
  }
  return [left, right];
}

/** The level all three files share: the intro's sample peak brought to -4 dBFS (the erhu's own peak is -4.6). */
export function levelFor([left, right], peakDb = -4) {
  let top = 0;
  for (let i = 0; i < left.length; i++) top = Math.max(top, Math.abs(left[i]), Math.abs(right[i]));
  return 10 ** (peakDb / 20) / Math.max(top, 1e-9);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const mixAt = args.indexOf("--mix");
  const mix = mixAt >= 0 ? args[mixAt + 1] : null;
  const dir = args.filter((_, i) => mixAt < 0 || (i !== mixAt && i !== mixAt + 1))[0];
  if (!dir) throw new Error("usage: snare-intro.mjs <out dir> [--mix <Heroes WAV>]");
  mkdirSync(dir, { recursive: true });

  const intro = renderStrokes(introStrokes(), { cut: TWO_BARS });
  const gain = levelFor(intro);
  const overlapCut = BAR + ERHU_IN;
  const overlap = renderStrokes(introStrokes({ cut: overlapCut }), { cut: overlapCut });
  // The underlay keeps its place far off and muffled, and fades over its last quarter second.
  const under = renderStrokes(underlayStrokes(), { place: () => 0.12 });
  const files = {
    "snare-intro-2bars.wav": stereoWav24(intro, { gain }),
    "snare-intro-overlap.wav": stereoWav24(overlap, { gain }),
    "snare-underlay-2bars.wav": stereoWav24(under, { gain: gain * 0.6, fadeMs: 250 })
  };
  for (const [name, wav] of Object.entries(files)) {
    writeFileSync(path.join(dir, name), wav);
    console.log(`wrote ${path.join(dir, name)}: ${((wav.length - 44) / 6 / SR).toFixed(4)} s`);
  }

  if (mix) {
    const ffmpegDir = process.env.BI_FFMPEG_DIR ?? path.join(process.env.USERPROFILE ?? "", "tools", "ffmpeg-master-latest-win64-gpl", "bin");
    const ffmpeg = path.join(ffmpegDir, process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
    const run = (a) => execFileSync(ffmpeg, ["-v", "error", "-y", ...a], { stdio: "inherit" });
    // As briefed: the intro, then the whole mix, sample for sample.
    run(["-i", path.join(dir, "snare-intro-2bars.wav"), "-i", mix, "-filter_complex", "[0:a][1:a]concat=n=2:v=0:a=1[a]", "-map", "[a]", "-c:a", "pcm_s24le", "-ar", String(SR), "-bitexact", path.join(dir, "heroes-with-snare-intro.wav")]);
    // The overlap: the mix one bar in, under the snare's bar B; nothing rescaled.
    const delayMs = (BAR * 1000).toFixed(3);
    run(["-i", path.join(dir, "snare-intro-overlap.wav"), "-i", mix, "-filter_complex", `[1:a]adelay=delays=${delayMs}:all=1[m];[0:a][m]amix=inputs=2:duration=longest:normalize=0[a]`, "-map", "[a]", "-c:a", "pcm_s24le", "-ar", String(SR), "-bitexact", path.join(dir, "heroes-with-snare-intro-overlap.wav")]);
    console.log(`wrote the two joined tracks into ${dir}`);
  }
}
