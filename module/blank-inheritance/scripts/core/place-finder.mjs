/**
 * The Map Finder's pure core (design/map-finder.md): which real building on the map suits a place the story needs.
 *
 * Shared by Claude's tool (tools/map-finder/places.mjs) and the GM Book's improvised scenes (design/improvised-scenes.md),
 * so the place the Book picks at the table and the place Claude would pick are found the same way. Nothing here touches
 * Foundry, the file system or the network: callers hand in the decoded buildings index (core/buildings-index.mjs
 * decodeIndex), the uses (data/map/building-uses.json's `uses`), the story's places as published shapes
 * (core/location-published.mjs publishedShapeFromDoc) and, optionally, the travel graph for the streets.
 *
 * Coordinates are the campaign map's image pixels, which are metres (campaign-map.json: 1 m per px).
 */

import { pointInRing } from "./location-editor.mjs";

/**
 * What a scene can ask for, in plain words, and what in the data answers it. `uses` are OSM `key=value` (a value of `*`
 * takes any value of that key); `kinds` are the building kinds that fit when nothing is tagged (most of the map is
 * `yes`, an untagged building); `area` is the footprint that suits it, in square metres.
 */
export const FAMILIES = Object.freeze({
  food: { label: "food and drink", uses: ["amenity=restaurant", "amenity=cafe", "amenity=fast_food", "amenity=food_court", "amenity=pub", "amenity=bar", "amenity=biergarten", "amenity=ice_cream"], kinds: ["commercial", "retail", "yes"], area: [25, 500] },
  drink: { label: "a bar or pub", uses: ["amenity=pub", "amenity=bar", "amenity=nightclub", "amenity=biergarten", "shop=alcohol"], kinds: ["commercial", "retail", "yes"], area: [20, 400] },
  shop: { label: "a shop", uses: ["shop=*"], kinds: ["retail", "commercial", "yes"], area: [20, 1500] },
  home: { label: "a home", uses: [], kinds: ["house", "detached", "residential", "apartments", "terrace", "yes"], area: [30, 400] },
  workshop: { label: "a workshop or warehouse", uses: ["craft=*", "shop=car_repair", "shop=storage_rental"], kinds: ["industrial", "warehouse", "garage", "garages", "service", "yes"], area: [80, 6000] },
  worship: { label: "a shrine or temple", uses: ["amenity=place_of_worship"], kinds: ["shrine", "temple", "church", "religious"], area: [10, 3000] },
  health: { label: "a clinic", uses: ["amenity=clinic", "amenity=doctors", "amenity=dentist", "amenity=hospital", "amenity=pharmacy", "healthcare=*"], kinds: ["hospital", "commercial", "yes"], area: [40, 20000] },
  office: { label: "an office", uses: ["office=*"], kinds: ["office", "commercial", "yes"], area: [50, 5000] },
  bath: { label: "a bathhouse", uses: ["amenity=public_bath"], kinds: ["commercial", "yes"], area: [60, 900] },
  civic: { label: "a public building", uses: ["amenity=townhall", "amenity=police", "amenity=fire_station", "amenity=post_office", "amenity=community_centre", "amenity=courthouse", "amenity=library", "office=government"], kinds: ["government", "public", "civic"], area: [40, 20000] },
  lodging: { label: "a hotel or lodging house", uses: ["tourism=hotel", "tourism=hostel", "tourism=guest_house", "tourism=motel", "amenity=love_hotel"], kinds: ["hotel", "dormitory"], area: [80, 6000] },
  school: { label: "a school", uses: ["amenity=school", "amenity=college", "amenity=university", "amenity=kindergarten"], kinds: ["school", "university", "college", "kindergarten"], area: [100, 40000] }
});

/** The street classes that make a building's front a main road; everything else is a back street. */
export const MAIN_STREETS = Object.freeze(["trunk", "primary", "secondary", "tertiary", "trunk_link", "primary_link", "secondary_link", "tertiary_link"]);
const STREET_RANK = Object.freeze({ trunk: 6, primary: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 2, pedestrian: 2, service: 1, footway: 0, steps: 0 });
/** How far a building may stand from the street network and still be reached by the router without a long walk. */
export const STREET_REACH_M = 40;

