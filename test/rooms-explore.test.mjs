// core/rooms/explore.mjs: what SF2E's exploration activities do by themselves in rooms mode (design/stagecraft/rooms.md
// §2 to §4, R7), by the Paizo Rules and Mechanics Agent's rulings (design/stagecraft/rooms-rules.md). Ingram, 26 November
// 2026: "Some things like exploration activities would automatically trigger and might reveal information, otherwise
// I'll be looking in the Book to see what each room should reveal, why, when and how."

import { test } from "node:test";
import assert from "node:assert/strict";
import { ROOMS, recruit } from "./fixtures/rooms-rules.mjs";
import {
  activitiesAllowed, effectiveActivities, initiativeWanted, degreeOf, roundTriggers, pressedCheck, foundInTime, outcomes,
  scoutCover, followTheExpert
} from "../module/blank-inheritance/scripts/core/rooms/explore.mjs";

const explore = (n = 1) => ({ kind: "explore", n });
const danger = (n = 1) => ({ kind: "danger", n });
const moveIn = (token, to, from = "kiosk@ground") => ({ token, from, to });
const dcIds = (check) => check.dcs.map((d) => d.id).sort();
/** Run rounds one after another, the history carried, each as { positions, moves, pcs, round, found }. */
function rounds(list) {
  let history = null;
  return list.map((r) => {
    const out = roundTriggers({ rooms: ROOMS, found: [], ...r, history });
    history = out.history;
    return out;
  });
}

test("one activity at a time, and a second only where a feat on the sheet says so", () => {
  assert.equal(activitiesAllowed(["search"]).ok, true);
  assert.deepEqual(activitiesAllowed(["search", "investigate"]), { ok: false, reason: "one-at-a-time" });
  assert.equal(activitiesAllowed(["search", "investigate"], ["cautious-trespasser"]).feat, "cautious-trespasser");
  assert.equal(activitiesAllowed(["scout", "search"], ["always-on-alert"]).ok, true);
  assert.equal(activitiesAllowed(["scout", "detect-magic"], ["always-on-alert"]).ok, false);
  assert.equal(activitiesAllowed(["avoid-notice", "detect-magic"], ["legendary-sneak"]).ok, true);
  assert.equal(activitiesAllowed(["defend", "investigate"], ["reflexive-hypotheses"]).ok, true);
  assert.equal(activitiesAllowed(["search", "scout", "investigate"], ["always-on-alert", "cautious-trespasser"]).ok, false);
  assert.ok(effectiveActivities(recruit({ activities: ["search"], feats: ["arcane-adept"] })).has("detect-magic"), "Arcane Adept: Search also gives Detect Magic");
  assert.ok(!effectiveActivities(recruit({ activities: ["search"] })).has("detect-magic"));
});

test("a Searcher's first round in a room is one secret look at everything hidden there; a thorough place waits for the second; then another way", () => {
  const ann = recruit({ activities: ["search"] });
  const [r1, r2, r3] = rounds([
    { round: explore(1), positions: { ann: "store@cellar" }, moves: [moveIn("ann", "store@cellar", "stair@cellar")], pcs: { ann } },
    { round: explore(2), positions: { ann: "store@cellar" }, moves: [], pcs: { ann } },
    { round: explore(3), positions: { ann: "store@cellar" }, moves: [], pcs: { ann } }
  ]);
  assert.equal(r1.checks.length, 1);
  assert.equal(r1.checks[0].kind, "search");
  assert.equal(r1.checks[0].statistic, "perception");
  assert.deepEqual(dcIds(r1.checks[0]), ["coal-door"]);
  assert.deepEqual(r2.checks.map(dcIds), [["slip"]], "only by a thorough search: a second round of Searching there");
  assert.deepEqual(r3.checks, [], "a second chance at anything else needs another way: the GM's press");
});

test("a Searcher who came in doing something else has their first look on their first round of Searching", () => {
  const [r1, r2] = rounds([
    { round: explore(1), positions: { ann: "store@cellar" }, moves: [moveIn("ann", "store@cellar")], pcs: { ann: recruit() } },
    { round: explore(2), positions: { ann: "store@cellar" }, moves: [], pcs: { ann: recruit({ activities: ["search"] }) } }
  ]);
  assert.deepEqual(r1.checks, []);
  assert.deepEqual(r2.checks.map(dcIds), [["coal-door"]]);
});

