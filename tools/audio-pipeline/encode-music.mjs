#!/usr/bin/env node
/**
 * Encode the modular-music stems analyse-music.mjs found into real, playable files: Ogg Opus, never trimmed or loop-
 * folded, every stem of a set at that set's own ONE shared gain (music-sets.mjs#referenceStemFor's own reasoning —
 * never a stem's own loudness). Deliberately a separate tool from the main audio-pipeline.mjs, the same choice step 1
 * made for analyse-music.mjs: a stem is not a library asset (no library.json entry, no review, no reservation, no
 * playlist) — it is consumed only by the dynamic-music engine (foundry/music-engine.mjs), which reads
 * data/audio/music/analysis.json directly for what each one is.
 *
 *   node tools/audio-pipeline/encode-music.mjs                 encode every set's stems that need it
 *   node tools/audio-pipeline/encode-music.mjs the-dragon       just one set, by slug
 *   node tools/audio-pipeline/encode-music.mjs --force          re-encode even if the output already looks current
 *
 * Writes audio/library/music/<slug>/<stem-id>.ogg (gitignored, same as every other processed audio) — uploaded by
 * the existing tools/audio-pipeline/upload.mjs exactly as the rest of audio/library/ already is: Foundry serves
 * anything under its data root, so blank-inheritance-audio/music/<slug>/<id>.ogg just works, no new upload code.
 * Also writes data/audio/music/encoded.json (GENERATED, rewritten whole every run): which stem encoded to which
 * served path, for foundry/music-engine.mjs to read rather than re-deriving ids from filenames client-side.
 */

import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { slugify } from "../../module/blank-inheritance/scripts/core/audio-library.mjs";
import { encodeFile, locateFfmpeg } from "./adapters/ffmpeg.mjs";
import { mapLimit, writeJson } from "./adapters/files.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(here, "..", "..");
const MODULAR_DIR = path.join(REPO_ROOT, "audio", "in-tray", "music", "modular_music");
const ANALYSIS_JSON = path.join(REPO_ROOT, "data", "audio", "music", "analysis.json");
const ENCODED_JSON = path.join(REPO_ROOT, "data", "audio", "music", "encoded.json");
const LIBRARY_DIR = path.join(REPO_ROOT, "audio", "library", "music");
const BITRATE_K = 160; // ENCODE_PROFILES.stem in encode-plan.mjs

/** A stem's served id: readable, stable, derived from its own role (never its gain or its set, which can change). */
const stemId = (fileName) => slugify(fileName.replace(/\.[^.]+$/, ""), 80);

function planFor(stem, setDoc) {
  return {
    id: `${setDoc.slug}/${stemId(stem.fileName)}`,
    kind: "stem",
    channels: 2,
    bitrateK: BITRATE_K,
    gainDb: setDoc.gain?.silent ? 0 : setDoc.gain.gainDb,
    limitDb: setDoc.gain?.limitDb ?? null,
    trim: null,
    loop: null
  };
}

function parseArgs(argv) {
  const opts = { only: null, force: false };
  for (const a of argv) {
    if (a === "--force") opts.force = true;
    else if (!a.startsWith("--")) opts.only = a;
  }
  return opts;
}

async function main() {
  const { only, force } = parseArgs(process.argv.slice(2));
  if (!existsSync(ANALYSIS_JSON)) { console.error(`No ${path.relative(REPO_ROOT, ANALYSIS_JSON)} — run analyse-music.mjs first.`); process.exitCode = 1; return; }
  const analysis = JSON.parse(readFileSync(ANALYSIS_JSON, "utf8"));
  const tools = await locateFfmpeg();
  mkdirSync(LIBRARY_DIR, { recursive: true });

  const encoded = { generated: new Date().toISOString(), source: "audio/in-tray/music/modular_music/ (never modified)", sets: {} };
  let built = 0;
  let skipped = 0;

  for (const setDoc of analysis.sets) {
    if (only && setDoc.slug !== only) continue;
    const outDir = path.join(LIBRARY_DIR, setDoc.slug);
    mkdirSync(outDir, { recursive: true });
    const loopStems = setDoc.stems.filter((s) => Number.isFinite(s.bars));
    const entries = {};
    await mapLimit(loopStems, 4, async (stem) => {
      const id = stemId(stem.fileName);
      const outPath = path.join(outDir, `${id}.ogg`);
      const inPath = path.join(MODULAR_DIR, stem.fileName);
      entries[stem.fileName] = { id, path: `music/${setDoc.slug}/${id}.ogg`, bars: stem.bars, role: stem.role };
      if (!force && existsSync(outPath) && statSync(outPath).mtimeMs >= statSync(inPath).mtimeMs) { skipped++; return; }
      // encodeFile -> ffmpegArgsFor only ever reads plan.trim/loop/channels/gainDb/limitDb/kind/bitrateK
      // (encode-plan.mjs), all supplied directly above: this never goes through planEncode()'s own per-file
      // loudness analysis, because a stem's gain is the SET's one shared gain, already computed by
      // analyse-music.mjs, never its own.
      const plan = planFor(stem, setDoc);
      await encodeFile(tools, plan, inPath, outPath);
      built++;
    });
    encoded.sets[setDoc.slug] = { bpm: setDoc.bpm, key: setDoc.key, stems: entries };
    console.log(`${setDoc.title}: ${Object.keys(entries).length} stems`);
  }

  writeJson(ENCODED_JSON, { $schema: "../../schema/audio-music-encoded.schema.json", ...encoded });
  console.log(`built ${built}, skipped ${skipped} (already current) — wrote ${path.relative(REPO_ROOT, ENCODED_JSON)}`);
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
