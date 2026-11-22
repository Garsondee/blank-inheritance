// Ideas are first-class in the web (design/linked-story.md, D098): the ideas that name a thing are listed with it, in
// `story research`, in `story context` and on its page in the Timeline, because a theme (or a person) is often held as an
// idea, never yet a fact. And the concept hubs the themes live in (canon/world/*.md, kind: concept) must each link to
// something, or they are dead weight.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { loadModel, ROOT } from "../../tools/story/lib.mjs";
import { entityWeb } from "../../tools/story/links.mjs";
import { contextPack } from "../../tools/story/context.mjs";
import { researchBrief } from "../../tools/story/research.mjs";
import { webOf } from "../../tools/story/snapshot.mjs";

const model = loadModel();
const THEMES = ["mass-surveillance", "the-runaway", "core-theme", "the-dire-trajectory", "nobody-did-evil", "doing-the-right-thing"];

test("REAL DATA: an entity's web lists the ideas that name it, live ones first, with the name that matched", () => {
  const w = entityWeb(model, "mass-surveillance");
  assert.ok(w.ideas.length >= 1 && w.ideasTotal >= w.ideas.length);
  for (const i of w.ideas) {
    assert.ok(i.id.startsWith("idea--"), i.id);
    assert.ok(["live", "parked", "adopted", "rejected"].includes(i.state), `${i.id} has state ${i.state}`);
    assert.ok(i.via && i.text, `${i.id} says which name matched and what it says`);
  }
  const rank = { live: 0, parked: 1, adopted: 2, rejected: 3 };
  for (let k = 1; k < w.ideas.length; k++) assert.ok(rank[w.ideas[k - 1].state] <= rank[w.ideas[k].state], "live ideas come first");
  assert.equal(entityWeb(model, "kiri", { ideasLimit: 1 }).ideas.length <= 1, true, "ideasLimit caps the list");
});

test("REAL DATA: the research brief and the context pack show the ideas that name a thing, as pencil", () => {
  const brief = researchBrief(model, ["mass-surveillance"]);
  assert.match(brief, /## 5\. Ideas that name them/);
  assert.match(brief, /## 6\. Her words that name them/);
  assert.match(brief, /## 7\. Hers to decide, and what is sealed/);
  assert.match(brief, /## 8\. Read next/);
  assert.match(brief, /- idea--[a-z0-9-]+ \[(live|parked|adopted)/);
  assert.match(researchBrief(model, ["no-such-thing"]), /Nothing in canon has/);
  const pack = contextPack(model, "mass-surveillance");
  assert.match(pack, /## Ideas that name it \([1-9]\d*\): pencil, never facts/);
});

test("REAL DATA: the Timeline's snapshot carries the ideas of an entity's web, clipped", () => {
  const w = webOf(model, "mass-surveillance");
  assert.ok(w.ideas.length >= 1 && w.ideasTotal >= 1);
  for (const i of w.ideas) assert.ok(i.text.length <= 200 && !/ {2,}/.test(i.text), `${i.id} is clipped and whole`);
});

test("the Timeline page draws them: an entity's page and the Web view's side list both have an Ideas section", () => {
  const views = fs.readFileSync(path.join(ROOT, "tools/timeline/page/views.js"), "utf8");
  const web = fs.readFileSync(path.join(ROOT, "tools/timeline/page/web.js"), "utf8");
  assert.ok(views.includes("Ideas that name it") && views.includes(".ideas") && !views.includes("Ideas that mention it"), "one list of ideas on an entity's page, not two");
  assert.ok(web.includes("Ideas that name it") && web.includes("w.ideas"));
  assert.ok(views.includes('data-target="idea:') && web.includes('data-go="idea:'), "each idea opens in the inspector");
});

test("REAL DATA: every theme hub links to something (an idea, another thing, or her words), so none is dead weight", () => {
  for (const id of THEMES) {
    const e = model.world.find((x) => x.id === id);
    assert.ok(e, `${id} is a canon file`);
    assert.equal(e.kind, "concept", `${id} is a concept`);
    const w = entityWeb(model, id);
    assert.ok(w.ideasTotal + w.related.length + w.wordsTotal > 0, `${id} links to nothing: its names match no words in canon`);
  }
});
