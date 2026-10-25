// Tier 3 — the Scene Runner rebuild, 2026-09-24.
//
// Ingram: "Look at the Scene Runner UI / UX. Reconsider it carefully. What
// works? What doesn't work? What could be better? What could be added? What
// should be taken away?... it needs to be wider to get more contents on
// screen and so the actual 'scene' part will have to shrink for the GM
// again." She runs a 4K screen at 150% display scaling (a 2560px page).
//
// What the rebuild is, and what each assertion below guards:
//   - a wide drawer (about 43% of the screen, draggable) laid out as columns
//     — the script, the people, the kit — under a header that never scrolls
//     and above a note bar that is always there;
//   - one line per beat, with the beat being run open, and each degree of
//     success showing its authored consequence (never shown before);
//   - the result a player rolls from a posted check records itself against
//     its beat, filling a gap and never overwriting the GM's own call;
//   - the stage, the rail and a staged scene's camera all fit themselves to
//     the space beside the drawer;
//   - opening the runner never wipes what it had loaded.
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
// 2026-10-05: a check runs in the check console (foundry/check-console.mjs) from its pill in the beat's line.
const consoleSrc = read("scripts", "foundry", "check-console.mjs");
const gmHbs = read("templates", "check-console", "gm.hbs");
const css = read("styles", "bi-components.css");
const bridge = read("styles", "bi-foundry-bridge.css");
const tokens = read("styles", "bi-tokens.css");

const withoutComments = (text) => text.replace(/\{\{!--[\s\S]*?--\}\}/g, "");

/* ---------------------------------------------------------------- */
/*  Wider, and the space beside it                                   */
/* ---------------------------------------------------------------- */

test("the drawer is a share of the screen now, not a 560px strip -- and never so wide the deck cannot fit beside it", () => {
  const token = tokens.match(/--bi-runner-width:\s*([^;]+);/);
  assert.ok(token, "--bi-runner-width is gone from bi-tokens.css");
  assert.doesNotMatch(token[1], /(^|[^0-9])560px/, "the old 560px cap is back");
  assert.match(token[1], /43vw/);
  assert.match(token[1], /calc\(100vw - 880px\)/, "the canvas beside the drawer must keep room for the deck at its smallest scale");
});

