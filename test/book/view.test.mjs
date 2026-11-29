// The GM Book's view model (design/gm-book.md §2-§4): what the page shows, decided away from Foundry.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bookView, sinceLabel, readMinutes, effectLabel, runningOrder } from "../../module/blank-inheritance/scripts/core/book/view.mjs";
import * as S from "../../module/blank-inheritance/scripts/core/book/state.mjs";

const book = {
  episode: { id: "c9", title: "Test", number: 9, flags: [{ id: "went-left", short: "Went left", means: "They went left." }], threads: [{ id: "rand", title: "Who is Rand?", ask: "Who?" }] },
  cast: [{ id: "vetch", name: "Section Officer Vetch", short: "Vetch", start: "indifferent", npc: "section-officer" }],
  scenes: [
    {
      id: "a",
      title: "First",
      order: 1,
      shape: ["choice"],
      minutes: 10,
      cast: ["vetch"],
      status: "drafted",
      point: "p",
      because: [],
      open: { read: [{ id: "read-1", paragraphs: ["word ".repeat(300).trim()] }], notes: [], say: ["Say it."] },
      levers: [{ id: "door", kind: "choice", title: "Door", ask: "Which?", each: true, options: [{ id: "left", label: "Left", blurb: "b", consequence: "c", effects: [{ type: "set", flag: "went-left" }] }] }],
      people: [],
      secrets: [],
      ifThey: [],
      landings: [{ id: "l", title: "L", effects: [{ type: "attitude", person: "vetch", steps: -1 }], told: "t" }],
      threads: []
    },
    {
      id: "b",
      title: "Second",
      order: 2,
      shape: ["talk"],
      status: "drafted",
      point: "p",
      because: [{ when: [{ flag: "went-left", is: true }], condition: "went-left", text: "The left door was open." }],
      open: { read: [], notes: [], say: [] },
      levers: [{ id: "look", kind: "look", title: "Look", onlyIf: [{ flag: "never", is: true }], check: { ways: ["perception"], label: "Perception", dc: 15 }, outcomes: { success: { text: "s", effects: [] }, fail: { text: "f", effects: [] } } }],
      people: [],
      secrets: [],
      ifThey: [],
      landings: [],
      threads: []
    }
  ]
};

test("the time on a scene is sane or a dash, never twenty days", () => {
  assert.equal(sinceLabel(0, 30_000), "just now");
  assert.equal(sinceLabel(0, 12 * 60_000), "12 min");
  assert.equal(sinceLabel(0, 65 * 60_000), "1 h 05");
  assert.equal(sinceLabel(0, 29024 * 60_000), "—");
  assert.equal(sinceLabel(10, 0), "—");
  assert.equal(sinceLabel(null, 0), "—");
});

test("read-aloud length is estimated at 150 words a minute", () => {
  assert.equal(readMinutes(book.scenes[0]), 2);
  assert.equal(readMinutes(book.scenes[1]), 0);
});

test("a page opens on the scene being read, says whether the table is there, and offers going live otherwise", () => {
  let state = S.setReading(S.emptyBookState(), "a");
  let v = bookView(book, state, { now: 0 });
  assert.equal(v.scene.title, "First");
  assert.equal(v.live.isLive, false);
  assert.equal(v.next.id, "b");
  state = S.goLive(state, "a", 0);
  v = bookView(book, state, { now: 5 * 60_000 });
  assert.equal(v.live.isLive, true);
  assert.equal(v.live.since, "5 min");
  assert.ok(v.scene.isDraft);
});

test("a later page's Because appears once its flag is set, naming who set it", () => {
  let state = S.setReading(S.emptyBookState(), "b");
  assert.deepEqual(bookView(book, state).because, []);
  state = S.recordPicks(state, book.scenes[0], book.scenes[0].levers[0], { u1: "left", u2: "left" }, { names: { u1: "Aiko", u2: "Ren" } });
  const v = bookView(book, state);
  assert.deepEqual(v.because, [{ text: "The left door was open.", who: "Aiko and Ren", condition: "went-left" }]);
});

test("a lever says whether it matters, what it can change, and whether it is available now", () => {
  const v = bookView(book, S.setReading(S.emptyBookState(), "a"));
  const door = v.levers[0];
  assert.equal(door.weight, "matters");
  assert.deepEqual(door.changes.map((c) => c.text), ["Went left"]);
  assert.equal(door.askEach, true);
  const look = bookView(book, S.setReading(S.emptyBookState(), "b")).levers[0];
  assert.equal(look.available, false);
  assert.equal(look.weight, "texture");
});

test("people take their card from the cast and their step from the state", () => {
  let state = S.setReading(S.emptyBookState(), "a");
  assert.equal(bookView(book, state).people[0].attitude, "indifferent");
  state = S.setAttitude(state, "vetch", "hostile");
  const p = bookView(book, state).people[0];
  assert.equal(p.attitude, "hostile");
  assert.equal(p.steps.filter((s) => s.on).length, 1);
  assert.equal(p.npc, "section-officer");
});

