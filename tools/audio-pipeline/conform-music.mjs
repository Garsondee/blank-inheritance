#!/usr/bin/env node
/**
 * Conform: a rubberband copy of one set's own stems at another set's tempo and key, for "two themes meet"
 * (design/dynamic-music.md; plan build-order step 8's own "meetings"). Reads the real source files in
 * `audio/in-tray/music/modular_music/` directly — never the already-lossy encoded Opus — the same choice
 * encode-music.mjs makes.
 *
 *   node tools/audio-pipeline/conform-music.mjs            conform every authored pair that needs it
 *   node tools/audio-pipeline/conform-music.mjs --propose  just (re)write conform-proposed.json and exit
 *   node tools/audio-pipeline/conform-music.mjs --force    re-conform even if the output already looks current
 *
 * Always rewrites (GENERATED, never hand-edited, same split as data/audio/{library,review}.json):
 *   data/audio/music/conform-proposed.json   every pair close enough to be worth conforming, nearest first
 *
 * With pairs actually named, also writes:
 *   audio/library/music/<from>-as-<to>/<stem>.ogg   the retimed stems (gitignored, served exactly as the rest of
 *                                                    audio/library/ already is — no new upload code needed)
 *   data/audio/music/conformed.json                 which stem landed where, for foundry/music-engine.mjs to read
 *
 * Which pairs actually matter to the story is Ingram's own call, in data/audio/music/conform-pairs.json — a file
 * this tool never writes and, until she has named something there, never needs to exist at all.
 */

import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { canConform, conformStemPlan, planConformPair } from "./core/conform-plan.mjs";
import { barsFromDuration } from "./core/music-sets.mjs";
import { conformFile, ensureRubberband, locateFfmpeg, probeFile } from "./adapters/ffmpeg.mjs";
import { mapLimit, writeJson } from "./adapters/files.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(here, "..", "..");
const MODULAR_DIR = path.join(REPO_ROOT, "audio", "in-tray", "music", "modular_music");
const MUSIC_DATA_DIR = path.join(REPO_ROOT, "data", "audio", "music");
const ANALYSIS_JSON = path.join(MUSIC_DATA_DIR, "analysis.json");
const PAIRS_JSON = path.join(MUSIC_DATA_DIR, "conform-pairs.json");
const PROPOSED_JSON = path.join(MUSIC_DATA_DIR, "conform-proposed.json");
const CONFORMED_JSON = path.join(MUSIC_DATA_DIR, "conformed.json");
const LIBRARY_DIR = path.join(REPO_ROOT, "audio", "library", "music");

function parseArgs(argv) {
  const opts = { force: false, proposeOnly: false };
  for (const a of argv) {
    if (a === "--force") opts.force = true;
    else if (a === "--propose") opts.proposeOnly = true;
  }
  return opts;
}

/** Every pair analysis.json's own compatibility matrix already found (the LOOSER 8%/4-semitone threshold), re-checked against canConform's own tighter default and sorted nearest-first by how much of each tolerance it actually uses. */
function proposeConformPairs(analysis) {
  const bySlug = new Map(analysis.sets.map((s) => [s.slug, s]));
  const pairs = [];
  for (const { a, b } of analysis.compatibility ?? []) {
    const setA = bySlug.get(a);
    const setB = bySlug.get(b);
    if (!setA || !setB) continue;
    const check = canConform(setA, setB);
    if (check.ok) pairs.push({ a, b, tempoRatio: check.tempoRatio, semitones: check.semitones });
  }
  pairs.sort((x, y) => x.tempoRatio / 0.04 + x.semitones / 2 - (y.tempoRatio / 0.04 + y.semitones / 2));
  return pairs;
}

