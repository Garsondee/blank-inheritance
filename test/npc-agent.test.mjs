// The NPC Agent (design/npc-agent.md): recipes of GM Core bands -> creature and hazard files -> sf2e Actors with a deliberate token.
//
// Tier 1 (always runs): the hazard tables are what the SRD mirror says, the builders read GM Core's rows, the Actor generators write
// what the recipe says, the token policy, the command's make/rebuild/show.
// Tier 3 (skips loudly without the gitignored gamesystems/sf2e and foundryvtt trees): every field path, Item shape and vocabulary word
// the generators write is one sf2e's own shipped bestiaries use, and the token constants are Foundry's own.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { build as buildHazardTables, OUTPUT as HAZARD_OUTPUT } from "../tools/reference-extract/hazard-building.mjs";
import { buildHazard, stealthDisableDc, minimumRank } from "../module/blank-inheritance/scripts/core/npc-generator/hazard.mjs";
import { buildHazardActorData } from "../module/blank-inheritance/scripts/core/generators/hazard.mjs";
import { buildCreatureActorData } from "../module/blank-inheritance/scripts/core/generators/creature.mjs";
import { buildNpcActorData } from "../module/blank-inheritance/scripts/core/generators/npc.mjs";
import { parseFrequency, slug } from "../module/blank-inheritance/scripts/core/generators/combat-statblock.mjs";
import { buildPrototypeToken, TOKEN_DISPOSITIONS, TOKEN_DISPLAY_MODES } from "../module/blank-inheritance/scripts/core/generators/prototype-token.mjs";
import { make, load, show, actorFor, rebuildAll, gaps } from "../tools/npc-agent/agent.mjs";
import { readPackDocuments } from "../tools/pack-extractor/read-pack.mjs";
import { flattenPaths, resolveActorTemplate, hasPath } from "./support/sf2e-template.mjs";
import { bandOf, averageDamage, likeness, find as findInIndex, lookup, INDEX } from "../tools/npc-agent/compendium.mjs";
import { applyReskin, replaceWords, relinkText, adjustedLevel } from "../module/blank-inheritance/scripts/core/generators/reskin.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "..");
const fixtures = path.join(here, "fixtures", "npc-agent");
const recipe = (name) => JSON.parse(readFileSync(path.join(fixtures, `${name}.recipe.json`), "utf8"));
// the reskin recipes need the compendium library (an index of packs that live only on a machine with Foundry), so the general
// tests below take the made-from-bands recipes, and the reskin tests further down skip loudly without the library
const ALL_RECIPES = readdirSync(fixtures).filter((f) => f.endsWith(".recipe.json")).map((f) => f.replace(".recipe.json", ""));
const RECIPES = ALL_RECIPES.filter((n) => recipe(n).kind !== "reskin");
const deps = load();

// ---------------------------------------------------------------- tier 1: GM Core's numbers

test("the hazard tables file is what reference/srd/gm-core says (rerun tools/reference-extract/hazard-building.mjs)", () => {
  const have = readFileSync(path.join(repo, HAZARD_OUTPUT), "utf8");
  assert.equal(have, `${JSON.stringify(buildHazardTables(), null, 2)}\n`);
  const t = deps.hazardTables;
  assert.equal(Object.keys(t.defenses.byLevel).length, 26, "levels -1 to 24");
  // rows read straight from the book (GM Core pp. 113-115)
  assert.deepEqual(t.stealthDisable.byLevel["2"], { extreme: 21, high: 18, low: { min: 14, max: 15 } });
  assert.deepEqual(t.defenses.byLevel["1"], { ac: { extreme: 19, high: 16, low: 13 }, save: { extreme: 11, high: 10, low: 4 }, hardness: { min: 5, max: 7 }, hitPoints: { min: 23, max: 25 } });
  assert.deepEqual(t.offense.byLevel["2"].damage.complex, { dice: "1d10+4", average: 9 });
  assert.equal(minimumRank(t, 3, "high", { perception: true }), "expert");
  assert.equal(minimumRank(t, 12), "expert");
});

