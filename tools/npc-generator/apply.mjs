#!/usr/bin/env node
// The NPC Generator's writer: data/campaign/npc-roster.json (who, which archetype, which level) + data/campaign/npc-archetypes.json
// (what an archetype is) + tools/reference-extract/output/creature-building-math.json (GM Core's curves) -> the `statblock` in every data/npcs file.
//
//   node tools/npc-generator/apply.mjs              write every statblock (and the files foes need), print the table
//   node tools/npc-generator/apply.mjs --check      write nothing; exit 1 if any file differs from what the roster generates
//   node tools/npc-generator/apply.mjs --quiet      no table
//
// It writes ONLY `statblock` (and a new, unnamed-or-named, drafted file for a foe that had none): names, ancestry, canon links,
// social profiles and `authoring` are never touched, and nothing is ever written above `drafted` (core/promote.mjs
// assertNotPromotedStatus). Deterministic: running it twice changes nothing. The roster is the file a person edits; the statblocks
// are derived from it and are never edited by hand (a hand edit is overwritten, and `--check` says so).

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildStatblock, dcOf } from "../../module/blank-inheritance/scripts/core/npc-generator/statblock.mjs";
import { assertNotPromotedStatus } from "../../module/blank-inheritance/scripts/core/promote.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, "..", "..");
const readJson = (rel) => JSON.parse(readFileSync(path.join(repoRoot, rel), "utf8"));
const text = (o) => `${JSON.stringify(o, null, 2)}\n`;

export const PATHS = {
  tables: "tools/reference-extract/output/creature-building-math.json",
  archetypes: "data/campaign/npc-archetypes.json",
  roster: "data/campaign/npc-roster.json",
  npcs: "data/npcs"
};

/** What one roster row generates: the statblock for a person. */
export function generate(person, { tables, archetypes }) {
  const statblock = buildStatblock({
    archetype: person.archetype,
    level: person.level,
    nonCombatLevel: person.nonCombatLevel,
    skills: person.skills,
    bands: person.bands,
    strike: person.strike,
    // their people's traits where sf2e knows them (orc, lizardfolk, amphibious); omitted: the archetype's own
    ...(person.traits?.length ? { traits: person.traits } : {}),
    // their people's size where it is not medium (a goblin, a leshy, a tanuki is small); sf2e sizes the token from it
    ...(person.size ? { size: person.size } : {})
  }, { tables, archetypes: archetypes.archetypes });
  return withPersonExtras(person.alliance !== undefined ? { ...statblock, alliance: person.alliance } : statblock, person);
}

/**
 * What a person's own people give them, on top of the archetype's numbers (the Boss Agent, 2026-11-23): their tongues (Common unless
 * the row says otherwise, so no talk-only sheet shows none), a PF2E ancestry's other Speeds and senses that sf2e's catalogue cannot
 * carry as a trait (an athamaru swims), and a note on the sheet saying where those came from. Only what the row gives is written.
 */
export function withPersonExtras(statblock, person) {
  const out = { ...statblock, languages: person.languages?.length ? [...person.languages] : ["common"] };
  if (person.speeds && typeof person.speeds === "object") out.speed = { ...statblock.speed, ...person.speeds };
  if (person.senses?.length) out.perception = { ...statblock.perception, senses: person.senses.map((s) => ({ ...s })) };
  if (person.notes) out.notes = person.notes;
  return out;
}

/** `file` with `statblock` set: in its place if it has one, else just before `socialProfile`, else at the end. Everything else is untouched. */
export function withStatblock(file, statblock) {
  if ("statblock" in file) return { ...file, statblock };
  const out = {};
  let placed = false;
  for (const [k, v] of Object.entries(file)) {
    if (k === "socialProfile" && !placed) { out.statblock = statblock; placed = true; }
    out[k] = v;
  }
  if (!placed) out.statblock = statblock;
  return out;
}

/**
 * A new, drafted file for a foe a scene names in prose. It restates what the scene says and nothing else.
 *
 * No `description`: the old story prose of an NPC file is retired (D080), and the Actor sheet's text is generated from canon
 * (tools/story/actor-notes.mjs), where a foe with no canon entity gets its blurb alone. Where the roster says the person comes
 * from goes into the designNotes. `canon: null` says there is no canon entity for them yet.
 */
export function stubFor(person, statblock) {
  const status = "drafted";
  assertNotPromotedStatus(status, { source: "tools/npc-generator" });
  return {
    $schema: "../schema/npc.schema.json",
    id: person.npcId,
    type: "npc",
    authoring: { status },
    name: person.stub.name,
    role: person.stub.role,
    pole: null,
    affiliation: null,
    canon: null,
    designNotes: `Made by tools/npc-generator from data/campaign/npc-roster.json: a person a scene's events name in prose, so that there is a statblock for them and something to put on a token. Nothing about them is established beyond what the scene says; the statblock is derived and is changed in the roster, not here.\n\nWhere they come from: ${person.stub.description}`,
    namingPlaceholderRef: null,
    openQuestionRefs: [],
    statblock
  };
}

/**
 * A person reskinned from one of Paizo's own NPCs (Ingram, 2026-11-23: "start in the NPC gallery and only create something from
 * scratch if nothing is there that would be suitable"; "Reword things to make it more Kurose sounding"): the roster row's `reskin`
 * (from, adjustment, rename, replace, drop, traits, size, notes, add) made by the NPC Agent's own `make`, which copies the whole
 * Paizo Actor from the compendium library. What goes in the file: the level, where it came from, the base and the recipe.
 */
