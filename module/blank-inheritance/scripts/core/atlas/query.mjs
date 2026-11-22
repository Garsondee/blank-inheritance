/**
 * Asking the Atlas about a point or a name (design/atlas.md section 4): what is here, what is this, where is that.
 * Pure; every answer is plain data, in map px (1 px = 1 m), so the command line, a test and the Foundry face can all print it their own way.
 */

import { regionAt, claimedBy, placesNear } from "../place-finder.mjs";
import { findScene, scenePoint } from "./model.mjs";

const BUILDING_ID = /^[0-9a-f]{16}$/;

export function pointInRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-12) + xi) inside = !inside;
  }
  return inside;
}

/** Inside a place's outline (shell, not a hole), or within `pinRadius` of a pin. */
export function placeContains(place, x, y, pinRadius = 15) {
  const shape = place?.shape;
  if (!shape) return false;
  if (Array.isArray(shape.point)) return Math.hypot(shape.point[0] - x, shape.point[1] - y) <= pinRadius;
  const rings = shape.rings ?? [];
  if (!rings[0] || !pointInRing(x, y, rings[0])) return false;
  for (let i = 1; i < rings.length; i++) if (pointInRing(x, y, rings[i])) return false;
  return true;
}

export function ringBox(ring) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of ring) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  return [x0, y0, x1, y1];
}

/** The box a place covers ([x0, y0, x1, y1]), or a small square round its point. */
export function placeBox(place, pad = 0) {
  const rings = place?.shape?.rings ?? [];
  if (rings[0]?.length >= 3) {
    const [x0, y0, x1, y1] = ringBox(rings[0]);
    return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  }
  const p = place?.point;
  return p ? [p.x - pad - 20, p.y - pad - 20, p.x + pad + 20, p.y + pad + 20] : null;
}

/** The building at a point: the one whose footprint holds it, else the nearest centre within `reach` metres. */
export function buildingAt(atlas, x, y, reach = 15) {
  const { finder } = atlas;
  const cell = finder.cell;
  const r = Math.ceil((reach + 150) / cell);
  const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
  let nearest = null;
  for (let i = cx - r; i <= cx + r; i++) {
    for (let j = cy - r; j <= cy + r; j++) {
      for (const b of finder.grid.get(`${i},${j}`) ?? []) {
        if (pointInRing(x, y, b.ring)) return { ...b, metres: 0 };
        const d = Math.hypot(b.x - x, b.y - y);
        if (d <= reach && (!nearest || d < nearest.metres)) nearest = { ...b, metres: Math.round(d) };
      }
    }
  }
  return nearest;
}

/** Every place whose outline holds the point (smallest first), pins within reach included. */
export function placesAt(atlas, x, y) {
  const hits = [];
  for (const place of atlas.places.values()) {
    if (placeContains(place, x, y)) hits.push(place);
  }
  const rank = { point: 0, site: 1, region: 2 };
  return hits.sort((a, b) => (rank[a.tier] ?? 3) - (rank[b.tier] ?? 3) || a.areaM2 - b.areaM2);
}

/**
 * Everything at a point: `{ x, y, inContent, water, building, places, region, street, nearPlaces, scenes }`.
 * `scenes` are the Book scenes whose place holds the point. `street` is the nearest street node within 120 m.
 */
