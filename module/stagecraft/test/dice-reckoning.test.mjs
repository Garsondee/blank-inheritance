// The result card's reckoning (core/dice/reckoning.mjs): how a total came together, against what, and whose roll it was, and
// the queue the results come in. Ingram, 2026-11-29: "currently the clarity of how things come together to create the result
// are not obvious at all"; "showing which player rolled what result underneath (or the character name if revealed or the PC
// name)"; "build in a system for revealing results in a queue".
import { test } from "node:test";
import assert from "node:assert/strict";
import { reckoningOf, whoOf, riseAt, countOf, TONES } from "../scripts/core/dice/reckoning.mjs";

const d20 = (result) => [{ face: "plain", result, kept: true }];

test("a check: the die leads, then each modifier by SF2E's name for it, then the total, the DC and the degree", () => {
  const story = { parts: [{ label: "d20", value: 13 }, { label: "Athletics", value: 7 }, { label: "Frightened", value: -2 }], dc: 18, degree: 2 };
  const r = reckoningOf({ story, dice: d20(13), total: 18, who: { name: "A Pilot-Track Candidate", colour: "#5fa8d3" } });
  assert.deepEqual(r.terms, [{ sign: "+", value: "7", label: "Athletics" }, { sign: "−", value: "2", label: "Frightened" }], "the die itself is the risen die, not a term");
  assert.equal(r.total, "18");
  assert.equal(r.dc, 18);
  assert.equal(r.degree, 2);
  assert.equal(r.tone, "success");
  assert.deepEqual(r.who, { name: "A Pilot-Track Candidate", colour: "#5fa8d3" });
});

test("each degree has a look of its own, and a roll against nothing a neutral one", () => {
  assert.deepEqual(TONES, ["critical-failure", "failure", "success", "critical-success"]);
  for (const [degree, tone] of TONES.entries()) assert.equal(reckoningOf({ story: { degree }, dice: d20(10), total: 12 }).tone, tone);
  assert.equal(reckoningOf({ story: {}, dice: d20(10), total: 12 }).tone, "neutral");
});

test("a breakdown the table keeps from this screen is one '?', so the dice and the total still agree", () => {
  const up = reckoningOf({ story: { parts: [], hidden: true, degree: 1 }, dice: d20(4), total: 9 });
  assert.deepEqual(up.terms, [{ sign: "+", value: "?", label: "" }]);
  const down = reckoningOf({ story: { parts: [], hidden: true }, dice: d20(14), total: 11 });
  assert.equal(down.terms[0].sign, "−");
  assert.deepEqual(reckoningOf({ story: { parts: [], hidden: true }, dice: d20(9), total: 9 }).terms, [], "nothing hidden made a difference: nothing to show");
});

test("a total is shown only when it says more than the die: a lone die with nothing added shows none, a pool or a modifier does", () => {
  assert.equal(reckoningOf({ story: { parts: [] }, dice: d20(13), total: 13 }).total, null);
  assert.equal(reckoningOf({ story: { parts: [] }, dice: [3, 4, 5, 3, 6, 5].map((result) => ({ face: "plain", result })), total: 26 }).total, "26");
  const damage = reckoningOf({ story: { parts: [{ label: "2d6", value: 7, die: true }, { label: "", value: 3 }] }, dice: [{ result: 3 }, { result: 4 }], total: 10 });
  assert.deepEqual(damage.terms, [{ sign: "+", value: "3", label: "" }]);
  assert.equal(damage.total, "10");
  // a dropped die (roll twice, keep the higher) is not in the sum
  assert.equal(reckoningOf({ story: { parts: [] }, dice: [{ result: 15 }, { result: 7, kept: false }], total: 15 }).total, null);
});

test("a die taken away cannot be read off a row that only adds: then every die is a term of its own", () => {
  const story = { parts: [{ label: "1d20", value: 12, die: true }, { label: "1d4", value: -3, die: true }] };
  const r = reckoningOf({ story, dice: [{ result: 12 }, { result: 3 }], total: 9 });
  assert.deepEqual(r.terms.map((t) => `${t.sign}${t.value} ${t.label}`), ["+12 1d20", "−3 1d4"]);
  assert.equal(r.total, "9");
});

test("a roll this screen may not read shows whose it was and nothing else", () => {
  const r = reckoningOf({ story: { parts: [{ label: "d20", value: 13 }, { label: "Stealth", value: 7 }], dc: 15, degree: 2 }, dice: d20(13), total: 20, who: { name: "Gamemaster" }, read: false });
  assert.deepEqual(r, { terms: [], total: null, dc: null, degree: null, tone: "neutral", natural: null, who: { name: "Gamemaster", colour: null } });
});

test("a percentile die counts its tens and its units", () => {
  assert.equal(countOf({ face: "tens", result: 75 }), 70);
  assert.equal(countOf({ face: "units", result: 75 }), 5);
  assert.equal(countOf({ face: "plain", result: 6 }), 6);
});

