// The old report checker (tools/story/reports.mjs, D119): a draft report is a report the check reads, and a Finished fact is held to
// its rules. Moved from test/debrief.test.mjs on 26 November 2026 (D189, the canon cut), so that it leaves with tools/story: the
// session reports were canon's (canon/reports), and nothing live writes or reads them any more.
import { test } from "node:test";
import assert from "node:assert/strict";

import { gatherEvening, reportSkeleton } from "../../tools/debrief/core.mjs";
import { checkReports, nextReportId, parseReport } from "../../tools/story/reports.mjs";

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
