#!/usr/bin/env node
/**
 * Copy the GM Book's code and compiled pages into the playtest rig's Foundry, for fast iteration
 * (node tools/book/push-rig.mjs, then reload the page). The real, verified copy is still `pt build`: this only saves the
 * minutes a full build takes while the Book is being made. It copies the module's scripts, templates, styles, language
 * file and manifest, and data/book, and nothing else. Then it builds the whole Book straight into the rig, over that
 * copy: the pages still on the line (`rig only: yes`, tools/book/build.mjs) are the rig's alone, and never in data/book.
 */
import { cpSync, existsSync } from "node:fs";
import path from "node:path";
import { MODULE_DIR, REPO } from "../playtest/paths.mjs";
import { buildBook } from "./build.mjs";

const src = path.join(REPO, "module", "blank-inheritance");
for (const part of ["scripts", "templates", "styles", "lang", "module.json", "rules"]) cpSync(path.join(src, part), path.join(MODULE_DIR, part), { recursive: true });
// The improv kit's libraries (design/improv-kit.md): the staged backdrops and portraits, and the files the Book reads them by.
for (const part of ["assets/backdrops", "assets/people"]) if (existsSync(path.join(src, part))) cpSync(path.join(src, part), path.join(MODULE_DIR, part), { recursive: true });
for (const name of ["backdrops.json", "npc-archetypes.json"]) cpSync(path.join(REPO, "data", "campaign", name), path.join(MODULE_DIR, "data", "campaign", "campaign", name));
const book = path.join(REPO, "data", "book");
if (existsSync(book)) cpSync(book, path.join(MODULE_DIR, "data", "campaign", "book"), { recursive: true });
// The map files the Book reads to find a place for a scene made at the table (design/improvised-scenes.md).
for (const name of ["buildings-index.json", "building-uses.json"]) {
  const from = path.join(REPO, "data", "map", name);
  if (existsSync(from)) cpSync(from, path.join(MODULE_DIR, "data", "campaign", "map", name));
}
const encounters = path.join(REPO, "data", "encounters");
if (existsSync(encounters)) cpSync(encounters, path.join(MODULE_DIR, "data", "campaign", "encounters"), { recursive: true });
console.log(`pushed the module's code, data/book, data/encounters and the map's buildings to ${path.relative(REPO, MODULE_DIR)}`);

// The whole Book, the pages on the line included, compiled into the rig over the copy of data/book.
const rig = await buildBook({ rig: true });
for (const f of rig.findings.filter((f) => f.level === "error")) console.log(`ERROR ${f.file}${f.line ? `:${f.line}` : ""}  ${f.message}`);
if (rig.failed) {
  console.log("The Book has errors, so the rig still has the live Book from data/book: fix them and push again.");
  process.exitCode = 1;
} else {
  const count = (set) => set.reduce((n, b) => n + b.scenes.length, 0);
  const onTheLine = count(rig.books) - count(rig.live);
  console.log(`built the whole Book into the rig: ${count(rig.books)} page(s), ${onTheLine} of them on the line (rig only: yes) and in the rig only`);
}
