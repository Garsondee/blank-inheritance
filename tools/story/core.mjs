// The Core (D116, 2026-11-01): one short document of the story's critical decisions, which Ingram can read whole and edit
// on the Timeline, and which Claude reads before every plot decision. Ingram: "a single, short and sacred document which I
// can edit and which you examine whenever making decisions about the plot."
//
//   canon/core.md         the document: "# The Core", then "## Section" headings, bullets and short paragraphs
//   canon/core-ages.json  when each block (one line of the document) first said what it says now, and who wrote it
//
// A block is one non-empty line, known by a hash of its words. A block whose words are new is stamped the first time it is
// seen: "ingram" when it arrives through the Timeline page's save (tools/timeline/ops.mjs, op "core"), "claude" otherwise
// (written in the file, then seen by `story build`, the live page or a save). The page makes recent blocks glow, fading
// with age, so a glance says what is new. Stamps of blocks no longer in the document are dropped.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const CORE_FILE = "canon/core.md";
export const AGES_FILE = "canon/core-ages.json";
/** Past this many days a block no longer glows. */
export const GLOW_DAYS = 21;

const lf = (s) => String(s ?? "").replace(/\r\n/g, "\n");
export const blockHash = (line) => crypto.createHash("sha256").update(String(line).replace(/\s+/g, " ").trim()).digest("hex").slice(0, 16);

/** The document's blocks in order: { n, kind: "h1" | "h2" | "h3" | "bullet" | "para", text, raw, hash }. */
export function coreBlocks(text) {
  const out = [];
  lf(text).split("\n").forEach((raw, i) => {
    const line = raw.trimEnd();
    if (!line.trim()) return;
    const m = /^(#{1,3}) (.*)$/.exec(line);
    const kind = m ? `h${m[1].length}` : /^\s*- /.test(line) ? "bullet" : "para";
    const text = m ? m[2] : kind === "bullet" ? line.replace(/^\s*- /, "") : line.trim();
    out.push({ n: i + 1, kind, text, raw: line, hash: blockHash(line) });
  });
  return out;
}

export function readCore(root) {
  try { return lf(fs.readFileSync(path.join(root, CORE_FILE), "utf8")); } catch { return null; }
}

export function readAges(root) {
  try { return JSON.parse(fs.readFileSync(path.join(root, AGES_FILE), "utf8")); } catch { return { blocks: {} }; }
}

/** Stamp the blocks whose words are new, and drop the stamps of blocks that are gone. Returns { ages, stamped }. Pure. */
export function stampAges(text, ages, { by = "claude", now = new Date() } = {}) {
  const blocks = coreBlocks(text);
  const old = ages?.blocks || {};
  const next = {};
  let stamped = 0;
  for (const b of blocks) {
    if (old[b.hash]) next[b.hash] = old[b.hash];
    else { next[b.hash] = { at: now.toISOString(), by }; stamped++; }
  }
  const dropped = Object.keys(old).filter((h) => !next[h]).length;
  return { ages: { blocks: next }, stamped, dropped };
}

/** Stamp the document on disk. Writes the ledger only when something changed. */
export function stampCore(root, opts = {}) {
  const text = readCore(root);
  if (text === null) return { stamped: 0, dropped: 0 };
  const { ages, stamped, dropped } = stampAges(text, readAges(root), opts);
  if (stamped || dropped) fs.writeFileSync(path.join(root, AGES_FILE), `${JSON.stringify(ages, null, 1)}\n`);
  return { stamped, dropped };
}

/** How brightly a block glows, 1 (new now) to 0 (GLOW_DAYS old or more), easing out so the first days stand apart. */
export function glowOf(at, now = new Date()) {
  const days = (now - new Date(at)) / 86400000;
  if (!(days >= 0)) return 1;
  if (days >= GLOW_DAYS) return 0;
  const t = 1 - days / GLOW_DAYS;
  return Math.round(t * t * 100) / 100;
}

/** What the page needs: the text, and each block with when it was written, by whom, and how brightly it glows. */
export function coreView(root, { now = new Date() } = {}) {
  const text = readCore(root);
  if (text === null) return null;
  const ages = readAges(root).blocks || {};
  const blocks = coreBlocks(text).map((b) => {
    const a = ages[b.hash] || { at: now.toISOString(), by: "claude", unstamped: true };
    // The first version is the baseline: its lines don't glow, so only changes made since stand out.
    return { ...b, at: a.at, by: a.by, base: Boolean(a.base), glow: a.base ? 0 : glowOf(a.at, now) };
  });
  return { file: CORE_FILE, text, blocks, glowDays: GLOW_DAYS, words: text.split(/\s+/).filter(Boolean).length };
}

/** The blocks one text has and the other doesn't, for the day record: [{ before, value }], removals then additions. */
export function coreDiff(before, after) {
  const a = coreBlocks(before).map((b) => b.raw), b = coreBlocks(after).map((x) => x.raw);
  const inA = new Set(a), inB = new Set(b);
  return [...a.filter((l) => !inB.has(l)).map((l) => ({ before: l, value: "" })), ...b.filter((l) => !inA.has(l)).map((l) => ({ before: "", value: l }))];
}
