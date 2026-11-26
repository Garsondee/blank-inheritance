// The old edit-hook path forwards to the house hook (D189): tools/story/pre-edit.mjs is a stub for sessions that still
// hold the hook config of before 75fb6f8a. On the same Edit calls, with Windows paths as Claude Code sends them, it must
// answer exactly as tools/house/pre-edit.mjs does: the same stdout, stderr and exit code, byte for byte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const win = (rel) => path.win32.join(repoRoot.split(path.sep).join("\\").replace(/\//g, "\\"), rel);
const run = (hook, input) => spawnSync(process.execPath, [path.join(repoRoot, hook)], { cwd: repoRoot, input, encoding: "utf8" });

const CASES = [
  ["an attic file (refused)", "attic\\design\\x.md", "deny"],
  ["the attic's index (allowed)", "attic\\README.md", "allow"],
  ["a quarantine file (refused)", "quarantine\\old-plot\\x.md", "deny"],
  ["a design document", "design\\gm-book.md", null],
  ["the plot", "story\\DEPTH.md", null],
];

for (const [label, rel, expect] of CASES) {
  test(`the stub answers as the house hook does: ${label}`, () => {
    const input = JSON.stringify({ tool_name: "Edit", tool_input: { file_path: win(rel), old_string: "a", new_string: "b" } });
    const house = run("tools/house/pre-edit.mjs", input);
    const stub = run("tools/story/pre-edit.mjs", input);
    assert.equal(stub.status, house.status, "exit code");
    assert.equal(stub.stdout, house.stdout, "stdout");
    assert.equal(stub.stderr, house.stderr, "stderr");
    const decision = house.stdout.trim() ? JSON.parse(house.stdout).hookSpecificOutput?.permissionDecision : undefined;
    if (expect === "deny") assert.equal(decision, "deny", "the house hook refuses it");
    if (expect === "allow") assert.notEqual(decision, "deny", "the house hook lets it through");
  });
}

test("the stub passes on a failing exit code too (garbage on stdin)", () => {
  const house = run("tools/house/pre-edit.mjs", "not json");
  const stub = run("tools/story/pre-edit.mjs", "not json");
  assert.equal(stub.status, house.status);
  assert.equal(stub.stdout, house.stdout);
  assert.equal(stub.stderr, house.stderr);
});
