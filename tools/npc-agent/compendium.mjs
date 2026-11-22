#!/usr/bin/env node
// The NPC Agent's library (design/npc-agent.md, "The compendium library"): every creature and hazard in every Foundry compendium
// on this machine, indexed and searchable, so a new foe can start from one Paizo already built (Ingram, 2026-11-22: "Some NPCs can
// be 'reskinned' ... from existing things").
//
//   node tools/npc-agent/compendium.mjs index [--root <Foundry Data folder>]...   (re)build the index
//   node tools/npc-agent/compendium.mjs find [filters]                            search it
//       --text <words>      in the name, traits, abilities and notes        --type npc|hazard
//       --level 2 | 1..3    --trait <t> (repeatable)   --source sf2e|pf2e|<module id>   --has <ability name words>
//       --like <archetype>  rank by how closely its numbers match an archetype's bands (roadmap-brute, roadmap-sniper, ...)
//       --limit <n>         (default 25)
//   node tools/npc-agent/compendium.mjs show <uuid | name> [--json]               one stat block, or the whole stored Actor
//   node tools/npc-agent/compendium.mjs sources                                   what was indexed, and how many of each
//
// Sources: sf2e's packs in gamesystems/sf2e; every system and module in the local Foundry's Data folder that has Actor packs
// (%LOCALAPPDATA%/FoundryVTT/Data); and any other Data folder given with --root (a server backup, say). Packs are read as bytes
// (tools/pack-extractor), never opened as a database, so a running Foundry is never disturbed. The index
// (tools/npc-agent/output/compendium-index.json) is Paizo's licensed content summarised: it is gitignored, like the packs.
//
// Every creature's statistics are graded against GM Core's bands for its level (creature-building-math.json), which is what makes
// "a level 2 brute" or "a sniper" findable: a road map is a set of bands.

import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readPackDocuments } from "../pack-extractor/read-pack.mjs";
import { cellValue } from "../../module/blank-inheritance/scripts/core/npc-generator/statblock.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, "..", "..");
export const INDEX = path.join(here, "output", "compendium-index.json");
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const OUR_PACKAGES = new Set(["blank-inheritance", "stagecraft"]);
const FAMILY = new Set(["sf2e", "pf2e"]);
/** More Foundry Data folders to read (a server backup with paid modules): tools/npc-agent/sources.json, { "roots": [...] }. */
export const SOURCES_FILE = path.join(here, "sources.json");
export function configuredRoots() {
  try { return (readJson(SOURCES_FILE).roots ?? []).filter((r) => existsSync(r)); } catch { return []; }
}

/** The local Foundry's Data folder (outside the desktop app's virtualised view, which mirrors it). */
export function localFoundryData() {
  const base = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "FoundryVTT", "Data") : null;
  return base && existsSync(base) ? base : null;
}

/** Every package with Actor packs: { package, kind, version, packs: [{ name, label, dir }] }. sf2e from the repo comes first. */
export function discoverSources(extraRoots = []) {
  const out = [];
  const seen = new Set();
  const add = (manifestPath, kind) => {
    let m;
    try { m = readJson(manifestPath); } catch { return; }
    const id = m.id ?? m.name;
    if (!id || OUR_PACKAGES.has(id) || seen.has(id)) return;
    // only the pf2e family shares sf2e's data model (a dnd5e monster cannot be reskinned into an sf2e Actor)
    // manifests of different ages write these as a string, a list, or an object keyed by id
    const list = (v) => (Array.isArray(v) ? v : v && typeof v === "object" ? Object.entries(v).map(([k, x]) => x?.id ?? k) : v ? [v] : []);
    const systems = [...list(m.system), ...list(m.systems), ...list(m.relationships?.systems)].map((s) => s?.id ?? s).filter((s) => typeof s === "string");
    if (kind === "system" ? !FAMILY.has(id) : !systems.some((s) => FAMILY.has(s))) return;
    const packs = (m.packs ?? []).filter((p) => p.type === "Actor" || p.entity === "Actor")
      .map((p) => ({ name: p.name, label: p.label ?? p.name, dir: path.join(path.dirname(manifestPath), p.path ?? `packs/${p.name}`) }))
      .filter((p) => existsSync(p.dir) && statSync(p.dir).isDirectory());
    if (!packs.length) return;
    seen.add(id);
    out.push({ package: id, kind, version: m.version ?? null, root: path.dirname(manifestPath), packs });
  };
  add(path.join(repoRoot, "gamesystems", "sf2e", "system.json"), "system");
  for (const root of [localFoundryData(), ...extraRoots].filter(Boolean)) {
    for (const [dir, kind, file] of [["systems", "system", "system.json"], ["modules", "module", "module.json"]]) {
      const abs = path.join(root, dir);
      if (!existsSync(abs)) continue;
      for (const name of readdirSync(abs)) {
        const manifest = path.join(abs, name, file);
        if (existsSync(manifest)) add(manifest, kind);
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------ grading against GM Core

const strip = (html) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/@UUID\[[^\]]+\]\{([^}]+)\}/g, "$1").replace(/@(Check|Damage|Template)\[([^\]]+)\]/g, (m, k, b) => `${k}(${b.split("|")[0]})`).replace(/\s+/g, " ").trim();

