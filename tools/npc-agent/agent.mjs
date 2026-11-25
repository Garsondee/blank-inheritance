#!/usr/bin/env node
// The NPC Agent's one command (design/npc-agent.md): a RECIPE of GM Core bands in, a schema-shaped creature or hazard file out, and
// the Foundry Actor it becomes. Every number comes from GM Core's tables; the recipe is kept inside the file it makes, so the file can
// always be re-derived and `check` can prove it still is.
//
//   node tools/npc-agent/agent.mjs make <recipe.json> [--out <file>]    build; writes data/creatures/<id>.json or data/hazards/<id>.json
//   node tools/npc-agent/agent.mjs rebuild [--check]                    re-derive every data/creatures and data/hazards file from its recipe
//   node tools/npc-agent/agent.mjs actor <entity.json> [--out <file>]   the Foundry Actor JSON (Actor > Import Data, or Actor.create)
//   node tools/npc-agent/agent.mjs show <entity.json | recipe.json>     a stat block to read, the way Paizo prints one
//
// People (anyone with a name in the story) are NOT made here: they go through the roster (data/campaign/npc-roster.json,
// `npm run npcs`), which writes their statblock into data/npcs/<id>.json. This command is for foes and hazards.
//
// A recipe:
//   { "kind": "creature", "id", "name", "authoring": { "status": "drafted" }, "designNotes"?,
//     "build": { archetype, level, skills?, bands?, strike?, traits?, size?, speed? },   -> core/npc-generator/statblock.mjs#buildStatblock
//     "add":   { abilities?, immunities?, resistances?, weaknesses?, languages?, senses?, lore?, strikes?, speed?, alliance? },
//     "token"? }
//   { "kind": "reskin", "id", "name", "authoring", "designNotes"?,
//     "from": "<compendium uuid, or a name the library finds once>",          -> tools/npc-agent/compendium.mjs (find, show)
//     "adjustment"?: "elite" | "weak", "traits"?: { add?, remove? }, "size"?, "notes"?: { publicNotes?, blurb?, privateNotes? },
//     "drop"?: [item name], "rename"?: { old item name: new }, "replace"?: { word: word }, "add"?: { abilities?, strikes?, lore? },
//     "token"? }                                                             -> core/generators/reskin.mjs#applyReskin
//   The base Actor is copied into the file (so it builds on a machine without the pack), with Paizo's numbers, rules and spells kept.
//   { "kind": "hazard", "id", "name", "authoring", "description"?, "designNotes"?,
//     "build": { level, complex?, traits?, size?, stealth, disable, physical?, strikes?, saveDc?, abilities?, routine?, reset? },
//                                                                                      -> core/npc-generator/hazard.mjs#buildHazard
//     "token"? }
// `add` is for what GM Core leaves to the designer (an ability, a resistance): numbers in it are written as given, and a Lore's
// modifier may be a band ({ "name": "Dock Lore", "band": "high" }), read off the skills table.

import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from "node:fs";
import { stagedArtId } from "../../module/blank-inheritance/scripts/core/staged-art.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildStatblock, statAt } from "../../module/blank-inheritance/scripts/core/npc-generator/statblock.mjs";
import { buildHazard } from "../../module/blank-inheritance/scripts/core/npc-generator/hazard.mjs";
import { buildCreatureActorData } from "../../module/blank-inheritance/scripts/core/generators/creature.mjs";
import { buildHazardActorData } from "../../module/blank-inheritance/scripts/core/generators/hazard.mjs";
import { buildNpcActorData } from "../../module/blank-inheritance/scripts/core/generators/npc.mjs";
import { assertNotPromotedStatus } from "../../module/blank-inheritance/scripts/core/promote.mjs";
import { buildReskinActorData, adjustedLevel, foreignReferences } from "../../module/blank-inheritance/scripts/core/generators/reskin.mjs";
import * as compendium from "./compendium.mjs";
import { readPackDocuments } from "../pack-extractor/read-pack.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, "..", "..");
const readJson = (p) => JSON.parse(readFileSync(path.isAbsolute(p) ? p : path.join(repoRoot, p), "utf8"));
const asText = (o) => `${JSON.stringify(o, null, 2)}\n`;

