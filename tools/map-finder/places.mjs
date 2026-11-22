#!/usr/bin/env node
/**
 * The Map Finder (design/map-finder.md): find a real building for a place the story needs, look at it, test the way
 * there, and make it official. Claude never draws a shape; every place is a building adopted as it stands.
 *
 *   npm run places -- find [--near <place|building|x,y>] [--within 600] [--use pub,food] [--kind commercial] [--area 60-400]
 *                          [--in <region>] [--street main|back] [--taken] [--limit 8] [--image] [--out <png>]
 *   npm run places -- show <building> [--image] [--out <png>]
 *   npm run places -- route <from> <to>                 each a place id, a building id or x,y
 *   npm run places -- adopt <building> --id <id> --name <name> [--kind --tags a,b --summary --player-facing --gm-only
 *                          --fields <json>] [--scene <scene-set id>] [--in <region>] [--from a,b] [--force] [--dry-run]
 *                          [--no-canon]    no canon place file: for a place only Plot 2.0 uses yet (its protocol keeps it out of canon/)
 *   npm run places -- adopt <building> --id <place> --resite [--note <why>] [--dry-run]
 *                          move a drafted place onto this building, keeping its id, its words and every link to it
 *   npm run places -- uses [--near ... --within ...]     what the data says buildings are used for, around a point
 *
 * `--use` takes OSM uses (`amenity=pub`, or a bare amenity like `pub`) and families (food, drink, shop, home, workshop,
 * worship, health, office, bath, civic, lodging, school). The pure finder is core/place-finder.mjs, which the GM Book's
 * improvised scenes use too. A picture goes to tools/map-finder/out/ (gitignored) unless a path is given: read it.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";

import { decodeIndex } from "../../module/blank-inheritance/scripts/core/buildings-index.mjs";
import { publishedShapeFromDoc } from "../../module/blank-inheritance/scripts/core/location-published.mjs";
import { FAMILIES, claimedBy, findPlaces, placeCentre, placesNear, prepareFinder, readWants, regionAt, streetIndex } from "../../module/blank-inheritance/scripts/core/place-finder.mjs";
import { planLeg, formatMetres, formatMinutes } from "../../module/blank-inheritance/scripts/core/journey-checks.mjs";
import { createRouter } from "../../module/blank-inheritance/scripts/core/travel-route.mjs";
import { sceneTarget } from "../../module/blank-inheritance/scripts/core/siting.mjs";
import { loadJourneyInputs } from "../location-sync/journey-world.mjs";

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = path.join(REPO, "tools", "map-finder", "out");
const BUILDING_ID = /^[0-9a-f]{16}$/;

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

/** Everything the finder and the router need, read from the repo once. */
export function loadWorld({ repo = REPO } = {}) {
  const decoded = decodeIndex(readJson(path.join(repo, "data/map/buildings-index.json")));
  const usesFile = path.join(repo, "data/map/building-uses.json");
  const uses = fs.existsSync(usesFile) ? readJson(usesFile).uses : {};
  const docs = fs.readdirSync(path.join(repo, "data/locations")).filter((f) => f.endsWith(".json")).map((f) => readJson(path.join(repo, "data/locations", f)));
  const places = docs.map(publishedShapeFromDoc).filter(Boolean);
  const inputs = loadJourneyInputs({ repo });
  const finder = prepareFinder({ buildings: decoded.buildings, uses, places, streets: streetIndex(inputs.graph) });
  const centroids = Object.fromEntries(docs.map((d) => [d.id, Array.isArray(d.derived?.centroidPx) ? { x: d.derived.centroidPx[0], y: d.derived.centroidPx[1] } : null]));
  return { repo, finder, docs: new Map(docs.map((d) => [d.id, d])), centroids, inputs, router: createRouter(inputs.graph) };
}

