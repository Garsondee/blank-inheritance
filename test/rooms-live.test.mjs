// core/rooms/live.mjs: rooms mode at the table (design/stagecraft/rooms.md §4, §8.5, stage three). The live record every
// screen draws from, a press on the plan made into a pick, the GM's desk and the record's lines. Played on the test house
// through the stage's own rules (module/stagecraft/scripts/core/rooms.mjs), as the round's own test does.

import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAN } from "../module/stagecraft/test/rooms-fixture.mjs";
import { startState, targetsFor, resolveMoves, viewFor, indexPlan, reveal } from "../module/stagecraft/scripts/core/rooms.mjs";
import { ELSE_ID } from "../module/blank-inheritance/scripts/core/choice-prompt.mjs";
import { openRoomsRound, applyRoomPick, roundOptions } from "../module/blank-inheritance/scripts/core/rooms/round.mjs";
import {
  emptyRoomsLive, roomsEntry, partyOf, openLive, tokensForDrawing, picksForDrawing, clickTarget, deskModel, roundLine, lookLine, revealLine,
  badgeOf, ACTIVITY_BADGES
} from "../module/blank-inheritance/scripts/core/rooms/live.mjs";
import { RESET_SETTINGS, KEPT_SETTINGS, resetValues } from "../module/blank-inheritance/scripts/core/admin.mjs";

const wayNo = (id) => `way:${indexPlan(PLAN).waysById.get(id).n}`;
const ROSTER = [
  { userId: "u-ann", actorId: "ann", name: "Ann", colour: "#5aa0d8", img: null, activities: [{ id: "i1", slug: "search", name: "Search" }] },
  { userId: "u-bo", actorId: "bo", name: "Bo", colour: "#d8a35a", img: "bo.webp", activities: [] },
  { userId: "u-x", actorId: null, name: "Nobody" }
];
const ENTRY = { plan: "test-house", arrive: "kiosk@ground", round: "explore", people: [{ id: "porter", at: "front@ground", name: "Porter" }], rooms: { store: { hidden: [] } } };

test("a stage entry's rooms block, made plain; no plan, no rooms", () => {
  const e = roomsEntry(ENTRY);
  assert.equal(e.plan, "test-house");
  assert.equal(e.round, "explore");
  assert.equal(e.finds, "press", "finds reach the plan on her press unless the scene says otherwise (C147)");
  assert.deepEqual(e.people, [{ id: "porter", at: "front@ground", name: "Porter", img: null, hidden: false }]);
  assert.equal(roomsEntry({ ...ENTRY, round: "danger", finds: "auto" }).finds, "auto");
  assert.equal(roomsEntry({ ...ENTRY, round: "danger" }).round, "danger");
  assert.equal(roomsEntry({ arrive: "x" }), null);
  assert.equal(roomsEntry(null), null);
  assert.deepEqual(roomsEntry({ plan: "p", people: [{ id: "x" }, { at: "y" }, null] }).people, [], "a person with no place is left out");
});

test("the party is one token for each player's character; a player with none has no token", () => {
  const { tokens, tokenOf, userOf, members } = partyOf(ROSTER);
  assert.deepEqual(Object.keys(tokens).sort(), ["ann", "bo"]);
  assert.equal(tokenOf["u-ann"], "ann");
  assert.equal(userOf.bo, "u-bo");
  assert.equal(members.length, 2);
});

test("what every screen draws for each token: the player's colour, the picture, and the badge of what they are doing", () => {
  const drawn = tokensForDrawing({ party: ROSTER.slice(0, 2), people: [{ id: "porter", name: "Porter" }] });
  assert.equal(drawn.ann.badge, ACTIVITY_BADGES.search);
  assert.equal(drawn.ann.badgeTitle, "Search");
  assert.equal(drawn.bo.badge, null, "nothing chosen, no badge");
  assert.equal(drawn.bo.img, "bo.webp");
  assert.equal(drawn.porter.name, "Porter");
  assert.equal(badgeOf(["defend", "search"]), ACTIVITY_BADGES.defend);
  assert.equal(badgeOf(["no-such-thing"]), null);
});

test("the open building's record holds ids and places, and nothing a secret check found", () => {
  const state = startState(PLAN, { arrive: "kiosk@ground", tokens: partyOf(ROSTER).tokens });
  const live = openLive({ id: "L1", sceneId: "S1", stage: "b1c1e1s1-night", entry: roomsEntry(ENTRY), state, at: 1 });
  assert.equal(live.planId, "test-house");
  assert.deepEqual(live.round, { n: 0, kind: "explore", open: false });
  assert.equal(live.shown, true);
  assert.equal(live.playing, null);
  assert.ok(!("results" in live) && !("found" in live), "what a check found lives on the GM's desk, never in the shared record");
  assert.deepEqual(emptyRoomsLive(), { v: 1, live: null });
});

