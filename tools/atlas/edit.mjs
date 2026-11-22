/**
 * The Atlas's edits (design/atlas.md sections 7 and 8): moving where a scene happens, and cutting or joining roads.
 *
 *   move <scene> <place|building|x,y> [--dry-run] [--alone]   one field, the scene's Scene Set entry, written by tools/location-sync/siting.mjs#placeAt: the
 *                                                    same writer and the same rule as the Location Editor's Story tab (core/siting.mjs#applySiting).
 *                                                    Every journey to and from the scene is shown before and after. A building no place stands on
 *                                                    yet is not adopted here: the Map Finder does that (npm run places -- adopt), then move.
 *   road cut <way> [--between a,b] [--reason sea|not-painted|closed|other] [--note ...]
 *   road cut-sea [--dry-run]                         cut every stretch the sea-road audit (data/map/sea-roads.json) finds still ridden
 *   road join <x,y> <x,y> ... [--class footway] [--note ...]
 *   road undo <edit-id>  |  road list
 * Road edits are written to data/map/travel-edits.json, which every reader of the graph applies (core/travel-edits.mjs).
 */

import fs from "node:fs";
import path from "node:path";

import { REPO } from "./load.mjs";
import { buildAtlas } from "../../module/blank-inheritance/scripts/core/atlas/model.mjs";
import { planAtlasLeg, seaRuns } from "../../module/blank-inheritance/scripts/core/atlas/checks.mjs";
import { resolve, whatAt } from "../../module/blank-inheritance/scripts/core/atlas/query.mjs";
import { claimedBy } from "../../module/blank-inheritance/scripts/core/place-finder.mjs";
import { emptyEdits, validateEdits, applyGraphEdits } from "../../module/blank-inheritance/scripts/core/travel-edits.mjs";
import { linkedSlots, sceneTarget } from "../../module/blank-inheritance/scripts/core/siting.mjs";
import { formatMetres } from "../../module/blank-inheritance/scripts/core/journey-checks.mjs";

export const EDITS_FILE = path.join(REPO, "data", "map", "travel-edits.json");
const today = () => new Date().toISOString().slice(0, 10);

export function readEdits(file = EDITS_FILE) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : emptyEdits();
}

export function writeEdits(doc, file = EDITS_FILE) {
  const problems = validateEdits(doc);
  if (problems.length) throw new Error(`the edits would not be valid: ${problems.join("; ")}`);
  const eol = fs.existsSync(file) && fs.readFileSync(file, "utf8").includes("\r\n") ? "\r\n" : "\n";
  fs.writeFileSync(file, JSON.stringify(doc, null, 2).replace(/\n/g, eol) + eol);
}

const nextId = (doc, prefix) => {
  const used = new Set([...(doc.cuts ?? []), ...(doc.joins ?? [])].map((e) => e.id));
  let n = 1;
  while (used.has(`${prefix}-${n}`)) n += 1;
  return `${prefix}-${n}`;
};

/** The sea-road audit's still-ridden stretches as cuts (one per edge), ready to add. Pure on the model. */
export function seaCuts(atlas, doc, { date = today() } = {}) {
  const have = new Set((doc.cuts ?? []).map((c) => `${c.way}|${(c.between ?? []).join("|")}`));
  const out = [];
  const used = new Set([...(doc.cuts ?? []), ...(doc.joins ?? [])].map((e) => e.id));
  let n = 1;
  for (const run of seaRuns(atlas)) {
    if (!run.present || !Array.isArray(run.nodes)) continue;
    const key = `${run.way}|${run.nodes.join("|")}`;
    if (have.has(key)) continue;
    have.add(key);
    while (used.has(`sea-${n}`)) n += 1;
    used.add(`sea-${n}`);
    out.push({ id: `sea-${n}`, way: run.way, between: run.nodes, reason: "sea", metres: run.edgeMetres, seaMetres: run.seaMetres, at: run.at, by: "Claude (atlas cut-sea)", date });
  }
  return out;
}

/** Every journey touching a scene, planned with the scene at `placeId` (or as it is when `placeId` is undefined). */
function legsTouching(atlas, scene, placeId) {
  const swap = (s) => (s.key === scene.key && placeId !== undefined ? { ...s, placeId, approximate: false, offMap: null } : s);
  return atlas.legs
    .filter((leg) => leg.from.key === scene.key || leg.to.key === scene.key)
    .map((leg) => ({ leg, result: planAtlasLeg(atlas, { ...leg, from: swap(leg.from), to: swap(leg.to) }) }));
}

