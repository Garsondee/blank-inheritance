// Dates in plain words, and cards read as work: who they wait on, what kind, how long, which road.
import { test } from "node:test";
import assert from "node:assert/strict";

import { addDays, ageText, countdownText, dateText, daysBetween, dayOf, localIsoNow, minutesText, spanText, workdaysBetween } from "../../tools/launch-control/core/time.mjs";
import { cardMinutes, indexCards, isOpen, kindOf, openBlockers, openDependents, readMinutesFor, readyForClaude, roadOf, rootEpic, waitingOnIngram } from "../../tools/launch-control/core/cards.mjs";
import { INGRAM, card, cards, dep } from "./fixture.mjs";

test("dayOf keeps a date and rejects anything else", () => {
  assert.equal(dayOf("2026-10-19T22:16:02Z"), "2026-10-19");
  assert.equal(dayOf("tomorrow"), "");
  assert.equal(dayOf(undefined), "");
});

test("localIsoNow is her day: the machine's own date and offset, the same instant as UTC", () => {
  const at = (offsetMinutes) => ({ getTimezoneOffset: () => offsetMinutes, getFullYear: () => 2026, getMonth: () => 0, getDate: () => 5, getHours: () => 9, getMinutes: () => 7, getSeconds: () => 3 });
  assert.equal(localIsoNow(at(-60)), "2026-01-05T09:07:03+01:00"); // British Summer Time
  assert.equal(localIsoNow(at(0)), "2026-01-05T09:07:03+00:00");
  assert.equal(localIsoNow(at(300)), "2026-01-05T09:07:03-05:00");
  assert.equal(localIsoNow(at(-330)), "2026-01-05T09:07:03+05:30");

  // Whatever zone the tests run in: the first ten characters are the local date, and it reads back as the same moment.
  const d = new Date(2026, 9, 20, 0, 33, 15);
  const s = localIsoNow(d);
  assert.match(s, /^2026-10-20T00:33:15[+-]\d\d:\d\d$/);
  assert.equal(dayOf(s), "2026-10-20");
  assert.equal(Date.parse(s), d.getTime());
});

test("days between dates, and adding days", () => {
  assert.equal(daysBetween("2026-10-19", "2027-01-08"), 81);
  assert.equal(daysBetween("2027-01-08", "2026-10-19"), -81);
  assert.equal(addDays("2026-10-19", 81), "2027-01-08");
  assert.equal(workdaysBetween("2026-10-19", "2027-01-08", 5), 58);
  assert.equal(workdaysBetween("2027-01-08", "2026-10-19", 5), 0);
});

test("dates and durations are said the way a person says them", () => {
  assert.equal(dateText("2027-01-08"), "Fri 8 Jan");
  assert.equal(dateText("nope"), "");
  assert.equal(minutesText(0), "under a minute");
  assert.equal(minutesText(45), "45 min");
  assert.equal(minutesText(65), "1 h 5 min");
  assert.equal(minutesText(120), "2 h");
  assert.equal(minutesText(1500), "25 h");
  assert.equal(spanText(12_000), "12 s");
  assert.equal(spanText(4_320_000), "1 h 12 min");
  assert.equal(countdownText(81), "81 days");
  assert.equal(countdownText(1), "1 day");
  assert.equal(countdownText(0), "today");
  assert.equal(countdownText(-2), "2 days ago");
  assert.equal(ageText("2026-10-19", "2026-10-19"), "today");
  assert.equal(ageText("2026-10-18", "2026-10-19"), "yesterday");
  assert.equal(ageText("2026-10-09", "2026-10-19"), "10 days ago");
  assert.equal(ageText("2026-08-19", "2026-10-19"), "2 months ago");
});

test("what kind of thing a card asks of her", () => {
  assert.equal(kindOf(card({ title: "Episode One: Assembly", labels: ["stage:awaiting-read"] })), "read");
  assert.equal(kindOf(card({ title: "Read the six questions" })), "read");
  assert.equal(kindOf(card({ title: "Decide: who Taka is", issue_type: "decision" })), "decide");
  assert.equal(kindOf(card({ title: "Make the missing art for the opening" })), "make");
  assert.equal(kindOf(card({ title: "Episode Two: The Walk Out needs a place and a painting" })), "make");
  assert.equal(kindOf(card({ title: "The evening itself: date, logistics and the spoken check" })), "check");
  assert.equal(kindOf(card({ title: "Something else entirely" })), "do");
});

test("minutes: the card's own estimate wins, then the scene's reading time, then a plain default", () => {
  assert.equal(cardMinutes(card({ estimated_minutes: 45, title: "Decide: x", issue_type: "decision" })), 45);
  assert.equal(cardMinutes(card({ title: "Decide: x", issue_type: "decision" })), 15);
  assert.equal(cardMinutes(card({ title: "Episode One: A", labels: ["stage:awaiting-read"] }), { readMinutes: 9 }), 9);
  assert.equal(cardMinutes(card({ title: "Episode One: A", labels: ["stage:awaiting-read"] })), 20);
  assert.equal(cardMinutes(card({ title: "Make art" })), 30);
  assert.equal(readMinutesFor(1000, 300), 5 + 1 + 3);
  assert.equal(readMinutesFor(0, 0), 5);
  assert.equal(readMinutesFor(100000, 0), 60);
});

test("the index follows parents and blocking, and only open cards count as blockers", () => {
  const cs = [
    card({ id: "a", status: "open" }),
    card({ id: "b", status: "closed" }),
    card({ id: "c", dependencies: [dep("c", "a"), dep("c", "b")] }),
    card({ id: "d", parent: "a", dependencies: [{ issue_id: "d", depends_on_id: "a", type: "parent-child" }] }),
  ];
  const ix = indexCards(cs);
  assert.deepEqual(openBlockers(ix.byId.get("c"), ix).map((x) => x.id), ["a"]);
  assert.deepEqual(openDependents(ix.byId.get("a"), ix).map((x) => x.id), ["c"]);
  assert.equal(ix.children.get("a").length, 1);
  assert.equal(isOpen(ix.byId.get("b")), false);
});

test("a card belongs to the road its epic is on", () => {
  const cs = cards();
  const ix = indexCards(cs);
  const assembly = ix.byId.get("bi-bm3.12");
  assert.equal(rootEpic(assembly, ix).id, "bi-bm3");
  assert.equal(roadOf(assembly, ix).name, "Episode One");
  assert.equal(roadOf(ix.byId.get("bi-se9.1"), ix).gate, "Session 0");
  assert.equal(roadOf(ix.byId.get("bi-cy2.6"), ix).name, "GitHub");
});

test("waiting on her means open, real work, hers; ready for Claude means open, his, and not blocked", () => {
  const cs = cards();
  const mine = waitingOnIngram(cs);
  assert.ok(mine.every((c) => c.assignee === INGRAM && !["epic", "milestone"].includes(c.issue_type) && c.status !== "closed"));
  assert.ok(mine.some((c) => c.id === "bi-bm3.1"));
  assert.ok(!mine.some((c) => c.id === "bi-ice"));
  const ready = readyForClaude(cs, new Set(["bi-cl.2", "bi-cl.1"]));
  assert.deepEqual(ready.map((c) => c.id).sort(), ["bi-cl.1", "bi-cl.2"]);
});
