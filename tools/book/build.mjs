#!/usr/bin/env node
/**
 * Build the GM Book: gm-book/**.md in, data/book/<episode>.json out (design/gm-book.md §5).
 *
 * The pages live in gm-book/, the Book's own home at the top of the repo. Until 26 November 2026 they were in
 * canon/book/, inside the old plot's store; the canon cut (D189) gave them their own home. The deploy never ships the
 * pages themselves: it ships data/book, which this build makes from them.
 *
 *   npm run book            build, stop on any error, print warnings
 *   npm run book -- check   the same checks, writing nothing
 *   npm run book -- --rig   build every page, those still on the line included, into the playtest rig only
 *
 * Reads cast.md once and each episode folder (`_episode.md` and its scene pages, in file-name order), checks the whole
 * Book with core/book/validate.mjs against what exists elsewhere in the campaign (encounters, the scene briefs whose
 * Foundry scenes are the backdrops, soundscapes, handouts), and writes one compiled file per episode plus an index. The
 * output is deterministic: the same pages always give the same bytes.
 *
 * A page still on the line (story/TEAM.md, stages 5 and 6) says `rig only: yes` in its front matter. data/book
 * is what the auto-sync deploys to the live server, so the plain build leaves such a page out of it, and `--rig` writes
 * the whole Book straight into the playtest rig's module instead, never touching data/book. The checks judge the whole
 * Book; what fails only in the live part, because its other half is still on the line, is a warning there.
 */

import { existsSync, readFileSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCast, parseEpisode, parsePage, BookParseError } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { namedNotices } from "../../module/blank-inheritance/scripts/core/book/rooms.mjs";
import { r2Book } from "./rooms-r2.mjs";
import { validateBook, readBeforeSet } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";
import { BOOK_HOME, hashSource, normalizeSource } from "../../module/blank-inheritance/scripts/core/book/edits.mjs";
import { SIGNOFF_PASSES } from "../../module/blank-inheritance/scripts/core/promote.mjs";
import { MODULE_DIR as RIG_MODULE_DIR, RIG_BOOK_DIR } from "../playtest/paths.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
/** The pages: gm-book/ (core/book/edits.mjs#BOOK_HOME, the home her edit and seal records name). */
export const BOOK_DIR = path.join(REPO, BOOK_HOME);
export const OUT_DIR = path.join(REPO, "data", "book");
/** Where the playtest rig's Foundry reads the Book from: what `--rig` writes, over the copy of data/book that push-rig made. */
export const RIG_OUT_DIR = RIG_BOOK_DIR;

/**
 * The front-matter line that keeps a page on the line: in the playtest rig, and not yet on the live server. "yes" is
 * its only value; when the page goes live (TEAM.md, stage 7) the line is taken out. It is not called "stage:" because a
 * page's `## Stage` is its Stagecraft cues.
 */
export const RIG_ONLY = "rig only: yes";

/** A page's `rig only:` value and its line, from the front matter only, or null when it has none. */
export function rigOnlyLine(text) {
  const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
  if (lines[0]?.trim() !== "---") return null;
  for (let i = 1; i < lines.length && lines[i].trim() !== "---"; i++) {
    const m = /^rig only:\s*(.*?)\s*$/.exec(lines[i]);
    if (m) return { value: m[1], line: i + 1 };
  }
  return null;
}

/**
 * The Book the live server gets: every page except those still on the line. An episode with nothing but such pages is
 * left out whole. A live page's `next:` (or a landing's) that names one is dropped, so that the live Book goes on to the
 * next page in order instead of showing an id it cannot open. With no page on the line, the Book itself comes back.
 */
