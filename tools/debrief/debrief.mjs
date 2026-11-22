#!/usr/bin/env node
// The debrief (design/session-cycle.md §4; D119; the routine is /debrief).
//
//   node tools/debrief/debrief.mjs start [--date YYYY-MM-DD] [--session 1|x] [--no-pull]
//       Pull the harvest home, gather the evening, write its digest to harvest/debrief/<date>.md and, if no report
//       covers that evening yet, a draft report canon/reports/Rnnn.md. Prints both paths.
//   node tools/debrief/debrief.mjs evidence [--date YYYY-MM-DD]   reprint an evening's digest
//   node tools/debrief/debrief.mjs status                          every report, what is still open, evenings with none
//   --harvest <dir>  read another storage/ copy instead of harvest/ (a drill on the playtest rig's), with --no-pull
//
// It writes nothing but the digest and a new draft: the report's words are written in the debrief, with her.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";

import { digest, evenings, gatherEvening, reportSkeleton } from "./core.mjs";
import { loadReports, nextReportId } from "../story/reports.mjs";
import { fileImprovised, readImprovRecords } from "../book/improvised.mjs";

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
  const { reports, problems } = loadReports(ROOT);
  for (const p of problems) console.error(`${p.level}: ${p.where}: ${p.message}`);

  if (cmd === "start") {
    if (!values["no-pull"]) {
      console.log("Pulling the harvest from the server…");
      const r = spawnSync(process.execPath, [path.join(ROOT, "tools/module-sync/sync-harvest.mjs")], { cwd: ROOT, stdio: "inherit" });
      if (r.status !== 0) console.log("The pull failed: working from what is already home. Say so to her.");
    }
    const made = fileImprovised(readImprovRecords(HARVEST).records, path.join(ROOT, "canon", "book", "improvised"));
    if (made.some((m) => m.state !== "kept")) console.log(`Made at the table: ${made.filter((m) => m.state !== "kept").map((m) => m.title).join(", ")} (filed in canon/book/improvised/)`);
    const date = values.date || latest();
    const evening = load(date);
    fs.mkdirSync(path.join(HARVEST, "debrief"), { recursive: true });
    const digestPath = path.join(HARVEST, "debrief", `${date}.md`);
    fs.writeFileSync(digestPath, digest(evening));
    console.log(`Digest: ${path.relative(ROOT, digestPath)}`);
    const existing = reports.find((r) => r.played === date);
    if (existing) { console.log(`Report: canon/reports/${existing.file} (already exists, ${existing.state}): continue it.`); return; }
    const id = nextReportId({ reports });
    fs.mkdirSync(path.join(ROOT, "canon", "reports"), { recursive: true });
    const file = path.join(ROOT, "canon", "reports", id + ".md");
    fs.writeFileSync(file, reportSkeleton({ id, date, session: values.session ?? null, evening }));
    console.log(`Report: canon/reports/${id}.md (new draft, ${evening.scenes.length} scene(s) from the Book)`);
    return;
  }
  if (cmd === "evidence") {
    process.stdout.write(digest(load(values.date || latest())));
    return;
  }
  if (cmd === "status") {
    if (!reports.length) console.log("No session reports yet.");
    for (const r of reports) {
      const todo = r.todo.filter((t) => !t.done).length;
      console.log(`${r.id} · ${r.played} · ${r.title} · ${r.state}${r.open.length ? ` · ${r.open.length} question(s) open` : ""}${todo ? ` · ${todo} to prepare` : ""} · ${r.finished.length} Finished`);
    }
    const left = evenings({ sessionDates: sessionDates(), bookDates: bookDates(), reports }).filter((d) => d >= DEBRIEF_FROM);
    if (left.length) console.log(`Evenings with no report: ${left.join(", ")}  (node tools/debrief/debrief.mjs start --date <date>)`);
    return;
  }
  console.error(`unknown command "${cmd}": start | evidence | status`);
  process.exitCode = 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
