// Zone outlines on the lit stage (render/three/overlay.mjs, render/canvas-art.mjs). Found in the 2026-11-21 audit's profile of a
// fast drag: while a card was over a zone, the whole painting-sized canvas of outlines (1920 x 960) was drawn afresh and sent to
// the graphics card twenty times a second, mipmaps and all. Now the outlines are redrawn only when a zone's state changes, and
// only the lit zone's marching dashes are animated, on a small canvas of their own over just that zone.

import { test } from "node:test";
import assert from "node:assert/strict";
import { recordingContext, calls, installFakeDom } from "./fake-canvas.mjs";
import { zoneKey, drawZoneOutlines, zoneDashBox, drawZoneDashes } from "../scripts/render/canvas-art.mjs";

const door = { id: "door", kind: "door", name: "Door", hint: "", shape: [[0.1, 0.2], [0.3, 0.2], [0.3, 0.5], [0.1, 0.5]] };
const bar = { id: "bar", kind: "spot", name: "Bar", hint: "", shape: [[0.5, 0.6], [0.8, 0.6], [0.8, 0.9], [0.5, 0.9]] };
const zones = [door, bar];
const lit = { door: "target", bar: "rest" };

test("zoneKey with timed: false ignores the clock, so a lit zone does not force the whole canvas to be drawn again", () => {
  assert.notEqual(zoneKey(zones, lit, "faint", 1.0), zoneKey(zones, lit, "faint", 1.2), "timed (the flat stage): the dashes march");
  assert.equal(zoneKey(zones, lit, "faint", 1.0, null, { timed: false }), zoneKey(zones, lit, "faint", 1.2, null, { timed: false }));
  assert.notEqual(zoneKey(zones, lit, "faint", 1, null, { timed: false }), zoneKey(zones, { door: "rest", bar: "rest" }, "faint", 1, null, { timed: false }), "a state that changes is still news");
});

test("drawZoneOutlines can leave one zone's dashes out (they are drawn elsewhere) and still draws everything else", () => {
  const all = recordingContext();
  drawZoneOutlines(all, 1000, 500, zones, lit, "strong", 0);
  const orange = (ctx) => calls(ctx, "stroke").filter((s) => String(s.with.strokeStyle).startsWith("rgba(255,150,70")).length;
  assert.equal(orange(all), 1, "the lit zone's bright dashes are drawn when nothing is skipped");
  const without = recordingContext();
  drawZoneOutlines(without, 1000, 500, zones, lit, "strong", 0, null, { skipDashes: new Set(["door"]) });
  assert.equal(orange(without), 0, "skipped: none of the lit zone's dashes");
  assert.equal(calls(without, "stroke").length, calls(all, "stroke").length - 2, "the other zone's two strokes are still there");
  assert.ok(calls(without, "fillText").some((c) => c.args[0] === "Door"), "the lit zone's name stays on the big canvas");
});

test("zoneDashBox covers the zone with room for the widest stroke, inside the canvas", () => {
  const box = zoneDashBox(door, 1000, 500);
  assert.deepEqual(box, { x: 92, y: 92, w: 216, h: 166 });
  const edge = zoneDashBox({ shape: [[0, 0], [1, 0], [1, 1]] }, 400, 200);
  assert.deepEqual(edge, { x: 0, y: 0, w: 400, h: 200 }, "clamped to the canvas");
});

test("drawZoneDashes draws only the lit zone's two dashed strokes, moved into its own small canvas", () => {
  const ctx = recordingContext();
  const box = zoneDashBox(door, 1000, 500);
  drawZoneDashes(ctx, door, zones, { cw: 1000, ch: 500, box, t: 0.5, setting: "strong" });
  assert.equal(calls(ctx, "stroke").length, 2);
  assert.deepEqual(calls(ctx, "translate")[0].args, [-box.x, -box.y]);
  assert.equal(calls(ctx, "stroke")[1].with.lineDashOffset, -30, "the dashes march with the clock, as on the big canvas");
  assert.deepEqual(calls(ctx, "clearRect")[0].args, [0, 0, box.w, box.h]);
});

