// The debrief (design/session-cycle.md §4; D119): the harvest becomes a digest and a draft report, and a report's
// Finished facts are held to their rules by the story check.
import { test } from "node:test";
import assert from "node:assert/strict";

import { digest, evenings, gatherEvening, nextDay, reportSkeleton } from "../tools/debrief/core.mjs";
import { checkReports, nextReportId, parseReport } from "../tools/story/reports.mjs";

const at = (t) => `2027-02-08T${t}:00.000Z`;
const sessions = [{
  date: "2027-02-08",
  entries: [
    { at: at("19:05"), text: "Live: The Road In.", context: { subject: "book:episode-c1e1--the-road-in" } },
    { at: at("19:40"), text: "Gave: The acceptance letter.", context: { subject: "book:episode-c1e1--the-road-in/letter" } },
    { at: at("19:52"), text: "Closed The Road In: they kept the letter.", context: { subject: "book:episode-c1e1--the-road-in" } },
    { at: at("20:10"), tag: "meant", text: "Pippa's character lied to Vetch and the table loved it.", context: { scene: "02. Assembly", subject: null } },
  ],
}, { date: "2027-02-09", entries: [{ at: "2027-02-09T00:20:00.000Z", text: "Live: Assembly.", context: { subject: "book:episode-c1e1--assembly" } }] },
{ date: "2026-10-07", entries: [{ at: "2026-10-07T02:12:38.067Z", text: "night of day 1.", context: {} }] }];
const chats = [{ date: "2027-02-08", entries: [{ at: at("19:30"), author: "Pip", speaker: "Aoi", text: "Deception Check\nModifier +5", rolls: [{ total: 21 }], check: null }] }];
const bookStates = [{ savedAt: "2027-02-09T00:30:00.000Z", state: { flags: { "kept-the-letter": { by: "episode-c1e1--the-road-in/letter", who: ["Aoi"] } }, picks: {}, attitudes: { vetch: "unfriendly" }, landings: {}, clocks: {}, events: [] } }];

test("an evening runs past midnight and keeps only its own days", () => {
  assert.equal(nextDay("2027-02-28"), "2027-03-01");
  const e = gatherEvening({ date: "2027-02-08", sessions, chats, bookStates });
  assert.deepEqual(e.scenes.map((s) => s.id), ["episode-c1e1--the-road-in", "episode-c1e1--assembly"]);
  assert.equal(e.scenes[0].landing, "they kept the letter");
  assert.equal(e.scenes[1].closed, null, "a scene never closed is said to be open");
  assert.equal(e.notes.length, 1, "the GM's own line, and nothing from another day");
  assert.equal(e.rolls[0].total, 21);
  assert.equal(e.flags[0].flag, "kept-the-letter");
  assert.equal(e.attitudes[0].step, "unfriendly");
});