test("a hazard that needs no special skill is noticed by everybody who walks in; a Searcher still has one look, one roll", () => {
  const [r] = rounds([{
    round: explore(),
    positions: { ann: "front@ground", bo: "front@ground" },
    moves: [moveIn("ann", "front@ground"), moveIn("bo", "front@ground")],
    pcs: { ann: recruit({ activities: ["search"] }), bo: recruit() }
  }]);
  const byWho = Object.fromEntries(r.checks.map((c) => [c.who, c]));
  assert.equal(r.checks.length, 2, "one roll each");
  assert.equal(byWho.bo.kind, "hazard");
  assert.deepEqual(dcIds(byWho.bo), ["loose-board"]);
  assert.equal(byWho.bo.dcs[0].dc, 16, "against the hazard's own Stealth DC");
  assert.equal(byWho.ann.kind, "search");
  assert.deepEqual(dcIds(byWho.ann), ["loose-board"]);
});

test("a hazard with a minimum proficiency is noticed only by a Searcher of that rank", () => {
  const pcs = { ann: recruit({ activities: ["search"], perceptionRank: 1 }), cy: recruit({ activities: ["search"], perceptionRank: 2 }), dee: recruit({ perceptionRank: 3 }) };
  const moves = ["ann", "cy", "dee"].map((t) => moveIn(t, "ledger@first", "stair@first"));
  const [r] = rounds([{ round: explore(), positions: { ann: "ledger@first", cy: "ledger@first", dee: "ledger@first" }, moves, pcs }]);
  assert.deepEqual(r.checks.map((c) => c.who), ["cy"]);
  assert.deepEqual(dcIds(r.checks[0]), ["glyph"]);
});

test("what a recruit's background knows is told to the GM, never rolled for", () => {
  const ann = recruit({ activities: ["search"], knows: ["tug-yard-hand"] });
  const [r1, r2] = rounds([
    { round: explore(1), positions: { ann: "store@cellar" }, moves: [moveIn("ann", "store@cellar")], pcs: { ann } },
    { round: explore(2), positions: { ann: "store@cellar" }, moves: [], pcs: { ann } }
  ]);
  assert.deepEqual(r1.facts.filter((f) => f.kind === "knows").map((f) => [f.who, f.thing, f.reveals?.way]), [["ann", "coal-door", "w-coal"]]);
  assert.deepEqual(r1.checks, [], "the coal door is known, and the slip waits for a thorough search");
  assert.deepEqual(r2.checks.map(dcIds), [["slip"]], "never rolled for, in a later round either");
});

test("a danger round runs no activities; a hazard and what a recruit knows still count", () => {
  const pcs = { ann: recruit({ activities: ["search", "investigate"], knows: ["tug-yard-hand"] }), bo: recruit() };
  const [r] = rounds([{ round: danger(), positions: { ann: "store@cellar", bo: "front@ground" }, moves: [moveIn("ann", "store@cellar"), moveIn("bo", "front@ground")], pcs }]);
  assert.deepEqual(r.checks.map((c) => [c.who, c.kind]), [["bo", "hazard"]]);
  assert.deepEqual(r.facts.map((f) => [f.who, f.kind]), [["ann", "knows"]]);
});

test("Investigate rolls once per room, in the player's chosen skill if the room lists it, else their best", () => {
  const go = (over) => rounds([{ round: explore(), positions: { ann: "store@cellar" }, moves: [moveIn("ann", "store@cellar")], pcs: { ann: recruit({ activities: ["investigate"], ...over }) } }])[0].checks[0];
  assert.equal(go({}).statistic, "society", "their best listed skill");
  assert.equal(go({ investigateSkill: "crafting" }).statistic, "crafting", "the player's own choice wins");
  const other = go({ investigateSkill: "medicine" });
  assert.equal(other.statistic, "society");
  assert.match(other.note, /medicine/);
  const c = go({});
  assert.equal(c.kind, "investigate");
  assert.equal(c.action, "recall-knowledge");
  assert.deepEqual(c.dcs.map((d) => [d.id, d.dc]), [["press", 16]]);
  assert.match(c.degrees.criticalFailure, /false lead/);
  const [, again] = rounds([
    { round: explore(1), positions: { ann: "store@cellar" }, moves: [moveIn("ann", "store@cellar")], pcs: { ann: recruit({ activities: ["investigate"] }) } },
    { round: explore(2), positions: { ann: "store@cellar" }, moves: [], pcs: { ann: recruit({ activities: ["investigate"] }) } }
  ]);
  assert.deepEqual(again.checks, []);
});