/** A place id, a building id or "x,y" -> `{ key, name, x, y, kind }`, or throws with what was wrong. */
export function resolveEnd(world, token) {
  const t = String(token ?? "").trim();
  const xy = t.match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/);
  if (xy) return { key: `xy:${t}`, name: `the point ${t}`, x: Number(xy[1]), y: Number(xy[2]), kind: "point" };
  if (BUILDING_ID.test(t)) {
    const b = world.finder.byId.get(t);
    if (!b) throw new Error(`no building ${t} in the buildings index`);
    return { key: `building:${t}`, name: `building ${t}`, x: b.x, y: b.y, kind: "building", building: b };
  }
  const doc = world.docs.get(t);
  if (!doc) throw new Error(`"${t}" is not a place id, a building id or x,y`);
  const c = world.centroids[t] ?? placeCentre(world.finder, t);
  if (!c) throw new Error(`${t} has no point on the map`);
  return { key: t, name: doc.name ?? t, x: c.x, y: c.y, kind: "place" };
}

/** The journey from one end to another with the game's router and the Journeys checks (core/journey-checks.mjs#planLeg). */
export function route(world, from, to) {
  const points = { [from.key]: { x: from.x, y: from.y }, [to.key]: { x: to.x, y: to.y } };
  const end = (e) => ({ locationId: e.key, state: "ok", title: e.name, name: e.name, label: e.name });
  const leg = { id: "finder", kind: "journey", label: `${from.name} → ${to.name}`, from: end(from), to: end(to), timing: null };
  return planLeg(leg, {
    pointOf: (e) => points[e.locationId] ?? null, router: world.router, wayClass: world.inputs.graph.wayClass ?? {},
    landGrid: world.inputs.landGrid, metresPerPixel: world.inputs.metresPerPixel
  });
}

export function routeText(r, label) {
  if (r.status !== "routed") return `${label}: ${r.status}${r.issues.length ? ` (${r.issues.map((i) => i.text).join("; ")})` : ""}`;
  const modes = r.modes.filter((m) => m.metres >= 10).map((m) => `${m.mode} ${formatMetres(m.metres)}`).join(", ");
  const lines = [`${label}: ${formatMetres(r.metres)}, about ${formatMinutes(r.realMinutes)} (${modes}); ${Math.round(r.seconds)} s to watch on the map`];
  for (const i of r.issues) lines.push(`  ${i.severity === "error" ? "✖" : i.severity === "warn" ? "!" : "·"} ${i.text}${i.fix ? ` ${i.fix}` : ""}`);
  return lines.join("\n");
}

function render(spec) {
  const specFile = path.join(OUT, `spec-${process.pid}.json`);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(specFile, JSON.stringify(spec));
  const py = process.env.PYTHON ?? "python";
  const r = spawnSync(py, [path.join(REPO, "tools/map-finder/render.py"), specFile], { encoding: "utf8" });
  fs.rmSync(specFile, { force: true });
  if (r.status !== 0) return { ok: false, error: (r.stderr || r.stdout || "").trim() };
  return { ok: true, file: r.stdout.trim().split(/\r?\n/).pop() };
}

function boxAround(points, { pad = 80, min = 400 } = {}) {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  let x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, half = Math.max(min, x1 - x0, y1 - y0) / 2;
  return [cx - half, cy - half, cx + half, cy + half];
}

/** The story's places inside a box, for the picture. */
function placesInBox(world, box) {
  const inBox = (x, y) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3];
  return [...world.finder.sites, ...world.finder.pins]
    .filter((p) => (p.point ? inBox(p.point[0], p.point[1]) : p.rings[0].some(([x, y]) => inBox(x, y))))
    .map((p) => ({ name: p.name ?? p.id, ring: p.point ? null : p.rings[0], point: p.point ?? null }));
}

const imagePath = (value, name) => (typeof value === "string" && value ? path.resolve(value) : path.join(OUT, name));