test("the hazard builder reads every number off GM Core's rows", () => {
  const box = make(recipe("junction-box"));
  assert.equal(box.stealth.dc, 17);
  assert.deepEqual(box.disable.map((d) => [d.skill, d.dc, d.rank]), [["thievery", 17, "trained"], ["computers", 13, "trained"]], "low is the lower end of '14 to 13'; an unstated rank is the moderate minimum (trained at 1)");
  assert.deepEqual(box.defenses, { ac: 16, fortitude: 10, reflex: 4, hardness: 6, hitPoints: 24, brokenThreshold: 12 });
  assert.equal(box.saveDc, 17);
  assert.equal(box.damage, "2d6+5", "a simple hazard deals the simple column");
  assert.deepEqual(box.immunities.map((i) => i.name), ["critical hits", "precision"]);

  const tide = make(recipe("rising-tide"));
  assert.equal(tide.stealth.dc, 18);
  assert.equal(tide.stealth.rank, null, "rank: none is an obvious hazard");
  assert.equal(tide.disable[0].dc, 18, "SCENE-MECHANICS.md's own number: Crafting, hard for level 2 (18)");
  assert.equal(tide.damage, "1d10+4", "a complex hazard deals the complex column");
  assert.equal(tide.defenses, undefined, "water has no part to break");
});

test("the hazard builder refuses what GM Core would not print", () => {
  const base = { level: 2, stealth: { band: "high" }, disable: [{ skill: "crafting", band: "high" }] };
  assert.throws(() => buildHazard({ ...base, complex: true }, { tables: deps.hazardTables }), /routine/);
  assert.throws(() => buildHazard({ ...base, disable: [] }, { tables: deps.hazardTables }), /disable/);
  assert.throws(() => buildHazard({ ...base, stealth: { band: "moderate" } }, { tables: deps.hazardTables }), /extreme, high or low/);
  assert.throws(() => stealthDisableDc(deps.hazardTables, 2, 40), /far outside/);
  assert.equal(stealthDisableDc(deps.hazardTables, 2, 20), 20, "a number inside the table's spread is kept as given");
});

test("a creature recipe builds from a GM Core road map and adds only what the designer gives", () => {
  const tough = make(recipe("dock-tough"));
  assert.equal(tough.type, "creature");
  assert.equal(tough.ac, 16, "soldier: high AC at level 1");
  assert.equal(tough.savingThrows.fortitude.modifier, 10, "soldier: high Fortitude at level 1");
  assert.equal(tough.strikes.length, 2);
  assert.equal(tough.skills.lore[0].proficiency.modifier, tough.skills.athletics.modifier, "a Lore at high reads the same skills row as a high skill");
  assert.deepEqual(tough.recipe, recipe("dock-tough"), "the recipe is kept inside the file it makes");

  const crab = make(recipe("harbour-crab"));
  assert.equal(crab.size, "large");
  assert.equal(crab.speed.land, 20);
  assert.equal(crab.speed.swim, 30);
  assert.equal(crab.perception.proficiency.modifier, 5, "brute: low Perception at level 2");
});

test("make() refuses a promoted status, a person, and a bad id", () => {
  assert.throws(() => make({ ...recipe("dock-tough"), authoring: { status: "sound" } }), /drafted/);
  assert.throws(() => make({ ...recipe("dock-tough"), kind: "npc" }), /roster/);
  assert.throws(() => make({ ...recipe("dock-tough"), id: "Dock Tough" }), /kebab-case/);
});

// ---------------------------------------------------------------- tier 1: the Actors

test("a creature's Actor carries its abilities, Lore, senses, defences, speeds, ranged range and reach", async () => {
  const tough = await buildCreatureActorData(make(recipe("dock-tough")));
  const byName = Object.fromEntries(tough.items.map((i) => [i.name, i]));
  assert.equal(byName["Reactive Strike"].type, "action");
  assert.deepEqual([byName["Reactive Strike"].system.actionType.value, byName["Reactive Strike"].system.actions.value], ["reaction", null]);
  assert.match(byName["Reactive Strike"].system.description.value, /<strong>Trigger<\/strong>/);
  assert.deepEqual([byName["Haul In"].system.actionType.value, byName["Haul In"].system.actions.value], ["action", 2]);
  assert.deepEqual(byName["Haul In"].system.frequency, { max: 1, per: "round" });
  assert.equal(byName["Dock Lore"].type, "lore");
  assert.equal(byName["Thrown Hook"].system.range.increment, 20);
  assert.deepEqual(byName.Boathook.system.traits.value, ["reach-10", "trip"]);
  assert.deepEqual(tough.system.details.languages, { value: ["common"], details: "" });
  assert.equal(tough.system.details.alliance, "opposition");

  const crab = await buildCreatureActorData(make(recipe("harbour-crab")));
  assert.equal(crab.system.traits.size.value, "lg");
  assert.deepEqual(crab.system.attributes.speed.otherSpeeds, [{ type: "swim", value: 30 }]);
  assert.deepEqual(crab.system.perception.senses, [{ type: "low-light-vision" }, { type: "tremorsense", acuity: "imprecise", range: 30 }]);
  assert.deepEqual(crab.system.attributes.resistances, [{ type: "piercing", value: 3, exceptions: [], doubleVs: [] }]);
  assert.deepEqual(crab.system.attributes.weaknesses, [{ type: "electricity", value: 3, exceptions: [] }]);
  assert.deepEqual(crab.system.attributes.immunities, [{ type: "inhaled", exceptions: [] }]);
  assert.equal(crab.system.details.languages, undefined, "languages: [\"none\"] writes nothing");
});

