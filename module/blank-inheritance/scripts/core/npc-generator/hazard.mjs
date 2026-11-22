/**
 * The hazard builder: a level, simple or complex, and a BAND for each statistic in; a hazard (data/schema/hazard.schema.json) out,
 * every number read off GM Core's Building Hazards tables (GM Core pp. 113-115; tools/reference-extract/output/hazard-building-math.json,
 * made by tools/reference-extract/hazard-building.mjs). The sibling of statblock.mjs, which does the same for a creature. Pure: no
 * Foundry globals, no file reads; the caller hands it the tables.
 *
 * Decisions this file makes, so they are in one place:
 *  - A range takes the lower end of a two-value range and the middle of a wider one (statblock.mjs#cellValue): a weaker hazard,
 *    never a stronger one than the book allows. A low Stealth or Disable DC is a range ("15 to 14" at level 2): 14.
 *  - Hardness and HP are taken whole from the table when `physical` is on; Broken Threshold is half the HP, rounded down (the
 *    table's own footnote: "usually half").
 *  - A simple hazard's strike uses the simple attack bonus and damage, a complex one's the complex (GM Core: "Simple hazards deal
 *    about twice as much damage as complex hazards and have a very high attack bonus").
 *  - A proficiency rank not given is the table's MODERATE minimum for the level (Minimum Proficiency); `rank: "none"` writes no
 *    rank, which the book reads as "obvious enough that creatures can find it without Searching".
 *  - A physical hazard is immune to critical hits and precision, as every physical hazard in sf2e's shipped bestiaries is, unless
 *    the spec says otherwise.
 *  - Numbers a spec gives as numbers (`dc: 18`) are kept as given, and are checked against the table's range for the level: a number
 *    outside extreme..low throws, so a typo never ships.
 */

import { cellValue, parseDamage } from "./statblock.mjs";

export const HAZARD_BANDS = Object.freeze(["extreme", "high", "low"]);
const RANKS = ["untrained", "trained", "expert", "master", "legendary"];

function row(tables, table, level) {
  const r = tables?.[table]?.byLevel?.[String(level)];
  if (!r) throw new Error(`the hazard ${table} table has no level ${level} (it runs ${tables?.levels?.min} to ${tables?.levels?.max})`);
  return r;
}

/** Stealth or Disable DC: a band, or a number checked against the table's spread for the level. */
export function stealthDisableDc(tables, level, bandOrNumber) {
  const r = row(tables, "stealthDisable", level);
  if (typeof bandOrNumber === "number") {
    const low = typeof r.low === "object" ? r.low.min : r.low;
    if (bandOrNumber < low - 2 || bandOrNumber > r.extreme + 2) {
      throw new Error(`a Stealth or Disable DC of ${bandOrNumber} is far outside GM Core's range for level ${level} (${low} to ${r.extreme})`);
    }
    return bandOrNumber;
  }
  if (!HAZARD_BANDS.includes(bandOrNumber)) throw new Error(`a hazard DC is extreme, high or low, not "${bandOrNumber}"`);
  return cellValue(r[bandOrNumber]);
}

/** The Minimum Proficiency rank for a level: "high" or "moderate" (the default). */
export function minimumRank(tables, level, which = "moderate", { perception = false } = {}) {
  const band = (tables?.minimumProficiency ?? []).find((b) => level >= b.min && level <= b.max);
  if (!band) throw new Error(`no Minimum Proficiency for level ${level}`);
  const entry = band[which];
  return perception && entry.perception ? entry.perception : entry.rank;
}

function rankOf(tables, level, rank) {
  if (rank === "none") return null;
  if (rank === undefined || rank === null) return minimumRank(tables, level, "moderate");
  if (!RANKS.includes(rank)) throw new Error(`a rank is one of ${RANKS.join(", ")} or "none", not "${rank}"`);
  return rank;
}

