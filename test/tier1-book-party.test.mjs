// Tier 1 — who goes where when the Book moves the table (Ingram, 2026-11-22): everyone together, some of them, or their
// own choice on The City; the party splitting and coming back together. Pure arithmetic: no Foundry.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  goersFor, isEveryone, goerChips, toggleGoer, moveGoers, whereEveryoneIs, isSplit, departureFromPages
} from "../module/blank-inheritance/scripts/core/book/party.mjs";
import { normalizeDeparture } from "../module/blank-inheritance/scripts/core/departures.mjs";
import { goLive, emptyBookState, normalizeBookState } from "../module/blank-inheritance/scripts/core/book/state.mjs";

const roster = [
  { userId: "u1", name: "Pippa", characterName: "Aki" },
  { userId: "u2", name: "Sam", characterName: "Bo" },
  { userId: "u3", name: "Lee", characterName: "" },
];

test("with no pick, everyone goes; a pick sends just those, in roster order", () => {
  assert.deepEqual(goersFor(roster), ["u1", "u2", "u3"]);
  assert.deepEqual(goersFor(roster, ["u3", "u1"]), ["u1", "u3"]);
  assert.deepEqual(goersFor(roster, []), [], "every chip off sends nobody, and the Book refuses to go live with nobody");
  assert.equal(isEveryone(roster, ["u1", "u2", "u3"]), true);
  assert.equal(isEveryone(roster, ["u1", "u3"]), false);
  assert.equal(isEveryone([], []), false);
});

test("the chips by Go live: one per player, lit when going, named by their character where they have one", () => {
  assert.deepEqual(goerChips(roster, ["u2"]), [
    { userId: "u1", name: "Aki", going: false },
    { userId: "u2", name: "Bo", going: true },
    { userId: "u3", name: "Lee", going: false },
  ]);
});

test("turning chips off and on again comes back to everyone, stored as no pick", () => {
  let picked = null;
  picked = toggleGoer(roster, picked, "u2");
  assert.deepEqual(picked, ["u1", "u3"]);
  picked = toggleGoer(roster, picked, "u1");
  assert.deepEqual(picked, ["u3"]);
  picked = toggleGoer(roster, picked, "u1");
  picked = toggleGoer(roster, picked, "u2");
  assert.equal(picked, null, "everyone again is no pick at all");
});

test("going live walks only the goers, each from where they stand; the rest stay put", () => {
  const pawns = { u1: { placeRef: "long-hall" }, u2: { placeRef: "old-landing" }, u3: { placeRef: "long-hall" } };
  const { legs, pawns: after } = moveGoers(pawns, ["u1", "u2"], "the-tea-house");
  assert.deepEqual(legs, [
    { userId: "u1", from: "long-hall", to: "the-tea-house" },
    { userId: "u2", from: "old-landing", to: "the-tea-house" },
  ]);
  assert.equal(after.u1.placeRef, "the-tea-house");
  assert.equal(after.u3.placeRef, "long-hall", "the one left behind stays where they were");
});

test("a goer already there, or not yet on the map, does not walk; a scene with no place on the map moves nobody", () => {
  const pawns = { u1: { placeRef: "the-tea-house" } };
  const { legs, pawns: after } = moveGoers(pawns, ["u1", "u2"], "the-tea-house");
  assert.deepEqual(legs, []);
  assert.equal(after.u2.placeRef, "the-tea-house", "someone not yet on the map is stood there");
  // A scene off the map on purpose (a view from above, a dream: core/siting.mjs OFF_MAP_REASONS) has no locationRef.
  const offMap = moveGoers(pawns, ["u1"], null);
  assert.deepEqual(offMap.legs, []);
  assert.deepEqual(offMap.pawns, pawns);
});