test("Detect Magic says only that magic is here, more with a heightened spell, and nothing of what hides from it", () => {
  const at = (landing, rank) => rounds([{ round: explore(), positions: { ann: landing }, moves: [moveIn("ann", landing)], pcs: { ann: recruit({ activities: ["detect-magic"], detectMagicRank: rank }) } }])[0].facts.filter((f) => f.kind === "magic");
  assert.deepEqual(at("ledger@first", 1).map((f) => [f.here, f.rank, f.source]), [[true, null, null]]);
  assert.deepEqual(at("ledger@first", 3).map((f) => [f.rank, f.source]), [[3, null]]);
  assert.deepEqual(at("ledger@first", 4).map((f) => [f.rank, f.source]), [[3, "the alarm glyph"]]);
  assert.deepEqual(at("attic@top", 4), [], "hidden from detect magic");
  const ann = recruit({ activities: ["detect-magic"] });
  const [, r2] = rounds([
    { round: explore(1), positions: { ann: "ledger@first" }, moves: [moveIn("ann", "ledger@first")], pcs: { ann } },
    { round: explore(2), positions: { ann: "ledger@first" }, moves: [], pcs: { ann } }
  ]);
  assert.deepEqual(r2.facts, [], "once per room");
});

test("where no magic works at all, a Detector is told so, and why, once per room (the Rock drinks magic)", () => {
  const ann = recruit({ activities: ["detect-magic"], detectMagicRank: 4 });
  const rock = { magic: "none", why: "the Rock drinks magic" };
  let history = null;
  const run = (landing, moved) => { const out = roundTriggers({ round: explore(), positions: { ann: landing }, moves: moved ? [moveIn("ann", landing)] : [], rooms: ROOMS, pcs: { ann }, place: rock, history }); history = out.history; return out.facts.filter((f) => f.kind === "magic"); };
  assert.deepEqual(run("ledger@first", true).map((f) => [f.here, f.why, f.rank ?? null]), [[false, "the Rock drinks magic", null]], "even a room that would have magic elsewhere");
  assert.deepEqual(run("ledger@first", false), [], "once per room");
  assert.deepEqual(run("store@cellar", true).map((f) => f.here), [false]);
});

test("Analyze Environment reads the gauges, again only when the reading changes, and never without the kit", () => {
  const pcs = { ann: recruit({ activities: ["analyze-environment"], canAnalyze: true }) };
  const hot = { ...ROOMS, store: { ...ROOMS.store, environment: { heat: "searing", air: "going" } } };
  let history = null;
  const run = (rooms, positions = { ann: "store@cellar" }) => { const out = roundTriggers({ round: explore(), positions, moves: [], rooms, pcs, history }); history = out.history; return out.facts.filter((f) => f.kind === "environment").map((f) => f.reading); };
  assert.deepEqual(run(ROOMS), ["heat: rising; air: thin"]);
  assert.deepEqual(run(ROOMS), []);
  assert.deepEqual(run(hot), ["heat: searing; air: going"]);
  const none = roundTriggers({ round: explore(), positions: { bo: "store@cellar" }, moves: [], rooms: ROOMS, pcs: { bo: recruit({ activities: ["analyze-environment"] }) } });
  assert.deepEqual(none.facts, [], "the activity needs environmental protection or a field kit");
});

