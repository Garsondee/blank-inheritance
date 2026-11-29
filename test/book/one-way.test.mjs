// One way to change the table's scene and one way to close it: through the Book. The UI/UX audit of 2026-11-29 (§2.5,
// §2.6; her go the same day): the palette's Cut to and Close this scene, the console hub's tile and the Director's Panel
// changed and closed scenes the pre-Book way, skipping the Book's curtain, journey, pawns, landing, Story So Far and log.
// Contract tests: they read the sources, as the check console's do.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const F = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../module/blank-inheritance/scripts/foundry");
const read = (name) => readFileSync(path.join(F, name), "utf8");
const body = (src, start, end) => src.slice(src.indexOf(start), end ? src.indexOf(end, src.indexOf(start)) : undefined);

test("the Book offers a cut and a close for the other doors, each saying when it does nothing", () => {
  const book = read("book.mjs");
  const cut = body(book, "export async function cutToThroughBook", "export async function closeThroughBook");
  assert.match(cut, /const found = await pageForScene\(doc\);\s*\n\s*if \(!found\) return false;/, "a scene no page owns is left to the caller");
  assert.ok(cut.includes("await goLiveTo(found.scene);"), "the Book's own Go live: curtain, journey, pawns, record");
  const close = body(book, "export async function closeThroughBook", "/** Open the Book on an episode");
  assert.match(close, /const live = bookState\(\)\.live;\s*\n\s*if \(!live\) return false;/, "no live page: the caller's own close");
  assert.ok(close.includes('book?.showPart("land");'), "the Book opens on the page's Outro, where it is closed");
});

test("the palette's Cut to goes through the Book first, and cuts by itself only for a scene no page owns", () => {
  const palette = read("director-palette.mjs");
  const cut = body(palette, 'title: `Cut to: ${scene.name}`', "/** Summoning and dismissing");
  assert.match(cut, /if \(await cutToThroughBook\(scene\)\) return;\s*\n\s*await cueScene\(scene\.id\);/);
});

test("Close this scene in the palette, the console hub and the Director's Panel opens the Book's close while a page is live", () => {
  for (const [file, start] of [["director-palette.mjs", 'title: "Close this scene"'], ["console-window.mjs", '{ id: "scene-close"'], ["director-panel.mjs", "static async #onCloseScene()"]]) {
    const part = body(read(file), start).slice(0, 600);
    assert.match(part, /if \(!\(await closeThroughBook\(\)\)\) openSceneCloseDialogue\(\);/, file);
  }
});

test("the Director's Panel's Cue goes through the Book first", () => {
  const cue = body(read("director-panel.mjs"), "static async #onCue", "static async #onPullEveryone");
  assert.match(cue, /if \(!\(await cutToThroughBook\(game\.scenes\.get\(sceneId\)\)\)\) await cueScene\(sceneId,/);
});
