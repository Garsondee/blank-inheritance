// The loose documents (design/linked-story.md, D098): files outside canon that talk about the story's people, places and things.
//
// Filing rule 2 says no story fact lives anywhere but canon, but nothing told you which of the repo's hundreds of documents still
// talk about the story. This reads every text file that is not canon or quarantine with the same names the web uses, and ranks
// them by how many different people, places, groups and things they name and how densely. A file that names a lot is either
// story that should be in canon, or craft and tooling that mentions it in passing; `canon/loose.json` says which, one line each,
// so that a NEW file that talks about the story cannot appear without somebody deciding (test/story/sweep.test.mjs).
//
//   node tools/story/story.mjs sweep            the files that talk about the story, most first, with the ledger's word on each
//   node tools/story/story.mjs sweep --new      only the files the ledger has not looked at
import fs from "node:fs";
import path from "node:path";

import { ROOT, loadModel } from "./lib.mjs";
import { buildNameIndex, mentionedEntities } from "../../module/blank-inheritance/scripts/core/story-links.mjs";

export const LEDGER = "canon/loose.json";
/** The dispositions the ledger may give a file. */
export const DISPOSITIONS = Object.freeze({
  pointer: "talks about the story only to point at canon ids, or in passing",
  craft: "craft, rules or research: mentions the story's names as examples and holds no story fact",
  tooling: "design or notes for a tool, the module or a process: names the story's things as what it works on",
  history: "kept as history: the story it holds was imported into canon or retired, and it is not cited",
  generated: "made from canon by a tool: never edited, never a home",
  runtime: "play data the module reads: its story prose lives in canon, or is waiting to be",
  todo: "story still to be moved into canon: it has a card",
});

// The attic (D189) is skipped like the quarantine: what left the house is kept as it was, not judged again.
const SKIP_DIRS = new Set(["node_modules", ".git", ".beads", "canon", "quarantine", "attic", "foundryvtt", "gamesystems", "third-party", "artwork", "audio", "reference", "out", "dist", "playtests", "ui", "stagecraft", "research", "tmp", "foundry-data", "harvest", "reviews"]);
// The plot's home, by its path from the top: story/ since D189 (25 November 2026), which was reviews/plot-2.0/ and skipped
// with reviews/ above. Its own protocol keeps its story, not canon's register. By path, so that tools/story/ and
// test/story/ are still swept as before. The GM Book's pages likewise: gm-book/ since D189 (26 November 2026), which was
// canon/book/ and skipped with canon/ above. They are the play text written from DEPTH.md, not story to be filed in canon.
const SKIP_PATHS = new Set(["story", "gm-book"]);
const TEXT = /\.(md|json)$/i;
const MAX_BYTES = 600_000;
/**
 * Paths made from canon or from the repo's own tools, or mirrors of the module's data: never a home for the story and never edited
 * by hand, so the sweep does not ask about them (a stale one fails its own check, `story check` or the deploy).
 */
export const GENERATED = Object.freeze([
  /^module\/blank-inheritance\/(data|storage)\//,
  /^tools\/(playtest|timeline\/out|casebook\/out)\//,
  /^data\/(generated|book|intray)\//,
  /^data\/objectives\//,
  /^data\/campaign\/(codex|open-decisions|actor-notes|told-facts)\.json$/,
]);

/**
 * `story build` copies a canon scene or check into data/ under the same id: that copy is generated, never a home for the story,
 * so the sweep recognises it by rule and the ledger needs no line for it (a scene still only in data/ is not a copy).
 */
const CANON_COPY = /^data\/(scene-briefs|challenges)\/(.+)\.json$/;
const CANON_DIR = { "scene-briefs": "scenes", challenges: "challenges" };
export function isCanonCopy(root, file) {
  const m = file.match(CANON_COPY);
  return Boolean(m) && fs.existsSync(path.join(root, "canon", CANON_DIR[m[1]], `${m[2]}.json`));
}

/** Names too common to count as the story talking (the party, the era, frames, the visual language...). */
const COMMON = new Set(["party", "era", "frames", "visual-language", "glamour", "prophecy", "column", "stray", "lens", "kurose", "directorate", "watcher", "sap", "mitflits", "founders"]);

function* walk(dir, root) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = path.relative(root, full).split(path.sep).join("/");
    let st;
    try { st = fs.statSync(full); } catch { continue; }
    if (st.isDirectory()) { if (!SKIP_DIRS.has(name) && !SKIP_PATHS.has(rel) && !name.startsWith(".")) yield* walk(full, root); } else if (TEXT.test(name) && st.size <= MAX_BYTES) yield rel;
  }
}

/** The files that talk about the story: [{ file, entities: [...], count, density }], most first. */
export function sweep(model = loadModel(), root = ROOT, { minEntities = 6 } = {}) {
  const index = buildNameIndex(model.world.map((e) => ({ id: e.id, title: e.title, names: e.names || [], dropNames: e.dropNames || [] })));
  const out = [];
  for (const file of walk(root, root)) {
    if (/^(package(-lock)?\.json|tsconfig|\.)/.test(path.basename(file)) || GENERATED.some((re) => re.test(file)) || isCanonCopy(root, file)) continue;
    let text;
    try { text = fs.readFileSync(path.join(root, file), "utf8"); } catch { continue; }
    const named = [...mentionedEntities(text, index).entries()].filter(([id]) => !COMMON.has(id));
    if (named.length < minEntities) continue;
    out.push({ file, entities: named.sort((a, b) => b[1].count - a[1].count).map(([id, h]) => `${id}×${h.count}`), count: named.length, mentions: named.reduce((n, [, h]) => n + h.count, 0), density: Math.round((named.reduce((n, [, h]) => n + h.count, 0) / Math.max(1, text.length / 1000)) * 100) / 100 });
  }
  return out.sort((a, b) => b.count - a.count || a.file.localeCompare(b.file));
}

export function readLedger(root = ROOT) {
  try { return JSON.parse(fs.readFileSync(path.join(root, LEDGER), "utf8")); } catch { return { files: {} }; }
}

/** The files that talk about the story and are not in the ledger yet: each needs a disposition. */
export function unjudged(found, ledger) {
  return found.filter((f) => !ledger.files?.[f.file]);
}

export function sweepReport(model, root = ROOT, { onlyNew = false } = {}) {
  const found = sweep(model, root);
  const ledger = readLedger(root);
  const lines = [`${found.length} files outside canon name six or more of the story's people, places, groups and things.`, ""];
  for (const f of found) {
    const word = ledger.files?.[f.file];
    if (onlyNew && word) continue;
    lines.push(`${String(f.count).padStart(3)} names · ${String(f.density).padStart(5)}/kb  ${f.file}  ${word ? `[${word.disposition}${word.note ? `: ${word.note}` : ""}]` : "[NOT JUDGED: say what it is in canon/loose.json]"}`);
  }
  return lines.join("\n");
}
