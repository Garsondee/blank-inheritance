// Ingram's edits to Book pages (design/gm-book.md §11): the record, the overlay the Book shows, the merge home, and
// the guard that no line she wrote goes missing. Her rule (design/scene-edits.md): she rewrites scenes only on the
// live server, and nothing old may overwrite what she wrote.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  addedLines,
  hashSource,
  isSettled,
  makeEditRecord,
  missingHerLines,
  overlayEdits,
  recordFilename,
  recordIdFromFilename,
  savedLabel,
  validateEditRecord
} from "../../module/blank-inheritance/scripts/core/book/edits.mjs";
import { parseScene } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { checkReversions, mergePending, pathsFor, pullRecords, readLedger, resolveHers, status } from "../../tools/book/edits.mjs";
import { folderInbox } from "../../tools/scene-edits/inbox.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
// A sample page made for these tests (test/fixtures/book/sample-page.md), standing at PAGE_FILE in a scratch repo.
const PAGE_FILE = "gm-book/c9e9/01-the-sample.md";
const PAGE = readFileSync(path.join(REPO, "test", "fixtures", "book", "sample-page.md"), "utf8").replace(/\r\n/g, "\n");
const SCENE_ID = "c9e9-the-sample";

const edit = (baseText, text, at = "2027-02-05T20:15:00.000Z", rand = "abc123") =>
  makeEditRecord({ sceneId: SCENE_ID, episode: "c9e9", file: PAGE_FILE, baseText, text, at, rand, by: "Gamemaster" });

test("a page's hash is stable, ignores Windows line endings, and changes with one character", () => {
  assert.equal(hashSource(PAGE), hashSource(PAGE.replace(/\n/g, "\r\n")));
  assert.notEqual(hashSource(PAGE), hashSource(PAGE + " "));
  assert.match(hashSource(""), /^[0-9a-f]{16}$/);
});

test("a record is the whole page, checked against its own hashes, named by its id", () => {
  const r = edit(PAGE, PAGE.replace("A quiet ride back", "A slow ride back"));
  assert.deepEqual(validateEditRecord(r), []);
  assert.equal(recordIdFromFilename(recordFilename(r)), r.id);
  assert.match(r.id, /^book-edit-c9e9-the-sample-20270205T201500000-abc123$/);
  assert.ok(validateEditRecord({ ...r, text: r.text + "x" }).some((p) => /hash/.test(p)), "a tampered text is refused");
  assert.ok(validateEditRecord({ ...r, file: "data/book/c9e9.json" }).some((p) => /Book page/.test(p)));
  assert.equal(recordIdFromFilename("scene-edit-whatever.json"), null);
});

test("the Book shows her latest edit over the deployed page, until the ledger settles it", () => {
  const deployed = { ...parseScene(PAGE, { file: PAGE_FILE, order: 1 }), file: PAGE_FILE, source: PAGE, sourceHash: hashSource(PAGE) };
  const hers = PAGE.replace("A quiet ride back", "A slow ride back");
  const first = edit(PAGE, hers, "2027-02-05T20:15:00.000Z", "aaaa11");
  const second = edit(hers, hers.replace("A slow ride back", "A long, slow ride back"), "2027-02-05T20:20:00.000Z", "bbbb22");
  const parse = (text, scene) => parseScene(text, { file: scene.file, order: scene.order });

  const shown = overlayEdits([deployed], [first, second], parse);
  assert.match(shown.scenes[0].point, /A long, slow ride back/, "the latest edit wins");
  assert.equal(shown.edits[SCENE_ID].id, second.id);
  assert.equal(shown.edits[SCENE_ID].clash, true, "the second edit started from her first, not from the deployed page");

  const merged = { entries: { [first.id]: { state: "merged" }, [second.id]: { state: "merged" } } };
  assert.equal(overlayEdits([deployed], [first, second], parse, merged).scenes[0], deployed, "settled records are never laid over a page again");
  const inClash = { entries: { [second.id]: { state: "clash" } } };
  assert.match(overlayEdits([deployed], [first, second], parse, inClash).scenes[0].point, /long, slow/, "a clash stays on screen");
  assert.ok(isSettled(merged, first.id) && !isSettled(inClash, second.id));

  const deployedHers = { ...deployed, source: second.text, sourceHash: second.textHash };
  assert.equal(overlayEdits([deployedHers], [second], parse).scenes[0], deployedHers, "once her page is deployed, nothing is laid over it");

  const broken = edit(PAGE, "not a page");
  const bad = overlayEdits([deployed], [broken], parse);
  assert.equal(bad.scenes[0], deployed);
  assert.equal(bad.problems.length, 1);
});