export function whatAt(atlas, x, y) {
  const { width, height } = atlas.size;
  const border = Number(atlas.manifest?.border?.px) || 0;
  const inContent = x >= border && y >= border && x <= width - border && y <= height - border;
  const water = atlas.land ? atlas.land.isWater(x, y) : null;
  const building = buildingAt(atlas, x, y);
  const places = placesAt(atlas, x, y);
  const region = regionAt(atlas.finder, x, y);
  const street = atlas.finder.streets ? atlas.finder.streets.nearest(x, y, 120) : null;
  const near = placesNear(atlas.finder, x, y, 250).filter((p) => !places.some((q) => q.id === p.id)).slice(0, 6);
  const ids = new Set(places.map((p) => p.id));
  const scenes = atlas.scenes.filter((s) => s.placeId && ids.has(s.placeId));
  const claimed = building ? claimedBy(atlas.finder, building) : null;
  return {
    x: Math.round(x), y: Math.round(y), inContent, water,
    building: building ? { id: building.id, kind: building.kind, use: building.use, area: Math.round(building.area), metres: building.metres, claimedBy: claimed?.id ?? null } : null,
    places: places.map((p) => ({ id: p.id, name: p.name, tier: p.tier, kind: p.kind })),
    region: region ? { id: region.id, name: region.name } : null,
    street: street ? { node: street.id, cls: street.cls, main: street.main, metres: Math.round(street.dist) } : null,
    nearPlaces: near,
    scenes: scenes.map((s) => ({ id: s.id, title: s.title, group: s.group }))
  };
}

/**
 * Something named, found: a scene (Book page id, Scene Set id or backdrop), a place id, a building id, a way id, or "x,y".
 * Returns `{ kind, id, name, point, box, ... }` or null.
 */
export function resolve(atlas, token) {
  const t = String(token ?? "").trim();
  const xy = t.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:\.\d+)?))?$/);
  if (xy) {
    const x = Number(xy[1]), y = Number(xy[2]), r = Number(xy[3] ?? 300);
    return { kind: "point", id: `${x},${y}`, name: `the point ${Math.round(x)}, ${Math.round(y)}`, point: { x, y }, box: [x - r, y - r, x + r, y + r] };
  }
  const scene = findScene(atlas, t);
  if (scene) {
    const point = scenePoint(atlas, scene);
    const place = scene.placeId ? atlas.places.get(scene.placeId) : null;
    return { kind: "scene", id: scene.id, name: scene.title, point, box: place ? placeBox(place, 250) : point ? [point.x - 300, point.y - 300, point.x + 300, point.y + 300] : null, scene, place: place ?? null };
  }
  const place = atlas.places.get(t);
  if (place) return { kind: "place", id: place.id, name: place.name, point: place.point, box: placeBox(place, place.tier === "region" ? 150 : 250), place };
  if (BUILDING_ID.test(t)) {
    const b = atlas.finder.byId.get(t);
    if (b) {
      const [x0, y0, x1, y1] = ringBox(b.ring);
      return { kind: "building", id: b.id, name: `building ${b.id}`, point: { x: b.x, y: b.y }, box: [x0 - 250, y0 - 250, x1 + 250, y1 + 250], building: b };
    }
  }
  const nodes = atlas.graph.wayNodes?.[t] ?? atlas.generatedGraph.wayNodes?.[t];
  if (nodes) {
    const xy2 = nodes.map((n) => atlas.graph.nodeXy[n] ?? atlas.generatedGraph.nodeXy[n]).filter(Boolean);
    if (xy2.length) {
      const [x0, y0, x1, y1] = ringBox(xy2);
      const mid = xy2[Math.floor(xy2.length / 2)];
      return { kind: "way", id: t, name: `way ${t} (${atlas.graph.wayClass?.[t] ?? atlas.generatedGraph.wayClass?.[t] ?? "?"})`, point: { x: mid[0], y: mid[1] }, box: [x0 - 200, y0 - 200, x1 + 200, y1 + 200], cut: !atlas.graph.wayNodes?.[t] };
    }
  }
  const group = (atlas.scenes ?? []).filter((s) => s.group === t);
  if (group.length) {
    const pts = group.map((s) => scenePoint(atlas, s)).filter(Boolean);
    if (pts.length) {
      const [x0, y0, x1, y1] = ringBox(pts.map((p) => [p.x, p.y]));
      return { kind: "group", id: t, name: group[0].groupTitle, point: null, box: [x0 - 400, y0 - 400, x1 + 400, y1 + 400], scenes: group };
    }
  }
  return null;
}
