// Her time against the days left, the five safety lights, and the worry list.
import { test } from "node:test";
import assert from "node:assert/strict";

import { bufferFor, gatesFrom, paceFor } from "../../tools/launch-control/core/pace.mjs";
import { lightsOf, worstLight } from "../../tools/launch-control/core/safety.mjs";
import { worriesOf } from "../../tools/launch-control/core/worries.mjs";
import { cards, safe } from "./fixture.mjs";

const q = (gate, minutes) => ({ gate, minutes });

test("gates come from the milestone cards, nearest first, with the days to each", () => {
  const ms = cards().filter((c) => c.issue_type === "milestone");
  const g = gatesFrom(ms, "2026-10-19");
  assert.deepEqual(g.map((x) => [x.name, x.days]), [["Session 0", 81], ["Session 1", 109]]);
  assert.equal(g[0].what, "induction opens to the six");
});

test("pace is cumulative: Session 1 also needs what Session 0 needs, and says so in plain words", () => {
  const gates = gatesFrom(cards().filter((c) => c.issue_type === "milestone"), "2026-10-19");
  const [s0, s1] = paceFor({ queue: [q("Session 0", 120), q("Session 1", 300), q(null, 999)], gates, today: "2026-10-19", laterMinutes: 60 });
  assert.equal(s0.totalMinutes, 120);
  assert.equal(s1.cumulativeMinutes, 420);
  assert.equal(s1.totalMinutes, 480);
  assert.equal(s1.needDays, 8);
  assert.equal(s1.workdays, 78);
  assert.equal(s1.fits, true);
  assert.match(s1.line, /^Your part of Session 1 is about 8 h \(1 h of reading still to come\)\. At 60 min a day that is 8 working days of the 78 you have before Fri 5 Feb\.$/);
  assert.match(s0.line, /^Your part of Session 0 is about 2 h\. At 60 min a day that is 2 working days of the 58 you have/);
});

test("pace says when it does not fit, and what is unlisted", () => {
  const gates = [{ name: "Session 1", date: "2026-10-25", days: 6 }];
  const [p] = paceFor({ queue: [q("Session 1", 600)], gates, today: "2026-10-19", config: { minutesPerDay: 30, daysPerWeek: 5 }, hidden: { minutes: 90, count: 3 } });
  assert.equal(p.fits, false);
  assert.ok(p.ratio > 1);
  assert.match(p.line, /1 h 30 min of reading for 3 scenes that have no card/);
  const [none] = paceFor({ queue: [], gates, today: "2026-10-19" });
  assert.match(none.line, /Nothing of yours is waiting for Session 1/);
});

test("the buffer is ready scenes against a session's worth, with the target she set", () => {
  const b = bufferFor({ readyScenes: 14, config: { scenesPerSession: 7, bufferTargetSessions: 3 } });
  assert.equal(b.sessions, 2);
  assert.equal(b.met, false);
  assert.match(b.line, /14 scenes ready to run: about 2 sessions of content \(the target is 3\)/);
  assert.equal(bufferFor({ readyScenes: 21 }).met, true);
  assert.match(bufferFor({ readyScenes: 1 }).line, /^1 scene ready/);
});

test("everything safe is green; each problem has its own light and sentence", () => {
  const green = lightsOf({ ...safe, backup: { decided: true } });
  assert.deepEqual(green.map((l) => l.light), ["green", "green", "green", "green"]);
  assert.equal(worstLight(green), "green");

  const bad = lightsOf({
    git: { available: true, uncommitted: 161, ahead: 1, behind: 0, lastCommitDays: 9, lastCommitText: "9 days ago" },
    deploy: { upToDate: false, text: "BEHIND this working tree: 8 changed" },
    autosync: { running: true, paused: true },
    edits: { waiting: 2, clashes: 1, text: "" },
    backup: { decided: false, cardId: "bi-cy2.6" },
  });
  assert.equal(bad.find((l) => l.id === "saved").light, "red");
  assert.match(bad.find((l) => l.id === "saved").text, /161 files not committed, 1 commit not pushed\. Last commit 9 days ago\./);
  assert.equal(bad.find((l) => l.id === "deployed").light, "red");
  assert.match(bad.find((l) => l.id === "deployed").text, /paused/);
  assert.equal(bad.find((l) => l.id === "edits").light, "red");
  assert.equal(bad.find((l) => l.id === "backup").light, "amber");
  assert.equal(worstLight(bad), "red");
});

