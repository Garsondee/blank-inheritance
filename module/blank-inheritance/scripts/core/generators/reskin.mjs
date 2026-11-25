import { buildCombatStatblockSystemData } from "./combat-statblock.mjs";
import { stampSf2eSchema } from "./sf2e-schema.mjs";

/**
 * A reskin: a creature from a Paizo compendium (sf2e's own, or pf2e's, which shares its data model) with its numbers kept and its
 * words changed to fit the story (the NPC Agent, design/npc-agent.md; Ingram 2026-11-22: "the same or similar statblocks but changed
 * wording to make them fit the requirements").
 *
 * The base is the compendium Actor as stored (system + embedded items, read from the pack by tools/npc-agent/compendium.mjs), so
 * everything Paizo wrote survives: rule elements, spells, auras, attack effects. What changes is only what the reskin names:
 *   name, adjustment ("elite" | "weak": sf2e's own field system.attributes.adjustment, whose +2/-2 and hit points sf2e applies
 *   itself, sf2e.mjs NPCPF2e#prepareDerivedData and getHpAdjustment), traits added or removed, size, the GM's notes, items dropped,
 *   items renamed, words replaced throughout the item texts ("goblin" -> "dock rat"), and abilities, strikes or Lore added in the
 *   same shapes a made creature uses.
 *
 * Pure: no Foundry globals, no file reads. Images that point into another system (systems/pf2e/...) are swapped for the matching
 * path in sf2e when the caller says that file exists (`hasSf2eFile`), else for sf2e's default icon of the kind, so nothing breaks.
 */

const DEFAULT_ICONS = {
  actor: "systems/sf2e/icons/default-icons/npc.svg",
  hazard: "systems/sf2e/icons/default-icons/hazard.svg",
  melee: "systems/sf2e/icons/default-icons/melee.svg",
  action: "systems/sf2e/icons/actions/Passive.webp",
  lore: "systems/sf2e/icons/default-icons/lore.svg",
  spellcastingEntry: "systems/sf2e/icons/default-icons/spellcastingEntry.svg"
};

const clone = (o) => JSON.parse(JSON.stringify(o));
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Replace whole words, keeping a leading capital ("Goblin" -> "Dock rat" when the rule is goblin -> dock rat). */
/**
 * A skill set to a new modifier, with its special cases moved by the same amount (2026-11-25): the Gadgeteer's "+20 when Crafting
 * gadgets" is +4 over its Crafting +16, and stays +4 over it at any level. Left behind, Evangeline's sheet read "Crafting +28 (+20
 * when Crafting machines)", a special case lower than the skill.
 */
export function withSkillBase(skill, base) {
  const delta = Number.isInteger(skill?.base) ? base - skill.base : 0;
  const out = { ...(skill ?? {}), base };
  if (Array.isArray(skill?.special)) out.special = skill.special.map((sp) => (Number.isInteger(sp?.base) ? { ...sp, base: sp.base + delta } : { ...sp }));
  return out;
}

export function replaceWords(text, replacements = {}) {
  let out = String(text ?? "");
  for (const [from, to] of Object.entries(replacements)) {
    out = out.replace(new RegExp(`\\b${escape(from)}\\b`, "gi"), (m) => (m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase() ? to[0].toUpperCase() + to.slice(1) : to));
  }
  return out;
}

function swapImage(path, kind, hasSf2eFile) {
  if (!path || !/^systems\/(?!sf2e\/)[^/]+\//.test(path)) return path;
  const sf2ePath = path.replace(/^systems\/[^/]+\//, "systems/sf2e/");
  return hasSf2eFile?.(sf2ePath) ? sf2ePath : DEFAULT_ICONS[kind] ?? DEFAULT_ICONS.actor;
}

/**
 * A link into another system's compendium cannot resolve in an sf2e world. `relink(uuid, label)` (the caller's: the agent maps by
 * name onto sf2e's own conditions, spells, actions and ability glossary) gives the sf2e uuid, or null, and then the link becomes its
 * own label as plain text, so the reader still sees the word.
 */
export function relinkText(text, relink = null) {
  return String(text ?? "").replace(/@UUID\[(Compendium\.([^.\]]+)\.[^\]]+)\](\{([^}]*)\})?/g, (whole, uuid, pkg, braces, label) => {
    if (pkg === "sf2e") return whole;
    const name = label ?? uuid.split(".").pop();
    const to = relink?.(uuid, label ?? null) ?? null;
    return to ? `@UUID[${to}]{${name}}` : label ?? whole;
  });
}

