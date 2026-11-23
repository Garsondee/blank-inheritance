// bd bi-a67.20, 2026-11-23: on the live server an upload to the module's storage root was refused while a subfolder took
// one. Almost everything the module keeps is saved at that root (her Book edits and seals, the admin snapshot, the
// harvests), so every GM login tries it once, and a refusal is said out loud, on a notice that stays.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkStorageRoot, storageRefusedMessage, STORAGE_PROBE } from "../module/blank-inheritance/scripts/foundry/storage-check.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("the check writes one small file at the storage root itself", async () => {
  const writes = [];
  const result = await checkStorageRoot({ write: async (dir, name, data) => writes.push({ dir, name, data }), notify: { error: () => assert.fail("no notice when it saves") }, now: () => "2027-01-08T19:00:00.000Z", user: "Gamemaster" });
  assert.deepEqual(result, { ok: true });
  assert.equal(writes.length, 1);
  assert.equal(writes[0].dir, "", "the root, where the records are saved, not a subfolder");
  assert.equal(writes[0].name, STORAGE_PROBE);
});

test("a refusal is a notice that stays, naming what cannot be saved", async () => {
  const notices = [];
  const quiet = console.error;
  console.error = () => {};
  try {
    const result = await checkStorageRoot({ write: async () => { throw new Error("uploadPersistent did not return a success result"); }, notify: { error: (m, o) => notices.push({ m, o }) } });
    assert.equal(result.ok, false);
    assert.equal(notices.length, 1);
    assert.deepEqual(notices[0].o, { permanent: true });
    for (const what of ["Edit page", "Seal this page", "admin reset", "uploadPersistent did not return"]) assert.ok(notices[0].m.includes(what), `names ${what}`);
  } finally {
    console.error = quiet;
  }
  assert.match(storageRefusedMessage("x"), /Foundry's own red notice/);
});

test("the module runs the check at every GM login, before anything else saves", () => {
  const src = readFileSync(path.join(REPO, "module", "blank-inheritance", "scripts", "blank-inheritance.mjs"), "utf8");
  assert.match(src, /import \{ checkStorageRoot \} from "\.\/foundry\/storage-check\.mjs";/);
  assert.match(src, /if \(game\.user\.isGM\) \{\s*\/\/[^\n]*\n\s*try \{\s*await checkStorageRoot\(\);/);
});
