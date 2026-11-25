// A person made from one of Paizo's own NPCs (Ingram, 2026-11-23: "If it's an NPC start in the NPC gallery and only create
// something from scratch if nothing is there that would be suitable. Reword things to make it more Kurose sounding."). The roster's
// `reskin` row is made by the NPC Agent's `make` into the person file's `reskin` (the whole Paizo Actor and its recipe), and the
// person is built from it with a person's rules on top: their own name, neutral, a person's linked token, their art and notes.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildNpcActorData } from "../module/blank-inheritance/scripts/core/generators/npc.mjs";
import { applyReskin } from "../module/blank-inheritance/scripts/core/generators/reskin.mjs";
import { reskinFor, withReskin } from "../tools/npc-generator/apply.mjs";
import { foreignReferences } from "../module/blank-inheritance/scripts/core/generators/reskin.mjs";
import { actorFor, gaps, make } from "../tools/npc-agent/agent.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bosun = JSON.parse(readFileSync(path.join(root, "test", "fixtures", "npc-agent", "smugglers-bosun.recipe.json"), "utf8"));
const haveLibrary = (() => { try { make(bosun); return true; } catch { return false; } })();
const skip = !haveLibrary && "the compendium library is not built on this machine (npm run npc-library -- index)";

test("a roster reskin becomes the file's `reskin`, and the person file loses any statblock", { skip }, () => {
  const person = { npcId: "probe-bosun", level: 1, reskin: { from: bosun.from, adjustment: "weak", rename: bosun.rename, replace: bosun.replace } };
  const block = reskinFor(person, "Probe Bosun", make);
  assert.equal(block.level, 1);
  assert.equal(block.source.uuid, bosun.from);
  assert.ok(block.base?.system && Array.isArray(block.base.items), "the whole Paizo Actor is kept");
  assert.equal(block.recipe.name, "Probe Bosun");
  assert.throws(() => reskinFor({ ...person, level: 2 }, "Probe", make), /comes out at 1/, "the roster's level must be what the reskin comes out at");
  const after = withReskin({ id: "probe-bosun", name: "Probe Bosun", statblock: { level: 0 } }, block);
  assert.equal("statblock" in after, false);
  assert.equal(after.reskin, block);
});

test("a reskinned person is the Paizo NPC with a person's rules: their name, neutral, linked, their art", { skip }, async () => {
  const block = reskinFor({ npcId: "probe-bosun", level: 1, reskin: { from: bosun.from, adjustment: "weak", rename: bosun.rename, replace: bosun.replace } }, "Probe Bosun", make);
  const actor = await actorFor({ id: "probe-bosun", type: "npc", name: "Probe Bosun", role: "x", reskin: block }, { tokenImage: "t.webp", portraitImage: "p.webp" });
  assert.equal(actor.name, "Probe Bosun");
  assert.equal(actor.type, "npc");
  assert.equal(actor.system.details.alliance, null, "neutral, never the Paizo NPC's opposition");
  assert.equal(actor.system.attributes.adjustment, "weak");
  assert.equal(actor.prototypeToken.actorLink, true, "a person's token is linked");
  assert.equal(actor.prototypeToken.disposition, 0, "and neutral");
  assert.equal(actor.img, "p.webp");
  assert.equal(actor.flags["blank-inheritance"].reskinOf, bosun.from);
  assert.ok(actor.items.some((i) => i.name === "Boathook"), "the recipe's renames reach the items");
  assert.ok(actor.items.length > 5, "Paizo's abilities, attacks and gear come with it");
  assert.deepEqual(gaps(actor), [], "nothing foreign or unknown is left on the sheet");
});