/** Does a `key=value` use answer a family's (or a list of) uses? `shop=*` takes any shop. */
export function useMatches(use, wanted) {
  if (!use) return false;
  const [key] = use.split("=");
  return wanted.some((w) => w === use || w === `${key}=*`);
}

/** Read the words of a `--use` (OSM uses, `key=value`, bare amenity values, or family names) into uses and families. */
export function readWants(words = []) {
  const uses = [];
  const families = [];
  for (const w of words.map((x) => String(x).trim()).filter(Boolean)) {
    if (FAMILIES[w]) families.push(w);
    else uses.push(w.includes("=") ? w : `amenity=${w}`);
  }
  return { uses, families };
}

const centroid = (ring) => {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[(i + 1) % ring.length];
    const f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  }
  if (Math.abs(a) < 1e-9) return { x: ring.reduce((s, p) => s + p[0], 0) / ring.length, y: ring.reduce((s, p) => s + p[1], 0) / ring.length };
  return { x: cx / (3 * a), y: cy / (3 * a) };
};
const toPts = (ring) => ring.map(([x, y]) => ({ x, y }));
const shellArea = (ring) => {
  let s = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return Math.abs(s) / 2;
};

/**
 * The streets, for "is it near one, and which kind": every travel-graph node with the best class of road through it, in
 * a grid. `graph` is data/map/travel-graph.json (`nodeXy`, `wayNodes`, `wayClass`, `railWayIds`); rail is left out.
 */
export function streetIndex(graph, { cell = 50 } = {}) {
  const rail = new Set((graph?.railWayIds ?? []).map(String));
  const best = new Map();
  for (const [wayId, nodes] of Object.entries(graph?.wayNodes ?? {})) {
    if (rail.has(String(wayId))) continue;
    const cls = graph.wayClass?.[wayId] ?? "unclassified";
    if (!(cls in STREET_RANK) && !MAIN_STREETS.includes(cls)) continue;
    for (const n of nodes) {
      const was = best.get(String(n));
      if (!was || (STREET_RANK[cls] ?? 3) > (STREET_RANK[was] ?? 3)) best.set(String(n), cls);
    }
  }
  const grid = new Map();
  for (const [id, cls] of best) {
    const xy = graph.nodeXy?.[id];
    if (!xy) continue;
    const key = `${Math.floor(xy[0] / cell)},${Math.floor(xy[1] / cell)}`;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push({ id, x: xy[0], y: xy[1], cls });
  }
  return {
    /** The nearest street node within `max` metres of a point (preferring the bigger road when two are close), or null. */
    nearest(x, y, max = STREET_REACH_M) {
      const r = Math.ceil(max / cell);
      const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      let found = null;
      for (let i = cx - r; i <= cx + r; i++) {
        for (let j = cy - r; j <= cy + r; j++) {
          for (const n of grid.get(`${i},${j}`) ?? []) {
            const d = Math.hypot(n.x - x, n.y - y);
            if (d > max) continue;
            if (!found || d < found.dist - 8 || (d < found.dist + 8 && (STREET_RANK[n.cls] ?? 3) > (STREET_RANK[found.cls] ?? 3))) found = { ...n, dist: d };
          }
        }
      }
      return found ? { ...found, main: MAIN_STREETS.includes(found.cls) } : null;
    }
  };
}

/**
 * Everything a search needs, made once. `buildings` from decodeIndex, `uses` the uses document's `uses`, `places` the
 * published shapes (`{ id, name, tier, kind, rings, point }`), `streets` from streetIndex (optional).
 */
