// A scene switch a slow screen dropped gets one retry (QA Q1, 2026-11-24, Intake Medicals in the playtest rig: Go live about six
// seconds after the previous scene, and a CPU-only player stayed on the old scene for two and a half minutes). The pure rules
// are core/scene-retry.mjs; the Foundry layer foundry/scene-retry.mjs; and Foundry's own guard, which drops the switch, is
// read from its source here so that a Foundry update that changes it is noticed. The live replay is
// tools/playtest/checks/scene-retry-check.mjs.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { noteRequest, retryOnReady, retryState } from "../module/blank-inheritance/scripts/core/scene-retry.mjs";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("a switch asked for while the canvas was loading is viewed once the canvas is ready on the old scene", () => {
  const s = noteRequest(retryState(), "intake", true);
  assert.equal(retryOnReady(s, "home"), "intake", "the old scene finished drawing: view the new one");
  assert.equal(retryOnReady(s, "home"), null, "only once");
});

test("nothing is retried that was not dropped: an idle canvas, or the canvas already showing it", () => {
  assert.equal(retryOnReady(noteRequest(retryState(), "intake", false), "home"), null, "asked while idle: Foundry's own view() went through");
  assert.equal(retryOnReady(noteRequest(retryState(), "intake", true), "intake"), null, "it was loading the new one itself");
  assert.equal(retryOnReady(retryState(), "home"), null, "nothing asked: the client never follows the active scene by itself (the Book's splits)");
});

test("the latest request wins, and an idle one clears an older wait", () => {
  const s = noteRequest(retryState(), "a", true);
  noteRequest(s, "b", true);
  assert.equal(retryOnReady(s, "home"), "b");
  const t = noteRequest(retryState(), "a", true);
  noteRequest(t, "b", false);
  assert.equal(retryOnReady(t, "b"), null);
});

test("Foundry's guard is still there: view() returns early while loading, and activations and pulls both go through view()", () => {
  const root = "foundryvtt/Foundry Virtual Tabletop/resources/app/client/documents";
  if (!existsSync(new URL(`../${root}/scene.mjs`, import.meta.url))) return;   // the Foundry tree is gitignored
  // and canvasReady is called before loading is cleared, which is why the retry waits (foundry/scene-retry.mjs)
  const board = read("foundryvtt/Foundry Virtual Tabletop/resources/app/client/canvas/board.mjs");
  assert.ok(board.indexOf('Hooks.call("canvasReady", this);') < board.indexOf("this.loading = false;", board.indexOf('Hooks.call("canvasReady", this);')), "canvasReady comes before loading is cleared");
  const scene = read(`${root}/scene.mjs`);
  const view = scene.slice(scene.indexOf("async view(options={})"), scene.indexOf("async view(options={})") + 400);
  assert.match(view, /if \( canvas\.loading \) \{\s*return ui\.notifications\.warn\("You cannot switch Scenes until resources finish loading/, "the guard that drops a switch");
  assert.match(scene, /_onActivate\(active, operation\) \{\s*if \( active \) this\.view\(operation\.viewOptions\);/, "an activation is a view()");
  const scenes = read(`${root}/collections/scenes.mjs`);
  assert.match(scenes, /socket\.on\("pullToScene", this\.#pullToScene\.bind\(this\)\)/);
  assert.match(scenes, /#pullToScene\(sceneId, viewOptions\) \{\s*const scene = game\.scenes\.get\(sceneId\);\s*if \( scene \) scene\.view\(viewOptions\);/, "a pull is a view()");
});

test("the Foundry layer notes activations and pulls with the canvas's loading state, retries on canvasReady, and is registered", () => {
  const layer = read("module/blank-inheritance/scripts/foundry/scene-retry.mjs");
  assert.match(layer, /Hooks\.on\("updateScene", \(scene, changes\) => \{\s*if \(changes\?\.active === true\) noteRequest\(state, scene\.id, canvas\?\.loading === true\);/);
  assert.match(layer, /game\.socket\?\.on\?\.\("pullToScene", \(sceneId\) => noteRequest\(state, sceneId, canvas\?\.loading === true\)\)/);
  assert.match(layer, /Hooks\.on\("canvasReady", \(c\) => \{\s*const id = retryOnReady\(state, c\?\.scene\?\.id \?\? null\);/);
  assert.doesNotMatch(layer, /game\.scenes\.active\b/, "never follows the active scene of its own accord");
  // the first rig replay (2026-11-24): a view() from inside canvasReady was dropped too, because Foundry clears
  // canvas.loading only after calling the hook; the retry waits for it
  assert.match(layer, /if \(canvas\?\.loading === true && left > 0\) return setTimeout/);
  assert.match(layer, /if \(asked !== retries \|\| state\.pending\) return;/, "a newer switch wins");
  const entry = read("module/blank-inheritance/scripts/blank-inheritance.mjs");
  assert.match(entry, /import \{ registerSceneRetry \} from "\.\/foundry\/scene-retry\.mjs";/);
  assert.match(entry, /\n {2}registerSceneRetry\(\);/);
});
