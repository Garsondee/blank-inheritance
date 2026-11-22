/**
 * Authored changes to the road and rail network the tokens travel on (data/map/travel-edits.json, design/atlas.md section 7).
 *
 * travel-graph.json is GENERATED from OpenStreetMap and the map's operation log (tools/location-sync/export_travel_graph.py) and is never hand-edited.
 * The painting, though, is hand-made, and the two drift apart: on 2026-11-21 the graph still ran roads across open sea where the painting has none (bi-rkz),
 * and roads Ingram paints by hand are in no export. This file is where the difference is written down, one edit at a time, each with its reason: a CUT
 * takes a stretch of a way out, a JOIN adds a way through given points. Every reader of the graph applies the edits on load, the same way, through
 * `applyGraphEdits` -- the module's travel (foundry/travel.mjs#loadTravelGraph) and every tool on this side (tools/location-sync/journey-world.mjs) -- so
 * a re-export never loses them, and a token, a journey check and the Atlas all ride the same roads.
 *
 * An edit that no longer fits the graph (a re-export renumbered a way) is reported, never applied halfway and never silently dropped.
 *
 * Pure: no Foundry, no DOM, no filesystem.
 */

export const TRAVEL_EDITS_KIND = "travel-edits";
export const TRAVEL_EDITS_VERSION = 1;
/** How near (map px, 1 px = 1 m) a join's point must be to an existing node to become that node. */
export const SNAP_PX = 12;
/** Way classes that are rail (a join of one of these rides as rail). */
export const RAIL_CLASSES = Object.freeze(["rail", "light_rail", "subway", "tram", "monorail", "funicular", "narrow_gauge"]);

const isPair = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(Number(v)));

/** An edits document with nothing in it. */
export function emptyEdits() {
  return { $schema: "../schema/travel-edits.schema.json", kind: TRAVEL_EDITS_KIND, version: TRAVEL_EDITS_VERSION, cuts: [], joins: [] };
}

/** What is wrong with an edits document, as sentences; [] when it can be applied. */
export function validateEdits(doc) {
  const problems = [];
  if (!doc || typeof doc !== "object") return ["not an edits document"];
  if (doc.kind !== TRAVEL_EDITS_KIND) problems.push(`kind is ${JSON.stringify(doc.kind)}, not "${TRAVEL_EDITS_KIND}"`);
  if (doc.version !== TRAVEL_EDITS_VERSION) problems.push(`version ${doc.version} (this reads ${TRAVEL_EDITS_VERSION})`);
  const ids = new Set();
  const seen = (id, where) => {
    if (typeof id !== "string" || !id) problems.push(`${where} has no id`);
    else if (ids.has(id)) problems.push(`two edits are called ${id}`);
    else ids.add(id);
  };
  for (const [i, cut] of (doc.cuts ?? []).entries()) {
    seen(cut?.id, `cut ${i + 1}`);
    if (typeof cut?.way !== "string" || !cut.way) problems.push(`cut ${cut?.id ?? i + 1} names no way`);
    if (!cut?.all && !(Array.isArray(cut?.between) && cut.between.length === 2 && cut.between.every((n) => typeof n === "string" && n))) {
      problems.push(`cut ${cut?.id ?? i + 1} needs "between": [two node ids] or "all": true`);
    }
  }
  for (const [i, join] of (doc.joins ?? []).entries()) {
    seen(join?.id, `join ${i + 1}`);
    if (!Array.isArray(join?.points) || join.points.length < 2 || !join.points.every(isPair)) problems.push(`join ${join?.id ?? i + 1} needs at least two [x, y] points`);
  }
  return problems;
}

