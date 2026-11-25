#!/usr/bin/env node
/**
 * The audio pipeline: intake -> analyse -> process -> verify -> upload.
 * See tools/audio-pipeline/README.md and design/audio-system.md §2.
 *
 *   node tools/audio-pipeline/audio-pipeline.mjs analyse [--only text] [--jobs N] [--dry-run]
 *   node tools/audio-pipeline/audio-pipeline.mjs process [--only text] [--jobs N] [--dry-run]
 *   node tools/audio-pipeline/audio-pipeline.mjs verify  [--only text] [--jobs N]
 *   node tools/audio-pipeline/audio-pipeline.mjs upload  [--dry-run]
 *   node tools/audio-pipeline/audio-pipeline.mjs status
 *
 * --sandbox <dir> (analyse, process, verify): write the library and its record into <dir> instead, so a sound can
 * be processed and verified exactly as it would ship without reaching the live server (the auto-sync ships
 * audio/library/ and data/ by itself). Made sounds held for Ingram's ear are processed only there (core/made.mjs).
 *
 * --dry-run (analyse, process): what a real run would add, remove, correct and encode, with nothing written to the
 * library or its record (core/dry-run.mjs). A real process run is shown this way first, to the Boss (bi-1sv).
 * The in-tray's music/modular_music/ is never taken in: the dynamic-music tools own it (core/sources.mjs).
 *
 * Nothing in audio/in-tray/ is ever modified, moved or deleted. Processed
 * files go to audio/library/ (gitignored); what they are is recorded in
 * data/audio/library.json (tracked).
 */

import { existsSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { AUDIO_ROOT, effectiveAsset } from "../../module/blank-inheritance/scripts/core/audio-library.mjs";
import { proposeClassification } from "./core/classify.mjs";
import { peakCorrection, planEncode, secondPassCorrection } from "./core/encode-plan.mjs";
import { PARSER_VERSION, isStale } from "./core/stale.mjs";
import { assignIds, libraryDocument, libraryEntry, needsEncode, summariseRun } from "./core/library-build.mjs";
import { verifyEntry, summariseVerification } from "./core/verify.mjs";
import { heldReason, isMade, madeProblems, pipelineAsset, runPaths } from "./core/made.mjs";
import { librarySources, licenceHold, ownedElsewhere } from "./core/sources.mjs";
import { diffLibraries, describeDiff } from "./core/dry-run.mjs";
import { analyseFile, decodeCheck, encodeFile, locateFfmpeg, probeFile } from "./adapters/ffmpeg.mjs";
import { cachedSha256, listAudioFiles, mapLimit, openCache, readJson, sha256File, writeJson } from "./adapters/files.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(here, "..", "..");
export const PATHS = Object.freeze({
  inTray: path.join(REPO_ROOT, "audio", "in-tray"),
  library: path.join(REPO_ROOT, "audio", "library"),
  cache: path.join(REPO_ROOT, "audio", ".pipeline-cache"),
  libraryJson: path.join(REPO_ROOT, "data", "audio", "library.json"),
  reviewJson: path.join(REPO_ROOT, "data", "audio", "review.json"),
  verifyReport: path.join(REPO_ROOT, "audio", ".pipeline-cache", "verify-report.json")
});

function parseArgs(argv) {
  const [command = "status", ...rest] = argv;
  const opts = { command, only: null, jobs: Math.max(2, Math.min(8, Math.floor(os.cpus().length / 2))), dryRun: false, sandbox: null };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--only") opts.only = rest[++i];
    else if (a === "--jobs") opts.jobs = Math.max(1, Number(rest[++i]) || opts.jobs);
    else if (a === "--dry-run") opts.dryRun = true;
    else if (a === "--sandbox") opts.sandbox = rest[++i];
    else throw new Error(`Unknown option ${a}`);
  }
  return opts;
}

const log = (...args) => console.log(...args);

