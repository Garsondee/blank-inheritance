// The launch board's report (tools/beads/board.mjs): the board in bd must never quietly go stale. These tests prove
// it counts each road's progress, names what waits on Ingram, and catches every way a card falls out of step: a card
// still pointing at the retired canon, a card nobody touched, a date that passed. And that the session-start hook really
// runs it. Until the canon cut (D189, 26 November 2026) it also checked cards against canon's plan and facts; it no
// longer reads canon at all.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { boardReport, oldRefs, stale, pastDue, INGRAM, STALE_DAYS } from "../tools/beads/board.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TODAY = "2026-10-18";
const card = (o) => ({ status: "open", priority: 2, issue_type: "task", labels: [], updated_at: `${TODAY}T00:00:00Z`, ...o });

const BOARD = [
  card({ id: "bi-m0", title: "Session 0: induction opens to the six", issue_type: "milestone", due_at: "2027-01-08T00:00:00Z" }),
  card({ id: "bi-m1", title: "Session 1: the first evening at the table", issue_type: "milestone", due_at: "2027-02-05T00:00:00Z" }),
  card({ id: "bi-e4", title: "Blank Inheritance 2.0: every scene down the line", issue_type: "epic" }),
  card({ id: "bi-e1", title: "Session 0, the Induction: the six can make their characters", issue_type: "epic" }),
  card({ id: "bi-e9", title: "The table: everything around the scenes", issue_type: "epic", status: "closed" }),
  card({ id: "bi-e4.1", parent: "bi-e4", title: "Episode One: The Road In", assignee: INGRAM, labels: ["human", "stage:awaiting-read"] }),
  card({ id: "bi-e4.2", parent: "bi-e4", title: "Episode One: The Gate", assignee: "Claude", labels: ["stage:unwritten"] }),
  card({ id: "bi-e1.1", parent: "bi-e1", title: "Read the questions", assignee: INGRAM, priority: 0, status: "closed" }),
  card({ id: "bi-e1.2", parent: "bi-e1", title: "Decide: something", issue_type: "decision", assignee: INGRAM, priority: 0, external_ref: "gh-212" }),
];

test("a board in step reports its milestones, each road's progress and what waits on Ingram", () => {
  const lines = boardReport(BOARD, { today: TODAY, ready: new Set(["bi-e4.2"]) });
  assert.equal(lines[0], "Launch board: Session 0 in 82 days (2027-01-08) · Session 1 in 110 days (2027-02-05).");
  assert.equal(lines[1], "  2.0 line 0/2 · Induction 1/2.", "open epics in road order, children counted by parent; a closed epic is left out");
  assert.match(lines[2], /^  Waiting on Ingram: 2 \(P0: Decide: something\)\. Ready for Claude: 1\.$/);
  assert.equal(lines[3], "  Nothing out of step, stale or past due.");
});

test("an open card whose external ref still names the retired canon is caught, to be pointed at its 2.0 home or closed (D189)", () => {
  const cards = [
    ...BOARD,
    card({ id: "bi-x1", title: "Episode One: The Tea House", labels: ["stage:unwritten"], external_ref: "canon:episode-c1e1--errand-tea-house" }),
    card({ id: "bi-x2", title: "Decide: whom the mayor really works for", issue_type: "decision", external_ref: "canon:mayor.allegiance" }),
    card({ id: "bi-x3", title: "Dynamic music", issue_type: "epic", external_ref: "canon:S002" }),
    card({ id: "bi-x4", title: "An old question, answered", external_ref: "canon:watcher.why-plotted-early", status: "closed" }),
  ];
  assert.deepEqual(oldRefs(cards), [
    "bi-x1 Episode One: The Tea House: its external ref canon:episode-c1e1--errand-tea-house names the retired canon; point it at its 2.0 home or close it",
    "bi-x2 Decide: whom the mayor really works for: its external ref canon:mayor.allegiance names the retired canon; point it at its 2.0 home or close it",
    "bi-x3 Dynamic music: its external ref canon:S002 names the retired canon; point it at its 2.0 home or close it",
  ], "a scene, a question and a source alike, and never a closed card");
  const lines = boardReport(cards, { today: TODAY, full: true }).join("\n");
  assert.match(lines, /Needs attention: point at the retired canon 3/);
  assert.match(lines, /old ref: bi-x1 /);
});

test("a card that points anywhere but canon is never an old ref", () => {
  assert.deepEqual(oldRefs([card({ id: "a", title: "a", external_ref: "gh-212" }), card({ id: "b", title: "b" }), card({ id: "c", title: "c", external_ref: "story:B1.C1.E1.S3" })]), []);
});

test("the board reads no canon: board.mjs and board-line.mjs import nothing from tools/story", () => {
  for (const f of ["board.mjs", "board-line.mjs"]) {
    const src = fs.readFileSync(path.join(ROOT, "tools", "beads", f), "utf8");
    assert.doesNotMatch(src, /from "\.\.\/story\//, `tools/beads/${f} imports nothing from tools/story`);
  }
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
  const lines = boardReport(cards, { today: TODAY });
  assert.equal(lines[0], "Launch board: Session 0 8 days past 2026-10-10.");
  assert.match(lines.at(-1), /past due 1/);
});

test("the session-start hook runs the board report", () => {
  const settings = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude/settings.json"), "utf8"));
  const commands = (settings.hooks?.SessionStart || []).flatMap((h) => h.hooks || []).map((h) => h.command);
  assert.ok(commands.includes("node tools/beads/board-line.mjs"), "SessionStart runs node tools/beads/board-line.mjs");
  assert.equal(settings.env?.BEADS_ACTOR, "Claude", "Claude acts in bd as Claude, so a card's history shows who did what");
});
