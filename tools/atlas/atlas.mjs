#!/usr/bin/env node
/**
 * The Atlas, from the command line (design/atlas.md). One model of the whole campaign map -- the painting, the buildings, the roads the tokens ride,
 * the places, and where every GM Book scene happens -- to look at, ask about, check and edit.
 *
 *   npm run atlas -- check [--json] [--area scenes|places|journeys|roads|picture] [--all]
 *   npm run atlas -- look <target> [--layers scenes,places,regions,roads,rails,buildings,routes,sea,names] [--width 1600] [--out <png>]
 *   npm run atlas -- what <x,y>                    everything at a point (building, places, district, nearest street, scenes)
 *   npm run atlas -- about <id>                    a scene, place, building or way: what and where it is
 *   npm run atlas -- scenes [<group>]              every Book scene in play order, and where it happens
 *   npm run atlas -- route <from> <to> [--look]    the journey a token would make between two scenes, places, buildings or points
 *   npm run atlas -- move <scene> <place|building|x,y> [--dry-run] [--alone]   move where a scene happens, with its travel points and the options offering it, as the Story tab does
 *   npm run atlas -- road cut <way> [--between a,b] [--reason ...]  |  road cut-sea [--dry-run]  |  road join <x,y> <x,y> ... [--class footway]
 *   npm run atlas -- road undo <edit-id>
 *
 * A target is "all", an episode id (c1e1), a scene (a Book page id like c1e2-the-range, or a Scene Set id), a place id, a building id (16 hex),
 * a way id, "x,y" or "x,y,radius" (map px, 1 px = 1 m), or "box:x0,y0,x1,y1". Pictures go to tools/atlas/out/ (gitignored): open them, or Read them.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";

import { loadAtlas, REPO } from "./load.mjs";
import { checkAtlas, planAtlasLeg, AREAS } from "../../module/blank-inheritance/scripts/core/atlas/checks.mjs";
import { whatAt, resolve } from "../../module/blank-inheritance/scripts/core/atlas/query.mjs";
import { scenePoint } from "../../module/blank-inheritance/scripts/core/atlas/model.mjs";
import { lookSpec, lookTarget, LAYERS } from "./look.mjs";
import { formatMetres, formatMinutes } from "../../module/blank-inheritance/scripts/core/journey-checks.mjs";

const OUT = path.join(REPO, "tools", "atlas", "out");
const MARK = { error: "✖", warn: "▲", info: "·" };

function python() {
  for (const cmd of ["python", "python3", "py"]) {
    const r = spawnSync(cmd, ["--version"], { encoding: "utf8" });
    if (r.status === 0) return cmd;
  }
  throw new Error("no Python on the PATH: the picture is drawn by tools/atlas/render.py");
}

/** Draw a spec; returns the picture's path. */
export function renderSpec(spec, out) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const specFile = `${out}.spec.json`;
  fs.writeFileSync(specFile, JSON.stringify({ ...spec, out }));
  const r = spawnSync(python(), [path.join(REPO, "tools", "atlas", "render.py"), specFile], { encoding: "utf8", maxBuffer: 1 << 24 });
  fs.rmSync(specFile, { force: true });
  if (r.status !== 0) throw new Error(`the picture could not be drawn: ${(r.stderr || r.stdout || "").trim().split("\n").slice(-3).join(" ")}`);
  return out;
}

const slug = (s) => String(s).replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 60);

function printReport(report, { area = null, all = false } = {}) {
  const shown = report.issues.filter((i) => (!area || i.area === area) && (all || i.severity !== "info" || area));
  console.log(`Atlas check: ${report.counts.error} errors, ${report.counts.warn} warnings, ${report.counts.info} notes` +
    (report.sea.runs ? ` · sea-road audit: ${report.sea.runs} stretches over open sea, ${report.sea.present} still ridden` : ""));
  for (const a of AREAS) {
    const list = shown.filter((i) => i.area === a);
    if (!list.length) continue;
    console.log(`\n${a}`);
    const byId = new Map();
    for (const i of list) {
      if (!byId.has(i.id)) byId.set(i.id, []);
      byId.get(i.id).push(i);
    }
    for (const group of byId.values()) {
      for (const i of group) {
        const where = [i.where?.scene && `scene ${i.where.scene}`, i.where?.place && `place ${i.where.place}`, i.where?.way && `way ${i.where.way}`, Number.isFinite(i.where?.x) && `at ${Math.round(i.where.x)},${Math.round(i.where.y)}`].filter(Boolean).join(" · ");
        console.log(`  ${MARK[i.severity]} ${i.text}${where ? `  [${where}]` : ""}`);
      }
      if (group[0].hint && group[0].severity !== "info") console.log(`      → ${group[0].hint}`);
    }
  }
  const hidden = report.issues.filter((i) => (!area || i.area === area) && !shown.includes(i)).length;
  if (hidden) console.log(`\n(${hidden} notes not shown: --all, or --area <name>)`);
}