test("Avoid Notice is a secret Stealth check on entering a room with people, and Society with Blend In in a crowd", () => {
  const sneak = recruit({ activities: ["avoid-notice"] });
  const [r1, r2] = rounds([
    { round: explore(1), positions: { ann: "attic@top" }, moves: [moveIn("ann", "attic@top", "stair@top")], pcs: { ann: sneak } },
    { round: explore(2), positions: { ann: "attic@top" }, moves: [], pcs: { ann: sneak } }
  ]);
  const c = r1.checks[0];
  assert.equal(c.kind, "avoid-notice");
  assert.equal(c.statistic, "stealth");
  assert.equal(c.secret, true);
  assert.deepEqual(c.dcs.map((d) => [d.id, d.dc]), [["host", 19], ["clerk", 15]]);
  assert.deepEqual(r2.checks, [], "only on entering");
  const [crowd] = rounds([{ round: explore(), positions: { ann: "kiosk@ground" }, moves: [moveIn("ann", "kiosk@ground", "front@ground")], pcs: { ann: recruit({ activities: ["avoid-notice"], feats: ["blend-in"] }) } }]);
  assert.equal(crowd.checks[0].statistic, "society");
  assert.equal(initiativeWanted(sneak), "stealth");
  assert.equal(initiativeWanted(recruit({ activities: ["search"] })), null);
});

test("Scout's bonus goes to the Scout's own room only, and is +2 with Always on Alert", () => {
  const pcs = { ann: recruit({ activities: ["scout"] }), bo: recruit(), cy: recruit() };
  const positions = { ann: "front@ground", bo: "front@ground", cy: "store@cellar" };
  assert.deepEqual(scoutCover({ pcs, positions, fightAt: "front@ground" }), { covered: ["ann", "bo"], bonus: 1, by: ["ann"] });
  assert.deepEqual(scoutCover({ pcs, positions, fightAt: "store@cellar" }), { covered: [], bonus: 0, by: [] });
  assert.equal(scoutCover({ pcs: { ...pcs, ann: recruit({ activities: ["scout"], feats: ["always-on-alert"] }) }, positions, fightAt: "front@ground" }).bonus, 2);
});

test("Follow the Expert's effect is filled in from the expert's rank, and an expert must be one", () => {
  assert.deepEqual(followTheExpert({ skill: "stealth", expertRanks: { stealth: 3 } }), { ok: true, skill: "stealth", rank: 3, bonus: 3 });
  assert.equal(followTheExpert({ skill: "stealth", expertRanks: { stealth: 2 } }).bonus, 2);
  assert.equal(followTheExpert({ skill: "stealth", expertRanks: { stealth: 4 } }).bonus, 4);
  assert.deepEqual(followTheExpert({ skill: "stealth", expertRanks: { stealth: 1 } }), { ok: false, reason: "not-expert" });
});

test("degrees of success follow Player Core, the natural 20 and the natural 1 included", () => {
  assert.equal(degreeOf(25, 15), 3);
  assert.equal(degreeOf(15, 15), 2);
  assert.equal(degreeOf(14, 15), 1);
  assert.equal(degreeOf(5, 15), 0);
  assert.equal(degreeOf(14, 15, 20), 2);
  assert.equal(degreeOf(15, 15, 1), 1);
  assert.equal(degreeOf(26, 15, 20), 3);
  assert.equal(degreeOf(4, 15, 1), 0);
});

test("a look says what it found and what it missed; Avoid Notice who noticed; Investigate the room's words", () => {
  const look = { kind: "search", dcs: [{ id: "coal-door", dc: 18, reveals: { way: "w-coal" } }, { id: "slip", dc: 15 }] };
  const o = outcomes(look, { total: 16, die: 9 });
  assert.deepEqual(o.found.map((f) => f.id), ["slip"]);
  assert.deepEqual(o.missed, ["coal-door"]);
  assert.deepEqual(outcomes(look, { total: 18, die: 11 }).found.map((f) => [f.id, f.reveals?.way ?? null]), [["coal-door", "w-coal"], ["slip", null]]);
  const sneak = outcomes({ kind: "avoid-notice", dcs: [{ id: "host", dc: 19 }, { id: "clerk", dc: 15 }] }, { total: 17, die: 10 });
  assert.deepEqual(sneak, { kind: "avoid-notice", unnoticedBy: ["clerk"], noticedBy: ["host"] });
  const inv = outcomes({ kind: "investigate", dcs: [{ id: "press", dc: 16 }], degrees: ROOMS.store.investigate.degrees }, { total: 6, die: 1 });
  assert.equal(inv.degree, 0);
  assert.equal(inv.falseLead, true);
  assert.match(inv.said, /false lead/);
});

