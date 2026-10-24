// The lighting desk's look applied to the three.js room (render/three/world.mjs): lanterns, ambient, footlights and
// haze, built and checked without a graphics card (three.js's own scene-graph objects need no WebGL context; only its
// WebGLRenderer does, which three-world.test.mjs's own header note already relies on).

import { test } from "node:test";
import assert from "node:assert/strict";
import { describeScene } from "../scripts/core/scene.mjs";
import { makeRig } from "../scripts/core/rigspace.mjs";
import { World } from "../scripts/render/three/world.mjs";
import { Tracker } from "../scripts/render/three/support.mjs";
import { noise1 } from "../scripts/core/diorama.mjs";
import { identityLook, withLook } from "../scripts/core/looks.mjs";
import { RAW_SCENE } from "./fixture.mjs";

const { scene } = describeScene(RAW_SCENE);
const rig = makeRig(scene.painting, scene.rig);

function buildWorld({ dust = 0, footlights = true } = {}) {
  return new World({ scene, rig, tracker: new Tracker(), softDot: null, settings: { shadows: false, footlights, dust } }).build({ width: 4, height: 2 });
}

test("a freshly built room starts at the identity look: lantern and ambient levels match the scene's own authored numbers", async () => {
  const world = await buildWorld();
  world.update(0);
  const L = world.lights[0];
  const expected = L.userData.base * (1 + L.userData.flicker * noise1(0 * L.userData.hz, L.userData.seed));
  assert.ok(Math.abs(L.intensity - expected) < 1e-6);
  assert.equal(world.ambient.intensity, scene.ambient, "no footlights on by default, no look override: the scene's own ambient");
});

test("setLook's lanterns.level and master both scale every lantern's intensity, together", async () => {
  const world = await buildWorld();
  const t = 3.7;
  world.setLook(withLook(identityLook(), { master: 0.5, lanterns: { level: 0.4 } }));
  world.update(t);
  const L = world.lights[0];
  const expected = L.userData.base * (0.5 * 0.4) * (1 + L.userData.flicker * 1 * noise1(t * L.userData.hz, L.userData.seed));
  assert.ok(Math.abs(L.intensity - expected) < 1e-6);
});

test("setLook's lanterns.flicker scales the flicker term alone, and master=0 (blackout) zeroes every lantern outright", async () => {
  const world = await buildWorld();
  world.setLook(withLook(identityLook(), { lanterns: { flicker: 0 } }));
  world.update(5);
  for (const L of world.lights) assert.equal(L.intensity, L.userData.base, "flicker silenced: exactly the base intensity");

  world.setLook(withLook(identityLook(), { master: 0 }));
  world.update(5);
  for (const L of world.lights) assert.equal(L.intensity, 0);
});

test("setLook's lanterns.colour recolours every lantern, and leaving it null restores each one's own authored colour", async () => {
  const world = await buildWorld();
  const original = world.lights.map((L) => L.color.clone());
  world.setLook(withLook(identityLook(), { lanterns: { colour: [255, 0, 0] } }));
  world.update(0);
  for (const L of world.lights) assert.ok(Math.abs(L.color.r - 1) < 1e-6 && L.color.g === 0 && L.color.b === 0);

  world.setLook(identityLook());
  world.update(0);
  world.lights.forEach((L, i) => assert.ok(L.color.equals(original[i]), `lantern ${i} restored to its own colour`));
});

test("setLook's cards.footlights overrides the scene's own authored default only when it has an opinion", async () => {
  const world = await buildWorld({ footlights: true }); // the TIER supports them; the scene itself authored none
  assert.equal(world.footlightsOn, false, "the scene's own default (RAW_SCENE names no footlights) wins with no look set");

  world.setLook(withLook(identityLook(), { cards: { footlights: true } }));
  assert.equal(world.footlightsOn, true, "an explicit true overrides the scene's default");

  world.setLook(identityLook()); // footlights: null, "no opinion"
  assert.equal(world.footlightsOn, false, "back to the scene's own default once the look has no opinion again");
});

test("setLook's cards.ambient and cards.ambientColour scale and recolour the room's ambient wash", async () => {
  const world = await buildWorld();
  world.setLook(withLook(identityLook(), { cards: { ambient: 0.5, ambientColour: [10, 20, 30] } }));
  assert.ok(Math.abs(world.ambient.intensity - scene.ambient * 0.5) < 1e-6);
  assert.ok(Math.abs(world.ambient.color.r - 10 / 255) < 1e-6);
  assert.ok(Math.abs(world.ambient.color.g - 20 / 255) < 1e-6);
  assert.ok(Math.abs(world.ambient.color.b - 30 / 255) < 1e-6);

  world.setLook(identityLook());
  assert.equal(world.ambient.color.getHex(), 0xffd2a0, "restored once the look has no colour opinion");
});

test("setLook's haze.dust scales the dust's own authored opacity", async () => {
  const world = await buildWorld({ dust: 10 });
  const base = world.dust.material.opacity;
  world.setLook(withLook(identityLook(), { haze: { dust: 0.3 } }));
  world.update(0);
  assert.ok(Math.abs(world.dust.material.opacity - base * 0.3) < 1e-6);
});
