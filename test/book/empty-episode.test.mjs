// An episode whose _episode.md is written ahead of its first page (Episode Two, 28 November 2026) is left out of the
// compiled Book until it has a page: the Book never lists an empty episode, and every episode file has a scene.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bookFiles } from "../../tools/book/build.mjs";

const book = (id, scenes) => ({ episode: { id, title: id, number: 1, flags: [], threads: [] }, scenes, cast: [], files: { scenes: {} } });
const scene = { id: "s1", title: "S", point: "p", open: { read: [], say: [] }, levers: [], landings: [], status: "drafted" };

test("an episode with no page yet is not written, nor listed in the index", () => {
  const files = bookFiles([book("t1", [scene]), book("t2", [])]);
  assert.deepEqual([...files.keys()].sort(), ["index.json", "t1.json"]);
  assert.deepEqual(JSON.parse(files.get("index.json")).episodes.map((e) => e.id), ["t1"]);
});