/** The nearest node to (x, y) within `radius` px, or null. Linear: joins are few. */
function nearestNodeWithin(nodeXy, x, y, radius) {
  let best = null;
  let bestD = radius * radius;
  for (const [id, xy] of Object.entries(nodeXy)) {
    const dx = xy[0] - x;
    const dy = xy[1] - y;
    const d = dx * dx + dy * dy;
    if (d <= bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

/**
 * The graph with the edits applied: `{ graph, results }`. Never changes `graph`. `results` says, per edit, `{ id, kind, applied, why }`: why is set only
 * when an edit could not be applied (the way is gone, the nodes are not on it).
 */
export function applyGraphEdits(graph, edits, { snapPx = SNAP_PX } = {}) {
  const base = graph ?? {};
  const out = {
    ...base,
    nodeXy: { ...(base.nodeXy ?? {}) },
    wayNodes: { ...(base.wayNodes ?? {}) },
    wayClass: { ...(base.wayClass ?? {}) },
    railWayIds: [...(base.railWayIds ?? [])]
  };
  const results = [];
  if (!edits) return { graph: out, results };
  const rail = new Set(out.railWayIds);
  // A way cut once is in pieces; a later cut naming the same way looks for its two nodes in every piece (several sea stretches of one road).
  const piecesOf = new Map();
  const currentPieces = (way) => (piecesOf.get(way) ?? [way]).filter((id) => Array.isArray(out.wayNodes[id]));

  for (const cut of edits.cuts ?? []) {
    const pieces = currentPieces(cut.way);
    if (!pieces.length) {
      results.push({ id: cut.id, kind: "cut", applied: false, why: `there is no way ${cut.way} in the graph (re-exported since?)` });
      continue;
    }
    const isRail = rail.has(pieces[0]);
    const cls = out.wayClass[pieces[0]];
    const drop = (id) => {
      delete out.wayNodes[id];
      delete out.wayClass[id];
      rail.delete(id);
    };
    if (cut.all) {
      for (const id of pieces) drop(id);
      piecesOf.set(cut.way, []);
      results.push({ id: cut.id, kind: "cut", applied: true, why: null });
      continue;
    }
    const [a, b] = cut.between.map(String);
    let hit = null;
    for (const id of pieces) {
      const nodes = out.wayNodes[id];
      const i = nodes.findIndex((n) => String(n) === a);
      const j = nodes.findIndex((n) => String(n) === b);
      if (i >= 0 && j >= 0 && i !== j) {
        hit = { id, nodes, lo: Math.min(i, j), hi: Math.max(i, j) };
        break;
      }
    }
    if (!hit) {
      results.push({ id: cut.id, kind: "cut", applied: false, why: `nodes ${a} and ${b} are not two points of way ${cut.way}` });
      continue;
    }
    const before = hit.nodes.slice(0, hit.lo + 1);
    const after = hit.nodes.slice(hit.hi);
    drop(hit.id);
    const made = [];
    if (before.length >= 2) made.push([hit.id, before]);
    if (after.length >= 2) made.push([made.length ? `${cut.way}~${cut.id}` : hit.id, after]);
    for (const [id, list] of made) {
      out.wayNodes[id] = list;
      if (cls !== undefined) out.wayClass[id] = cls;
      if (isRail) rail.add(id);
    }
    piecesOf.set(cut.way, [...pieces.filter((id) => id !== hit.id), ...made.map(([id]) => id)]);
    results.push({ id: cut.id, kind: "cut", applied: true, why: null });
  }

  for (const join of edits.joins ?? []) {
    if (!Array.isArray(join.points) || join.points.length < 2 || !join.points.every(isPair)) {
      results.push({ id: join.id, kind: "join", applied: false, why: "a join needs at least two [x, y] points" });
      continue;
    }
    const wayId = `join:${join.id}`;
    const ids = join.points.map(([x, y], k) => {
      const snapped = nearestNodeWithin(out.nodeXy, Number(x), Number(y), snapPx);
      if (snapped) return snapped;
      const id = `${wayId}:${k}`;
      out.nodeXy[id] = [Number(x), Number(y)];
      return id;
    });
    out.wayNodes[wayId] = ids;
    const cls = typeof join.class === "string" && join.class ? join.class : "footway";
    out.wayClass[wayId] = cls;
    if (join.rail === true || RAIL_CLASSES.includes(cls)) rail.add(wayId);
    results.push({ id: join.id, kind: "join", applied: true, why: null });
  }

  out.railWayIds = [...rail];
  return { graph: out, results };
}
