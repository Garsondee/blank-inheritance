// The launch board's report (tools/beads/board.mjs): the board in bd must never quietly go stale. These tests prove
// it counts each road's progress, names what waits on Ingram, and catches every way a card falls out of step: a
// scene that moved on in canon, a question canon settled or merged, a scene with no card, a card nobody touched,
// a date that passed. And that the session-start hook really runs it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { ROOT } from "../tools/story/lib.mjs";
import { boardReport, drift, stale, pastDue, INGRAM, STALE_DAYS } from "../tools/beads/board.mjs";

const TODAY = "2026-10-18";
const card = (o) => ({ status: "open", priority: 2, issue_type: "task", labels: [], updated_at: `${TODAY}T00:00:00Z`, ...o });

function canonOf({ scenes = {}, facts = {}, merged = {}, records = [] } = {}) {
  return {
    records: new Set(records),
    scenes: new Map(Object.entries(scenes)),
    facts: new Map(Object.entries(facts)),
    mergedInto: (id) => merged[id] ?? null,
    wantsCard: (id) => id.startsWith("episode-c1e1--"),
  };
}

const BOARD = [
  card({ id: "bi-m0", title: "Session 0: induction opens to the six", issue_type: "milestone", due_at: "2027-01-08T00:00:00Z" }),
  card({ id: "bi-m1", title: "Session 1: the first evening at the table", issue_type: "milestone", due_at: "2027-02-05T00:00:00Z" }),
  card({ id: "bi-e4", title: "Episode One, playable", issue_type: "epic" }),
  card({ id: "bi-e1", title: "Induction ready: the six can make their characters", issue_type: "epic" }),
  card({ id: "bi-e4.1", parent: "bi-e4", title: "Episode One: The Road In", assignee: INGRAM, labels: ["human", "stage:awaiting-read"], external_ref: "canon:episode-c1e1--the-road-in" }),
  card({ id: "bi-e4.2", parent: "bi-e4", title: "Episode One: The Gate", assignee: "Claude", labels: ["stage:unwritten"], external_ref: "canon:episode-c1e1--the-gate" }),
  card({ id: "bi-e1.1", parent: "bi-e1", title: "Read the questions", assignee: INGRAM, priority: 0, status: "closed" }),
  card({ id: "bi-e1.2", parent: "bi-e1", title: "Decide: something", issue_type: "decision", assignee: INGRAM, priority: 0, external_ref: "canon:watcher.why-plotted-early" }),
];
const CANON = canonOf({
  scenes: { "episode-c1e1--the-road-in": "awaiting-read", "episode-c1e1--the-gate": "unwritten", "episode-c1e2--as-discussed": "old-draft" },
  facts: { "watcher.why-plotted-early": "open" },
});

test("a board in step with canon reports its milestones, each road's progress and what waits on Ingram", () => {
  const lines = boardReport(BOARD, { canon: CANON, today: TODAY, ready: new Set(["bi-e4.2"]) });
  assert.equal(lines[0], "Launch board: Session 0 in 82 days (2027-01-08) · Session 1 in 110 days (2027-02-05).");
  assert.equal(lines[1], "  Induction 1/2 · Episode One 0/2.", "epics in road order, children counted by parent");
  assert.match(lines[2], /^  Waiting on Ingram: 2 \(P0: Decide: something\)\. Ready for Claude: 1\.$/);
  assert.equal(lines[3], "  Nothing out of step, stale or past due.");
});

test("a scene that moved on in canon is caught until its card's stage label follows", () => {
  const canon = canonOf({ scenes: { "episode-c1e1--the-road-in": "approved", "episode-c1e1--the-gate": "unwritten" }, facts: { "watcher.why-plotted-early": "open" } });
  const d = drift(BOARD, canon);
  assert.deepEqual(d, ["bi-e4.1 Episode One: The Road In: canon says approved, the card says awaiting-read"]);
  const lines = boardReport(BOARD, { canon, today: TODAY, full: true });
  assert.match(lines.join("\n"), /Needs attention: out of step with canon 1/);
  assert.match(lines.join("\n"), /drift: bi-e4\.1 /);
});

