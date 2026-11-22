/**
 * The Atlas's one health report (design/atlas.md section 5): is the map fit to move the table from scene to scene, smoothly and reliably?
 *
 *   picture    the painting the tools read is the one the live scene shows (core/picture.py's verify, run by the loader)
 *   roads      no road the tokens ride runs across painted open sea (the sea-road audit, data/map/sea-roads.json); every authored edit still fits
 *   scenes     every GM Book page has a place or an honest reason to be off the map; the Book can reach it; a haunt's two records agree
 *   places     every place a scene uses is somewhere a token can stand
 *   journeys   every journey the Book makes between consecutive pages, planned and judged by the module's own core/journey-checks.mjs#planLeg
 *
 * Each issue: `{ id, severity: "error"|"warn"|"info", area, text, hint, where: { scene?, place?, way?, leg?, x?, y? } }`, worst first.
 * Pure: everything it needs is in the model.
 */

import { planLeg, placeIssues, SEVERITY } from "../journey-checks.mjs";
import { scenePoint } from "./model.mjs";
import { placeContains } from "./query.mjs";

export const AREAS = Object.freeze(["picture", "roads", "scenes", "places", "journeys"]);
/** A road stretch over open sea at least this long is an error (a token can be routed across the bay); shorter is a warning. */
export const SEA_ERROR_METRES = 100;

const issue = (area, id, severity, text, hint, where = {}) => ({ area, id, severity, text, hint: hint ?? null, where });

const edgeKey = (a, b) => {
  const ka = `${Math.round(a[0])},${Math.round(a[1])}`;
  const kb = `${Math.round(b[0])},${Math.round(b[1])}`;
  return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
};

/** Every edge of a graph, by the rounded positions of its two nodes. */
export function edgeSet(graph) {
  const out = new Set();
  const xy = graph.nodeXy ?? {};
  for (const nodes of Object.values(graph.wayNodes ?? {})) {
    for (let i = 1; i < nodes.length; i++) {
      const a = xy[nodes[i - 1]];
      const b = xy[nodes[i]];
      if (a && b) out.add(edgeKey(a, b));
    }
  }
  return out;
}

/** The sea-road audit's runs, each with `present`: whether the stretch is still in the graph the tokens ride. */
export function seaRuns(atlas) {
  const runs = atlas.seaRoads?.runs ?? [];
  if (!runs.length) return [];
  const edges = edgeSet(atlas.graph);
  return runs.map((run) => ({ ...run, present: Array.isArray(run.edge) && run.edge.length === 2 && edges.has(edgeKey(run.edge[0], run.edge[1])) }));
}

/** A scene row as a journey end, in the shape core/journey-checks.mjs reads. */
export function endpointOf(atlas, scene) {
  const place = scene.placeId ? atlas.places.get(scene.placeId) : null;
  let state = "ok";
  if (scene.offMap) state = "offmap";
  else if (!scene.placeId) state = "gap";
  else if (!place) state = "broken";
  else if (scene.approximate) state = "approximate";
  return {
    locationId: scene.offMap ? null : scene.placeId,
    name: place?.name ?? scene.placeId,
    title: scene.title,
    tier: place?.tier ?? null,
    state,
    offMapReason: scene.offMap ?? null,
    viaRecord: null
  };
}

/** The dependencies planLeg wants, from the model: the same router, ways, coastline and scale the module's journey checks use. */
export function legDeps(atlas) {
  return {
    pointOf: (end) => {
      const p = end?.locationId ? atlas.places.get(end.locationId)?.point : null;
      return p ? { x: p.x, y: p.y } : null;
    },
    router: atlas.router,
    wayClass: atlas.graph.wayClass ?? {},
    landGrid: atlas.land,
    metresPerPixel: atlas.metresPerPixel
  };
}

/** One journey planned and judged, plus the Atlas's own sea-road check over what it rides. */
export function planAtlasLeg(atlas, leg, { flagged = null } = {}) {
  const result = planLeg({ ...leg, from: endpointOf(atlas, leg.from), to: endpointOf(atlas, leg.to) }, legDeps(atlas));
  if (result.status === "routed" && flagged?.size) {
    let wet = 0;
    for (const seg of result.route.segments) {
      if (seg.kind !== "network") continue;
      for (let i = 1; i < seg.points.length; i++) {
        const a = seg.points[i - 1];
        const b = seg.points[i];
        if (flagged.has(edgeKey([a.x, a.y], [b.x, b.y]))) wet += Math.hypot(b.x - a.x, b.y - a.y) * atlas.metresPerPixel;
      }
    }
    if (wet > 0) result.issues.push({ id: "sea-road", severity: "error", text: `${leg.label}: the route rides ${Math.round(wet)} m of road across painted open sea.`, hint: "Cut the road (npm run atlas -- road cut-sea), or check the painting." });
  }
  return result;
}

