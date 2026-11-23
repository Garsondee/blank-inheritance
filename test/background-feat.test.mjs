// REGRESSION (the Boss Agent, 2026-11-23; E0's "made in the system"): the induction terminal grants the background's own skill feat
// at creation, for every background, sf2e's own included, and NOTHING else: the class's grants stay stripped (they once hung the
// embed). A feat that asks a question is granted only when its answer is known, so sf2e never opens a window mid-creation.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { backgroundFeatGrant, backgroundFeatPlan, featAnswers, grantKey, skillNamedInText } from "../module/blank-inheritance/scripts/core/background-feat.mjs";
import { backgroundCatalogueEntry, backgroundItemData } from "../module/blank-inheritance/scripts/core/generators/background.mjs";
import { readPackDocuments } from "../tools/pack-extractor/read-pack.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS = ["acrobatics", "arcana", "athletics", "computers", "crafting", "deception", "diplomacy", "intimidation", "medicine", "nature", "occultism", "performance", "piloting", "religion", "society", "stealth", "survival", "thievery"];
const skillLabels = new Map(SKILLS.map((s) => [s, s]));
const ASSURANCE_RULES = [{ key: "ChoiceSet", flag: "assurance", choices: { config: "skills" }, prompt: "PF2E.SpecificRule.Prompt.Skill" }];

test("sf2e's own grant key, and the one feat a background grants", () => {
  assert.equal(grantKey("bargain-hunter"), "bargainHunter");
  assert.equal(grantKey("Assurance"), "assurance");
  assert.deepEqual(backgroundFeatGrant({ system: { items: { a: { uuid: "Compendium.sf2e.feats.Item.X2jGFfLU5qI5XVot", name: "Streetwise" } } } }).name, "Streetwise");
  assert.equal(backgroundFeatGrant({ system: { items: {} } }), null, "a background with no feat grants nothing");
  assert.equal(backgroundFeatGrant({ system: { items: { a: { uuid: "Compendium.sf2e.feats.Item.aaaaaaaaaaaaaaaa" }, b: { uuid: "Compendium.sf2e.feats.Item.bbbbbbbbbbbbbbbb" } } } }), null, "never more than one");
});

test("QA's run: a feat granted by a GrantItem rule is the background's feat too, a fixed one or one its own question chose", () => {
  // Escaped Experiment, Chevalier, Trooper...: no system.items, a GrantItem rule (stripped with every grant rule before embedding)
  const fixed = { system: { items: {}, rules: [{ key: "GrantItem", uuid: "Compendium.sf2e.feats.Item.i4yRvVwvXbGZDsD1" }] } };
  assert.equal(backgroundFeatGrant(fixed)?.uuid, "Compendium.sf2e.feats.Item.i4yRvVwvXbGZDsD1");
  // Advocate: the feat comes with the option the player chose at the terminal's own question
  const advocate = { system: { items: {}, rules: [
    { key: "ChoiceSet", flag: "advocate", choices: [{ label: "x", value: { feat: "Compendium.sf2e.feats.Item.6ON8DjFXSMITZleX", skill: "diplomacy" } }, { label: "y", value: { feat: "Compendium.sf2e.feats.Item.wYerMk6F1RZb0Fwt", skill: "medicine" } }] },
    { key: "GrantItem", uuid: "{item|flags.system.rulesSelections.advocate.feat}" }
  ] } };
  assert.equal(backgroundFeatGrant(advocate, { advocate: "medicine" })?.uuid, "Compendium.sf2e.feats.Item.wYerMk6F1RZb0Fwt");
  assert.equal(backgroundFeatGrant(advocate, {}), null, "no answer, no feat: it waits for the sheet");
  // an action grant (Tomb Born) is not a feat
  assert.equal(backgroundFeatGrant({ system: { items: {}, rules: [{ key: "GrantItem", uuid: "Compendium.sf2e.actions.Item.OZeiSC96aXiglPBK" }] } }), null);
  // Starship Dweller grants no feat at all in sf2e's own data: nothing to grant is right
  assert.equal(backgroundFeatGrant({ system: { items: {}, rules: [{ key: "ChoiceSet", flag: "skill", choices: [] }] } }), null);
});

test("a question is answered only when the answer is known; otherwise the feat waits for the sheet", () => {
  assert.deepEqual(featAnswers([], {}), {}, "a feat that asks nothing");
  assert.deepEqual(featAnswers(ASSURANCE_RULES, { skill: "piloting" }), { assurance: "piloting" }, "a Kurose background names it");
  const text = "<p>You gain the @UUID[Compendium.sf2e.feats.Item.W6Gl9ePmItfDHji0]{Assurance} skill feat with Society.</p>";
  assert.equal(skillNamedInText(text, "Assurance", skillLabels), "society");
  assert.equal(skillNamedInText("the {Assurance} skill feat for Society.", "Assurance", skillLabels), "society", "Lorespire Archivist words it with 'for'");
  assert.deepEqual(featAnswers(ASSURANCE_RULES, { description: text, featName: "Assurance", skillLabels }), { assurance: "society" }, "sf2e's says it in its text");
  const lore = "You gain the @UUID[Compendium.sf2e.feats.Item.W6Gl9ePmItfDHji0]{Assurance} skill feat with First Ones Lore.";
  assert.equal(featAnswers(ASSURANCE_RULES, { description: lore, featName: "Assurance", skillLabels }), null, "a Lore is not a skill it can answer: left to the sheet");
  assert.equal(featAnswers([{ key: "ChoiceSet", flag: "terrain", choices: [{ value: "forest" }] }], {}), null, "a terrain, a craft: left to the sheet");
});

