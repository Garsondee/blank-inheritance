/**
 * The improv kit's pure half (design/improv-kit.md; D121): a scene from an unused backdrop, someone to bring on, and the
 * shapes the Foundry half (foundry/improv-kit.mjs) turns into documents. No Foundry, no file system.
 */

import { buildStatblock } from "./npc-generator/statblock.mjs";
import { slugify } from "./book/parse.mjs";

export const MODULE_PATH = "modules/blank-inheritance";
export const backdropSrc = (id) => `${MODULE_PATH}/assets/backdrops/${id}.webp`;
export const backdropThumb = (id) => `${MODULE_PATH}/assets/backdrops/${id}-thumb.webp`;
export const portraitSrc = (id) => `${MODULE_PATH}/assets/people/${id}.webp`;
export const portraitThumb = (id) => `${MODULE_PATH}/assets/people/${id}-thumb.webp`;

/**
 * The backdrops still free, by category, for the picker: `[{ id, label, items: [{ id, label, thumb }] }]`. A backdrop is
 * spent when the catalogue says so (`used`) or a page made at the table took it (`spent`, a set of ids).
 */
export function backdropShelf(catalogue, spent = new Set()) {
  const free = (catalogue?.backdrops ?? []).filter((b) => !b.used && !spent.has(b.id));
  return (catalogue?.categories ?? []).map((c) => ({
    id: c.id,
    label: c.label,
    items: free.filter((b) => b.category === c.id).map((b) => ({ id: b.id, label: b.label, thumb: backdropThumb(b.id) }))
  })).filter((c) => c.items.length);
}

/**
 * The Stagecraft stage a backdrop becomes: the standard stage every new scene starts from (a level floor across the lower
 * part of the painting, one soft key light, nothing in the way), which the GM can shape on the stage itself. `size` is the
 * staged picture's [width, height]; `skin` the adventure's (stages.json's `skin`).
 */
export function standardStage({ src, size = [1920, 960], skin = "brass" }) {
  return {
    painting: { src, size: [Math.round(size[0]), Math.round(size[1])] },
    rig: { horizon: 0.6, floorFront: 0.98, depth: 1.1, vanish: 0.5, lift: 250 },
    cardScale: 0.93,
    ambient: 1.6,
    focus: [0.5, 0.86],
    lights: [{ id: "key", at: [0.5, 0.18], below: 0.9, colour: [255, 226, 190], intensity: 0.8, flicker: 0.01, pool: 420 }],
    occluders: [],
    zones: [],
    marks: [],
    skin
  };
}

/** The flags a scene made at the table carries: whose page it is (the Book finds it by `briefRef`) and its stage. */
export function improvSceneFlags({ pageId, backdropId, stage }) {
  return {
    "blank-inheritance": { briefRef: pageId, sourceId: `improv-${pageId}`, kind: "improvised", backdropId },
    stagecraft: { stage }
  };
}

/** The levels offered for someone made at the table: the party's level, one below, and up to three above (never below -1). */
export function levelChoices(partyLevel) {
  const p = Number.isInteger(partyLevel) ? partyLevel : 1;
  return [p - 1, p, p + 1, p + 2, p + 3].filter((l) => l >= -1).map((l) => ({ level: l, label: l === p ? `${l} (the party's)` : String(l) }));
}

/**
 * Someone made at the table, as the NPC document the actor builder takes (core/generators/npc.mjs#buildNpcActorData):
 * a stat block from GM Core's own numbers for the archetype at the level. `deps`: { tables, archetypes }.
 */
export function madePerson({ name, is = "", archetype, level, at }, deps) {
  const who = String(name ?? "").replace(/\s+/g, " ").trim();
  if (!who) throw new Error("someone made at the table needs a name");
  const stamp = String(at ?? "").replace(/[-:.TZ]/g, "").slice(0, 14);
  if (!/^\d{14}$/.test(stamp)) throw new Error(`the time it was made is needed (got ${JSON.stringify(at)})`);
  const statblock = buildStatblock({ archetype, level: Number(level) }, deps);
  return {
    id: `improv-npc-${slugify(who).slice(0, 24) || "someone"}-${stamp}`,
    type: "npc",
    name: who,
    role: String(is ?? "").trim() || null,
    statblock,
    madeAtTheTable: { archetype, level: Number(level), at }
  };
}

/**
 * The compendium's creatures and NPCs, filtered for a search: `entries` are `{ uuid, name, level, traits, pack }` (from
 * the packs' indexes); `query` matches the name or a trait; `min`/`max` the level range. Nearest the party's level first.
 */
export function compendiumMatches(entries, { query = "", min = -1, max = 25, party = 1, limit = 40 } = {}) {
  const q = String(query ?? "").trim().toLowerCase();
  return entries
    .filter((e) => Number.isFinite(e.level) && e.level >= min && e.level <= max)
    .filter((e) => !q || e.name.toLowerCase().includes(q) || (e.traits ?? []).some((t) => String(t).toLowerCase() === q))
    .sort((a, b) => Math.abs(a.level - party) - Math.abs(b.level - party) || a.level - b.level || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** The stage descriptor for someone brought on (foundry/stage.mjs#summonToStage). */
export const stageDescriptorFor = (actor) => ({ id: actor.id, name: actor.name, img: actor.img, actorId: actor.id, nameOnArrival: true });