export function liveBooks(books) {
  const onTheLine = new Set(books.flatMap((b) => b.files?.rig ?? []));
  if (!onTheLine.size) return books;
  const unlink = (s) => {
    const landings = s.landings ?? [];
    if (!onTheLine.has(s.next) && !landings.some((l) => onTheLine.has(l.next))) return s;
    return { ...s, next: onTheLine.has(s.next) ? null : s.next, landings: landings.map((l) => (onTheLine.has(l.next) ? { ...l, next: null } : l)) };
  };
  // A flag that only pages on the line use (set or read) is theirs: the live Book leaves its declaration out, so it is not
  // "declared and never used" there. A flag a live page uses stays, and its other half on the line is still a warning.
  const mentions = (scene, flag) => JSON.stringify(scene).includes(`"flag":${JSON.stringify(flag)}`);
  const scenesOf = (keep) => books.flatMap((b) => b.scenes.filter((s) => onTheLine.has(s.id) !== keep));
  const liveScenes = scenesOf(true);
  const lineScenes = scenesOf(false);
  const lineOnly = (flag) => !liveScenes.some((s) => mentions(s, flag)) && lineScenes.some((s) => mentions(s, flag));
  const out = [];
  for (const book of books) {
    const scenes = book.scenes.filter((s) => !onTheLine.has(s.id));
    if (!scenes.length && book.scenes.length) continue;
    const flags = book.episode?.flags;
    const episode = flags?.some((x) => lineOnly(x.id)) ? { ...book.episode, flags: flags.filter((x) => !lineOnly(x.id)) } : book.episode;
    // A paper only pages on the line give is theirs too (B1.C1.E1.S3's note on the desk): the live Book leaves it out, so a
    // player can be handed it only once its page is live. A paper no page gives stays, as an unused flag does.
    const gives = (list, id) => list.some((s) => (s.levers ?? []).some((l) => l.handout && !l.handout.briefRef && l.handout.handoutId === id));
    const papers = book.handouts?.filter((h) => gives(scenes, h.id) || !gives(book.scenes, h.id));
    const handouts = papers && papers.length !== book.handouts.length ? { handouts: papers } : {};
    out.push({ ...book, episode, scenes: scenes.map(unlink), ...handouts });
  }
  return out;
}

/** A page's text with its front-matter status set to live, and nothing else changed: what a seal does to the page. */
export function withLiveStatus(text) {
  const end = text.indexOf("\n---", 4);
  if (!text.startsWith("---") || end < 0) throw new Error("the page has no front matter");
  const front = text.slice(0, end);
  const next = /^status: .*$/m.test(front) ? front.replace(/^status: .*$/m, "status: live") : `${front}\nstatus: live`;
  return next + text.slice(end);
}

/** Where one Book page's review record is kept, beside the pages (tools/book/seal.mjs is its only writer). */
export const bookReviewPath = (sceneId, dir = BOOK_DIR) => path.join(dir, "reviews", `${sceneId}.json`);

/**
 * A page may say `status: live` only when the Sign-Off sealed it: its review record says live, with every pass
 * CLEAR (design/scene-signoff.md). Anything else, a hand edit included, is an error naming the page.
 */
export function unsealedLivePages(books, { dir = BOOK_DIR, passes = SIGNOFF_PASSES } = {}) {
  const out = [];
  for (const book of books) {
    for (const scene of book.scenes) {
      if (scene.status !== "live") continue;
      const file = bookReviewPath(scene.id, dir);
      let record = null;
      try {
        record = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
      } catch {}
      const a = record?.authoring;
      // Two ways to a seal: every Sign-Off pass CLEAR, or her press of Seal this page in the Book (D097).
      const byPasses = passes.every((p) => a?.review?.passes?.[p]?.verdict === "CLEAR");
      const byReading = a?.review?.route === "read-in-the-book" && Boolean(a.review.readBy) && Boolean(a.review.recordId);
      const clear = a?.status === "live" && (byPasses || byReading);
      if (!clear) out.push({ level: "error", file: book.files.scenes[scene.id], line: 0, message: "says status: live, but it has not been sealed (only tools/book/seal.mjs may mark a page live)" });
    }
  }
  return out;
}

