/**
 * Kurose's own backgrounds (D150; E0's Rule · The adventure's own backgrounds, reviews/plot-2.0/scenes/E0.md): from a
 * data/backgrounds/<id>.json file to a real sf2e background Item, and to the entry the induction terminal lists.
 *
 * The Item is shaped exactly as sf2e's own (its 154 in gamesystems/sf2e/packs/backgrounds, e.g. Absalom Local):
 * `system.boosts` as {0: {value: [two]}, 1: {value: [all six]}}, `system.trainedSkills` {value: [skill], lore: [Lore]}, the
 * feat granted by UUID in `system.items`, the rules text in `system.description.value` with an @UUID link to the feat, and
 * `system.slug` the id. The world sync makes one world Item per file (foundry/backgrounds.mjs), and the terminal embeds it
 * as it embeds an sf2e one. The GM's payoff (`payoff`, `paysIn`) is never written into the Item: a player can open it.
 *
 * Pure: no Foundry.
 */

export const MODULE_ID = "blank-inheritance";
export const ATTRIBUTES = Object.freeze(["str", "dex", "con", "int", "wis", "cha"]);
const ATTRIBUTE_NAMES = Object.freeze({ str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma" });
const SKILL_NAMES = Object.freeze({
  acrobatics: "Acrobatics", arcana: "Arcana", athletics: "Athletics", computers: "Computers", crafting: "Crafting", deception: "Deception",
  diplomacy: "Diplomacy", intimidation: "Intimidation", medicine: "Medicine", nature: "Nature", occultism: "Occultism", performance: "Performance",
  piloting: "Piloting", religion: "Religion", society: "Society", stealth: "Stealth", survival: "Survival", thievery: "Thievery"
});

export const BACKGROUND_DATA_DIR = "data/campaign/backgrounds";
export const BACKGROUND_IMG = "systems/sf2e/icons/default-icons/background.svg";
const FEAT_IMG = "systems/sf2e/icons/default-icons/feats-sf2e.webp";
/** What the world sync flags each Item with: its source, so the terminal finds it, and kind, so nothing else mistakes it. */
export const BACKGROUND_KIND = "kurose-background";
export const backgroundSourceId = (id) => `background:${id}`;
/** The seed of a background Item's deterministic id, and of the world folder that holds them. */
export const backgroundItemSeed = (id) => `kurose-background-${id}`;
export const BACKGROUND_FOLDER = Object.freeze({ seed: "kurose-backgrounds-folder", name: "Kurose's own backgrounds" });

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Everything wrong with a background file, as a list (an empty list means it builds). */
export function backgroundProblems(spec) {
  const out = [];
  if (!spec || typeof spec !== "object") return ["not a background"];
  if (!/^[a-z0-9][a-z0-9-]*$/.test(spec.id ?? "")) out.push(`id "${spec.id}" is not a slug`);
  if (!spec.name) out.push("no name");
  if (!Array.isArray(spec.boosts) || spec.boosts.length !== 2 || spec.boosts.some((a) => !ATTRIBUTES.includes(a)) || spec.boosts[0] === spec.boosts[1]) out.push("boosts must be two different attributes");
  if (!SKILL_NAMES[spec.skill]) out.push(`skill "${spec.skill}" is not an sf2e skill`);
  if (!/ Lore$/.test(spec.lore ?? "")) out.push(`lore "${spec.lore}" is not a Lore skill's name`);
  if (!/^Compendium\.sf2e\.feats\.Item\.[A-Za-z0-9]{16}$/.test(spec.feat?.uuid ?? "") || !spec.feat?.name) out.push("feat needs a name and an sf2e feat UUID");
  if (!spec.who || !spec.knows) out.push("who and knows are what the player reads: both are needed");
  return out;
}

/** The rules text, as sf2e words a background's (Absalom Local's, for one), with who they are first and what they know last. */
export function backgroundDescriptionHtml(spec) {
  const [a, b] = spec.boosts;
  const featLink = `@UUID[${spec.feat.uuid}]{${esc(spec.feat.name)}}`;
  const featWith = spec.feat.skill ? ` (${esc(SKILL_NAMES[spec.feat.skill] ?? spec.feat.skill)})` : "";
  return [
    `<p>${esc(spec.who)}</p>`,
    `<p>Choose two attribute boosts. One must be to <strong>${ATTRIBUTE_NAMES[a]}</strong> or <strong>${ATTRIBUTE_NAMES[b]}</strong>, and one is a free attribute boost.</p>`,
    `<p>You're trained in the ${esc(SKILL_NAMES[spec.skill])} skill and the ${esc(spec.lore)} skill. You gain the ${featLink}${featWith} skill feat.</p>`,
    `<p><strong>What you know.</strong> ${esc(spec.knows)}</p>`,
    `<p><em>One of Kurose's own backgrounds.</em></p>`
  ].join("\n");
}

/** A stable five-character key for the feat's entry in system.items (sf2e uses five random characters; ours is derived). */
function grantKey(id) {
  let h = 0;
  for (const c of `${id}:feat`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const abc = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let out = "";
  for (let i = 0; i < 5; i++) { out += abc[h % abc.length]; h = Math.floor(h / abc.length) + i * 7919; }
  return out;
}

/** The world Item's data (without _id and folder, which the Foundry layer sets). */
export function backgroundItemData(spec, { sourceHash = null } = {}) {
  const problems = backgroundProblems(spec);
  if (problems.length) throw new Error(`background "${spec?.id}": ${problems.join("; ")}`);
  return {
    name: spec.name,
    type: "background",
    img: BACKGROUND_IMG,
    system: {
      boosts: { 0: { value: [...spec.boosts] }, 1: { value: [...ATTRIBUTES] } },
      description: { value: backgroundDescriptionHtml(spec) },
      items: { [grantKey(spec.id)]: { img: FEAT_IMG, level: 1, name: spec.feat.name, uuid: spec.feat.uuid } },
      publication: { license: "ORC", remaster: true, title: "Blank Inheritance" },
      rules: [],
      trainedSkills: { lore: [spec.lore], value: [spec.skill] },
      traits: { rarity: spec.rarity ?? "common", value: [] },
      slug: spec.id
    },
    // the terminal's list entry rides on the Item: a player's client cannot browse the module's files, but can read this Item
    flags: { [MODULE_ID]: { sourceId: backgroundSourceId(spec.id), sourceHash, kind: BACKGROUND_KIND, catalogue: backgroundCatalogueEntry(spec) } }
  };
}

/**
 * The entry the terminal lists, in background-catalogue.json's own shape, marked `kurose` so it is offered first and highlighted,
 * and looked up as a world Item instead of in sf2e's compendium.
 */
export function backgroundCatalogueEntry(spec) {
  const [a, b] = spec.boosts;
  return {
    id: spec.id,
    name: spec.name,
    rarity: spec.rarity ?? "common",
    kurose: true,
    boosts: [[a, b], [...ATTRIBUTES]],
    trainedSkills: [spec.skill],
    loreSkills: [spec.lore],
    feat: spec.feat.skill ? `${spec.feat.name} (${SKILL_NAMES[spec.feat.skill] ?? spec.feat.skill})` : spec.feat.name,
    // the skill the feat is taken with, so the terminal can answer its question at creation (core/background-feat.mjs)
    featSkill: spec.feat.skill ?? null,
    description: `${spec.who} Choose two attribute boosts. One must be to ${ATTRIBUTE_NAMES[a]} or ${ATTRIBUTE_NAMES[b]}, and one is a free attribute boost. You're trained in the ${SKILL_NAMES[spec.skill]} skill and the ${spec.lore} skill. You gain the ${spec.feat.name} skill feat. What you know: ${spec.knows}`
  };
}

/** Kurose's own first, in the order given, then the rest: the terminal's list (D150, "ours highlighted"). */
export function withKuroseFirst(kurose = [], others = []) {
  const ids = new Set(kurose.map((b) => b.id));
  return [...kurose, ...others.filter((b) => !ids.has(b.id))];
}
