// The landing scene after the old plot left (Boss Agent's decision, 2026-11-23, D154, card bi-a67.1): the scene set's one
// landing scene, "Blank Inheritance", with no story on it, on the Plot 2.0 painting of the whole city and the artificial island
// (Ingram the same day: first From Up Here's picture, "it'll be fine as a landing page"; then, side by side with the 2.0
// painting, "I prefer the new one"). It stays the landing. Retiring the scene the
// table is on sends the table there, and induction puts new characters there.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { sceneSetPlan, validateSceneSet } from "../module/blank-inheritance/scripts/core/generators/scene-set.mjs";
import { MODULE_ID } from "../module/blank-inheritance/scripts/core/retire.mjs";
import { retireDocument } from "../module/blank-inheritance/scripts/foundry/retire.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(path.join(root, "data", "campaign", "scene-set.json"), "utf8"));

test("the scene set's one landing scene: the 2.0 painting of the city, a neutral title, its own group, off the map, no story", () => {
  // the gazetteer as the sync has it: every place a scene is sited at that is a location file (2.0 scenes are sited too)
  const locations = new Map(manifest.scenes.filter((s) => s.locationRef && existsSync(path.join(root, "data", "locations", `${s.locationRef}.json`))).map((s) => [s.locationRef, {}]));
  assert.deepEqual(validateSceneSet(manifest, { locations }), []);
  const landings = manifest.scenes.filter((s) => s.kind === "landing");
  assert.deepEqual(landings.map((s) => s.id), ["lobby"]);
  const lobby = landings[0];
  assert.equal(lobby.name, "Blank Inheritance");
  assert.equal(lobby.art, "place-from-up-here", "the whole city and the island, the 2.0 painting Ingram chose");
  assert.equal(lobby.group, "lobby");
  assert.equal(manifest.groups.find((g) => g.id === "lobby")?.numbered, false, "no play-order number in front of its name");
  assert.equal(lobby.offMap?.reason, "out-of-character", "nobody travels to it: off the map on purpose, never placeless");
  for (const field of ["briefRef", "locationRef", "blurb"]) assert.equal(field in lobby, false, `the lobby carries no ${field}`);
  const plan = sceneSetPlan(manifest, (id) => `id-${id}`).find((p) => p.sourceId === "lobby");
  assert.equal(plan.isLanding, true);
  assert.equal(plan.data.name, "Blank Inheritance");
  assert.equal(plan.data.levels[0].background.src, "modules/blank-inheritance/assets/scenes/place-from-up-here.webp");
});

// A Scene as foundry/scene-build.mjs leaves it: the plan's kind stamped as a module flag.
function fakeScene({ id, name, kind, active = false }) {
  return {
    id,
    name,
    active,
    documentName: "Scene",
    ownership: {},
    flags: { [MODULE_ID]: { sourceId: id, ...(kind ? { kind } : {}) } },
    activated: 0,
    updates: [],
    getFlag(module, key) { return this.flags?.[module]?.[key]; },
    async activate() { this.activated += 1; for (const s of world) s.active = s === this; },
    async update(data) { this.updates.push(data); },
    async unsetFlag(module, key) { delete this.flags[module][key]; }
  };
}
let world = [];