test("a question canon has settled or merged away asks for its card to close or move", () => {
  assert.deepEqual(drift(BOARD, canonOf({ scenes: { "episode-c1e1--the-road-in": "awaiting-read", "episode-c1e1--the-gate": "unwritten" }, facts: { "watcher.why-plotted-early": "decided" } })),
    ["bi-e1.2 Decide: something: settled in canon (decided); close the card"]);
  assert.deepEqual(drift(BOARD, canonOf({ scenes: { "episode-c1e1--the-road-in": "awaiting-read", "episode-c1e1--the-gate": "unwritten" }, merged: { "watcher.why-plotted-early": "watcher.contacts" } })),
    ["bi-e1.2 Decide: something: watcher.why-plotted-early was merged into watcher.contacts; point the card there"]);
});

test("an Episode One scene in the plan with no card is caught; other chapters' scenes are not carded one by one", () => {
  const canon = canonOf({ scenes: { "episode-c1e1--the-road-in": "awaiting-read", "episode-c1e1--the-gate": "unwritten", "episode-c1e1--new-scene": "unwritten", "episode-c1e2--as-discussed": "old-draft" }, facts: { "watcher.why-plotted-early": "open" } });
  assert.deepEqual(drift(BOARD, canon), ["episode-c1e1--new-scene (unwritten) is in the plan with no card"]);
});

test("a closed card is never drift, whatever canon says", () => {
  const closed = BOARD.map((c) => (c.id === "bi-e4.1" ? { ...c, status: "closed" } : c));
  assert.deepEqual(drift(closed, canonOf({ scenes: { "episode-c1e1--the-road-in": "approved", "episode-c1e1--the-gate": "unwritten" }, facts: { "watcher.why-plotted-early": "open" } })), []);
});

test(`a work card untouched for ${STALE_DAYS} days is stale; epics, milestones, closed and deferred cards never are`, () => {
  const old = "2026-10-01T00:00:00Z";
  const cards = [
    card({ id: "a", title: "old task", updated_at: old }),
    card({ id: "b", title: "old epic", issue_type: "epic", updated_at: old }),
    card({ id: "c", title: "old closed", status: "closed", updated_at: old }),
    card({ id: "d", title: "old iced", status: "deferred", updated_at: old }),
    card({ id: "e", title: "old pinned", status: "pinned", updated_at: old }),
    card({ id: "f", title: "fresh task" }),
  ];
  assert.deepEqual(stale(cards, TODAY).map((c) => c.id), ["a"]);
});

test("an open card whose due date has passed is past due, and a passed milestone says so in the first line", () => {
  const cards = [card({ id: "m", title: "Session 0: x", issue_type: "milestone", due_at: "2026-10-10T00:00:00Z" }), card({ id: "x", title: "done", status: "closed", due_at: "2026-10-01T00:00:00Z" })];
  assert.deepEqual(pastDue(cards, TODAY).map((c) => c.id), ["m"]);
  const lines = boardReport(cards, { canon: canonOf(), today: TODAY });
  assert.equal(lines[0], "Launch board: Session 0 8 days past 2026-10-10.");
  assert.match(lines.at(-1), /past due 1/);
});

test("the session-start hook runs the board report", () => {
  const settings = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude/settings.json"), "utf8"));
  const commands = (settings.hooks?.SessionStart || []).flatMap((h) => h.hooks || []).map((h) => h.command);
  assert.ok(commands.includes("node tools/beads/board-line.mjs"), "SessionStart runs node tools/beads/board-line.mjs");
  assert.equal(settings.env?.BEADS_ACTOR, "Claude", "Claude acts in bd as Claude, so a card's history shows who did what");
});

test("a card that points at one of her sources or a decision is not drift while the record exists", () => {
  const cards = [
    card({ id: "bi-x1", title: "Dynamic music", issue_type: "epic", external_ref: "canon:S002" }),
    card({ id: "bi-x2", title: "Follows a decision", external_ref: "canon:D097" }),
  ];
  assert.deepEqual(drift(cards, canonOf({ records: ["S002", "D097"] })), []);
  assert.deepEqual(drift(cards, canonOf({ records: ["D097"] })), ["bi-x1 Dynamic music: S002 is not in canon any more"], "a record that is gone is still drift");
});
