/**
 * The improv kit, the Foundry half (design/improv-kit.md; D121; the rules are core/improv-kit.mjs and core/trackers.mjs):
 *
 *   - a scene from an unused backdrop: a Foundry Scene in a "Made at the table" folder, its picture the backdrop, drawn by
 *     Stagecraft with the standard stage, and found by the GM Book through its page (`briefRef`);
 *   - someone to bring on: made from GM Core's numbers with a portrait from the unused library, or brought in from SF2E's
 *     own compendium, then put on the stage of the scene the table is on;
 *   - trackers: one world setting the GM writes and every client reads, drawn as a strip on every screen.
 *
 * Everything that writes is GM-only; a player's client only draws the trackers.
 */

import { buildStageSceneData } from "../core/generators/stage-scene.mjs";
import { buildNpcActorData } from "../core/generators/npc.mjs";
import { backdropShelf, backdropSrc, compendiumMatches, improvSceneFlags, levelChoices, madePerson, portraitSrc, portraitThumb, stageDescriptorFor, standardStage } from "../core/improv-kit.mjs";
import { emptyTrackers, normalizeTrackers, trackerView, TRACKER_KINDS } from "../core/trackers.mjs";
import { fetchModuleJson } from "./io.mjs";
import { improvState, loadImprov } from "./book-improvise.mjs";

const MODULE_ID = "blank-inheritance";
const FOLDER = "Made at the table";
const CATALOGUE_PATH = "data/campaign/campaign/backdrops.json";
const SIZES_PATH = "assets/backdrops/sizes.json";
const PEOPLE_PATH = "assets/people/index.json";
const ARCHETYPES_PATH = "data/campaign/campaign/npc-archetypes.json";
const TABLES_PATH = "rules/creature-building-math.json";
const SETTING_TRACKERS = "trackers";

const once = new Map();
const cached = (key, load) => {
  if (!once.has(key)) once.set(key, load().catch((err) => { once.delete(key); throw err; }));
  return once.get(key);
};

async function folderFor(type) {
  const found = game.folders.find((f) => f.type === type && f.name === FOLDER && f.getFlag(MODULE_ID, "improv"));
  return found ?? Folder.create({ name: FOLDER, type, color: "#8a5c08", flags: { [MODULE_ID]: { improv: true } } });
}

/* ---------------------------------------------------------------- a scene from a backdrop */

/** The backdrops spent already: on a page made at the table, or on a scene made from one. */
export async function spentBackdrops() {
  await loadImprov().catch(() => null);
  const spent = new Set(improvState().records.map((r) => r.backdropId).filter(Boolean));
  for (const s of game.scenes ?? []) {
    const id = s.getFlag(MODULE_ID, "backdropId");
    if (id) spent.add(id);
  }
  return spent;
}

/** The free backdrops by category, for the picker. */
export async function backdropChoices() {
  const catalogue = await cached("catalogue", () => fetchModuleJson(CATALOGUE_PATH));
  return backdropShelf(catalogue, await spentBackdrops());
}

/** The label of a backdrop, for the sheet. */
export async function backdropLabel(id) {
  const catalogue = await cached("catalogue", () => fetchModuleJson(CATALOGUE_PATH));
  return catalogue.backdrops.find((b) => b.id === id)?.label ?? id;
}

/** Make the Foundry Scene for a page made at the table: the backdrop, the standard Stagecraft stage, its page's id. */
export async function makeBackdropScene({ pageId, title, backdropId }) {
  if (!game.user?.isGM) throw new Error("Only a GM can make a scene.");
  const sizes = await cached("sizes", () => fetchModuleJson(SIZES_PATH)).catch(() => ({}));
  const [width, height] = sizes[backdropId] ?? [1920, 1080];
  const src = backdropSrc(backdropId);
  const data = buildStageSceneData({ id: pageId, name: title }, foundry.utils.randomID(16), src, { width, height });
  const folder = await folderFor("Scene");
  return Scene.create({ ...data, folder: folder.id, navigation: false, flags: improvSceneFlags({ pageId, backdropId, stage: standardStage({ src, size: [width, height] }) }) }, { keepId: true });
}

/* ---------------------------------------------------------------- someone to bring on */

/** The portraits still free, by category, for making someone. */
export async function portraitChoices() {
  const lib = await cached("people", () => fetchModuleJson(PEOPLE_PATH)).catch(() => ({ categories: [], items: [] }));
  const used = new Set(game.actors.filter((a) => a.getFlag(MODULE_ID, "portraitId")).map((a) => a.getFlag(MODULE_ID, "portraitId")));
  return (lib.categories ?? []).map((c) => ({ ...c, items: lib.items.filter((i) => i.category === c.id && !used.has(i.id)).map((i) => ({ id: i.id, thumb: portraitThumb(i.id) })) })).filter((c) => c.items.length);
}

/** The NPC archetypes someone can be made from: `[{ id, label }]`. */
export async function archetypeChoices() {
  const doc = await cached("archetypes", () => fetchModuleJson(ARCHETYPES_PATH));
  return Object.entries(doc.archetypes ?? {}).map(([id, a]) => ({ id, label: a.label ?? a.name ?? id.replace(/-/g, " ") }));
}

export { levelChoices };

