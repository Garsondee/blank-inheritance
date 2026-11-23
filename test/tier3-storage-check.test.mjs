// bd bi-a67.20, 2026-11-23: on the live server an upload to the module's storage root was refused while a subfolder took
// one. Almost everything the module keeps is saved at that root (her Book edits and seals, the admin snapshot, the
// harvests), so every GM login tries it once; a refusal is said out loud, on a notice that stays, in the server's own
// words, and both answers are saved in a subfolder, because Foundry's server never logs a refused upload.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkStorageRoot, describeAnswer, postToStorage, DIAGNOSIS_DIR, STORAGE_PROBE } from "../module/blank-inheritance/scripts/foundry/storage-check.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const quietly = async (fn) => {
  const keep = console.error;
  console.error = () => {};
  try {
    return await fn();
  } finally {
    console.error = keep;
  }
};

test("the check posts one small file at the storage root itself, and says nothing when it saves", async () => {
  const posts = [];
  const result = await checkStorageRoot({ post: async (dir, name) => (posts.push({ dir, name }), { ok: true, status: 200 }), notify: { error: () => assert.fail("no notice when it saves") }, now: () => "2027-01-08T19:00:00.000Z", user: "Gamemaster" });
  assert.equal(result.ok, true);
  assert.deepEqual(posts, [{ dir: "", name: STORAGE_PROBE }], "the root, where the records are saved, and only the root");
});

test("a refusal keeps the server's words: on a notice that stays, and saved in the subfolder with the root's answer", async () => {
  const posts = [];
  const notices = [];
  const post = async (dir, name, data) => {
    posts.push({ dir, name, data });
    return dir === "" ? { ok: false, status: 200, body: { error: "Target directory /x/storage/ does not exist." } } : { ok: true, status: 200 };
  };
  const result = await quietly(() => checkStorageRoot({ post, notify: { error: (m, o) => notices.push({ m, o }) } }));
  assert.equal(result.ok, false);
  assert.deepEqual(posts.map((p) => p.dir), ["", DIAGNOSIS_DIR]);
  assert.match(posts[1].data.root.said, /the server said: Target directory/);
  assert.equal(notices.length, 1);
  assert.deepEqual(notices[0].o, { permanent: true });
  for (const what of ["Edit page", "Seal this page", "admin reset", "Target directory /x/storage/ does not exist", `storage/${DIAGNOSIS_DIR}/${STORAGE_PROBE}`]) assert.ok(notices[0].m.includes(what), `names ${what}`);
});

test("every kind of answer is put in words: an error, a page that is not JSON, a failed request", () => {
  assert.equal(describeAnswer({ ok: true }), "saved");
  assert.equal(describeAnswer({ ok: false, body: { error: "No file was uploaded" } }), "the server said: No file was uploaded");
  assert.equal(describeAnswer({ ok: false, status: 413, text: "<html>\n<h1>413 Request Entity Too Large</h1>" }), "HTTP 413: <html> <h1>413 Request Entity Too Large</h1>");
  assert.equal(describeAnswer({ ok: false, thrown: "Failed to fetch" }), "the request failed: Failed to fetch");
});

test("the post is the request FilePicker.upload sends: source data, the storage target, the file", async () => {
  let sent = null;
  const fetchImpl = async (url, init) => ((sent = { url, form: init.body }), { status: 200, text: async () => JSON.stringify({ status: "success", path: "modules/blank-inheritance/storage/x.json" }) });
  const answer = await postToStorage("", "x.json", { a: 1 }, { fetchImpl, route: (p) => `/${p}` });
  assert.equal(answer.ok, true);
  assert.equal(sent.url, "/upload");
  assert.equal(sent.form.get("source"), "data");
  assert.equal(sent.form.get("target"), "modules/blank-inheritance/storage/");
  assert.equal(sent.form.get("upload").name, "x.json");
  const refused = await postToStorage("", "x.json", {}, { fetchImpl: async () => ({ status: 200, text: async () => JSON.stringify({ error: "nope" }) }), route: (p) => p });
  assert.equal(refused.ok, false);
});

test("the module runs the check at every GM login, before anything else saves", () => {
  const src = readFileSync(path.join(REPO, "module", "blank-inheritance", "scripts", "blank-inheritance.mjs"), "utf8");
  assert.match(src, /import \{ checkStorageRoot \} from "\.\/foundry\/storage-check\.mjs";/);
  assert.match(src, /if \(game\.user\.isGM\) \{\s*\/\/[^\n]*\n\s*try \{\s*await checkStorageRoot\(\);/);
});
