/**
 * The Atlas: the whole campaign map as one model (design/atlas.md section 3).
 *
 * Ingram, 2026-11-21: "Ideally every scene in the adventure would have a location on the map ... and the player tokens will be travelling between each
 * location between each scene, so we need these systems to work well together so that this is smooth and reliable." Before this, answering any question
 * about the map meant joining a dozen files by hand. The Atlas joins them once, in one space (map px: 1 px = 1 m on the 12,400 px painting):
 *
 *   buildings   data/map/buildings-index.json (+ building-uses.json)     the real buildings, from OpenStreetMap
 *   roads       data/map/travel-graph.json + travel-edits.json            the network tokens ride, with the authored cuts and joins applied
 *   land        data/map/land-grid.json                                   where the painting shows sea (25 m cells)
 *   places      data/locations/*.json                                     districts, sites and pins; a token stands at a place's centroid
 *   scenes      data/book/*.json  ->  data/campaign/scene-set.json         every GM Book page, and where it happens
 *   legs        consecutive Book pages of an episode                      the journeys the tokens actually make at the table
 *
 * WHERE A SCENE HAPPENS has one home: its Scene Set entry (`locationRef`, or `offMap: { reason }`), written only through core/siting.mjs#applySiting
 * (the Location Editor's Story tab in Foundry, tools/location-sync/siting.mjs and the Atlas's `move` here). A Book page reaches it through its
 * `backdrop` (the entry whose `briefRef` it names), exactly as the Book's own travel does (foundry/book.mjs#goLiveTo -> the backdrop scene's
 * locationRef flag). A haunt page also says `place:`; the Atlas checks the two agree rather than trusting either.
 *
 * Built on the module's own pure code -- the router, the place finder, the journey checks -- so the Atlas, the GM Book and a token cannot disagree.
 * Pure: no Foundry, no DOM, no filesystem. tools/atlas/load.mjs reads the files; the Foundry face fetches the same ones.
 */

import { decodeIndex } from "../buildings-index.mjs";
import { prepareFinder, streetIndex } from "../place-finder.mjs";
import { publishedShapeFromDoc } from "../location-published.mjs";
import { applyGraphEdits } from "../travel-edits.mjs";
import { createRouter } from "../travel-route.mjs";
import { decodeLandGrid } from "../land-grid.mjs";
import { offMapLabel } from "../siting.mjs";

const isPair = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(Number(v)));
const pointOfPair = (p) => (isPair(p) ? { x: Number(p[0]), y: Number(p[1]) } : null);

/** A location document as the Atlas holds it. `point` is where a token stands: the location's centroid, as foundry/travel.mjs uses it. */
export function placeFromDoc(doc) {
  const shape = publishedShapeFromDoc(doc);
  return {
    id: doc.id,
    name: doc.name ?? doc.id,
    tier: doc.tier ?? null,
    kind: doc.kind ?? null,
    status: doc.authoring?.status ?? doc.status ?? null,
    point: pointOfPair(doc.derived?.centroidPx),
    ref: doc.derived?.ref ?? null,
    withinRegionRef: doc.derived?.withinRegionRef ?? null,
    areaM2: Number(doc.derived?.areaM2) || 0,
    shape
  };
}

/** The Scene Set entry a Book page's backdrop names: the main one (not a room), or the first. */
export function setEntryFor(sceneSet, backdrop) {
  if (!backdrop) return null;
  // By its brief, else by its own id when it has none (2.0's entries, as foundry/book.mjs#backdropScene finds them).
  const matches = (sceneSet?.scenes ?? []).filter((s) => (s.briefRef ?? s.id) === backdrop);
  return matches.find((s) => s.kind !== "sub") ?? matches[0] ?? null;
}

/**
 * Every Book page as a scene row, in play order: `{ key, id, title, group, groupTitle, groupKind, order, backdrop, setId, placeId, offMap, offMapLabel,
 * approximate, pagePlace, when }`. `placeId` is the Scene Set entry's place (the one the Book travels to); a page with no entry falls back to its own
 * `place:`, and a check says so.
 */
export function scenesFromBook(book, sceneSet) {
  const rows = [];
  for (const group of book?.groups ?? []) {
    const pages = [...(group.scenes ?? [])].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
    for (const page of pages) {
      const entry = setEntryFor(sceneSet, page.backdrop);
      const offMap = entry?.offMap?.reason ?? null;
      rows.push({
        key: `book:${page.id}`,
        id: page.id,
        title: page.title ?? page.id,
        group: group.id,
        groupTitle: group.title ?? group.id,
        groupKind: group.kind ?? "episode",
        order: Number(page.order) || rows.length + 1,
        backdrop: page.backdrop ?? null,
        setId: entry?.id ?? null,
        placeId: entry ? (entry.locationRef ?? null) : (page.place ?? null),
        offMap,
        offMapLabel: offMap ? offMapLabel(offMap) : null,
        approximate: Boolean(entry?.approximate),
        pagePlace: page.place ?? null,
        when: page.when ?? null,
        where: page.where ?? null
      });
    }
  }
  return rows;
}