test("the digest says what the harvest holds and what it can't know", () => {
  const text = digest(gatherEvening({ date: "2027-02-08", sessions, chats, bookStates }));
  assert.match(text, /`episode-c1e1--the-road-in` · The Road In: live 19:05, closed 19:52, landed: they kept the letter/);
  assert.match(text, /never closed/);
  assert.match(text, /Pippa's character lied/);
  assert.match(text, /What the harvest can't know/);
  assert.match(digest(gatherEvening({ date: "2030-01-01" })), /Nothing: no session log/);
});

test("a draft report is a report the check reads, with the evening's scenes and flags in it", () => {
  const e = gatherEvening({ date: "2027-02-08", sessions, chats, bookStates });
  const text = reportSkeleton({ id: "R001", date: "2027-02-08", session: "x", evening: e });
  const r = parseReport(text, "R001.md");
  assert.equal(r.title, "Session X");
  assert.equal(r.state, "draft");
  assert.deepEqual(r.episodes, ["c1e1"]);
  assert.deepEqual(r.scenes, ["episode-c1e1--the-road-in", "episode-c1e1--assembly"]);
  assert.match(text, /`kept-the-letter`/);
  assert.equal(nextReportId({ reports: [r] }), "R002");
  assert.deepEqual(checkReports({ reports: [r] }, { facts: new Map(), scenesKnown: null }).filter((p) => p.level === "error"), []);
});

test("a Finished fact is ink, cites its report, is listed there, and the report holds her words", () => {
  const report = (quote) => parseReport([
    "# R001 · 2027-02-08 · Session 1", "played: 2027-02-08", "state: draft", "",
    "## Ingram", "", quote ? "> They kept the letter and Vetch never forgave them." : "", "",
    "## Finished", "", "- `vetch.the-letter-grudge` — Vetch holds the kept letter against them.", "",
  ].join("\n"), "R001.md");
  const fact = (meta) => new Map([["vetch.the-letter-grudge", { id: "vetch.the-letter-grudge", entity: "vetch", status: "decided", source: ["R001"], meta: { finished: "R001", ...meta } }]]);
  const errors = (r, facts) => checkReports({ reports: [r] }, { facts, scenesKnown: null }).filter((p) => p.level === "error").map((p) => p.message);
  assert.deepEqual(errors(report(true), fact({})), []);
  assert.ok(errors(report(false), fact({})).some((m) => /none of her words/.test(m)));
  const sketch = new Map([["vetch.the-letter-grudge", { id: "vetch.the-letter-grudge", entity: "vetch", status: "sketch", source: ["R001"], meta: { finished: "R001" } }]]);
  assert.ok(errors(report(true), sketch).some((m) => /is ink/.test(m)));
  assert.ok(errors(report(true), new Map()).some((m) => /not a fact/.test(m)));
  const confirmedWithout = parseReport("# R002 · 2027-02-15 · Session 2\nstate: confirmed\n", "R002.md");
  assert.ok(errors(confirmedWithout, new Map()).some((m) => /confirmed report needs her words/.test(m)));
});

test("evenings with no report are found, a report covering its night and the morning after", () => {
  const r = { played: "2027-02-08" };
  assert.deepEqual(evenings({ sessionDates: ["2027-02-08", "2027-02-09", "2027-02-15"], bookDates: ["2027-02-15"], reports: [r] }), ["2027-02-15"]);
});

test("a page made at the table is in the digest and the report, and files home as a page", async () => {
  const { improvPageText, improvSceneId, makeImprovRecord } = await import("../module/blank-inheritance/scripts/core/book/improvise.mjs");
  const { fileImprovised } = await import("../tools/book/improvised.mjs");
  const fs = await import("node:fs");
  const os = await import("node:os");
  const path = await import("node:path");
  const madeAt = at("20:30");
  const id = improvSceneId("The noodle cart", madeAt);
  const text = improvPageText({ title: "The noodle cart", place: { kind: "building", buildingId: "604d0eb1dfcec01e", describe: "A restaurant, 120 m from The Paper Lantern (116 m²)." }, newPeople: [{ name: "Old Lin", is: "keeps the cart" }], checks: [{ skill: "Diplomacy", dc: 15, gets: "Who asked about the drains." }] }, { id, madeAt });
  const record = makeImprovRecord({ sceneId: id, title: "The noodle cart", text, place: { kind: "building", buildingId: "604d0eb1dfcec01e", describe: "A restaurant, 120 m from The Paper Lantern (116 m²)." }, at: madeAt, rand: "abcd12" });
  const live = { date: "2027-02-08", entries: [{ at: at("20:31"), text: "Live: The noodle cart.", context: { subject: `book:${id}` } }] };
  const e = gatherEvening({ date: "2027-02-08", sessions: [live], improv: [record] });
  assert.equal(e.improvised[0].newPeople[0], "Old Lin");
  assert.match(digest(e), /## Made at the table[\s\S]*`improv-20270208-the-noodle-cart` · The noodle cart \(20:30\): A restaurant, 120 m from The Paper Lantern \(116 m²\)\. \[building 604d0eb1dfcec01e\]/);
  assert.match(digest(e), /check: Diplomacy DC 15: Who asked about the drains\./);
  assert.match(reportSkeleton({ id: "R001", date: "2027-02-08", session: 1, evening: e }), /### improv-20270208-the-noodle-cart · The noodle cart \(made at the table\)\n\nWhere: A restaurant/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "improv-"));
  try {
    assert.equal(fileImprovised([record], dir)[0].state, "new");
    assert.equal(fs.readFileSync(path.join(dir, `${id}.md`), "utf8"), text);
    assert.equal(fileImprovised([record], dir)[0].state, "kept", "filed once, kept after");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the debrief's start is retired with canon/ (D189): it refuses, and writes nothing, so neither canon/book nor canon/reports comes back", async () => {
  const { spawnSync } = await import("node:child_process");
  const fs = await import("node:fs");
  const os = await import("node:os");
  const path = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const harvest = fs.mkdtempSync(path.join(os.tmpdir(), "debrief-retired-"));
  const there = () => ["book", "reports"].filter((d) => fs.existsSync(path.join(repo, "canon", d)));
  try {
    const before = there();
    // --no-pull and a scratch harvest: never the server, never the real harvest, whatever start once did.
    const run = spawnSync(process.execPath, [path.join(repo, "tools", "debrief", "debrief.mjs"), "start", "--no-pull", "--harvest", harvest], { cwd: repo, encoding: "utf8" });
    assert.equal(run.status, 1, "start refuses");
    assert.match(run.stderr, /retired with canon\/ \(D189/);
    assert.match(run.stderr, /npm run book:improvised \(into gm-book\/improvised\/\)/, "it says where the pages made at the table go now");
    assert.deepEqual(there(), before, "no canon/book or canon/reports is made");
    assert.deepEqual(fs.readdirSync(harvest), [], "and nothing is written in the harvest either");
    const src = fs.readFileSync(path.join(repo, "tools", "debrief", "debrief.mjs"), "utf8");
    assert.doesNotMatch(src, /"canon", "(book|reports)"/, "no path into the old store is left in it");
  } finally {
    fs.rmSync(harvest, { recursive: true, force: true });
  }
});