/** "2d12+6" -> its average, 19. */
export function averageDamage(formula) {
  let total = 0;
  for (const m of String(formula ?? "").replace(/\s/g, "").matchAll(/([+-]?)(\d+)d(\d+)|([+-]?)(\d+)(?!d)/g)) {
    if (m[2]) total += (m[1] === "-" ? -1 : 1) * Number(m[2]) * (Number(m[3]) + 1) / 2;
    else if (m[5]) total += (m[4] === "-" ? -1 : 1) * Number(m[5]);
  }
  return total;
}

/** The band of GM Core's table whose value at this level is nearest `value` (a tie goes to the higher band). */
export function bandOf(tables, table, level, value) {
  if (!Number.isFinite(value)) return null;
  const lv = Math.max(-1, Math.min(24, level));
  const row = tables?.[table]?.byLevel?.[String(lv)];
  if (!row) return null;
  let best = null;
  for (const [band, cell] of Object.entries(row)) {
    const v = table === "strikeDamage" ? cell?.average : cellValue(cell);
    if (!Number.isFinite(v)) continue;
    const d = Math.abs(value - v);
    if (best === null || d < best.d) best = { band, d };
  }
  return best?.band ?? null;
}

const ORDER = ["terrible", "low", "moderate", "high", "extreme"];

/** How closely a creature's bands match an archetype's (1 = every graded statistic the same band; a neighbouring band is half). */
export function likeness(bands, archetype) {
  const wanted = {
    ac: archetype.ac, hp: archetype.hp, perception: archetype.perception,
    fortitude: archetype.saves?.fortitude, reflex: archetype.saves?.reflex, will: archetype.saves?.will,
    str: archetype.attributes?.str, dex: archetype.attributes?.dex,
    ...(archetype.strike ? { attack: archetype.strike.attack, damage: archetype.strike.damage } : {})
  };
  let score = 0;
  let n = 0;
  for (const [k, want] of Object.entries(wanted)) {
    if (!want || !bands?.[k]) continue;
    n++;
    const gap = Math.abs(ORDER.indexOf(bands[k]) - ORDER.indexOf(want));
    score += gap === 0 ? 1 : gap === 1 ? 0.5 : 0;
  }
  return n ? Math.round((score / n) * 100) / 100 : 0;
}

