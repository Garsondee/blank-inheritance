// Whether a roll is thrown on a screen, how many dice, whether the total needs a plate, and who reacts
// (scripts/core/dice/decide.mjs; design/stagecraft/dice.md §1, §3, §7.1, §12).

import test from "node:test";
import assert from "node:assert/strict";
import { whyNot, capDice, needsPlate, reactionsOf, MOODS, MOOD_EMOTES, FRESH_FOR, stageCanThrow, messageAge } from "../scripts/core/dice/decide.mjs";

test("a roll's age is read by the server's clock, so a computer whose own clock runs fast still throws it (regression: Ingram's PC was 12.4 s ahead of the live server, and no roll was ever thrown)", () => {
  const server = 1_764_400_000_000;                   // the server's time now, as Foundry syncs it
  const sent = server - 300;                          // a roll the server stamped a moment ago
  const herClock = server + 12_400;                   // her PC's own clock, 12.4 seconds fast
  assert.ok((herClock - sent) / 1000 > FRESH_FOR, "by her own clock the roll looked old: this was the fault");
  assert.ok(messageAge(sent, server) <= FRESH_FOR, "by the server's clock it is fresh");
  assert.equal(whyNot({ dice: [{}], sight: { look: "solid" }, choice: {}, age: messageAge(sent, server) }), null, "and it is thrown");
  assert.equal(whyNot({ dice: [{}], sight: { look: "solid" }, choice: {}, age: messageAge(server - 60_000, server) }), "an old message", "a roll a minute old (a reload) is still not thrown again");
  assert.equal(messageAge(undefined, server), 0, "no timestamp: new");
});

test("every Stagecraft stage throws dice: the 3D stage, and the plain stage wherever the browser has WebGL (regression: the plain stage never threw, and the cold open showed no roll; Ingram, 2026-11-29)", () => {
  const on = { running: true, hasDice: true };
  assert.equal(stageCanThrow({ ...on, backend: "three" }), true);
  assert.equal(stageCanThrow({ ...on, backend: "flat", webgl: true }), true, "the plain stage throws, over a 3D picture of its own");
  assert.equal(stageCanThrow({ ...on, backend: "flat", webgl: false }), false, "only a browser with no WebGL at all cannot draw them");
  assert.equal(stageCanThrow({ ...on, running: false, backend: "three" }), false, "no stage running, no throw");
  assert.equal(stageCanThrow({ ...on, hasDice: false, backend: "three" }), false);
  assert.equal(stageCanThrow({}), false);
});
import { EMOTES } from "../scripts/core/emotes.mjs";
import { diceOf } from "../scripts/core/dice/read.mjs";

const d20 = diceOf([{ class: "Roll", total: 15, terms: [{ class: "Die", faces: 20, number: 1, results: [{ result: 12, active: true }] }, { class: "OperatorTerm", operator: "+" }, { class: "NumericTerm", number: 3 }] }]).dice;
const seen = { look: "solid", read: true };
const ok = { dice: d20, sight: seen, choice: {} };

test("a roll is thrown only when every switch allows it and a chooser asked for it", () => {
  assert.equal(whyNot(ok), null);
  assert.equal(whyNot({ ...ok, dice: [] }), "no dice");
  assert.equal(whyNot({ ...ok, world: false }), "dice are off for the table");
  assert.equal(whyNot({ ...ok, player: false }), "dice are off on this screen");
  assert.equal(whyNot({ ...ok, stage: false }), "no stage on this screen");
  assert.equal(whyNot({ ...ok, sceneOff: true }), "dice are off for this scene");
  assert.equal(whyNot({ ...ok, other: true }), "another dice module shows it");
  assert.equal(whyNot({ ...ok, age: FRESH_FOR + 1 }), "an old message");
  assert.equal(whyNot({ ...ok, choice: null }), "the chooser passed", "with no chooser, nothing is thrown: the feature is inert");
  assert.equal(whyNot({ ...ok, sight: { look: "none", read: false } }), "not for this screen", "a hidden GM roll is never thrown on a player's screen");
  assert.equal(whyNot({ ...ok, sight: { look: "ethereal", read: false } }), null, "a blind roll is thrown, as glass");
});

test("a big pool throws at most the cap, the kept dice first", () => {
  const many = Array.from({ length: 50 }, (_, i) => ({ shape: "d6", result: 1 + (i % 6), kept: i % 2 === 0 }));
  const out = capDice(many, 20);
  assert.equal(out.length, 20);
  assert.ok(out.every((d) => d.kept), "the 25 kept dice fill the 20 places before any dropped one");
  assert.equal(capDice(many.slice(0, 5), 20).length, 5);
});

test("the total has a plate only when it is not simply the one die's number", () => {
  assert.equal(needsPlate(d20, 15), true, "1d20+3: the die shows 12, the plate 15");
  assert.equal(needsPlate(d20, 12), false, "a bare d20 shows its own number");
  const two = diceOf([{ class: "Roll", total: 7, terms: [{ class: "Die", faces: 6, number: 2, results: [{ result: 3, active: true }, { result: 4, active: true }] }] }]).dice;
  assert.equal(needsPlate(two, 7), true);
  assert.equal(needsPlate(d20, null), false);
});

test("the roller reacts by mood, only where the number may be read, with a smaller echo from the party at a critical", () => {
  assert.deepEqual(MOODS, ["delight", "pleased", "annoyed", "upset"]);
  for (const m of MOODS) for (const e of MOOD_EMOTES[m]) assert.ok(EMOTES[e], `${e} is one of the stage's emotes`);
  assert.deepEqual(reactionsOf({ mood: "pleased", from: "a", read: true }).map((x) => [x.card, x.emote]), [["a", "pleased"]]);
  assert.deepEqual(reactionsOf({ mood: "delight", from: "a", read: false }), [], "a smile would tell a blind roll's result");
  assert.deepEqual(reactionsOf({ mood: null, from: "a", read: true }), [], "a damage roll has no mood");
  assert.deepEqual(reactionsOf({ mood: "annoyed", from: null, read: true }), []);
  const crit = reactionsOf({ mood: "delight", from: "a", read: true, near: ["a", "b", "c", "d", "e"] });
  assert.deepEqual(crit.filter((x) => x.card === "a").map((x) => x.emote), ["sparkle", "laugh"]);
  assert.equal(crit.filter((x) => x.card !== "a").length, 3, "at most three of the party echo it");
  assert.ok(crit.every((x) => x.at > 0));
});
