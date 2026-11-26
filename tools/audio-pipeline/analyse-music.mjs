#!/usr/bin/env node
/**
 * The dynamic-music analyser (design/dynamic-music.md; plan build-order step
 * 1): reads `audio/in-tray/music/modular_music/` — never modifying it — and
 * turns 270 loose files into 18 sets of stems, each with a confirmed bar
 * count, a measured loudness and one proposed gain for the whole set.
 *
 *   node tools/audio-pipeline/analyse-music.mjs
 *   node tools/audio-pipeline/analyse-music.mjs --jobs 4
 *
 * Writes (both GENERATED — rewritten whole on every run, never hand-edited,
 * same split as data/audio/{library,review}.json):
 *   data/audio/music/analysis.json        every set, every stem, measured
 *   data/audio/music/proposed/<set>.json  a proposed six-step ladder per set
 *
 * Ingram's own decisions (which proposal to keep, the real moods and themes)
 * go in data/audio/music/sets/<set>.json, which this tool never writes and
 * never reads — a later step (the Music Lab) is where she records them.
 *
 * Deliberately not built here: real chroma-based section fitting and a
 * harmonic/rhythmic compatibility matrix (see music-sets.mjs's own note on
 * `compatibilityScore`). What IS here — bar-count confirmation, per-set
 * gain, and a tempo/key proximity score — is honest about being exactly
 * that and no more.
 */

import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { planGain } from "../../module/blank-inheritance/scripts/core/audio-library.mjs";
import { MUSIC_STEPS } from "../../module/blank-inheritance/scripts/core/music-transport.mjs";
import { barsFromDuration, compatibilityScore, groupStems, referenceStemFor } from "./core/music-sets.mjs";
import { analyseFile, locateFfmpeg, probeFile } from "./adapters/ffmpeg.mjs";
import { listAudioFiles, mapLimit, writeJson } from "./adapters/files.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(here, "..", "..");
const MODULAR_DIR = path.join(REPO_ROOT, "audio", "in-tray", "music", "modular_music");
const ANALYSIS_JSON = path.join(REPO_ROOT, "data", "audio", "music", "analysis.json");
const PROPOSED_DIR = path.join(REPO_ROOT, "data", "audio", "music", "proposed");

function parseArgs(argv) {
  const opts = { jobs: Math.max(2, Math.min(8, Math.floor(os.cpus().length / 2))) };
  for (let i = 0; i < argv.length; i++) if (argv[i] === "--jobs") opts.jobs = Math.max(1, Number(argv[++i]) || opts.jobs);
  return opts;
}

/**
 * The six-step ladder (Hush, Hint, Undercurrent, Tension, Drive, Full — her
 * call, 2026-10-24) a stem is PROPOSED to enter at, by what role it plays.
 * Pads, sustained bass and drones can sit under conversation from the start;
 * drums, leads and full-mix sections are what makes the top steps loud and
 * busy. This is a starting point for her ear, not a decision — see the
 * header's note on data/audio/music/sets/.
 * The six step names themselves live in the module's own
 * core/music-transport.mjs, the single source every dynamic-music file
 * reads rather than restating.
 */
function proposeStep(stem) {
  const role = stem.role;
  if (stem.isFullMix || stem.isSongstarter) return "full";
  if (/\b(drum|perc|808)\b/.test(role)) return "drive";
  if (/\b(vocal|choir|soprano|lead)\b/.test(role)) return "drive";
  if (/\b(bass|pad|drone|sustain)\b/.test(role)) return "hush";
  if (/\b(chord|rhythm|pluck|arp)\b/.test(role)) return "undercurrent";
  return "tension";
}

