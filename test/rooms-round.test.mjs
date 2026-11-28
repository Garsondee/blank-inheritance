// core/rooms/round.mjs: rooms mode's round (design/stagecraft/rooms.md §4, R7). Ingram, 26 November 2026: "ask all the
// players at the same time to pick a room and I'll ask them what they are doing in each"; 28 November (C147): picks seen
// as they come, and everybody moves on Go. The last test runs a whole round on the test house, through the stage's own
// core (module/stagecraft/scripts/core/rooms.mjs), the round, and the activities.

import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAN } from "../module/stagecraft/test/rooms-fixture.mjs";
import { startState, targetsFor, resolveMoves, reveal, viewFor, indexPlan } from "../module/stagecraft/scripts/core/rooms.mjs";
import { ELSE_ID } from "../module/blank-inheritance/scripts/core/choice-prompt.mjs";
import {
  ROOMS_PROMPT, ROUND_QUESTION, targetLabel, roundOptions, openRoomsRound, applyRoomPick, withFollowers, closeRoomsRound, resolveOrder
} from "../module/blank-inheritance/scripts/core/rooms/round.mjs";
import { roundTriggers, outcomes } from "../module/blank-inheritance/scripts/core/rooms/explore.mjs";
import { ROOMS, recruit } from "./fixtures/rooms-rules.mjs";

const LABELS = Object.fromEntries(PLAN.rooms.map((r) => [r.id, r.label]));
// what a player may see of the floors (never a secret one still folded), and the rooms that run through several
const CONTEXT = { floors: Object.fromEntries(PLAN.floors.filter((f) => !f.secret).map((f) => [f.id, f.label])), spans: PLAN.rooms.filter((r) => r.floors.length > 1).map((r) => r.id) };
const wayNo = (id) => `way:${indexPlan(PLAN).waysById.get(id).n}`;
const roster = [{ userId: "u-ann", characterName: "Ann" }, { userId: "u-bo", characterName: "Bo" }, { userId: "u-cy", characterName: "Cy" }];
const tokenOf = { "u-ann": "ann", "u-bo": "bo", "u-cy": "cy" };
const opening = () => startState(PLAN, { arrive: "kiosk@ground", tokens: { ann: {}, bo: {}, cy: {} } });
const targetsAll = (state, opts) => Object.fromEntries(Object.keys(state.tokens).map((t) => [t, targetsFor(PLAN, state, t, opts)]));
const allowedFor = (targets, token) => targets[token].map((t) => t.id);

test("a round's options are every target any party token may pick, once each, with Something else last", () => {
  const targets = targetsAll(opening());
  const options = roundOptions(targets, LABELS, CONTEXT);
  assert.equal(new Set(options.map((o) => o.id)).size, options.length, "no option twice");
  assert.deepEqual(options.map((o) => o.label), ["Stay here", "Front office", "Quay", "Stair, ground floor", "Up the stair to the first floor", "Down the stair to the cellar"]);
  const round = openRoomsRound({ id: "r1", sceneId: "test-scene", round: 1, kind: "explore", options });
  assert.equal(round.kind, ROOMS_PROMPT);
  assert.equal(round.question, ROUND_QUESTION);
  assert.equal(round.options.at(-1).id, ELSE_ID, "Something else is always there, and always last");
  assert.equal(round.roundKind, "explore");
});

test("no option names a room nobody has found", () => {
  let s = opening();
  s = resolveMoves(PLAN, s, { ann: wayNo("stair:ground-first") }).state;
  s = resolveMoves(PLAN, s, { ann: "go:ledger@first" }).state;
  const options = roundOptions(targetsAll(s), LABELS);
  const said = JSON.stringify(options);
  for (const hidden of ["Outside wall", "wall"]) assert.ok(!said.includes(hidden), `an option names ${hidden}`);
  assert.ok(options.some((o) => o.label === "Out of the window"), "the window onto the wall is offered as a window, naming nothing beyond it");
});