async function ids(dir, { field = "id" } = {}) {
  if (!existsSync(dir)) return new Set();
  const out = new Set();
  for (const name of await readdir(dir)) {
    if (!name.endsWith(".json")) continue;
    if (field === "file") out.add(name.replace(/\.json$/, ""));
    else {
      try {
        out.add(JSON.parse(await readFile(path.join(dir, name), "utf8"))[field] ?? name.replace(/\.json$/, ""));
      } catch {
        out.add(name.replace(/\.json$/, ""));
      }
    }
  }
  return out;
}

/** What exists outside the Book that a page may name. */
export async function knownIds(repo = REPO) {
  const briefsDir = path.join(repo, "data", "scene-briefs");
  const briefs = await ids(briefsDir, { field: "file" });
  const handouts = new Set();
  for (const id of briefs) {
    try {
      const brief = JSON.parse(await readFile(path.join(briefsDir, `${id}.json`), "utf8"));
      for (const h of brief.handouts ?? []) if (h?.id) handouts.add(`${id}/${h.id}`);
    } catch {}
  }
  const objectives = new Map();
  const objectivesDir = path.join(repo, "data", "objectives");
  for (const name of existsSync(objectivesDir) ? await readdir(objectivesDir) : []) {
    if (!name.endsWith(".json")) continue;
    try {
      const o = JSON.parse(await readFile(path.join(objectivesDir, name), "utf8"));
      objectives.set(o.id, new Set((o.parts ?? []).map((p) => p.id)));
    } catch {}
  }
  const stageCues = new Set();
  try {
    const stages = JSON.parse(await readFile(path.join(repo, "module", "blank-inheritance", "stagecraft", "stages.json"), "utf8"));
    for (const entry of Object.values(stages.stages ?? {})) for (const id of Object.keys(entry?.onTrigger ?? {})) stageCues.add(id);
  } catch {}
  // What a page's backdrop may name: a Scene Set entry, by its briefRef or, when it has none (the landing), by its id;
  // and an old brief while any remain.
  const backdrops = new Set(briefs);
  try {
    const set = JSON.parse(await readFile(path.join(repo, "data", "campaign", "scene-set.json"), "utf8"));
    for (const e of set.scenes ?? []) if (e.kind !== "sub") backdrops.add(e.briefRef ?? e.id);
  } catch {}
  return {
    briefs,
    backdrops,
    handouts,
    objectives,
    stageCues,
    subsystems: await ids(path.join(repo, "data", "subsystems")),
    encounters: await ids(path.join(repo, "data", "encounters")),
    soundscapes: await ids(path.join(repo, "data", "audio", "soundscapes"), { field: "file" })
  };
}

