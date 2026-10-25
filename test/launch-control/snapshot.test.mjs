// The whole snapshot built from a small world: every number the panel shows is pinned here.
import { test } from "node:test";
import assert from "node:assert/strict";

import { buildSnapshot, lineOf } from "../../tools/launch-control/core/snapshot.mjs";
import { contextText } from "../../tools/launch-control/core/context.mjs";
import { emptyState, setToday } from "../../tools/launch-control/core/state.mjs";
import { input, safe } from "./fixture.mjs";

const snap = (over) => buildSnapshot(input(over));
const row = (s, id) => s.scenes.rows.find((r) => r.id === `episode-c1e1--${id}`);

test("the clock counts the days to each gate, nearest first", () => {
  const s = snap();
  assert.deepEqual(s.clock.gates.map((g) => [g.name, g.days, g.dateText]), [["Session 0", 81, "Fri 8 Jan"], ["Session 1", 109, "Fri 5 Feb"]]);
  assert.equal(s.today, "2026-10-19");
  assert.equal(s.v, 1);
});

test("what waits on her: eight items, the P0 decision first, each with minutes and a reason", () => {
  const s = snap();
  assert.equal(s.queue.totals.count, 8);
  assert.equal(s.next.id, "bi-bm3.1");
  assert.equal(s.queue.items[0].id, "bi-bm3.1");
  assert.ok(s.queue.items.every((i) => i.minutes > 0 && i.why.length > 10));
  assert.equal(s.queue.items.find((i) => i.id === "bi-se9.2").blockedBy[0].id, "bi-se9.1");
  assert.equal(s.next.alternatives.length, 3);
  assert.ok(!s.next.alternatives.includes("bi-se9.2"));
});

test("the roads show progress and whose move it is", () => {
  const s = snap();
  const ep1 = s.epics.find((e) => e.key === "episode-one");
  assert.equal(ep1.gate, "Session 1");
  assert.equal(ep1.waitingOnYou, 3);
  assert.equal(ep1.total, 6);
  assert.equal(ep1.done, 1);
  assert.equal(ep1.claudeReady, 1);
  assert.equal(s.epics[0].key, "induction");
  assert.equal(s.claude.readyCount, 1);
  assert.deepEqual(s.claude.busy.map((b) => b.id), ["bi-cl.1"]);
  assert.deepEqual(s.board.iced.map((i) => i.id), ["bi-ice"]);
});

test("each scene row answers the ladder, with the first missing thing named", () => {
  const s = snap();
  const assembly = row(s, "assembly");
  assert.equal(assembly.rungs.reread.state, "warn");
  assert.equal(assembly.rungs.checks.state, "fail");
  assert.equal(assembly.step.rung, "reread");
  assert.deepEqual(assembly.missing, ["reread", "checks", "read"]);
  assert.equal(assembly.card.id, "bi-bm3.12");
  assert.equal(assembly.n, 3);

  const kit = row(s, "kit-issue");
  assert.equal(kit.rungs.placed.state, "fail");
  assert.equal(kit.rungs.seams.state, "fail");
  assert.equal(kit.rungs.reread.state, "todo");
  assert.ok(kit.seam.notes.some((n) => /silent hard cut/.test(n.why)));

  const ferry = row(s, "way-in-ferry");
  assert.equal(ferry.rungs.written.state, "todo");
  assert.equal(ferry.state, "unwritten");
  assert.equal(ferry.group, "ways-in");
  assert.equal(ferry.readMinutes, null);

  assert.equal(s.scenes.rows.find((r) => r.id === "episode-c1e2--the-board").rungs.written.state, "warn");
});

test("a scene row says where its pieces live, and each problem says where to mend it", () => {
  const s = snap();
  const assembly = row(s, "assembly");
  assert.deepEqual(assembly.files, { plan: { path: "canon/plan/chapter-01.md", line: 27 }, scene: "canon/scenes/episode-c1e1--assembly.json", reread: "canon/scenes/episode-c1e1--assembly.reread.md", place: "the-drill-hall" });
  assert.deepEqual(assembly.rungs.checks.items, [
    { tag: "S1", pass: "seam", text: "opens with no locationRef and is not `scattered` -- every other state owes a real coordinate", state: "fail", file: "canon/scenes/episode-c1e1--assembly.json" },
    { tag: "P2", pass: "place", text: "marked approximate -- a guess recorded as a fact is how a map stops being trustworthy", state: "fail", file: "data/locations/the-drill-hall.json" },
  ]);
  const kit = row(s, "kit-issue");
  assert.equal(kit.files.scene, "canon/scenes/episode-c1e1--kit-issue.json");
  const promised = kit.rungs.seams.items.find((i) => i.point);
  assert.deepEqual([promised.point, promised.file], ["nobu.off-book", "canon/world/nobu.md"]);
  const ferry = row(s, "way-in-ferry");
  assert.deepEqual(ferry.files, { plan: { path: "canon/plan/chapter-01.md", line: 26 }, scene: null, reread: null, place: null });
  assert.equal(row(s, "from-up-here").rungs.checks.items, undefined);
});