async function main() {
  const { force, proposeOnly } = parseArgs(process.argv.slice(2));
  if (!existsSync(ANALYSIS_JSON)) { console.error(`No ${path.relative(REPO_ROOT, ANALYSIS_JSON)} — run analyse-music.mjs first.`); process.exitCode = 1; return; }
  const analysis = JSON.parse(readFileSync(ANALYSIS_JSON, "utf8"));

  const proposed = proposeConformPairs(analysis);
  mkdirSync(MUSIC_DATA_DIR, { recursive: true });
  writeJson(PROPOSED_JSON, {
    $schema: "../../schema/audio-music-conform-proposed.schema.json",
    generated: new Date().toISOString(),
    note: "A PROPOSAL, not a decision. Which of these pairs actually matter to the story goes in data/audio/music/conform-pairs.json, once Ingram has heard them meet in the Music Lab.",
    pairs: proposed
  });
  console.log(`${proposed.length} pair(s) close enough to conform — wrote ${path.relative(REPO_ROOT, PROPOSED_JSON)}`);
  if (proposeOnly) return;

  if (!existsSync(PAIRS_JSON)) {
    console.log(`No ${path.relative(REPO_ROOT, PAIRS_JSON)} yet — nothing named to actually conform. See conform-proposed.json for candidates.`);
    return;
  }
  const named = JSON.parse(readFileSync(PAIRS_JSON, "utf8"));
  if (!Array.isArray(named.pairs) || !named.pairs.length) { console.log("conform-pairs.json names no pairs — nothing to do."); return; }

  const tools = await locateFfmpeg();
  await ensureRubberband(tools);
  const bySlug = new Map(analysis.sets.map((s) => [s.slug, s]));
  const problems = [];
  const conformed = { generated: new Date().toISOString(), source: "audio/in-tray/music/modular_music/ (never modified)", pairs: {} };
  let built = 0;
  let skipped = 0;

  for (const { a, b } of named.pairs) {
    const setA = bySlug.get(a);
    const setB = bySlug.get(b);
    if (!setA || !setB) { problems.push(`conform-pairs.json names "${a}"/"${b}", but analysis.json has no set by that slug`); continue; }

    for (const direction of planConformPair(setA, setB)) {
      if (!direction.ok) { problems.push(`${direction.fromSlug} -> ${direction.toSlug}: ${direction.reason}`); continue; }
      const key = `${direction.fromSlug}>>:${direction.toSlug}`;
      const outDir = path.join(LIBRARY_DIR, `${direction.fromSlug}-as-${direction.toSlug}`);
      mkdirSync(outDir, { recursive: true });
      const entries = {};
      await mapLimit(direction.stems, 4, async (stem) => {
        const plan = conformStemPlan(direction, stem);
        const outPath = path.join(outDir, `${stem.fileName.replace(/\.[^.]+$/, "")}.ogg`);
        const inPath = path.join(MODULAR_DIR, stem.fileName);
        entries[stem.fileName] = { id: plan.id, path: `music/${direction.fromSlug}-as-${direction.toSlug}/${path.basename(outPath)}`, bars: stem.bars };
        if (!force && existsSync(outPath) && existsSync(inPath) && statSync(outPath).mtimeMs >= statSync(inPath).mtimeMs) { skipped++; return; }
        await conformFile(tools, plan, inPath, outPath);
        const probe = await probeFile(tools, outPath);
        const confirmed = barsFromDuration(probe.durationSec, direction.toBpm);
        if (!confirmed || confirmed.bars !== stem.bars) {
          problems.push(`${plan.id}: retimed to ${probe.durationSec}s, which is not ${stem.bars} round bars at ${direction.toBpm} BPM`);
        }
        built++;
      });
      conformed.pairs[key] = {
        fromSlug: direction.fromSlug, toSlug: direction.toSlug,
        fromBpm: direction.fromBpm, toBpm: direction.toBpm,
        tempoRatio: direction.tempoRatio, semitones: direction.semitones,
        stems: entries
      };
      console.log(`${direction.fromSlug} -> ${direction.toSlug}: ${Object.keys(entries).length} stem(s)`);
    }
  }

  writeJson(CONFORMED_JSON, { $schema: "../../schema/audio-music-conformed.schema.json", ...conformed });
  console.log(`built ${built}, skipped ${skipped} (already current) — wrote ${path.relative(REPO_ROOT, CONFORMED_JSON)}`);
  if (problems.length) {
    console.log(`\n${problems.length} problem(s):`);
    for (const p of problems) console.log(`  - ${p}`);
  }
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