test("her lines are the ones she added, and the guard finds any that went missing", () => {
  const base = "a\nb\nc\n";
  const r1 = edit(base, "a\nB, rewritten\nc\nd, new\n", "2027-02-05T20:00:00.000Z", "r1r1r1");
  assert.deepEqual(addedLines(r1.baseText, r1.text), ["B, rewritten", "d, new"]);
  assert.deepEqual(missingHerLines("a\nB, rewritten\nc\nd, new\n", [r1]), []);
  assert.deepEqual(missingHerLines("a\nb\nc\nd, new\n", [r1]).map((m) => m.line), ["B, rewritten"], "an old line put back over hers is caught");
  const r2 = edit(r1.text, "a\nc\nd, new\n", "2027-02-05T21:00:00.000Z", "r2r2r2");
  assert.deepEqual(missingHerLines("a\nc\nd, new\n", [r1, r2]), [], "she may take her own line back out");
});

test("a save time reads the way a person says it", () => {
  const now = Date.parse("2027-02-05T20:30:00");
  assert.equal(savedLabel(new Date(now - 20000).toISOString(), now), "saved just now");
  assert.equal(savedLabel(new Date(now - 12 * 60000).toISOString(), now), "saved 12 min ago");
  assert.match(savedLabel(new Date(Date.parse("2027-02-05T14:05:00")).toISOString(), now), /^saved today at 14:05$/);
  assert.match(savedLabel(new Date(Date.parse("2027-02-04T22:10:00")).toISOString(), now), /^saved yesterday at 22:10$/);
  assert.equal(savedLabel(new Date(Date.parse("2026-10-24T09:00:00")).toISOString(), now), "saved on 24 October");
});

/* ---------------------------------------------------------------- the merge home, in a scratch repo */

function scratch() {
  const repo = mkdtempSync(path.join(os.tmpdir(), "book-edits-test-"));
  mkdirSync(path.join(repo, "gm-book", "c9e9"), { recursive: true });
  writeFileSync(path.join(repo, PAGE_FILE), PAGE);
  const storage = path.join(repo, "storage");
  mkdirSync(storage);
  const put = (r) => writeFileSync(path.join(storage, recordFilename(r)), JSON.stringify(r, null, 2));
  const page = () => readFileSync(path.join(repo, PAGE_FILE), "utf8");
  return { repo, storage, put, page, paths: pathsFor(repo), done: () => rmSync(repo, { recursive: true, force: true }) };
}
const quiet = () => {};

test("an edit of an unchanged page is written word for word, recorded, and pulled only once", async () => {
  const s = scratch();
  try {
    const hers = PAGE.replace("A quiet ride back", "A slow ride back");
    s.put(edit(PAGE, hers));
    const first = await pullRecords({ inbox: folderInbox(s.storage), paths: s.paths });
    assert.equal(first.fetched.length, 1);
    assert.deepEqual(first.problems, []);
    const results = mergePending({ paths: s.paths, log: quiet });
    assert.equal(results[0].entry.state, "merged");
    assert.equal(s.page(), hers);
    assert.ok(existsSync(path.join(s.paths.harvest, recordFilename(results[0].record))), "the record is kept in harvest/book-edits");
    assert.equal(readLedger(s.paths).entries[results[0].record.id].state, "merged");
    const again = await pullRecords({ inbox: folderInbox(s.storage), paths: s.paths });
    assert.equal(again.fetched.length, 0);
    assert.equal(mergePending({ paths: s.paths, log: quiet }).length, 0, "a settled edit is never merged twice");
    assert.deepEqual(checkReversions(s.paths), []);
  } finally {
    s.done();
  }
});