test("a hazard's Actor is sf2e's hazard shape: Stealth modifier, @Check disable, BT, routine, no placeholder left", async () => {
  const box = await buildHazardActorData(make(recipe("junction-box")));
  assert.equal(box.type, "hazard");
  assert.equal(box.system.attributes.stealth.value, 7, "sf2e stores the modifier: DC 17 - 10");
  assert.equal(box.system.attributes.stealth.details, "<p>(trained) to spot the scorched panel</p>");
  assert.equal(box.system.details.disable, "<p>@Check[thievery|dc:17] (trained) to pull the fuse without touching the live wire, or @Check[computers|dc:13] (trained) to cut the power from the substation's panel.</p>");
  assert.deepEqual(box.system.attributes.hp, { value: 24, max: 24, temp: 0, details: "(BT 12)" });
  assert.equal(box.system.attributes.hardness, 6);
  assert.equal(box.system.details.isComplex, false);
  assert.equal(box.system.traits.size.value, "sm");
  assert.ok(!JSON.stringify(box).includes("{{"), "every placeholder is filled");
  assert.match(box.items[0].system.description.value, /@Check\[reflex\|dc:17\|basic\]/);

  const tide = await buildHazardActorData(make(recipe("rising-tide")));
  assert.equal(tide.system.details.isComplex, true);
  assert.match(tide.system.details.routine, /^<p>\(1 action\) The water rises/);
  assert.match(tide.system.details.routine, /@Damage\[\(1d10\+4\)\[bludgeoning\]\]/);
  assert.equal(tide.system.attributes.ac.value, null);
  assert.equal(tide.system.saves.fortitude.value, null);
  assert.equal(tide.system.attributes.stealth.details, "<p>to notice the water rising before it reaches the knee</p>", "no rank: found without Searching");
});

test("a {{saveDc}} with no save DC is an error, never a blank number", async () => {
  const entity = make(recipe("rising-tide"));
  delete entity.saveDc;
  await assert.rejects(() => buildHazardActorData(entity), /saveDc/);
});

test("the token policy: a person linked and neutral, a foe unlinked and hostile, a hazard without bars; GM-only name and bars", async () => {
  const person = buildPrototypeToken("npc", { affiliation: "directorate" });
  assert.deepEqual({ ...person, ring: undefined }, { actorLink: true, disposition: TOKEN_DISPOSITIONS.NEUTRAL, displayName: TOKEN_DISPLAY_MODES.OWNER, displayBars: TOKEN_DISPLAY_MODES.OWNER, bar1: { attribute: "attributes.hp" }, ring: undefined });
  assert.equal(buildPrototypeToken("npc", { statblock: { alliance: "party" } }).disposition, TOKEN_DISPOSITIONS.FRIENDLY);
  assert.equal(buildPrototypeToken("npc", { alliance: "opposition" }).disposition, TOKEN_DISPOSITIONS.HOSTILE);
  const foe = buildPrototypeToken("creature", { traits: ["animal"] });
  assert.equal(foe.actorLink, false);
  assert.equal(foe.disposition, TOKEN_DISPOSITIONS.HOSTILE);
  assert.equal(buildPrototypeToken("creature", { traits: ["unique"] }).actorLink, true, "a unique foe is one actor");
  const hazard = buildPrototypeToken("hazard", {});
  assert.equal(hazard.displayBars, TOKEN_DISPLAY_MODES.NONE);
  assert.equal(hazard.bar1, undefined);
  assert.equal(buildPrototypeToken("creature", { token: { disposition: "secret", displayName: "hover" } }).disposition, TOKEN_DISPOSITIONS.SECRET);
  assert.throws(() => buildPrototypeToken("creature", { token: { disposition: "angry" } }), /disposition/);
  assert.equal(buildPrototypeToken("npc", {}, { tokenImage: "x.webp" }).texture.src, "x.webp");
  for (const kind of ["npc", "creature", "hazard"]) {
    assert.ok(!("width" in buildPrototypeToken(kind, {})), "sf2e sizes the token from the actor's size; never set here");
  }
  // every generator uses it
  const npc = await buildNpcActorData({ id: "x", name: "X" });
  assert.equal(npc.prototypeToken.disposition, TOKEN_DISPOSITIONS.NEUTRAL);
});