test("a staged scene's camera is never pinned: it is only framed (beside the drawer when open) and the viewer pans and zooms freely", () => {
  // Ingram, 2026-10-04: "We currently lock the camera position and zoom during scenes but that's a bad idea."
  assert.doesNotMatch(camera, /_constrainView\s*=/, "Canvas#_constrainView must not be overridden: that was the lock");
  assert.match(camera, /import \{ stageFrame \} from "\.\.\/core\/camera-fit\.mjs"/);
  assert.match(camera, /leftInset: drawerInset\(\)/);
  const inset = camera.match(/export function drawerInset\(\) \{[\s\S]*?\n\}/)?.[0];
  assert.ok(inset, "drawerInset is missing or no longer exported (the Stagecraft bridge reads it too)");
  // Since the GM Book, the drawer is whichever is open, the Book or the Runner: foundry/drawer-edge.mjs decides, and a
  // shut drawer (and every player, who has none) gets 0 there (test/book/drawer-edge.test.mjs).
  assert.match(inset, /return leftDrawerEdge\(globalThis\.document\);/, "drawerInset must ask the shared drawer edge");
  const refit = camera.match(/export function refitStageCamera\(\) \{[\s\S]*?\n\}/)?.[0];
  assert.match(refit, /canvas\.animatePan\(/, "the refit glides through Foundry's public pan; it does not pin");
  assert.match(camera, /export function syncCameraToScene\(\) \{[\s\S]*?canvas\.pan\(frame\)/);
});

test("a Stagecraft scene learns the drawer's width as a margin, and glides home beside it when the drawer moves", () => {
  const sc = read("scripts", "foundry", "stagecraft-bridge.mjs");
  assert.match(sc, /import \{ drawerInset \} from "\.\/stage-camera\.mjs"/);
  assert.match(sc, /api\?\.view\?\.setMargins\?\.\(\(\) => \(\{ left: drawerInset\(\) \}\)\)/);
  assert.match(sc, /export function fitStageBesideRunner\(\) \{\s*return game\.modules\.get\(NS\)\?\.api\?\.view\?\.home\?\.\(\) === true;/);
});

test("the stage lays its portraits out BESIDE an open drawer, not under it (players have no drawer and are untouched)", () => {
  assert.match(
    bridge,
    /body\.bi-theme:has\(#bi-scene-runner \.bi-runner-shell--open\) #bi-stage\.bi-stage \{\s*padding-left: calc\(var\(--bi-runner-width\) \+/
  );
});

test("the console window beside an open drawer fits the space the drawer leaves", () => {
  assert.match(bridge, /:has\(#bi-scene-runner \.bi-runner-shell--open\) \.bi-console-window-standalone \.bi-terminal \{\s*width: min\(1480px, calc\(100vw - var\(--bi-runner-width\)/);
});

/* ---------------------------------------------------------------- */
/*  Columns                                                          */
/* ---------------------------------------------------------------- */

test("the columns come from CONTAINER queries on the drawer, with the grid on a child of the container, never the container itself", () => {
  assert.match(css, /\.bi-runner \{[^}]*container-type: inline-size;[^}]*container-name: bi-runner;/);
  assert.doesNotMatch(css.match(/\.bi-runner \{[^}]*\}/)[0], /display:\s*grid/, "a grid on the query container itself is the track-sizing bug the V1 console hit");
  assert.match(css, /@container bi-runner \(min-width: 760px\) \{\s*\.bi-runner__cols \{\s*display: grid;/);
  assert.match(css, /@container bi-runner \(min-width: 1320px\)/);
  // Every track minmax(0, ...) so unbroken text can never widen a column.
  for (const tracks of css.matchAll(/\.bi-runner__cols \{[^}]*grid-template-columns: ([^;]+);/g)) {
    for (const track of tracks[1].split(/\s(?=minmax)/)) assert.match(track.trim(), /^minmax\(0,/, `a column track that can grow past its share: ${track}`);
  }
});

/* ---------------------------------------------------------------- */
/*  The running order                                                */
/* ---------------------------------------------------------------- */

/* ---------------------------------------------------------------- */
/*  Rolls come back by themselves                                    */
/* ---------------------------------------------------------------- */

/* ---------------------------------------------------------------- */
/*  People                                                           */
/* ---------------------------------------------------------------- */

/* ---------------------------------------------------------------- */
/*  Opening the runner never loses what it had                        */
/* ---------------------------------------------------------------- */

test("every class the rebuild introduced is real CSS", () => {
  for (const cls of [
    "bi-runner__cols", "bi-runner__script", "bi-runner__side", "bi-runner__people", "bi-runner__kit",
    "bi-runner__beat-row", "bi-runner__beat-summary", "bi-runner__beat-chips", "bi-runner__beat--now", "bi-runner__now",
    // 2026-10-05: the outcome buttons and the list of rolls left with the check card for the check console.
    "bi-runner__bookend", "bi-runner__unstage", "bi-runner__grip", "bi-runner__note-tag",
    "bi-runner__elsewhere", "bi-runner__meter-seg", "bi-runner__fight"
  ]) {
    assert.ok(new RegExp(`\\.${cls}[\\s,{:.\\[]`).test(css), `.${cls} has no rule in bi-components.css`);
  }
});

test("both themes define the rebuild's own tokens", () => {
  const light = css.match(/^\.bi-runner, \.bi-scene-close__body \{[\s\S]*?\n\}/m)?.[0] ?? "";
  const dark = css.match(/\.bi-runner\[data-bi-theme="dark"\], \.bi-scene-close__body\[data-bi-theme="dark"\] \{[\s\S]*?\n\}/)?.[0] ?? "";
  for (const token of ["--sr-now:", "--sr-now-bg:", "--sr-now-ink:", "--sr-read-bg:", "--sr-bg-side:"]) {
    assert.ok(light.includes(token), `light theme is missing ${token}`);
    assert.ok(dark.includes(token), `dark theme is missing ${token}`);
  }
});

// 2026-09-24: The Road In's small problem is rolled on whatever skill the
// player names (an `anySkill` check with empty skillOptions). Every place the
// runner posts a check must go through checkSkills, or that check posts an
// empty chat message and the player has nothing to click.

