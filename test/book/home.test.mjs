// The GM Book's own home (design/gm-book.md §20; D189, the canon cut, 2026-11-26): its pages moved from canon/book/, the
// old plot's store, to gm-book/ at the top of the repo, and its seal moved from the Sign-Off to tools/book/seal.mjs.
//
// canon/book must not come back: the old story build (tools/story/copies.mjs, which the auto-sync ran until the canon cut's
// step 2) wrote the old plot's facts into canon/book/cast.md's knows: and next: lines wherever an old fact named a cast id,
// and two did (canon/world/manako.md). Out of canon/, the Book is out of its reach, whoever runs that build.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { BOOK_DIR } from "../../tools/book/build.mjs";
import { BOOK_HOME, BOOK_PAGE_FILE } from "../../module/blank-inheritance/scripts/core/book/edits.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

test("the Book's pages live in gm-book/ at the top of the repo, and nothing is left of canon/book", () => {
  assert.equal(BOOK_HOME, "gm-book");
  assert.equal(BOOK_DIR, path.join(REPO, BOOK_HOME), "the build reads the home the records name");
  for (const f of ["index.json", "cast.md"]) assert.ok(existsSync(path.join(BOOK_DIR, f)), `${BOOK_HOME}/${f}`);
  assert.equal(existsSync(path.join(REPO, "canon", "book")), false, "canon/book is gone, so the old story build cannot write into the cast");
});

test("every scene the server is sent names its page in gm-book/, and the page is there", () => {
  const index = JSON.parse(readFileSync(path.join(REPO, "data", "book", "index.json"), "utf8"));
  assert.ok(index.episodes.length > 0, "the Book has episodes");
  for (const { id } of index.episodes) {
    const book = JSON.parse(readFileSync(path.join(REPO, "data", "book", `${id}.json`), "utf8"));
    assert.match(book.$comment, /from gm-book;/, `${id}: the compiled file says where it was built from`);
    for (const s of book.scenes) {
      assert.ok(s.file.startsWith(`${BOOK_HOME}/`) && BOOK_PAGE_FILE.test(s.file), `${s.id}: ${s.file} is a page in the home`);
      assert.ok(existsSync(path.join(REPO, s.file)), `${s.id}: ${s.file} exists`);
    }
  }
});

test("the seal runs from the Book's home and needs nothing of the Sign-Off or the old story tools", () => {
  const src = readFileSync(path.join(REPO, "tools", "book", "seal.mjs"), "utf8");
  const imports = [...src.matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.ok(imports.length > 0, "the seal's imports were read");
  for (const spec of imports) assert.doesNotMatch(spec, /scene-signoff|\/story\/|corpus\.mjs/, `the seal imports ${spec}`);
  assert.doesNotMatch(src, /await import\(/, "and nothing later, either");
  const first = JSON.parse(readFileSync(path.join(REPO, "data", "book", "b1c1e1.json"), "utf8")).scenes[0];
  const run = spawnSync(process.execPath, [path.join(REPO, "tools", "book", "seal.mjs"), "show", first.id], { cwd: REPO, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, new RegExp(`^${first.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}  \\[`), "show reads the page and its record, and writes nothing");
});

test("the pages made at the table are filed in the Book's home too", () => {
  const src = readFileSync(path.join(REPO, "tools", "book", "improvised.mjs"), "utf8");
  assert.match(src, /fileImprovised\(records, path\.join\(REPO, BOOK_HOME, "improvised"\)/);
});
