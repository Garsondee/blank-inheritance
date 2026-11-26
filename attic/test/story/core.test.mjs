// The Core (tools/story/core.mjs, D116): one short document of the story's critical decisions. Ingram: "a single, short and
// sacred document which I can edit and which you examine whenever making decisions about the plot", whose recent changes
// "glow in dark mode with different amounts based on how old the change is". Each line is stamped when its words first
// appear, by whoever wrote them; a save from the Timeline page is hers, quoted in her day record, all or nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { coreBlocks, stampAges, glowOf, coreDiff, coreView, stampCore, GLOW_DAYS, CORE_FILE, AGES_FILE } from "../../tools/story/core.mjs";
import { applyOps } from "../../tools/timeline/ops.mjs";
import { ROOT } from "../../tools/story/lib.mjs";

const DOC = "# The Core\n\n## The story\n\n- Kurose is the next site.\n- The Watcher is real.\n\nA short paragraph.\n";
const FILES = {
  "canon/decisions/D001.md": "# D001 · 2026-10-01 · The start\n\n## Ingram\n\n> \"Yes.\"\n\n## Changes\n\n- add `a.ink`\n",
  "canon/world/a.md": "# A\nkind: thing\n\n## a.ink\nAn ink fact.\nstatus: decided · source: D001 · known: everyone · told: later\n\n## Pencil\n",
  [CORE_FILE]: DOC,
};
function scratch() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "core-"));
  for (const [rel, text] of Object.entries(FILES)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}

test("a Core is read as blocks: headings, points and paragraphs, each known by its words", () => {
  const b = coreBlocks(DOC);
  assert.deepEqual(b.map((x) => x.kind), ["h1", "h2", "bullet", "bullet", "para"]);
  assert.equal(b[2].text, "Kurose is the next site.");
  assert.equal(coreBlocks("- Kurose  is the next site.")[0].hash, b[2].hash, "spacing does not make a line new");
});

test("new lines are stamped by whoever wrote them, old stamps are kept, and gone lines are dropped", () => {
  const t0 = new Date("2026-11-01T10:00:00Z"), t1 = new Date("2026-11-03T10:00:00Z");
  const first = stampAges(DOC, { blocks: {} }, { by: "claude", now: t0 });
  assert.equal(first.stamped, 5);
  const edited = DOC.replace("- The Watcher is real.", "- The Watcher is real, and Claude plays it.");
  const second = stampAges(edited, first.ages, { by: "ingram", now: t1 });
  assert.equal(second.stamped, 1);
  assert.equal(second.dropped, 1);
  const line = coreBlocks(edited).find((x) => x.text.includes("Claude plays it"));
  assert.deepEqual(second.ages.blocks[line.hash], { at: t1.toISOString(), by: "ingram" });
  assert.equal(second.ages.blocks[coreBlocks(edited)[2].hash].at, t0.toISOString(), "an untouched line keeps its age");
});

test("a line glows brightest on its day and fades to nothing over three weeks", () => {
  const now = new Date("2026-11-22T00:00:00Z");
  assert.equal(glowOf(now.toISOString(), now), 1);
  assert.equal(glowOf(new Date(now - GLOW_DAYS * 86400000).toISOString(), now), 0);
  const week = glowOf(new Date(now - 7 * 86400000).toISOString(), now), fortnight = glowOf(new Date(now - 14 * 86400000).toISOString(), now);
  assert.ok(week > fortnight && fortnight > 0 && week < 1);
});

test("the day record quotes the lines taken out and the lines put in", () => {
  assert.deepEqual(coreDiff("- a\n- b\n", "- a\n- c\n"), [{ before: "- b", value: "" }, { before: "", value: "- c" }]);
});

test("her save of the Core: written whole, quoted in her day record, her lines stamped as hers; a stale page is a clash", () => {
  const root = scratch();
  try {
    stampCore(root, { now: new Date("2026-10-20T00:00:00Z") });
    const now = new Date(2026, 10, 1, 12, 0);
    const value = DOC.replace("A short paragraph.", "A short paragraph, now hers.");
    const out = applyOps(root, [{ op: "core", id: "core", before: DOC, value }], { now });
    assert.equal(out.ok, true, out.error);
    assert.equal(fs.readFileSync(path.join(root, CORE_FILE), "utf8"), value);
    const rec = fs.readFileSync(path.join(root, "canon/decisions", `${out.record}.md`), "utf8");
    assert.match(rec, /^> The Core · "A short paragraph\." → ""$/m);
    assert.match(rec, /^> The Core · "" → "A short paragraph, now hers\."$/m);
    const view = coreView(root, { now });
    const hers = view.blocks.find((b) => b.text.includes("now hers"));
    assert.equal(hers.by, "ingram");
    assert.equal(hers.glow, 1);
    assert.equal(view.blocks.find((b) => b.text.startsWith("Kurose")).by, "claude");
    const stale = applyOps(root, [{ op: "core", id: "core", before: DOC, value: DOC + "\n- More.\n" }], { now });
    assert.equal(stale.ok, false, "the page showed an older Core");
    assert.equal(applyOps(root, [{ op: "core", id: "core", before: value, value: "" }], { now }).ok, false, "the Core needs its words");
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("real canon: the Core exists, is short enough to read whole, and the page draws it with its glow and its editor", () => {
  const view = coreView(ROOT);
  assert.ok(view, "canon/core.md exists");
  // Short enough to read whole; Ingram sets its length (her additions of D118 took it past 3,500).
  assert.ok(view.words <= 4500, `the Core is meant to be short: ${view.words} words`);
  assert.ok(fs.existsSync(path.join(ROOT, AGES_FILE)), "its lines are stamped");
  const page = fs.readFileSync(path.join(ROOT, "tools/timeline/page/core.js"), "utf8");
  for (const want of ["--g", "by-ingram", "glows", 'op: "core"', "editing.run("]) assert.ok(page.includes(want), `core.js has ${want}`);
  const html = fs.readFileSync(path.join(ROOT, "tools/timeline/page/index.html"), "utf8");
  assert.ok(html.includes('id="view-core"') && html.includes(".cb.glows") && html.includes("text-shadow: 0 0 calc(var(--g)"));
});

test("the first version is the baseline: its lines don't glow, so only changes since stand out", () => {
  const root = scratch();
  try {
    stampCore(root, { now: new Date() });
    const ages = JSON.parse(fs.readFileSync(path.join(root, AGES_FILE), "utf8"));
    for (const k of Object.keys(ages.blocks)) ages.blocks[k].base = true;
    fs.writeFileSync(path.join(root, AGES_FILE), JSON.stringify(ages));
    fs.writeFileSync(path.join(root, CORE_FILE), DOC.replace("A short paragraph.", "A new paragraph."));
    stampCore(root, { by: "claude" });
    const view = coreView(root);
    assert.ok(view.blocks.filter((b) => b.base).every((b) => b.glow === 0));
    assert.equal(view.blocks.find((b) => b.text === "A new paragraph.").glow, 1);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
