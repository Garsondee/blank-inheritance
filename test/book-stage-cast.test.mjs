// A 2.0 scene's stage takes its people from its GM Book page (core/book-stage-cast.mjs; QA's C1 on the cold open, 2026-11-23:
// with the old briefs retired, nobody stood on the rim). Everyone in the page's cast stands there when it opens.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { bookBrief, findBookPage } from "../module/blank-inheritance/scripts/core/book-stage-cast.mjs";
import { presentOnOpen } from "../module/blank-inheritance/scripts/core/stage-wings.mjs";
import { isNameProtected, stageIdFor } from "../module/blank-inheritance/scripts/core/stage-names.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const episode = {
  id: "ep",
  cast: [
    { id: "big", name: "Big Real Name", short: "Big", called: "the big one" },
    { id: "plain", name: "The one apart" },
    { id: "actor-backed", name: "Someone", npc: "someone-npc", called: "a stranger" }
  ],
  scenes: [{ id: "ep-page", cast: ["big", "plain", "actor-backed", "unknown"], stage: [{ id: "cue-a", lever: "l", label: "A" }] }]
};

test("a Book page becomes a brief: its cast, resolved, protected by its called words, and its cues as triggers", () => {
  const brief = bookBrief([episode], "ep-page");
  assert.deepEqual(brief.cast.map((m) => [m.id, m.npcRef, m.label, m.called ?? null, m.present]), [
    ["big", "big", "Big", "the big one", true],
    ["plain", "plain", "The one apart", null, true],
    ["actor-backed", "someone-npc", "Someone", "a stranger", true],
    ["unknown", "unknown", "unknown", null, true]
  ]);
  assert.ok(isNameProtected(brief.cast[0]), "a called caption protects the name, as a brief's did");
  assert.notEqual(stageIdFor(brief.cast[0]), "big", "so the stage keys the protected person by an alias");
  assert.ok(!isNameProtected(brief.cast[1]));
  assert.deepEqual(brief.beats[0].triggers.map((t) => t.id), ["cue-a"]);
  assert.deepEqual(presentOnOpen({ cast: brief.cast }).map((m) => m.id), ["big", "plain", "actor-backed", "unknown"], "everyone in the page's cast stands there on opening");
});

test("a page no episode has is no brief, and a page with no cast puts nobody on the stage", () => {
  assert.equal(bookBrief([episode], "nope"), null);
  assert.equal(findBookPage([], "ep-page"), null);
  const empty = bookBrief([{ ...episode, scenes: [{ id: "bare" }] }], "bare");
  assert.deepEqual(presentOnOpen({ cast: empty.cast }), []);
});

test("stage-cast falls back to the Book page when a scene has no brief file", () => {
  const src = readFileSync(path.join(root, "module", "blank-inheritance", "scripts", "foundry", "stage-cast.mjs"), "utf8");
  assert.match(src, /if \(!brief\) return bookBriefFor\(briefRef\);/);
  assert.match(src, /return bookBrief\(episodes, pageId\);/);
});

test("H11: a held-back or 2.0 person's card never loads art by their own id; only what their page names", async () => {
  const { stagePortraitKey } = await import("../module/blank-inheritance/scripts/core/stage-names.mjs");
  const ep = {
    cast: [{ id: "shucks", name: "Shucks", called: "the very thin one", portrait: "shucks-mordant" }, { id: "plain", name: "P" }],
    scenes: [
      { id: "pg", cast: ["shucks", "plain"], people: [] },
      { id: "pg2", cast: ["shucks"], people: [{ id: "shucks", portrait: "silhouette-thin" }] }
    ]
  };
  const [shucks, plain] = bookBrief([ep], "pg").cast;
  assert.equal(stagePortraitKey(shucks), null, "the cast's own portrait is not a default: the page must ask");
  assert.equal(stagePortraitKey(plain), null, "a 2.0 page's person with nothing named stands faceless, not drawn by their id");
  assert.equal(stagePortraitKey(bookBrief([ep], "pg2").cast[0]), "silhouette-thin", "the page says how they look here");
  assert.equal(stagePortraitKey({ npcRef: "doctor-x", called: "a doctor" }), null, "a held-back person is never drawn by a file named after them");
  assert.equal(stagePortraitKey({ npcRef: "doctor-x", called: "a doctor", portrait: "neutral-7" }), "neutral-7");
  assert.equal(stagePortraitKey({ npcRef: "an-old-brief-person" }), "an-old-brief-person", "an old brief's unprotected person keeps the default");
  const src = readFileSync(path.join(root, "module", "blank-inheritance", "scripts", "foundry", "stage-cast.mjs"), "utf8");
  assert.match(src, /img: member\.img \?\? \(stagePortraitKey\(member\) \? stagePortraitFor\(stagePortraitKey\(member\)\) : undefined\)/);
});
