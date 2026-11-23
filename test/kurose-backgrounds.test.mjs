// Kurose's own ten backgrounds (D150; E0's Rule · The adventure's own backgrounds; card bi-a67.9.1, QA's D5): the data files
// match the Paizo Rules and Mechanics Agent's table in reviews/plot-2.0/scenes/E0.md exactly; each feat is a real sf2e level-1
// skill feat whose prerequisite the background's own skill meets; the Item is shaped as sf2e's own backgrounds are; the player's
// text names none of the GM's payoffs; and the terminal offers them first, marked, and embeds them from the world.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ATTRIBUTES,
  BACKGROUND_KIND,
  MODULE_ID,
  backgroundCatalogueEntry,
  backgroundItemData,
  backgroundProblems,
  backgroundSourceId,
  withKuroseFirst
} from "../module/blank-inheritance/scripts/core/generators/background.mjs";
import { readPackDocuments } from "../tools/pack-extractor/read-pack.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(repo, "data", "backgrounds");
const specs = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => ({ file: f, ...JSON.parse(readFileSync(path.join(dir, f), "utf8")) }));
const read = (rel) => readFileSync(path.join(repo, rel), "utf8");

const NAMES = { Strength: "str", Dexterity: "dex", Constitution: "con", Intelligence: "int", Wisdom: "wis", Charisma: "cha" };

/** The Rules Agent's table, row by row, from E0.md. */
function specTable() {
  const md = read("reviews/plot-2.0/scenes/E0.md").replace(/\r\n/g, "\n");
  const start = md.indexOf("| Background | Boosts | Skill | Lore | Feat |");
  assert.ok(start > 0, "E0.md still has its backgrounds table");
  const lines = md.slice(start).split("\n").slice(2);
  const rows = lines.slice(0, lines.findIndex((l) => !l.startsWith("|")));
  return rows.map((l) => {
    const [name, boosts, skill, lore, feat] = l.split("|").slice(1).map((c) => c.trim());
    const pair = [...boosts.matchAll(/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)/g)].map((m) => NAMES[m[1]]);
    return { name, pair, skill: skill.toLowerCase(), lore, feat: feat.replace(/\s*\(.*\)$/, ""), featSkill: (feat.match(/^Assurance \((\w+)\)/) ?? [])[1]?.toLowerCase() ?? null };
  });
}

test("the ten files are E0's ten, exactly as the mechanics pass gives them", () => {
  const table = specTable();
  assert.equal(table.length, 10, "E0's table has ten backgrounds");
  assert.equal(specs.length, 10, "data/backgrounds has ten files");
  for (const row of table) {
    const spec = specs.find((s) => s.name === row.name);
    assert.ok(spec, `${row.name} has a data file`);
    assert.equal(spec.file, `${spec.id}.json`, "a file is named by its id");
    assert.deepEqual(spec.boosts, row.pair, `${row.name}: its boost pair`);
    assert.equal(spec.skill, row.skill, `${row.name}: its skill`);
    assert.equal(spec.lore, row.lore, `${row.name}: its Lore`);
    assert.equal(spec.feat.name, row.feat, `${row.name}: its feat`);
    assert.equal(spec.feat.skill ?? null, row.featSkill, `${row.name}: the skill its feat is taken with`);
  }
  const covered = new Set(specs.flatMap((s) => s.boosts));
  assert.deepEqual([...covered].sort(), [...ATTRIBUTES].sort(), "every attribute is in at least one background's pair (the rule says so)");
});

test("every file is well formed, and builds", () => {
  for (const spec of specs) {
    const { file, ...data } = spec;
    assert.deepEqual(backgroundProblems(data), [], `${file}`);
    assert.equal(data.$schema, "../schema/background.schema.json");
    const schema = JSON.parse(read("data/schema/background.schema.json"));
    for (const key of schema.required) assert.ok(key in data, `${file}: ${key}`);
    for (const key of Object.keys(data)) assert.ok(key in schema.properties, `${file}: "${key}" is not in the schema`);
  }
  const ids = new Set(JSON.parse(read("data/campaign/background-catalogue.json")).backgrounds.map((b) => b.id));
  for (const spec of specs) assert.ok(!ids.has(spec.id), `${spec.id} clashes with one of sf2e's own`);
});

const PACKS = path.join(repo, "gamesystems", "sf2e", "packs");
const havePacks = existsSync(path.join(PACKS, "feats"));
const pack = (name) => readPackDocuments(path.join(PACKS, name)).documents.filter((d) => !d.embedded && d.doc?.system).map((d) => d.doc);

test("each feat is a real sf2e skill feat of level 1, at its UUID, and the background's skill meets its prerequisite", { skip: !havePacks && "the sf2e source tree is not here" }, () => {
  const feats = pack("feats");
  for (const spec of specs) {
    const id = spec.feat.uuid.split(".").pop();
    const feat = feats.find((f) => f._id === id);
    assert.ok(feat, `${spec.name}: ${spec.feat.uuid} is in sf2e's feats`);
    assert.equal(feat.name, spec.feat.name, `${spec.name}: the UUID is ${spec.feat.name}'s`);
    assert.equal(feat.system.level?.value, 1);
    assert.equal(feat.system.category, "skill");
    const prereq = (feat.system.prerequisites?.value ?? []).map((p) => p.value).join("; ");
    const skillName = spec.skill[0].toUpperCase() + spec.skill.slice(1);
    assert.ok(prereq === "" || prereq.includes(`trained in ${skillName}`) || /at least one skill|a skill with the Recall Knowledge action/.test(prereq), `${spec.name}: "${prereq}" is met by ${skillName}`);
  }
});