export const DIRS = { creature: "data/creatures", hazard: "data/hazards" };

let cache = null;
/** GM Core's creature and hazard tables and the archetype catalogue, read once. */
export function load() {
  cache ??= {
    tables: readJson("tools/reference-extract/output/creature-building-math.json"),
    hazardTables: readJson("tools/reference-extract/output/hazard-building-math.json"),
    archetypes: readJson("data/campaign/npc-archetypes.json").archetypes
  };
  return cache;
}

/** A Lore whose modifier is given as a band is read off the skills table at the creature's level. */
function lore(entries, level, tables) {
  return entries.map((l) => ({
    name: l.name,
    proficiency: { modifier: Number.isInteger(l.modifier) ? l.modifier : statAt(tables, "skills", level, l.band ?? "moderate") }
  }));
}

/**
 * `rebase` (2026-11-25): a Paizo NPC moved to another level with every statistic kept in its own band. Evangeline Bright is NPC
 * Core's Gadgeteer (level 6) at level 12, because her whole story puts her far above the six (the Rules Agent's ruling, 25
 * November: "the rest as NPC Core's Gadgeteer has it, scaled to level 12"). Each number's band is read at the base's level with
 * the library's own bandOf, and that band's value at the new level is read off GM Core's tables (Building Creatures, GM Core pp.
 * 118-124). Worked out here, in Node, where the tables are; the module only applies the plain numbers (core reskin.mjs, `rebased`).
 * Attribute modifiers are left alone: an NPC's checks and saves are stored, not derived from them.
 */
export function rebasedNumbers(base, toLevel, tables) {
  const s = base.system ?? {};
  const from = Number(s.details?.level?.value ?? 0);
  if (!Number.isInteger(toLevel)) throw new Error(`rebase is a level (a whole number), not ${JSON.stringify(toLevel)}`);
  const at = (table, value) => {
    const band = compendium.bandOf(tables, table, from, value);
    return band ? statAt(tables, table, toLevel, band) : null;
  };
  const out = { level: toLevel, from };
  if (Number.isFinite(s.attributes?.ac?.value)) out.ac = at("armorClass", s.attributes.ac.value);
  if (Number.isFinite(s.attributes?.hp?.max)) out.hp = at("hitPoints", s.attributes.hp.max);
  if (Number.isFinite(s.perception?.mod)) out.perception = at("perception", s.perception.mod);
  out.saves = {};
  for (const k of ["fortitude", "reflex", "will"]) if (Number.isFinite(s.saves?.[k]?.value)) out.saves[k] = at("savingThrows", s.saves[k].value);
  out.skills = {};
  for (const [k, v] of Object.entries(s.skills ?? {})) if (Number.isFinite(v?.base)) out.skills[k] = at("skills", v.base);
  out.lore = {};
  out.strikes = {};
  for (const item of base.items ?? []) {
    if (item.type === "lore" && Number.isFinite(item.system?.mod?.value)) out.lore[item.name] = at("skills", item.system.mod.value);
    if (item.type === "melee" && Number.isFinite(item.system?.bonus?.value)) {
      const strike = { bonus: at("strikeAttackBonus", item.system.bonus.value) };
      const first = Object.values(item.system.damageRolls ?? {})[0];
      if (first?.damage) {
        const band = compendium.bandOf(tables, "strikeDamage", from, compendium.averageDamage(first.damage));
        const dice = band ? tables.strikeDamage?.byLevel?.[String(toLevel)]?.[band]?.dice : null;
        if (dice) strike.damage = dice;
      }
      out.strikes[item._id ?? item.name] = strike;
    }
  }
  return out;
}