test("a reset takes the building down; the world's switch survives it", () => {
  assert.ok(RESET_SETTINGS.includes("roomsLive"));
  assert.deepEqual(resetValues({}).roomsLive, emptyRoomsLive());
  assert.ok(KEPT_SETTINGS.roomsMode, "rooms mode's switch is kept, with its reason");
  assert.ok(!RESET_SETTINGS.includes("roomsMode"));
});

test("the round's picks are marked on the plan, one for each character; Something else is not a place", () => {
  const prompt = { picks: { "u-ann": "go:front@ground", "u-bo": ELSE_ID, "u-stray": "stay" } };
  assert.deepEqual(picksForDrawing(prompt, partyOf(ROSTER).tokenOf), [{ token: "ann", target: "go:front@ground" }]);
  assert.deepEqual(picksForDrawing(null, {}), []);
});

test("a press on the plan becomes the pick it means, from where the player's character stands", () => {
  let s = startState(PLAN, { arrive: "kiosk@ground", tokens: { ann: {}, bo: {} } });
  const ways = (state) => Object.fromEntries(viewFor(PLAN, state, "player").ways.map((w) => [w.id, { a: w.a, b: w.b }]));
  let targets = targetsFor(PLAN, s, "ann");
  // a room: its own pick; her own room: Stay
  assert.equal(clickTarget({ landing: "front@ground" }, targets, { here: "kiosk@ground", ways: ways(s) }), "go:front@ground");
  assert.equal(clickTarget({ landing: "kiosk@ground" }, targets, { here: "kiosk@ground", ways: ways(s) }), "stay");
  // the stair's Up, pressed on its chip at the ground floor's landing, leads into the unknown: the way itself
  const up = wayNo("stair:ground-first");
  assert.equal(clickTarget({ way: up, landing: "stair@ground" }, targets, { here: "kiosk@ground", ways: ways(s) }), up);
  // once the first floor is drawn, the same chip means the landing at its far end
  s = resolveMoves(PLAN, s, { bo: up }).state;
  targets = targetsFor(PLAN, s, "ann");
  assert.equal(clickTarget({ way: up, landing: "stair@ground" }, targets, { here: "kiosk@ground", ways: ways(s) }), "go:stair@first");
  // and Bo, standing on the first floor's landing, pressing the same flight's chip there, goes down it
  assert.equal(clickTarget({ way: up, landing: "stair@first" }, targetsFor(PLAN, s, "bo"), { here: "stair@first", ways: ways(s) }), "go:stair@ground");
  // a room nobody can reach this round, or a press on nothing: null, which the screen says out loud
  assert.equal(clickTarget({ landing: "attic@top" }, targets, { here: "kiosk@ground", ways: ways(s) }), null);
  assert.equal(clickTarget({}, targets, { here: "kiosk@ground" }), null);
});

test("a pick the plan makes is one the GM's judge takes; a place the character cannot reach is refused, with its reason", () => {
  const s = startState(PLAN, { arrive: "kiosk@ground", tokens: { ann: {}, bo: {} } });
  const targets = { ann: targetsFor(PLAN, s, "ann"), bo: targetsFor(PLAN, s, "bo") };
  const prompt = openRoomsRound({ id: "r1", sceneId: "S1", round: 1, options: roundOptions(targets) });
  const allowed = targets.ann.map((t) => t.id);
  const pick = clickTarget({ landing: "front@ground" }, targets.ann, { here: "kiosk@ground" });
  assert.ok(applyRoomPick(prompt, { userId: "u-ann", optionId: pick }, allowed).ok);
  assert.deepEqual(applyRoomPick(prompt, { userId: "u-ann", optionId: "go:attic@top" }, allowed), { ok: false, reason: "no-way-through" });
  assert.ok(applyRoomPick(prompt, { userId: "u-ann", optionId: ELSE_ID }, allowed).ok, "Something else is always allowed");
});

test("the GM's desk: who has picked what as it comes, and after Go each occupied room in order, with its people and its results", () => {
  const state = startState(PLAN, { arrive: "kiosk@ground", tokens: partyOf(ROSTER).tokens });
  const live = openLive({ id: "L1", sceneId: "S1", entry: roomsEntry(ENTRY), state });
  const roster = [{ userId: "u-ann", characterName: "Ann" }, { userId: "u-bo", characterName: "Bo" }];
  const prompt = { options: [{ id: "go:front@ground", label: "Front office" }], picks: { "u-ann": "go:front@ground" } };
  const open = deskModel({ live, prompt, roster, party: ROSTER, labelOf: (l) => l });
  assert.equal(open.round.open, true);
  assert.deepEqual(open.picking, [{ who: "Ann", pick: "Front office" }, { who: "Bo", pick: null }]);
  assert.deepEqual(open.waiting, ["Bo"]);
  const after = deskModel({ live, prompt: null, roster, party: ROSTER, labelOf: (l) => `<${l}>`, order: ["kiosk@ground"], results: [{ landing: "kiosk@ground", id: "x" }] });
  assert.equal(after.rooms[0].label, "<kiosk@ground>");
  assert.deepEqual(after.rooms[0].who, ["Ann", "Bo"]);
  assert.deepEqual(after.rooms[0].people.map((p) => p.id), ["ann", "bo"], "each person with their token, for Search again");
  assert.equal(after.rooms[0].results.length, 1);
  assert.deepEqual(deskModel({ live: null }), { up: false });
});