/** Read and parse every page; parse errors are collected, not thrown, so one run reports them all. */
export async function readBook(dir = BOOK_DIR) {
  const errors = [];
  const rel = (p) => path.relative(REPO, p).replaceAll("\\", "/");
  const tryParse = (fn) => {
    try {
      return fn();
    } catch (err) {
      if (err instanceof BookParseError) errors.push({ level: "error", file: err.file, line: err.line, message: err.message.replace(/^.*?:\d+: /, "") });
      else throw err;
      return null;
    }
  };
  const castFile = path.join(dir, "cast.md");
  const castList = existsSync(castFile) ? tryParse(() => parseCast(readFileSyncSafe(castFile), { file: rel(castFile) })) ?? [] : [];
  const index = existsSync(path.join(dir, "index.json")) ? JSON.parse(await readFile(path.join(dir, "index.json"), "utf8")) : { episodes: [] };
  const books = [];
  for (const episodeId of index.episodes) {
    const epDir = path.join(dir, episodeId);
    const epFile = path.join(epDir, "_episode.md");
    const episode = tryParse(() => parseEpisode(readFileSyncSafe(epFile), { file: rel(epFile) }));
    if (!episode) continue;
    const scenes = [];
    // rig: the ids of the pages still on the line (`rig only: yes`), which only the playtest rig's Book has.
    const files = { episode: rel(epFile), scenes: {}, sources: {}, rig: [] };
    const names = (await readdir(epDir)).filter((n) => /^\d{2}-.+\.md$/.test(n)).sort();
    for (const name of names) {
      const file = path.join(epDir, name);
      const text = readFileSyncSafe(file);
      const scene = tryParse(() => parsePage(text, { file: rel(file), order: Number(name.slice(0, 2)) }));
      if (scene) {
        scenes.push(scene);
        files.scenes[scene.id] = rel(file);
        files.sources[scene.id] = normalizeSource(text);
        const mark = rigOnlyLine(text);
        // A misspelt value must stop the build, never let the page through to the live Book.
        if (mark && mark.value !== "yes") errors.push({ level: "error", file: rel(file), line: mark.line, message: `"rig only: ${mark.value}" is not a value: the line is "${RIG_ONLY}" while the page is on the line, and comes out when it goes live` });
        else if (mark) files.rig.push(scene.id);
      }
    }
    // The episode's own papers (bi-a67.19): gm-book/<episode>/handouts/<id>.md, their words from DEPTH.md's gallery.
    const handouts = [];
    const handoutDir = path.join(epDir, "handouts");
    if (existsSync(handoutDir)) {
      for (const name of (await readdir(handoutDir)).filter((n) => n.endsWith(".md")).sort()) {
        const file = path.join(handoutDir, name);
        try {
          handouts.push({ ...readHandout(readFileSyncSafe(file)), file: rel(file) });
        } catch (err) {
          errors.push({ level: "error", file: rel(file), line: 1, message: err.message });
        }
      }
    }
    books.push({ episode, scenes, cast: castList, files, ...(handouts.length ? { handouts } : {}) });
  }
  return { books, errors, castList };
}

/**
 * One handout page: front matter (`id`, `title`, `personal: yes` for a copy of their own to each player with their
 * recruit's name typed in, `page name`, `from`, the gallery entry its words come from, and `to: one player` for a paper the GM
 * gives one player alone, picked when it is given) and an HTML body
 * (core/handouts.mjs renders it: `<typed>…</typed>`, `<typed field="character" fallback="…"/>`).
 */
export function readHandout(text) {
  const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
  if (lines[0]?.trim() !== "---") throw new Error("a handout starts with its front matter (---)");
  const end = lines.indexOf("---", 1);
  if (end < 0) throw new Error("the handout's front matter is never closed with ---");
  const front = {};
  for (const line of lines.slice(1, end)) {
    const m = /^([a-z ]+):\s*(.*)$/.exec(line);
    if (!m) throw new Error(`front matter lines are "key: value" (got "${line}")`);
    front[m[1]] = m[2].trim();
  }
  for (const key of Object.keys(front)) if (!["id", "title", "personal", "page name", "from", "to"].includes(key)) throw new Error(`"${key}" is not a front matter field of a handout`);
  if (!front.id) throw new Error("a handout needs an id");
  if (front.to !== undefined && front.to !== "one player") throw new Error(`a handout goes "to: one player", or to the table when it says nothing (got "${front.to}")`);
  if (front.to && front.personal === "yes") throw new Error("a handout for one player is already their own: drop personal");
  return {
    id: front.id,
    title: front.title ?? null,
    ...(front.personal === "yes" ? { personal: true } : {}),
    ...(front["page name"] ? { pageName: front["page name"] } : {}),
    ...(front.to ? { to: "one" } : {}),
    from: front.from ?? null,
    body: lines.slice(end + 1).join("\n").trim()
  };
}

function readFileSyncSafe(file) {
  return readFileSync(file, "utf8");
}

/**
 * The compiled form the module loads: the episode, its scenes, and the people they name. Each scene also carries its
 * page (`file`, `source`, `sourceHash`), so the Book can open the page for editing and tell whether a saved edit
 * of Ingram's is already deployed (core/book/edits.mjs).
 */
