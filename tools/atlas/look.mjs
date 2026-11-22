/**
 * `atlas look`: a picture of any part of the map, from the painting the players see, with the layers asked for (design/atlas.md section 4).
 * This file decides WHAT to draw (a spec of lines, outlines, dots and labels in map px); tools/atlas/render.py draws it over the picture of record.
 */

import { scenePoint } from "../../module/blank-inheritance/scripts/core/atlas/model.mjs";
import { resolve, ringBox } from "../../module/blank-inheritance/scripts/core/atlas/query.mjs";
import { sceneSeverity, seaRuns } from "../../module/blank-inheritance/scripts/core/atlas/checks.mjs";

export const LAYERS = Object.freeze(["scenes", "places", "regions", "roads", "rails", "buildings", "routes", "sea", "names"]);

const GROUP_COLOURS = [[255, 214, 0], [255, 140, 0], [80, 220, 255], [190, 120, 255], [120, 230, 120], [255, 120, 180]];
const RED = [214, 40, 30, 255];
const AMBER = [240, 160, 0, 255];
const INK = [30, 26, 20, 255];
const WHITE = [255, 255, 255, 255];

/** Which layers a target gets when none are asked for. */
export function defaultLayers(kind) {
  switch (kind) {
    case "all": return ["scenes", "regions", "rails", "sea"];
    case "group": return ["scenes", "routes", "places"];
    case "scene": return ["scenes", "places", "roads", "rails", "buildings", "routes"];
    case "place": return ["places", "buildings", "roads", "rails", "scenes", "names"];
    case "way": return ["roads", "rails", "sea", "places"];
    default: return ["scenes", "places", "roads", "rails", "buildings", "sea", "names"];
  }
}

const inBox = (box, x, y, pad = 0) => x >= box[0] - pad && x <= box[2] + pad && y >= box[1] - pad && y <= box[3] + pad;
const touches = (box, pts, pad = 0) => pts.some(([x, y]) => inBox(box, x, y, pad));

