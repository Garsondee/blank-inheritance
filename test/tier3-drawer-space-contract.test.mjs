// Tier 3 — the space beside the GM's left-hand drawer.
//
// Began as the Scene Runner rebuild's contract (2026-09-24). Ingram: "it needs
// to be wider to get more contents on screen and so the actual 'scene' part
// will have to shrink for the GM again." She runs a 4K screen at 150% display
// scaling (a 2560px page). The Runner was retired for the GM Book on
// 2026-10-25 (bd bi-jrj); the Book stands in the same place, so what this file
// still guards is the rest of the screen making room for it (bd bi-orp):
//   - a staged scene's camera and a Stagecraft stage are framed beside the
//     open drawer, never pinned (foundry/drawer-edge.mjs says where it ends);
//   - the theatre-of-the-mind stage and the console window fit the space the
//     open Book leaves, and only while it is open.
//
// Read as source, like every tier3-*-contract.test.mjs here: ApplicationV2
// destructures foundry.applications.api at module scope, so the adapter
// cannot be imported under plain node:test.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const moduleRoot = path.join(repoRoot, "module", "blank-inheritance");
const read = (...parts) => readFileSync(path.join(moduleRoot, ...parts), "utf8");

const camera = read("scripts", "foundry", "stage-camera.mjs");
const book = read("styles", "bi-book.css");

test("a staged scene's camera is never pinned: it is only framed (beside the drawer when open) and the viewer pans and zooms freely", () => {
  // Ingram, 2026-10-04: "We currently lock the camera position and zoom during scenes but that's a bad idea."
  assert.doesNotMatch(camera, /_constrainView\s*=/, "Canvas#_constrainView must not be overridden: that was the lock");
  assert.match(camera, /import \{ stageFrame \} from "\.\.\/core\/camera-fit\.mjs"/);
  assert.match(camera, /leftInset: drawerInset\(\)/);
  const inset = camera.match(/export function drawerInset\(\) \{[\s\S]*?\n\}/)?.[0];
  assert.ok(inset, "drawerInset is missing or no longer exported (the Stagecraft bridge reads it too)");
  // The drawer is the GM Book when it is open: foundry/drawer-edge.mjs decides, and a shut Book (and every player, who
  // has none) gets 0 there (test/book/drawer-edge.test.mjs).
  assert.match(inset, /return leftDrawerEdge\(globalThis\.document\);/, "drawerInset must ask the shared drawer edge");
  const refit = camera.match(/export function refitStageCamera\(\) \{[\s\S]*?\n\}/)?.[0];
  assert.match(refit, /canvas\.animatePan\(/, "the refit glides through Foundry's public pan; it does not pin");
  assert.match(camera, /export function syncCameraToScene\(\) \{[\s\S]*?canvas\.pan\(frame\)/);
});

test("a Stagecraft scene learns the drawer's width, the session rail and the deck as margins, and glides home beside them when they move", () => {
  // Ingram, 2026-11-21: "if I pull the Scene Runner from one side and the Foundry UI from the other side in the camera needs to
  // automatically frame itself to show as much of the scene as possible with a margin around the edge"
  const sc = read("scripts", "foundry", "stagecraft-bridge.mjs");
  assert.match(sc, /import \{ drawerInset \} from "\.\/stage-camera\.mjs"/);
  assert.match(sc, /api\?\.view\?\.setMargins\?\.\(\(\) => furnitureMargins\(\)\)/);
  const margins = sc.match(/export function furnitureMargins\(\) \{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.match(margins, /const out = \{ left: drawerInset\(\) \};/, "the Book down the left");
  assert.match(margins, /getElementById\("bi-session-rail"\)[\s\S]*out\.top = rail\.bottom;/, "the session rail across the top");
  assert.match(margins, /#bi-command-bar\.bi-deck[\s\S]*out\.bottom = Math\.max\(0, vh - plate\.top\);/, "the deck's faceplate along the bottom");
  assert.match(sc, /export function fitStageBesideRunner\(\) \{\s*return game\.modules\.get\(NS\)\?\.api\?\.view\?\.home\?\.\(\) === true;/);
});

test("the stage lays its portraits out BESIDE the open Book, not under it (players have no Book and are untouched)", () => {
  assert.match(
    book,
    /body\.bi-theme:has\(#bi-book\.bi-book--open\) #bi-stage\.bi-stage \{\s*padding-left: calc\(var\(--bi-book-width\) \+ 46px \+/,
    "the stage's left padding must be the open page plus its spine"
  );
});

test("the console window beside the open Book fits the space the Book leaves", () => {
  assert.match(book, /:has\(#bi-book\.bi-book--open\) \.bi-console-window-standalone \.bi-terminal \{\s*width: min\(1480px, calc\(100vw - var\(--bi-book-width\)/);
});

test("Foundry's left column slides clear of the open Book, and only while it is open", () => {
  assert.match(book, /body\.bi-theme:has\(#bi-book\.bi-book--open\) #ui-left \{\s*margin-left: calc\(var\(--bi-book-width\) \+ 46px\);/);
});
