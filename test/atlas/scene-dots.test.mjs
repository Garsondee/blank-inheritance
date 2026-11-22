// The GM Book's scenes as draggable dots in Foundry (module core/atlas/scene-dots.mjs, design/atlas.md section 8). Ingram, 2026-11-21: "dragging a
// 'Scene' location from one place in the city to a different building or different place might be a quick workflow for me too", in Foundry. The pure
// half here; the layer's drag in test/tier4-location-draw-layer.test.mjs ("scene dots"); the editor's wiring is held at the bottom of this file.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { sceneDots, layoutDots, dotAt, severityBySlot, dotNumber } from "../../module/blank-inheritance/scripts/core/atlas/scene-dots.mjs";
import { worldInputs } from "./fixture.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const stand = { school: { x: 50, y: 50 }, hall: { x: 150, y: 50 }, ell: { x: 40, y: 340 } };

test("one dot per Book page that stands somewhere, in play order, at its place's stand point", () => {
  const { book, sceneSet } = worldInputs();
  const dots = sceneDots({ book, sceneSet, standOf: (id) => stand[id] ?? null });
  assert.deepEqual(dots.map((d) => [d.sceneId, d.number, d.locationId]), [["p-one", "1", "school"], ["p-two", "2", "hall"], ["h-one", "h1", "ell"]]);
  assert.equal(dots[0].key, "scene:s-one");
  assert.equal(dots[1].severity, "warn", "an approximate place is amber");
  assert.equal(dots.find((d) => d.sceneId === "p-three"), undefined, "a scene off the map has no dot");
  assert.equal(dots.find((d) => d.sceneId === "p-four"), undefined, "nor does a scene with no place yet (the Story list shows it as a gap)");
});

test("the Story's slot wins over the repo: a placement waiting to be pulled moves the dot, half-drawn as pending", () => {
  const { book, sceneSet } = worldInputs();
  const slotOf = (key) => (key === "scene:s-one" ? { slot: { key, locationId: "hall", state: "ok", location: { pending: true } } } : null);
  const dots = sceneDots({ book, sceneSet, slotOf, standOf: (id) => stand[id] ?? null });
  const one = dots.find((d) => d.sceneId === "p-one");
  assert.equal(one.locationId, "hall");
  assert.equal(one.pending, true);
});

test("dots that share a place fan out round it, each still pointing at the place", () => {
  const dots = [{ key: "a", image: { x: 10, y: 10 } }, { key: "b", image: { x: 10, y: 10 } }, { key: "c", image: { x: 99, y: 99 } }];
  const laid = layoutDots(dots, (p) => ({ x: p.x * 2, y: p.y * 2 }), 5);
  const [a, b, c] = laid;
  assert.deepEqual(a.at, { x: 20, y: 20 });
  assert.notDeepEqual([a.x, a.y], [b.x, b.y], "two scenes at one place are two dots");
  assert.ok(Math.abs(Math.hypot(a.x - 20, a.y - 20) - 5) < 1e-9);
  assert.deepEqual([c.x, c.y], [198, 198], "a scene alone sits on its place");
});

test("a press finds the nearest dot within reach, and nothing beyond it", () => {
  const laid = [{ key: "a", x: 0, y: 0 }, { key: "b", x: 10, y: 0 }];
  assert.equal(dotAt(laid, 8, 0, 6).key, "b");
  assert.equal(dotAt(laid, 50, 50, 6), null);
});

test("a dot is red for a gap or a broken place, amber for an approximate one, and takes a journey's problem at its own severity", () => {
  const story = { groups: [{ rows: [
    { place: { key: "scene:gap", state: "gap" } },
    { place: { key: "scene:near", state: "approximate" } },
    { place: { key: "scene:fine", state: "ok" } }
  ] }] };
  const analysis = { issues: [{ slotKey: "scene:fine", severity: "warn" }, { slotKey: "scene:near", severity: "error" }, { slotKey: "scene:fine", severity: "info" }] };
  const sev = severityBySlot(story, analysis);
  assert.equal(sev.get("scene:gap"), "error");
  assert.equal(sev.get("scene:near"), "error", "the worse of the two");
  assert.equal(sev.get("scene:fine"), "warn");
  assert.equal(dotNumber({ groupKind: "haunts", order: 3 }), "h3");
});

// ---- the editor's wiring, read from the source (the live check, tools/atlas/foundry-dots-check.mjs, drives it for real) -----------------------------

const editor = fs.readFileSync(path.join(REPO, "module/blank-inheritance/scripts/foundry/location-editor.mjs"), "utf8");
const template = fs.readFileSync(path.join(REPO, "module/blank-inheritance/templates/location-editor/story.hbs"), "utf8");
const lang = JSON.parse(fs.readFileSync(path.join(REPO, "module/blank-inheritance/lang/en.json"), "utf8")).BLANKINHERITANCE.LocationEditor;

test("the editor feeds the dots from the Book and the Story view, and a drop goes the way a Pick on the map does", () => {
  assert.match(editor, /layer\.setSceneDots\(dots, \{ onDrop: \(dot, pick\) => this\.#onDotDrop\(dot, pick\), onClick: \(dot\) => this\.#openSlotEditor\(dot\.key\) \}\)/);
  const drop = editor.slice(editor.indexOf("#onDotDrop(dot, pick) {"), editor.indexOf("static #onToggleOnlyGaps"));
  assert.match(drop, /if \(pick\.building\) this\.#adoptFromStory\(entry, pick\.building\);/, "a real building is adopted, as a pick adopts it");
  assert.match(drop, /this\.#stagePlace\(entry, \{ locationId: pick\.locationId, name: pick\.name, tier: pick\.tier \}\);/, "a place is staged, as a pick stages it: judged, then one Save");
  assert.doesNotMatch(drop, /saveLocationEdit|confirmStage/, "a drop never writes by itself");
});

test("the Story tab has the Scene dots switch, remembered with the others, and every string the dots say exists", () => {
  assert.match(template, /data-action="toggleDots"/);
  assert.match(editor, /toggleDots: LocationEditorApplication\.#onToggleDots/);
  assert.match(editor, /dots: this\.#showDots \}\);/);
  assert.equal(typeof lang.Story.Dots, "string");
  for (const key of ["Hover", "Dragging", "Over", "Nothing", "ARealBuilding", "NoSlot"]) assert.equal(typeof lang.Dots[key], "string", key);
});