test("if the repo changed elsewhere in the page since she started, both changes are kept", async () => {
  const s = scratch();
  try {
    const hers = PAGE.replace("A quiet ride back", "A slow ride back");
    s.put(edit(PAGE, hers));
    writeFileSync(path.join(s.repo, PAGE_FILE), PAGE.replace("minutes: 10", "minutes: 12"));
    await pullRecords({ inbox: folderInbox(s.storage), paths: s.paths });
    const [r] = mergePending({ paths: s.paths, log: quiet });
    assert.equal(r.entry.state, "merged");
    assert.match(r.entry.note, /changes made in the repo/);
    assert.ok(s.page().includes("A slow ride back") && s.page().includes("minutes: 12"));
  } finally {
    s.done();
  }
});

test("if the repo changed the same lines, it is a clash: nothing written, settled her way on request", async () => {
  const s = scratch();
  try {
    const hers = PAGE.replace("A quiet ride back", "A slow ride back");
    const record = edit(PAGE, hers);
    s.put(record);
    const mine = PAGE.replace("A quiet ride back", "A brisk ride back");
    writeFileSync(path.join(s.repo, PAGE_FILE), mine);
    await pullRecords({ inbox: folderInbox(s.storage), paths: s.paths });
    const [r] = mergePending({ paths: s.paths, log: quiet });
    assert.equal(r.entry.state, "clash");
    assert.equal(s.page(), mine, "a clash writes nothing");
    assert.equal(status(s.paths)[0].state, "clash");
    resolveHers(record.id, { paths: s.paths });
    assert.equal(s.page(), hers, "settled her way: her page, word for word");
    assert.equal(readLedger(s.paths).entries[record.id].state, "merged-hers");
  } finally {
    s.done();
  }
});

test("the guard fails when a line she wrote is later lost from the page", async () => {
  const s = scratch();
  try {
    const hers = PAGE.replace("A quiet ride back", "A slow ride back");
    s.put(edit(PAGE, hers));
    await pullRecords({ inbox: folderInbox(s.storage), paths: s.paths });
    mergePending({ paths: s.paths, log: quiet });
    writeFileSync(path.join(s.repo, PAGE_FILE), PAGE);
    const missing = checkReversions(s.paths);
    assert.equal(missing.length, 1);
    assert.match(missing[0].line, /A slow ride back/);
  } finally {
    s.done();
  }
});

test("a broken or tampered record is reported and not kept", async () => {
  const s = scratch();
  try {
    const r = edit(PAGE, PAGE.replace("A quiet ride back", "A slow ride back"));
    writeFileSync(path.join(s.storage, recordFilename(r)), JSON.stringify({ ...r, text: r.text + "tampered" }));
    const { fetched, problems } = await pullRecords({ inbox: folderInbox(s.storage), paths: s.paths });
    assert.equal(fetched.length, 0);
    assert.match(problems[0], /not a usable edit/);
  } finally {
    s.done();
  }
});

/* ---------------------------------------------------------------- the real repo */

test("every compiled scene carries its page, and its hash, exactly as written", () => {
  for (const { id: ep } of JSON.parse(readFileSync(path.join(REPO, "data", "book", "index.json"), "utf8")).episodes) {
    const book = JSON.parse(readFileSync(path.join(REPO, "data", "book", `${ep}.json`), "utf8"));
    for (const s of book.scenes) {
      assert.ok(s.file && s.source && s.sourceHash, `${s.id} has no page`);
      assert.equal(s.source, readFileSync(path.join(REPO, s.file), "utf8").replace(/\r\n/g, "\n"), `${s.id}'s source is stale`);
      assert.equal(s.sourceHash, hashSource(s.source));
    }
  }
});