export function prepareFinder({ buildings = [], uses = {}, places = [], streets = null, cell = 100 } = {}) {
  const regions = places.filter((p) => p.tier === "region" && p.rings?.[0]?.length >= 3)
    .map((p) => ({ ...p, area: shellArea(p.rings[0]), shell: toPts(p.rings[0]) }))
    .sort((a, b) => a.area - b.area);
  const sites = places.filter((p) => p.tier === "site" && p.rings?.[0]?.length >= 3).map((p) => ({ ...p, shell: toPts(p.rings[0]) }));
  const pins = places.filter((p) => Array.isArray(p.point));
  const all = [];
  const grid = new Map();
  for (const b of buildings) {
    const c = centroid(b.ring);
    const row = uses[b.id];
    const item = { id: b.id, kind: b.kind, area: b.area, ring: b.ring, x: c.x, y: c.y, use: row?.[0] ?? null, useSource: row?.[1] ?? null, levels: row?.[2] ?? null };
    all.push(item);
    const key = `${Math.floor(c.x / cell)},${Math.floor(c.y / cell)}`;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(item);
  }
  const byId = new Map(all.map((b) => [b.id, b]));
  const placeById = new Map(places.map((p) => [p.id, p]));
  return { all, grid, cell, byId, regions, sites, pins, streets, placeById };
}

/** The smallest region (a district, a stretch of water) a point lies in, or null. */
export function regionAt(finder, x, y) {
  return finder.regions.find((r) => pointInRing(x, y, r.shell)) ?? null;
}

/** The story place already standing on a building, or null: a site whose outline holds its centre, or a pin on it. */
export function claimedBy(finder, b) {
  const site = finder.sites.find((s) => pointInRing(b.x, b.y, s.shell));
  if (site) return site;
  const pts = toPts(b.ring);
  return finder.pins.find((p) => pointInRing(p.point[0], p.point[1], pts)) ?? null;
}

/** Where a place is: a published place's centre (its pin, or the middle of its outline), or null. */
export function placeCentre(finder, id) {
  const p = finder.placeById.get(id);
  if (!p) return null;
  if (Array.isArray(p.point)) return { x: p.point[0], y: p.point[1] };
  if (p.rings?.[0]?.length >= 3) return centroid(p.rings[0]);
  return null;
}

/** The story's places within `metres` of a point, nearest first (sites and pins; regions are said separately). */
export function placesNear(finder, x, y, metres = 200) {
  const out = [];
  for (const p of [...finder.sites, ...finder.pins]) {
    const c = Array.isArray(p.point) ? { x: p.point[0], y: p.point[1] } : centroid(p.rings[0]);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d <= metres) out.push({ id: p.id, name: p.name, metres: Math.round(d) });
  }
  return out.sort((a, b) => a.metres - b.metres);
}

function candidatesAround(finder, near, within) {
  if (!near) return finder.all;
  const r = Math.ceil(within / finder.cell);
  const cx = Math.floor(near.x / finder.cell), cy = Math.floor(near.y / finder.cell);
  const out = [];
  for (let i = cx - r; i <= cx + r; i++) for (let j = cy - r; j <= cy + r; j++) out.push(...(finder.grid.get(`${i},${j}`) ?? []));
  return out;
}

/**
 * Rank the buildings for a place. `query`:
 *   near      {x, y} to measure from (a place's centre, a building's), or null for the whole map
 *   within    metres from `near` (default 600)
 *   uses      OSM uses wanted (`amenity=pub`, `shop=*`), and/or `families` (FAMILIES keys)
 *   kinds     building kinds wanted, when nothing is tagged (default: the families' kinds)
 *   area      [min, max] m² (default: the families' widest range)
 *   region    a region id the building must lie in
 *   street    "main" | "back" | null: what its nearest street should be
 *   free      true (default) leaves out a building a story place already stands on
 *   limit     how many to return (default 8)
 * Returns `[{ building, score, reasons, metres, region, street, claimed }]`, best first.
 */