/** Scan, hash, probe and measure every source; propose a classification for each. */
async function analyse({ only, jobs, paths: P, write = true }, tools) {
  const previous = readJson(P.libraryJson, null) ?? (P.previousLibraryJson ? readJson(P.previousLibraryJson, null) : null);
  const review = readJson(P.reviewJson, { decisions: {} });
  const hashCache = openCache(P.cache, "hashes");
  const analysisCache = openCache(P.cache, "analysis");

  // Other tools' folders are never the library's (core/sources.mjs): the modular-music stems are layered by the
  // dynamic-music tools and must never shuffle into a playlist pool.
  const { kept: files, left } = librarySources(listAudioFiles(P.inTray));
  log(`Found ${files.length} source files under audio/in-tray/.`);
  for (const { dir, count } of left) log(`  left alone: ${count} file(s) in ${dir}/, ${ownedElsewhere(dir).owner}'s`);

  let hashed = 0;
  const sources = await mapLimit(files, 4, async (file) => {
    const sha256 = await cachedSha256(hashCache, file);
    if (++hashed % 50 === 0) {
      log(`  hashed ${hashed}/${files.length}`);
      hashCache.flush();
    }
    return { ...file, sha256 };
  });
  hashCache.flush();

  const ids = assignIds(sources, previous);
  const previousById = new Map((previous?.assets ?? []).map((e) => [e.id, e]));
  const selected = only ? sources.filter((s) => s.relPath.toLowerCase().includes(only.toLowerCase())) : sources;

  let done = 0;
  const started = Date.now();
  const entries = await mapLimit(sources, jobs, async (src) => {
    const id = ids.get(src.relPath);
    let cached = analysisCache.get(src.sha256);
    // A cached measurement that is out of date is measured again (core/stale.mjs): one from before
    // decodedDurationSec existed, or one by the old parser whose length is off from the header.
    if (isStale(cached)) cached = null;
    const wanted = selected.includes(src);
    if (!cached && wanted) {
      const probe = await probeFile(tools, src.full);
      const analysis = await analyseFile(tools, src.full, probe.durationSec);
      cached = { probe, analysis, ffmpeg: tools.version, parser: PARSER_VERSION, analysedAt: new Date().toISOString() };
      analysisCache.set(src.sha256, cached);
      done += 1;
      if (done % 10 === 0) {
        analysisCache.flush();
        const rate = done / ((Date.now() - started) / 1000);
        log(`  measured ${done} (${rate.toFixed(1)} files/s) — latest: ${src.relPath}`);
      }
    }
    if (!cached) {
      // Outside --only and never measured: carry the previous entry forward untouched.
      return previousById.get(id) ?? null;
    }
    const proposal = proposeClassification({ relPath: src.relPath, probe: cached.probe, analysis: cached.analysis });
    const prior = previousById.get(id);
    const sameBytes = prior?.source?.sha256 === src.sha256;
    return libraryEntry({
      id,
      relPath: src.relPath,
      sha256: src.sha256,
      bytes: src.size,
      probe: cached.probe,
      analysis: cached.analysis,
      proposal,
      encode: sameBytes ? prior.encode ?? null : null,
      output: sameBytes ? prior.output ?? null : null
    });
  });
  analysisCache.flush();

  // Made sounds held for Ingram's ear (core/made.mjs), and new files from folders whose licence is not yet known
  // (core/sources.mjs), stay out of the real library; a sandbox run keeps them. "New" is judged against the real
  // library on record, even in a sandbox.
  const listed = entries.filter(Boolean);
  const real = P.previousLibraryJson ? readJson(P.previousLibraryJson, null) : previous;
  const recorded = new Set((real?.assets ?? []).map((e) => e.id));
  const reasons = new Map(
    listed.map((e) => [e.id, heldReason(e.source?.path, review.decisions?.[e.id]) ?? licenceHold(e.source?.path, recorded.has(e.id))])
  );
  for (const e of listed) if (reasons.get(e.id)) log(`  held${P.sandbox ? " (kept in the sandbox)" : ""}: ${e.id}, ${reasons.get(e.id)}`);

  const doc = libraryDocument({
    entries: P.sandbox ? listed : listed.filter((e) => !reasons.get(e.id)),
    ffmpegVersion: tools.version,
    generatedAt: new Date().toISOString(),
    root: AUDIO_ROOT
  });
  if (!write) {
    log(`Measured ${done} new file(s). Wrote nothing (dry run): ${doc.assets.length} assets would be recorded.`);
    return { doc, sources, ids, previous };
  }
  writeJson(P.libraryJson, doc);
  log(`Measured ${done} new file(s). Wrote ${path.relative(REPO_ROOT, P.libraryJson)} (${doc.assets.length} assets).`);
  return { doc, sources, ids };
}