test("a pick the character cannot make is refused, with its reason; Something else is always allowed", () => {
  const targets = targetsAll(opening());
  const round = openRoomsRound({ id: "r1", sceneId: "test-scene", options: roundOptions(targets, LABELS) });
  assert.deepEqual(applyRoomPick(round, { userId: "u-ann", optionId: "go:ledger@first" }, allowedFor(targets, "ann")), { ok: false, reason: "no-way-through" });
  assert.equal(applyRoomPick(round, { userId: "u-ann", optionId: ELSE_ID }, allowedFor(targets, "ann")).ok, true);
  const picked = applyRoomPick(round, { userId: "u-ann", optionId: "go:front@ground" }, allowedFor(targets, "ann")).prompt;
  const back = applyRoomPick(picked, { userId: "u-ann", optionId: null }, allowedFor(targets, "ann")).prompt;
  assert.deepEqual(back.picks, {}, "a pick can be taken back");
});

test("everybody's pick is in the round's one shared record, as it comes (C147)", () => {
  const targets = targetsAll(opening());
  let round = openRoomsRound({ id: "r1", sceneId: "test-scene", options: roundOptions(targets, LABELS) });
  round = applyRoomPick(round, { userId: "u-ann", optionId: "go:front@ground" }, allowedFor(targets, "ann")).prompt;
  round = applyRoomPick(round, { userId: "u-bo", optionId: "go:stair@ground" }, allowedFor(targets, "bo")).prompt;
  assert.deepEqual(round.picks, { "u-ann": "go:front@ground", "u-bo": "go:stair@ground" });
});

test("Follow the Expert: a follower goes with their expert, unless they pick somewhere else", () => {
  const followers = { "u-bo": "u-ann", "u-cy": "u-ann" };
  const out = withFollowers({ "u-ann": "go:front@ground", "u-cy": "go:stair@ground" }, followers);
  assert.equal(out.picks["u-bo"], "go:front@ground");
  assert.deepEqual(out.following, ["u-bo"]);
  assert.deepEqual(out.stopped, ["u-cy"]);
});

test("Go: each token's move, who picked Something else, and who did not pick", () => {
  const targets = targetsAll(opening());
  let round = openRoomsRound({ id: "r1", sceneId: "test-scene", options: roundOptions(targets, LABELS) });
  round = applyRoomPick(round, { userId: "u-ann", optionId: wayNo("stair:ground-first") }, allowedFor(targets, "ann")).prompt;
  round = applyRoomPick(round, { userId: "u-bo", optionId: ELSE_ID }, allowedFor(targets, "bo")).prompt;
  const closed = closeRoomsRound(round, roster, tokenOf);
  assert.deepEqual(closed.moves, { ann: wayNo("stair:ground-first") });
  assert.deepEqual(closed.elsewhere, ["u-bo"]);
  assert.deepEqual(closed.undecided, ["u-cy"]);
  assert.ok(closed.settled.picks["u-ann"], "the whole split is kept for the record");
});

test("the GM resolves first the rooms where something triggered, then where an activity bears, then by numbers, lowest floor first", () => {
  const floorOf = (landing) => ({ cellar: 0, ground: 1, first: 2, top: 3 })[landing.split("@")[1]];
  const order = resolveOrder({
    occupied: { "front@ground": ["a", "b", "c"], "store@cellar": ["d"], "ledger@first": ["e"], "attic@top": ["f"], "kiosk@ground": [] },
    triggered: ["ledger@first"], relevant: ["store@cellar"], floorOf
  });
  assert.deepEqual(order, ["ledger@first", "store@cellar", "front@ground", "attic@top"]);
});

