// The plan's hand-offs, "has it changed since I read it", and the Ladder.
import { test } from "node:test";
import assert from "node:assert/strict";

import { kindOfScene, parsePlanNote, problemsByScene, resolveAfter, seamsOf } from "../../tools/launch-control/core/plan.mjs";
import { diffLines, flattenDocs, hashLines, proseWords, summariseDiff, wordCount } from "../../tools/launch-control/core/drift.mjs";
import { DEFAULT_REQUIRED, MARK, RUNGS, evaluateLadder, nextStep } from "../../tools/launch-control/core/ladder.mjs";

const row = (id, over = {}) => ({ id, title: id, day: 1, time: "morning", state: "awaiting-read", note: "", ...over });

test("a plan note splits into its fields, and the lead text is kept", () => {
  const f = parsePlanNote("Seat 1, one player. // Arrive: a ferry. // Do: a check. // After: c1e1--the-road-in // Branch: any order // Group: ways-in // Kind: light // Fight: yes");
  assert.equal(f.lead, "Seat 1, one player.");
  assert.equal(f.arrive, "a ferry.");
  assert.equal(f.after, "c1e1--the-road-in");
  assert.equal(f.group, "ways-in");
  assert.equal(f.anyorder, undefined);
  assert.deepEqual(kindOfScene(f), { kind: "light", fight: true });
  assert.deepEqual(kindOfScene({ kind: "weird" }), { kind: "light", fight: false });
  assert.deepEqual(resolveAfter("c1e1--x"), { id: "episode-c1e1--x" });
  assert.deepEqual(resolveAfter("group:ways-in"), { group: "ways-in" });
  assert.equal(resolveAfter(""), null);
});

test("a straight chain of scenes enters and leaves cleanly", () => {
  const rows = [row("a", { note: "Next: b." }), row("b", { note: "Next: c." }), row("c", { note: "Next: end." })];
  const seams = seamsOf(rows);
  for (const id of ["a", "b", "c"]) assert.equal(seams.get(id).state, "ok");
  assert.equal(seams.get("b").ins[0].id, "a");
  assert.equal(seams.get("b").outs[0].id, "c");
});

test("an After pointing nowhere is a break, and a group is followed as a group", () => {
  const rows = [
    row("episode-c1e1--the-road-in", { note: "Next: the ways." }),
    row("episode-c1e1--way-1", { note: "After: c1e1--the-road-in // Group: ways-in // Next: gate" }),
    row("episode-c1e1--way-2", { note: "After: c1e1--the-road-in // Group: ways-in // Next: gate" }),
    row("episode-c1e1--gate", { note: "After: group:ways-in // Next: x" }),
    row("episode-c1e1--lost", { note: "After: c1e1--nowhere // Next: x" }),
  ];
  const seams = seamsOf(rows);
  assert.equal(seams.get("episode-c1e1--way-1").state, "ok");
  assert.equal(seams.get("episode-c1e1--gate").ins[0].why, "follows the ways-in scenes (2)");
  assert.equal(seams.get("episode-c1e1--lost").state, "fail");
  assert.match(seams.get("episode-c1e1--lost").why, /not in the plan/);
  assert.equal(seams.get("episode-c1e1--the-road-in").outs.length, 2);
});

test("a scene that runs before the one it follows is a break", () => {
  const rows = [row("a", { day: 2, time: "evening", note: "Next: b" }), row("b", { day: 1, time: "morning", note: "Next: c" }), row("c", { day: 2, time: "night", note: "Next: d" })];
  const seams = seamsOf(rows);
  assert.equal(seams.get("b").state, "fail");
  assert.match(seams.get("b").why, /before a/);
  const same = seamsOf([row("a", { time: "afternoon", note: "Next: b" }), row("b", { time: "morning", note: "Next: c" })]);
  assert.equal(same.get("b").state, "fail");
  const flex = seamsOf([row("a", { time: "afternoon", note: "Next: b" }), row("b", { time: "flexible", note: "Next: c" })]);
  assert.equal(flex.get("b").state, "ok");
});