/** Encode everything whose plan changed or whose output is missing, then measure the result. */
async function processLibrary({ only, jobs, paths: P, dryRun }, tools) {
  if (dryRun) return dryRunProcess({ only, jobs, paths: P }, tools);
  const { doc, sources, ids } = await analyse({ only: null, jobs, paths: P }, tools);
  const review = readJson(P.reviewJson, { decisions: {} });
  const sourceById = new Map(sources.map((s) => [ids.get(s.relPath), s]));
  const encodeCache = openCache(P.cache, "outputs");

  const work = doc.assets.filter((entry) => {
    if (only && !entry.source.path.toLowerCase().includes(only.toLowerCase()) && !entry.id.includes(only.toLowerCase())) return false;
    return effectiveAsset(entry, review.decisions?.[entry.id]).status !== "rejected";
  });

  let encoded = 0;
  let skipped = 0;
  const failed = [];
  let sinceCheckpoint = 0;

  await mapLimit(work, jobs, async (entry) => {
    const asset = pipelineAsset(effectiveAsset(entry, review.decisions?.[entry.id]), review.decisions?.[entry.id]);
    const src = sourceById.get(entry.id);
    try {
      let plan = planFor(asset, entry);
      const outputPath = path.join(P.library, ...plan.outputRel.split("/"));
      const outputSha256 = existsSync(outputPath) ? await cachedOutputSha(encodeCache, outputPath) : null;
      const verdict = needsEncode({ plan, previousEncode: entry.encode, outputSha256 });
      if (!verdict.needed) {
        skipped += 1;
        return;
      }

      await encodeFile(tools, plan, src.full, outputPath);
      let output = await measureOutput(tools, outputPath);
      const correction = secondPassCorrection(plan, output);
      const peakFix = peakCorrection(output, { previous: plan.peakCorrectionDb });
      if (correction !== 0 || peakFix !== (plan.peakCorrectionDb ?? 0)) {
        plan = planEncode({ asset, probe: entry.source, analysis: entry.analysis, gainCorrectionDb: correction || plan.gainCorrectionDb, peakCorrectionDb: peakFix });
        await encodeFile(tools, plan, src.full, outputPath);
        output = await measureOutput(tools, outputPath);
      }
      const sha256 = await sha256File(outputPath);
      encodeCache.set(outputPath, { size: statSync(outputPath).size, mtimeMs: Math.floor(statSync(outputPath).mtimeMs), sha256 });
      entry.encode = {
        path: plan.outputRel,
        sha256,
        bytes: statSync(outputPath).size,
        codec: "opus",
        container: "ogg",
        sampleRate: plan.sampleRate,
        channels: plan.channels,
        bitrateK: plan.bitrateK,
        gainDb: plan.gainDb,
        gainCorrectionDb: plan.gainCorrectionDb,
        ...(plan.peakCorrectionDb ? { peakCorrectionDb: plan.peakCorrectionDb } : {}),
        limitDb: plan.limitDb,
        targetLufs: plan.targetLufs,
        basis: plan.basis,
        shortfallDb: plan.shortfallDb,
        trim: plan.trim,
        loop: plan.loop,
        ...(plan.loopAsIs ? { loopAsIs: true } : {}),
        kind: plan.kind,
        planHash: plan.hash,
        baseHash: plan.baseHash,
        pipelineVersion: plan.version
      };
      entry.output = output;
      encoded += 1;
      if (++sinceCheckpoint >= 10) {
        sinceCheckpoint = 0;
        // Checkpoint so an interrupted run keeps what it has already encoded.
        writeJson(P.libraryJson, doc);
        encodeCache.flush();
        log(`  processed ${encoded} (latest ${entry.id})`);
      }
    } catch (err) {
      failed.push({ id: entry.id, error: err.message });
      // The whole message, not its first line: ffmpeg says WHY on the lines
      // after it, and a truncated "encode failed (exit -22)" is unactionable.
      console.error(`  FAILED ${entry.id}: ${err.message}`);
    }
  });

  encodeCache.flush();
  doc.generatedAt = new Date().toISOString();
  writeJson(P.libraryJson, doc);
  log(summariseRun(doc.assets, { encoded, skipped, failed }));
  if (failed.length) process.exitCode = 1;
  return doc;
}