test("whose roll: the card's name as the table knows it, else a player's character, else the GM, a stranger named only to the GM", () => {
  // the throwing card: the adventure publishes only the revealed, under the name the table uses
  assert.deepEqual(whoOf({ card: { name: "The Patient\nYoung Clerk", colour: null }, author: { isGM: true, name: "Gamemaster" } }), { name: "The Patient Young Clerk", colour: null });
  // a player with no card on the stage: their character, then whom they speak as, then themselves
  const player = { isGM: false, name: "Sam", character: "A Pilot-Track Candidate", colour: "#5fa8d3" };
  assert.deepEqual(whoOf({ author: player, speaker: { name: "Sam", asSelf: true } }), { name: "A Pilot-Track Candidate", colour: "#5fa8d3" });
  assert.equal(whoOf({ author: { ...player, character: null }, speaker: { name: "Someone", asSelf: false } }).name, "Someone");
  assert.equal(whoOf({ author: { ...player, character: null }, speaker: { name: "", asSelf: true } }).name, "Sam");
  // the GM as themselves: by their own name, on every screen
  const gm = { isGM: true, name: "Gamemaster", colour: "#c9a45c" };
  assert.deepEqual(whoOf({ author: gm, speaker: { name: "Gamemaster", asSelf: true } }), { name: "Gamemaster", colour: "#c9a45c" });
  // the GM speaking for someone with no card: the table has not met them, so only the GM's screens name them
  assert.equal(whoOf({ author: gm, speaker: { name: "Baldwin", asSelf: false }, viewerIsGM: false }), null);
  assert.equal(whoOf({ author: gm, speaker: { name: "Baldwin", asSelf: false }, viewerIsGM: true }).name, "Baldwin");
  assert.equal(whoOf({}), null);
});

test("results come one at a time: a roll rises once its dice have lain a beat, and not until the last one showing has been up a moment", () => {
  const near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-9, `${why}: ${a}, not ${b}`);
  near(riseAt(10), 10, "nothing else showing: as soon as its own dice are ready");
  near(riseAt(10, [9.5], 1.2), 10.7, "a roll that rose half a second before: this one waits its turn");
  near(riseAt(10, [2], 1.2), 10, "one long since risen holds nothing up");
  near(riseAt(10, [9.5, 10.7], 1.2), 11.9, "behind every roll ahead of it in the queue");
});

// Ingram, 2026-11-29: "give the natural 1 and the natural 20 roll some special love ... NAT 1 and NAT 20 are special in
// addition to being crit success or fail". The card knows the natural, whatever the degree.
test("a natural 20 or 1 is on the reckoning, beside its degree, from the roll's own data or else off the dice", async () => {
  const { naturalOfDice } = await import("../scripts/core/dice/reckoning.mjs");
  const story = { parts: [{ label: "1d20", value: 20, die: true }, { label: "Athletics", value: 4 }], dc: 30, degree: 2 };
  const d20 = (result, kept = true) => ({ shape: "d20", face: "plain", faces: 20, result, kept });
  // Foundry's own natural, handed in: a natural 20 that only lifts a failure to a success is still a natural 20
  const lifted = reckoningOf({ story, dice: [d20(20)], total: 24, natural: 20 });
  assert.equal(lifted.natural, 20);
  assert.equal(lifted.tone, "success");
  assert.equal(reckoningOf({ story, dice: [d20(1)], total: 5, natural: 1 }).natural, 1);
  assert.equal(reckoningOf({ story, dice: [d20(13)], total: 17, natural: 13 }).natural, null, "any other face is no natural");
  assert.equal(reckoningOf({ story, dice: [d20(13)], total: 17, natural: null }).natural, null);
  // read off the dice when no roll data came (api.dice.throw): the one kept d20
  assert.equal(naturalOfDice([d20(4, false), d20(20)]), 20, "fortune: two thrown, the 20 kept");
  assert.equal(naturalOfDice([d20(1), d20(20, false)]), 1, "misfortune: the 1 kept");
  assert.equal(naturalOfDice([d20(20), d20(20)]), null, "a sum of d20s has no natural");
  assert.equal(naturalOfDice([{ shape: "d6", face: "plain", faces: 6, result: 1, kept: true }]), null);
  // a screen that may not read the roll knows no natural either
  assert.equal(reckoningOf({ story, dice: [d20(20)], total: 24, natural: 20, read: false }).natural, null);
});

test("the card dresses a natural on top of its degree, and a critical failure is no longer cracked", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../scripts/render/dice-results.mjs", import.meta.url), "utf8");
  assert.ok(src.includes('sc-nat-${m.natural}'), "the card carries sc-nat-20 or sc-nat-1");
  assert.ok(!/function crack\(/.test(src) && !src.includes("sc-crack"), "the crack is gone");
  const medal = src.slice(src.indexOf("function medalOf"), src.indexOf("function shard"));
  assert.ok(medal.includes('el("span", "sc-burst"), el("span", "sc-shock")'), "a natural 20's burst and ring of light");
  assert.ok(medal.includes('for (let k = 0; k < 4; k++) medal.append(shard(k));') && medal.includes('el("span", "sc-dust")'), "a natural 1's chips and dust");
  assert.ok(medal.includes('el("span", "sc-nat-word", "Natural"), el("span", "sc-nat-n", String(nat))'), "the plaque");
  const css = readFileSync(new URL("../styles/stagecraft.css", import.meta.url), "utf8");
  assert.ok(!css.includes("sc-crack"));
  assert.match(css, /\.sc-nat-word \{ font-size: max\(14px,/, "the plaque's words never under 14 px");
});