const legLine = ({ leg, result }) => {
  const worst = result.issues.find((i) => i.severity === "error") ?? result.issues.find((i) => i.severity === "warn");
  return `${leg.label}: ${result.status === "routed" ? formatMetres(result.metres) : result.status}${worst ? ` (${worst.severity}: ${worst.id})` : ""}`;
};

/**
 * The other slots that move with a scene: those that name its place today and that the Story tab ticks by default (core/siting.mjs#linkedSlots): its
 * own travel points, and every option that offers it. A haunt's place lives in all three. `alone` moves the scene by itself.
 */
export function slotsMovingWith(docs, setId, { alone = false } = {}) {
  if (alone) return [];
  return linkedSlots(docs, sceneTarget(setId)).filter((l) => l.defaultChecked);
}

/** Which place a move lands on: a place id, a building a place stands on, or the place at a point. Throws with the next step when there is none. */
export function placeForMove(atlas, token) {
  const r = resolve(atlas, token);
  if (r?.kind === "place") return r.place;
  if (r?.kind === "building" || r?.kind === "point") {
    const b = r.kind === "building" ? atlas.finder.byId.get(r.id) : null;
    const pt = r.point;
    const claimed = b ? claimedBy(atlas.finder, b) : null;
    if (claimed) return atlas.places.get(claimed.id);
    const here = whatAt(atlas, pt.x, pt.y);
    const site = here.places.find((p) => p.tier !== "region");
    if (site) return atlas.places.get(site.id);
    const building = b ?? (here.building ? atlas.finder.byId.get(here.building.id) : null);
    if (building) throw new Error(`no story place stands on building ${building.id} yet: adopt it first (npm run places -- adopt ${building.id} --id <id> --name "<name>"), then move the scene to <id>`);
    throw new Error(`there is no building or place at ${Math.round(pt.x)}, ${Math.round(pt.y)}: pick a building, or a place`);
  }
  throw new Error(`nothing on the map is called ${token}`);
}

