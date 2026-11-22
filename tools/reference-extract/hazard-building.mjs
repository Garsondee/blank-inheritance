#!/usr/bin/env node
// Extract GM Core's hazard-building tables (Building Hazards, GM Core pp. 113-115) from the local SRD mirror into plain numbers:
//
//   node tools/reference-extract/hazard-building.mjs            writes tools/reference-extract/output/hazard-building-math.json
//   node tools/reference-extract/hazard-building.mjs --check    fails if that file is not what the SRD mirror says
//
// The sibling of creature-building.mjs (same cell rules, its readers are shared): the NPC Agent's hazard builder
// (module/blank-inheritance/scripts/core/npc-generator/hazard.mjs) reads this, never a number typed by hand. Four tables, all in
// reference/srd/gm-core/979-building-hazards.json:
//   Stealth and Disable DCs   extreme, high, low (low is a range)          -> stealthDisable
//   Hazard Defenses           AC and saves at E/H/L, Hardness, HP (ranges)  -> defenses
//   Hazard Offense            simple and complex attack and damage, EDC/HDC -> offense
//   Minimum Proficiency       by level band, high and moderate              -> minimumProficiency
// Pure SF2E, nothing of this campaign.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { repoRoot, readArticle, readTable, level, cell, damage } from "./creature-building.mjs";

export const OUTPUT = "tools/reference-extract/output/hazard-building-math.json";
const ARTICLE = "979-building-hazards";

/** Hazard Defenses' header cells -> { group, band }: "EAC" is AC extreme, "H Save" is a save at high, "HP*" is hit points. */
const DEFENSE_COLUMNS = {
  EAC: ["ac", "extreme"], HAC: ["ac", "high"], LAC: ["ac", "low"],
  "E Save": ["save", "extreme"], "H Save": ["save", "high"], "L Save": ["save", "low"],
  Hardness: ["hardness", null], "HP*": ["hitPoints", null]
};
/** Hazard Offense's header cells. */
const OFFENSE_COLUMNS = {
  "S. Atk": ["attack", "simple"], "C. Atk": ["attack", "complex"],
  "Simple Dmg": ["damage", "simple"], "Complex Dmg": ["damage", "complex"],
  EDC: ["dc", "extreme"], HDC: ["dc", "high"]
};

function byColumns({ header, rows }, columns, { damageGroup = null } = {}) {
  const byLevel = {};
  for (const parts of rows) {
    const entry = {};
    for (let c = 1; c < header.length; c++) {
      const spec = columns[header[c]];
      if (!spec) throw new Error(`an unknown column "${header[c]}" in the hazard tables: the SRD mirror changed`);
      const [group, band] = spec;
      const value = group === damageGroup ? damage(parts[c]) : cell(parts[c]);
      if (band) (entry[group] ??= {})[band] = value;
      else entry[group] = value;
    }
    byLevel[level(parts[0])] = entry;
  }
  return byLevel;
}

/** "Minimum Proficiency" is by level band ("1–4", "0 or lower", "19 or higher"), so it is read on its own. */
function minimumProficiency(text) {
  const lines = text.split("\n");
  const at = lines.findIndex((l, i) => l.trim() === "Minimum Proficiency" && lines[i + 1]?.startsWith("Levels\t"));
  if (at < 0) throw new Error("no Minimum Proficiency table");
  const rows = [];
  for (let i = at + 2; i < lines.length; i++) {
    const parts = lines[i].split("\t").map((s) => s.trim());
    if (parts.length !== 3) break;
    const [levels, high, moderate] = parts;
    let m;
    let range;
    if ((m = /^(\d+) or lower$/.exec(levels))) range = { min: -1, max: Number(m[1]) };
    else if ((m = /^(\d+) or higher$/.exec(levels))) range = { min: Number(m[1]), max: 24 };
    else if ((m = /^(\d+)[–-](\d+)$/.exec(levels))) range = { min: Number(m[1]), max: Number(m[2]) };
    else throw new Error(`cannot read the levels "${levels}"`);
    // "Trained (expert for Perception)": the rank, and the one exception the book names
    const rank = (s) => {
      const r = /^(\w+)(?: \((\w+) for Perception\))?$/.exec(s);
      if (!r) throw new Error(`cannot read the rank "${s}"`);
      return { rank: r[1].toLowerCase(), ...(r[2] ? { perception: r[2].toLowerCase() } : {}) };
    };
    rows.push({ ...range, high: rank(high), moderate: rank(moderate) });
  }
  return rows;
}

export function build(root = repoRoot) {
  const article = readArticle(ARTICLE, root);
  const text = article.text;
  return {
    id: "hazard-building-math",
    type: "reference-table",
    description: "GM Core's hazard-building statistics by level (Building Hazards, GM Core pp. 113-115): Stealth and Disable DCs (extreme, high, low), Hazard Defenses (AC and saves at extreme, high and low; Hardness; HP, whose Broken Threshold is usually half), Hazard Offense (attack bonus and damage for a simple and for a complex hazard, extreme and high DCs) and Minimum Proficiency by level band. Extracted by tools/reference-extract/hazard-building.mjs from reference/srd/gm-core/979-building-hazards.json (never edited by hand: rerun it). A cell is a number or { min, max } where the book gives a range. A complex hazard's Stealth modifier is its Stealth DC minus 10. Pure SF2E; the NPC Agent's hazard builder reads it.",
    sourceArticles: [{ article: ARTICLE, page: article.pageCitation, url: article.sourceUrl }],
    levels: { min: -1, max: 24 },
    stealthDisable: { byLevel: Object.fromEntries(Object.entries(byColumns(readTable(text, "Stealth and Disable DCs"), { Extreme: ["dc", "extreme"], High: ["dc", "high"], Low: ["dc", "low"] })).map(([lv, e]) => [lv, e.dc])) },
    defenses: { byLevel: byColumns(readTable(text, "Hazard Defenses"), DEFENSE_COLUMNS) },
    offense: { byLevel: byColumns(readTable(text, "Hazard Offense"), OFFENSE_COLUMNS, { damageGroup: "damage" }) },
    minimumProficiency: minimumProficiency(text)
  };
}

const asText = (o) => `${JSON.stringify(o, null, 2)}\n`;

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.join(repoRoot, OUTPUT);
  const wanted = asText(build());
  if (process.argv.includes("--check")) {
    let have = "";
    try { have = readFileSync(file, "utf8"); } catch { /* missing */ }
    if (have !== wanted) { console.error(`${OUTPUT} is not what reference/srd/gm-core says: rerun node tools/reference-extract/hazard-building.mjs`); process.exit(1); }
    console.log(`${OUTPUT} is current`);
  } else {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, wanted);
    console.log(`wrote ${OUTPUT}`);
  }
}
