// A scene still on the line (Boss Agent, 2026-11-23): `rigOnly: true` on a scene-set entry builds it in the playtest rig's
// world alone; every other world's sync, Ingram's live world included, never sees it, so it is neither built nor retired
// there. The Book's own `rig only: yes` does the same for pages (design/gm-book.md §16).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { RIG_WORLD_ID, scenesForWorld } from "../module/blank-inheritance/scripts/core/generators/scene-set.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = {
  groups: [{ id: "g", name: "G" }],
  scenes: [
    { id: "landing", name: "L", art: "a", group: "g", kind: "landing" },
    { id: "on-the-line", name: "N", art: "b", group: "g", kind: "beat", rigOnly: true },
    { id: "live-one", name: "O", art: "c", group: "g", kind: "beat", rigOnly: false }
  ]
};

test("a rigOnly scene is kept in the rig's world and left out of every other", () => {
  assert.deepEqual(scenesForWorld(manifest, RIG_WORLD_ID).scenes.map((s) => s.id), ["landing", "on-the-line", "live-one"]);
  for (const world of ["blank-inheritance-kuuhaku-souzoku", undefined, "anything-else"]) {
    assert.deepEqual(scenesForWorld(manifest, world).scenes.map((s) => s.id), ["landing", "live-one"], `world ${world}`);
  }
  assert.equal(manifest.scenes.length, 3, "the manifest itself is not changed");
  assert.equal(scenesForWorld(null, "x"), null);
});

test("the rig's world id is the playtest rig's own, and every scene build reads the scene set through the filter", () => {
  const paths = readFileSync(path.join(root, "tools", "playtest", "paths.mjs"), "utf8");
  assert.ok(paths.includes(`WORLD_ID = process.env.PT_WORLD ?? "${RIG_WORLD_ID}"`), "the rig's world id moved: change RIG_WORLD_ID with it");
  const build = readFileSync(path.join(root, "module", "blank-inheritance", "scripts", "foundry", "scene-build.mjs"), "utf8");
  assert.match(build, /const manifest = scenesForWorld\(await fetchModuleJson\(MANIFEST_PATH\), game\.world\?\.id\);/);
  assert.equal((build.match(/fetchModuleJson\(MANIFEST_PATH\)/g) ?? []).length, 1, "one way into the scene set, so nothing builds or retires past the filter");
});

test("the schema knows the field", () => {
  const schema = JSON.parse(readFileSync(path.join(root, "data", "schema", "scene-set.schema.json"), "utf8"));
  assert.match(JSON.stringify(schema), /"rigOnly":\{"type":"boolean"/);
});

test("a group whose every scene is on the line is left out too, so no empty folder shows in the live world", () => {
  const m = {
    groups: [{ id: "g", name: "G" }, { id: "new", name: "New" }, { id: "empty", name: "Empty" }],
    scenes: [{ id: "a", group: "g" }, { id: "b", group: "g", rigOnly: true }, { id: "c", group: "new", rigOnly: true }]
  };
  assert.deepEqual(scenesForWorld(m, "live").groups.map((g) => g.id), ["g", "empty"], "a group with no scenes at all is not this rule's to drop");
  assert.deepEqual(scenesForWorld(m, RIG_WORLD_ID).groups.map((g) => g.id), ["g", "new", "empty"]);
});