test("unautomate: an ability whose effect sf2e has no copy of keeps its aura and words, and loses only the foreign effect", () => {
  const base = {
    type: "npc",
    system: { traits: { value: [] }, details: {}, attributes: {} },
    items: [{ name: "Air of Authority", type: "action", system: { description: { value: "<p>-2 to Will DC.</p>" }, rules: [{ key: "Aura", radius: 10, slug: "air-of-authority", effects: [{ uuid: "Compendium.pf2e.bestiary-effects.Item.Df5j0AitqDVE08hL" }] }] } }]
  };
  const kept = applyReskin(base, { name: "X" });
  assert.equal(kept.items[0].system.rules[0].effects.length, 1, "without unautomate the effect stays (and make() lists it to look at)");
  assert.ok(foreignReferences(kept).length > 0);
  const out = applyReskin(base, { name: "X", unautomate: ["Air of Authority"] });
  assert.deepEqual(out.items[0].system.rules[0], { key: "Aura", radius: 10, slug: "air-of-authority" }, "the aura stays, its foreign effect goes");
  assert.equal(out.items[0].system.description.value, "<p>-2 to Will DC.</p>", "its words, which state the rule, stay");
  assert.deepEqual(foreignReferences(out), []);
});

test("REAL DATA: every reskinned person on the roster builds, with nothing foreign on its sheet", { skip }, async () => {
  const roster = JSON.parse(readFileSync(path.join(root, "data", "campaign", "npc-roster.json"), "utf8"));
  for (const person of roster.people.filter((p) => p.reskin)) {
    const file = JSON.parse(readFileSync(path.join(root, "data", "npcs", `${person.npcId}.json`), "utf8"));
    assert.ok(file.reskin && !file.statblock, `${person.npcId}: its file holds the reskin`);
    const actor = await actorFor(file, { tokenImage: null, portraitImage: null });
    assert.equal(actor.system.details.alliance, null, `${person.npcId}: neutral`);
    assert.deepEqual(gaps(actor), [], `${person.npcId}: nothing foreign or unknown`);
  }
});

test("an elite or weak reskin starts whole (current HP moves with the maximum, as sf2e's own switch does), and Perception can be set", async () => {
  const { hpAdjustment } = await import("../module/blank-inheritance/scripts/core/generators/reskin.mjs");
  assert.deepEqual([hpAdjustment(1, "elite"), hpAdjustment(3, "elite"), hpAdjustment(5, "elite"), hpAdjustment(20, "elite")], [10, 15, 20, 30], "sf2e's getHpAdjustment, elite");
  assert.deepEqual([hpAdjustment(0, "weak"), hpAdjustment(2, "weak"), hpAdjustment(3, "weak"), hpAdjustment(6, "weak"), hpAdjustment(21, "weak")], [0, -10, -15, -20, -30], "and weak");
  const base = { type: "npc", system: { details: { level: { value: 3 } }, attributes: { hp: { value: 50, max: 50 } }, perception: { mod: 4 }, traits: { value: [] } }, items: [] };
  assert.equal(applyReskin(base, { name: "X", adjustment: "elite" }).system.attributes.hp.value, 65, "the Mayor's case: 50 + 15, not left at 50 of 65");
  assert.equal(applyReskin(base, { name: "X", adjustment: "weak" }).system.attributes.hp.value, 35);
  assert.equal(applyReskin(base, { name: "X", perception: 10 }).system.perception.mod, 10);
  assert.throws(() => applyReskin(base, { name: "X", perception: "sharp" }));
});

test("a total printed beside Perception moves with a set Perception (Mr. Pell's Sense Motive, 2026-11-25)", () => {
  const base = { type: "npc", system: { details: { level: { value: 4 } }, attributes: {}, perception: { mod: 10, details: "(+17 to Sense Motive)" }, traits: { value: [] } }, items: [] };
  assert.equal(applyReskin(base, { name: "X", perception: 19 }).system.perception.details, "(+26 to Sense Motive)");
  assert.equal(applyReskin(base, { name: "X" }).system.perception.details, "(+17 to Sense Motive)", "untouched when Perception is");
  const plain = { ...base, system: { ...base.system, perception: { mod: 10, details: "+2 status vs. illusions" } } };
  assert.equal(applyReskin(plain, { name: "X", perception: 19 }).system.perception.details, "+2 status vs. illusions", "a bonus is not a total");
});