test("the Item is shaped exactly as sf2e's own backgrounds are (Absalom Local)", { skip: !havePacks && "the sf2e source tree is not here" }, () => {
  const real = pack("backgrounds").find((b) => b.system.slug === "absalom-local");
  const ours = backgroundItemData(specs[0], { sourceHash: "h" });
  assert.equal(ours.type, real.type);
  assert.deepEqual(Object.keys(ours.system).sort(), Object.keys(real.system).filter((k) => !k.startsWith("_")).sort(), "the same system fields");
  assert.deepEqual(Object.keys(ours.system.boosts), Object.keys(real.system.boosts));
  assert.deepEqual(ours.system.boosts[1].value.slice().sort(), real.system.boosts[1].value.slice().sort(), "the second boost is free");
  assert.deepEqual(Object.keys(ours.system.trainedSkills).sort(), Object.keys(real.system.trainedSkills).sort());
  const [grant] = Object.values(ours.system.items);
  assert.deepEqual(Object.keys(grant).sort(), Object.keys(Object.values(real.system.items)[0]).sort(), "the feat grant has sf2e's own keys");
  assert.equal(ours.img, real.img);
  assert.deepEqual(ours.flags[MODULE_ID], { sourceId: backgroundSourceId(specs[0].id), sourceHash: "h", kind: BACKGROUND_KIND, catalogue: backgroundCatalogueEntry(specs[0]) }, "its list entry rides on it, for a player's client");
});

test("what a player reads names none of the GM's payoffs (the attack, the names, the later scenes)", () => {
  const SPOILERS = /attacked|Banba|Hanae|Nozomi|Sumida|Kiri|O-Riku|mitflit|Visiting Day|great-grandmother|Dawnflower|hall of names|Plot Room|Intake Medicals|Chapter|counterfoil|edition/i;
  for (const spec of specs) {
    const item = backgroundItemData(spec);
    const text = `${item.system.description.value} ${backgroundCatalogueEntry(spec).description}`;
    assert.ok(!SPOILERS.test(text), `${spec.name}: "${text.match(SPOILERS)?.[0]}" is the GM's`);
    assert.ok(!text.includes(spec.payoff) && !text.includes(spec.paysIn), `${spec.name}: the GM's payoff is never in the Item`);
    assert.match(item.system.description.value, new RegExp(`@UUID\\[${spec.feat.uuid.replace(/\./g, "\\.")}\\]\\{${spec.feat.name}\\}`), "the feat is linked as sf2e links it");
  }
});

test("the terminal's list: Kurose's own first, marked, then sf2e's own; a clash is never listed twice", () => {
  const kurose = specs.map(backgroundCatalogueEntry);
  assert.ok(kurose.every((b) => b.kurose === true && b.boosts.length === 2 && b.boosts[1].length === 6));
  const list = withKuroseFirst(kurose, [{ id: "absalom-local", name: "Absalom Local" }, { id: kurose[0].id, name: "dupe" }]);
  assert.deepEqual(list.slice(0, 10).map((b) => b.id), kurose.map((b) => b.id));
  assert.equal(list.length, 11);
  assert.equal(backgroundCatalogueEntry(specs.find((s) => s.id === "tram-family")).feat, "Assurance (Piloting)");
});

test("contract: shipped, built by the sync, offered first and highlighted, embedded from the world", async () => {
  const { SYNCED_CAMPAIGN_DIRS } = await import("../tools/module-sync/stage-campaign-data.mjs");
  assert.ok(SYNCED_CAMPAIGN_DIRS.includes("backgrounds"), "data/backgrounds ships to the server");
  assert.match(read("module/blank-inheritance/scripts/foundry/world-sync.mjs"), /step\("building Kurose's own backgrounds", \(\) => syncKuroseBackgrounds\(\)\)/);
  const terminal = read("module/blank-inheritance/scripts/foundry/induction-terminal.mjs");
  assert.match(terminal, /backgrounds: withKuroseFirst\(kurose, catalogue\.backgrounds \?\? \[\]\)/);
  assert.match(terminal, /background\.kurose \? this\.#kuroseBackgroundUuid\(background\.id\) : this\.#resolveCompendiumUuid\("backgrounds", background\.id\)/);
  const page = read("module/blank-inheritance/templates/induction/page3-background.hbs");
  const kur = page.indexOf("backgroundGroups.kurose");
  assert.ok(kur > 0 && kur < page.indexOf("backgroundGroups.common"), "Kurose's own group comes before sf2e's");
  assert.match(page, /bi-induction__group--kurose/);
  const sync = read("module/blank-inheritance/scripts/foundry/backgrounds.mjs");
  assert.match(sync, /ownership: \{ default: OBSERVER \}/, "a player's own client can read the Item it embeds");
  // REGRESSION (the rig, 2026-11-23): a player may not browse the module's files, so the list is read from the Items, never a listing
  const list = sync.slice(sync.indexOf("export async function kuroseCatalogueEntries"), sync.indexOf("export function kuroseBackgroundItem"));
  assert.ok(!/listModuleJsonIds|loadKuroseBackgrounds/.test(list), "the player's list never needs the file browser");
  assert.match(list, /i\.getFlag\(MODULE_ID, "catalogue"\)/);
  assert.match(sync, /retireDocument\(item, \{ reason: "its background file left the build" \}\)/, "a background that leaves is retired, never deleted");
});