/** Every string inside an item's system that is prose (descriptions, GM text), with the replacements and the relinking applied. */
function replaceInProse(value, replacements, relink, key = "") {
  if (typeof value === "string") return /description|value|gm|details|notes|blurb/i.test(key) ? relinkText(replaceWords(value, replacements), relink) : value;
  if (Array.isArray(value)) return value.map((v) => replaceInProse(v, replacements, relink, key));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceInProse(v, replacements, relink, k === "value" ? key : k)]));
  return value;
}

/**
 * @param base  the compendium Actor: { name, type, img?, system, items: [...] }
 * @param reskin  { name, adjustment?, traits?: { add?, remove? }, size?, notes?: { blurb?, publicNotes?, privateNotes? },
 *                  drop?: [item name], rename?: { old item name: new }, replace?: { word: word }, add?: { abilities?, strikes?, lore? },
 *                  from? (the compendium uuid, recorded in a flag) }
 * @param options  { hasSf2eFile?, relink? (see relinkText) }
 * @returns { name, type, img, system, items, flags } ready for the caller to give an _id and a prototype token
 */
export function applyReskin(base, reskin, { hasSf2eFile = null, relink = null } = {}) {
  if (!base?.system || !Array.isArray(base.items)) throw new Error("a reskin needs the compendium Actor with its items (system and items)");
  if (!reskin?.name) throw new Error("a reskin needs a new name");
  if (!["npc", "hazard"].includes(base.type)) throw new Error(`only an npc or a hazard can be reskinned, not a "${base.type}"`);
  const system = clone(base.system);
  const replace = reskin.replace ?? {};
  const SIZES = { tiny: "tiny", small: "sm", medium: "med", large: "lg", huge: "huge", gargantuan: "grg" };
  const sourceItems = clone(base.items);

  // `rebased` (2026-11-25): the creature moved to another level with every statistic kept in its band, as plain numbers that the
  // NPC Agent worked out from GM Core's tables (tools/npc-agent/agent.mjs#rebasedNumbers, from the recipe's `rebase`). Applied
  // first, so that an adjustment, and every number the recipe sets after this, stand on the new level.
  if (reskin.rebased) {
    if (base.type !== "npc") throw new Error("only a creature can be rebased to another level");
    const r = reskin.rebased;
    system.details ??= {};
    system.details.level = { ...(system.details.level ?? {}), value: r.level };
    if (Number.isInteger(r.ac)) system.attributes.ac = { ...(system.attributes.ac ?? {}), value: r.ac };
    if (Number.isInteger(r.hp)) system.attributes.hp = { ...(system.attributes.hp ?? {}), value: r.hp, max: r.hp };
    if (Number.isInteger(r.perception)) system.perception = { ...(system.perception ?? {}), mod: r.perception };
    for (const [k, v] of Object.entries(r.saves ?? {})) if (Number.isInteger(v) && system.saves?.[k]) system.saves[k] = { ...system.saves[k], value: v };
    for (const [k, v] of Object.entries(r.skills ?? {})) if (Number.isInteger(v) && system.skills?.[k]) system.skills[k] = withSkillBase(system.skills[k], v);
    for (const item of sourceItems) {
      if (item.type === "lore" && Number.isInteger(r.lore?.[item.name])) item.system.mod = { ...(item.system.mod ?? {}), value: r.lore[item.name] };
      const strike = item.type === "melee" ? r.strikes?.[item._id ?? item.name] : null;
      if (strike && Number.isInteger(strike.bonus)) item.system.bonus = { ...(item.system.bonus ?? {}), value: strike.bonus };
      if (strike?.damage) {
        const [first] = Object.keys(item.system.damageRolls ?? {});
        if (first) item.system.damageRolls[first] = { ...item.system.damageRolls[first], damage: strike.damage };
      }
    }
  }

  if (reskin.adjustment !== undefined) {
    if (base.type !== "npc") throw new Error("only a creature takes an elite or weak adjustment");
    if (![null, "elite", "weak"].includes(reskin.adjustment)) throw new Error(`an adjustment is "elite", "weak" or null, not "${reskin.adjustment}"`);
    system.attributes.adjustment = reskin.adjustment;
    // the current HP moves with the maximum, as sf2e moves it when a GM switches the adjustment on (sf2e.mjs about line 33108),
    // so an elite reskin does not start the scene hurt (found on Mayor Okabe, 2026-11-23: 50 of 65)
    const hp = system.attributes?.hp;
    const delta = hpAdjustment(Number(system.details?.level?.value ?? 0), reskin.adjustment);
    if (hp && Number.isInteger(hp.value) && delta) hp.value = Math.max(1, hp.value + delta);
  }
  // `languages`, `speeds`, `senses` (2026-11-23): a person's own people, where the borrowed NPC's differ (an athamaru swims and
  // speaks Thalassic; an orc sees in the dark). Looked up in PF2E's own ancestry data, as for a person made from bands.
  if (reskin.languages) {
    system.details ??= {};
    system.details.languages = { ...(system.details.languages ?? {}), value: [...reskin.languages] };
  }
  // `languageDetails` (2026-11-25): a tongue sf2e has no language for (Minkaian, Iruxi), written in the languages' own free-text
  // field, which the sheet shows beside the list, rather than a key sf2e does not know
  if (reskin.languageDetails !== undefined) {
    if (typeof reskin.languageDetails !== "string") throw new Error(`languageDetails is text, not ${JSON.stringify(reskin.languageDetails)}`);
    system.details ??= {};
    system.details.languages = { ...(system.details.languages ?? {}), details: reskin.languageDetails };
  }
  if (reskin.speeds) {
    const { land, ...others } = reskin.speeds;
    system.attributes ??= {};
    const speed = { ...(system.attributes.speed ?? {}) };
    if (Number.isInteger(land)) speed.value = land;
    const kept = (speed.otherSpeeds ?? []).filter((s) => !(s.type in others));
    speed.otherSpeeds = [...kept, ...Object.entries(others).map(([type, value]) => ({ type, value }))];
    system.attributes.speed = speed;
  }
  if (reskin.senses) {
    system.perception ??= {};
    const have = system.perception.senses ?? [];
    const add = reskin.senses.filter((s) => !have.some((h) => h.type === s.type)).map((s) => ({ ...s }));
    system.perception.senses = [...have, ...add];
  }
  // `immunities` (2026-11-24): what this person's people are immune to, where the borrowed NPC is not (a skeleton doctor is
  // immune to poison and disease); a resistance to the same thing goes, since an immunity covers it. Types as in PF2E's own
  // undead (Monster Core's skeletons): death-effects, disease, paralyzed, poison, unconscious, bleed.
  if (reskin.immunities) {
    system.attributes ??= {};
    const types = new Set(reskin.immunities);
    const have = system.attributes.immunities ?? [];
    system.attributes.immunities = [...have, ...[...types].filter((t) => !have.some((h) => h.type === t)).map((type) => ({ type, exceptions: [] }))];
    if (Array.isArray(system.attributes.resistances)) system.attributes.resistances = system.attributes.resistances.filter((r) => !types.has(r.type));
  }
  // `allSaves` (2026-11-24): the note sf2e prints under the saves ("+2 status vs. poison and disease"), rewritten or, with "",
  // cleared, where it no longer holds (an immunity covers it, or the ability behind it was dropped).
  if (reskin.allSaves !== undefined) {
    if (typeof reskin.allSaves !== "string") throw new Error(`allSaves is text ("" clears it), not ${JSON.stringify(reskin.allSaves)}`);
    system.attributes ??= {};
    system.attributes.allSaves = { ...(system.attributes.allSaves ?? {}), value: reskin.allSaves };
  }
  // `perception` (2026-11-23): a borrowed NPC's Perception modifier set to fit who this person is (a hall-keeper is sharp-eyed)
  if (reskin.perception !== undefined) {
    if (!Number.isInteger(reskin.perception)) throw new Error(`perception is a whole number, not ${JSON.stringify(reskin.perception)}`);
    system.perception = { ...(system.perception ?? {}), mod: reskin.perception };
  }
  // A total printed beside Perception ("(+17 to Sense Motive)", from a +7 item) moves with it, rebased or set (Mr. Pell, 2026-11-25),
  // and by the elite or weak adjustment too: sf2e moves the modifier by 2 when it prepares the sheet, never this text (Mr. Ibuki
  // printed +13 for a true +15, Sergeant Banba +9 for +7; the Boss, 25 November)
  {
    const from = base.system.perception?.mod, to = system.perception?.mod;
    const adjust = system.attributes?.adjustment === "elite" ? 2 : system.attributes?.adjustment === "weak" ? -2 : 0;
    const shift = Number.isInteger(from) && Number.isInteger(to) ? to - from + adjust : 0;
    if (shift && typeof system.perception.details === "string") {
      system.perception.details = system.perception.details.replace(/\(([+-])(\d+) to /g, (m, sign, n) => {
        const v = (sign === "-" ? -1 : 1) * Number(n) + shift;
        return `(${v < 0 ? "-" : "+"}${Math.abs(v)} to `;
      });
    }
  }
  // `saves` (2026-11-25): a save set to fit who this person is, where a ruling gives one (Evangeline's Will, "nothing that shows")
  if (reskin.saves) {
    for (const [k, v] of Object.entries(reskin.saves)) {
      if (!["fortitude", "reflex", "will"].includes(k)) throw new Error(`saves are fortitude, reflex and will, not "${k}"`);
      if (!Number.isInteger(v)) throw new Error(`saves.${k} is a whole number, not ${JSON.stringify(v)}`);
      system.saves ??= {};
      system.saves[k] = { ...(system.saves[k] ?? {}), value: v };
    }
  }
  if (reskin.traits) {
    const drop = new Set(reskin.traits.remove ?? []);
    system.traits.value = [...new Set([...(system.traits.value ?? []).filter((t) => !drop.has(t)), ...(reskin.traits.add ?? [])])];
  }
  if (reskin.size) system.traits.size = { value: SIZES[reskin.size] ?? reskin.size };
  // `skills` (2026-11-23): fit a borrowed NPC to who this person is: a number sets that skill's modifier, null removes it (an old
  // chemist has no use for a burglar's Acrobatics, and wants Crafting). Lore stays an item (`rename`, or `add.lore`).
  if (reskin.skills) {
    system.skills ??= {};
    for (const [skill, mod] of Object.entries(reskin.skills)) {
      if (mod === null) delete system.skills[skill];
      else if (Number.isInteger(mod)) system.skills[skill] = withSkillBase(system.skills[skill] ?? {}, mod);
      else throw new Error(`skills.${skill} is a whole number or null, not ${JSON.stringify(mod)}`);
    }
  }
  // a skill's special case is read on the sheet too ("+20 when Crafting gadgets"), so its label takes the replacements
  for (const skill of Object.values(system.skills ?? {})) {
    for (const special of Array.isArray(skill?.special) ? skill.special : []) {
      if (typeof special.label === "string") special.label = replaceWords(special.label, replace);
    }
  }
  // the words of the creature itself: its notes, rewritten or kept with the replacements applied
  const details = system.details ?? {};
  for (const k of ["blurb", "publicNotes", "privateNotes", "description"]) {
    if (k in details && typeof details[k] === "string") details[k] = relinkText(replaceWords(details[k], replace), relink);
  }
  for (const [k, v] of Object.entries(reskin.notes ?? {})) details[k] = v;
  if (base.type === "hazard") {
    for (const k of ["disable", "routine", "reset"]) if (typeof details[k] === "string") details[k] = relinkText(replaceWords(details[k], replace), relink);
  }

  const dropItems = new Set(reskin.drop ?? []);
  const missing = [...dropItems, ...Object.keys(reskin.rename ?? {})].filter((n) => !base.items.some((i) => i.name === n));
  if (missing.length) throw new Error(`the base has no item called ${missing.map((m) => `"${m}"`).join(", ")} (its items: ${base.items.map((i) => i.name).join(", ")})`);

  const items = sourceItems.filter((i) => !dropItems.has(i.name)).map((item) => {
    const copy = clone(item);
    delete copy._stats;
    delete copy.folder;
    delete copy.ownership;
    if (reskin.rename?.[item.name]) copy.name = reskin.rename[item.name];
    else copy.name = replaceWords(copy.name, replace);
    copy.system = replaceInProse(copy.system, replace, relink);
    // `unautomate` (2026-11-23): an ability whose automation points at a pf2e effect sf2e has no copy of (NPC Core's Air of
    // Authority) keeps its aura and its words, which state the rule, and loses only the foreign effect; the GM applies it by hand
    if ((reskin.unautomate ?? []).includes(item.name) && Array.isArray(copy.system.rules)) {
      copy.system.rules = copy.system.rules.map((rule) => {
        if (!Array.isArray(rule?.effects)) return rule;
        const { effects, ...rest } = rule;
        return rest;
      });
    }
    copy.img = swapImage(copy.img, copy.type, hasSf2eFile);
    return copy;
  });

  const added = buildCombatStatblockSystemData({ abilities: reskin.add?.abilities, strikes: reskin.add?.strikes, skills: { lore: reskin.add?.lore ?? [] } }).items;

  return {
    name: reskin.name,
    type: base.type,
    img: swapImage(base.img ?? DEFAULT_ICONS[base.type === "hazard" ? "hazard" : "actor"], base.type === "hazard" ? "hazard" : "actor", hasSf2eFile),
    system,
    items: [...items, ...added],
    flags: { "blank-inheritance": { reskinOf: reskin.from ?? null } }
  };
}

/** What in a reskinned Actor still points into another system: links left in rules, unmendable links, foreign images. */
export function foreignReferences(actor) {
  const found = new Set();
  const walk = (v, where) => {
    if (typeof v === "string") { for (const m of v.matchAll(/Compendium\.(?!sf2e\.)([^.\s\]"]+)\.[^\s\]"}]+/g)) found.add(`${where}: ${m[0]}`); if (/^systems\/(?!sf2e\/)/.test(v)) found.add(`${where}: ${v}`); return; }
    if (Array.isArray(v)) return v.forEach((x) => walk(x, where));
    if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (k !== "flags" && k !== "_stats") walk(x, where);
  };
  walk({ img: actor.img, system: actor.system }, actor.name);
  for (const i of actor.items ?? []) walk(i, i.name);
  return [...found];
}