test("a missing Next is noted for an episode scene only, a silent map cut breaks, and canon's own findings count", () => {
  const rows = [row("episode-c1e1--a", { note: "Arrive: x." }), row("episode-c1e1--b", { note: "Next: c" }), row("rest--x", { note: "Arrive: y." }), row("rest--y", {})];
  const seams = seamsOf(rows, {
    problems: new Map([["episode-c1e1--b", [{ level: "warn", message: "relies on x" }, { level: "error", message: "broke y" }]]]),
    legs: new Map([["episode-c1e1--b", { cutFires: false, legitimate: false, reason: "no location" }]]),
  });
  assert.equal(seams.get("episode-c1e1--a").state, "warn");
  assert.match(seams.get("episode-c1e1--a").why, /Next:/);
  assert.equal(seams.get("rest--x").state, "ok");
  const b = seams.get("episode-c1e1--b");
  assert.equal(b.state, "fail");
  assert.ok(b.notes.some((n) => /silent hard cut/.test(n.why)));
  assert.ok(b.notes.some((n) => n.state === "warn" && /relies on x/.test(n.why)));
});

test("story-check findings are matched to the scene they name", () => {
  const map = problemsByScene([
    { level: "note", where: "world/old-town-drains.md → old-town-drains.smuggled-crates", message: "scheduled to be told in episode-c1e1--flood-tunnel, which doesn't tell it yet" },
    { level: "error", where: "scenes/episode-c1e1--assembly.json", message: "a beat names a fact that does not exist" },
    { level: "note", where: "scenes/episode-c1e1--assembly.json", message: "cast npcRef x is not in canon yet" },
  ]);
  assert.equal(map.get("episode-c1e1--flood-tunnel")[0].level, "warn");
  assert.match(map.get("episode-c1e1--flood-tunnel")[0].message, /old-town-drains → old-town-drains\.smuggled-crates: promised here/);
  assert.deepEqual(map.get("episode-c1e1--assembly").map((p) => p.level), ["error"]);
});

test("text is flattened to labelled lines, hashed, and compared line by line", () => {
  const doc = { id: "s", title: "Scene", intro: { readAloud: "Hello there." }, beats: [{ id: "one", text: "First." }, { id: "two", text: "Second." }], type: "scene-brief", $schema: "x" };
  const lines = flattenDocs([doc]);
  assert.deepEqual(lines.map((l) => l.k), ["id", "title", "intro.readAloud", "beats[one].id", "beats[one].text", "beats[two].id", "beats[two].text"]);
  assert.equal(hashLines(lines), hashLines(flattenDocs([structuredClone(doc)])));
  assert.equal(wordCount(lines), 8);
  assert.equal(proseWords(lines), 0);
  const after = flattenDocs([{ ...doc, intro: { readAloud: "Hello again, friend." }, beats: [{ id: "one", text: "First." }, { id: "three", text: "Third." }] }]);
  assert.notEqual(hashLines(lines), hashLines(after));
  const ops = diffLines(lines, after);
  const sum = summariseDiff(ops);
  assert.equal(sum.reworded, 1);
  assert.ok(ops.some((o) => o.op === "+" && o.t === "Hello again, friend."));
  assert.ok(ops.some((o) => o.op === "-" && o.t === "Second."));
  assert.deepEqual(diffLines(lines, lines), []);
});

test("a second document joins the first under its own label", () => {
  const lines = flattenDocs([{ id: "scene", a: "one two three four" }, { id: "check", b: "five six seven eight" }]);
  assert.ok(lines.some((l) => l.k === "+check.b"));
  assert.equal(proseWords(lines), 8);
});

const base = (over = {}) => ({
  plan: { state: "awaiting-read" },
  reread: { against: 6 },
  rereadNow: 6,
  signoff: { requiredFail: 0, sited: true },
  seam: { state: "ok", why: "enters and leaves cleanly" },
  run: null,
  receipt: null,
  hash: "h1",
  ...over,
});