test("a whole round on the test house: picks, Go, a Searcher's secret look, her reveal, and the way it opens", () => {
  // round 1: Ann goes down the stair, Bo into the front office, Cy does something else
  let s = opening();
  let targets = targetsAll(s);
  let round = openRoomsRound({ id: "r1", sceneId: "test-scene", round: 1, options: roundOptions(targets, LABELS) });
  for (const [user, pick] of [["u-ann", wayNo("stair:cellar-ground")], ["u-bo", "go:front@ground"], ["u-cy", ELSE_ID]]) {
    const r = applyRoomPick(round, { userId: user, optionId: pick }, allowedFor(targets, tokenOf[user]));
    assert.ok(r.ok, `${user}'s pick was refused: ${r.reason}`);
    round = r.prompt;
  }
  let go = resolveMoves(PLAN, s, closeRoomsRound(round, roster, tokenOf).moves);
  s = go.state;
  assert.deepEqual(go.found.floors, ["cellar"]);
  const positions = (state) => Object.fromEntries(Object.entries(state.tokens).map(([id, t]) => [id, t.at]));
  const pcs = { ann: recruit({ activities: ["search"] }), bo: recruit(), cy: recruit() };
  let fired = roundTriggers({ round: { kind: "explore", n: 1 }, positions: positions(s), moves: go.moves, rooms: ROOMS, pcs });
  assert.deepEqual(fired.checks.map((c) => [c.who, c.kind]), [["bo", "hazard"]], "the loose board, for whoever walks into the front office");

  // round 2: Ann into the cellar room, Searching
  targets = targetsAll(s);
  round = openRoomsRound({ id: "r2", sceneId: "test-scene", round: 2, options: roundOptions(targets, LABELS) });
  round = applyRoomPick(round, { userId: "u-ann", optionId: "go:store@cellar" }, allowedFor(targets, "ann")).prompt;
  go = resolveMoves(PLAN, s, closeRoomsRound(round, roster, tokenOf).moves);
  s = go.state;
  fired = roundTriggers({ round: { kind: "explore", n: 2 }, positions: positions(s), moves: go.moves, rooms: ROOMS, pcs, history: fired.history });
  const look = fired.checks.find((c) => c.who === "ann");
  assert.equal(look.kind, "search");
  assert.equal(look.secret, true);
  const result = outcomes(look, { total: 21, die: 14 });
  assert.deepEqual(result.found.map((f) => f.id), ["coal-door"]);

  // nothing is drawn until she presses Reveal; then the hatch is, and from the cellar room the quay is one move away
  // through it, since it is barred on this side: the bar is drawn by whoever goes out (a danger round shows the one move)
  const oneMove = (state) => targetsFor(PLAN, state, "ann", { round: "danger" }).map((t) => t.id);
  assert.ok(!viewFor(PLAN, s, "player").ways.some((w) => w.kind === "hatch"));
  assert.ok(!oneMove(s).includes("go:quay@ground"));
  s = reveal(s, { ways: result.found.map((f) => f.reveals?.way).filter(Boolean) });
  assert.ok(viewFor(PLAN, s, "player").ways.some((w) => w.kind === "hatch"), "the hatch is drawn on her press");
  assert.ok(oneMove(s).includes("go:quay@ground"), "the next round offers the way the find opened");
  const out = resolveMoves(PLAN, s, { ann: "go:quay@ground" }, { round: "danger" });
  assert.deepEqual(out.opened, ["w-coal"]);
});

test("a label for every kind of target", () => {
  assert.equal(targetLabel({ kind: "stay" }), "Stay here");
  assert.equal(targetLabel({ kind: "room", to: "front@ground" }, LABELS, CONTEXT), "Front office");
  assert.equal(targetLabel({ kind: "room", to: "stair@first" }, LABELS, CONTEXT), "Stair, first floor");
  assert.equal(targetLabel({ kind: "stair", dir: "down", to: "stair@cellar" }, LABELS, CONTEXT), "Down the stair to the cellar");
  assert.equal(targetLabel({ kind: "stair", dir: "down" }), "Down the stair");
  assert.equal(targetLabel({ kind: "climb", dir: "up", to: "wall@top" }, LABELS, CONTEXT), "Climb up to the top floor");
  assert.equal(targetLabel({ kind: "through" }), "Through the way");
  assert.equal(targetLabel({ kind: "through", wayKind: "door" }), "Through the door");
  assert.equal(targetLabel({ kind: "through", wayKind: "window" }), "Out of the window");
  assert.equal(targetLabel({ kind: "through", wayKind: "hatch" }), "Through the hatch");
  // a secret floor still folded is not in what a player may see, so a way down to it names no floor
  assert.equal(targetLabel({ kind: "stair", dir: "down", to: "vault@under" }, LABELS, CONTEXT), "Down the stair");
});

test("however the six are spread, no two options share a label (regression: three landings of one stair were all \"Stair\")", () => {
  let s = opening();
  s = resolveMoves(PLAN, s, { ann: wayNo("stair:cellar-ground"), bo: "go:front@ground", cy: wayNo("stair:ground-first") }).state;
  const labels = roundOptions(targetsAll(s), LABELS, CONTEXT).map((o) => o.label);
  assert.equal(new Set(labels).size, labels.length, `two options share a label: ${labels.join(" | ")}`);
  assert.ok(labels.includes("Stair, cellar") && labels.includes("Stair, first floor") && labels.includes("Stair, ground floor"));
});
