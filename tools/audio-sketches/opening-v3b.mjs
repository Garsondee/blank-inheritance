// The opening titles' sound, v3b (24 November 2026): v3's shape and timing exactly (opening-v3.mjs), played on a
// drum that sounds recorded (drum.mjs). Ingram, on v3's snare: "Bet you could make the snare less artificial sounds
// with reverb and maybe you have other ideas how to make it a little more real sounding?"
//
// What changes from v3: one ringing head struck again and again instead of separate strokes laid over each other;
// the stick's contact and where it lands shaping each stroke; wires that rattle with the head; a parade ground's
// reflections, a diffused tail, and air between the strokes; a microphone's compression and a tape's saturation; a
// player's hands (strokes a few ms early or late, a little louder or softer), and roll bounces that quicken. What
// does not: the first accent at 1.6 s, every march stroke and the march's downbeats are where v3 put them, to the
// sample, so the picture's cuts still land; the siren and the hiss are v3's.
//
//   node tools/audio-sketches/opening-v3b.mjs <out dir> [--mix <the Heroes WAV>]
//
// Writes opening-v3b-snare.wav, opening-v3b-strokes.json, and with --mix heroes-v3b.wav (with v3's siren and hiss).
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { humanise, parade, renderDrum } from "./drum.mjs";
import { ACCENT, HISS_SECONDS, MIX_FRAMES, SIREN_SECONDS, SNARE_SECONDS, loudestAt, peakTo, rmsTo, strokeMap, v3Fade, v3Place, v3Strokes } from "./opening-v3.mjs";
import { distantSiren, tapeHiss } from "./siren.mjs";
import { stereoWav24 } from "./snare.mjs";
import { SR } from "./snare-intro.mjs";

/**
 * The snare's peak in the mix: 6 dB under v3's -4 dBFS. Ingram, hearing v3b: "Also make it less loud in the mix please"
 * (24 November 2026). The march under the erhu falls with it, to peaks about the erhu's own average level.
 */
export const SNARE_PEAK_DB = -10;

/** v3's strokes in a player's hands: the first accent and every march stroke exact, the rest a few ms either way. */
export function v3bStrokes() {
  const strokes = v3Strokes({ rollShrink: 0.85 }).map((s) => (s.march || s.at === ACCENT ? { ...s, exact: true } : s));
  return humanise(strokes, { ms: 4 });
}

/** The outdoor air: none in the pre-roll (the tape hiss is there), in with the first stroke, out with the march. */
export const v3bAir = (t) => (t < ACCENT - 0.1 ? 0 : Math.min(1, (t - (ACCENT - 0.1)) / 0.2)) * v3Fade(t);

/** The v3b snare stem, stereo floats from 0 s. */
export function renderSnareV3b({ seconds = SNARE_SECONDS, sr = SR } = {}) {
  const n = Math.round(seconds * sr);
  const dry = renderDrum(v3bStrokes(), n, { sr, muffle: (t) => 0.7 - 0.55 * v3Place(t) });
  const [l, r] = parade(dry, { sr, far: (t) => (1 - v3Place(t)) * 1.1, air: v3bAir });
  for (let i = 0; i < n; i++) {
    const f = v3Fade(i / sr);
    l[i] *= f;
    r[i] *= f;
  }
  return [l, r];
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const mixAt = args.indexOf("--mix");
  const mix = mixAt >= 0 ? args[mixAt + 1] : null;
  const dir = args.filter((_, i) => mixAt < 0 || (i !== mixAt && i !== mixAt + 1))[0];
  if (!dir) throw new Error("usage: opening-v3b.mjs <out dir> [--mix <Heroes WAV>]");
  mkdirSync(dir, { recursive: true });

  const snare = peakTo(renderSnareV3b(), SNARE_PEAK_DB);
  const sirenCh = peakTo(distantSiren({ seconds: SIREN_SECONDS, sr: SR }), -24);
  const hiss = rmsTo(tapeHiss({ seconds: HISS_SECONDS, sr: SR }), -50);
  writeFileSync(path.join(dir, "opening-v3b-snare.wav"), stereoWav24(snare));
  const map = strokeMap(v3bStrokes(), { sirenPeak: loudestAt(sirenCh) });
  map.about = "Opening titles v3b (bi-aw6): v3's timing on a drum that sounds recorded; the first accent and every march stroke exactly where v3 had them. Track times in seconds at 44.1 kHz; all files start at 0.";
  writeFileSync(path.join(dir, "opening-v3b-strokes.json"), JSON.stringify(map, null, 1) + "\n");
  console.log(`wrote opening-v3b-snare.wav and opening-v3b-strokes.json (${map.strokes.length} strokes) into ${dir}`);

  if (mix) {
    // The siren and hiss go in only for the mix, through a scratch folder: v3's own stems are the ones to use.
    const scratch = mkdtempSync(path.join(os.tmpdir(), "bi-v3b-"));
    const tmp = [["siren", sirenCh], ["hiss", hiss]].map(([name, ch]) => {
      const p = path.join(scratch, `${name}.wav`);
      writeFileSync(p, stereoWav24(ch));
      return p;
    });
    const ffmpegDir = process.env.BI_FFMPEG_DIR ?? path.join(process.env.USERPROFILE ?? "", "tools", "ffmpeg-master-latest-win64-gpl", "bin");
    const ffmpeg = path.join(ffmpegDir, process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
    const graph = `[0:a]adelay=delays=${MIX_FRAMES}S:all=1[m];[m][1:a][2:a][3:a]amix=inputs=4:duration=first:normalize=0[a]`;
    const inputs = [mix, path.join(dir, "opening-v3b-snare.wav"), ...tmp].flatMap((s) => ["-i", s]);
    execFileSync(ffmpeg, ["-v", "error", "-y", ...inputs, "-filter_complex", graph, "-map", "[a]", "-c:a", "pcm_s24le", "-ar", String(SR), "-bitexact", path.join(dir, "heroes-v3b.wav")], { stdio: "inherit" });
    rmSync(scratch, { recursive: true, force: true });
    console.log(`wrote ${path.join(dir, "heroes-v3b.wav")}`);
  }
}