/**
 * `process --dry-run`: the analysis and every plan a real run would make, compared with the library on record, and
 * nothing written to the library or its record (only the gitignored measurement cache fills up). A real process run
 * is shown this way first, because library.json and audio/library/ reach the live server by themselves (bi-1sv).
 */
async function dryRunProcess({ only, jobs, paths: P }, tools) {
  const before = readJson(P.libraryJson, null);
  const { doc } = await analyse({ only: null, jobs, paths: P, write: false }, tools);
  const review = readJson(P.reviewJson, { decisions: {} });
  const encodes = [];
  for (const entry of doc.assets) {
    if (only && !entry.source.path.toLowerCase().includes(only.toLowerCase()) && !entry.id.includes(only.toLowerCase())) continue;
    const decision = review.decisions?.[entry.id];
    const asset = pipelineAsset(effectiveAsset(entry, decision), decision);
    if (asset.status === "rejected") continue;
    const plan = planFor(asset, entry);
    const outputPath = path.join(P.library, ...plan.outputRel.split("/"));
    const outputSha256 = existsSync(outputPath) ? await sha256File(outputPath) : null;
    const verdict = needsEncode({ plan, previousEncode: entry.encode, outputSha256 });
    if (verdict.needed) encodes.push({ id: entry.id, reason: verdict.reason });
  }
  log(describeDiff(diffLibraries(before, doc), encodes));
  return doc;
}

/**
 * The plan for an entry, carrying the corrections its last encode measured when that encode was made from the same
 * base plan. If that encode's recorded output went over the peak ceiling and its plan is still the one planned, the
 * plan takes the peak correction now, so the file is built again under the ceiling (bi-c4h, 25 November 2026).
 */
function planFor(asset, entry) {
  const base = { asset, probe: entry.source, analysis: entry.analysis };
  let plan = planEncode(base);
  if (entry.encode?.baseHash !== plan.baseHash) return plan;
  const carried = { gainCorrectionDb: entry.encode.gainCorrectionDb || 0, peakCorrectionDb: entry.encode.peakCorrectionDb || 0 };
  if (carried.gainCorrectionDb || carried.peakCorrectionDb) plan = planEncode({ ...base, ...carried });
  if (entry.encode.planHash === plan.hash) {
    const peakFix = peakCorrection(entry.output, { previous: carried.peakCorrectionDb });
    if (peakFix !== carried.peakCorrectionDb) plan = planEncode({ ...base, ...carried, peakCorrectionDb: peakFix });
  }
  return plan;
}

