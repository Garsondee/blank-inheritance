/**
 * The GM Book's scenes as dots on the Campaign Map, to drag to another building (design/atlas.md section 8).
 *
 * Ingram, 2026-11-21: "Those dots on their own are very useful because they show me that some things are badly placed ... dragging a 'Scene' location
 * from one place in the city to a different building or different place might be a quick workflow for me too", and, asked where: "I'd like it to be in
 * Foundry ... if I'm mid session or prepping for one I should be doing that in Foundry rather than here ideally, since if I run into an issue I need to
 * know if it works in Foundry primarily for sessions to run well."
 *
 * One dot per GM Book page that stands somewhere (a page off the map on purpose has none), where its tokens will stand: the centroid of the place its
 * Scene Set entry names, including a placement the GM has chosen but not yet pulled. Dots that share a place fan out round it so each can be grabbed.
 * A drop is not handled here: the Location Editor stages it exactly as its Story tab's "Pick on the map" does (journeys judged first, one Save).
 *
 * Pure: which dots, where, and which one is under the cursor. foundry/location-draw-layer.mjs draws and drags them; foundry/location-editor.mjs
 * feeds them and stages a drop.
 */

import { scenesFromBook } from "./model.mjs";
import { sceneTarget, targetKey } from "../siting.mjs";

/** Screen px. */
export const DOT_RADIUS_PX = 10;
export const DOT_GRAB_PX = 14;
export const FAN_PX = 18;
/** One colour per Book group, in the Book's order (episodes first, the haunts after). */
export const GROUP_COLOURS = Object.freeze([0xffd600, 0xff8c00, 0x50dcff, 0xbe78ff, 0x78e678, 0xff78b4]);
export const SEVERITY_COLOURS = Object.freeze({ error: 0xd6281e, warn: 0xf0a000 });

/** A dot's short number: the page's place in its episode, "h" in front for a haunt. */
export const dotNumber = (scene) => `${scene.groupKind === "haunts" ? "h" : ""}${scene.order}`;

/**
 * The dots. `book` is `{ groups: [{ id, title, kind, scenes }] }` (data/campaign/book), `sceneSet` the deployed scene list. `slotOf(key)` gives the Story's
 * slot for a scene key (`scene:<setId>`) with the GM's waiting placements laid over the repo's, `standOf(locationId)` where a token stands for a place
 * (image px `{x, y}`, or null), `severityOf(key)` "error" | "warn" | null. Returns `[{ key, sceneId, setId, title, number, label, group, groupIndex,
 * locationId, image, severity, pending }]` in play order; a scene off the map, or placed somewhere with no point, has no dot.
 */
export function sceneDots({ book, sceneSet, slotOf = () => null, standOf = () => null, severityOf = () => null }) {
  const scenes = scenesFromBook(book, sceneSet);
  const groups = (book?.groups ?? []).map((g) => g.id);
  const out = [];
  for (const s of scenes) {
    if (!s.setId) continue;
    const key = targetKey(sceneTarget(s.setId));
    const slot = slotOf(key)?.slot ?? null;
    const offMap = slot ? Boolean(slot.offMapReason) || slot.state === "offmap" : Boolean(s.offMap);
    if (offMap) continue;
    const locationId = slot ? slot.locationId : s.placeId;
    const image = locationId ? standOf(locationId) : null;
    if (!image) continue;
    const number = dotNumber(s);
    out.push({
      key,
      sceneId: s.id,
      setId: s.setId,
      title: s.title,
      number,
      label: `${number} ${s.title}`,
      group: s.group,
      groupIndex: Math.max(0, groups.indexOf(s.group)),
      locationId,
      image: { x: image.x, y: image.y },
      severity: severityOf(key) ?? (slot?.state === "approximate" || s.approximate ? "warn" : null),
      pending: Boolean(slot?.location?.pending || slot?.pending)
    });
  }
  return out;
}

/**
 * Where each dot is drawn, in scene px: at its place's stand point, or fanned round it when several scenes share the place. `toScene({x, y})` is the
 * hub's calibration; `fan` is FAN_PX already turned into scene px at the current zoom. Returns the dots with `x`, `y` and `at` (the shared stand point).
 */
export function layoutDots(dots, toScene, fan) {
  const byPlace = new Map();
  for (const d of dots) {
    const k = `${Math.round(d.image.x)},${Math.round(d.image.y)}`;
    if (!byPlace.has(k)) byPlace.set(k, []);
    byPlace.get(k).push(d);
  }
  const out = [];
  for (const list of byPlace.values()) {
    const at = toScene(list[0].image);
    if (list.length === 1) {
      out.push({ ...list[0], x: at.x, y: at.y, at });
      continue;
    }
    const radius = fan * Math.max(1, list.length / 3);
    list.forEach((d, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / list.length;
      out.push({ ...d, x: at.x + Math.cos(angle) * radius, y: at.y + Math.sin(angle) * radius, at });
    });
  }
  return out;
}

/** The dot under (x, y) within `radius` scene px (the nearest, if several), or null. */
export function dotAt(laid, x, y, radius) {
  let best = null;
  let bestD = radius;
  for (const d of laid ?? []) {
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= bestD) {
      best = d;
      bestD = dist;
    }
  }
  return best;
}

/**
 * A dot's worst problem from the Story view and the journeys analysis: a gap or a place that does not exist is an error, an approximate place a warning,
 * and any journey issue on the scene's slot counts at its own severity. `story` is buildStory's result, `analysis` analyseJourneys' (or null).
 */
export function severityBySlot(story, analysis) {
  const out = new Map();
  const rank = { error: 3, warn: 2 };
  const raise = (key, sev) => {
    if (!rank[sev]) return;
    if ((rank[sev] ?? 0) > (rank[out.get(key)] ?? 0)) out.set(key, sev);
  };
  for (const group of story?.groups ?? []) {
    for (const row of group.rows ?? []) {
      const slot = row.place;
      if (!slot) continue;
      if (slot.state === "gap" || slot.state === "broken") raise(slot.key, "error");
      else if (slot.state === "approximate") raise(slot.key, "warn");
    }
  }
  for (const issue of analysis?.issues ?? []) if (issue.slotKey) raise(issue.slotKey, issue.severity);
  return out;
}