test("the ladder has eight rungs and proposes seven as required", () => {
  assert.equal(RUNGS.length, 8);
  assert.equal(DEFAULT_REQUIRED.length, 7);
  assert.ok(!DEFAULT_REQUIRED.includes("run"));
  assert.equal(MARK.ok, "●");
});

test("a scene nobody has read is missing exactly the read, and it is hers", () => {
  const l = evaluateLadder(base());
  assert.equal(l.rungs.written.state, "ok");
  assert.equal(l.rungs.read.state, "todo");
  assert.deepEqual(l.missing, ["read"]);
  assert.equal(l.ready, false);
  assert.equal(l.lit, 5);
  assert.deepEqual(l.step, { rung: "read", who: "you", text: "You: read it." });
});

test("read and unchanged: a matching receipt lights both, a different hash warns", () => {
  const receipt = { hash: "h1", at: "2026-10-19T10:00:00Z" };
  const ready = evaluateLadder(base({ receipt }));
  assert.equal(ready.ready, true);
  assert.equal(ready.rungs.read.state, "ok");
  assert.equal(ready.rungs.unchanged.state, "ok");
  const drifted = evaluateLadder(base({ receipt, hash: "h2" }));
  assert.equal(drifted.rungs.read.state, "ok");
  assert.equal(drifted.rungs.unchanged.state, "warn");
  assert.deepEqual(drifted.missing, ["unchanged"]);
  assert.match(drifted.step.text, /read what changed/);
});

test("a re-read against old questions warns and names both versions", () => {
  const l = evaluateLadder(base({ reread: { against: 4 } }));
  assert.equal(l.rungs.reread.state, "warn");
  assert.match(l.rungs.reread.why, /version 4; they are now at version 6/);
  assert.equal(evaluateLadder(base({ reread: null })).rungs.reread.state, "todo");
});

test("failing checks, no place and a broken seam each name themselves", () => {
  const l = evaluateLadder(base({ signoff: { requiredFail: 2, sited: false }, seam: { state: "fail", why: "silent hard cut" } }));
  assert.equal(l.rungs.checks.state, "fail");
  assert.match(l.rungs.checks.why, /2 required checks failing/);
  assert.equal(l.rungs.checks.items, undefined); // no detail was given, so none is invented
  assert.equal(l.rungs.placed.state, "fail");
  assert.equal(l.rungs.seams.state, "fail");
  assert.deepEqual(l.missing.slice(0, 3), ["checks", "placed", "seams"]);
  assert.match(l.step.text, /^Claude: clear the failing checks/);
});

test("an unwritten scene is only ever missing 'written'; an old draft is only warned", () => {
  const un = evaluateLadder(base({ plan: { state: "unwritten" }, reread: null, signoff: null, seam: null }));
  assert.equal(un.rungs.written.state, "todo");
  assert.ok(Object.entries(un.rungs).filter(([k]) => k !== "written").every(([, r]) => r.state === "na"));
  assert.equal(evaluateLadder(base({ plan: { state: "old-draft" } })).rungs.written.state, "warn");
});

test("approved without a receipt is read, and warns that changes are not watched yet", () => {
  const l = evaluateLadder(base({ plan: { state: "approved" } }));
  assert.equal(l.rungs.read.state, "ok");
  assert.equal(l.rungs.unchanged.state, "warn");
});

test("her definition of ready decides what is missing", () => {
  const l = evaluateLadder(base({ required: ["written", "checks"] }));
  assert.equal(l.ready, true);
  const strict = evaluateLadder(base({ required: [...DEFAULT_REQUIRED, "run"], receipt: { hash: "h1", at: "2026-10-19" } }));
  assert.deepEqual(strict.missing, ["run"]);
  assert.match(nextStep("run").text, /^Both of you: play it once/);
  assert.match(nextStep("placed").text, /^You: choose its place/);
});