/** One stored Actor (with its items) -> its index entry. */
export function summarise(doc, items, { source, pack, packLabel, tables }) {
  const s = doc.system ?? {};
  const a = s.attributes ?? {};
  const level = s.details?.level?.value ?? 0;
  const melee = items.filter((i) => i.type === "melee").map((i) => ({
    name: i.name,
    bonus: i.system?.bonus?.value ?? null,
    damage: Object.values(i.system?.damageRolls ?? {}).map((d) => `${d.damage} ${d.damageType ?? ""}`.trim()).join(" plus "),
    ranged: !!i.system?.range,
    traits: i.system?.traits?.value ?? []
  }));
  const actions = items.filter((i) => i.type === "action").map((i) => {
    const t = i.system?.actionType?.value;
    const cost = t === "action" ? `${i.system?.actions?.value ?? 1}a` : t ?? "passive";
    return `${i.name} [${cost}]`;
  });
  const spellEntries = items.filter((i) => i.type === "spellcastingEntry").map((i) => `${i.system?.tradition?.value ?? ""} ${i.system?.prepared?.value ?? ""} DC ${i.system?.spelldc?.dc ?? "?"}`.trim());
  const entry = {
    uuid: `Compendium.${source}.${pack}.Actor.${doc._id}`,
    source, pack, packLabel,
    name: doc.name, type: doc.type, level,
    rarity: s.traits?.rarity ?? "common",
    size: s.traits?.size?.value ?? null,
    traits: s.traits?.value ?? [],
    ac: a.ac?.value ?? null,
    hp: a.hp?.max ?? null,
    text: strip(s.details?.publicNotes || s.details?.description || s.details?.blurb).slice(0, 400)
  };
  if (doc.type === "hazard") {
    Object.assign(entry, {
      complex: !!s.details?.isComplex,
      stealthDc: Number.isFinite(a.stealth?.value) ? a.stealth.value + 10 : null,
      disable: strip(s.details?.disable).slice(0, 300),
      hardness: a.hardness ?? 0,
      actions, strikes: melee
    });
    return entry;
  }
  const saves = { fortitude: s.saves?.fortitude?.value ?? null, reflex: s.saves?.reflex?.value ?? null, will: s.saves?.will?.value ?? null };
  const attrs = Object.fromEntries(Object.entries(s.abilities ?? {}).map(([k, v]) => [k, v?.mod ?? 0]));
  const best = melee.filter((m) => Number.isFinite(m.bonus)).sort((x, y) => y.bonus - x.bonus)[0];
  Object.assign(entry, {
    perception: s.perception?.mod ?? null,
    saves, attrs,
    speed: [a.speed?.value ?? null, ...(a.speed?.otherSpeeds ?? []).map((o) => `${o.type} ${o.value}`)].filter((x) => x !== null).join(", "),
    immunities: (a.immunities ?? []).map((i) => i.type),
    resistances: (a.resistances ?? []).map((r) => `${r.type} ${r.value}`),
    weaknesses: (a.weaknesses ?? []).map((r) => `${r.type} ${r.value}`),
    languages: s.details?.languages?.value ?? [],
    skills: Object.fromEntries(Object.entries(s.skills ?? {}).map(([k, v]) => [k, v?.base ?? v?.value ?? null])),
    strikes: melee, actions, spells: spellEntries,
    bands: {
      ac: bandOf(tables, "armorClass", level, entry.ac),
      hp: bandOf(tables, "hitPoints", level, entry.hp),
      perception: bandOf(tables, "perception", level, s.perception?.mod),
      fortitude: bandOf(tables, "savingThrows", level, saves.fortitude),
      reflex: bandOf(tables, "savingThrows", level, saves.reflex),
      will: bandOf(tables, "savingThrows", level, saves.will),
      str: bandOf(tables, "attributeModifier", level, attrs.str),
      dex: bandOf(tables, "attributeModifier", level, attrs.dex),
      attack: best ? bandOf(tables, "strikeAttackBonus", level, best.bonus) : null,
      damage: best ? bandOf(tables, "strikeDamage", level, averageDamage(best.damage)) : null
    }
  });
  return entry;
}

/** Read one pack: its Actors with their embedded items joined back on. */
export function readActors(packDir) {
  const { documents } = readPackDocuments(packDir);
  const byParent = new Map();
  for (const d of documents) {
    if (d.collection !== "actors.items") continue;
    const parent = d.idPart.split(".")[0];
    if (!byParent.has(parent)) byParent.set(parent, []);
    byParent.get(parent).push(d.doc);
  }
  return documents.filter((d) => d.collection === "actors" && ["npc", "hazard"].includes(d.doc.type)).map((d) => {
    const doc = d.doc;
    const items = Array.isArray(doc.items) && doc.items.length && typeof doc.items[0] === "object" ? doc.items : byParent.get(doc._id) ?? [];
    return { ...doc, items };
  });
}

export function buildIndex({ extraRoots = [], tables = readJson(path.join(repoRoot, "tools/reference-extract/output/creature-building-math.json")) } = {}) {
  const sources = discoverSources(extraRoots);
  const entries = [];
  const summary = [];
  for (const src of sources) {
    let count = 0;
    for (const pack of src.packs) {
      let actors;
      try { actors = readActors(pack.dir); } catch (err) { summary.push({ package: src.package, pack: pack.name, error: err.message }); continue; }
      for (const doc of actors) entries.push(summarise(doc, doc.items, { source: src.package, pack: pack.name, packLabel: pack.label, tables }));
      count += actors.length;
    }
    summary.push({ package: src.package, kind: src.kind, version: src.version, root: src.root, packs: src.packs.length, actors: count });
  }
  return { built: new Date().toISOString(), sources: summary, packDirs: Object.fromEntries(sources.flatMap((s) => s.packs.map((p) => [`${s.package}.${p.name}`, p.dir]))), entries };
}

let loaded = null;
export function loadIndex() {
  if (loaded) return loaded;
  if (!existsSync(INDEX)) throw new Error("no compendium index yet: run node tools/npc-agent/compendium.mjs index");
  loaded = readJson(INDEX);
  return loaded;
}