test("an elite or weak adjustment moves the printed Perception total too, since sf2e moves only the modifier (Ibuki, Banba, 2026-11-25)", () => {
  const base = { type: "npc", system: { details: { level: { value: 3 } }, attributes: { hp: { value: 40, max: 40 } }, perception: { mod: 7, details: "(+13 to Sense Motive)" }, traits: { value: [] } }, items: [] };
  assert.equal(applyReskin(base, { name: "X", adjustment: "elite" }).system.perception.details, "(+15 to Sense Motive)", "Mr. Ibuki's case");
  assert.equal(applyReskin(base, { name: "X", adjustment: "weak" }).system.perception.details, "(+11 to Sense Motive)");
  assert.equal(applyReskin(base, { name: "X", adjustment: "weak", perception: 10 }).system.perception.details, "(+14 to Sense Motive)", "on top of a set Perception: 13 + 3 - 2");
  assert.equal(applyReskin(base, { name: "X", adjustment: null }).system.perception.details, "(+13 to Sense Motive)");
});

test("a reskin gives a person their own people's tongues, speeds and senses (an athamaru deckhand swims)", () => {
  const base = { type: "npc", system: { details: { level: { value: 0 }, languages: { value: ["common"] } }, attributes: { speed: { value: 25, otherSpeeds: [] } }, perception: { mod: 3, senses: [] }, traits: { value: ["human", "humanoid"] } }, items: [] };
  const out = applyReskin(base, { name: "Saba", languages: ["common", "thalassic"], speeds: { land: 20, swim: 25 }, senses: [{ type: "low-light-vision" }], traits: { remove: ["human"], add: ["amphibious"] } });
  assert.deepEqual(out.system.details.languages.value, ["common", "thalassic"]);
  assert.equal(out.system.attributes.speed.value, 20);
  assert.deepEqual(out.system.attributes.speed.otherSpeeds, [{ type: "swim", value: 25 }]);
  assert.deepEqual(out.system.perception.senses, [{ type: "low-light-vision" }]);
  assert.deepEqual(out.system.traits.value, ["humanoid", "amphibious"]);
  const twice = applyReskin({ ...base, system: { ...base.system, perception: { mod: 3, senses: [{ type: "low-light-vision" }] } } }, { name: "X", senses: [{ type: "low-light-vision" }] });
  assert.equal(twice.system.perception.senses.length, 1, "a sense the base already has is not doubled");
});

test("a skeleton doctor: immunities replace a resistance to the same thing, and the saves note can be cleared (Doctor Mordant, 2026-11-24)", () => {
  const base = { type: "npc", system: { details: { level: { value: 15 } }, attributes: { immunities: [], resistances: [{ type: "poison", value: 15 }, { type: "fire", value: 5 }], allSaves: { value: "+2 status vs. poison and disease" } }, perception: { mod: 25 }, traits: { value: ["human", "humanoid"] } }, items: [] };
  const out = applyReskin(base, { name: "Doctor Mordant", immunities: ["disease", "poison", "poison"], allSaves: "", traits: { remove: ["human", "humanoid"], add: ["skeleton", "undead"] } });
  assert.deepEqual(out.system.attributes.immunities, [{ type: "disease", exceptions: [] }, { type: "poison", exceptions: [] }], "each once");
  assert.deepEqual(out.system.attributes.resistances, [{ type: "fire", value: 5 }], "the poison resistance goes: the immunity covers it");
  assert.equal(out.system.attributes.allSaves.value, "", "the +2 against poison and disease no longer holds");
  assert.throws(() => applyReskin(base, { name: "X", allSaves: null }));
});

test("a skill's special case takes the reskin's words, since the sheet shows it (Evangeline's \"+20 when Crafting gadgets\", 2026-11-25)", () => {
  const base = { type: "npc", system: { details: { level: { value: 6 } }, skills: { crafting: { base: 16, special: [{ base: 20, label: "when Crafting gadgets", predicate: ["crafting-gadgets"] }] } }, traits: { value: [] } }, items: [] };
  const out = applyReskin(base, { name: "The Fitter", replace: { "Crafting gadgets": "Crafting machines" } });
  assert.equal(out.system.skills.crafting.special[0].label, "when Crafting machines");
  assert.deepEqual(out.system.skills.crafting.special[0].predicate, ["crafting-gadgets"], "the rule's own predicate is left as sf2e reads it");
  assert.equal(out.system.skills.crafting.special[0].base, 20);
});