/** A ZoneOutlines on a fake page, with the canvases it made in order (the first is a scratch canvas for measuring text). */
async function outlinesOf(list) {
  const fake = installFakeDom();
  const THREE = await import("three");
  const { ZoneOutlines } = await import("../scripts/render/three/overlay.mjs");
  const { makeRig } = await import("../scripts/core/rigspace.mjs");
  const { Tracker } = await import("../scripts/render/three/support.mjs");
  const rig = makeRig({ src: "x.webp", size: [1920, 960] }, { horizon: 0.5, floorFront: 0.9, depth: 1.1 });
  const scene = new THREE.Scene();
  const outlines = new ZoneOutlines({ scene, rig, zones: list, tracker: new Tracker() });
  return { outlines, scene, made: fake.made, restore: fake.restore };
}
const redraws = (canvas) => calls(canvas.getContext(), "clearRect").length;

test("ZoneOutlines: every zone has a small canvas of its own, and only a zone that changes is drawn again", async () => {
  const { outlines, scene, made, restore } = await outlinesOf(zones);
  try {
    const [, doorCanvas, barCanvas] = made;
    for (const c of [doorCanvas, barCanvas]) assert.ok(c.width < 600 && c.height < 500, `a small canvas, ${c.width} x ${c.height}, not the painting's 1920 x 960`);
    for (let i = 0; i < 40; i++) outlines.update(lit, "faint", i / 60);
    const marched = redraws(doorCanvas);
    assert.ok(marched >= 12 && marched <= 15, `the lit door's dashes march twenty times a second: ${marched} redraws in two thirds of a second`);
    assert.equal(redraws(barCanvas), 1, "the bar, at rest the whole time, was drawn once");
    outlines.update({ door: "rest", bar: "rest" }, "faint", 1);
    assert.equal(redraws(doorCanvas), marched + 1, "the card left the door: the door is drawn again, once");
    assert.equal(redraws(barCanvas), 1, "and the bar is not touched");
    assert.equal(outlines.layers.get("door").tex.generateMipmaps, false, "shown at about its own size: no mipmaps to make at each upload");
    assert.equal(scene.children.filter((c) => c.isMesh).length, 2, "one plane a zone, and no painting-sized one on a scene with no fight board");
  } finally {
    restore();
  }
});

test("ZoneOutlines: a zone with nothing to show (a chalk zone at rest) is hidden, and shown when chalk comes near", async () => {
  const chalkZone = { id: "wall", kind: "chalk", name: "", hint: "", shape: [[0.2, 0.1], [0.4, 0.1], [0.4, 0.3], [0.2, 0.3]] };
  const { outlines, restore } = await outlinesOf([chalkZone]);
  try {
    outlines.update({ wall: "rest" }, "faint", 0);
    assert.equal(outlines.layers.get("wall").mesh.visible, false);
    outlines.update({ wall: "near" }, "faint", 0.1);
    assert.equal(outlines.layers.get("wall").mesh.visible, true);
  } finally {
    restore();
  }
});

test("ZoneOutlines on a fight board: the board's canvas is drawn when the board changes; a lit position marches on a small one", async () => {
  const a = { id: "a", kind: "area", name: "Walkway", hint: "", shape: [[0.1, 0.6], [0.4, 0.6], [0.4, 0.9], [0.1, 0.9]] };
  const b = { id: "b", kind: "area", name: "Grate", hint: "", shape: [[0.6, 0.6], [0.9, 0.6], [0.9, 0.9], [0.6, 0.9]] };
  const { outlines, made, restore } = await outlinesOf([a, b, door]);
  try {
    const boardCanvas = made[made.length - 1];
    assert.equal(boardCanvas.width, 1920, "a painting-sized canvas, only because this scene has positions");
    const board = { counts: { a: 1, b: 0 }, downs: {}, bands: [{ a: "a", b: "b" }] };
    for (let i = 0; i < 30; i++) outlines.update({ a: "target", b: "rest", door: "rest" }, "faint", i / 60, board);
    assert.equal(redraws(boardCanvas), 1, "half a second with a card over a position: the board was drawn once");
    assert.equal(outlines.liveCount, 1, "the lit position's dashes are on a canvas of their own");
    assert.equal(outlines.layers.get("a").mesh.visible, false, "a position's own small canvas stands aside while the board draws it");
    outlines.update({ a: "rest", b: "target", door: "rest" }, "faint", 1, { ...board, counts: { a: 0, b: 1 } });
    assert.equal(redraws(boardCanvas), 2, "the card moved to the other position: the board is drawn again, once");
    outlines.update({ a: "rest", b: "rest", door: "rest" }, "faint", 1.1, null);
    assert.equal(outlines.board.mesh.visible, false, "the board put away");
    assert.equal(outlines.liveCount, 0);
    assert.equal(outlines.layers.get("a").mesh.visible, true, "the positions are ordinary zones again");
  } finally {
    restore();
  }
});