/** The canon place file a scene needs to be set at a place (canon/README.md: `kind: place`, the same id). */
export function placeFileText(name, { names = [] } = {}) {
  const more = names.filter((n) => n && n !== name);
  return `# ${name}\nkind: place\n${more.length ? `names: ${more.join(", ")}\n` : ""}\n## Pencil\n`;
}

/**
 * Whether adopting a building writes its canon place file, and the line to print. A canon scene needs one (`story check` refuses a scene set
 * in a place canon has not got), so it is written by default. `--no-canon` leaves canon alone, for a place only a story outside canon uses yet:
 * Plot 2.0's protocol keeps its story out of canon/ until Ingram says the old plot is replaced (reviews/plot-2.0/ledger/PROTOCOL.md section 8).
 */
export function canonPlaceStep(locationId, { noCanon = false, exists = false, written = true } = {}) {
  const file = `canon/world/${locationId}.md`;
  if (exists) return { write: false, line: `${file} already exists: left as it is.` };
  if (noCanon) return { write: false, line: `No canon place file (--no-canon): write ${file} when a canon scene is set here.` };
  return { write: written, line: `${written ? "Wrote" : "Would write"} ${file} (kind: place). File what the story says about it with /lore.` };
}

/** A Location Editor hand-off holding one real building, so adopting it goes through the editor's own path. */
export function handoffForBuilding(b, { at = null } = {}) {
  const xs = b.ring.map((p) => p[0]), ys = b.ring.map((p) => p[1]);
  return {
    kind: "location-handoff", version: 1, copiedAt: at, from: "Map Finder (tools/map-finder/places.mjs)", map: { metresPerPixel: 1 }, drawingFor: null,
    items: [{
      index: 0, localId: null, tier: "site", locationId: null, saved: false, name: null,
      adoptedFrom: { buildingId: b.id, kind: b.kind, areaM2: b.area }, fields: null,
      geometry: { rings: [b.ring.map(([x, y]) => [x, y])], point: null },
      centreImagePx: [Math.round(b.x * 100) / 100, Math.round(b.y * 100) / 100],
      boundsImagePx: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) },
      areaM2: b.area, containedIn: [], nearest: []
    }]
  };
}