test("the totals count the path the table walks, and nothing is ready yet", () => {
  const s = snap();
  assert.deepEqual(s.scenes.totals, { total: 6, written: 4, ready: 0, seamFail: 1, seamWarn: 1, changed: 0, unwritten: 1, rests: { total: 0, written: 0, ready: 0 } });
  assert.deepEqual(s.scenes.episodes.map((e) => [e.id, e.total, e.written, e.ready]), [["c1e1", 5, 4, 0], ["c1e2", 1, 0, 0]]);
  assert.equal(s.scenes.definition.proposed, true);
  assert.equal(s.scenes.definition.decided, false);
  assert.equal(s.buffer.readyScenes, 0);
});

test("a scene's reading time comes from its words and its re-read; scenes no card asks her to read are counted as hidden work", () => {
  const s = snap();
  assert.equal(row(s, "assembly").readMinutes, Math.ceil(1200 / 200 + 600 / 300) + 3);
  assert.deepEqual(s.scenes.hidden.ids.sort(), ["episode-c1e1--from-up-here", "episode-c1e1--the-road-in"]);
  assert.equal(s.scenes.hidden.minutes, row(s, "from-up-here").readMinutes + row(s, "the-road-in").readMinutes);
  assert.equal(s.queue.items.find((i) => i.id === "bi-bm3.12").minutes, row(s, "assembly").readMinutes);
});

test("pace puts her minutes against the days: Session 1 includes Session 0, the reading to come, and the hidden reading", () => {
  const s = snap();
  const [p0, p1] = s.pace;
  assert.equal(p0.gate, "Session 0");
  assert.equal(p1.cumulativeMinutes, p0.minutes + s.queue.items.filter((i) => i.gate === "Session 1").reduce((n, i) => n + i.minutes, 0));
  assert.equal(p1.laterMinutes, 1 * 12);
  assert.equal(p1.unlistedMinutes, s.scenes.hidden.minutes);
  assert.equal(p1.totalMinutes, p1.cumulativeMinutes + p1.laterMinutes + p1.unlistedMinutes);
  assert.ok(p1.fits);
});

test("a read receipt that matches keeps a scene unchanged; one that does not marks it changed", () => {
  const state = emptyState();
  state.receipts["episode-c1e1--assembly"] = { hash: "cccc", at: "2026-10-19T09:00:00Z" };
  state.receipts["episode-c1e1--kit-issue"] = { hash: "old", at: "2026-10-19T09:00:00Z" };
  const s = snap({ state });
  assert.equal(row(s, "assembly").changed, false);
  assert.equal(row(s, "assembly").rungs.read.state, "ok");
  assert.equal(row(s, "assembly").rungs.unchanged.state, "ok");
  assert.equal(row(s, "kit-issue").changed, true);
  assert.equal(row(s, "kit-issue").rungs.unchanged.state, "warn");
  assert.equal(s.scenes.totals.changed, 1);
});

test("a run counts only for the version that was played", () => {
  const state = emptyState();
  state.runs["episode-c1e1--assembly"] = { hash: "cccc", at: "2026-10-19" };
  state.runs["episode-c1e1--kit-issue"] = { hash: "stale", at: "2026-10-19" };
  const s = snap({ state });
  assert.equal(row(s, "assembly").rungs.run.state, "ok");
  assert.equal(row(s, "kit-issue").rungs.run.state, "todo");
});

test("her definition of ready, once set, is used and counts as decided", () => {
  const state = emptyState();
  state.config.required = ["written", "reread"];
  const s = snap({ state });
  assert.deepEqual(s.scenes.definition.required, ["written", "reread"]);
  assert.equal(s.scenes.definition.proposed, false);
  assert.equal(s.scenes.definition.decided, true);
  assert.equal(row(s, "from-up-here").ready, true);
  assert.equal(s.scenes.totals.ready, 1);
  assert.equal(s.buffer.readyScenes, 1);
});

test("today's three: chosen ones appear with their ticks, and a card that has closed counts as done", () => {
  const state = emptyState();
  setToday(state, "2026-10-19", ["bi-bm3.1", "bi-done", "bi-dah.2"]);
  state.today.done = ["bi-dah.2"];
  const s = snap({ state });
  assert.deepEqual(s.plan.items.map((i) => [i.id, i.done, i.gone]), [["bi-bm3.1", false, false], ["bi-done", true, true], ["bi-dah.2", true, false]]);
  assert.equal(s.plan.allDone, false);
  assert.ok(s.plan.proposed.length >= 1);
  state.today.done = ["bi-bm3.1", "bi-dah.2"];
  assert.equal(snap({ state }).plan.allDone, true);
  assert.equal(snap({ state: { ...emptyState(), today: { date: "2026-10-18", ids: ["bi-bm3.1"], done: [] } } }).plan.items.length, 0);
});

test("putting something off moves the next move on", () => {
  const state = emptyState();
  state.snoozed["bi-bm3.1"] = "2026-10-21";
  const s = snap({ state });
  assert.notEqual(s.next.id, "bi-bm3.1");
  assert.equal(s.queue.items.find((i) => i.id === "bi-bm3.1").snoozedUntil, "2026-10-21");
});

