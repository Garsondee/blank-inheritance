// The house's edit guard (tools/house/pre-edit.mjs, D189): the PreToolUse hook that runs before every Edit, Write and
// MultiEdit. It was tools/story/pre-edit.mjs, the old story store's guard; the canon cut kept what is still live (the attic
// and the quarantine read-only, the reminder of where story belongs) and dropped canon's filing rules and its re-read stop.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const HOOK = path.join(ROOT, "tools", "house", "pre-edit.mjs");
const NEW = "node tools/house/pre-edit.mjs";
const OLD = "node tools/story/pre-edit.mjs";

/** A scratch house: the story's cards, and the old rooms the guard used to rule (canon/, ideas/story/, the timeline's notes). */
function scratch() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "house-hook-"));
  const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), text); };
  put("story/ledger/cards.md", "# The cards\n\n## manako · Manako\nkind: person\nnames: Manako | the old man at the window\n\n## watcher · The Watcher\nkind: thing\nnames: The Watcher | the cameras\n");
  put("canon/decisions/D001.md", "# D001 · 2026-10-01 · The start\nkind: timeline\n");
  put("canon/decisions/D002.md", "# D002 · 2026-10-07 · A merge\nkind: merge\n\n## Merges\n\n## Changes\n");
  put("ideas/story/old.md", "# Old\n");
  return root;
}

function run(root, toolName, toolInput) {
  const r = spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ tool_name: toolName, tool_input: toolInput }), env: { ...process.env, BI_HOUSE_ROOT: root }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null;
}
const edit = (root, file) => run(root, "Edit", { file_path: path.join(root, file) });
const write = (root, file, content) => run(root, "Write", { file_path: file, content });
const denied = (out) => out?.permissionDecision === "deny";

test("the attic is read-only, all but its index (D189)", () => {
  const root = scratch();
  try {
    assert.ok(denied(edit(root, "attic/design/strategy-layer.md")));
    assert.ok(denied(edit(root, "attic/tools/story/lib.mjs")), "the old story tools, once they are in the attic");
    assert.equal(edit(root, "attic/README.md"), null, "the index is written as each batch moves in");
    assert.equal(edit(root, "atticus.md"), null, "only the folder, not a name that starts the same");
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("quarantine is read-only (D154), and the refusal says where the story is now", () => {
  const root = scratch();
  try {
    const out = edit(root, "quarantine/ideas/story/v4.md");
    assert.ok(denied(out));
    assert.match(out.permissionDecisionReason, /story\/DEPTH\.md/);
    assert.doesNotMatch(out.permissionDecisionReason, /canon/, "it no longer sends anyone to canon/");
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("canon's filing rules and its re-read stop are gone: canon/, its records, ideas/story/ and the timeline's notes pass straight through", () => {
  const root = scratch();
  try {
    for (const f of ["canon/decisions/D001.md", "canon/decisions/D002.md", "canon/world/manako.md", "ideas/story/a-new-dossier.md", "harvest/timeline/notes.json", "design/plot-timeline.md"]) {
      assert.equal(edit(root, f), null, `${f} passes: the old store's rules left with it`);
    }
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("a design document, the agents' instructions or a memory file that names the story's people is reminded where story belongs; never refused", () => {
  const root = scratch();
  try {
    const design = write(root, path.join(root, "design/new-idea.md"), "Manako secretly funds the Watcher's cult.");
    assert.equal(design.permissionDecision, undefined, "a reminder, not a refusal");
    assert.match(design.additionalContext, /names Manako, Watcher/);
    assert.match(design.additionalContext, /belongs in story\/DEPTH\.md, the plot's one home, which the Plot Agent alone writes/);
    assert.match(design.additionalContext, /its ledger \(story\/ledger\/\)/);
    assert.doesNotMatch(design.additionalContext, /canon/, "story is sent to DEPTH.md and the ledger, never to canon");
    const memory = write(root, "C:/Users/someone/.claude/projects/x/memory/note.md", "Manako was a chemist.");
    assert.match(memory.additionalContext, /Memory never holds story facts: point at the DEPTH\.md section or the ledger record instead/);
    assert.match(write(root, path.join(root, "CLAUDE.md"), "Manako").additionalContext, /names Manako/);
    assert.equal(write(root, path.join(root, "design/new-idea.md"), "A note about test timing."), null, "no names, no reminder");
    assert.equal(write(root, path.join(root, "design/new-idea.md"), "the old man at the window"), null, "a description is not a name");
    for (const f of ["tools/x.mjs", "story/DEPTH.md", "gm-book/cast.md", "data/npcs/manako.json"]) {
      assert.equal(write(root, path.join(root, f), "Manako"), null, `${f}: the code, the plot's home, the Book and the trades' files name people by right`);
    }
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("the guard needs nothing of canon/, tools/story/ or tools/timeline/: Node's own modules only, and it runs in a house without them", () => {
  const src = fs.readFileSync(HOOK, "utf8");
  const imports = [...src.matchAll(/^import .* from "([^"]+)";$/gm)].map((m) => m[1]);
  assert.deepEqual(imports.filter((s) => !s.startsWith("node:")), [], "no import but node's own");
  assert.doesNotMatch(src, /await import\(/);
  const bare = fs.mkdtempSync(path.join(os.tmpdir(), "house-bare-"));
  try {
    assert.ok(denied(edit(bare, "attic/x.md")), "the attic rule needs nothing on disk");
    assert.equal(write(bare, path.join(bare, "design/x.md"), "Manako"), null, "with no cards, no names and no reminder, and no error");
  } finally { fs.rmSync(bare, { recursive: true, force: true }); }
});

test("a story guard runs before every Edit, Write and MultiEdit: this one, once the Boss points .claude/settings.json at it", (t) => {
  const settings = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude", "settings.json"), "utf8"));
  const commands = (event) => (settings.hooks?.[event] ?? []).flatMap((h) => (h.hooks ?? []).map((x) => x.command));
  const guarded = (command) => (settings.hooks?.PreToolUse ?? []).some((h) => /Edit\|Write\|MultiEdit/.test(h.matcher) && (h.hooks ?? []).some((x) => x.command === command));
  // Retired for Blank Inheritance 2.0 by the Boss Agent (23 November 2026, card bi-a67.2): the old plot's session-start line.
  assert.ok(!commands("SessionStart").includes("node tools/story/session-start.mjs"));
  if (guarded(OLD) && !guarded(NEW)) {
    // The config is the Boss's: until the switch, the old guard still runs, and this one is ready beside it (D189).
    t.diagnostic(`.claude/settings.json still runs "${OLD}"; the Boss points it at "${NEW}"`);
    return;
  }
  assert.ok(guarded(NEW), `"${NEW}" runs before every Edit, Write and MultiEdit`);
  assert.ok(!commands("PreToolUse").includes(OLD), "and the old story guard no longer does");
});