/**
 * A reskin recipe as the file keeps it: an added Lore given as a band (`{ name, band: "high" }`) becomes its modifier at the reskin's
 * own level, from GM Core's skill table, as a made creature's does; without this the sheet showed it at +0 (found on Manako,
 * 2026-11-23). A `rebase` becomes `rebased`, its plain numbers (above). Everything else is the recipe as written.
 */
function resolvedReskinRecipe(recipe, level, tables, base) {
  let out = recipe;
  if (recipe.rebase !== undefined) out = { ...out, rebased: rebasedNumbers(base, recipe.rebase, tables) };
  if (recipe.add?.lore?.length) out = { ...out, add: { ...out.add, lore: lore(recipe.add.lore, level, tables) } };
  return out;
}

/** A recipe -> the entity file it makes (the recipe kept inside it). Pure apart from reading the tables. */
export function make(recipe, deps = load()) {
  if (!recipe?.id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(recipe.id)) throw new Error(`a recipe needs a kebab-case id, not "${recipe?.id}"`);
  if (!recipe.name) throw new Error(`recipe "${recipe.id}" needs a name`);
  const authoring = recipe.authoring ?? { status: "drafted" };
  assertNotPromotedStatus(authoring.status, { source: `the NPC Agent (recipe ${recipe.id})` });
  const head = (type) => ({ $schema: `../schema/${type}.schema.json`, id: recipe.id, type, name: recipe.name, authoring, ...(recipe.designNotes ? { designNotes: recipe.designNotes } : {}) });

  if (recipe.kind === "creature") {
    const s = buildStatblock(recipe.build, { tables: deps.tables, archetypes: deps.archetypes });
    const a = recipe.add ?? {};
    const out = { ...head("creature"), ...s };
    if (a.speed) out.speed = { ...out.speed, ...a.speed };
    if (a.strikes?.length) out.strikes = [...(out.strikes ?? []), ...a.strikes];
    for (const k of ["abilities", "immunities", "resistances", "weaknesses", "languages"]) if (a[k]?.length) out[k] = a[k];
    if (a.senses?.length) out.perception = { ...out.perception, senses: a.senses };
    if (a.lore?.length) out.skills = { ...out.skills, lore: lore(a.lore, s.level, deps.tables) };
    if (a.alliance !== undefined) out.alliance = a.alliance;
    if (recipe.token) out.token = recipe.token;
    out.recipe = recipe;
    return out;
  }
  if (recipe.kind === "hazard") {
    const h = buildHazard(recipe.build, { tables: deps.hazardTables });
    return { ...head("hazard"), ...(recipe.description ? { description: recipe.description } : {}), ...h, ...(recipe.token ? { token: recipe.token } : {}), recipe };
  }
  if (recipe.kind === "reskin") {
    if (!recipe.from) throw new Error(`reskin "${recipe.id}" needs "from": a compendium uuid or name (node tools/npc-agent/compendium.mjs find)`);
    const index = deps.compendiumIndex ?? compendium.loadIndex();
    const entry = compendium.lookup(index, recipe.from);
    const base = clean(compendium.fullActor(entry, index));
    const type = base.type === "hazard" ? "hazard" : "creature";
    if (recipe.rebase !== undefined && type !== "creature") throw new Error(`reskin "${recipe.id}": only a creature can be rebased to another level`);
    const baseLevel = recipe.rebase ?? entry.level;
    return {
      ...head(type),
      level: adjustedLevel(baseLevel, recipe.adjustment ?? null),
      source: { uuid: entry.uuid, name: entry.name, package: entry.source, pack: entry.pack, packLabel: entry.packLabel, license: base.system?.details?.publication?.license ?? null, title: base.system?.details?.publication?.title ?? null },
      ...(recipe.token ? { token: recipe.token } : {}),
      ...(recipe.alliance !== undefined ? { alliance: recipe.alliance } : {}),
      base,
      recipe: resolvedReskinRecipe(recipe, adjustedLevel(baseLevel, recipe.adjustment ?? null), deps.tables, base)
    };
  }
  throw new Error(`a recipe's kind is "creature", "hazard" or "reskin", not "${recipe.kind}" (people go through data/campaign/npc-roster.json)`);
}

