#!/usr/bin/env node
/**
 * `npm run book:improvised` -- bring the pages made at the table home (design/improvised-scenes.md section 3).
 *
 * The GM Book keeps each page made at the table as a record in the module's storage/ (`book-improv-*.json`); the harvest
 * pulls them into harvest/. This files the newest version of each page as `gm-book/improvised/<page id>.md`: the
 * record of what was run, in the Book's own grammar, for the debrief to read and turn into canon (its place made official
 * with the Map Finder, its people given world files, what happened filed as Finished facts). It is not an episode the Book
 * builds (gm-book/index.json does not list it), and a page already filed is rewritten only when a newer record of it
 * came home.
 *
 *   node tools/book/improvised.mjs            file what came home, and list it
 *   node tools/book/improvised.mjs --list     list only, write nothing
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { BOOK_HOME } from "../../module/blank-inheritance/scripts/core/book/edits.mjs";
import { improvIdFromFilename, latestImprov, placeWords, validateImprovRecord } from "../../module/blank-inheritance/scripts/core/book/improvise.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Every usable record in a folder (the harvest), and the files that were not. */
export function readImprovRecords(dir) {
  const records = [];
  const bad = [];
  if (!fs.existsSync(dir)) return { records, bad };
  for (const f of fs.readdirSync(dir).filter((n) => improvIdFromFilename(n))) {
    try {
      const r = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      const problems = validateImprovRecord(r);
      if (problems.length || `${r.id}.json` !== f) bad.push({ file: f, problems: problems.length ? problems : ["the file name does not match the record"] });
      else records.push(r);
    } catch (err) {
      bad.push({ file: f, problems: [err.message] });
    }
  }
  return { records, bad };
}

/** File the newest record of each page under `out`; returns what was written, kept and skipped. */
export function fileImprovised(records, out, { write = true } = {}) {
  const done = [];
  for (const r of latestImprov(records)) {
    const file = path.join(out, `${r.sceneId}.md`);
    const had = fs.existsSync(file) ? fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n") : null;
    const state = had === r.text ? "kept" : had === null ? "new" : "updated";
    if (write && state !== "kept") {
      fs.mkdirSync(out, { recursive: true });
      fs.writeFileSync(file, r.text);
    }
    done.push({ id: r.sceneId, title: r.title, at: r.at, by: r.by, place: placeWords(r.place), state, file: path.relative(REPO, file).replaceAll("\\", "/") });
  }
  return done;
}

function main() {
  const list = process.argv.includes("--list");
  const { records, bad } = readImprovRecords(path.join(REPO, "harvest"));
  for (const b of bad) console.error(`skipped ${b.file}: ${b.problems.join("; ")}`);
  if (!records.length) { console.log("No pages made at the table have come home. (Pull the harvest first: node tools/module-sync/sync-harvest.mjs)"); return; }
  const done = fileImprovised(records, path.join(REPO, BOOK_HOME, "improvised"), { write: !list });
  for (const d of done) console.log(`${list ? "" : `${d.state.padEnd(8)} `}${d.at.slice(0, 16).replace("T", " ")}  ${d.title}  ·  ${d.place}  ·  ${d.file}`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