test("effects read as plain chips", () => {
  const idx = { flags: { a: { short: "Filed loudly", means: "m" } }, cast: { vetch: { short: "Vetch" } }, threads: { rand: { title: "Who is Rand?" } } };
  assert.equal(effectLabel({ type: "set", flag: "a" }, idx).text, "Filed loudly");
  assert.equal(effectLabel({ type: "attitude", person: "vetch", steps: -2 }, idx).text, "Vetch ▼▼");
  assert.equal(effectLabel({ type: "thread", thread: "rand", answered: true }, idx).text, "Answers: Who is Rand?");
});

test("the running order marks the live scene, the one being read, and how closed scenes landed", () => {
  let state = S.goLive(S.setReading(S.emptyBookState(), "b"), "a", 0);
  state = S.closeScene(S.stampLanding(state, book.scenes[0], book.scenes[0].landings[0]), book.scenes[0], { cast: {} });
  const order = runningOrder(book, state);
  assert.deepEqual(order.map((o) => [o.n, o.isLive, o.isReading, o.isClosed, o.landing]), [[1, true, false, true, "L"], [2, false, true, false, null]]);
});

test("a person a player plays has no attitude dial and no standing in the record: who plays them is shown instead (C158)", async () => {
  const { bookView } = await import("../../module/blank-inheritance/scripts/core/book/view.mjs");
  const { emptyBookState, setReading } = await import("../../module/blank-inheritance/scripts/core/book/state.mjs");
  const book = {
    episode: { id: "t", flags: [], threads: [] },
    cast: [{ id: "hyuck", name: "Hyuck", "played by": "Steve, in the flashbacks" }, { id: "clerk", name: "The clerk", start: "indifferent" }],
    scenes: [{ id: "s", title: "S", point: "p", open: { read: [], say: [] }, levers: [], landings: [], cast: ["hyuck", "clerk"], people: [] }]
  };
  const v = bookView(book, setReading(emptyBookState(), "s"), { now: 0 });
  const hyuck = v.people.find((p) => p.id === "hyuck");
  assert.equal(hyuck.playedBy, "Steve, in the flashbacks");
  assert.deepEqual(hyuck.steps, [], "no attitude to the group: he is of it");
  assert.equal(v.people.find((p) => p.id === "clerk").steps.length, 5);
  assert.deepEqual(v.record.attitudes.map((a) => a.id), ["clerk"], "the record's standings leave him out");
});

test("closing can take the table to the next page, and the GM has a way back from the map (C158)", async () => {
  const { closeTakesTheTable } = await import("../../module/blank-inheritance/scripts/core/book/view.mjs");
  assert.equal(closeTakesTheTable({ backdrop: "b1c1e1s1-dawn" }), true);
  assert.equal(closeTakesTheTable({ backdrop: null }), false, "a page with no scene of its own: nowhere to take the table");
  assert.equal(closeTakesTheTable({ backdrop: "x", kind: "haunt" }), false, "a haunt's night is opened from its own place");
  assert.equal(closeTakesTheTable(undefined), false);
  const { readFileSync } = await import("node:fs");
  const app = readFileSync("module/blank-inheritance/scripts/foundry/book.mjs", "utf8");
  const close = app.slice(app.indexOf("static async #onCloseScene("), app.indexOf("static async #onToggleFlag("));
  assert.match(close, /const queued = await advanceCityQueue/, "The City's own queue still moves a split party");
  assert.match(close, /if \(then === "live" && !queued && closeTakesTheTable\(next\)\)[\s\S]*await goLiveTo\(next\)/, "the activate key takes the table with the page");
  assert.match(app, /backToScene: GMBook\.#onBackToScene/);
  assert.match(app, /static async #onBackToScene\(\) \{[\s\S]*await target\.view\(\);/, "back views the scene on her screen only, never activates it");
  assert.match(app, /Hooks\.on\("canvasReady", \(\) => refreshBook\(\)\)/, "the key shows and goes as her view moves");
  const hbs = readFileSync("module/blank-inheritance/templates/book/book.hbs", "utf8");
  assert.match(hbs, /\{\{#if awayFrom\}\}<button[^>]*data-action="backToScene"/);
});

// A check of several groups of ways, each at its own DC (her word, 2026-11-29: the whole group "choose from a list of skill
// options"): the card names each group with its DC; a check of one group shows as it always did.
test("a card names each group of a check's ways with its own DC", async () => {
  const { parseCheck } = await import("../../module/blank-inheritance/scripts/core/book/parse.mjs");
  const many = structuredClone(book);
  many.scenes[1].levers[0].check = parseCheck("Crafting or Survival DC 15; Old Kurose Lore DC 13, blind");
  const card = bookView(many, S.setReading(S.emptyBookState(), "b")).levers[0];
  assert.deepEqual(card.check.parts, [{ label: "Crafting or Survival", dc: 15, first: true }, { label: "Old Kurose Lore", dc: 13, first: false }]);
  const one = bookView(book, S.setReading(S.emptyBookState(), "b")).levers[0];
  assert.deepEqual(one.check.parts, [{ label: "Perception", dc: 15, first: true }]);
});
