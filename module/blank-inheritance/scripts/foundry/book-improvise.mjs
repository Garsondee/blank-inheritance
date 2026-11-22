/**
 * Scenes made at the table, the Foundry half (design/improvised-scenes.md; the rules are core/book/improvise.mjs).
 *
 * WHERE A PAGE GOES. One JSON record per save, straight into the module's storage/ (writeStorageJson with no subfolder, as
 * the Book's edits do and for the same reason): storage/ is never overwritten by a deploy, and the harvest brings it home
 * for the debrief. A record is never changed; saving the page again is a new record, and the newest wins.
 *
 * WHERE IT HAPPENS. "A new place near here" asks the Map Finder (core/place-finder.mjs, the same finder Claude's tool
 * uses) for the nearest free building of that kind round the place the table is at, from the buildings index, the
 * building uses and the story's published places. Nothing is written to the map: the debrief makes it official.
 *
 * GM-only in practice: the Book is never built on a player's client, and only a GM may upload into storage/.
 */

import { parsePage } from "../core/book/parse.mjs";
import { IMPROV_EPISODE, improvEpisode, improvFilename, improvIdFromFilename, improvLogLine, improvPageText, improvSceneId, makeImprovRecord, validateImprovRecord } from "../core/book/improvise.mjs";
import { FAMILIES, describeCandidate, findPlaces, prepareFinder } from "../core/place-finder.mjs";
import { fetchModuleJson, tryListModuleJsonIds, writeStorageJson } from "./io.mjs";
import { loadBuildingsDecoded } from "./buildings-index.mjs";
import { loadPublishedShapes } from "./location-published.mjs";

const MODULE_ID = "blank-inheritance";
const USES_PATH = "data/campaign/map/building-uses.json";

const records = new Map();
let loaded = false;
let loading = null;
let lastAt = 0;
let version = 0;

/** Every page made at the table that storage/ holds. Cached for the page; `refresh` lists again. */
export async function loadImprov({ refresh = false } = {}) {
  if (loaded && !refresh) return improvState();
  if (loading) return loading;
  loading = (async () => {
    const ids = await tryListModuleJsonIds("storage");
    for (const id of (ids ?? []).filter((x) => improvIdFromFilename(x) && !records.has(x))) {
      try {
        const record = await fetchModuleJson(`storage/${id}.json`, { fresh: true });
        if (validateImprovRecord(record).length === 0 && improvFilename(record) === `${id}.json`) records.set(record.id, record);
        else console.error(`Blank Inheritance | ${id} is not a usable page made at the table:`, validateImprovRecord(record));
      } catch (err) {
        console.error(`Blank Inheritance | Could not read ${id}:`, err);
      }
    }
    loaded = true;
    version += 1;
    return improvState();
  })();
  try {
    return await loading;
  } finally {
    loading = null;
  }
}

export function improvState() {
  return { records: [...records.values()], version };
}

export function resetImprovCache() {
  loaded = false;
}

/** The Book's "Made at the table" episode, or null when nothing has been made. `cast` is every episode's cast. */
export async function improvisedBook(cast = []) {
  await loadImprov().catch((err) => console.warn("Blank Inheritance | The Book could not read the pages made at the table:", err));
  if (!records.size) return null;
  const book = improvEpisode([...records.values()], (text, opts) => parsePage(text, opts), { cast });
  for (const p of book.problems) console.warn(`Blank Inheritance | ${p}`);
  return book;
}

async function save(record) {
  await writeStorageJson("", improvFilename(record), record);
  records.set(record.id, record);
  version += 1;
  return record;
}

const nextAt = () => {
  const now = Math.max(Date.now(), lastAt + 1);
  lastAt = now;
  return new Date(now).toISOString();
};

/**
 * Make a page from the sheet and keep it. Throws if the server did not take it (the sheet stays on screen). Returns the
 * record; the caller logs `improvLogLine(record)`.
 */
export async function saveImprovSheet(sheet) {
  const at = nextAt();
  let sceneId = improvSceneId(sheet.title, at);
  const taken = new Set([...records.values()].map((r) => r.sceneId));
  for (let n = 2; taken.has(sceneId); n++) sceneId = `${improvSceneId(sheet.title, at)}-${n}`;
  const text = improvPageText(sheet, { id: sceneId, madeAt: at });
  return save(makeImprovRecord({ sceneId, title: sheet.title, text, place: sheet.place, at, rand: foundry.utils.randomID(6), by: game.user?.name ?? null, backdropId: sheet.backdropId ?? null }));
}

/** Edit page on a page made at the table: a new record of the same page, its place kept. */
export async function saveImprovText({ scene, text }) {
  const parsed = parsePage(text, { file: scene.file ?? `${scene.id}.md` });
  if (parsed.id !== scene.id) throw new Error(`The id must stay ${scene.id}.`);
  return save(makeImprovRecord({ sceneId: scene.id, title: parsed.title, text, place: scene.improv?.place ?? { kind: "later" }, at: nextAt(), rand: foundry.utils.randomID(6), by: game.user?.name ?? null, backdropId: scene.improv?.backdropId ?? null }));
}

export { improvLogLine, IMPROV_EPISODE };

/* ---------------------------------------------------------------- where: the Map Finder */

let finderPromise = null;
async function finder() {
  if (!finderPromise) {
    finderPromise = (async () => {
      const [decoded, usesDoc, published] = await Promise.all([
        loadBuildingsDecoded(),
        fetchModuleJson(USES_PATH).catch(() => ({ uses: {} })),
        loadPublishedShapes()
      ]);
      return { finder: prepareFinder({ buildings: decoded.buildings, uses: usesDoc?.uses ?? {}, places: published.shapes }), index: published.index };
    })().catch((err) => { finderPromise = null; throw err; });
  }
  return finderPromise;
}

/** The kinds of place the sheet offers, in plain words. */
export const PLACE_FAMILIES = Object.entries(FAMILIES).map(([id, f]) => ({ id, label: f.label }));

/** The story place the table is at now: the active scene's place, or null. */
export function currentPlaceId() {
  return game.scenes?.active?.getFlag(MODULE_ID, "locationRef") ?? null;
}

/** The story's places, for the sheet's search: `[{ id, name }]`, by name. */
export async function placeChoices() {
  const { index } = await loadPublishedShapes();
  return Object.values(index).map((p) => ({ id: p.id, name: p.name ?? p.id })).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * The `skip`-th best free building of a family round a place (the table's, unless `nearId` says), as a sheet place:
 * `{ kind: "building", buildingId, ring, centre, use, areaM2, family, near, describe }`, or null when none is in reach.
 */
export async function suggestBuilding(family, { nearId = currentPlaceId(), skip = 0, within = 600 } = {}) {
  const { finder: f, index } = await finder();
  const at = nearId ? index[nearId] : null;
  const near = at?.centroidPx ? { x: at.centroidPx[0], y: at.centroidPx[1] } : null;
  if (!near) return null;
  const list = findPlaces(f, { near, within, families: [family], limit: skip + 1 });
  const c = list[skip];
  if (!c) return null;
  return {
    kind: "building",
    buildingId: c.building.id,
    ring: c.building.ring,
    centre: [Math.round(c.building.x), Math.round(c.building.y)],
    use: c.building.use,
    areaM2: Math.round(c.building.area),
    family,
    near: { id: nearId, name: at.name ?? nearId, metres: c.metres },
    describe: `${describeCandidate(c, { family, fromName: at.name ?? nearId })}.`
  };
}