test("the record's lines say where each went and who looked where, never what a look found until it is revealed", () => {
  const line = roundLine({ n: 2, kind: "danger", moves: { ann: "go:front@ground" }, elsewhere: ["u-bo"], undecided: ["u-cy"], nameOf: (x) => ({ ann: "Ann", "u-bo": "Bo", "u-cy": "Cy" })[x], labelOf: () => "Front office" });
  assert.equal(line, "Rooms, round 2 (danger): Ann: Front office; Bo: something else; Cy stayed.");
  assert.equal(roundLine({ n: 1 }), "Rooms, round 1: nobody moved.");
  assert.equal(lookLine({ who: "Ann", where: "Cellar room" }), "Ann searched Cellar room.");
  assert.equal(revealLine({ what: "the coal door", by: ["Ann", "Bo"] }), "Revealed on the plan: the coal door, found by Ann and Bo.");
});

test("a revealed find reaches every screen: the hatch hidden from the cellar is drawn there once she reveals it", () => {
  let s = startState(PLAN, { arrive: "kiosk@ground", tokens: { ann: {} } });
  s = resolveMoves(PLAN, s, { ann: wayNo("stair:cellar-ground") }).state;
  s = resolveMoves(PLAN, s, { ann: "go:store@cellar" }).state;
  const before = viewFor(PLAN, s, "player").ways.map((w) => w.id);
  const after = viewFor(PLAN, reveal(s, { ways: ["w-coal"] }), "player").ways.map((w) => w.id);
  assert.ok(!before.includes(wayNo("w-coal")) && after.includes(wayNo("w-coal")));
});

test("rooms mode's windows are kept off the plan: the seat's corner while its window is shut, the window itself when open, and any other open one (regression: the round's prompt hid the cellar)", async () => {
  const { roomsObstacles, ROOMS_CORNERS } = await import("../module/blank-inheritance/scripts/core/rooms/live.mjs");
  assert.deepEqual(roomsObstacles({ seat: "player" }), [{ ...ROOMS_CORNERS.player }], "a player between rounds: the prompt's corner stays reserved");
  assert.deepEqual(roomsObstacles({ seat: "gm" }), [{ ...ROOMS_CORNERS.gm }], "the GM: the desk's corner");
  assert.deepEqual(roomsObstacles({ seat: "player", last: { x: 0, y: 0, w: 320, h: 214 } }), [{ ...ROOMS_CORNERS.player, h: 214 }], "at the size the prompt last had");
  const dragged = { x: 900, y: 300, w: 320, h: 214 };
  assert.deepEqual(roomsObstacles({ seat: "player", own: dragged }), [dragged], "an open prompt stands for its corner, wherever it was dragged");
  const menu = { x: 72, y: 8, w: 320, h: 300 };
  assert.deepEqual(roomsObstacles({ seat: "player", open: [menu, null, { x: 1, y: 1, w: 0, h: 9 }] }), [{ ...ROOMS_CORNERS.player }, menu], "the activity menu as well, and nothing that is not a box");
});