export function compile(book) {
  const named = new Set();
  for (const s of book.scenes) {
    for (const id of s.cast ?? []) named.add(id);
    for (const p of s.people ?? []) named.add(p.id);
    for (const l of s.levers ?? []) for (const id of l.who ?? []) named.add(id);
    for (const e of effectsIn(s)) if (e.type === "attitude") named.add(e.person);
    for (const b of s.because ?? []) for (const c of b.when) if (c.person) named.add(c.person);
  }
  return {
    $schema: "../schema/book-episode.schema.json",
    $comment: "Built by tools/book/build.mjs from gm-book; never edit by hand.",
    version: 1,
    episode: book.episode,
    scenes: book.scenes.map((sc) => {
      // a notice under a room names its person by the cast's name when the page does not give one (core/book/rooms.mjs)
      const s = sc.rooms ? { ...sc, rooms: namedNotices(sc.rooms, book.cast) } : sc;
      const source = book.files?.sources?.[s.id];
      return source === undefined ? s : { ...s, file: book.files.scenes[s.id], source, sourceHash: hashSource(source) };
    }),
    cast: book.cast.filter((p) => named.has(p.id)),
    ...(book.handouts?.length ? { handouts: book.handouts.map(({ file, ...h }) => h) } : {})
  };
}

function* effectsIn(scene) {
  for (const l of scene.levers ?? []) {
    for (const o of Object.values(l.outcomes ?? {})) yield* o.effects;
    for (const o of l.options ?? []) yield* o.effects;
  }
  for (const l of scene.landings ?? []) yield* l.effects ?? [];
}

/** In a draft build, a flag set but not yet read (or read but not yet set) is a warning: the scene that pays it off is still to be written. */
const DRAFT_SOFT = /is set but never read|is never set by any/;

/** Every check on one set of episodes: the validator, the seals, and no flag read before it can be set. */
function judge(set, known, { draft, dir }) {
  const found = validateBook(set, known).map((f) => (draft && DRAFT_SOFT.test(f.message) ? { ...f, level: "warn" } : f));
  found.push(...unsealedLivePages(set, { dir }));
  for (const r of readBeforeSet(set)) found.push({ level: "error", file: set.flatMap((b) => Object.entries(b.files.scenes)).find(([id]) => id === r.scene)?.[1] ?? r.scene, line: 0, message: `"${r.flag}" is read here before any scene could have set it` });
  // R2: each page's ## Rooms held to its scene in DEPTH.md (design/stagecraft/rooms.md §8.6), warn-only as R1 is (C149)
  if (set.some((b) => b.scenes.some((s) => s.rooms))) {
    const depth = path.join(REPO, "story", "DEPTH.md");
    const cards = path.join(REPO, "story", "ledger", "cards.md");
    found.push(...r2Book(set, existsSync(depth) ? readFileSync(depth, "utf8") : "", { cards: existsSync(cards) ? readFileSync(cards, "utf8") : "" }));
  }
  return found;
}

/**
 * @param {object} [o]
 * @param {boolean} [o.write]   write the compiled files (false: check only)
 * @param {boolean} [o.draft]   a flag not yet paid off is a warning
 * @param {boolean} [o.rig]     the whole Book, pages on the line included, into the playtest rig (else the live part into data/book)
 * @param {string}  [o.dir]     the pages (gm-book)
 * @param {string}  [o.outDir]  where to write (data/book, or the rig's copy of it with `rig`)
 * @param {object}  [o.known]   what exists outside the Book (knownIds)
 */
