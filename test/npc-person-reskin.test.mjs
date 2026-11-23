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
