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