/** The level sf2e shows for an adjusted creature (sf2e.mjs NPCPF2e#prepareBaseData, about line 34754). */
export function adjustedLevel(base, adjustment) {
  if (adjustment === "elite") return base < 1 ? base + 2 : base + 1;
  if (adjustment === "weak") return base === 1 ? base - 2 : base - 1;
  return base;
}

/**
 * A reskin file (data/creatures or data/hazards, with `base` and `recipe`, made by tools/npc-agent/agent.mjs) -> Actor data, with
 * the NPC Agent's token policy and the staged art, as every other generator gives.
 */
export async function buildReskinActorData(entity, { tokenImage = null, portraitImage = null, hasSf2eFile = null, relink = null } = {}) {
  const { deriveFoundryId } = await import("../ids.mjs");
  const { buildPrototypeToken } = await import("./prototype-token.mjs");
  const data = applyReskin(entity.base, { ...entity.recipe, name: entity.name, from: entity.source?.uuid ?? null }, { hasSf2eFile, relink });
  const kind = entity.base.type === "hazard" ? "hazard" : "creature";
  return stampSf2eSchema({
    _id: await deriveFoundryId(entity.id),
    ...data,
    ...(portraitImage ? { img: portraitImage } : {}),
    prototypeToken: buildPrototypeToken(kind, { ...entity, traits: data.system.traits?.value ?? [] }, { tokenImage })
  });
}

/** sf2e's own getHpAdjustment (gamesystems/sf2e/sf2e.mjs, function getHpAdjustment): what elite adds and weak takes, by level. */
export function hpAdjustment(level, adjustment) {
  if (adjustment === "elite") return level >= 20 ? 30 : level >= 5 ? 20 : level >= 2 ? 15 : 10;
  if (adjustment === "weak") return level >= 21 ? -30 : level >= 6 ? -20 : level >= 3 ? -15 : level >= 1 ? -10 : 0;
  return 0;
}
