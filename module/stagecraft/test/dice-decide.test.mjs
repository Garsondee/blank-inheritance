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

/* ------------------------------------------------------------------ how the total was reached (Ingram, 2026-11-29) */

import { storyOf, storyLines, plateRows, DEGREES } from "../scripts/core/dice/read.mjs";

// the shape of a real SF2E check, read in the rig (an Athletics check against DC 18), with two modifiers added
const CHECK_ROLL = { class: "CheckRoll", formula: "1d20 + 5", total: 18, options: { totalModifier: 5, showBreakdown: true, degreeOfSuccess: 2 },
  terms: [{ class: "Die", number: 1, faces: 20, results: [{ result: 13, active: true }] }, { class: "OperatorTerm", operator: "+" }, { class: "NumericTerm", number: 5 }] };
const CHECK_FLAGS = { sf2e: { context: { type: "skill-check", dc: { value: 18 }, outcome: "success" },
  modifiers: [{ label: "Athletics", modifier: 7, enabled: true }, { label: "Frightened", modifier: -2, enabled: true }, { label: "Off", modifier: 3, enabled: false }, { label: "Nothing", modifier: 0, enabled: true }] } };

test("an SF2E check shows how its total was reached: the die, then each modifier that counts by its name, the DC and the degree", () => {
  const s = storyOf({ roll: CHECK_ROLL, flags: CHECK_FLAGS, viewerIsGM: true });
  assert.deepEqual(s.parts, [{ label: "d20", value: 13 }, { label: "Athletics", value: 7 }, { label: "Frightened", value: -2 }], "disabled and zero modifiers are left out, as SF2E's own card leaves them");
  assert.equal(s.dc, 18);
  assert.equal(DEGREES[s.degree], "success");
  assert.deepEqual(storyLines(s), { sum: "13 + 7 Athletics − 2 Frightened", against: "vs DC 18 · Success" });
});

test("a player sees what SF2E's table settings let them: the breakdown as the roll allows, the DC and the degree only where the table shows them", () => {
  const hidden = storyOf({ roll: { ...CHECK_ROLL, options: { ...CHECK_ROLL.options, showBreakdown: false } }, flags: CHECK_FLAGS, viewerIsGM: false, metagame: { dcs: false, results: false } });
  assert.deepEqual(hidden, { parts: [], dc: null, degree: null }, "an NPC's breakdown, the DC and the outcome all kept from the player");
  const shown = storyOf({ roll: CHECK_ROLL, flags: CHECK_FLAGS, viewerIsGM: false, metagame: { dcs: true, results: true } });
  assert.equal(shown.parts.length, 3);
  assert.equal(shown.dc, 18);
  assert.equal(shown.degree, 2);
  const outcomeOnly = storyOf({ roll: CHECK_ROLL, flags: CHECK_FLAGS, viewerIsGM: false, metagame: { dcs: false, results: true } });
  assert.deepEqual(storyLines(outcomeOnly).against, "Success", "the degree without the DC, when the table shows outcomes but not DCs");
});

test("a plain /roll shows its dice and numbers; one die alone needs no sum", () => {
  const plain = { class: "Roll", formula: "1d20 + 5", total: 9, terms: [{ class: "Die", number: 1, faces: 20, results: [{ result: 4, active: true }] }, { class: "OperatorTerm", operator: "+" }, { class: "NumericTerm", number: 5 }] };
  assert.deepEqual(storyLines(storyOf({ roll: plain, flags: { core: {} } })), { sum: "4 + 5", against: null });
  const minus = { ...plain, terms: [plain.terms[0], { class: "OperatorTerm", operator: "-" }, { class: "NumericTerm", number: 2 }] };
  assert.equal(storyLines(storyOf({ roll: minus })).sum, "4 − 2");
  const alone = { class: "Roll", formula: "4d20", total: 40, terms: [{ class: "Die", number: 4, faces: 20, results: [10, 10, 10, 10].map((result) => ({ result, active: true })) }] };
  assert.deepEqual(storyOf({ roll: alone }).parts, [], "4d20: the dice and the total say it all");
});

test("a chat /roll that SF2E turns into a damage roll shows its sum too: its dice and numbers read from inside the pool (found in the rig, 2026-11-29)", () => {
  // SF2E makes "/roll 2d6 + 3" a DamageRoll: {2d6 + 3}, its terms nested in an InstancePool and an ArithmeticExpression
  const damage = { class: "DamageRoll", formula: "{2d6 + 3}", total: 10, options: { showBreakdown: true }, terms: [{ class: "InstancePool", rolls: [{ class: "DamageInstance", terms: [
    { class: "ArithmeticExpression", operator: "+", operands: [{ class: "Die", number: 2, faces: 6, results: [{ result: 3, active: true }, { result: 4, active: true }] }, { class: "NumericTerm", number: 3 }] }] }] }] };
  assert.deepEqual(storyLines(storyOf({ roll: damage, flags: { sf2e: {} }, viewerIsGM: true })), { sum: "7 + 3", against: null });
  const minus = structuredClone(damage);
  minus.terms[0].rolls[0].terms[0].operator = "-";
  assert.equal(storyLines(storyOf({ roll: minus, flags: { sf2e: {} } })).sum, "7 − 3");
});

test("the plate's lines break rather than shrink under the floor (found in the rig, 2026-11-29: a one-line DC and degree stood about nine pixels high)", () => {
  const measure = (text, px) => text.length * px * 0.5;          // half an em a letter, near enough Signika's
  const text = (row) => row.parts.map((p) => p.text).join("");
  // short: one line each, at full size
  const short = plateRows({ sum: "7 + 3", against: null }, measure);
  assert.deepEqual(short.map(text), ["7 + 3"]);
  assert.equal(short[0].px, 36);
  // the rig's check: DC and degree too long together, so each has a line, the degree in its own colour
  const check = plateRows({ sum: null, against: "vs DC 18 · Critical Failure" }, measure);
  assert.deepEqual(check.map(text), ["vs DC 18", "Critical Failure"]);
  assert.deepEqual(check[1].parts, [{ text: "Critical Failure", ink: "Critical Failure" }]);
  // together when they fit at the least size or more
  const fits = plateRows({ against: "vs DC 9 · Success" }, measure);
  assert.equal(fits.length, 1);
  assert.deepEqual(fits[0].parts.map((p) => p.ink), ["plain", "Success"]);
  // a long sum breaks between its terms, each sign with its number
  const long = plateRows({ sum: "13 + 7 Athletics − 2 Frightened + 1 Bless" }, measure);
  assert.ok(long.length > 1);
  assert.equal(long.map(text).join(" "), "13 + 7 Athletics − 2 Frightened + 1 Bless", "nothing lost or reordered");
  for (const row of long) assert.ok(!/[+−]$/.test(text(row)), `no line ends on a sign: "${text(row)}"`);
  // nothing anywhere under the least size while it could break instead, and no line wider than the plate
  for (const rows of [short, check, fits, long]) for (const row of rows) {
    assert.ok(row.px >= 30, `"${text(row)}" at ${row.px} px`);
    assert.ok(row.parts.reduce((n, p) => n + measure(p.text, row.px), 0) <= 292);
  }
  // one word too long for any line: smaller, never cut
  const word = plateRows({ sum: "4 + 2 Extraordinarilylongmodifiername" }, measure);
  assert.ok(word.every((row) => row.parts.reduce((n, p) => n + measure(p.text, row.px), 0) <= 292 || row.px === 14));
  assert.deepEqual(plateRows({}, measure), []);
});