test("parseFrequency and slug", () => {
  assert.deepEqual(parseFrequency("once per day"), { max: 1, per: "day" });
  assert.deepEqual(parseFrequency("3/round"), { max: 3, per: "round" });
  assert.deepEqual(parseFrequency("once per 10 minutes"), { max: 1, per: "PT10M" });
  assert.equal(parseFrequency("when the moon is full"), null);
  assert.equal(slug("Cold Iron"), "cold-iron");
  assert.equal(slug("death effects"), "death-effects");
});

test("an unparseable frequency goes into the description, never lost", async () => {
  const a = await buildCreatureActorData({ id: "f", name: "F", abilities: [{ name: "Moon", actionCost: "free", frequency: "when the moon is full", effectText: "It howls." }] });
  assert.equal(a.items[0].system.frequency, undefined);
  assert.match(a.items[0].system.description.value, /<strong>Frequency<\/strong> when the moon is full/);
});

// ---------------------------------------------------------------- tier 1: the command

test("rebuild --check finds a hand edit and a recipe's file re-derives exactly", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "npc-agent-"));
  try {
    for (const [dir, name] of [["data/creatures", "dock-tough"], ["data/hazards", "rising-tide"]]) {
      mkdirSync(path.join(root, dir), { recursive: true });
      const e = make(recipe(name));
      writeFileSync(path.join(root, dir, `${e.id}.json`), `${JSON.stringify(e, null, 2)}\n`);
    }
    let rows = rebuildAll({ root });
    assert.equal(rows.length, 2);
    assert.ok(rows.every((r) => JSON.stringify(r.have) === JSON.stringify(r.want)));
    const file = path.join(root, "data/creatures/npc-agent-fixture-dock-tough.json");
    const edited = JSON.parse(readFileSync(file, "utf8"));
    edited.ac = 30;
    writeFileSync(file, JSON.stringify(edited));
    rows = rebuildAll({ root });
    assert.ok(rows.some((r) => r.have.ac === 30 && r.want.ac === 16), "a hand edit is found");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("show() prints every fixture, and actorFor() makes an Actor of each", async () => {
  for (const name of RECIPES) {
    const e = make(recipe(name));
    const text = show(e);
    assert.match(text, new RegExp(e.name.toUpperCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    const actor = await actorFor(e);
    assert.equal(actor.type, e.type === "hazard" ? "hazard" : "npc");
    assert.match(actor._id, /^[a-zA-Z0-9]{16}$/);
  }
});

test("every made file in data/creatures and data/hazards is what its recipe makes (node tools/npc-agent/agent.mjs rebuild)", () => {
  for (const r of rebuildAll()) {
    if (r.skipped) continue;
    assert.equal(`${JSON.stringify(r.have, null, 2)}\n`, `${JSON.stringify(r.want, null, 2)}\n`, `${r.file} differs from its recipe`);
  }
});

// ---------------------------------------------------------------- tier 3: against sf2e's own shipped bestiaries

const PACKS = path.join(repo, "gamesystems", "sf2e", "packs");
const CONSTANTS = path.join(repo, "foundryvtt", "Foundry Virtual Tabletop", "resources", "app", "common", "constants.mjs");
const haveTrees = existsSync(PACKS) && existsSync(CONSTANTS);
const SKIP = "gamesystems/sf2e/ or foundryvtt/ not present locally (both gitignored): skipping loudly rather than failing or silently passing.";

let shipped = null;
function shippedData() {
  if (shipped) return shipped;
  const actors = [];
  const items = [];
  for (const p of readdirSync(PACKS).filter((p) => /bestiar/.test(p))) {
    for (const d of readPackDocuments(path.join(PACKS, p)).documents) {
      if (d.collection === "actors") actors.push(d.doc);
      if (d.collection === "actors.items") items.push(d.doc);
    }
  }
  const paths = (docs) => new Set(docs.flatMap((d) => flattenPaths(d.system ?? {})));
  const words = (fn) => new Set(actors.flatMap(fn));
  shipped = {
    npcPaths: paths(actors.filter((a) => a.type === "npc")),
    hazardPaths: paths(actors.filter((a) => a.type === "hazard")),
    itemPaths: Object.fromEntries(["action", "lore", "melee"].map((t) => [t, paths(items.filter((i) => i.type === t))])),
    resistances: words((a) => (a.system?.attributes?.resistances ?? []).map((r) => r.type)),
    weaknesses: words((a) => (a.system?.attributes?.weaknesses ?? []).map((r) => r.type)),
    immunities: words((a) => (a.system?.attributes?.immunities ?? []).map((r) => r.type)),
    senses: words((a) => (a.system?.perception?.senses ?? []).map((s) => s.type)),
    speeds: words((a) => (a.system?.attributes?.speed?.otherSpeeds ?? []).map((s) => s.type)),
    languages: words((a) => a.system?.details?.languages?.value ?? []),
    traits: words((a) => a.system?.traits?.value ?? []),
    itemTraits: new Set(items.flatMap((i) => i.system?.traits?.value ?? []))
  };
  return shipped;
}

/** A path is real if a shipped document has it, or a shipped document has its parent as a leaf (an empty array or object). */
const known = (set, p) => set.has(p) || [...set].some((s) => p.startsWith(`${s}.`));

// Fields that are real but that no shipped bestiary actor happens to carry; each was checked by hand against sf2e.mjs, and is listed
// so a new one has to be looked up too.
const CHECKED_BY_HAND = {
  // sf2e.mjs (1.4.1) line ~23507: the actor config writes system.details.alliance; unset means "party if a player owns it, else
  // opposition", null means neutral. The packs never set it, because their creatures are all the default.
  paths: ["details.alliance"]
};

test("tier 3: every system path the generators write is one a shipped sf2e npc or hazard has", { skip: !haveTrees && SKIP }, async () => {
  const s = shippedData();
  const templateJson = JSON.parse(readFileSync(path.join(repo, "gamesystems", "sf2e", "template.json"), "utf8"));
  const npcTemplate = resolveActorTemplate(templateJson, "npc");
  for (const name of RECIPES) {
    const e = make(recipe(name));
    const actor = await actorFor(e);
    const set = e.type === "hazard" ? s.hazardPaths : s.npcPaths;
    const bad = flattenPaths(actor.system).filter((p) => !p.startsWith("skills.") && !known(set, p) && !CHECKED_BY_HAND.paths.includes(p) && !(e.type !== "hazard" && hasPath(npcTemplate, p)));
    assert.deepEqual(bad, [], `${name}: these system paths appear on no shipped sf2e ${e.type === "hazard" ? "hazard" : "npc"}`);
    for (const item of actor.items) {
      const ib = flattenPaths(item.system).filter((p) => !p.startsWith("damageRolls.") && !known(s.itemPaths[item.type], p));
      assert.deepEqual(ib, [], `${name}: the ${item.type} item "${item.name}" writes paths no shipped ${item.type} item has`);
    }
  }
});

// sf2e's own word lists (CONFIG.PF2E), exported from a running sf2e by tools/npc-agent/foundry-check.mjs. Words seen in the shipped
// packs were not enough: "drowning" passed that test and the sheet showed "Immunities: undefined" (2026-11-22).
const VOCAB = JSON.parse(readFileSync(path.join(fixtures, "sf2e-vocabulary.json"), "utf8"));

test("every trait, damage type, sense, speed and language the fixtures use is in sf2e's CONFIG (sf2e-vocabulary.json)", async () => {
  const ok = (list, word, what) => assert.ok(VOCAB[list].includes(word), `"${word}" is not in sf2e ${VOCAB.sf2e}'s CONFIG.PF2E.${list} (${what}); the sheet would show it as undefined`);
  for (const name of RECIPES) {
    const actor = await actorFor(make(recipe(name)));
    const a = actor.system.attributes;
    for (const r of a.resistances ?? []) ok("resistanceTypes", r.type, "resistance");
    for (const r of a.weaknesses ?? []) ok("weaknessTypes", r.type, "weakness");
    for (const r of a.immunities ?? []) ok("immunityTypes", r.type, "immunity");
    for (const x of actor.system.perception?.senses ?? []) ok("senses", x.type, "sense");
    for (const l of actor.system.details.languages?.value ?? []) ok("languages", l, "language");
    for (const t of actor.system.traits.value) ok(actor.type === "hazard" ? "hazardTraits" : "creatureTraits", t, "trait");
    for (const i of actor.items.filter((i) => i.type === "melee")) {
      for (const t of i.system.traits.value) ok("npcAttackTraits", t, "strike trait");
    }
    for (const i of actor.items.filter((i) => i.type === "action" && i.system.frequency)) ok("frequencies", i.system.frequency.per, "frequency");
  }
  assert.ok(VOCAB.immunityTypes.includes("critical-hits") && !VOCAB.immunityTypes.includes("drowning"), "the regression this list exists for");
});

test("tier 3: the token constants are Foundry's own", { skip: !haveTrees && SKIP }, () => {
  const src = readFileSync(CONSTANTS, "utf8");
  const block = (name) => {
    const m = new RegExp(`export const ${name} = Object\\.freeze\\(\\{([\\s\\S]*?)\\}\\);`).exec(src);
    assert.ok(m, `${name} is gone from common/constants.mjs`);
    return Object.fromEntries([...m[1].matchAll(/^\s*([A-Z_]+):\s*(-?\d+)/gm)].map(([, k, v]) => [k, Number(v)]));
  };
  assert.deepEqual(block("TOKEN_DISPOSITIONS"), { ...TOKEN_DISPOSITIONS });
  assert.deepEqual(block("TOKEN_DISPLAY_MODES"), { ...TOKEN_DISPLAY_MODES });
});

// ---------------------------------------------------------------- the compendium library and reskins

test("grading a statistic against GM Core's bands, and how alike a creature is to a road map", () => {
  assert.equal(bandOf(deps.tables, "armorClass", 1, 16), "high");
  assert.equal(bandOf(deps.tables, "armorClass", 1, 15), "moderate");
  assert.equal(bandOf(deps.tables, "armorClass", 30, 50) !== null, true, "a level beyond the table is read at 24");
  assert.equal(averageDamage("2d12+6"), 19);
  assert.equal(averageDamage("1d4+1d6-1"), 5);
  const brute = deps.archetypes["roadmap-brute"];
  const exact = { ac: "moderate", hp: "high", perception: "low", fortitude: "high", reflex: "low", will: "low", str: "high", dex: "low", attack: "high", damage: "high" };
  assert.equal(likeness(exact, brute), 1);
  assert.equal(likeness({ ...exact, ac: "high", hp: "moderate" }, brute), 0.9, "one band off is half a match");
});

test("a reskin keeps the base and changes only what it names", () => {
  const base = {
    name: "Pirate", type: "npc", img: "systems/pf2e/icons/x.webp",
    system: { attributes: { adjustment: null }, traits: { value: ["human", "humanoid"], size: { value: "med" } }, details: { publicNotes: "<p>A pirate on a boat.</p>" } },
    items: [
      { _id: "a", name: "Cutlass", type: "melee", img: "systems/pf2e/icons/melee.svg", system: { bonus: { value: 10 }, description: { value: "The pirate cuts. @UUID[Compendium.pf2e.conditionitems.Item.z]{Frightened 1}" }, rules: [{ key: "FlatModifier" }] } },
      { _id: "b", name: "Bravery", type: "action", system: { description: { value: "The pirate is brave." } }, _stats: { x: 1 } }
    ]
  };
  const out = applyReskin(base, { name: "Bosun", adjustment: "weak", rename: { Cutlass: "Boathook" }, replace: { pirate: "bosun", boat: "barge" }, drop: ["Bravery"], traits: { add: ["aquatic"], remove: ["human"] } }, { relink: (uuid, label) => (/Frightened/.test(label) ? "Compendium.sf2e.conditions.Item.F" : null) });
  assert.equal(out.name, "Bosun");
  assert.equal(out.system.attributes.adjustment, "weak");
  assert.deepEqual(out.system.traits.value, ["humanoid", "aquatic"]);
  assert.equal(out.system.details.publicNotes, "<p>A bosun on a barge.</p>");
  assert.deepEqual(out.items.map((i) => i.name), ["Boathook"]);
  assert.equal(out.items[0].system.bonus.value, 10, "Paizo's numbers are kept");
  assert.deepEqual(out.items[0].system.rules, [{ key: "FlatModifier" }], "Paizo's rule elements are kept");
  assert.equal(out.items[0].system.description.value, "The bosun cuts. @UUID[Compendium.sf2e.conditions.Item.F]{Frightened 1}");
  assert.equal(out.items[0].img, "systems/sf2e/icons/default-icons/melee.svg", "a pf2e image with no sf2e twin becomes sf2e's default");
  assert.equal(base.items.length, 2, "the base is never changed");
  assert.throws(() => applyReskin(base, { name: "X", drop: ["Nope"] }), /no item called "Nope"/);
  assert.throws(() => applyReskin(base, { name: "X", adjustment: "huge" }), /adjustment/);
  assert.equal(replaceWords("Goblins and a goblin. Goblin!", { goblin: "dock rat" }), "Goblins and a dock rat. Dock rat!");
  assert.equal(relinkText("See @UUID[Compendium.pf2e.spells-srd.Item.q]{Fear}."), "See Fear.", "an unmendable link becomes its label");
  assert.deepEqual([adjustedLevel(2, "weak"), adjustedLevel(1, "weak"), adjustedLevel(0, "elite"), adjustedLevel(3, "elite")], [1, -1, 2, 4], "sf2e's own level rule");
});

const haveIndex = existsSync(INDEX);
const NO_INDEX = "no compendium library on this machine (node tools/npc-agent/compendium.mjs index, after installing a system with bestiaries): skipping loudly.";

test("the library: a search by role and by trait, and a lookup by name", { skip: !haveIndex && NO_INDEX }, () => {
  const index = JSON.parse(readFileSync(INDEX, "utf8"));
  assert.ok(index.entries.some((e) => e.source === "sf2e"), "sf2e's own bestiaries are in it");
  const brutes = findInIndex(index, { like: "roadmap-brute", level: "2", limit: 5, archetypes: deps.archetypes });
  assert.ok(brutes.length && brutes[0].likeness >= 0.8, "a level 2 brute is found");
  assert.ok(brutes.every((e, i) => i === 0 || brutes[i - 1].likeness >= e.likeness), "ranked by likeness");
  const traps = findInIndex(index, { type: "hazard", trait: "trap", level: "1..2", limit: 5 });
  assert.ok(traps.every((e) => e.type === "hazard" && e.traits.includes("trap") && e.level >= 1 && e.level <= 2));
  assert.equal(lookup(index, "Giant Centipede").source, "sf2e");
});

const reskinRecipes = ALL_RECIPES.filter((n) => recipe(n).kind === "reskin");
const pirateThere = haveIndex && JSON.parse(readFileSync(INDEX, "utf8")).entries.some((e) => e.uuid === recipe("smugglers-bosun").from);

test("a reskin recipe: NPC Core's Pirate, weak, becomes the Smuggler's Bosun, with nothing sf2e does not know", { skip: !pirateThere && "pf2e's NPC Core is not in the library here (install pf2e in the local Foundry, then index): skipping loudly." }, async () => {
  const e = make(recipe("smugglers-bosun"));
  assert.equal(e.type, "creature");
  assert.equal(e.level, 1, "weak takes level 2 to 1");
  assert.equal(e.source.name, "Pirate");
  assert.equal(e.source.package, "pf2e");
  assert.ok(!("_stats" in e.base) && e.base.items.every((i) => !("_stats" in i)), "another world's bookkeeping is stripped");
  const actor = await actorFor(e, { tokenImage: null, portraitImage: null });
  assert.equal(actor.type, "npc");
  assert.equal(actor.system.attributes.adjustment, "weak");
  assert.equal(actor.prototypeToken.disposition, TOKEN_DISPOSITIONS.HOSTILE);
  assert.deepEqual(gaps(actor), [], "every word is sf2e's, and every pf2e link is mended or made plain");
  assert.ok(actor.items.some((i) => i.name === "Boathook") && actor.items.some((i) => i.name === "Douse the Lamp"));
  assert.match(show(e), /reskin of Pirate/);
  for (const n of reskinRecipes) assert.doesNotThrow(() => make(recipe(n)));
});

// ---------------------------------------------------------------- foes and hazards sync like people (Ingram, 2026-11-22: "Yes, sync them")

test("the world sync's clean-up keeps every person, foe and hazard the sync just made (they were once deleted straight after)", async () => {
  const { processedSourceIds, orphanedSyncedDocuments, sourceIdFromPath } = await import("../module/blank-inheritance/scripts/core/world-sync.mjs");
  const content = { results: [
    { sourceId: "nobu", foundryType: "Actor", entityLabel: "npc" },
    { sourceId: "dock-tough", foundryType: "Actor", entityLabel: "creature", skipped: true },
    { sourceId: "rising-tide", foundryType: "Actor", entityLabel: "hazard" },
    { sourceId: "creature:broken", foundryType: "Case" }
  ] };
  const processed = processedSourceIds(content);
  assert.deepEqual(processed, ["nobu", "dock-tough", "rising-tide"], "a failed case's label is never taken for an id");
  // what foundry/sync.mjs#managedSourceIds does with them
  const live = new Set([...processed, ...["data/campaign/episodes/episode-c1e1-mothers-maiden-name.json"].map(sourceIdFromPath)]);
  const docs = ["nobu", "dock-tough", "rising-tide", "a-foe-whose-file-was-deleted"].map((id) => ({ id, name: id, sourceId: id, sourceHash: "h" }));
  assert.deepEqual(orphanedSyncedDocuments(docs, live).map((d) => d.sourceId), ["a-foe-whose-file-was-deleted"]);
});

test("foes and hazards reach the server and the world: both folders ship, and the content sync reads them", async () => {
  const { SYNCED_CAMPAIGN_DIRS } = await import("../tools/module-sync/stage-campaign-data.mjs");
  assert.ok(SYNCED_CAMPAIGN_DIRS.includes("creatures") && SYNCED_CAMPAIGN_DIRS.includes("hazards"));
  const sync = readFileSync(path.join(repo, "module/blank-inheritance/scripts/foundry/sync.mjs"), "utf8");
  assert.match(sync, /export const FOE_DIRS = \[\["creature", "data\/campaign\/creatures"\], \["hazard", "data\/campaign\/hazards"\]\];/);
  assert.match(sync, /runRealFoeCase\(`\$\{dir\}\/\$\{id\}\.json`/);
  const foeCase = sync.slice(sync.indexOf("async function runRealFoeCase"), sync.indexOf("async function sf2eRelinker"));
  assert.doesNotMatch(foeCase, /isPushable|withheldForDraftStatus/, "GM-only, like people: no approval gate");
  assert.match(foeCase, /setFlag\(FLAG_SCOPE, "sourceId"/, "flagged, so the clean-up knows it");
});

test("validateBuiltActor checks what Foundry made against the data sent", async () => {
  const { validateBuiltActor } = await import("../module/blank-inheritance/scripts/core/validate.mjs");
  const data = await buildHazardActorData(make(recipe("junction-box")));
  const same = { id: data._id, name: data.name, type: "hazard", system: data.system };
  assert.ok(validateBuiltActor(same, data, "x", "hazard").checks.every((c) => c.pass));
  const wrong = { ...same, system: { ...data.system, attributes: { ...data.system.attributes, hp: { max: 1 } } } };
  assert.ok(validateBuiltActor(wrong, data, "x", "hazard").checks.some((c) => !c.pass));
});

// ---------------------------------------------------------------- people are neutral by default (Ingram, 2026-11-22: "Yes, make them neutral")

test("a person is neutral (alliance null) unless their file says otherwise, and their token follows", async () => {
  const plain = await buildNpcActorData({ id: "p", name: "P", statblock: { level: 1 } });
  assert.equal(plain.system.details.alliance, null, "null is sf2e's neutral; unset would be opposition");
  assert.equal(plain.prototypeToken.disposition, TOKEN_DISPOSITIONS.NEUTRAL);
  const foe = await buildNpcActorData({ id: "f", name: "F", statblock: { level: 1, alliance: "opposition" } });
  assert.equal(foe.system.details.alliance, "opposition");
  assert.equal(foe.prototypeToken.disposition, TOKEN_DISPOSITIONS.HOSTILE);
  assert.equal((await buildNpcActorData({ id: "a", name: "A", alliance: "party" })).system.details.alliance, "party");
});

test("an unchanged person already in the world takes their side in place, never by a rebuild", async () => {
  const { sideUpdate } = await import("../module/blank-inheritance/scripts/core/generators/npc.mjs");
  const data = await buildNpcActorData({ id: "p", name: "P" });
  assert.deepEqual(sideUpdate({ system: { details: {} }, prototypeToken: { disposition: -1 } }, data), { "system.details.alliance": null, "prototypeToken.disposition": 0 });
  assert.equal(sideUpdate({ system: { details: { alliance: null } }, prototypeToken: { disposition: 0 } }, data), null, "nothing to do is nothing done");
  const sync = readFileSync(path.join(repo, "module/blank-inheritance/scripts/foundry/sync.mjs"), "utf8");
  const npcCase = sync.slice(sync.indexOf("async function runRealNpcCase"), sync.indexOf("async function runRealNpcCase") + 1500);
  assert.match(npcCase, /if \(shouldSkip\(existing, hash\)\) \{\s*\/\/[^\n]*\n\s*const side = sideUpdate\(existing\._source, data\);\s*if \(side\) await existing\.update\(side\);/);
});

test("a roster row can put a person on a side, and it reaches the Actor and its token (people are neutral otherwise)", async () => {
  // on fixtures since 2026-11-23: the old plot's roster (where the lender's men and the tug-hands were opposition) is retired
  const { generate } = await import("../tools/npc-generator/apply.mjs");
  const deps = { tables: load().tables, archetypes: { archetypes: load().archetypes } };
  const row = (npcId, extra = {}) => ({ npcId, archetype: "brawler", level: 1, appearsIn: [], note: "fixture", ...extra });
  for (const [r, side] of [[row("fixture-thug", { alliance: "opposition" }), "opposition"], [row("fixture-ally", { alliance: "party" }), "party"], [row("fixture-bystander"), null]]) {
    const statblock = generate(r, deps);
    const actor = await buildNpcActorData({ id: r.npcId, name: r.npcId, statblock });
    assert.equal(actor.system.details.alliance, side, r.npcId);
    assert.equal(actor.prototypeToken.disposition, side === "opposition" ? TOKEN_DISPOSITIONS.HOSTILE : side === "party" ? TOKEN_DISPOSITIONS.FRIENDLY : TOKEN_DISPOSITIONS.NEUTRAL, r.npcId);
  }
});