test("the feat as embedded: whole, its question answered, linked to the background as sf2e links a grant", () => {
  const feat = { _id: "OLDID", name: "Assurance", type: "feat", system: { slug: "assurance", rules: ASSURANCE_RULES }, flags: {} };
  const plan = backgroundFeatPlan(feat, { backgroundItemId: "BG1", grantUuid: "Compendium.sf2e.feats.Item.W6Gl9ePmItfDHji0", skill: "piloting" });
  assert.equal(plan.key, "assurance");
  assert.equal("_id" in plan.source, false, "a fresh id, as sf2e gives a granted feat");
  assert.equal(plan.source.system.rules[0].selection, "piloting", "the question is answered, so no window opens");
  assert.deepEqual(plan.source.flags.pf2e.grantedBy, { id: "BG1", onDelete: "cascade" });
  assert.equal(plan.source._stats.compendiumSource, "Compendium.sf2e.feats.Item.W6Gl9ePmItfDHji0");
  assert.equal(backgroundFeatPlan({ type: "action" }, {}), null, "only a feat");
});

test("Kurose's ten: every one grants its feat at creation, Tram Family's Assurance with Piloting", () => {
  const dir = path.join(repo, "data", "backgrounds");
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".json"))) {
    const spec = JSON.parse(readFileSync(path.join(dir, f), "utf8"));
    const item = backgroundItemData(spec);
    const grant = backgroundFeatGrant(item);
    assert.equal(grant?.uuid, spec.feat.uuid, `${spec.name}: its one grant is its feat`);
    const entry = backgroundCatalogueEntry(spec);
    const rules = spec.feat.name === "Assurance" ? ASSURANCE_RULES : [];
    const plan = backgroundFeatPlan({ name: spec.feat.name, type: "feat", system: { rules } }, { backgroundItemId: "BG", skill: entry.featSkill, description: item.system.description.value, skillLabels });
    assert.ok(plan, `${spec.name}: granted at creation`);
    if (spec.id === "tram-family") assert.deepEqual(plan.answers, { assurance: "piloting" });
  }
});

const PACKS = path.join(repo, "gamesystems", "sf2e", "packs");
test("sf2e's own 154: every background that grants a feat has it planned, or left to the sheet only for a question nobody can answer", { skip: !existsSync(path.join(PACKS, "feats")) && "the sf2e source tree is not here" }, () => {
  const top = (n) => readPackDocuments(path.join(PACKS, n)).documents.filter((d) => !d.embedded && d.doc?.system).map((d) => d.doc);
  const feats = new Map(top("feats").map((f) => [f._id, f]));
  let granted = 0;
  const deferred = [];
  for (const bg of top("backgrounds")) {
    const grant = backgroundFeatGrant(bg);
    if (!grant) continue;
    const feat = feats.get(grant.uuid.split(".").pop());
    assert.ok(feat, `${bg.name}: its feat is in the pack`);
    const plan = backgroundFeatPlan(feat, { backgroundItemId: "BG", grantUuid: grant.uuid, description: bg.system.description.value, skillLabels });
    if (plan) granted += 1;
    else deferred.push(`${bg.name} (${feat.name})`);
    if (plan) assert.ok(!(plan.source.system.rules ?? []).some((r) => r.key === "ChoiceSet" && r.selection == null), `${bg.name}: no unanswered question is embedded`);
  }
  assert.ok(granted >= 125, `most backgrounds grant their feat at creation (${granted})`);
  // sf2e 1.4.1: 142 backgrounds grant a feat (136 in system.items, 6 more by a GrantItem rule); 125 are granted at creation (more
  // once a player answers Advocate's, Starfinder Hopeful's or Robot Adversary's own question); 17 ask a choice (a skill of their choice,
  // "that Lore skill", a terrain, a craft) and wait for the sheet
  assert.ok(deferred.length <= 17, `only the feats that ask an unanswerable question wait for the sheet: ${deferred.join("; ")}`);
});

test("contract: exactly the background's one feat is granted, and no class grant ever is", () => {
  const src = readFileSync(path.join(repo, "module", "blank-inheritance", "scripts", "foundry", "induction-terminal.mjs"), "utf8").replace(/\r\n/g, "\n");
  const prep = src.slice(src.indexOf("async #prepareAbcSource("), src.indexOf("\n  }\n", src.indexOf("async #prepareAbcSource(")));
  assert.match(prep, /source\.system\.items = \{\};/, "every ABC item's own grants are still stripped (the hang guard)");
  const grant = src.slice(src.indexOf("async #grantBackgroundFeat("), src.indexOf("\n  }\n", src.indexOf("async #grantBackgroundFeat(")));
  assert.match(grant, /const source = \(await fromUuid\(backgroundUuid\)\)\?\.toObject\(\);/, "it reads the background, and only the background");
  assert.ok(!/classUuid|ancestryUuid/.test(grant), "never a class's or an ancestry's grant");
  assert.equal((grant.match(/createEmbeddedDocuments\(/g) ?? []).length, 1);
  assert.match(grant, /createEmbeddedDocuments\("Item", \[plan\.source\]/, "one Item, the feat");
  const create = src.slice(src.indexOf("async #createCharacterActor("));
  assert.equal((create.match(/this\.#grantBackgroundFeat\(/g) ?? []).length, 1, "granted once, at creation");
  assert.ok(create.indexOf("this.#grantBackgroundFeat(") > create.indexOf('createEmbeddedDocuments("Item", [ancestrySrc, backgroundSrc, classSrc]'), "after the background is embedded, so it can be linked");
});