export function findPlaces(finder, query = {}) {
  const { near = null, within = 600, region = null, street = null, free = true, limit = 8 } = query;
  const families = (query.families ?? []).map((f) => FAMILIES[f]).filter(Boolean);
  const uses = [...(query.uses ?? []), ...families.flatMap((f) => f.uses)];
  const kinds = query.kinds?.length ? query.kinds : [...new Set(families.flatMap((f) => f.kinds))];
  const area = query.area ?? (families.length ? [Math.min(...families.map((f) => f.area[0])), Math.max(...families.map((f) => f.area[1]))] : null);
  const out = [];
  for (const b of candidatesAround(finder, near, within)) {
    const metres = near ? Math.hypot(b.x - near.x, b.y - near.y) : null;
    if (near && metres > within) continue;
    const reasons = [];
    let score = 0;
    const useHit = uses.length && useMatches(b.use, uses);
    const kindHit = kinds.length && kinds.includes(b.kind);
    if (uses.length || kinds.length) {
      if (useHit) { score += 45; reasons.push(`used as ${b.use.split("=")[1].replace(/_/g, " ")}${b.useSource === "grounds" ? " (its grounds)" : ""}`); }
      else if (b.use && uses.length) { score -= 15; reasons.push(`used as ${b.use.split("=")[1].replace(/_/g, " ")}, not what was asked`); }
      if (kindHit) { score += b.kind === "yes" ? 4 : 15; if (b.kind !== "yes") reasons.push(`a ${b.kind.replace(/_/g, " ")} building`); }
      else if (!useHit) continue; // neither the use nor the kind fits
    }
    if (area) {
      if (b.area >= area[0] && b.area <= area[1]) { score += 20; reasons.push(`${Math.round(b.area)} m², the right size`); }
      else {
        const off = b.area < area[0] ? area[0] / Math.max(b.area, 1) : b.area / area[1];
        if (off > 4) continue;
        score -= Math.min(20, Math.round(10 * Math.log2(off)));
        reasons.push(`${Math.round(b.area)} m², ${b.area < area[0] ? "small" : "large"} for it`);
      }
    }
    const inRegion = finder.regions.length ? regionAt(finder, b.x, b.y) : null;
    if (region && inRegion?.id !== region) continue;
    const owner = claimedBy(finder, b);
    if (owner) {
      if (free) continue;
      score -= 30;
      reasons.push(`already ${owner.name ?? owner.id}`);
    }
    let st = null;
    if (finder.streets) {
      st = finder.streets.nearest(b.x, b.y);
      if (st) {
        score += 10;
        if (street === "main") { if (st.main) { score += 12; reasons.push(`on a main road (${st.cls})`); } else score -= 8; }
        else if (street === "back") { if (!st.main) { score += 12; reasons.push(`on a back street (${st.cls})`); } else score -= 8; }
      } else {
        score -= 15;
        reasons.push(`no street within ${STREET_REACH_M} m`);
      }
    }
    if (near) {
      score += Math.round(15 * (1 - metres / within));
      reasons.push(`${Math.round(metres)} m away`);
    }
    out.push({ building: b, score, reasons, metres: metres === null ? null : Math.round(metres), region: inRegion ? { id: inRegion.id, name: inRegion.name } : null, street: st, claimed: owner ? { id: owner.id, name: owner.name } : null });
  }
  out.sort((a, b) => b.score - a.score || (a.metres ?? 0) - (b.metres ?? 0) || a.building.id.localeCompare(b.building.id));
  return out.slice(0, limit);
}

/** One line a GM reads: "A restaurant, 120 m from the Paper Lantern." */
export function describeCandidate(c, { family = null, fromName = null } = {}) {
  const what = c.building.use ? c.building.use.split("=")[1].replace(/_/g, " ") : family ? FAMILIES[family]?.label ?? "a building" : `a ${c.building.kind === "yes" ? "" : `${c.building.kind} `}building`;
  const article = /^(a|an) /.test(what) ? "" : /^[aeiou]/.test(what) ? "an " : "a ";
  const where = c.metres !== null && fromName ? `, ${c.metres} m from ${fromName}` : c.region ? `, in ${c.region.name ?? c.region.id}` : "";
  return `${article}${what}${where} (${Math.round(c.building.area)} m²)`.replace(/^./, (s) => s.toUpperCase());
}
