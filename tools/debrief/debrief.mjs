#!/usr/bin/env node
// The debrief (design/session-cycle.md §4; D119; the routine is /debrief).
//
//   node tools/debrief/debrief.mjs start
//       Retired with canon/ (D189, the canon cut, 26 November 2026): it refuses, and writes nothing. It pulled the harvest
//       home, wrote the evening's digest, drafted a report canon/reports/Rnnn.md and filed the pages made at the table into
//       canon/book/improvised/; run now, it would recreate both in the old store. 2.0 has no debrief of its own yet.
//   node tools/debrief/debrief.mjs evidence [--date YYYY-MM-DD]   reprint an evening's digest
//   node tools/debrief/debrief.mjs status                          the evenings the harvest holds (the session reports were
//       canon's, canon/reports, D119, and left with it in the canon cut)
//   --harvest <dir>  read another storage/ copy instead of harvest/ (a drill on the playtest rig's), with --no-pull
//
// It writes nothing, and reads nothing of canon/ or tools/story/ (D189).
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";

import { digest, evenings, gatherEvening } from "./core.mjs";
import { readImprovRecords } from "../book/improvised.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
/** Where the evening is read from: the harvest, or (--harvest) another storage/ copy, such as the playtest rig's for a drill. */
let HARVEST = path.join(ROOT, "harvest");
/** Harvested days before this are the build-and-test days, not evenings at the table. */
export const DEBRIEF_FROM = "2026-11-02";

const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } };
const dates = (dir, re) => (fs.existsSync(dir) ? fs.readdirSync(dir).map((f) => (f.match(re) || [])[1]).filter(Boolean).sort() : []);
const sessionDates = () => dates(path.join(HARVEST, "sessions"), /^(\d{4}-\d{2}-\d{2})\.json$/);
const bookDates = () => dates(HARVEST, /^book-state-(\d{4}-\d{2}-\d{2})\.json$/);

function load(date) {
  const sessions = sessionDates().map((d) => readJson(path.join(HARVEST, "sessions", d + ".json"))).filter(Boolean);
  const chats = dates(HARVEST, /^chat-(\d{4}-\d{2}-\d{2})\.json$/).map((d) => readJson(path.join(HARVEST, `chat-${d}.json`))).filter(Boolean);
  const bookStates = bookDates().map((d) => readJson(path.join(HARVEST, `book-state-${d}.json`))).filter(Boolean);
  const haunts = readJson(path.join(HARVEST, "haunts", "attitudes.json"));
  const improv = readImprovRecords(HARVEST).records;
  return gatherEvening({ date, sessions, chats, bookStates, haunts, improv });
}

const latest = () => [...sessionDates(), ...bookDates()].sort().pop() || new Date().toISOString().slice(0, 10);

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { date: { type: "string" }, session: { type: "string" }, "no-pull": { type: "boolean", default: false }, harvest: { type: "string" } },
  });
  const cmd = positionals[0] || "status";
  if (values.harvest) HARVEST = path.resolve(values.harvest);

  if (cmd === "start") {
    console.error(
      "debrief: start is retired with canon/ (D189, the canon cut). It drafted the evening's report in canon/reports/ and filed " +
        "the pages made at the table in canon/book/improvised/, and both homes went with the old plot's store, so it writes nothing. " +
        "The pages made at the table: npm run book:improvised (into gm-book/improvised/). An evening's digest: " +
        "node tools/debrief/debrief.mjs evidence --date <date>."
    );
    process.exitCode = 1;
    return;
  }
  if (cmd === "evidence") {
    process.stdout.write(digest(load(values.date || latest())));
    return;
  }
  if (cmd === "status") {
    console.log("The session reports were canon's (canon/reports, D119), and left with it in the canon cut (D189): there are none to list.");
    const held = evenings({ sessionDates: sessionDates(), bookDates: bookDates(), reports: [] }).filter((d) => d >= DEBRIEF_FROM);
    console.log(held.length ? `Evenings in the harvest: ${held.join(", ")}  (each one's digest: node tools/debrief/debrief.mjs evidence --date <date>)` : "No evenings in the harvest.");
    return;
  }
  console.error(`unknown command "${cmd}": start | evidence | status`);
  process.exitCode = 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
