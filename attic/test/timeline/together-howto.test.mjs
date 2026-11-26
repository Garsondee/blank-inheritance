// The Together view says how the two of us work, not only who holds what (tools/timeline/page/web.js, design/linked-story.md
// section 7). An explanation that points at things must point at things that exist, so this holds the words to the tree.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { ROOT } from "../../tools/story/lib.mjs";

const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const web = read("tools/timeline/page/web.js");
const html = read("tools/timeline/page/index.html");

test("the Together view explains how an edit travels, in five steps, and where to put what", () => {
  assert.ok(web.includes('<details class="tg-how"><summary>How we work on this together</summary>'));
  for (const step of ["You say it.", "Claude writes in pencil.", "You go through it.", "Claude looks before it changes.", "The checks keep us both honest."]) assert.ok(web.includes(`<b>${step}</b>`), step);
  assert.ok(web.includes("Where to put what:"));
  assert.match(html, /\.tg-how \{/, "the explainer is styled");
  assert.match(html, /\.tg-steps \{/);
});

test("everything the explainer points at exists: the sources folder, the Decisions view, Claude's move, the checks", () => {
  assert.ok(fs.existsSync(path.join(ROOT, "story/sources")) && fs.readdirSync(path.join(ROOT, "story/sources")).some((f) => f.endsWith(".md")), "chat is filed under canon/sources");
  assert.ok(html.includes('id="view-decisions"'), "a decision you owe goes under Decisions");
  assert.ok(web.includes('<h3 class="bv-h">Claude’s move</h3>'), "a note is answered under Claude’s move");
  assert.ok(web.includes("Your move") && web.includes("Every change, newest first"), "the explainer sits above the moves and the ledger it describes");
  const story = read("tools/story/story.mjs");
  for (const cmd of ["research", "ripple", "check", "build", "sweep"]) assert.ok(new RegExp(`case "${cmd}"`).test(story), `story ${cmd} exists`);
  assert.ok(fs.readdirSync(path.join(ROOT, "test/story")).length > 5, "a mistake that happened once becomes a test");
  assert.ok(read("module/blank-inheritance/scripts/core/timeline-together.mjs").includes("onClaude"), "the view's second column is Claude's move");
});

test("the explainer is closed until asked for, so the page opens on who holds what", () => {
  assert.ok(!/<details class="tg-how" open/.test(web));
});
