// A Book page's backdrop names a Scene Set entry: by its briefRef, or by its id when it has none (the landing, "lobby").
// The old scene briefs are retired (D154), so the build checks backdrops against the Scene Set (2026-11-23).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { knownIds } from "../../tools/book/build.mjs";
import { validateBook } from "../../module/blank-inheritance/scripts/core/book/validate.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const page = (backdrop) => [{ episode: { id: "t1", flags: [], threads: [] }, cast: [], files: { scenes: { t1: "t1.md" } }, scenes: [{ id: "t1-page", point: "A test page.", backdrop, open: { read: [{ paragraphs: ["A room."] }], say: [] }, levers: [], people: [], landings: [{ id: "a", title: "A", told: "It was done." }, { id: "b", title: "B", told: "It was not." }] }] }];
const about = (findings) => findings.filter((f) => /backdrop/.test(f.message));

test("a backdrop may name the landing by its Scene Set id, and an unknown one is refused", async () => {
  const known = await knownIds();
  const set = JSON.parse(readFileSync(path.join(REPO, "data", "campaign", "scene-set.json"), "utf8"));
  const landing = set.scenes.find((e) => e.kind === "landing");
  assert.ok(landing && !landing.briefRef, "the landing has no briefRef, only its id");
  assert.ok(known.backdrops.has(landing.id));
  assert.deepEqual(about(validateBook(page(landing.id), known)), []);
  assert.equal(about(validateBook(page("no-such-scene"), known)).length, 1);
});

test("the Book finds a backdrop's Foundry scene by briefRef, or by sourceId when the scene has none", () => {
  const src = readFileSync(path.join(REPO, "module", "blank-inheritance", "scripts", "foundry", "book.mjs"), "utf8");
  assert.match(src, /return ref \? ref === briefRef : s\.getFlag\(MODULE_ID, "sourceId"\) === briefRef;/);
  assert.match(src, /\[e\.briefRef \?\? e\.id, e\.offMap\.reason\]/, "a meta place is read the same way");
});