/** The target named on the command line: "all", a group, a scene, a place, a building, a way, "x,y[,radius]" or "box:x0,y0,x1,y1". */
export function lookTarget(atlas, token) {
  const t = String(token ?? "all").trim();
  if (t === "all") return { kind: "all", id: "all", name: "the whole map", box: [0, 0, atlas.size.width, atlas.size.height] };
  const box = t.match(/^box:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
  if (box) return { kind: "box", id: t, name: `the box ${box.slice(1).join(", ")}`, box: box.slice(1).map(Number) };
  return resolve(atlas, t);
}

/**
 * The drawing spec: `{ box, width, title, layers: [...] }`. `report` is checkAtlas's result (dots are ringed by their worst issue); `legResults` its legs.
 */
export function lookSpec(atlas, target, { layers = null, width = 1600, report = null } = {}) {
  if (!target?.box) throw new Error("nothing to look at: the target has no place on the map");
  const want = new Set(layers?.length ? layers : defaultLayers(target.kind));
  const box = target.box.map(Number);
  const span = Math.max(box[2] - box[0], box[3] - box[1]);
  const drawn = [];
  const groups = [...new Set(atlas.scenes.map((s) => s.group))];
  const colourOf = (group) => GROUP_COLOURS[groups.indexOf(group) % GROUP_COLOURS.length];
  const px = (span / width); // map px per output px: line widths stay the same to the eye at every zoom

  if (want.has("regions")) {
    for (const p of atlas.places.values()) {
      if (p.tier !== "region" || !p.shape?.rings?.[0]) continue;
      if (!touches(box, p.shape.rings[0], span * 0.2)) continue;
      drawn.push({ type: "polygon", points: p.shape.rings[0], outline: [0, 110, 120, 230], fill: null, width: 2 });
      if (p.point && inBox(box, p.point.x, p.point.y)) drawn.push({ type: "label", at: [p.point.x, p.point.y], text: p.name, colour: [0, 80, 90, 255], size: 15, halo: true, anchor: "mm" });
    }
  }
  if (want.has("buildings") && span <= 4000) {
    for (const b of atlas.finder.all) {
      if (!inBox(box, b.x, b.y, 80)) continue;
      drawn.push({ type: "polygon", points: b.ring, outline: [120, 0, 120, 150], fill: null, width: 1 });
    }
  }
  if (want.has("roads") || want.has("rails")) {
    const rail = new Set((atlas.graph.railWayIds ?? []).map(String));
    for (const [way, nodes] of Object.entries(atlas.graph.wayNodes ?? {})) {
      const pts = nodes.map((n) => atlas.graph.nodeXy[n]).filter(Boolean);
      if (pts.length < 2 || !touches(box, pts, 50)) continue;
      const isRail = rail.has(String(way));
      if (isRail && want.has("rails")) drawn.push({ type: "line", points: pts, colour: [20, 20, 160, 230], width: 3 });
      else if (!isRail && want.has("roads")) {
        const cls = atlas.graph.wayClass?.[way] ?? "";
        const foot = ["footway", "steps", "pedestrian", "path", "platform"].includes(cls);
        drawn.push({ type: "line", points: pts, colour: foot ? [0, 150, 60, 190] : [230, 120, 0, 210], width: foot ? 1 : 2 });
      }
    }
  }
  if (want.has("places")) {
    for (const p of atlas.places.values()) {
      if (p.tier === "region") continue;
      const rings = p.shape?.rings ?? [];
      if (rings[0]?.length >= 3) {
        if (!touches(box, rings[0], 20)) continue;
        drawn.push({ type: "polygon", points: rings[0], outline: [200, 40, 20, 255], fill: [200, 40, 20, 45], width: 2 });
      } else if (p.point && inBox(box, p.point.x, p.point.y)) {
        drawn.push({ type: "dot", at: [p.point.x, p.point.y], r: 4, fill: [200, 40, 20, 255], outline: INK });
      }
      if (want.has("names") && p.point && inBox(box, p.point.x, p.point.y)) drawn.push({ type: "label", at: [p.point.x, p.point.y + 14 * px], text: p.name, colour: [140, 20, 10, 255], size: 12, halo: true, anchor: "mt" });
    }
  }
  if (want.has("sea")) {
    for (const run of seaRuns(atlas)) {
      if (!touches(box, run.edge, 30)) continue;
      drawn.push({ type: "line", points: run.edge, colour: run.present ? [230, 0, 200, 255] : [120, 120, 120, 200], width: run.present ? 5 : 2, dash: !run.present });
    }
  }
  if (want.has("routes") && report) {
    for (const leg of atlas.legs) {
      if (target.kind === "group" && leg.group !== target.id) continue; // an episode's own journeys, not its neighbours'
      const result = report.legs.get(leg.id);
      if (!result?.runs?.length) continue;
      const pts = result.runs.flatMap((r) => r.points.map((p) => [p.x, p.y]));
      if (!touches(box, pts)) continue;
      const colour = [...colourOf(leg.group).slice(0, 3), 235];
      for (const run of result.runs) drawn.push({ type: "line", points: run.points.map((p) => [p.x, p.y]), colour: run.mode === "walk" ? [...colour.slice(0, 3), 150] : colour, width: run.mode === "walk" ? 2 : 4, dash: run.mode === "walk" });
    }
  }
  if (want.has("scenes")) {
    const sev = report ? sceneSeverity(report) : new Map();
    const at = new Map();
    for (const s of atlas.scenes) {
      const p = scenePoint(atlas, s);
      if (!p || !inBox(box, p.x, p.y)) continue;
      const key = `${Math.round(p.x)},${Math.round(p.y)}`;
      if (!at.has(key)) at.set(key, { p, list: [] });
      at.get(key).list.push(s);
    }
    for (const { p, list } of at.values()) {
      const worst = list.map((s) => sev.get(s.id)).find((v) => v === "error") ?? list.map((s) => sev.get(s.id)).find((v) => v === "warn") ?? null;
      const ring = worst === "error" ? RED : worst === "warn" ? AMBER : INK;
      drawn.push({ type: "dot", at: [p.x, p.y], r: 9, fill: [...colourOf(list[0].group), 255], outline: ring, ringWidth: worst ? 4 : 2, text: list.map((s) => `${s.group === "haunts" ? "h" : ""}${s.order}`).join("/") });
      const label = list.map((s) => `${s.group === "haunts" ? "h" : ""}${s.order} ${s.title}`).join(" · ");
      drawn.push({ type: "label", at: [p.x + 14 * px, p.y - 8 * px], text: label, colour: INK, size: 13, halo: true, anchor: "lt" });
    }
  }

  const title = `${target.name}: ${[...want].join(", ")}`;
  return { box, width, title, layers: drawn };
}

export { ringBox };
