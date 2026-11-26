// Ingram's seal on a Book page (D097, 2026-10-25): she reads the page in the Book and presses Seal this page. The press
// is a record in storage/; the Book shows the page sealed at once; repo-side it is applied through tools/book/seal.mjs, the one
// writer of a seal, only if the page is still the text she read.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { makeSealRecord, overlaySeals, sealFilename, sealIdFromFilename, validateSealRecord } from "../../module/blank-inheritance/scripts/core/book/seals.mjs";
import { hashSource } from "../../module/blank-inheritance/scripts/core/book/edits.mjs";
import { sealByReading } from "../../module/blank-inheritance/scripts/core/promote.mjs";
import { applySeals, pathsFor, pullSeals, readLedger } from "../../tools/book/edits.mjs";
import { unsealedLivePages, bookReviewPath } from "../../tools/book/build.mjs";
import { parseScene } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { folderInbox } from "../../tools/scene-edits/inbox.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
// A sample page made for these tests (test/fixtures/book/sample-page.md), standing at PAGE_FILE in a scratch repo.
const PAGE_FILE = "gm-book/c9e9/01-the-sample.md";
const PAGE = readFileSync(path.join(REPO, "test", "fixtures", "book", "sample-page.md"), "utf8").replace(/\r\n/g, "\n");
const seal = (sourceHash, at = "2027-01-20T21:00:00.000Z", rand = "seal01") =>
  makeSealRecord({ sceneId: "c9e9-the-sample", episode: "c9e9", file: PAGE_FILE, sourceHash, at, rand, by: "Ingram" });

test("a seal is a record of the press: which page, which text, who, when", () => {
  const r = seal(hashSource(PAGE));
  assert.deepEqual(validateSealRecord(r), []);
  assert.equal(sealIdFromFilename(sealFilename(r)), r.id);
  assert.match(r.id, /^book-seal-c9e9-the-sample-20270120T210000000-seal01$/);
  assert.ok(validateSealRecord({ ...r, sourceHash: "nope" }).some((p) => /which text/.test(p)));
  assert.equal(sealIdFromFilename("book-edit-c9e9-x-20270120T210000000-abcd.json"), null);
});

test("the Book shows a page sealed at once, but only the text that was sealed, and only until it is settled", () => {
  const scene = { id: "c9e9-the-sample", title: "The Sample", status: "drafted", sourceHash: hashSource(PAGE) };
  const r = seal(scene.sourceHash);
  const [shown] = overlaySeals([scene], [r]);
  assert.equal(shown.status, "live");
  assert.equal(shown.sealPending.by, "Ingram");
  assert.equal(overlaySeals([{ ...scene, sourceHash: hashSource(PAGE + "x") }], [r])[0].status, "drafted", "a seal of other text does not seal this page");
  assert.equal(overlaySeals([scene], [r], { entries: { [r.id]: { state: "sealed" } } })[0], scene, "once settled, the deployed page says it");
});

test("sealing by reading needs the press itself: who, when, which text, which record", () => {
  const page = { id: "c9e9-the-sample", authoring: { status: "drafted" } };
  const ok = sealByReading(page, { sealedBy: "Ingram", readAt: "2027-01-20T21:00:00.000Z", sourceHash: hashSource(PAGE), recordId: "book-seal-c9e9-the-sample-20270120T210000000-seal01" });
  assert.equal(ok.authoring.status, "live");
  assert.equal(ok.authoring.review.route, "read-in-the-book");
  assert.equal(ok.authoring.gradedBy, "Ingram");
  assert.throws(() => sealByReading(page, { readAt: "2027-01-20T21:00:00.000Z", sourceHash: hashSource(PAGE), recordId: "book-seal-x" }), /sealedBy/);
  assert.throws(() => sealByReading(page, { sealedBy: "Ingram", readAt: "2027-01-20T21:00:00.000Z", sourceHash: "x", recordId: "book-seal-x" }), /sourceHash/);
  assert.throws(() => sealByReading(page, { sealedBy: "Ingram", readAt: "2027-01-20T21:00:00.000Z", sourceHash: hashSource(PAGE) }), /recordId/);
});

function scratch() {
  const repo = mkdtempSync(path.join(os.tmpdir(), "book-seals-test-"));
  mkdirSync(path.join(repo, "gm-book", "c9e9"), { recursive: true });
  writeFileSync(path.join(repo, PAGE_FILE), PAGE);
  const storage = path.join(repo, "storage");
  mkdirSync(storage);
  return { repo, storage, paths: pathsFor(repo), done: () => rmSync(repo, { recursive: true, force: true }) };
}