/**
 * The art staged for an id, by the sync's own convention (foundry/sync.mjs#resolveArtForId): the circle-cropped token subject in
 * module/blank-inheritance/assets/tokens/<id>.webp (tools/token-ring/crop_ring_subject.py) and the uncropped portrait in
 * assets/stage/<id>.webp (stage_npc_portraits.py), both made from the id's data/campaign/asset-registry.json entry.
 */
export function stagedArt(id, root = repoRoot, { person = false } = {}) {
  // a person's art is staged under a neutral name, never their id (core/staged-art.mjs, 2026-11-23)
  const stem = person ? stagedArtId(id) : id;
  const at = (dir) => (existsSync(path.join(root, "module", "blank-inheritance", "assets", dir, `${stem}.webp`)) ? `modules/blank-inheritance/assets/${dir}/${stem}.webp` : null);
  return { tokenImage: at("tokens"), portraitImage: at("stage") };
}

/** A compendium Actor without the bookkeeping Foundry adds (it would carry another world's ids and stats into ours). */
function clean(doc) {
  const strip = ({ _stats, folder, ownership, sort, ...rest }) => rest;
  return { ...strip(doc), items: (doc.items ?? []).map(strip) };
}

let relinkMap = null;
/**
 * A pf2e link -> sf2e's item of the same name: conditions, spells, actions, the ability glossary, effects. Built once from sf2e's
 * own packs. A label like "Frightened 1" is tried without its number too.
 */
export function relinkToSf2e(uuid, label) {
  if (!relinkMap) {
    relinkMap = new Map();
    const packs = path.join(repoRoot, "gamesystems", "sf2e", "packs");
    for (const pack of ["conditions", "spells", "actions", "bestiary-ability-glossary-srd", "other-effects", "spell-effects", "equipment", "feats"]) {
      if (!existsSync(path.join(packs, pack))) continue;
      for (const d of readPackDocuments(path.join(packs, pack)).documents) {
        if (d.collection === "items" && d.doc?.name && !relinkMap.has(d.doc.name.toLowerCase())) relinkMap.set(d.doc.name.toLowerCase(), `Compendium.sf2e.${pack}.Item.${d.doc._id}`);
      }
    }
  }
  const name = String(label ?? "").trim().toLowerCase();
  return relinkMap.get(name) ?? relinkMap.get(name.replace(/\s+\d+$/, "")) ?? null;
}