test("the GM's presses: a Seek or another way looks at everything still hidden, thorough places too; Found, in time grants it all", () => {
  const seek = pressedCheck({ kind: "seek", who: "ann", landing: "store@cellar", room: ROOMS.store, pc: recruit() });
  assert.equal(seek.kind, "seek");
  assert.deepEqual(dcIds(seek), ["coal-door", "slip"]);
  assert.deepEqual(dcIds(pressedCheck({ kind: "search-again", landing: "store@cellar", room: ROOMS.store, pc: recruit(), found: ["coal-door"] })), ["slip"]);
  assert.equal(pressedCheck({ kind: "seek", landing: "ledger@first", room: ROOMS.ledger, pc: recruit({ perceptionRank: 1 }) }), null, "a hazard beyond their rank");
  assert.deepEqual(foundInTime(ROOMS.store, ["slip"]).map((x) => x.id), ["coal-door"]);
});

test("every check is secret, and says so to sf2e", () => {
  const pcs = {
    ann: recruit({ activities: ["search"] }), bo: recruit({ activities: ["investigate"] }), cy: recruit({ activities: ["avoid-notice"] }), dee: recruit()
  };
  const positions = { ann: "store@cellar", bo: "store@cellar", cy: "attic@top", dee: "front@ground" };
  const moves = Object.entries(positions).map(([t, at]) => moveIn(t, at));
  const [r] = rounds([{ round: explore(), positions, moves, pcs }]);
  assert.equal(r.checks.length, 4);
  for (const c of r.checks) {
    assert.equal(c.secret, true, `${c.kind} is not secret`);
    assert.ok(c.traits.includes("secret"), `${c.kind} does not carry the secret trait`);
  }
});

test("an Investigate with a DC for each skill rolls the skill with the most to spare over its own DC, against that DC (the screen: Medicine 15, or Hospital Lore 13)", () => {
  const screen = { id: "screen", name: "the screen", skills: ["medicine", "hospital-lore"], dc: 15, dcBySkill: { medicine: 15, "hospital-lore": 13 }, degrees: { criticalSuccess: "a", success: "b", failure: "c", criticalFailure: "d" } };
  const rooms = { ...ROOMS, store: { ...ROOMS.store, hidden: [], investigate: screen } };
  const go = (skills, over = {}) => roundTriggers({ rooms, found: [], round: explore(), positions: { ann: "store@cellar" }, moves: [moveIn("ann", "store@cellar")], pcs: { ann: recruit({ activities: ["investigate"], skills, ...over }) }, history: null }).checks[0];
  const lore = go({ medicine: 5, "hospital-lore": 4 });
  assert.deepEqual([lore.statistic, lore.dcs[0].dc], ["hospital-lore", 13], "+4 against 13 spares more than +5 against 15");
  const med = go({ medicine: 8, "hospital-lore": 4 });
  assert.deepEqual([med.statistic, med.dcs[0].dc], ["medicine", 15]);
  const chosen = go({ medicine: 8, "hospital-lore": 4 }, { investigateSkill: "hospital-lore" });
  assert.deepEqual([chosen.statistic, chosen.dcs[0].dc], ["hospital-lore", 13], "the player's own choice, at its own DC");
  const one = go({ medicine: 8 }, {});
  assert.equal(roundTriggers({ rooms: { ...rooms, store: { ...rooms.store, investigate: { ...screen, dcBySkill: undefined } } }, found: [], round: explore(), positions: { ann: "store@cellar" }, moves: [moveIn("ann", "store@cellar")], pcs: { ann: recruit({ activities: ["investigate"], skills: { medicine: 8 } }) }, history: null }).checks[0].dcs[0].dc, 15, "with no DC for each skill, the one DC");
  assert.equal(one.dcs[0].dc, 15);
});