export async function buildBook({ write = true, draft = false, rig = false, dir = BOOK_DIR, outDir, known } = {}) {
  const { books, errors } = await readBook(dir);
  known ??= await knownIds();
  const findings = [...errors, ...judge(books, known, { draft, dir })];
  const live = liveBooks(books);
  if (live !== books) {
    // The whole Book is judged above. What fails only in the live part fails because its other half is on the line.
    const seen = new Set(findings.map((f) => `${f.file}|${f.line}|${f.message}`));
    for (const f of judge(live, known, { draft, dir })) {
      if (!seen.has(`${f.file}|${f.line}|${f.message}`)) findings.push({ ...f, level: "warn", message: `${f.message} (in the live Book only: the rest is on a page still on the line)` });
    }
  }
  const failed = findings.some((f) => f.level === "error");
  const target = rig ? books : live;
  const out = outDir ?? (rig ? RIG_OUT_DIR : OUT_DIR);
  const files = failed ? null : bookFiles(target);
  let removed = [];
  if (write && files) {
    if (rig && !outDir && !existsSync(RIG_MODULE_DIR)) throw new Error(`the playtest rig has no copy of the module at ${path.relative(REPO, RIG_MODULE_DIR)}: run \`node tools/playtest/pt.mjs build\` first`);
    await mkdir(out, { recursive: true });
    for (const [name, text] of files) await writeFile(path.join(out, name), text);
    removed = await pruneEpisodes(out, files);
  }
  return { books, live, findings, failed, out, files, removed };
}

/**
 * Delete the episode files in `out` that this build no longer writes (a page put back on the line, an episode gone), so the
 * auto-sync never ships GM-only data the index no longer lists. Only this folder's own episode files are touched: a .json whose
 * `$schema` is the book-episode schema and whose name is not one the build just wrote (so never the index, nor edits.json).
 */
export async function pruneEpisodes(out, files) {
  const removed = [];
  for (const name of await readdir(out)) {
    if (!name.endsWith(".json") || files.has(name)) continue;
    let doc = null;
    try {
      doc = JSON.parse(await readFile(path.join(out, name), "utf8"));
    } catch {
      continue;
    }
    if (!String(doc?.$schema ?? "").endsWith("book-episode.schema.json")) continue;
    await rm(path.join(out, name));
    removed.push(name);
  }
  return removed;
}

/**
 * The compiled files of a set of episodes, by file name, byte for byte as a build writes them: one per episode, and the index.
 * An episode with no page yet (its _episode.md written ahead of its first page) is left out until it has one, so the
 * Book never lists an empty episode, and its file always has a scene (the schema asks for one).
 */
export function bookFiles(all) {
  const set = all.filter((b) => b.scenes.length);
  const files = new Map();
  for (const book of set) files.set(`${book.episode.id}.json`, JSON.stringify(compile(book), null, 2) + "\n");
  const index = { $schema: "../schema/book-index.schema.json", $comment: "Built by tools/book/build.mjs; never edit by hand.", episodes: set.map((b) => ({ id: b.episode.id, title: b.episode.title, number: b.episode.number, kind: b.episode.kind, scenes: b.scenes.length })) };
  files.set("index.json", JSON.stringify(index, null, 2) + "\n");
  return files;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("check");
  const rig = process.argv.includes("--rig");
  const { books, live, findings, failed, out, removed } = await buildBook({ write: !check, draft: process.argv.includes("--draft"), rig });
  for (const f of findings) console.log(`${f.level === "error" ? "ERROR" : "warn "} ${f.file}${f.line ? `:${f.line}` : ""}  ${f.message}`);
  const count = (set) => set.reduce((n, b) => n + b.scenes.length, 0);
  const target = rig ? books : live;
  const onTheLine = count(books) - count(live);
  if (failed) {
    console.log(`\nThe Book has ${findings.filter((f) => f.level === "error").length} error(s); nothing written.`);
    process.exit(1);
  }
  const line = onTheLine ? `; ${onTheLine} page(s) on the line (${RIG_ONLY}) ${rig ? "included" : "left out"}` : "";
  // What a clean check proves, said with it: a pass had been read as "good" (D183, 25 November 2026).
  const proves = check ? " (form only: the pages parse, their flags, choices, landings and seals hold together, and each fits its budget; it does not read the prose)" : "";
  console.log(`${check ? "CHECKED" : "BUILT"}${rig ? " FOR THE RIG" : ""}${proves}: ${target.filter((b) => b.scenes.length).length} episode(s), ${count(target)} scene(s), ${findings.length} warning(s)${line}${check ? "" : ` -> ${path.relative(REPO, out)}`}.`);
  if (removed?.length) console.log(`Removed, no longer built: ${removed.join(", ")}.`);
}