/** The whole report: `{ issues, counts: { error, warn, info }, byArea, legs: Map legId -> result, sea: { runs, present } }`. */
export function checkAtlas(atlas) {
  const issues = [];

  // ---- picture ---------------------------------------------------------------------------------------------------------------------------------------
  if (!atlas.picture) {
    issues.push(issue("picture", "picture-unchecked", "info", "The picture of record was not checked here (the artwork is not on this disk, or the loader did not look).", null));
  } else {
    for (const problem of atlas.picture.problems ?? []) issues.push(issue("picture", "picture", "error", `The picture of record: ${problem}.`, "data/map/campaign-map.json image.parts names her quarter tiles; re-hash a repainted one there and upload its WebP."));
  }

  // ---- roads -------------------------------------------------------------------------------------------------------------------------------------------
  for (const r of atlas.editResults ?? []) {
    if (!r.applied) issues.push(issue("roads", "edit-unfit", "error", `Road edit ${r.id} no longer fits the graph: ${r.why}.`, "Re-check it on the map and re-make it, or drop it from data/map/travel-edits.json.", {}));
  }
  const runs = seaRuns(atlas);
  const flagged = new Set();
  if (!atlas.seaRoads) {
    issues.push(issue("roads", "sea-unaudited", "info", "No sea-road audit: nothing has measured the roads against the painting yet.", "python tools/location-sync/sea_roads.py"));
  } else {
    for (const run of runs) {
      if (!run.present) continue;
      flagged.add(edgeKey(run.edge[0], run.edge[1]));
      issues.push(issue("roads", "sea-road", run.seaMetres >= SEA_ERROR_METRES ? "error" : "warn",
        `A ${run.cls ?? "road"} runs ${Math.round(run.seaMetres)} m across painted open sea (way ${run.way}).`,
        "Cut it (npm run atlas -- road cut-sea) unless the painting should show a bridge there.",
        { way: run.way, x: run.at?.[0], y: run.at?.[1] }));
    }
  }

  // ---- scenes ------------------------------------------------------------------------------------------------------------------------------------------
  for (const s of atlas.scenes) {
    const where = { scene: s.id };
    if (s.offMap) continue;
    if (!s.setId && s.backdrop) issues.push(issue("scenes", "no-set-entry", "error", `${s.title}: its backdrop ${s.backdrop} has no entry in the scene list, so the Book has no scene to cut to and nothing to travel by.`, "Give the backdrop a Scene Set entry with its place.", where));
    if (!s.placeId) {
      issues.push(issue("scenes", "no-place", "error", `${s.title} has no place on the map and is not a meta place, so the tokens cannot travel to it.`, "Pick its building (npm run atlas -- move, or drag its dot in Foundry), or make it a meta place, with a reason.", where));
      continue;
    }
    const place = atlas.places.get(s.placeId);
    if (!place) {
      issues.push(issue("scenes", "broken-place", "error", `${s.title} is placed at ${s.placeId}, which is not a location that exists.`, "Pick a place that exists.", where));
      continue;
    }
    if (s.approximate) issues.push(issue("scenes", "approximate", "warn", `${s.title} is only approximately placed, at ${place.name}.`, "Pick the building the scene really happens in.", { ...where, place: place.id }));
    if (s.pagePlace && s.pagePlace !== s.placeId) {
      issues.push(issue("scenes", "two-places", "warn", `${s.title}: its Book page says ${s.pagePlace}, its scene list entry says ${s.placeId}; the tokens go to ${s.placeId}.`, "Make the two the same.", { ...where, place: place.id }));
    }
  }

  // ---- places a scene uses -----------------------------------------------------------------------------------------------------------------------------
  for (const [placeId, users] of atlas.usedBy) {
    const place = atlas.places.get(placeId);
    if (!place) continue;
    const titles = users.map((u) => u.title).join(", ");
    for (const pi of placeIssues({ name: place.name, tier: place.tier, state: "ok", locationId: place.id }, { point: place.point, landGrid: atlas.land })) {
      issues.push(issue("places", pi.id, SEVERITY[pi.severity] ? pi.severity : "info", `${pi.text} (used by ${titles})`, pi.hint, { place: place.id, x: place.point?.x, y: place.point?.y }));
    }
    if (place.point && place.tier !== "point" && place.shape?.rings?.[0] && !placeContains(place, place.point.x, place.point.y)) {
      issues.push(issue("places", "stand-outside", "warn", `Tokens stand outside ${place.name}'s own outline: its middle falls outside its shape (used by ${titles}).`, "Pin where they should stand.", { place: place.id, x: place.point.x, y: place.point.y }));
    }
  }

  // ---- journeys ----------------------------------------------------------------------------------------------------------------------------------------
  const legs = new Map();
  for (const leg of atlas.legs) {
    const result = planAtlasLeg(atlas, leg, { flagged });
    legs.set(leg.id, result);
    for (const li of result.issues) {
      if (li.id === "unplaced" || li.id === "broken") continue; // said once, on the scene
      issues.push(issue("journeys", li.id, li.severity, li.text, li.hint, { leg: leg.id, scene: leg.to.id }));
    }
  }

  const order = { error: 0, warn: 1, info: 2 };
  issues.sort((a, b) => order[a.severity] - order[b.severity] || AREAS.indexOf(a.area) - AREAS.indexOf(b.area));
  const counts = { error: 0, warn: 0, info: 0 };
  for (const i of issues) counts[i.severity] += 1;
  const byArea = Object.fromEntries(AREAS.map((a) => [a, issues.filter((i) => i.area === a)]));
  return { issues, counts, byArea, legs, sea: { runs: runs.length, present: runs.filter((r) => r.present).length } };
}

/** The scenes a report finds fault with, worst severity each: Map scene id -> "error"|"warn"|"info". For colouring dots. */
export function sceneSeverity(report) {
  const out = new Map();
  const rank = { error: 3, warn: 2, info: 1 };
  for (const i of report.issues) {
    const id = i.where?.scene;
    if (!id) continue;
    if ((rank[i.severity] ?? 0) > (rank[out.get(id)] ?? 0)) out.set(id, i.severity);
  }
  return out;
}

export { scenePoint };
