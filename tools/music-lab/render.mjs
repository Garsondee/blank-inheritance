#!/usr/bin/env node
/**
 * The Music Lab's offline renderer (design/dynamic-music.md; plan build-order step 5): renders a case study — a
 * named script of mood/step/cast keyframes against one real modular-music set — to a real WAV file, from the exact
 * same pure core the browser engine will eventually use (core/timeline.mjs's targetMix(), core/mix-pcm.mjs's sample-
 * accurate loop placement). Nothing here is a stand-in for the real engine's logic; it is the real engine's logic,
 * run once, offline, against real decoded audio, so the result can be listened to and measured rather than taken on
 * faith.
 *
 *   node tools/music-lab/render.mjs                       renders every case study below
 *   node tools/music-lab/render.mjs the-dragon-slider      renders just one, by id
 *
 * Reads: data/audio/music/analysis.json (the real measured sets) and
 * audio/in-tray/music/modular_music/ (never modified — only ever decoded, never written to).
 * Writes: tools/music-lab/renders/<id>.wav (gitignored, like every other derived audio render).
 */

import { execFile, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { analyseFile, locateFfmpeg } from "../audio-pipeline/adapters/ffmpeg.mjs";
import { compileGainTimeline } from "./core/timeline.mjs";
import { mixStems, peakOf } from "./core/mix-pcm.mjs";

const execFileAsync = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(here, "..", "..");
const MODULAR_DIR = path.join(REPO_ROOT, "audio", "in-tray", "music", "modular_music");
const ANALYSIS_JSON = path.join(REPO_ROOT, "data", "audio", "music", "analysis.json");
const OUT_DIR = path.join(here, "renders");
const SAMPLE_RATE = 48000;
const CHANNELS = 2;

/**
 * The first case study: The Dragon, stepping Hush through Full across six 4-bar (11.034s) holds. The auto-proposed
 * ladder (data/audio/music/proposed/dbm-tc-87-the-dragon.json) crowds almost every melodic stem into one step at
 * once, which makes an honest demo of the heuristic but a poor demo of the SLIDER — so this one hand-picks a ladder
 * that actually builds, instrument by instrument. This is an EXAMPLE casting, exactly as design/dynamic-music.md
 * says a case study's casting is: Ingram reassigns the real one in the Lab, not here.
 */
const SLIDER_LADDER = {
  hush: ["DBM_TC_87_Bass_Loop_The_Dragon_Gmin.wav"],
  hint: ["DBM_TC_87_Piano_Loop_Riff_The_Dragon_Gmin.wav"],
  undercurrent: ["DBM_TC_87_Guitar_Loop_The_Dragon_Gmin.wav", "DBM_TC_87_Guzheng_Loop_The_Dragon_Gmin.wav"],
  tension: ["DBM_TC_87_Piano_Loop_Melody_The_Dragon_Gmin.wav", "DBM_TC_87_Brass_Loop_Chords_The_Dragon_Gmin.wav"],
  drive: ["DBM_TC_87_Drum_Loop_The_Dragon.wav", "DBM_TC_87_Brass_Loop_Melody_The_Dragon_Gmin.wav"],
  full: ["DBM_TC_87_Flute_Loop_The_Dragon_Gmin.wav", "DBM_TC_87_Piano_Loop_Main_The_Dragon_Gmin.wav"]
};
const STEP_NAMES = Object.keys(SLIDER_LADDER);
const HOLD_BARS = 4;

/**
 * The second case study: one organisation, three people. The Dragon's bed (bass, drums) is unowned and plays
 * throughout at a constant step; three instruments stand for three members, each owned by a card id, entering one
 * at a time as that card is published to the stage — step never changes here, presence does, which is the point:
 * this exercises targetMix()'s ownership gate and the held-card boost, not the mood ladder.
 */
const ORG_BED = ["DBM_TC_87_Bass_Loop_The_Dragon_Gmin.wav", "DBM_TC_87_Drum_Loop_The_Dragon.wav"];
const ORG_VOICES = Object.freeze({
  "card-guzheng": "DBM_TC_87_Guzheng_Loop_The_Dragon_Gmin.wav",
  "card-brass": "DBM_TC_87_Brass_Loop_Melody_The_Dragon_Gmin.wav",
  "card-flute": "DBM_TC_87_Flute_Loop_The_Dragon_Gmin.wav"
});
const ORG_HOLD_BARS = 8;

const CASE_STUDIES = {
  "the-dragon-slider": {
    setSlug: "dbm-tc-87-the-dragon",
    title: "The Dragon — the slider, bottom to top",
    build(setAnalysis) {
      const bpm = setAnalysis.bpm;
      const barSec = (4 * 60) / bpm;
      const holdSec = HOLD_BARS * barSec;
      const keyframes = STEP_NAMES.map((step, i) => ({ at: i * holdSec, mood: "default", step }));
      const durationSec = STEP_NAMES.length * holdSec;
      const setDef = { bpm, stems: setAnalysis.stems.filter((s) => Number.isFinite(s.bars)), moods: { default: SLIDER_LADDER } };
      return { setDef, keyframes, durationSec };
    }
  },
  "the-dragon-organisation": {
    setSlug: "dbm-tc-87-the-dragon",
    title: "The Dragon — one organisation, three people",
    build(setAnalysis) {
      const bpm = setAnalysis.bpm;
      const barSec = (4 * 60) / bpm;
      const holdSec = ORG_HOLD_BARS * barSec;
      const voiceFiles = Object.values(ORG_VOICES);
      const everyone = [...ORG_BED, ...voiceFiles];
      // one ladder, "hush" alone: the bed and all three voices are always IN the step; presence/ownership below is
      // what actually turns a voice on or off, and the slider never moves for this case study.
      const ladder = { hush: everyone, hint: [], undercurrent: [], tension: [], drive: [], full: [] };
      const keyframes = [
        { at: 0, mood: "default", step: "hush", present: [] },
        { at: holdSec, mood: "default", step: "hush", present: ["card-guzheng"] },
        { at: holdSec * 2, mood: "default", step: "hush", present: ["card-guzheng", "card-brass"] },
        { at: holdSec * 3, mood: "default", step: "hush", present: ["card-guzheng", "card-brass", "card-flute"], held: "card-guzheng" },
        { at: holdSec * 4, mood: "default", step: "hush", present: ["card-guzheng", "card-brass", "card-flute"] }
      ];
      const durationSec = holdSec * 5;
      const ownership = Object.fromEntries(Object.entries(ORG_VOICES).map(([cardId, fileName]) => [fileName, cardId]));
      const setDef = { bpm, stems: setAnalysis.stems.filter((s) => everyone.includes(s.fileName)), moods: { default: ladder } };
      return { setDef, keyframes, durationSec, ownership };
    }
  }
};

async function decodePcm(tools, file) {
  const { stdout } = await execFileAsync(
    tools.ffmpeg,
    ["-hide_banner", "-nostats", "-v", "error", "-i", file, "-ar", String(SAMPLE_RATE), "-ac", String(CHANNELS), "-f", "f32le", "-"],
    { windowsHide: true, maxBuffer: 256 * 1024 * 1024, encoding: "buffer" }
  );
  // a Buffer's bytes, reinterpreted as float32 — copy into a fresh, aligned Float32Array rather than viewing the
  // Buffer's own backing store, which is not guaranteed 4-byte aligned
  const floats = new Float32Array(stdout.length / 4);
  for (let i = 0; i < floats.length; i++) floats[i] = stdout.readFloatLE(i * 4);
  return floats;
}

/**
 * Pipe a Float32Array of interleaved PCM into ffmpeg's stdin and have it mux/encode the result to `outPath`, through
 * the SAME lookahead limiter encode-plan.mjs's own pipeline reaches for (`alimiter`) rather than a hand-rolled one —
 * summing a demo ladder's worth of individually pre-balanced stems at unity gain routinely overshoots 0dBFS (found
 * rendering this very case study: a naive hard clamp left audible digital clipping), which is exactly the overload a
 * real session already relies on Foundry's own limiter chain (foundry/audio-engine.mjs) to catch gracefully.
 */
function writeViaFfmpeg(tools, pcm, outPath) {
  return new Promise((resolve, reject) => {
    const limiter = "alimiter=limit=0.891:attack=5:release=60:level=false:latency=true"; // ~-1dBFS ceiling
    const args = ["-hide_banner", "-nostats", "-y", "-f", "f32le", "-ar", String(SAMPLE_RATE), "-ac", String(CHANNELS), "-i", "-", "-af", limiter, "-c:a", "pcm_s16le", outPath];
    const child = spawn(tools.ffmpeg, args, { windowsHide: true, stdio: ["pipe", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (d) => { stderr += d; });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg mux failed (exit ${code}):\n${stderr}`))));
    const buf = Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength);
    child.stdin.write(buf);
    child.stdin.end();
  });
}

async function renderOne(id, def, tools, analysis) {
  const setAnalysis = analysis.sets.find((s) => s.slug === def.setSlug);
  if (!setAnalysis) throw new Error(`${id}: no set "${def.setSlug}" in analysis.json — run analyse-music.mjs first`);
  const { setDef, keyframes, durationSec, ownership = {} } = def.build(setAnalysis);
  const { gainTimeline } = compileGainTimeline(setDef, keyframes, durationSec, { ownership });

  console.log(`${id}: decoding ${setDef.stems.length} stems (${durationSec.toFixed(1)}s)...`);
  const stems = {};
  for (const stem of setDef.stems) {
    const file = path.join(MODULAR_DIR, stem.fileName);
    if (!existsSync(file)) { console.warn(`  missing: ${stem.fileName}`); continue; }
    stems[stem.fileName] = { pcm: await decodePcm(tools, file), bars: stem.bars, gainTimeline: gainTimeline[stem.fileName] };
  }

  const mixed = mixStems({ stems, setGain: Math.pow(10, (setAnalysis.gain?.gainDb ?? 0) / 20), bpm: setDef.bpm, sampleRate: SAMPLE_RATE, channels: CHANNELS, durationSec });
  const peak = peakOf(mixed);
  // the pre-limiter peak is informational only: summing a demo ladder's worth of individually pre-balanced stems at
  // the set's own unity gain routinely overshoots 0dBFS once several steps have stacked, same as any real session's
  // own overload — the limiter in writeViaFfmpeg() catches it musically, not a hard digital clip
  if (peak > 1) console.log(`  the raw mix peaked at ${peak.toFixed(3)} before the limiter (as expected once several steps have stacked)`);

  mkdirSync(OUT_DIR, { recursive: true });
  const outPath = path.join(OUT_DIR, `${id}.wav`);
  await writeViaFfmpeg(tools, mixed, outPath);
  const loudness = await analyseFile(tools, outPath, durationSec);
  console.log(`  wrote ${path.relative(REPO_ROOT, outPath)} — ${durationSec.toFixed(1)}s, true peak ${loudness.truePeakDbtp ?? "n/a"} dBTP, integrated ${loudness.integratedLufs ?? "n/a"} LUFS`);
  return outPath;
}

async function main() {
  const only = process.argv[2] || null;
  const tools = await locateFfmpeg();
  const analysis = JSON.parse(readFileSync(ANALYSIS_JSON, "utf8"));
  const ids = only ? [only] : Object.keys(CASE_STUDIES);
  for (const id of ids) {
    const def = CASE_STUDIES[id];
    if (!def) { console.error(`no case study "${id}" — known: ${Object.keys(CASE_STUDIES).join(", ")}`); process.exitCode = 1; continue; }
    console.log(def.title);
    await renderOne(id, def, tools, analysis);
  }
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