test("the entry keeps the page's place and labels and the stage's wash; the players are given only the found rooms' labels and the people they can see (rooms.md §8.5)", async () => {
  const { roomsEntry, publicWords, labelledPlan } = await import("../module/blank-inheritance/scripts/core/rooms/live.mjs");
  const e = roomsEntry({
    plan: "at-x", placeId: "at-x", wash: 0.5, arrive: "hall@ground",
    rooms: { hall: { label: "The hall" }, back: { label: "Behind the screen" }, bare: {} },
    people: [{ id: "doc", at: "back@ground", name: "The doctor" }, { id: "clerk", at: "hall@ground", name: "The clerk" }, { id: "spy", at: "hall@ground", name: "A spy", hidden: true }]
  });
  assert.equal(e.placeId, "at-x");
  assert.deepEqual(e.labels, { hall: "The hall", back: "Behind the screen" }, "a room with no label adds none");
  assert.equal(e.wash, 0.5);
  assert.equal(roomsEntry({ plan: "p", wash: 3 }).wash, 0.85, "never so dark the picture is lost");
  assert.equal(roomsEntry({ plan: "p" }).wash, null, "none given: the skin's own");
  assert.equal(roomsEntry({ plan: "p" }).placeId, null);

  const state = { rooms: ["hall"], floors: ["ground"], tokens: { doc: { at: "back@ground", kind: "npc", hidden: false }, clerk: { at: "hall@ground", kind: "npc", hidden: false }, spy: { at: "hall@ground", kind: "npc", hidden: true } } };
  const words = publicWords(e, state);
  assert.deepEqual(words.labels, { hall: "The hall" }, "behind the screen is not found yet: its label stays off the players' screens");
  assert.deepEqual(words.people.map((p) => p.id), ["clerk"], "the hidden one is left out, and so is the doctor, in a room not found yet");
  assert.ok(!["Behind the screen", "A spy", "The doctor"].some((w) => JSON.stringify(words).includes(w)));
  assert.deepEqual(publicWords(e, { ...state, rooms: ["hall", "back"] }).people.map((p) => p.id), ["doc", "clerk"], "found, the room names its doctor");
  assert.deepEqual(publicWords(e, { ...state, rooms: ["hall", "back"], floors: [] }).people, [], "nobody is named on a floor the table has not reached (Sanza asleep in the sluice, before anybody goes down)");

  const plan = { id: "at-x", rooms: [{ id: "hall" }, { id: "back" }, { id: "island", label: "The island" }] };
  assert.deepEqual(labelledPlan(plan, words.labels).rooms.map((r) => r.label ?? null), ["The hall", null, "The island"], "an outside place keeps the plan's own name");
  assert.equal(plan.rooms[0].label, undefined, "the loaded plan itself is not changed");
});

test("each floor's sheet is titled as the page says, and the players are given a title once the table has reached that floor; the places an (out) way leads to are named by the page", async () => {
  const { roomsEntry, publicWords, labelledPlan } = await import("../module/blank-inheritance/scripts/core/rooms/live.mjs");
  const e = roomsEntry({ plan: "at-flood-tunnel", sheets: { cellar: "The drain", outside: "The street", top: "" }, outside: { sea: "The sea" }, rooms: { panel: { label: "The panel" } } });
  assert.deepEqual(e.sheets, { cellar: "The drain", outside: "The street" });
  assert.deepEqual(e.labels, { sea: "The sea", panel: "The panel" });
  const words = publicWords(e, { rooms: ["panel", "sea"], floors: ["outside"], tokens: {} });
  assert.deepEqual(words.sheets, { outside: "The street" }, "with no plan to say which floors are secret, only the floors reached");
  const open = publicWords(e, { rooms: [], floors: ["outside"], tokens: {} }, { floors: [{ id: "cellar" }, { id: "outside" }] });
  assert.deepEqual(open.sheets, { cellar: "The drain", outside: "The street" }, "the drain is titled before anybody goes down: no sheet falls back to CELLAR");
  const secret = publicWords(e, { rooms: [], floors: ["outside"], tokens: {} }, { floors: [{ id: "cellar", secret: true }, { id: "outside" }] });
  assert.deepEqual(secret.sheets, { outside: "The street" }, "a secret floor's title waits until it is reached");
  const plan = { id: "at-flood-tunnel", floors: [{ id: "cellar" }, { id: "outside" }], rooms: [] };
  assert.deepEqual(labelledPlan(plan, {}, e.sheets).floors.map((f) => f.label), ["The drain", "The street"]);
  assert.deepEqual(labelledPlan(plan, {}, words.sheets).floors.map((f) => f.label ?? null), [null, "The street"]);
});

test("a scene's entry from its two halves, by name: the page's story wins and the stage's drawing is kept, whichever is passed first (regression: the halves were swapped under the bridge, and no desk opened)", async () => {
  const { roomsEntryOf } = await import("../module/blank-inheritance/scripts/core/rooms/live.mjs");
  const { readFileSync } = await import("node:fs");
  const { parseScene } = await import("../module/blank-inheritance/scripts/core/book/parse.mjs");
  const file = "gm-book/b1c1e1/15-intake-medicals.md";
  const page = parseScene(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), { file }).rooms;
  const stage = { wash: 0.45 };
  for (const e of [roomsEntryOf({ page, stage }), roomsEntryOf({ stage, page })]) {
    assert.equal(e.plan, "at-medical", "the plan is the page's place");
    assert.equal(e.arrive, "intake-hall@ground", "where the six arrive is the page's");
    assert.equal(e.labels["behind-the-screen"], "Behind the screen");
    assert.equal(e.wash, 0.45, "the darkness is the stage's");
  }
  assert.equal(roomsEntryOf({ stage }), null, "a stage with no plan and no page is no building");
  assert.equal(roomsEntryOf({}), null);
});