test("everyone going to one place brings a split party back together", () => {
  const pawns = { u1: { placeRef: "the-tea-house" }, u2: { placeRef: "old-landing" }, u3: { placeRef: "old-landing" } };
  const names = { u1: "Aki", u2: "Bo", u3: "Lee" };
  assert.equal(isSplit(whereEveryoneIs(roster, pawns, { names })), true);
  const { pawns: after } = moveGoers(pawns, goersFor(roster), "long-hall");
  const groups = whereEveryoneIs(roster, after, { names, placeNames: { "long-hall": "The long hall" } });
  assert.equal(isSplit(groups), false);
  assert.deepEqual(groups, [{ placeRef: "long-hall", label: "The long hall", userIds: ["u1", "u2", "u3"], names: ["Aki", "Bo", "Lee"] }]);
});

test("who is where lists the places first, in order of appearance, and anyone not yet on the map last", () => {
  const pawns = { u2: { placeRef: "old-landing" }, u3: { placeRef: null } };
  const groups = whereEveryoneIs(roster, pawns, { names: { u1: "Aki", u2: "Bo", u3: "Lee" } });
  assert.deepEqual(groups.map((g) => [g.placeRef, g.names]), [["old-landing", ["Bo"]], [null, ["Aki", "Lee"]]]);
});

test("their own choice: Book pages become a departure on The City; a page nobody can walk to is left out and named", () => {
  const pages = [
    { id: "tea", title: "The tea house", placeRef: "manakos-tea-house", briefRef: "brief-tea" },
    { id: "dream", title: "The dream", placeRef: null, briefRef: "brief-dream", offMap: "A dream or vision" },
    { id: "nowhere", title: "Unplaced", placeRef: null },
    { id: "yard", title: "The yard", placeRef: "the-yard", briefRef: "brief-yard" },
  ];
  const { departure, skipped } = departureFromPages(pages, { kind: "free" });
  assert.equal(departure.kind, "free");
  assert.equal(departure.question, "Where does everyone go next?");
  assert.deepEqual(departure.destinations.map((d) => d.id), ["tea", "yard"]);
  assert.deepEqual(skipped, [
    { id: "dream", title: "The dream", why: "meta place: A dream or vision" },
    { id: "nowhere", title: "Unplaced", why: "no place yet" },
  ], "off the map on purpose is told apart from not placed yet");
  const live = normalizeDeparture(departure, { sourceBriefId: "brief-here" });
  assert.equal(live.kind, "free", "The City's own validation keeps it");
  assert.deepEqual(live.destinations.map((d) => [d.id, d.placeRef, d.briefRef]), [["tea", "manakos-tea-house", "brief-tea"], ["yard", "the-yard", "brief-yard"]]);
});

test("as one is a together departure, with its own question; nothing walkable makes no departure", () => {
  const one = departureFromPages([{ id: "a", title: "A", placeRef: "long-hall" }], { kind: "together", question: "  Which way?  " });
  assert.equal(one.departure.kind, "together");
  assert.equal(one.departure.question, "Which way?");
  assert.equal(departureFromPages([{ id: "d", title: "D", placeRef: null, offMap: "A view from above" }]).departure, null);
});

test("the Book remembers who is in the live scene; a follow that says nothing keeps it, and a new scene clears it", () => {
  let s = goLive(emptyBookState(), "s1", 100, { here: ["u1", "u2"] });
  assert.deepEqual(s.here, ["u1", "u2"]);
  s = goLive(s, "s1", 200);
  assert.deepEqual(s.here, ["u1", "u2"], "the table-follow hook says nothing about who, so who stays");
  s = goLive(s, "s2", 300);
  assert.equal(s.here, null, "a new scene with nobody said is everyone");
  s = goLive(s, "s2", 400, { here: [] });
  assert.equal(s.here, null, "an empty list is everyone");
  assert.equal(normalizeBookState(JSON.parse(JSON.stringify(goLive(emptyBookState(), "s3", 1, { here: ["u3"] })))).here[0], "u3", "it survives being stored");
});
