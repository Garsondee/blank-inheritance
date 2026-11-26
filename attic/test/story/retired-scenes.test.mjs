// The old plot's play material left the build on 2026-11-23 (D154, card bi-a67): canon/scenes, challenges, encounters,
// subsystems and objectives, with their data/ copies and data/episodes, moved with git mv into quarantine/old-plot/. The story
// knowledge that stays (canon/world, plan, threads) still cites those scenes as where a fact came from. These tests hold the two
// halves of that: the story build and check run clean with the play folders empty, and a citation of a RETIRED scene counts while
// one of a scene that never existed still fails (tools/story/lib.mjs, model.retiredScenes).

import "../setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadModel, checkModel, ROOT } from "../../tools/story/lib.mjs";

const errors = (m) => checkModel(m).filter((p) => p.level === "error").map((p) => p.message);
const list = (dir) => (fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith(".json")) : []);

test("the play folders are empty in the build, and their old contents are kept in quarantine", () => {
  for (const dir of ["canon/scenes", "canon/challenges", "canon/encounters", "canon/subsystems", "canon/objectives", "data/scene-briefs", "data/challenges", "data/encounters", "data/subsystems", "data/objectives", "data/episodes"]) {
    assert.deepEqual(list(dir), [], `${dir} holds no old play material`);
  }
  assert.ok(list("quarantine/old-plot/canon/scenes").length >= 30, "the old canon scenes are kept, recoverable");
  assert.ok(list("quarantine/old-plot/data/episodes").length === 2, "Episodes One and Two are kept, recoverable");
});

test("story check runs clean on the real tree with the play folders empty", () => {
  const model = loadModel();
  assert.equal(model.scenes.length, 0, "no live scene in canon");
  assert.ok(model.retiredScenes.size >= 30, "the retired scenes are known, from quarantine");
  assert.deepEqual(errors(model), [], "story check: no errors");
});

test("a fact citing a retired scene is a real citation; one citing a scene that never existed still fails", () => {
  const model = loadModel();
  const retired = [...model.retiredScenes][0];
  const entity = model.world.find((e) => (e.facts ?? []).length);
  assert.ok(entity, "the real world has facts to borrow the shape of");
  const fact = { ...entity.facts[0], id: `${entity.id}.retired-citation-probe`, status: "provisional", source: [retired] };
  const withRetired = { ...model, world: model.world.map((e) => (e === entity ? { ...e, facts: [...e.facts, fact] } : e)) };
  assert.ok(!errors(withRetired).some((m) => m.includes(retired)), "citing a retired scene raises nothing");
  const ghost = { ...fact, id: `${entity.id}.ghost-citation-probe`, source: ["episode-c9e9--a-scene-that-never-was"] };
  const withGhost = { ...model, world: model.world.map((e) => (e === entity ? { ...e, facts: [...e.facts, ghost] } : e)) };
  assert.ok(errors(withGhost).some((m) => m.includes("episode-c9e9--a-scene-that-never-was")), "a citation of a scene that never existed still fails");
});