/** Make someone from GM Core's numbers, with a portrait, in the "Made at the table" folder. Returns the Actor. */
export async function makeSomeone({ name, is, archetype, level, portraitId }) {
  if (!game.user?.isGM) throw new Error("Only a GM can make someone.");
  const [doc, tables] = await Promise.all([cached("archetypes", () => fetchModuleJson(ARCHETYPES_PATH)), cached("tables", () => fetchModuleJson(TABLES_PATH))]);
  const source = madePerson({ name, is, archetype, level, at: new Date().toISOString() }, { tables, archetypes: doc.archetypes });
  const img = portraitId ? portraitSrc(portraitId) : null;
  const data = await buildNpcActorData(source, { portraitImage: img, tokenImage: img });
  const folder = await folderFor("Actor");
  return Actor.create({ ...data, folder: folder.id, flags: { ...(data.flags ?? {}), [MODULE_ID]: { madeAtTheTable: source.madeAtTheTable, role: source.role, portraitId: portraitId ?? null } } }, { keepId: true });
}

/** SF2E's own creatures and NPCs from every Actor compendium, as search entries (indexed once). */
export async function compendiumEntries() {
  return cached("compendium", async () => {
    const out = [];
    for (const pack of game.packs.filter((p) => p.documentName === "Actor")) {
      const index = await pack.getIndex({ fields: ["system.details.level.value", "system.traits.value", "type"] }).catch(() => null);
      for (const e of index ?? []) {
        if (e.type !== "npc") continue;
        const level = Number(e.system?.details?.level?.value);
        if (!Number.isFinite(level)) continue;
        out.push({ uuid: e.uuid ?? `Compendium.${pack.collection}.Actor.${e._id}`, name: e.name, level, traits: e.system?.traits?.value ?? [], pack: pack.metadata.label, img: e.img ?? null });
      }
    }
    return out;
  });
}

/** Search the compendium round the party's level. */
export async function searchCompendium({ query = "", min = null, max = null, party = 1 } = {}) {
  return compendiumMatches(await compendiumEntries(), { query, min: min ?? party - 2, max: max ?? party + 3, party });
}

/** Bring a compendium creature into the world (in the "Made at the table" folder). Returns the Actor. */
export async function bringFromCompendium(uuid) {
  if (!game.user?.isGM) throw new Error("Only a GM can bring someone in.");
  const doc = await fromUuid(uuid);
  if (!doc) throw new Error(`Nothing in the compendium at ${uuid}.`);
  const folder = await folderFor("Actor");
  const data = doc.toObject();
  delete data._id;
  return Actor.create({ ...data, folder: folder.id, flags: { ...(data.flags ?? {}), [MODULE_ID]: { ...(data.flags?.[MODULE_ID] ?? {}), fromCompendium: uuid } } });
}

/** Put someone on the stage of the scene the table is on. */
export async function bringOn(actor) {
  const scene = game.scenes.active ?? canvas?.scene;
  if (!scene) throw new Error("No scene is showing.");
  const { summonToStage } = await import("./stage.mjs");
  return summonToStage(scene, stageDescriptorFor(actor));
}

/* ---------------------------------------------------------------- trackers */

export function registerTrackerSettings() {
  game.settings.register(MODULE_ID, SETTING_TRACKERS, {
    scope: "world",
    config: false,
    type: Object,
    default: emptyTrackers(),
    onChange: () => drawTrackers()
  });
}

export function trackerState() {
  try {
    return normalizeTrackers(game.settings.get(MODULE_ID, SETTING_TRACKERS));
  } catch {
    return emptyTrackers();
  }
}

let writing = Promise.resolve();
/** Change the trackers by a pure step (core/trackers.mjs), one write at a time. GM only. */
export function updateTrackers(step) {
  const run = writing.then(async () => {
    if (!game.user?.isGM) return trackerState();
    const next = step(trackerState());
    await game.settings.set(MODULE_ID, SETTING_TRACKERS, next);
    return next;
  });
  writing = run.catch(() => {});
  return run;
}

export { TRACKER_KINDS };

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** The strip every screen shows: each tracker the GM has running, as the table sees it. */
export function trackerStripHtml(list) {
  return list.filter((t) => !t.ended).map((t) => {
    const v = trackerView(t);
    let body = "";
    if (v.kind === "chase") {
      body = `<ol class="bi-trk__road">${v.obstacles.map((o, i) => `<li class="${o.cleared ? "is-cleared" : ""} ${o.current ? "is-current" : ""}" title="${esc(o.name)}: ${o.have} of ${o.need}">${i === v.otherAt ? '<span class="bi-trk__other" title="The other side">◆</span>' : ""}${o.current ? '<span class="bi-trk__us" title="The group">●</span>' : ""}</li>`).join("")}</ol>`;
    } else if (v.kind === "countdown") {
      body = `<span class="bi-trk__clock">${v.segments.map((f) => `<i class="${f ? "is-filled" : ""}"></i>`).join("")}</span>`;
    } else {
      body = `<span class="bi-trk__bar"><span class="bi-trk__fill" style="width:${Math.round(v.fill * 100)}%"></span>${(v.ticks ?? []).map((k) => `<i class="bi-trk__tick ${k.passed ? "is-passed" : ""}" style="left:${Math.round(k.at * 100)}%" title="${esc(k.text)}"></i>`).join("")}</span>`;
    }
    return `<div class="bi-trk bi-trk--${v.kind} ${v.done ? "is-done" : ""}"><span class="bi-trk__name"><i class="fa-solid ${v.icon}" aria-hidden="true"></i> ${esc(v.name)}</span>${body}<span class="bi-trk__line">${esc(v.line)}</span></div>`;
  }).join("");
}

/** Draw the strip (every client). Mounted once; redrawn whenever the setting changes. */
export function drawTrackers() {
  let el = document.getElementById("bi-trackers");
  if (!el) {
    el = document.createElement("section");
    el.id = "bi-trackers";
    el.setAttribute("aria-label", "Trackers");
    el.setAttribute("aria-live", "polite");
    (document.getElementById("interface") ?? document.body).append(el);
  }
  const html = trackerStripHtml(trackerState().list);
  el.innerHTML = html;
  el.hidden = !html;
}