export function reskinFor(person, name, makeReskin) {
  const made = makeReskin({ kind: "reskin", id: person.npcId, name, authoring: { status: "drafted" }, ...person.reskin });
  if (made.level !== person.level) throw new Error(`${person.npcId}: the roster says level ${person.level}, but the reskin comes out at ${made.level} (its base and adjustment)`);
  return { level: made.level, source: made.source, base: made.base, recipe: made.recipe };
}

/** `file` with its `reskin` set and any old statblock gone: a person is one or the other, never both. */
export function withReskin(file, reskin) {
  const { statblock, reskin: _old, ...rest } = file;
  return { ...rest, reskin };
}

/** Every change the roster asks for: [{ npcId, file, before, after, created }]. */
export function plan({ tables, archetypes, roster, makeReskin = null }, root = repoRoot) {
  const out = [];
  for (const person of roster.people) {
    if (person.reskin) {
      const file = path.join(root, PATHS.npcs, `${person.npcId}.json`);
      if (!existsSync(file)) throw new Error(`${person.npcId} is reskinned, and has no data/npcs file to put it in`);
      if (!makeReskin) throw new Error(`${person.npcId} is reskinned, and plan() was given no makeReskin (the NPC Agent's make)`);
      const before = JSON.parse(readFileSync(file, "utf8"));
      assertNotPromotedStatus(before.authoring?.status, { source: "tools/npc-generator" });
      const reskin = reskinFor(person, before.name, makeReskin);
      out.push({ npcId: person.npcId, file, before, after: withReskin(before, reskin), reskin, created: false });
      continue;
    }
    const statblock = generate(person, { tables, archetypes });
    const file = path.join(root, PATHS.npcs, `${person.npcId}.json`);
    if (existsSync(file)) {
      const before = JSON.parse(readFileSync(file, "utf8"));
      assertNotPromotedStatus(before.authoring?.status, { source: "tools/npc-generator" });
      out.push({ npcId: person.npcId, file, before, after: withStatblock(before, statblock), statblock, created: false });
    } else {
      if (!person.stub) throw new Error(`${person.npcId} has no data/npcs file and the roster gives no \`stub\` to make one from`);
      out.push({ npcId: person.npcId, file, before: null, after: stubFor(person, statblock), statblock, created: true });
    }
  }
  return out;
}

/** One line per person for a human to read and correct. */
export function table(changes, roster) {
  const byId = new Map(roster.people.map((p) => [p.npcId, p]));
  const rows = changes.map(({ npcId, statblock: s, reskin }) => {
    const p = byId.get(npcId);
    if (reskin) {
      const sys = reskin.base.system;
      return `${npcId.padEnd(30)} L${String(reskin.level).padEnd(3)} reskin of ${reskin.source.name} (${reskin.source.packLabel})${reskin.recipe.adjustment ? `, ${reskin.recipe.adjustment}` : ""}  base AC ${sys.attributes?.ac?.value} HP ${sys.attributes?.hp?.max}`;
    }
    const skills = Object.entries(s.skills).map(([k, v]) => `${k} ${v.modifier >= 0 ? "+" : ""}${v.modifier}`).join(", ");
    const strike = s.strikes?.[0] ? `${s.strikes[0].name} +${s.strikes[0].attackBonus} ${s.strikes[0].damage[0].dice}${s.strikes[0].damage[0].bonus ? (s.strikes[0].damage[0].bonus > 0 ? "+" : "") + s.strikes[0].damage[0].bonus : ""}` : "-";
    return `${npcId.padEnd(30)} L${String(s.level).padEnd(3)} ${p.archetype.padEnd(21)} AC ${String(s.ac).padEnd(3)} HP ${String(s.hitPoints.max).padEnd(4)} F${s.savingThrows.fortitude.modifier >= 0 ? "+" : ""}${s.savingThrows.fortitude.modifier} R${s.savingThrows.reflex.modifier >= 0 ? "+" : ""}${s.savingThrows.reflex.modifier} W${s.savingThrows.will.modifier >= 0 ? "+" : ""}${s.savingThrows.will.modifier}  Perc DC ${dcOf(s.perception.proficiency.modifier)}  ${skills || "no skills"}  ${strike}`;
  });
  return rows.join("\n");
}

export function load(root = repoRoot) {
  const read = (rel) => JSON.parse(readFileSync(path.join(root, rel), "utf8"));
  return { tables: read(PATHS.tables), archetypes: read(PATHS.archetypes), roster: read(PATHS.roster) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const data = load();
  // a reskinned person needs the NPC Agent's make (the compendium library); loaded only when the roster has one
  if (data.roster.people.some((p) => p.reskin)) data.makeReskin = (await import("../npc-agent/agent.mjs")).make;
  const changes = plan(data);
  const differing = changes.filter((c) => !c.before || text(c.before) !== text(c.after));
  if (process.argv.includes("--check")) {
    if (differing.length) {
      console.error(`${differing.length} npc file(s) differ from what data/campaign/npc-roster.json generates (run: npm run npcs):\n  ${differing.map((c) => c.npcId).join("\n  ")}`);
      process.exit(1);
    }
    console.log(`all ${changes.length} statblocks are what the roster generates`);
  } else {
    for (const c of differing) writeFileSync(c.file, text(c.after));
    if (!process.argv.includes("--quiet")) console.log(table(changes, data.roster));
    console.log(`\n${changes.length} people; ${differing.length} file(s) written (${differing.filter((c) => c.created).length} new)`);
  }
}