/** Filter and rank index entries. */
export function find(index, { text, type, level, trait = [], source, has, like, limit = 25, archetypes = null } = {}) {
  let lo = -Infinity;
  let hi = Infinity;
  if (level !== undefined && level !== null && level !== "") {
    const m = /^(-?\d+)(?:\.\.(-?\d+))?$/.exec(String(level));
    if (!m) throw new Error(`a level is 2 or 1..3, not "${level}"`);
    lo = Number(m[1]);
    hi = m[2] !== undefined ? Number(m[2]) : lo;
  }
  const words = String(text ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const hasWords = String(has ?? "").toLowerCase();
  const traits = [].concat(trait).filter(Boolean);
  let rows = index.entries.filter((e) => {
    if (type && e.type !== type) return false;
    if (e.level < lo || e.level > hi) return false;
    if (source && e.source !== source) return false;
    if (traits.some((t) => !e.traits.includes(t))) return false;
    if (hasWords && !(e.actions ?? []).some((a) => a.toLowerCase().includes(hasWords))) return false;
    if (words.length) {
      const hay = `${e.name} ${e.traits.join(" ")} ${(e.actions ?? []).join(" ")} ${(e.strikes ?? []).map((s) => s.name).join(" ")} ${e.text}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  if (like) {
    const arch = archetypes?.[like];
    if (!arch) throw new Error(`no archetype "${like}" (data/campaign/npc-archetypes.json)`);
    rows = rows.filter((e) => e.type === "npc").map((e) => ({ ...e, likeness: likeness(e.bands, arch) })).sort((x, y) => y.likeness - x.likeness || x.level - y.level);
  } else {
    rows.sort((x, y) => x.level - y.level || x.name.localeCompare(y.name));
  }
  return rows.slice(0, limit);
}

/** An index entry by uuid, or by name (exact first, then the only one containing it). */
export function lookup(index, key) {
  const byUuid = index.entries.find((e) => e.uuid === key);
  if (byUuid) return byUuid;
  const exact = index.entries.filter((e) => e.name.toLowerCase() === String(key).toLowerCase());
  if (exact.length === 1) return exact[0];
  // the same creature in both systems (Giant Centipede): this is an sf2e campaign, so sf2e's own wins; a uuid picks the other
  const native = exact.filter((e) => e.source === "sf2e");
  if (native.length === 1) return native[0];
  const partial = exact.length ? exact : index.entries.filter((e) => e.name.toLowerCase().includes(String(key).toLowerCase()));
  if (partial.length === 1) return partial[0];
  if (!partial.length) throw new Error(`nothing in the compendiums is called "${key}"`);
  throw new Error(`"${key}" is ${partial.length} things: ${partial.slice(0, 8).map((e) => `${e.name} (${e.source}, L${e.level}) ${e.uuid}`).join("; ")}`);
}

/** The whole stored Actor (system and items) for an index entry, read again from its pack. */
export function fullActor(entry, index = loadIndex()) {
  const dir = index.packDirs[`${entry.source}.${entry.pack}`];
  if (!dir || !existsSync(dir)) throw new Error(`the pack ${entry.source}.${entry.pack} is not on this machine any more (rerun index)`);
  const id = entry.uuid.split(".").pop();
  const doc = readActors(dir).find((d) => d._id === id);
  if (!doc) throw new Error(`${entry.uuid} is not in its pack any more (rerun index)`);
  return doc;
}

const signed = (n) => (n === null || n === undefined ? "?" : n >= 0 ? `+${n}` : `${n}`);

/** A stat block to read, from the full stored Actor. */
export function describe(entry, doc) {
  const s = doc.system;
  const lines = [`${doc.name.toUpperCase()}    ${doc.type === "hazard" ? "HAZARD" : "CREATURE"} ${entry.level}    (${entry.source}: ${entry.packLabel})`, entry.uuid];
  lines.push([entry.rarity !== "common" ? entry.rarity : null, entry.size, ...entry.traits].filter(Boolean).join(", "));
  if (doc.type === "hazard") {
    lines.push(`${entry.complex ? "Complex" : "Simple"}; Stealth DC ${entry.stealthDc ?? "?"}${entry.ac ? `; AC ${entry.ac}, Hardness ${entry.hardness}, HP ${entry.hp}` : ""}`);
    lines.push(`Disable ${strip(s.details?.disable)}`);
    if (s.details?.routine) lines.push(`Routine ${strip(s.details.routine)}`);
  } else {
    lines.push(`Perception ${signed(entry.perception)}; Languages ${entry.languages.join(", ") || "none"}`);
    lines.push(`Skills ${Object.entries(entry.skills).map(([k, v]) => `${k} ${signed(v)}`).join(", ")}${doc.items.filter((i) => i.type === "lore").map((l) => `, ${l.name} ${signed(l.system?.mod?.value)}`).join("")}`);
    lines.push(Object.entries(entry.attrs).map(([k, v]) => `${k} ${signed(v)}`).join(", "));
    lines.push(`AC ${entry.ac}; Fort ${signed(entry.saves.fortitude)}, Ref ${signed(entry.saves.reflex)}, Will ${signed(entry.saves.will)}; HP ${entry.hp}${entry.immunities.length ? `; Immunities ${entry.immunities.join(", ")}` : ""}${entry.resistances.length ? `; Resistances ${entry.resistances.join(", ")}` : ""}${entry.weaknesses.length ? `; Weaknesses ${entry.weaknesses.join(", ")}` : ""}`);
    lines.push(`Speed ${entry.speed}`);
    lines.push(`Bands ${Object.entries(entry.bands).map(([k, v]) => `${k} ${v ?? "-"}`).join(", ")}`);
  }
  for (const st of entry.strikes ?? []) lines.push(`${st.ranged ? "Ranged" : "Melee"} ${st.name} ${signed(st.bonus)} (${st.traits.join(", ")}), Damage ${st.damage}`);
  for (const i of doc.items.filter((x) => x.type === "action")) lines.push(`${i.name}: ${strip(i.system?.description?.value).slice(0, 320)}`);
  for (const e of entry.spells ?? []) lines.push(`Spells ${e}: ${doc.items.filter((i) => i.type === "spell").map((i) => i.name).join(", ").slice(0, 300)}`);
  if (entry.text) lines.push(`Notes ${entry.text}`);
  return lines.join("\n");
}

// ------------------------------------------------------------------ command line

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { out._.push(a); continue; }
    const key = a.slice(2);
    const flag = ["json"].includes(key);
    const value = flag ? true : argv[++i];
    if (key in out) out[key] = [].concat(out[key], value); else out[key] = value;
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  const [cmd, ...rest] = args._;
  try {
    if (cmd === "index") {
      const index = buildIndex({ extraRoots: [...configuredRoots(), ...[].concat(args.root ?? [])] });
      mkdirSync(path.dirname(INDEX), { recursive: true });
      writeFileSync(INDEX, JSON.stringify(index));
      for (const s of index.sources) console.log(s.error ? `ERROR ${s.package}.${s.pack}: ${s.error}` : `${String(s.actors).padStart(6)}  ${s.package} ${s.version ?? ""} (${s.kind}, ${s.packs} packs)`);
      console.log(`${index.entries.length} creatures and hazards indexed into ${path.relative(repoRoot, INDEX)}`);
    } else if (cmd === "sources") {
      for (const s of loadIndex().sources) console.log(`${String(s.actors ?? 0).padStart(6)}  ${s.package} ${s.version ?? ""}  ${s.root ?? ""}`);
    } else if (cmd === "find") {
      const archetypes = readJson(path.join(repoRoot, "data/campaign/npc-archetypes.json")).archetypes;
      const rows = find(loadIndex(), { text: rest.join(" ") || args.text, type: args.type, level: args.level, trait: args.trait, source: args.source, has: args.has, like: args.like, limit: Number(args.limit ?? 25), archetypes });
      for (const e of rows) {
        const stats = e.type === "hazard" ? `${e.complex ? "complex" : "simple"} Stealth DC ${e.stealthDc ?? "?"}` : `AC ${e.ac} HP ${e.hp}`;
        console.log(`L${String(e.level).padEnd(3)} ${e.type.padEnd(6)} ${e.name.padEnd(36).slice(0, 36)} ${stats.padEnd(22)} ${e.likeness !== undefined ? `like ${e.likeness.toFixed(2)}  ` : ""}${e.source}  ${e.uuid}`);
      }
      if (!rows.length) console.log("nothing matches");
    } else if (cmd === "show") {
      const index = loadIndex();
      const entry = lookup(index, rest.join(" "));
      const doc = fullActor(entry, index);
      console.log(args.json ? JSON.stringify(doc, null, 2) : describe(entry, doc));
    } else {
      console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).slice(0, 14).map((l) => l.slice(3)).join("\n"));
      process.exit(cmd ? 1 : 0);
    }
  } catch (err) {
    console.error(`compendium: ${err.message}`);
    process.exit(1);
  }
}