/**
 * @param spec  {
 *   id, name, level, complex?: boolean, traits?: string[], size?, description?,
 *   stealth: { band | dc, rank?, details? },
 *   disable: [{ skill, band | dc, rank?, how }],            skill: one of the 18, or "<name>-lore"
 *   physical?: { ac: band, fortitude: band, reflex: band, hardness?: false, immunities?: string[] } | false,
 *   strikes?: [{ name, strikeType?, damageType, traits?, rangeIncrement?, onHitEffects? }],
 *   saveDc?: band ("extreme" | "high"),                     written into `dcs.save`, for abilities that ask for a save
 *   abilities?: [ability], routine?: { actions, text }, reset?
 * }
 * @param deps  { tables }  hazard-building-math.json
 */
export function buildHazard(spec, { tables }) {
  const level = spec.level;
  if (!Number.isInteger(level)) throw new Error(`a level is a whole number, not ${level}`);
  const complex = !!spec.complex;
  if (!spec.stealth) throw new Error("a hazard needs a Stealth DC (stealth: { band })");
  if (!spec.disable?.length) throw new Error("a hazard needs at least one way to disable it");
  if (complex && !spec.routine?.text) throw new Error("a complex hazard needs a routine (routine: { actions, text })");

  const out = {
    level,
    complex,
    traits: spec.traits ?? [],
    size: spec.size ?? "large",
    stealth: {
      dc: stealthDisableDc(tables, level, spec.stealth.dc ?? spec.stealth.band),
      rank: rankOf(tables, level, spec.stealth.rank),
      ...(spec.stealth.details ? { details: spec.stealth.details } : {})
    },
    disable: spec.disable.map((d) => ({
      skill: d.skill,
      dc: stealthDisableDc(tables, level, d.dc ?? d.band),
      rank: rankOf(tables, level, d.rank),
      how: d.how ?? ""
    }))
  };

  if (spec.physical) {
    const def = row(tables, "defenses", level);
    const pick = (group, band) => {
      if (!HAZARD_BANDS.includes(band)) throw new Error(`a hazard's ${group} is extreme, high or low, not "${band}"`);
      return def[group][band];
    };
    const hp = cellValue(def.hitPoints);
    out.defenses = {
      ac: pick("ac", spec.physical.ac ?? "high"),
      fortitude: pick("save", spec.physical.fortitude ?? "high"),
      reflex: pick("save", spec.physical.reflex ?? "low"),
      hardness: spec.physical.hardness === false ? 0 : cellValue(def.hardness),
      hitPoints: hp,
      brokenThreshold: Math.floor(hp / 2)
    };
    out.immunities = (spec.physical.immunities ?? ["critical hits", "precision"]).map((name) => ({ name }));
  }

  const off = row(tables, "offense", level);
  if (spec.strikes?.length) {
    const kind = complex ? "complex" : "simple";
    out.strikes = spec.strikes.map((s) => ({
      name: s.name,
      strikeType: s.strikeType ?? "melee",
      attackBonus: off.attack[kind],
      traits: s.traits ?? [],
      ...(s.rangeIncrement ? { rangeIncrement: s.rangeIncrement } : {}),
      damage: [{ ...parseDamage(off.damage[kind].dice), damageType: s.damageType ?? "bludgeoning" }],
      ...(s.onHitEffects ? { onHitEffects: s.onHitEffects } : {})
    }));
  }
  if (spec.saveDc) {
    if (!["extreme", "high"].includes(spec.saveDc)) throw new Error(`a hazard's save DC is extreme or high, not "${spec.saveDc}"`);
    out.saveDc = off.dc[spec.saveDc];
    // the damage a save-based effect deals is the same column as a strike's (GM Core, Hazard Offense)
    out.damage = off.damage[complex ? "complex" : "simple"].dice;
  }
  if (spec.abilities?.length) out.abilities = spec.abilities;
  if (complex) out.routine = { actions: spec.routine.actions ?? 1, text: spec.routine.text };
  if (spec.reset) out.reset = spec.reset;
  return out;
}