test("the guard holds in this repo: every line Ingram wrote in a merged Book edit is still in its page", () => {
  assert.deepEqual(checkReversions(pathsFor(REPO)), []);
});

test("step 0 of a deploy brings her Book edits home, and its guard refuses a deploy that lost a line of hers", async () => {
  const { bookEditsForDeploy } = await import("../../tools/book/edits.mjs");
  const s = scratch();
  try {
    const hers = PAGE.replace("A quiet ride back", "A slow ride back");
    s.put(edit(PAGE, hers));
    const lines = [];
    const first = await bookEditsForDeploy({ repoRoot: s.repo, inbox: folderInbox(s.storage), log: (l) => lines.push(l) });
    assert.deepEqual(first.missing, []);
    assert.equal(s.page(), hers);
    assert.ok(lines.some((l) => /1 Book edit\(s\) of hers came home/.test(l)));
    writeFileSync(path.join(s.repo, PAGE_FILE), PAGE);
    const dry = await bookEditsForDeploy({ dryRun: true, repoRoot: s.repo, log: quiet });
    assert.equal(dry.missing.length, 1, "a dry run still runs the guard");
  } finally {
    s.done();
  }
});

test("the deploy calls Book edits in step 0 and refuses on the guard (tools/module-sync/deploy.mjs)", () => {
  const src = readFileSync(path.join(REPO, "tools", "module-sync", "deploy.mjs"), "utf8");
  assert.match(src, /import \{ bookEditsForDeploy, checkReversions as checkBookReversions, pathsFor as bookEditPaths \} from "\.\.\/book\/edits\.mjs";/);
  assert.match(src, /bookMissing = \(deps\.checkBookReversions \?\? checkBookReversions\)\(bookEditPaths\(config\.repoRoot\)\);/, "the guard runs on every deploy");
  assert.match(src, /if \(bookMissing\.length\) \{[\s\S]*?REFUSED/);
});

test("a pull with nothing new leaves the ledger untouched (a quiet deploy writes nothing)", () => {
  const s = scratch();
  try {
    assert.equal(mergePending({ paths: s.paths, log: quiet }).length, 0);
    assert.equal(existsSync(s.paths.ledger), false, "no ledger is written when nothing came home");
  } finally {
    s.done();
  }
});

test("an edit she saved before the canon cut names its page in canon/book/: it merges into the page in gm-book/, and the guard reads it there", async () => {
  const s = scratch();
  try {
    const hers = PAGE.replace("A quiet ride back", "A slow ride back");
    const old = makeEditRecord({ sceneId: SCENE_ID, episode: "c9e9", file: "canon/book/c9e9/01-the-sample.md", baseText: PAGE, text: hers, at: "2027-02-05T20:15:00.000Z", rand: "old001", by: "Gamemaster" });
    assert.deepEqual(validateEditRecord(old), [], "the module still takes the record");
    s.put(old);
    await pullRecords({ inbox: folderInbox(s.storage), paths: s.paths });
    const [result] = mergePending({ paths: s.paths, log: quiet });
    assert.equal(result.entry.state, "merged");
    assert.equal(result.entry.file, PAGE_FILE, "the ledger names the page where it is now");
    assert.equal(s.page(), hers, "her words are in the page at its new home");
    assert.equal(existsSync(path.join(s.repo, "canon")), false, "nothing is written to the old home");
    assert.deepEqual(status(s.paths).map((r) => r.file), [PAGE_FILE]);
    writeFileSync(path.join(s.repo, PAGE_FILE), PAGE);
    assert.equal(checkReversions(s.paths).length, 1, "the guard finds her missing line in the page at its new home");
    resolveHers(old.id, { paths: s.paths });
    assert.equal(s.page(), hers, "settled her way, into the page at its new home");
  } finally {
    s.done();
  }
});
