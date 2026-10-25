#!/usr/bin/env node
/**
 * Build the GM Book: canon/book/**.md in, data/book/<episode>.json out (design/gm-book.md §5).
 *
 *   npm run book            build, stop on any error, print warnings
 *   npm run book -- check   the same checks, writing nothing
 *
 * Reads cast.md once and each episode folder (`_episode.md` and its scene pages, in file-name order), checks the whole
 * Book with core/book/validate.mjs against what exists elsewhere in the campaign (encounters, the scene briefs whose
 * Foundry scenes are the backdrops, soundscapes, handouts), and writes one compiled file per episode plus an index. The
 * output is deterministic: the same pages always give the same bytes.
 */

import { existsSync, readFileSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCast, parseEpisode, parseScene, BookParseError } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { validateBook, readBeforeSet } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const BOOK_DIR = path.join(REPO, "canon", "book");
export const OUT_DIR = path.join(REPO, "data", "book");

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
  return {
    briefs,
    handouts,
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
    const files = { episode: rel(epFile), scenes: {} };
    const names = (await readdir(epDir)).filter((n) => /^\d{2}-.+\.md$/.test(n)).sort();
    for (const name of names) {
      const file = path.join(epDir, name);
      const scene = tryParse(() => parseScene(readFileSyncSafe(file), { file: rel(file), order: Number(name.slice(0, 2)) }));
      if (scene) {
        scenes.push(scene);
        files.scenes[scene.id] = rel(file);
      }
    }
    books.push({ episode, scenes, cast: castList, files });
  }
  return { books, errors, castList };
}

function readFileSyncSafe(file) {
  return readFileSync(file, "utf8");
}

/** The compiled form the module loads: the episode, its scenes, and the people they name. */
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
    $comment: "Built by tools/book/build.mjs from canon/book; never edit by hand.",
    version: 1,
    episode: book.episode,
    scenes: book.scenes,
    cast: book.cast.filter((p) => named.has(p.id))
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

export async function buildBook({ write = true, draft = false } = {}) {
  const { books, errors } = await readBook();
  const findings = [...errors, ...validateBook(books, await knownIds())].map((f) => (draft && DRAFT_SOFT.test(f.message) ? { ...f, level: "warn" } : f));
  for (const r of readBeforeSet(books)) findings.push({ level: "error", file: books.flatMap((b) => Object.entries(b.files.scenes)).find(([id]) => id === r.scene)?.[1] ?? r.scene, line: 0, message: `"${r.flag}" is read here before any scene could have set it` });
  const failed = findings.some((f) => f.level === "error");
  if (write && !failed) {
    await mkdir(OUT_DIR, { recursive: true });
    for (const book of books) await writeFile(path.join(OUT_DIR, `${book.episode.id}.json`), JSON.stringify(compile(book), null, 2) + "\n");
    await writeFile(
      path.join(OUT_DIR, "index.json"),
      JSON.stringify({ $schema: "../schema/book-index.schema.json", $comment: "Built by tools/book/build.mjs; never edit by hand.", episodes: books.map((b) => ({ id: b.episode.id, title: b.episode.title, number: b.episode.number, scenes: b.scenes.length })) }, null, 2) + "\n"
    );
  }
  return { books, findings, failed };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("check");
  const { books, findings, failed } = await buildBook({ write: !check, draft: process.argv.includes("--draft") });
  for (const f of findings) console.log(`${f.level === "error" ? "ERROR" : "warn "} ${f.file}${f.line ? `:${f.line}` : ""}  ${f.message}`);
  const scenes = books.reduce((n, b) => n + b.scenes.length, 0);
  if (failed) {
    console.log(`\nThe Book has ${findings.filter((f) => f.level === "error").length} error(s); nothing written.`);
    process.exit(1);
  }
  console.log(`${check ? "CHECKED" : "BUILT"}: ${books.length} episode(s), ${scenes} scene(s), ${findings.length} warning(s)${check ? "" : ` -> ${path.relative(REPO, OUT_DIR)}`}.`);
}