test("a seal of the page as it stands is recorded through the sealer; a seal of older text is reported, never forced", async () => {
  const s = scratch();
  try {
    const good = seal(hashSource(PAGE));
    const stale = seal(hashSource(PAGE.replace("A quiet ride", "An old ride")), "2027-01-19T21:00:00.000Z", "seal00");
    for (const r of [good, stale]) writeFileSync(path.join(s.storage, sealFilename(r)), JSON.stringify(r));
    const pulled = await pullSeals({ inbox: folderInbox(s.storage), paths: s.paths });
    assert.equal(pulled.fetched.length, 2);
    const calls = [];
    const results = applySeals({ paths: s.paths, log: () => {}, sealer: (record) => (calls.push(record.id), { ok: true, message: "sealed" }) });
    assert.deepEqual(calls, [good.id], "only the seal of the current text reaches the sealer");
    const ledger = readLedger(s.paths);
    assert.equal(ledger.entries[good.id].state, "sealed");
    assert.equal(ledger.entries[stale.id].state, "clash");
    assert.match(ledger.entries[stale.id].note, /changed after it was sealed/);
    assert.equal(results.length, 2);
    assert.equal(applySeals({ paths: s.paths, log: () => {}, sealer: () => assert.fail("a settled seal is never applied twice") }).filter((r) => r.entry.state === "sealed").length, 0);
  } finally {
    s.done();
  }
});

test("the build lets a page say live when it was sealed by reading in the Book", async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "book-seal-build-"));
  try {
    const scene = { ...parseScene(PAGE, { file: PAGE_FILE, order: 1 }), status: "live" };
    const book = { episode: { id: "c9e9" }, scenes: [scene], cast: [], files: { scenes: { [scene.id]: PAGE_FILE } } };
    const sealed = sealByReading({ id: scene.id, authoring: { status: "drafted" } }, { sealedBy: "Ingram", readAt: "2027-01-20T21:00:00.000Z", sourceHash: hashSource(PAGE), recordId: "book-seal-c9e9-the-sample-20270120T210000000-seal01" });
    mkdirSync(path.join(dir, "reviews"), { recursive: true });
    writeFileSync(bookReviewPath(scene.id, dir), JSON.stringify({ sceneId: scene.id, authoring: sealed.authoring }));
    assert.deepEqual(unsealedLivePages([{ ...book, scenes: [scene] }], { dir }), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("seal.mjs records a seal by reading only through sealByReading, and only for the exact text that was sealed", () => {
  const src = readFileSync(path.join(REPO, "tools", "book", "seal.mjs"), "utf8");
  assert.match(src, /if \(command === "book-key"\) \{/);
  assert.match(src, /if \(hashSource\(readFileSync\(bookPage\.file, "utf8"\)\) !== hash\) die\(/, "a changed page refuses the seal");
  assert.match(src, /sealed = sealByReading\(/);
  const pull = readFileSync(path.join(REPO, "tools", "book", "edits.mjs"), "utf8");
  assert.doesNotMatch(pull, /authoring\.status\s*=/, "the pull never writes a seal itself");
  assert.match(pull, /"book-key", record\.sceneId/);
});

test("a seal she pressed before the canon cut names its page in canon/book/: it is applied to the page in gm-book/", async () => {
  const s = scratch();
  try {
    const old = makeSealRecord({ sceneId: "c9e9-the-sample", episode: "c9e9", file: "canon/book/c9e9/01-the-sample.md", sourceHash: hashSource(PAGE), at: "2027-01-20T21:00:00.000Z", rand: "old001", by: "Ingram" });
    assert.deepEqual(validateSealRecord(old), [], "the module still takes the record");
    writeFileSync(path.join(s.storage, sealFilename(old)), JSON.stringify(old));
    await pullSeals({ inbox: folderInbox(s.storage), paths: s.paths });
    const calls = [];
    const [result] = applySeals({ paths: s.paths, log: () => {}, sealer: (record) => (calls.push(record.id), { ok: true, message: "sealed" }) });
    assert.deepEqual(calls, [old.id], "the page at its new home is the text she sealed, so the seal goes through");
    assert.equal(result.entry.state, "sealed");
    assert.equal(result.entry.file, PAGE_FILE, "the ledger names the page where it is now");
  } finally {
    s.done();
  }
});

test("the real sealer is the Book's own seal, tools/book/seal.mjs", () => {
  const pull = readFileSync(path.join(REPO, "tools", "book", "edits.mjs"), "utf8");
  assert.match(pull, /path\.join\(paths\.repo, "tools", "book", "seal\.mjs"\), "book-key"/);
  assert.ok(existsSync(path.join(REPO, "tools", "book", "seal.mjs")));
  assert.equal(existsSync(path.join(REPO, "tools", "scene-signoff", "seal.mjs")), false, "the Sign-Off has no seal of its own any more");
});