async function main() {
  const { jobs } = parseArgs(process.argv.slice(2));
  if (!existsSync(MODULAR_DIR)) {
    console.error(`No modular music found at ${MODULAR_DIR}`);
    process.exitCode = 1;
    return;
  }
  const tools = await locateFfmpeg();
  const files = listAudioFiles(MODULAR_DIR).filter((f) => !f.relPath.includes("/"));
  const sets = groupStems(files.map((f) => f.relPath));
  console.log(`${files.length} files, ${sets.length} sets`);

  const byFile = new Map(files.map((f) => [f.relPath, f]));
  const measured = new Map(); // fileName -> { probe, analysis }
  let done = 0;
  await mapLimit(files, jobs, async (f) => {
    const probe = await probeFile(tools, f.full);
    const analysis = await analyseFile(tools, f.full, probe.durationSec);
    measured.set(f.relPath, { probe, analysis });
    done += 1;
    if (done % 20 === 0 || done === files.length) console.log(`  measured ${done}/${files.length}`);
  });

  const setDocs = [];
  const problems = [];
  for (const set of sets) {
    const stemDocs = [];
    for (const stem of set.stems) {
      const m = measured.get(stem.fileName);
      const file = byFile.get(stem.fileName);
      const bars = m ? barsFromDuration(m.probe.durationSec, set.bpm) : null;
      // A one-shot or a full, composed arrangement is never meant to loop on a bar
      // boundary, so a missing bar count there is correct, not a finding — only a
      // stem actually named as a loop is worth flagging for a human's eye.
      if (m && !bars && !stem.isOneShot && !stem.isFullMix) problems.push(`${stem.fileName}: ${m.probe.durationSec}s is not a round bar count at ${set.bpm} BPM`);
      stemDocs.push({
        fileName: stem.fileName,
        role: stem.role,
        section: stem.section,
        isSongstarter: stem.isSongstarter,
        isOneShot: stem.isOneShot,
        isFullMix: stem.isFullMix,
        variant: stem.variant,
        durationSec: m?.probe?.durationSec ?? null,
        bars: bars?.bars ?? null,
        barDeltaSec: bars?.deltaSec ?? null,
        integratedLufs: m?.analysis?.integratedLufs ?? null,
        truePeakDbtp: m?.analysis?.truePeakDbtp ?? null,
        sizeBytes: file?.size ?? null
      });
    }
    const loudnessOf = (stem) => measured.get(stem.fileName)?.analysis?.integratedLufs;
    const reference = referenceStemFor(set.stems, loudnessOf);
    const refMeasured = reference ? measured.get(reference.fileName) : null;
    const gain = refMeasured
      ? planGain({ kind: "stem", analysis: refMeasured.analysis, durationSec: refMeasured.probe.durationSec })
      : { targetLufs: -18, measuredLufs: null, basis: null, gainDb: 0, limitDb: null, shortfallDb: null, silent: true };
    if (!reference) problems.push(`${set.slug}: no stem could be measured to set its gain`);

    setDocs.push({
      slug: set.slug,
      title: set.title,
      pack: set.pack,
      bpm: set.bpm,
      key: set.key,
      stemCount: set.stems.length,
      referenceStem: reference?.fileName ?? null,
      gain,
      stems: stemDocs
    });
  }

  const compatibility = [];
  for (let i = 0; i < setDocs.length; i++) {
    for (let j = i + 1; j < setDocs.length; j++) {
      const score = compatibilityScore(setDocs[i], setDocs[j]);
      if (score > 0) compatibility.push({ a: setDocs[i].slug, b: setDocs[j].slug, score });
    }
  }
  compatibility.sort((a, b) => b.score - a.score);

  mkdirSync(path.dirname(ANALYSIS_JSON), { recursive: true });
  writeJson(ANALYSIS_JSON, {
    $schema: "../../schema/audio-music-analysis.schema.json",
    generated: new Date().toISOString(),
    source: "audio/in-tray/music/modular_music/ (never modified)",
    setCount: setDocs.length,
    fileCount: files.length,
    sets: setDocs,
    compatibility,
    problems
  });
  console.log(`wrote ${path.relative(REPO_ROOT, ANALYSIS_JSON)}`);

  mkdirSync(PROPOSED_DIR, { recursive: true });
  // A set's slug changes when its title resolves differently on a later run
  // (a grouping fix, a renamed pack) — the file from its old slug is never
  // just left behind to confuse a later read, the same discipline every
  // other generator in this repo follows for its own output.
  const keepNames = new Set(setDocs.map((s) => `${s.slug}.json`));
  for (const existing of readdirSync(PROPOSED_DIR)) {
    if (existing.endsWith(".json") && !keepNames.has(existing)) rmSync(path.join(PROPOSED_DIR, existing));
  }
  for (const set of setDocs) {
    const ladder = {};
    for (const stepName of MUSIC_STEPS) ladder[stepName] = [];
    for (const stem of set.stems) ladder[proposeStep(stem)].push(stem.fileName);
    writeJson(path.join(PROPOSED_DIR, `${set.slug}.json`), {
      $schema: "../../../schema/audio-music-proposed.schema.json",
      slug: set.slug,
      title: set.title,
      generated: new Date().toISOString(),
      note: "A PROPOSAL, not a decision (attic/ideas/entries/asset-review-pipeline.json's own doctrine). Ingram's real moods, ladders and themes go in data/audio/music/sets/ once she has heard them in the Music Lab.",
      moods: { default: ladder },
      steps: MUSIC_STEPS
    });
  }
  console.log(`wrote ${setDocs.length} proposed ladders to ${path.relative(REPO_ROOT, PROPOSED_DIR)}/`);

  if (problems.length) {
    console.log(`\n${problems.length} problem(s):`);
    for (const p of problems) console.log(`  - ${p}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