test("safety, worries and the plot are carried through", () => {
  const s = snap();
  assert.equal(s.safety.lights.length, 4);
  assert.equal(s.safety.worst, "amber");
  assert.equal(s.worries.find((w) => w.id === "bad-scene").light, "red");
  assert.equal(s.worries.find((w) => w.id === "done").light, "amber");
  assert.deepEqual(s.plot.decisionsDue.map((d) => d.id), ["nozomi.what-she-says"]);
  assert.equal(s.plot.toldUnused, 2);
  assert.equal(s.plot.merges.waiting, 3);
  assert.equal(s.safety.git.branch, "master");
});

test("a failed probe is grey and the rest of the panel still draws", () => {
  const s = snap({ git: null, deploy: null, autosync: null, edits: null });
  assert.deepEqual(s.safety.lights.map((l) => l.light), ["grey", "grey", "grey", "amber"]);
  assert.equal(s.safety.worst, "amber");
});

test("briefs, parked thoughts, focus and hand-off notes travel with the snapshot", () => {
  const state = emptyState();
  state.briefs = [{ id: "b1", kind: "notice", title: "FYI", status: "open" }, { id: "b2", kind: "notice", title: "Old", status: "answered" }];
  state.parked = [{ id: "p1", text: "later", done: false }, { id: "p2", text: "gone", done: true }];
  state.focus = { id: "episode-c1e1--assembly", title: "Assembly", note: "", at: "t" };
  state.handoff = [{ text: "first", at: "2026-10-19T09:00:00Z", by: "claude" }, { text: "second", at: "2026-10-19T10:00:00Z", by: "claude" }];
  const s = snap({ state });
  assert.deepEqual(s.briefs.open.map((b) => b.id), ["b1"]);
  assert.deepEqual(s.briefs.recent.map((b) => b.id), ["b2"]);
  assert.deepEqual(s.parked.map((p) => p.id), ["p1"]);
  assert.equal(s.focus.title, "Assembly");
  assert.equal(s.handoff[0].text, "second");
});

test("the same inputs always make the same snapshot, and it is plain JSON", () => {
  const a = snap();
  const b = snap();
  assert.deepEqual(a, b);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.ok(JSON.stringify(a).length < 200_000);
});

test("the one-line summary and the brief for Claude say where things stand", () => {
  const s = snap();
  assert.match(lineOf(s), /^Session 0 in 81 days · waiting on you: 8 \(about \d+ h\) · 0\/4 written scenes ready to run · check safety$/);
  const text = contextText({ ...s, errors: ["canon: boom"] });
  assert.match(text, /^LAUNCH CONTROL, 2026-10-19 22:30 UTC\nSession 0 in 81 days \(Fri 8 Jan\) · Session 1 in 109 days \(Fri 5 Feb\)/);
  assert.match(text, /WAITING ON INGRAM: 8 items/);
  assert.match(text, /Next move: bi-bm3\.1 Decide: what 'ready' means for a scene\./);
  assert.match(text, /Ready means: written, reread, checks, placed, seams, read, unchanged \(a proposal; her call, bi-bm3\.1\)/);
  assert.match(text, /PROBLEMS READING: canon: boom/);
  // a stamp written in her own zone names that zone, instead of calling it UTC
  assert.match(contextText({ ...s, at: "2026-10-20T00:34:10+01:00" }), /^LAUNCH CONTROL, 2026-10-20 00:34 UTC\+01:00\n/);
  assert.match(contextText({ ...s, at: "2026-10-20T00:34:10-05:00" }), /^LAUNCH CONTROL, 2026-10-20 00:34 UTC-05:00\n/);
  assert.equal(safe.git.branch, "master");
});

test("a new session starts with a few plain lines: where things stand, the next move, where the last one stopped", async () => {
  const { sessionStartText } = await import("../../tools/launch-control/core/context.mjs");
  const state = emptyState();
  setToday(state, "2026-10-19", ["bi-bm3.1", "bi-dah.2"]);
  state.today.done = ["bi-dah.2"];
  state.briefs = [{ id: "b1", kind: "decision", title: "Who is Taka?", status: "open" }];
  state.parked = [{ id: "p1", text: "later", done: false }];
  state.handoff = [{ text: "Stopped after the Errand.", at: "2026-10-19T09:00:00Z", by: "claude" }];
  const text = sessionStartText(snap({ state }));
  assert.match(text, /^Launch Control: Session 0 in 81 days/);
  assert.match(text, /Next move for Ingram: bi-bm3\.1 Decide: what 'ready' means for a scene\./);
  assert.match(text, /Today's three: 1 of 2 done\./);
  assert.match(text, /Waiting for her answer in the pane: b1 Who is Taka\?/);
  assert.match(text, /Parked thoughts: 1/);
  assert.match(text, /Where the last session stopped \(2026-10-19 09:00\): Stopped after the Errand\./);
  assert.match(text, /post_brief/);
  assert.ok(text.split("\n").length <= 12);
});