/** Does sf2e ship this file (a system icon path)? */
export const hasSf2eFile = (p) => existsSync(path.join(repoRoot, "gamesystems", "sf2e", p.replace(/^systems\/sf2e\//, "")));

/** Words sf2e does not know (it would show them as undefined) and links that still point into another system. */
export function gaps(actor) {
  const vocab = JSON.parse(readFileSync(path.join(repoRoot, "test", "fixtures", "npc-agent", "sf2e-vocabulary.json"), "utf8"));
  const out = [];
  const miss = (list, words, what) => { for (const w of words) if (!vocab[list].includes(w)) out.push(`${what} "${w}"`); };
  const a = actor.system.attributes ?? {};
  miss(actor.type === "hazard" ? "hazardTraits" : "creatureTraits", actor.system.traits?.value ?? [], "trait");
  miss("immunityTypes", (a.immunities ?? []).map((x) => x.type), "immunity");
  miss("weaknessTypes", (a.weaknesses ?? []).map((x) => x.type), "weakness");
  miss("resistanceTypes", (a.resistances ?? []).map((x) => x.type), "resistance");
  miss("senses", (actor.system.perception?.senses ?? []).map((x) => x.type), "sense");
  miss("languages", actor.system.details?.languages?.value ?? [], "language");
  for (const i of actor.items.filter((x) => x.type === "melee")) miss("npcAttackTraits", i.system?.traits?.value ?? [], `${i.name}'s trait`);
  return [...out, ...foreignReferences(actor).map((f) => `link ${f}`)];
}

/** Any entity file this pipeline knows -> the Foundry Actor data for it, with its staged art when there is some. */
export async function actorFor(entity, art = stagedArt(entity.id, repoRoot, { person: entity.type === "npc" && !entity.base })) {
  if (entity.base) return buildReskinActorData(entity, { ...art, hasSf2eFile, relink: relinkToSf2e });
  if (entity.type === "hazard") return buildHazardActorData(entity, art);
  if (entity.type === "creature") return buildCreatureActorData(entity, art);
  if (entity.type === "npc") return buildNpcActorData(entity, { ...art, hasSf2eFile, relink: relinkToSf2e });
  throw new Error(`cannot make an Actor of a "${entity.type}"`);
}

const signed = (n) => (n >= 0 ? `+${n}` : `${n}`);
const dmg = (d) => `${d.dice ?? ""}${typeof d.bonus === "number" && d.bonus ? signed(d.bonus) : ""} ${d.damageType}`;

/** A stat block to read, in Paizo's order. */
export function show(entity) {
  const lines = [];
  // a person reskinned from a Paizo NPC (data/npcs/<id>.json's `reskin`): read as the reskin it is, under the person's own name
  if (entity.type === "npc" && entity.reskin?.base) return show({ ...entity.reskin, name: entity.name, type: "npc" });
  if (entity.base) {
    const r = entity.recipe;
    const changes = [
      r.rename && `renamed ${Object.entries(r.rename).map(([a, b]) => `${a} -> ${b}`).join(", ")}`,
      r.replace && `words ${Object.entries(r.replace).map(([a, b]) => `${a} -> ${b}`).join(", ")}`,
      r.drop && `dropped ${r.drop.join(", ")}`,
      r.traits && `traits +${(r.traits.add ?? []).join(",")} -${(r.traits.remove ?? []).join(",")}`,
      r.add && `added ${[...(r.add.abilities ?? []), ...(r.add.strikes ?? []), ...(r.add.lore ?? [])].map((x) => x.name).join(", ")}`
    ].filter(Boolean);
    return [
      `${entity.name.toUpperCase()}    ${entity.type === "hazard" ? "HAZARD" : entity.type === "npc" ? "PERSON" : "CREATURE"} ${entity.level}    reskin of ${entity.source.name} (${entity.source.package}: ${entity.source.packLabel})${r.adjustment ? `, ${r.adjustment}` : ""}`,
      `Changes: ${changes.join("; ") || "the name only"}`,
      `Base: ${entity.source.uuid}  (node tools/npc-agent/compendium.mjs show "${entity.source.uuid}")`
    ].join("\n");
  }
  if (entity.type === "hazard") {
    lines.push(`${entity.name.toUpperCase()}    HAZARD ${entity.level}`, `${entity.complex ? "Complex" : "Simple"} · ${(entity.traits ?? []).join(", ")}`);
    lines.push(`Stealth DC ${entity.stealth.dc}${entity.stealth.rank ? ` (${entity.stealth.rank})` : ""}${entity.stealth.details ? ` ${entity.stealth.details}` : ""}`);
    if (entity.description) lines.push(`Description ${entity.description}`);
    lines.push(`Disable ${entity.disable.map((d) => `DC ${d.dc} ${d.skill}${d.rank ? ` (${d.rank})` : ""}${d.how ? ` ${d.how}` : ""}`).join("; or ")}`);
    if (entity.defenses) {
      const d = entity.defenses;
      lines.push(`AC ${d.ac}; Fort ${signed(d.fortitude)}, Ref ${signed(d.reflex)}`, `Hardness ${d.hardness}, HP ${d.hitPoints} (BT ${d.brokenThreshold}); Immunities ${(entity.immunities ?? []).map((i) => i.name).join(", ")}`);
    }
    for (const a of entity.abilities ?? []) lines.push(`${a.name} [${a.actionCost}]${a.trigger ? ` Trigger ${a.trigger};` : ""} ${fillText(a.effectText, entity)}`);
    for (const s of entity.strikes ?? []) lines.push(`${s.strikeType === "ranged" ? "Ranged" : "Melee"} ${s.name} ${signed(s.attackBonus)}, Damage ${s.damage.map(dmg).join(" plus ")}`);
    if (entity.routine) lines.push(`Routine (${entity.routine.actions} action${entity.routine.actions === 1 ? "" : "s"}) ${fillText(entity.routine.text, entity)}`);
    if (entity.reset) lines.push(`Reset ${fillText(entity.reset, entity)}`);
    return lines.join("\n");
  }
  const s = entity.type === "npc" ? { ...entity.statblock, name: entity.name } : entity;
  lines.push(`${entity.name.toUpperCase()}    CREATURE ${s.level}`, [s.size, ...(s.traits ?? [])].join(", "));
  lines.push(`Perception ${signed(s.perception.proficiency.modifier)}${s.perception.senses?.length ? `; ${s.perception.senses.map((x) => `${x.name}${x.acuity ? ` (${x.acuity}${x.range ? ` ${x.range} feet` : ""})` : ""}`).join(", ")}` : ""}`);
  if (s.languages?.length) lines.push(`Languages ${s.languages.join(", ")}`);
  const skills = Object.entries(s.skills ?? {}).filter(([k]) => k !== "lore").map(([k, v]) => `${k[0].toUpperCase()}${k.slice(1)} ${signed(v.modifier)}`);
  for (const l of s.skills?.lore ?? []) skills.push(`${l.name} ${signed(l.proficiency.modifier)}`);
  if (skills.length) lines.push(`Skills ${skills.join(", ")}`);
  lines.push(Object.entries(s.abilityModifiers).map(([k, v]) => `${k[0].toUpperCase()}${k.slice(1)} ${signed(v)}`).join(", "));
  lines.push(`AC ${s.ac}; Fort ${signed(s.savingThrows.fortitude.modifier)}, Ref ${signed(s.savingThrows.reflex.modifier)}, Will ${signed(s.savingThrows.will.modifier)}`);
  const defences = [
    s.immunities?.length ? `Immunities ${s.immunities.map((i) => i.name).join(", ")}` : null,
    s.resistances?.length ? `Resistances ${s.resistances.map((r) => `${r.damageType} ${r.value}`).join(", ")}` : null,
    s.weaknesses?.length ? `Weaknesses ${s.weaknesses.map((r) => `${r.damageType} ${r.value}`).join(", ")}` : null
  ].filter(Boolean);
  lines.push(`HP ${s.hitPoints.max}${defences.length ? `; ${defences.join("; ")}` : ""}`);
  lines.push(`Speed ${Object.entries(s.speed ?? {}).filter(([, v]) => Number.isInteger(v)).map(([k, v]) => (k === "land" ? `${v} feet` : `${k} ${v} feet`)).join(", ")}`);
  for (const st of s.strikes ?? []) lines.push(`${st.strikeType === "ranged" ? "Ranged" : "Melee"} ${st.name} ${signed(st.attackBonus)}${st.traits?.length ? ` (${st.traits.join(", ")})` : ""}, Damage ${st.damage.map(dmg).join(" plus ")}`);
  for (const a of s.abilities ?? []) lines.push(`${a.name} [${a.actionCost}]${a.frequency ? ` Frequency ${a.frequency};` : ""}${a.trigger ? ` Trigger ${a.trigger};` : ""} ${a.effectText ?? ""}`.trimEnd());
  return lines.join("\n");
}
const fillText = (t, e) => String(t ?? "").replaceAll("{{saveDc}}", String(e.saveDc)).replaceAll("{{damage}}", String(e.damage));

/** Every made file and what its recipe makes now. */
export function rebuildAll({ root = repoRoot, deps = load() } = {}) {
  const out = [];
  for (const dir of Object.values(DIRS)) {
    const abs = path.join(root, dir);
    if (!existsSync(abs)) continue;
    for (const f of readdirSync(abs).filter((f) => f.endsWith(".json")).sort()) {
      const file = JSON.parse(readFileSync(path.join(abs, f), "utf8"));
      if (!file.recipe) { out.push({ file: `${dir}/${f}`, skipped: "no recipe (written by hand)" }); continue; }
      out.push({ file: `${dir}/${f}`, have: file, want: make(file.recipe, deps) });
    }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, target, ...rest] = process.argv.slice(2);
  const outAt = rest.indexOf("--out") >= 0 ? rest[rest.indexOf("--out") + 1] : process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : null;
  try {
    if (cmd === "make") {
      const entity = make(readJson(path.resolve(target)));
      const file = outAt ?? path.join(DIRS[entity.type], `${entity.id}.json`);
      mkdirSync(path.dirname(path.resolve(repoRoot, file)), { recursive: true });
      writeFileSync(path.resolve(repoRoot, file), asText(entity));
      console.log(`wrote ${file}\n\n${show(entity)}`);
      const g = gaps(await actorFor(entity));
      if (g.length) console.log(`\nTo look at (sf2e does not know these, or they point into another system):\n  ${g.join("\n  ")}`);
    } else if (cmd === "rebuild") {
      const check = process.argv.includes("--check");
      let bad = 0;
      for (const r of rebuildAll()) {
        if (r.skipped) { console.log(`skip  ${r.file}  ${r.skipped}`); continue; }
        if (asText(r.have) === asText(r.want)) { console.log(`ok    ${r.file}`); continue; }
        bad++;
        if (check) console.log(`DIFF  ${r.file}  differs from what its recipe makes: run node tools/npc-agent/agent.mjs rebuild`);
        else { writeFileSync(path.join(repoRoot, r.file), asText(r.want)); console.log(`wrote ${r.file}`); }
      }
      if (check && bad) process.exit(1);
    } else if (cmd === "actor") {
      const data = await actorFor(readJson(path.resolve(target)));
      if (outAt) { writeFileSync(path.resolve(outAt), asText(data)); console.log(`wrote ${outAt}`); } else process.stdout.write(asText(data));
    } else if (cmd === "show") {
      const file = readJson(path.resolve(target));
      const entity = file.kind ? make(file) : file;
      console.log(show(entity));
      const actor = await actorFor(entity);
      if (entity.base) {
        const e = compendium.summarise(actor, actor.items, { source: "reskin", pack: entity.id, packLabel: "reskin", tables: load().tables });
        console.log(`As it is stored: AC ${e.ac}, HP ${e.hp}${entity.recipe.adjustment ? ` (sf2e applies ${entity.recipe.adjustment} in play: ${entity.recipe.adjustment === "elite" ? "+2" : "-2"} to its rolls and DCs, and hit points by level)` : ""}`);
        console.log(`Items: ${actor.items.map((i) => i.name).join(", ")}`);
      }
      const g = gaps(actor);
      if (g.length) console.log(`\nTo look at (sf2e does not know these, or they point into another system):\n  ${g.join("\n  ")}`);
    } else {
      console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).slice(0, 12).map((l) => l.slice(3)).join("\n"));
      process.exit(cmd ? 1 : 0);
    }
  } catch (err) {
    console.error(`npc-agent: ${err.message}`);
    process.exit(1);
  }
}
