/**
 * Made sounds: the road into the library for sounds we make ourselves (synthesis, sampling, editing), such as the
 * Kamo-ya quack song (bi-uqd, 24 November 2026). Pure; tested in test/audio-pipeline/made.test.mjs.
 *
 * - A made sound's tool writes its WAV under `audio/in-tray/made/`, and the pipeline takes it from there like any
 *   other source: measured, normalised, encoded, verified.
 * - How it was made is recorded by hand in `data/audio/review.json`, on its decision, as `made`: the tool, the exact
 *   arguments, and every third-party source it was built from (each credited in CREDITS.md). The pipeline never
 *   writes review.json; it only checks the record is there.
 * - Ingram's ear decides. Until its decision says `status: "confirmed"`, a made sound is HELD: it never enters
 *   `data/audio/library.json` or `audio/library/`, both of which reach the live server by themselves (the auto-sync's
 *   deploy and audio lanes). It can still be processed and verified into a sandbox (`--sandbox <dir>`), so that what
 *   she hears is exactly what would ship.
 */

import path from "node:path";

/** The folder, under audio/in-tray/, where made sounds are written. */
export const MADE_DIR = "made";

/**
 * Whether a path is a made sound: relative to the in-tray ("made/x.wav"), or as library.json records a source
 * ("audio/in-tray/made/x.wav"). The second form is the one the pipeline actually passes; the first version of this
 * knew only the first, so nothing was ever held (found and fixed 2026-11-24, before any real run).
 */
export const isMade = (relPath) => {
  if (typeof relPath !== "string") return false;
  const p = relPath.replace(/\\/g, "/").replace(/^audio\/in-tray\//, "");
  return p.split("/")[0] === MADE_DIR;
};

/**
 * What is missing from a made sound's `made` record, as plain sentences; empty when it is complete.
 * The record is { tool, args: [string], sources: [string] }, plus an optional `note`.
 */
export function madeProblems(decision) {
  const m = decision?.made;
  if (!m || typeof m !== "object") return ["no record of how it was made (review.json: made { tool, args, sources })"];
  const problems = [];
  if (typeof m.tool !== "string" || !m.tool.trim()) problems.push("made.tool: which tool made it");
  if (!Array.isArray(m.args) || m.args.some((a) => typeof a !== "string")) problems.push("made.args: the tool's exact arguments, as strings");
  if (!Array.isArray(m.sources) || m.sources.some((s) => typeof s !== "string")) {
    problems.push("made.sources: every third-party file it was built from (an empty list if none)");
  }
  return problems;
}

/**
 * Why a source is held out of the real library, or null when it may go in. Only made sounds are ever held: one
 * whose record is incomplete, and one Ingram has not yet confirmed by ear.
 */
export function heldReason(relPath, decision) {
  if (!isMade(relPath)) return null;
  const missing = madeProblems(decision);
  if (missing.length) return `a made sound with ${missing.join("; ")}`;
  if (decision?.status !== "confirmed") return "a made sound waiting for Ingram's ear (status \"confirmed\" in review.json lets it in)";
  return null;
}

/**
 * The asset as the pipeline plans it: the module's effective asset (core/audio-library.mjs#effectiveAsset, which
 * knows nothing of these fields) plus the pipeline's own: `loopAsIs`, for a file already cut to loop exactly.
 */
export function pipelineAsset(asset, decision) {
  return decision?.loopAsIs === true ? { ...asset, loopAsIs: true } : asset;
}

/**
 * Where a run writes. The real library by default; with a sandbox, everything the run writes goes there instead,
 * and the sandbox may not lie inside `audio/library/` or `data/`, which the auto-sync ships to the live server.
 */
export function runPaths(paths, sandbox, repoRoot) {
  if (!sandbox) return { ...paths, sandbox: null };
  const dir = path.resolve(sandbox);
  const inside = (root) => {
    const rel = path.relative(path.resolve(root), dir);
    return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
  };
  for (const root of [paths.library, path.join(repoRoot, "data"), path.join(repoRoot, "module")]) {
    if (inside(root)) throw new Error(`a sandbox inside ${path.relative(repoRoot, root) || root} would reach the live server; choose a folder outside it`);
  }
  return {
    ...paths,
    sandbox: dir,
    library: path.join(dir, "library"),
    libraryJson: path.join(dir, "library.json"),
    verifyReport: path.join(dir, "verify-report.json"),
    previousLibraryJson: paths.libraryJson
  };
}