test("rebase: a Paizo NPC moved to another level keeps each statistic in its own band (the Gadgeteer at 12, for Evangeline, 2026-11-25)", async () => {
  const { rebasedNumbers } = await import("../tools/npc-agent/agent.mjs");
  const tables = JSON.parse(readFileSync(path.join(root, "tools/reference-extract/output/creature-building-math.json"), "utf8"));
  // NPC Core's Gadgeteer, level 6, as the library reads it: AC, HP, Perception and Will moderate, Fortitude low, Reflex high,
  // its Strike high to hit and low in damage
  const base = {
    type: "npc",
    system: { details: { level: { value: 6 } }, attributes: { ac: { value: 23 }, hp: { value: 95, max: 95 } }, perception: { mod: 14 },
      saves: { fortitude: { value: 11 }, reflex: { value: 16 }, will: { value: 14 } }, skills: { crafting: { base: 16, special: [{ base: 20, label: "when Crafting gadgets", predicate: ["crafting-gadgets"] }] } }, traits: { value: [] } },
    items: [
      { _id: "lore1", type: "lore", name: "Engineering Lore", system: { mod: { value: 18 } } },
      { _id: "fist1", type: "melee", name: "Fist", system: { bonus: { value: 16 }, damageRolls: { a: { damage: "1d4+7", damageType: "bludgeoning" } } } }
    ]
  };
  const r = rebasedNumbers(base, 12, tables);
  assert.equal(r.level, 12);
  assert.equal(r.from, 6);
  assert.equal(r.ac, 32, "moderate AC at 12");
  assert.equal(r.hp, 215, "moderate HP at 12, the middle of 211 to 219");
  assert.equal(r.perception, 22, "moderate Perception at 12");
  assert.deepEqual(r.saves, { fortitude: 19, reflex: 25, will: 22 });
  assert.equal(r.skills.crafting, 25, "Crafting +16 is high at 6, so +25 at 12");
  assert.equal(r.lore["Engineering Lore"], 28, "+18 is extreme at 6, so +28 at 12");
  assert.deepEqual(r.strikes.fist1, { bonus: 26, damage: "3d6+10" });

  // the module applies the plain numbers, then the recipe's own (a ruled Will, a ruled skill) on top
  const out = applyReskin(base, { name: "The Fitter", rebased: r, saves: { will: 25 }, skills: { deception: 28, crafting: 28 } });
  assert.equal(out.system.details.level.value, 12);
  assert.equal(out.system.attributes.ac.value, 32);
  assert.deepEqual([out.system.attributes.hp.value, out.system.attributes.hp.max], [215, 215], "starts whole");
  assert.equal(out.system.perception.mod, 22);
  assert.deepEqual([out.system.saves.fortitude.value, out.system.saves.reflex.value, out.system.saves.will.value], [19, 25, 25], "the ruled Will wins");
  assert.equal(out.system.skills.crafting.base, 28, "the ruled Crafting wins");
  assert.equal(out.system.skills.crafting.special[0].base, 32, "its special case stays +4 over it, as the Gadgeteer has it");
  assert.equal(out.system.skills.deception.base, 28);
  assert.equal(out.items.find((i) => i.name === "Engineering Lore").system.mod.value, 28);
  const fist = out.items.find((i) => i.name === "Fist");
  assert.equal(fist.system.bonus.value, 26);
  assert.equal(fist.system.damageRolls.a.damage, "3d6+10");
  assert.equal(base.items[1].system.bonus.value, 16, "the Paizo base is never changed");
  assert.throws(() => applyReskin(base, { name: "X", saves: { luck: 3 } }), /fortitude, reflex and will/);
});

test("a tongue sf2e has no language for goes in the languages' own free text, not as an unknown key (Evangeline's Minkaian, 2026-11-25)", () => {
  const base = { type: "npc", system: { details: { level: { value: 6 }, languages: { value: ["common"], details: "" } }, traits: { value: [] } }, items: [] };
  const out = applyReskin(base, { name: "The Fitter", languages: ["common"], languageDetails: "Minkaian" });
  assert.deepEqual(out.system.details.languages, { value: ["common"], details: "Minkaian" });
  assert.throws(() => applyReskin(base, { name: "X", languageDetails: ["Minkaian"] }), /languageDetails is text/);
});
