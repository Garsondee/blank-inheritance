const SIZE_MAP = { tiny: "tiny", small: "sm", medium: "med", large: "lg", huge: "huge", gargantuan: "grg" };

/**
 * common/sf2e-common.schema.json#/$defs/combatStatblock -> the {system, items}
 * halves of an sf2e "npc"-type Actor's data.
 *
 * Extracted 2026-09-16 out of creature.mjs, which used to be the only caller.
 * npc.mjs's statblock branch needed the exact same mapping: npc.schema.json's
 * optional `statblock` field and creature.schema.json both `$ref` the literal
 * same combatStatblock def (see sf2e-common.schema.json's own header comment
 * on why the two entity schemas share this shape), so the two generators must
 * produce the exact same Actor shape from the same input. Duplicating the
 * mapping a second time was the real risk CLAUDE.md's schema-architecture
 * note warns about one layer down ("keep new fields flowing back into
 * sf2e-common when two entity schemas would otherwise duplicate the same
 * shape") -- this is that same discipline applied to the generators.
 *
 * Pure: no Foundry globals. Every field path this writes is checked against
 * gamesystems/sf2e/template.json by test/tier3-contract.test.mjs, and against
 * the shape of sf2e's own shipped bestiary actors by
 * test/tier3-npc-agent-contract.test.mjs.
 *
 * Widened 2026-11-22 for the NPC Agent (design/npc-agent.md, bi-my1.1): until
 * then this dropped everything the combatStatblock schema holds beyond the
 * bare numbers and one strike, so a creature authored with resistances, a
 * reaction or a Lore skill arrived in Foundry without them, silently. Each
 * field below is written ONLY when the source has it, so a statblock that
 * never had one (every generated social NPC) maps to exactly the Actor it
 * always did. The shapes are copied from sf2e 1.4.1's shipped bestiary packs
 * (read with tools/pack-extractor/read-pack.mjs), not from pf2e memory:
 *  - immunities [{type, exceptions}], resistances [{type, value, exceptions,
 *    doubleVs}], weaknesses [{type, value, exceptions}] under attributes;
 *  - perception.senses [{type, acuity?, range?}];
 *  - details.languages {value: [slugs], details: "the rest, as text"};
 *  - speed.otherSpeeds [{type, value}];
 *  - an ability is an "action" Item: actionType {value} is action, reaction,
 *    free or passive, and actions {value} is 1-3 only for "action";
 *  - a Lore skill is a "lore" Item with mod {value};
 *  - a ranged strike has range {increment, max}; reach is the trait reach-N.
 */
export function buildCombatStatblockSystemData(source) {
  const skills = {};
  for (const [slug, entry] of Object.entries(source.skills ?? {})) {
    if (typeof entry?.modifier !== "number") continue;
    skills[slug] = { base: entry.modifier };
  }

  // No _id key here (not even undefined) — embedded-item ids generate normally;
  // only Actor/Scene ids need to be deterministic for this test.
  const items = [
    ...(source.strikes ?? []).map((strike, index) => strikeItem(strike, index)),
    ...(source.abilities ?? []).map((ability) => abilityItem(ability)),
    ...(source.skills?.lore ?? []).map((lore) => loreItem(lore))
  ];

  const system = {
    abilities: Object.fromEntries(
      Object.entries(source.abilityModifiers ?? {}).map(([key, value]) => [key, { mod: value }])
    ),
    attributes: {
      ac: { value: source.ac ?? 10 },
      hp: {
        value: source.hitPoints?.current ?? source.hitPoints?.max ?? 1,
        max: source.hitPoints?.max ?? 1
      },
      speed: { value: source.speed?.land ?? 0 }
    },
    perception: { mod: source.perception?.proficiency?.modifier ?? 0 },
    saves: {
      fortitude: { value: source.savingThrows?.fortitude?.modifier ?? 0 },
      reflex: { value: source.savingThrows?.reflex?.modifier ?? 0 },
      will: { value: source.savingThrows?.will?.modifier ?? 0 }
    },
    skills,
    traits: {
      value: (source.traits ?? []).filter((t) => !RARITIES.has(t)),
      size: { value: SIZE_MAP[source.size] ?? "med" },
      ...((source.traits ?? []).find((t) => RARITIES.has(t)) ? { rarity: source.traits.find((t) => RARITIES.has(t)) } : {})
    },
    details: {
      level: { value: source.level ?? 0 },
      blurb: source.flavorText ?? "",
      publicNotes: source.notes ?? ""
    }
  };

  const otherSpeeds = OTHER_SPEEDS.filter((type) => Number.isInteger(source.speed?.[type])).map((type) => ({ type, value: source.speed[type] }));
  if (otherSpeeds.length) system.attributes.speed.otherSpeeds = otherSpeeds;
  if (source.immunities?.length) system.attributes.immunities = source.immunities.map((i) => ({ type: slug(i.name), exceptions: [] }));
  if (source.resistances?.length) {
    system.attributes.resistances = source.resistances.map((r) => ({ type: slug(r.damageType), value: r.value, exceptions: (r.exceptions ?? []).map(slug), doubleVs: [] }));
  }
  if (source.weaknesses?.length) system.attributes.weaknesses = source.weaknesses.map((w) => ({ type: slug(w.damageType), value: w.value, exceptions: [] }));
  if (source.perception?.senses?.length) {
    system.perception.senses = source.perception.senses.map((s) => ({
      type: slug(s.name),
      ...(s.acuity ? { acuity: s.acuity } : {}),
      ...(Number.isInteger(s.range) ? { range: s.range } : {})
    }));
  }
  if (source.languages?.some((l) => l !== "none")) {
    // A language is a slug sf2e knows ("common"); anything with a space or a number in it ("telepathy 100 feet") is a way of
    // communicating, not a language, and goes in the free text beside them, which is where the shipped bestiaries put it.
    // ["none"] (the schema's way to say so) writes nothing: an empty language list is what sf2e shows as none.
    const words = source.languages.filter((l) => l !== "none");
    system.details.languages = {
      value: words.filter((l) => /^[a-z-]+$/i.test(l.trim())).map(slug),
      details: words.filter((l) => !/^[a-z-]+$/i.test(l.trim())).join(", ")
    };
  }
  if (source.alliance !== undefined) system.details.alliance = source.alliance;

  return { system, items };
}

