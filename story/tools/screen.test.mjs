// node --test story/tools/screen.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { parsePage, screenOf, where, sheetHtml, paintingPath, findPage, REPO, STAGES, SHEET_ARGS } from "./screen.mjs";

const PAGE = `---
id: test-glimpse
title: A glimpse
backdrop: test-backdrop
---

## Open
> Something happens.

## People
### The goblin {#chalk}
here: On her ladder.
portrait: portrait-aaaa

### The unplaced man {#unplaced}
here: Somewhere.
portrait: portrait-bbbb

### Only told {#told}
here: No card at all.

## Stage
- a-moment: Something moves.
`;
const STAGES_FIXTURE = {
  stages: {
    "test-backdrop": {
      description: { painting: { src: "modules/blank-inheritance/assets/scenes/place-test.webp" } },
      places: { chalk: [0.18, 0.74] },
      yaws: { chalk: 25 }
    }
  }
};

test("a page's id, backdrop and people with portraits come from its own text", () => {
  const page = parsePage(PAGE);
  assert.equal(page.id, "test-glimpse");
  assert.equal(page.backdrop, "test-backdrop");
  assert.deepEqual(page.people.map((p) => [p.id, p.name, p.portrait]), [
    ["chalk", "The goblin", "portrait-aaaa"],
    ["unplaced", "The unplaced man", "portrait-bbbb"]
  ]);
});

test("a page read with Windows line endings parses the same", () => {
  assert.deepEqual(parsePage(PAGE.replace(/\n/g, "\r\n")), parsePage(PAGE));
});

test("the screen has the stage's painting, and each card where the stage places it", () => {
  const screen = screenOf(parsePage(PAGE), STAGES_FIXTURE);
  assert.equal(screen.painting, "module/blank-inheritance/assets/scenes/place-test.webp");
  assert.deepEqual(screen.cards[0], { id: "chalk", name: "The goblin", file: "module/blank-inheritance/assets/stage/portrait-aaaa.webp", at: [0.18, 0.74], yaw: 25 });
  assert.equal(screen.cards[1].at, null, "a card the stage does not place has no position");
});

test("a page whose stage is missing has no painting, and its cards stay in the row", () => {
  const screen = screenOf(parsePage(PAGE), { stages: {} });
  assert.equal(screen.painting, null);
  assert.equal(screen.cards.length, 2);
  assert.match(sheetHtml(screen), /no painting of its own/);
});

test("where a card stands is said in words, with its numbers", () => {
  assert.equal(where([0.18, 0.74]), "on the left, in the middle (x 0.18, y 0.74)");
  assert.equal(where([0.5, 0.9]), "in the centre, at the front (x 0.50, y 0.90)");
  assert.equal(where([0.87, 0.6]), "on the right, at the back (x 0.87, y 0.60)");
  assert.equal(where(null), "not placed on the stage");
});

test("the sheet stands a placed card's feet on its point, and lists every card below", () => {
  const html = sheetHtml(screenOf(parsePage(PAGE), STAGES_FIXTURE), (f) => `file:///${f}`);
  assert.match(html, /class="placed" style="left:18\.0%;top:74\.0%;height:31\.1%"/);
  assert.equal((html.match(/class="placed"/g) ?? []).length, 1, "only the placed card stands on the painting");
  assert.equal((html.match(/class="card"/g) ?? []).length, 2, "both cards are in the row");
  assert.match(html, /file:\/\/\/module\/blank-inheritance\/assets\/scenes\/place-test\.webp/);
});

test("names are escaped in the sheet", () => {
  const page = parsePage(PAGE.replace("The goblin", "The <b>goblin</b> & co"));
  assert.match(sheetHtml(screenOf(page, STAGES_FIXTURE)), /The &lt;b&gt;goblin&lt;\/b&gt; &amp; co/);
});

test("a painting's module path becomes the repository's", () => {
  assert.equal(paintingPath("modules/blank-inheritance/assets/scenes/x.webp"), "module/blank-inheritance/assets/scenes/x.webp");
  assert.equal(paintingPath(null), null);
});

test("contract: the Day Board's page and stage agree on where the goblin stands", () => {
  const file = findPage("b1c1e1s1-afternoon");
  assert.ok(file, "the Day Board's page is under gm-book/");
  const stages = JSON.parse(fs.readFileSync(path.join(REPO, STAGES), "utf8"));
  const screen = screenOf(parsePage(fs.readFileSync(file, "utf8")), stages);
  assert.match(screen.painting, /^module\/blank-inheritance\/assets\/scenes\/.+\.webp$/);
  const chalk = screen.cards.find((c) => c.id === "chalk");
  assert.ok(chalk, "the goblin has a card");
  assert.deepEqual(chalk.at, stages.stages["b1c1e1s1-afternoon"].places.chalk);
});

test("the sheet is drawn on the CPU, never her GPU", () => {
  assert.ok(SHEET_ARGS.includes("--disable-gpu"), "Chrome is launched with the GPU off");
  assert.ok(!SHEET_ARGS.some((a) => /use-angle|ignore-gpu-blocklist/.test(a)), "and none of the rig's GPU flags");
});