test("with only the lobby in the scene set, retiring the scene the table is on moves the table to the lobby", async () => {
  const landing = sceneSetPlan(manifest, (id) => `id-${id}`).find((p) => p.isLanding);
  const lobby = fakeScene({ id: landing.data._id, name: landing.data.name, kind: landing.kind });
  const old = fakeScene({ id: "old-scene", name: "11. Flood Tunnel Clearance", kind: "beat", active: true });
  world = [lobby, old];

  const saved = { game: globalThis.game, Folder: globalThis.Folder };
  globalThis.game = {
    user: { isGM: true },
    scenes: { find: (fn) => world.find(fn), get: (id) => world.find((s) => s.id === id) },
    folders: { get: () => null }
  };
  globalThis.Folder = { create: async (data) => ({ id: data._id, ...data }) };
  try {
    const name = await retireDocument(old, { reason: "its source left the build" });
    assert.equal(name, "11. Flood Tunnel Clearance");
    assert.equal(lobby.activated, 1, "the table is sent to the lobby");
    assert.equal(lobby.active, true);
    assert.equal(old.active, false);
    assert.equal(old.updates.length, 1, "the old scene is retired into its folder, not deleted");
    assert.ok(old.updates[0].folder, "it moved into the retired folder");

    // Retiring a scene the table is not on leaves the table where it is.
    const other = fakeScene({ id: "other", name: "Another", kind: "beat" });
    world.push(other);
    await retireDocument(other, { reason: "its source left the build" });
    assert.equal(lobby.activated, 1, "no second move when the retired scene was not the one in play");
  } finally {
    globalThis.game = saved.game;
    globalThis.Folder = saved.Folder;
    world = [];
  }
});

// The first landing code's own lobby ("Directorate HQ — Lobby", made unflagged at a deterministic id by
// foundry/landing-scene.mjs when a world had no authored landing) is retired by the sync once the authored landing exists
// (Boss Agent, 2026-11-23). Found in the playtest rig, made 2026-10-06.

import { FALLBACK_LOBBY_SEED, isStrayFallbackLobby } from "../module/blank-inheritance/scripts/core/retire.mjs";
import { deriveFoundryId } from "../module/blank-inheritance/scripts/core/ids.mjs";

test("the stray fallback lobby is recognised only by its deterministic id with no module flags, and only once a real landing exists", async () => {
  const fallbackId = await deriveFoundryId(FALLBACK_LOBBY_SEED);
  const opts = { fallbackId, authoredLandingExists: true };
  assert.equal(isStrayFallbackLobby({ id: fallbackId, moduleFlags: undefined }, opts), true);
  assert.equal(isStrayFallbackLobby({ id: fallbackId, moduleFlags: {} }, opts), true);
  assert.equal(isStrayFallbackLobby({ id: fallbackId, moduleFlags: { sourceId: "x" } }, opts), false, "a flagged scene at that id is ours, not the stray");
  assert.equal(isStrayFallbackLobby({ id: "someOtherId0000", moduleFlags: undefined }, opts), false, "a hand-made scene with no flags is never touched");
  assert.equal(isStrayFallbackLobby({ id: fallbackId }, { fallbackId, authoredLandingExists: false }), false, "while it is the only landing there is, it stays");
  assert.equal(isStrayFallbackLobby(null, opts), false);
});

test("the sync's orphan sweep retires the stray lobby (never deletes it), and landing-scene.mjs builds it from the same seed", () => {
  const scripts = path.join(root, "module", "blank-inheritance", "scripts", "foundry");
  const build = readFileSync(path.join(scripts, "scene-build.mjs"), "utf8");
  const fn = build.match(/export async function retireOrphanedScenes\([\s\S]*?\n\}/)?.[0];
  assert.ok(fn, "retireOrphanedScenes is missing");
  assert.match(fn, /deriveFoundryId\(FALLBACK_LOBBY_SEED\)/);
  const check = fn.indexOf("isStrayFallbackLobby(");
  assert.ok(check > -1 && check < fn.indexOf("retireDocument(scene"), "the stray is recognised before anything is retired");
  assert.match(fn, /"adopted"\)\) \{\s*\n\s*if \(!strayLobby\) \{\s*\n\s*kept\.push\(scene\.name\);\s*\n\s*continue;/, "the keep guard lets the stray through, and only the stray");
  assert.doesNotMatch(fn, /\.delete\(\)/, "retired, never deleted");
  const landing = readFileSync(path.join(scripts, "landing-scene.mjs"), "utf8");
  assert.match(landing, /const LANDING_SCENE_SOURCE_ID = FALLBACK_LOBBY_SEED;/, "one seed for the lobby it builds and the lobby the sync retires");
});