function describeScene(atlas, s) {
  const place = s.placeId ? atlas.places.get(s.placeId) : null;
  const where = s.offMap ? `meta place (${s.offMapLabel})` : place ? `${place.name} [${place.id}, ${place.tier}]${s.approximate ? " (approximate)" : ""}` : s.placeId ? `${s.placeId} (no such place!)` : "NO PLACE";
  return `${s.group === "haunts" ? "h" : ""}${String(s.order).padStart(2)} ${s.title.padEnd(26)} ${where}`;
}

async function main(argv) {
  const [command = "help", ...rest] = argv;
  const { values, positionals } = parseArgs({
    args: rest,
    allowPositionals: true,
    options: {
      json: { type: "boolean" }, all: { type: "boolean" }, area: { type: "string" }, layers: { type: "string" }, width: { type: "string" },
      out: { type: "string" }, look: { type: "boolean" }, "dry-run": { type: "boolean" }, between: { type: "string" }, reason: { type: "string" },
      class: { type: "string" }, note: { type: "string" }, min: { type: "string" }, "no-picture": { type: "boolean" }, alone: { type: "boolean" }
    }
  });
  if (command === "help" || command === "--help") {
    console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("*/")[0].replace(/^#!.*\n\/\*\*?/, "").replace(/^ \* ?/gm, ""));
    return 0;
  }

  const atlas = loadAtlas({ picture: !values["no-picture"] && command === "check" });

  if (command === "check") {
    const report = checkAtlas(atlas);
    if (values.json) console.log(JSON.stringify({ counts: report.counts, sea: report.sea, issues: report.issues }, null, 1));
    else printReport(report, { area: values.area ?? null, all: Boolean(values.all) });
    return report.counts.error ? 1 : 0;
  }

  if (command === "what") {
    const m = String(positionals[0] ?? "").match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (!m) throw new Error("what <x,y>: a point in map px");
    const w = whatAt(atlas, Number(m[1]), Number(m[2]));
    if (values.json) { console.log(JSON.stringify(w, null, 1)); return 0; }
    console.log(`${w.x}, ${w.y}: ${w.inContent ? (w.water === true ? "open water" : w.water === false ? "land" : "unknown ground") : "outside the mapped area"}`);
    if (w.building) console.log(`  building ${w.building.id}: ${w.building.kind}${w.building.use ? ` (${w.building.use})` : ""}, ${w.building.area} m²${w.building.metres ? `, ${w.building.metres} m away` : ""}${w.building.claimedBy ? `, already the story's ${w.building.claimedBy}` : ""}`);
    for (const p of w.places) console.log(`  in ${p.name} [${p.id}, ${p.tier}]`);
    if (w.street) console.log(`  nearest street: ${w.street.cls}${w.street.main ? " (a main street)" : ""}, ${w.street.metres} m`);
    for (const s of w.scenes) console.log(`  scene here: ${s.title} [${s.id}]`);
    if (w.nearPlaces.length) console.log(`  near: ${w.nearPlaces.map((p) => `${p.name} ${p.metres} m`).join(", ")}`);
    return 0;
  }

  if (command === "about") {
    const r = resolve(atlas, positionals[0]);
    if (!r) throw new Error(`nothing on the map is called ${positionals[0]}`);
    if (values.json) { console.log(JSON.stringify({ ...r, scene: r.scene ?? undefined, place: r.place ? { ...r.place, shape: undefined } : undefined, building: r.building ? { ...r.building, ring: undefined } : undefined }, null, 1)); return 0; }
    console.log(`${r.kind}: ${r.name}${r.point ? ` at ${Math.round(r.point.x)}, ${Math.round(r.point.y)}` : ""}`);
    if (r.scene) console.log(`  ${describeScene(atlas, r.scene)}\n  backdrop ${r.scene.backdrop} · scene list entry ${r.scene.setId ?? "none"} · ${r.scene.when ?? ""}`);
    if (r.place) {
      const users = atlas.usedBy.get(r.place.id) ?? [];
      console.log(`  ${r.place.tier} · ${r.place.kind ?? ""} · ${Math.round(r.place.areaM2)} m² · grid ${r.place.ref ?? "?"} · in ${r.place.withinRegionRef ?? "?"} · ${r.place.status ?? ""}${atlas.storyPlaces.has(r.place.id) ? ` · in the story's places (${atlas.storyPlaces.get(r.place.id)})` : ""}`);
      console.log(`  scenes here: ${users.length ? users.map((u) => u.title).join(", ") : "none"}`);
    }
    if (r.kind === "way") console.log(`  ${r.cut ? "cut from the network by an edit" : "ridden by tokens"}`);
    return 0;
  }

  if (command === "scenes") {
    const group = positionals[0] ?? null;
    let last = null;
    for (const s of atlas.scenes.filter((x) => !group || x.group === group)) {
      if (s.group !== last) { console.log(`\n${s.groupTitle} [${s.group}]`); last = s.group; }
      console.log(`  ${describeScene(atlas, s)}`);
    }
    if (atlas.unusedSetEntries.length && !group) console.log(`\n(${atlas.unusedSetEntries.length} scene list entries no Book page uses: ${atlas.unusedSetEntries.map((e) => e.id).join(", ")})`);
    return 0;
  }

  if (command === "route") {
    const [a, b] = positionals.map((t) => resolve(atlas, t));
    if (!a || !b) throw new Error("route <from> <to>: each a scene, place, building or x,y");
    const end = (r) => (r.kind === "scene" ? r.scene : { id: r.id, title: r.name, placeId: r.kind === "place" ? r.id : null, offMap: null, approximate: false, _point: r.point });
    const fromScene = end(a), toScene = end(b);
    const leg = { id: "route", kind: "cut", from: fromScene, to: toScene, label: `${a.name} → ${b.name}` };
    let result;
    if (fromScene.placeId && toScene.placeId) result = planAtlasLeg(atlas, leg);
    else {
      const route = atlas.router.plan({ start: a.point, end: b.point });
      result = { status: "routed", issues: [], metres: route.distance * atlas.metresPerPixel, runs: route.segments.map((s) => ({ mode: s.kind === "walk" ? "walk" : "ride", points: s.points })), modes: [], seconds: 0, realMinutes: 0 };
    }
    console.log(`${leg.label}: ${result.status}${result.metres ? `, ${formatMetres(result.metres)}` : ""}${result.seconds ? `, ${Math.round(result.seconds)} s to watch` : ""}${result.realMinutes ? `, about ${formatMinutes(result.realMinutes)} in the story` : ""}`);
    if (result.modes?.length) console.log(`  by ${result.modes.map((m) => `${m.mode} ${formatMetres(m.metres)}`).join(", ")}`);
    for (const i of result.issues) console.log(`  ${MARK[i.severity]} ${i.text}`);
    if (values.look && result.runs?.length) {
      const pts = result.runs.flatMap((r) => r.points);
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const pad = 250;
      const box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
      const spec = lookSpec(atlas, { kind: "box", name: leg.label, box }, { layers: ["places", "roads", "rails", "sea"], width: Number(values.width ?? 1400) });
      for (const run of result.runs) spec.layers.push({ type: "line", points: run.points.map((p) => [p.x, p.y]), colour: run.mode === "walk" ? [0, 0, 0, 200] : [0, 90, 255, 255], width: 5, dash: run.mode === "walk" });
      console.log(renderSpec(spec, values.out ?? path.join(OUT, `route-${slug(a.id)}-${slug(b.id)}.png`)));
    }
    return 0;
  }

  if (command === "look") {
    const target = lookTarget(atlas, positionals[0] ?? "all");
    if (!target) throw new Error(`nothing on the map is called ${positionals[0]}`);
    const layers = values.layers ? values.layers.split(",").map((s) => s.trim()).filter(Boolean) : null;
    const unknown = (layers ?? []).filter((l) => !LAYERS.includes(l));
    if (unknown.length) throw new Error(`unknown layer(s) ${unknown.join(", ")}: the layers are ${LAYERS.join(", ")}`);
    const needsReport = !layers || layers.includes("scenes") || layers.includes("routes");
    const report = needsReport ? checkAtlas(atlas) : null;
    const spec = lookSpec(atlas, target, { layers, width: Number(values.width ?? 1600), report });
    console.log(renderSpec(spec, values.out ?? path.join(OUT, `look-${slug(target.id)}.png`)));
    return 0;
  }

  if (command === "move" || command === "road") {
    const { runEdit } = await import("./edit.mjs");
    return runEdit(atlas, command, positionals, values);
  }

  throw new Error(`unknown command ${command}: try npm run atlas -- help`);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code ?? 0; }, (err) => {
    console.error(`atlas: ${err.message}`);
    process.exitCode = 2;
  });
}

export { main, scenePoint };
