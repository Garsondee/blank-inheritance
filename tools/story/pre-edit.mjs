#!/usr/bin/env node
/**
 * A forwarding stub, nothing more. The edit hook moved to tools/house/pre-edit.mjs (75fb6f8a), and the old story store
 * went to the attic (D189, attic/tools/story/). A Claude Code session started before the switch may still run
 * `node tools/story/pre-edit.mjs` from the hook config it loaded, so this hands its stdin to the house hook and passes back
 * the house hook's stdout, stderr and exit code, unchanged. Delete it once no session can still hold the old config.
 *
 * The house hook runs only as a main module (its isMain guard), so it is run as a child process, not imported.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const house = path.resolve(here, "..", "house", "pre-edit.mjs");

let input = "";
for await (const chunk of process.stdin) input += chunk;

const run = spawnSync(process.execPath, [house], { input, encoding: "utf8", env: process.env, cwd: process.cwd() });
if (run.error) {
  process.stderr.write(`tools/story/pre-edit.mjs: could not run ${house}: ${run.error.message}\n`);
  process.exit(1);
}
process.stdout.write(run.stdout ?? "", () => {
  process.stderr.write(run.stderr ?? "", () => process.exit(run.status ?? 1));
});
