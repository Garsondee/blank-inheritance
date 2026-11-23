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
import { parseScene } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
// A sample page made for these tests (test/fixtures/book/sample-page.md), standing at PAGE_FILE in a scratch repo.
const PAGE_FILE = "canon/book/c9e9/01-the-sample.md";
const PAGE = readFileSync(path.join(REPO, "test", "fixtures", "book", "sample-page.md"), "utf8").replace(/\r\n/g, "\n");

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
    const scene = { ...parseScene(PAGE, { file: PAGE_FILE, order: 1 }), status: "live" };
    const book = { episode: { id: "c9e9" }, scenes: [scene], cast: [], files: { scenes: { [scene.id]: PAGE_FILE } } };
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