const RARITIES = new Set(["uncommon", "rare", "unique"]);
const OTHER_SPEEDS = ["burrow", "climb", "fly", "swim"];

/** "Cold Iron" -> "cold-iron", "death effects" -> "death-effects": sf2e's trait and damage-type slugs. */
export function slug(text) {
  return String(text ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function strikeItem(strike, index) {
  const ranged = strike.strikeType === "ranged";
  const traits = [...(strike.traits ?? [])];
  if (!ranged && Number.isInteger(strike.reach) && !traits.some((t) => t.startsWith("reach"))) traits.push(`reach-${strike.reach}`);
  return {
    name: strike.name ?? `Strike ${index + 1}`,
    type: "melee",
    system: {
      action: "strike",
      bonus: { value: strike.attackBonus ?? 0 },
      damageRolls: Object.fromEntries(
        (strike.damage ?? []).map((d, i) => {
          const dice = d.dice ?? "";
          const bonus = typeof d.bonus === "number" ? (d.bonus >= 0 ? `+${d.bonus}` : `${d.bonus}`) : "";
          const formula = dice ? `${dice}${bonus}` : `${d.bonus ?? 0}`;
          return [`blankinh${index}${i}`, { damage: formula, damageType: d.damageType ?? "bludgeoning", ...(d.persistent ? { category: "persistent" } : {}) }];
        })
      ),
      range: ranged ? { increment: strike.rangeIncrement ?? null, max: strike.rangeMax ?? null } : null,
      traits: { value: traits },
      ...(strike.onHitEffects ? { description: { value: `<p>${strike.onHitEffects}</p>` } } : {})
    }
  };
}

/** combatStatblock actionCost -> sf2e's actionType and actions (counts from the shipped packs: action 1-3, reaction, free, passive). */
const ACTION_COST = {
  single: ["action", 1], double: ["action", 2], triple: ["action", 3], variable: ["action", 1],
  reaction: ["reaction", null], free: ["free", null], constant: ["passive", null], automatic: ["passive", null]
};

/**
 * "1/round", "once per day", "3/day", "once per 10 minutes" -> {max, per}; anything else -> null (it is then written into the
 * description instead, so it is never lost). `per` is one of CONFIG.PF2E.frequencies' keys (sf2e.mjs, "frequencies:").
 */
export function parseFrequency(text) {
  const m = /^\s*(once|twice|\d+)\s*(?:\/|per|times per|time per)\s*(turn|round|minute|10 minutes|hour|day|week|month|year)\s*$/i.exec(String(text ?? ""));
  if (!m) return null;
  const max = m[1].toLowerCase() === "once" ? 1 : m[1].toLowerCase() === "twice" ? 2 : Number(m[1]);
  const per = { turn: "turn", round: "round", minute: "PT1M", "10 minutes": "PT10M", hour: "PT1H", day: "day", week: "P1W", month: "P1M", year: "P1Y" }[m[2].toLowerCase()];
  return { max, per };
}

function abilityItem(ability) {
  const [actionType, actions] = ACTION_COST[ability.actionCost] ?? ["passive", null];
  const frequency = ability.frequency ? parseFrequency(ability.frequency) : null;
  const parts = [];
  if (ability.frequency && !frequency) parts.push(`<p><strong>Frequency</strong> ${ability.frequency}</p>`);
  if (ability.trigger) parts.push(`<p><strong>Trigger</strong> ${ability.trigger}</p>`);
  if (ability.requirements) parts.push(`<p><strong>Requirements</strong> ${ability.requirements}</p>`);
  if (parts.length && ability.effectText) parts.push("<hr />");
  if (ability.effectText) parts.push(ability.trigger || ability.requirements ? `<p><strong>Effect</strong> ${ability.effectText}</p>` : `<p>${ability.effectText}</p>`);
  const traits = [...(ability.traits ?? [])];
  return {
    name: ability.name,
    type: "action",
    system: {
      actionType: { value: actionType },
      actions: { value: actions },
      category: ability.category ?? (actionType === "passive" || actionType === "reaction" ? "defensive" : "offensive"),
      description: { value: parts.join("") },
      traits: { value: traits },
      ...(frequency ? { frequency } : {}),
      // an aura is a real rule element in the shipped packs ({key: "Aura", radius, traits}): the token then draws it
      ...(traits.includes("aura") && Number.isInteger(ability.range) ? { rules: [{ key: "Aura", radius: ability.range, traits: traits.filter((t) => t !== "aura"), effects: [] }] } : {})
    }
  };
}

function loreItem(lore) {
  return {
    name: /lore$/i.test(lore.name) ? lore.name : `${lore.name} Lore`,
    type: "lore",
    system: { mod: { value: lore.proficiency?.modifier ?? 0 }, proficient: { value: 0 } }
  };
}