async function cachedOutputSha(cache, outputPath) {
  const st = statSync(outputPath);
  const hit = cache.get(outputPath);
  if (hit && hit.size === st.size && hit.mtimeMs === Math.floor(st.mtimeMs)) return hit.sha256;
  const sha256 = await sha256File(outputPath);
  cache.set(outputPath, { size: st.size, mtimeMs: Math.floor(st.mtimeMs), sha256 });
  return sha256;
}

async function measureOutput(tools, file) {
  const probe = await probeFile(tools, file);
  const loud = await analyseFile(tools, file, probe.durationSec);
  return {
    durationSec: probe.durationSec,
    channels: probe.channels,
    sampleRate: probe.sampleRate,
    integratedLufs: loud.integratedLufs,
    maxShortTermLufs: loud.maxShortTermLufs,
    maxMomentaryLufs: loud.maxMomentaryLufs,
    truePeakDbtp: loud.truePeakDbtp,
    lraLu: loud.lraLu
  };
}

/** Re-check every processed file from scratch: present, unchanged, decodable, on target. */
async function verify({ only, jobs, paths: P }, tools) {
  const doc = readJson(P.libraryJson, null);
  if (!doc) throw new Error(`No ${path.relative(REPO_ROOT, P.libraryJson)} yet — run process first.`);
  const review = readJson(P.reviewJson, { decisions: {} });
  const entries = doc.assets.filter((e) => !only || e.id.includes(only.toLowerCase()));
  const results = await mapLimit(entries, jobs, async (entry) => {
    const asset = effectiveAsset(entry, review.decisions?.[entry.id]);
    if (asset.status === "rejected") return { id: entry.id, status: "skipped", problems: [] };
    const file = entry.encode?.path ? path.join(P.library, ...entry.encode.path.split("/")) : null;
    const exists = !!file && existsSync(file);
    const sha256 = exists ? await sha256File(file) : null;
    const decode = exists ? await decodeCheck(tools, file) : null;
    const result = verifyEntry({ entry, asset, exists, sha256, decode });
    // A made sound must say how it was made, so that it can be made again.
    const missing = isMade(entry.source?.path) ? madeProblems(review.decisions?.[entry.id]) : [];
    return missing.length ? { ...result, status: "fail", problems: [...result.problems, ...missing] } : result;
  });
  const report = { generatedAt: new Date().toISOString(), results };
  writeJson(P.verifyReport, report);
  log(summariseVerification(results));
  if (results.some((r) => r.status === "fail")) process.exitCode = 1;
  return report;
}

async function status({ paths: P }) {
  const doc = readJson(P.libraryJson, null);
  if (!doc) {
    log("No library yet. Run: node tools/audio-pipeline/audio-pipeline.mjs process");
    return;
  }
  log(summariseRun(doc.assets));
}

export async function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  opts.paths = runPaths(PATHS, opts.sandbox, REPO_ROOT);
  if (opts.sandbox) log(`Sandbox: writing to ${opts.paths.sandbox}, not the library (nothing there reaches the server).`);
  if (opts.command === "status") return status(opts);
  if (opts.command === "upload") {
    if (opts.sandbox) throw new Error("upload sends the real library; a sandbox is never uploaded");
  }
  // An empty sandbox has none of the library's files, so without --only a process run would re-encode all of it.
  if (opts.sandbox && opts.command === "process" && !opts.only) throw new Error("--sandbox needs --only <text>: name the sound(s) to process");
  if (opts.command === "upload") {
    const { upload } = await import("./upload.mjs");
    return upload({ dryRun: opts.dryRun, paths: PATHS });
  }
  const tools = await locateFfmpeg();
  log(`Using ffmpeg ${tools.version}`);
  if (opts.command === "analyse" || opts.command === "analyze") return analyse({ ...opts, write: !opts.dryRun }, tools);
  if (opts.command === "process") return processLibrary(opts, tools);
  if (opts.command === "verify") return verify(opts, tools);
  throw new Error(`Unknown command "${opts.command}". Try: analyse, process, verify, upload, status.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.stack || err.message);
    process.exitCode = 1;
  });
}
