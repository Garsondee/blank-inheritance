// What waits on her, in the order that helps most, and the one next move.
import { test } from "node:test";
import assert from "node:assert/strict";

import { indexCards } from "../../tools/launch-control/core/cards.mjs";
import { homeOf, lastSentence, nextMove, proposeToday, queueItems, queueTotals, whyText } from "../../tools/launch-control/core/rank.mjs";
import { card, cards, dep } from "./fixture.mjs";

const ctxFor = (cs, over = {}) => ({ index: indexCards(cs), today: "2026-10-19", gates: { "Session 0": 81, "Session 1": 109 }, readMinutes: new Map(), sceneOrder: new Map(), snoozed: {}, ...over });

test("the board's priority leads, and a P0 decision comes before a P0 read", () => {
  const cs = cards();
  const items = queueItems(cs, ctxFor(cs));
  assert.equal(items[0].id, "bi-bm3.1");
  assert.equal(items[1].id, "bi-se9.1");
  assert.ok(items.every((i) => i.score <= items[0].score));
});

test("each item says why it is where it is, in a sentence", () => {
  const cs = cards();
  const items = queueItems(cs, ctxFor(cs));
  const first = items.find((i) => i.id === "bi-bm3.1");
  assert.match(first.why, /^The board marks it first; it decides how far away Session 1 is\. About 15 min\.$/);
  const second = items.find((i) => i.id === "bi-se9.1");
  assert.match(second.why, /1 card waits? behind it/);
});

test("blocked items stay in the list but never come first, and say what they wait on", () => {
  const cs = cards();
  const items = queueItems(cs, ctxFor(cs));
  const blocked = items.find((i) => i.id === "bi-se9.2");
  assert.deepEqual(blocked.blockedBy.map((b) => b.id), ["bi-se9.1"]);
  assert.match(blocked.why, /Waiting on bi-se9\.1 first/);
  assert.notEqual(nextMove(items).id, "bi-se9.2");
  assert.ok(items.indexOf(blocked) > items.findIndex((i) => i.id === "bi-dah.10.1"));
});

test("an item put off is skipped by the next move until its day comes", () => {
  const cs = cards();
  const off = queueItems(cs, ctxFor(cs, { snoozed: { "bi-bm3.1": "2026-10-20" } }));
  assert.equal(off.find((i) => i.id === "bi-bm3.1").snoozedUntil, "2026-10-20");
  assert.notEqual(nextMove(off).id, "bi-bm3.1");
  const back = queueItems(cs, ctxFor(cs, { snoozed: { "bi-bm3.1": "2026-10-19" } }));
  assert.equal(back.find((i) => i.id === "bi-bm3.1").snoozedUntil, null);
  assert.equal(nextMove(back).id, "bi-bm3.1");
});

test("a scene to read takes its minutes from the scene, and an early scene comes before a late one", () => {
  const cs = cards();
  const items = queueItems(cs, ctxFor(cs, { readMinutes: new Map([["episode-c1e1--assembly", 9], ["episode-c1e1--kit-issue", 16]]), sceneOrder: new Map([["episode-c1e1--assembly", 2], ["episode-c1e1--kit-issue", 3]]) }));
  const a = items.find((i) => i.canon === "episode-c1e1--assembly");
  const k = items.find((i) => i.canon === "episode-c1e1--kit-issue");
  assert.equal(a.minutes, 9);
  assert.equal(k.minutes, 16);
  assert.ok(a.score > k.score);
  assert.deepEqual(a.home, { type: "canon", id: "episode-c1e1--assembly" });
});

test("a card that gathers scenes is worth their reading time", () => {
  const cs = cards();
  const items = queueItems(cs, ctxFor(cs, { minutesByCard: new Map([["bi-dah.10.1", 77]]) }));
  assert.equal(items.find((i) => i.id === "bi-dah.10.1").minutes, 77);
});

test("home: a canon ref opens on the Timeline, a spec path is a file, else the card", () => {
  assert.deepEqual(homeOf({ id: "x", external_ref: "canon:abc" }), { type: "canon", id: "abc" });
  assert.deepEqual(homeOf({ id: "x", spec_id: "design/launch-checklist.md#section-b" }), { type: "file", path: "design/launch-checklist.md" });
  assert.deepEqual(homeOf({ id: "x" }), { type: "card", id: "x" });
});

test("the last sentence of a description, when it is short enough to be a reason", () => {
  assert.equal(lastSentence("Long setup here. It decides how far away Session 1 is."), "It decides how far away Session 1 is.");
  assert.equal(lastSentence("Ok."), "");
  assert.equal(lastSentence("x ".repeat(100)), "");
});

test("today: the next move, a quick win, then something from a different road", () => {
  const cs = [
    card({ id: "a", title: "Decide: a", issue_type: "decision", priority: 0, labels: ["episode-one"], parent: "e1" }),
    card({ id: "e1", issue_type: "epic", assignee: undefined, labels: ["episode-one"] }),
    card({ id: "e2", issue_type: "epic", assignee: undefined, labels: ["story"] }),
    card({ id: "b", title: "Episode One: B", priority: 1, labels: ["stage:awaiting-read", "episode-one"], parent: "e1" }),
    card({ id: "c", title: "Decide: c", issue_type: "decision", priority: 1, labels: ["story"], parent: "e2" }),
    card({ id: "d", title: "Quick one", priority: 1, estimated_minutes: 5, labels: ["episode-one"], parent: "e1" }),
  ];
  const items = queueItems(cs, ctxFor(cs));
  const plan = proposeToday(items);
  assert.equal(plan.length, 3);
  assert.equal(plan[0], "a");
  assert.equal(plan[1], "d");
  assert.equal(plan[2], "c");
  assert.deepEqual(proposeToday(items.slice(0, 1)), ["a"]);
  assert.deepEqual(proposeToday([]), []);
});

test("totals count the queue and the time it costs, by kind", () => {
  const cs = cards();
  const t = queueTotals(queueItems(cs, ctxFor(cs)));
  assert.equal(t.count, 8);
  assert.equal(t.minutes, Object.values(t.byKind).reduce((n, k) => n + k.minutes, 0));
  assert.ok(t.byKind.decide.count >= 3);
  assert.equal(whyText({ blockedBy: [], snoozedUntil: null, priority: 3, hint: "", unblocks: 0, kind: "do", order: null, gate: null, gateDays: null, staleDays: 0, minutes: 30 }), "It is next on your list. About 30 min.");
});

test("cards that block others rise", () => {
  const cs = [card({ id: "x", priority: 2 }), card({ id: "y", priority: 2 }), card({ id: "z", priority: 2, dependencies: [dep("z", "y")] })];
  const items = queueItems(cs, ctxFor(cs));
  assert.equal(items[0].id, "y");
  assert.equal(items[0].unblocks, 1);
});