/** The journeys the tokens make at the table: each episode's pages in order, and from one episode's last page to the next episode's first. */
export function legsFromScenes(scenes, groupOrder = []) {
  const legs = [];
  const byGroup = new Map();
  for (const s of scenes) {
    if (s.groupKind !== "episode") continue;
    if (!byGroup.has(s.group)) byGroup.set(s.group, []);
    byGroup.get(s.group).push(s);
  }
  const ordered = [...groupOrder.filter((g) => byGroup.has(g)), ...[...byGroup.keys()].filter((g) => !groupOrder.includes(g))];
  let previousLast = null;
  for (const groupId of ordered) {
    const list = byGroup.get(groupId);
    if (previousLast && list.length) {
      legs.push({ id: `leg:${previousLast.id}>${list[0].id}`, group: groupId, kind: "between-episodes", from: previousLast, to: list[0], label: `${previousLast.title} → ${list[0].title}` });
    }
    for (let i = 1; i < list.length; i++) {
      legs.push({ id: `leg:${list[i - 1].id}>${list[i].id}`, group: groupId, kind: "cut", from: list[i - 1], to: list[i], label: `${list[i - 1].title} → ${list[i].title}` });
    }
    previousLast = list[list.length - 1] ?? previousLast;
  }
  return legs;
}

/**
 * The whole model. `inputs` (every field may be missing; the Atlas says what it could not see rather than failing):
 *   manifest, buildingsIndex, buildingUses, graph, edits, landGrid, locations (array of docs), sceneSet, book ({ groups: [{ id, title, kind, scenes }] }),
 *   storyPlaces ({ location id: the id of the story's record of it }, story/ledger/places.md; canon's place files until D189), seaRoads
 *   (data/map/sea-roads.json), picture ({ problems: [] } from the loader, which can read the artwork)
 */
export function buildAtlas(inputs = {}) {
  const manifest = inputs.manifest ?? {};
  const width = Number(manifest.image?.width) || 12400;
  const height = Number(manifest.image?.height) || 12400;
  const metresPerPixel = Number(manifest.metresPerPixel) > 0 ? Number(manifest.metresPerPixel) : 1;

  const decoded = inputs.buildingsIndex ? decodeIndex(inputs.buildingsIndex) : { buildings: [], kinds: [] };
  const uses = inputs.buildingUses?.uses ?? {};

  const generated = inputs.graph ?? { nodeXy: {}, wayNodes: {}, wayClass: {}, railWayIds: [] };
  const { graph, results: editResults } = applyGraphEdits(generated, inputs.edits ?? null);
  const land = inputs.landGrid ? decodeLandGrid(inputs.landGrid) : null;

  const places = new Map();
  for (const doc of inputs.locations ?? []) {
    if (doc?.id) places.set(doc.id, placeFromDoc(doc));
  }
  const shapes = [...places.values()].map((p) => p.shape).filter(Boolean);
  const finder = prepareFinder({ buildings: decoded.buildings, uses, places: shapes, streets: streetIndex(graph) });

  const scenes = scenesFromBook(inputs.book, inputs.sceneSet);
  const groupOrder = (inputs.book?.groups ?? []).map((g) => g.id);
  const legs = legsFromScenes(scenes, groupOrder);
  const usedBy = new Map();
  for (const s of scenes) {
    if (!s.placeId) continue;
    if (!usedBy.has(s.placeId)) usedBy.set(s.placeId, []);
    usedBy.get(s.placeId).push(s);
  }
  const bookBackdrops = new Set(scenes.map((s) => s.backdrop).filter(Boolean));
  const unusedSetEntries = (inputs.sceneSet?.scenes ?? []).filter((e) => e.briefRef && !bookBackdrops.has(e.briefRef) && e.kind !== "sub" && e.kind !== "hub" && e.group !== "stagecraft-tests");

  return {
    size: { width, height },
    metresPerPixel,
    manifest,
    buildings: decoded.buildings,
    buildingKinds: decoded.kinds,
    uses,
    finder,
    generatedGraph: generated,
    graph,
    editResults,
    edits: inputs.edits ?? null,
    router: createRouter(graph),
    land,
    places,
    storyPlaces: new Map(Object.entries(inputs.storyPlaces ?? {})),
    scenes,
    scenesByKey: new Map(scenes.map((s) => [s.key, s])),
    legs,
    usedBy,
    unusedSetEntries,
    sceneSet: inputs.sceneSet ?? null,
    seaRoads: inputs.seaRoads ?? null,
    picture: inputs.picture ?? null
  };
}

/** Where a token stands for a scene: its place's point, or null (off the map, no place, or a place with no point). */
export function scenePoint(atlas, scene) {
  if (!scene || scene.offMap || !scene.placeId) return null;
  return atlas.places.get(scene.placeId)?.point ?? null;
}

/** A scene row by its page id, its key, or its Scene Set id. */
export function findScene(atlas, token) {
  const t = String(token ?? "").trim();
  return atlas.scenesByKey.get(t) ?? atlas.scenesByKey.get(`book:${t}`) ?? atlas.scenes.find((s) => s.setId === t || s.backdrop === t) ?? null;
}
