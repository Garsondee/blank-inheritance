// The Sign-Off on GM Book pages (design/gm-book.md §12): a page is sealed with the same passes and the same seal()
// decision as any scene; its record lives in canon/book/reviews/; and a page can say status: live only when that
// record says it was sealed, so a status typed into a page by hand (an edit included) fails the build.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readBook, unsealedLivePages, withLiveStatus, bookReviewPath } from "../../tools/book/build.mjs";
import { seal, SIGNOFF_PASSES } from "../../module/blank-inheritance/scripts/core/promote.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const PAGE = readFileSync(path.join(REPO, "canon", "book", "c1e1", "09-the-train-back.md"), "utf8").replace(/\r\n/g, "\n");

test("a seal changes the page's status line and nothing else", () => {
  const live = withLiveStatus(PAGE);
  assert.match(live, /^status: live$/m);
  assert.doesNotMatch(live, /^status: drafted$/m);
  assert.equal(live.replace("status: live", "status: drafted"), PAGE, "every other byte is the same");
  const noStatus = PAGE.replace(/^status: drafted\n/m, "");
  assert.match(withLiveStatus(noStatus), /^status: live$/m, "a page with no status line gets one in its front matter");
  assert.throws(() => withLiveStatus("no front matter"), /front matter/);
});

test("a page marked live without a sealed record fails the build; with one, it passes", async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "book-signoff-"));
  try {
    const { books } = await readBook();
    const book = books.find((b) => b.episode.id === "c1e1");
    const scene = { ...book.scenes.find((s) => s.id === "c1e1-the-train-back"), status: "live" };
    const one = [{ ...book, scenes: [scene] }];
    assert.equal(unsealedLivePages(one, { dir }).length, 1, "no record at all");

    const passes = Object.fromEntries(SIGNOFF_PASSES.map((p) => [p, { verdict: "CLEAR", date: "2027-01-10", rounds: 1 }]));
    const sealed = seal({ id: scene.id, authoring: { status: "drafted" } }, { sealedBy: "Ingram", review: { checklistVersion: 3, passes } });
    mkdirSync(path.join(dir, "reviews"), { recursive: true });
    writeFileSync(bookReviewPath(scene.id, dir), JSON.stringify({ sceneId: scene.id, authoring: sealed.authoring }));
    assert.deepEqual(unsealedLivePages(one, { dir }), [], "a sealed record lets the page say live");

    const notClear = { ...passes, quality: { verdict: "FIX" } };
    writeFileSync(bookReviewPath(scene.id, dir), JSON.stringify({ sceneId: scene.id, authoring: { status: "live", review: { checklistVersion: 3, passes: notClear } } }));
    assert.equal(unsealedLivePages(one, { dir }).length, 1, "a record that says live with a pass not CLEAR is not a seal");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the Sign-Off finds a Book page by its id and shows its record, read-only", () => {
  const run = spawnSync(process.execPath, [path.join(REPO, "tools", "scene-signoff", "seal.mjs"), "show", "c1e1-the-train-back"], { encoding: "utf8", cwd: REPO });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /The Train Back\s+\[drafted\]/);
});

test("seal.mjs stays the one writer: the Book branch seals through core/promote.mjs's seal() and marks the page with withLiveStatus", () => {
  const src = readFileSync(path.join(REPO, "tools", "scene-signoff", "seal.mjs"), "utf8");
  assert.match(src, /const markPageLive = \(\) => writeFileSync\(bookPage\.file, withLiveStatus\(readFileSync\(bookPage\.file, "utf8"\)\)\);/);
  assert.match(src, /sealed = sealEntity\(bundle\.scene, \{ sealedBy: by, review, sessionRef: opt\("--session"\) \}\);/, "the decision is still seal()'s");
  assert.match(src, /updateScene\(\(\) => sealed\.authoring\);\n\s+onSeal\(\);/, "the page is marked only after the record is sealed");
});

test("no Book page says live today without a seal", async () => {
  const { books } = await readBook();
  assert.deepEqual(unsealedLivePages(books), []);
});