function printCandidates(list) {
  if (!list.length) return console.log("Nothing fits. Widen --within, drop --kind or --area, or add --taken.");
  list.forEach((c, i) => {
    const b = c.building;
    console.log(`${String(i + 1).padStart(2)}  ${b.id}  ${String(c.score).padStart(3)}  ${b.kind}${b.use ? ` · ${b.use}` : ""}${c.region ? ` · ${c.region.name ?? c.region.id}` : ""}`);
    console.log(`      ${c.reasons.join(" · ")}`);
  });
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      near: { type: "string" }, within: { type: "string" }, use: { type: "string" }, kind: { type: "string" }, area: { type: "string" },
      in: { type: "string" }, street: { type: "string" }, taken: { type: "boolean" }, limit: { type: "string" }, image: { type: "boolean" }, out: { type: "string" },
      id: { type: "string" }, name: { type: "string" }, tags: { type: "string" }, summary: { type: "string" }, "player-facing": { type: "string" },
      "gm-only": { type: "string" }, fields: { type: "string" }, scene: { type: "string" }, from: { type: "string" }, force: { type: "boolean" },
      "dry-run": { type: "boolean" }, names: { type: "string" }, note: { type: "string" }, resite: { type: "boolean" }, "no-canon": { type: "boolean" }
    }
  });
  const [cmd, ...rest] = positionals;
  if (!cmd || cmd === "help") { console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("*/")[0]); return; }
  const world = loadWorld();
  const near = values.near ? resolveEnd(world, values.near) : null;
  const within = Number(values.within ?? 600);
  const wantImage = values.image === true || values.out !== undefined;

  if (cmd === "find") {
    const { uses, families } = readWants((values.use ?? "").split(","));
    const area = values.area ? values.area.split("-").map(Number) : null;
    const list = findPlaces(world.finder, {
      near, within, uses, families, kinds: values.kind ? values.kind.split(",") : [], area, region: values.in ?? null,
      street: values.street ?? null, free: !values.taken, limit: Number(values.limit ?? 8)
    });
    if (near) console.log(`Around ${near.name} (${Math.round(near.x)}, ${Math.round(near.y)}), within ${within} m.`);
    printCandidates(list);
    if (wantImage && list.length) {
      const pts = list.map((c) => c.building).concat(near ? [near] : []);
      const box = boxAround(pts);
      const r = render({ out: imagePath(values.out, "find.png"), box, width: 1100, title: `${values.use ?? "anything"}${near ? ` near ${near.name}` : ""}`,
        candidates: list.map((c, i) => ({ n: i + 1, ring: c.building.ring })), places: placesInBox(world, box), marker: near ? { x: near.x, y: near.y, label: near.name } : null });
      console.log(r.ok ? `Picture: ${r.file}` : `No picture: ${r.error}`);
    }
    return;
  }
  if (cmd === "show") {
    const end = resolveEnd(world, rest[0]);
    if (end.kind !== "building") throw new Error("show takes a building id (find gives them)");
    const b = end.building;
    const region = regionAt(world.finder, b.x, b.y);
    const owner = claimedBy(world.finder, b);
    const st = world.finder.streets.nearest(b.x, b.y, 120);
    console.log(`${b.id}: a ${b.kind} building, ${Math.round(b.area)} m²${b.use ? `, used as ${b.use} (${b.useSource})` : ""}${b.levels ? `, ${b.levels} storeys` : ""}`);
    console.log(`  in ${region ? `${region.name ?? region.id} (${region.id})` : "no region"}; centre ${Math.round(b.x)}, ${Math.round(b.y)}`);
    console.log(`  ${owner ? `already the story's ${owner.name ?? owner.id} (${owner.id})` : "free: no place in the story stands on it"}`);
    console.log(`  nearest street: ${st ? `${st.cls}, ${Math.round(st.dist)} m` : "none within 120 m"}`);
    const around = placesNear(world.finder, b.x, b.y, 300).slice(0, 8);
    console.log(`  places within 300 m: ${around.length ? around.map((p) => `${p.name ?? p.id} ${p.metres} m`).join(", ") : "none"}`);
    if (wantImage) {
      const box = boxAround([{ x: b.x, y: b.y }], { min: 260 });
      const r = render({ out: imagePath(values.out, `show-${b.id}.png`), box, width: 900, title: `${b.id}`, candidates: [{ n: 1, ring: b.ring }], places: placesInBox(world, box) });
      console.log(r.ok ? `Picture: ${r.file}` : `No picture: ${r.error}`);
    }
    return;
  }
  if (cmd === "route") {
    const from = resolveEnd(world, rest[0]);
    const to = resolveEnd(world, rest[1]);
    console.log(routeText(route(world, from, to), `${from.name} → ${to.name}`));
    return;
  }
  if (cmd === "uses") {
    const counts = new Map();
    for (const b of world.finder.all) {
      if (!b.use) continue;
      if (near && Math.hypot(b.x - near.x, b.y - near.y) > within) continue;
      counts.set(b.use, (counts.get(b.use) ?? 0) + 1);
    }
    for (const [u, n] of [...counts].sort((a, b) => b[1] - a[1])) console.log(`${String(n).padStart(4)}  ${u}`);
    console.log(`Families: ${Object.entries(FAMILIES).map(([k, f]) => `${k} (${f.label})`).join(", ")}`);
    return;
  }
  if (cmd === "adopt") {
    const end = resolveEnd(world, rest[0]);
    if (end.kind !== "building") throw new Error("adopt takes a building id");
    const b = end.building;
    const owner = claimedBy(world.finder, b);
    if (owner && !values.force) throw new Error(`building ${b.id} is already the story's ${owner.name ?? owner.id} (${owner.id}); --force to adopt it anyway`);
    const date = new Date().toISOString().slice(0, 10);
    const routesFrom = (name) => {
      for (const id of (values.from ?? "").split(",").map((s) => s.trim()).filter(Boolean)) {
        const from = resolveEnd(world, id);
        console.log(routeText(route(world, from, { ...end, name }), `${from.name} → ${name}`));
      }
    };
    if (values.resite) {
      if (!values.id) throw new Error("--resite moves a place that exists: --id names it");
      const { resiteFromHandoff } = await import("../location-sync/from-handoff.mjs");
      const moved = resiteFromHandoff({
        text: JSON.stringify(handoffForBuilding(b, { at: new Date().toISOString() })), id: values.id, note: values.note ?? null,
        within: values.in ?? null, dryRun: values["dry-run"] === true, date
      });
      if (!moved.ok) throw new Error(moved.error);
      const [bx, by] = moved.before.derived?.centroidPx ?? [NaN, NaN];
      const [ax, ay] = moved.doc.derived?.centroidPx ?? [NaN, NaN];
      console.log(`${moved.written ? "Moved" : "Would move"} ${moved.locationId} ("${moved.doc.name}") from ${Math.round(bx)}, ${Math.round(by)} in ${moved.regionBefore ?? "no region"} onto building ${b.id} at ${Math.round(ax)}, ${Math.round(ay)} in ${moved.region ?? "no region"}: ${Math.round(Math.hypot(ax - bx, ay - by))} m. Its id, its words and every link to it are kept.`);
      for (const w of moved.warnings ?? []) console.log(`  ! ${w}`);
      routesFrom(moved.doc.name);
      return;
    }
    const { fromHandoff } = await import("../location-sync/from-handoff.mjs");
    const result = fromHandoff({
      text: JSON.stringify(handoffForBuilding(b, { at: new Date().toISOString() })),
      id: values.id,
      overrides: {
        name: values.name, kind: values.kind, tags: values.tags !== undefined ? values.tags.split(",").map((t) => t.trim()).filter(Boolean) : undefined,
        summary: values.summary, playerFacing: values["player-facing"], gmOnly: values["gm-only"],
        note: values.note ?? `Made from the real building ${b.id} (about ${Math.round(b.area)} m²${b.use ? `, ${b.use}` : ""}), found and adopted as it stands with the Map Finder on ${date}.`,
        fields: values.fields ? readJson(values.fields) : undefined
      },
      target: values.scene ? sceneTarget(values.scene) : null,
      within: values.in ?? null,
      dryRun: values["dry-run"] === true,
      date
    });
    if (!result.ok) throw new Error(result.error);
    const verb = result.written ? "Wrote" : "Would write";
    console.log(`${verb} data/locations/${result.locationId}.json: a site, "${result.doc.name}", drafted, in ${result.doc.derived.withinRegionRef ?? "no region"}.`);
    for (const w of result.warnings ?? []) console.log(`  ! ${w}`);
    if (result.region) console.log(`${result.written ? "Listed" : "Would list"} it in the region ${result.region}.`);
    if (result.placed) console.log(`${result.written ? "Placed" : "Would place"} ${result.placed.files.join(", ")} at it.`);
    const canonFile = path.join(REPO, "canon/world", `${result.locationId}.md`);
    const step = canonPlaceStep(result.locationId, { noCanon: values["no-canon"] === true, exists: fs.existsSync(canonFile), written: result.written });
    if (step.write) fs.writeFileSync(canonFile, placeFileText(result.doc.name, { names: values.names ? values.names.split(",").map((n) => n.trim()) : [] }));
    console.log(step.line);
    routesFrom(result.doc.name);
    return;
  }
  throw new Error(`unknown command "${cmd}": find | show | route | adopt | uses`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((err) => { console.error(`places: ${err.message}`); process.exitCode = 1; });
}