export async function runEdit(atlas, command, positionals, values) {
  const dryRun = Boolean(values["dry-run"]);
  if (command === "move") {
    const [sceneToken, targetToken] = positionals;
    const r = resolve(atlas, sceneToken);
    if (r?.kind !== "scene") throw new Error(`move <scene> <place|building|x,y>: ${sceneToken} is not a Book scene`);
    const scene = r.scene;
    if (!scene.setId) throw new Error(`${scene.title} has no scene list entry to write its place to (its backdrop is ${scene.backdrop})`);
    const place = placeForMove(atlas, targetToken);
    const before = legsTouching(atlas, scene, undefined);
    const after = legsTouching(atlas, scene, place.id);
    console.log(`${scene.title}: ${scene.placeId ?? (scene.offMap ? `meta place (${scene.offMapLabel})` : "no place")} -> ${place.name} [${place.id}]`);
    for (let i = 0; i < after.length; i++) console.log(`  before  ${legLine(before[i])}\n  after   ${legLine(after[i])}`);
    // What agrees with the scene's place today moves with it, as the Story tab moves it by default: its travel points, the options that offer it.
    const { loadJourneyInputs } = await import("../location-sync/journey-world.mjs");
    const linked = slotsMovingWith(loadJourneyInputs({ repo: REPO }).docs, scene.setId, { alone: Boolean(values.alone) });
    for (const l of linked) console.log(`  with it: ${l.label} (${l.key})`);
    if (dryRun) { console.log("(dry run: nothing written)"); return 0; }
    const { placeAt } = await import("../location-sync/siting.mjs");
    const dataRoot = path.join(REPO, "data");
    const note = `Placed at ${place.name} (${place.id}) with the Atlas on ${today()}; it was ${scene.placeId ?? "unplaced"}.`;
    const written = new Set();
    const canon = new Set();
    for (const target of [sceneTarget(scene.setId), ...linked.map((l) => l.target)]) {
      const done = placeAt(target, place.id, { dataRoot, note, date: today() });
      if (done.state !== "merged") throw new Error(`${done.error ?? "the move was not written"} (after writing ${[...written].join(", ") || "nothing"})`);
      for (const f of done.files) written.add(f);
      for (const c of done.canonChanged) canon.add(c);
    }
    console.log(`written: ${[...written].join(", ")}${canon.size ? ` (canon changed: ${[...canon].join(", ")})` : ""}`);
    return 0;
  }

  // ---- road ---------------------------------------------------------------------------------------------------------------------------------------------
  const [sub, ...args] = positionals;
  const doc = readEdits();
  if (sub === "list") {
    for (const c of doc.cuts) console.log(`cut  ${c.id.padEnd(10)} ${c.way}${c.between ? ` between ${c.between.join(" and ")}` : " (all)"}  ${c.reason}${c.seaMetres ? `, ${Math.round(c.seaMetres)} m over sea` : ""}${c.note ? `: ${c.note}` : ""}`);
    for (const j of doc.joins) console.log(`join ${j.id.padEnd(10)} ${j.class ?? "footway"} through ${j.points.map((p) => p.map(Math.round).join(",")).join(" ")}  ${j.reason}${j.note ? `: ${j.note}` : ""}`);
    if (!doc.cuts.length && !doc.joins.length) console.log("no road edits");
    return 0;
  }
  if (sub === "cut-sea") {
    const cuts = seaCuts(atlas, doc);
    const metres = cuts.reduce((s, c) => s + (c.seaMetres ?? 0), 0);
    console.log(`${cuts.length} stretches over open sea to cut (${formatMetres(metres)} of road over water)`);
    if (dryRun || !cuts.length) { if (dryRun) console.log("(dry run: nothing written)"); return 0; }
    const next = { ...doc, cuts: [...doc.cuts, ...cuts] };
    const check = applyGraphEdits(atlas.generatedGraph, next).results.filter((x) => !x.applied);
    if (check.length) throw new Error(`some cuts would not apply: ${check.map((x) => `${x.id} (${x.why})`).join("; ")}`);
    writeEdits(next);
    console.log(`written: data/map/travel-edits.json (${next.cuts.length} cuts in all)`);
    return 0;
  }
  if (sub === "cut") {
    const way = args[0];
    if (!way || !(atlas.generatedGraph.wayNodes?.[way])) throw new Error(`road cut <way>: no way ${way} in the generated graph (npm run atlas -- about <way>)`);
    const between = values.between ? values.between.split(",").map((s) => s.trim()) : null;
    const cut = { id: nextId(doc, "cut"), way, ...(between ? { between } : { all: true }), reason: values.reason ?? "not-painted", ...(values.note ? { note: values.note } : {}), by: "Claude (atlas)", date: today() };
    const next = { ...doc, cuts: [...doc.cuts, cut] };
    const res = applyGraphEdits(atlas.generatedGraph, next).results.find((x) => x.id === cut.id);
    if (!res.applied) throw new Error(`the cut would not apply: ${res.why}`);
    if (!dryRun) writeEdits(next);
    console.log(`${dryRun ? "would cut" : "cut"} ${cut.id}: way ${way}${between ? ` between ${between.join(" and ")}` : " (all of it)"}`);
    return 0;
  }
  if (sub === "join") {
    const points = args.map((t) => t.split(",").map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite));
    if (points.length < 2) throw new Error("road join <x,y> <x,y> ...: at least two points in map px");
    const join = { id: nextId(doc, "join"), class: values.class ?? "footway", points, reason: "painted", ...(values.note ? { note: values.note } : {}), by: "Claude (atlas)", date: today() };
    if (!dryRun) writeEdits({ ...doc, joins: [...doc.joins, join] });
    console.log(`${dryRun ? "would join" : "joined"} ${join.id}: a ${join.class} through ${points.map((p) => p.map(Math.round).join(",")).join(" ")}`);
    return 0;
  }
  if (sub === "undo") {
    const id = args[0];
    const next = { ...doc, cuts: doc.cuts.filter((c) => c.id !== id), joins: doc.joins.filter((j) => j.id !== id) };
    if (next.cuts.length === doc.cuts.length && next.joins.length === doc.joins.length) throw new Error(`no road edit called ${id}`);
    if (!dryRun) writeEdits(next);
    console.log(`${dryRun ? "would undo" : "undone"}: ${id}`);
    return 0;
  }
  throw new Error("road list | cut <way> | cut-sea | join <x,y> <x,y> ... | undo <id>");
}

export { buildAtlas };