test("a recent commit with loose files is amber, not red; a probe that failed is grey, not green", () => {
  const l = lightsOf({ git: { available: true, uncommitted: 3, ahead: 0, behind: 0, lastCommitDays: 1, lastCommitText: "yesterday" }, deploy: { upToDate: true, text: "ok" }, autosync: { running: false }, edits: null, backup: { decided: true } });
  assert.equal(l.find((x) => x.id === "saved").light, "amber");
  assert.equal(l.find((x) => x.id === "deployed").light, "red");
  assert.equal(l.find((x) => x.id === "edits").light, "grey");
  assert.equal(lightsOf({ git: null, deploy: null, autosync: null, edits: null, backup: null }).every((x) => x.light === "grey"), true);
  assert.equal(worstLight([]), "grey");
});

const facts = (over = {}) => ({
  definition: { decided: false, cardId: "bi-bm3.1", required: ["written", "read"] },
  scenes: { total: 20, written: 10, ready: 0, seamFail: 0, seamWarn: 0 },
  buffer: { sessions: 0, target: 3, met: false, readyScenes: 0 },
  pace: [{ gate: "Session 1", fits: true, ratio: 0.3, slackDays: 20, line: "Your part is small." }],
  lights: [{ id: "edits", light: "green", text: "fine" }, { id: "saved", light: "amber", text: "3 files" }, { id: "backup", light: "green", text: "backed up" }, { id: "deployed", light: "green", text: "in step" }],
  daysToFirstSession: 109,
  ...over,
});

test("each worry gets a light from facts the engine can see", () => {
  const w = worriesOf(facts());
  assert.equal(w.length, 8);
  assert.equal(w.find((x) => x.id === "done").light, "amber");
  assert.match(w.find((x) => x.id === "done").evidence, /bi-bm3\.1/);
  assert.equal(w.find((x) => x.id === "bad-scene").light, "amber");
  assert.equal(w.find((x) => x.id === "burnout").light, "amber");
  assert.equal(w.find((x) => x.id === "lost").light, "amber");
  assert.equal(w.find((x) => x.id === "too-much").light, "green");
});

test("a broken seam is red; the burn-out worry turns red only when the first session is close", () => {
  const w = worriesOf(facts({ scenes: { total: 20, written: 10, ready: 4, seamFail: 2, seamWarn: 1 }, daysToFirstSession: 30 }));
  assert.equal(w.find((x) => x.id === "bad-scene").light, "red");
  assert.match(w.find((x) => x.id === "bad-scene").evidence, /2 hand-offs are broken/);
  assert.equal(w.find((x) => x.id === "lost-players").light, "red");
  assert.equal(w.find((x) => x.id === "burnout").light, "red");
  assert.equal(worriesOf(facts({ definition: { decided: true, cardId: "x", required: ["written"] } })).find((x) => x.id === "done").light, "green");
  assert.equal(worriesOf(facts({ pace: [{ gate: "S", fits: false, ratio: 1.4, slackDays: -3, line: "Too much." }] })).find((x) => x.id === "too-much").light, "red");
});

test("with no dated gate, 'It is just too much' stays on the panel, grey, and says there is no pace yet", () => {
  const w = worriesOf(facts({ pace: [], daysToFirstSession: null }));
  assert.equal(w.length, 8);
  const tooMuch = w.find((x) => x.id === "too-much");
  assert.equal(tooMuch.light, "grey");
  assert.match(tooMuch.evidence, /No start date is set/);
});

test("no written scenes is grey, not green, and her own worries are added with no light", () => {
  const w = worriesOf(facts({ scenes: { total: 5, written: 0, ready: 0, seamFail: 0, seamWarn: 0 } }), [{ id: "mine", label: "I keep forgetting the players' names", note: "" }]);
  assert.equal(w.find((x) => x.id === "bad-scene").light, "grey");
  assert.equal(w.find((x) => x.id === "lost-players").light, "grey");
  assert.equal(w.at(-1).id, "mine");
  assert.equal(w.at(-1).light, "grey");
});
