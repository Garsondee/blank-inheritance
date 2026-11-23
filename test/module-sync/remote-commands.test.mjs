// Remote commands stay under Windows' command-line limit (tools/module-sync/remote.mjs#chainCommands). Found
// 2026-11-23: the old plot's retirement asked one prune to delete 415 files in a single `rm && rm && ...` command,
// and the deploy failed with spawn ENAMETOOLONG before deleting any of them.
import { test } from "node:test";
import assert from "node:assert/strict";

import { chainCommands, MAX_REMOTE_COMMAND } from "../../tools/module-sync/remote.mjs";

const dir = "/home/ubuntu/foundrydata/Data/modules/blank-inheritance/data/campaign";
const rm = (p) => `rm -f -- '${dir}/${p}'`;

test("a prune of 415 files becomes several commands, each under the limit, every file once and in order", () => {
  const paths = Array.from({ length: 415 }, (_, i) => `scene-briefs/episode-c1e2--a-long-old-scene-name-${String(i).padStart(3, "0")}.json`);
  const parts = paths.map(rm);
  const commands = chainCommands(parts);
  assert.ok(commands.length > 1, "split into more than one command");
  for (const c of commands) assert.ok(c.length <= MAX_REMOTE_COMMAND, `a command of ${c.length} characters`);
  assert.deepEqual(commands.flatMap((c) => c.split(" && ")), parts, "every part, once, in order");
  assert.ok(MAX_REMOTE_COMMAND < 32767, "well under Windows' own limit");
});

test("a short list stays the single command it always was", () => {
  const parts = ["a.json", "b/c.json"].map(rm);
  assert.deepEqual(chainCommands(parts), [parts.join(" && ")]);
  assert.deepEqual(chainCommands([]), []);
});

test("one part longer than the limit is refused, never sent", () => {
  assert.throws(() => chainCommands(["x".repeat(MAX_REMOTE_COMMAND + 1)]), /longer than/);
  assert.deepEqual(chainCommands(["ab", "cd", "ef"], 8), ["ab && cd", "ef"]);
});
