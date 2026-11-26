// The canon cut (D189, 26 November 2026): no live path runs the old plot's code. canon/, tools/story/, tools/timeline/, the
// Sign-Off (tools/scene-signoff/) and the scene audit (tools/scene-audit/) leave for the attic, so every live entry point must
// reach none of them through its imports, static or dynamic. The running Foundry module must also load none of the timeline core
// it ships (core/timeline-*.mjs), which only the old timeline tools use. Then a move to the attic breaks nothing live. The walk
// reads source text: an import made from a computed path is not followed, and none of these entry points makes one into code.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Every live entry point: what Foundry loads, what deploys, what every session and every edit runs, and the trades' tools. */
const LIVE = [
  ["the running Foundry module", "module/blank-inheritance/scripts/blank-inheritance.mjs"],
  ["the deploy", "tools/module-sync/deploy.mjs"],
  ["the auto-sync watcher", "tools/module-sync/autosync.mjs"],
  ["the deploy status (at session start)", "tools/module-sync/deploy-status.mjs"],
  ["the live probe", "tools/module-sync/live-probe.mjs"],
  ["her scene edits (at session start)", "tools/scene-edits/session-start.mjs"],
  ["the scene edits' edit hook", "tools/scene-edits/pre-edit.mjs"],
  ["the house's edit hook", "tools/house/pre-edit.mjs"],
  ["the launch board (at session start)", "tools/beads/board-line.mjs"],
  ["the Book's build", "tools/book/build.mjs"],
  ["her Book edits and seals", "tools/book/edits.mjs"],
  ["the Book's seal", "tools/book/seal.mjs"],
  ["the Map Finder", "tools/map-finder/places.mjs"],
  ["the Atlas", "tools/atlas/atlas.mjs"],
  ["the Location Editor's sync", "tools/location-sync/sync.mjs"],
  ["the Location Editor's hand-off", "tools/location-sync/from-handoff.mjs"],
  ["the NPC Agent", "tools/npc-agent/agent.mjs"],
  ["the confidence gate", "tools/episode-confidence/gate.mjs"],
  ["the debrief", "tools/debrief/debrief.mjs"],
  ["the plot's tools", "story/tools/plot.mjs"],
];
const OLD = /^(canon\/|tools\/(story|timeline|scene-signoff|scene-audit)\/)/;
const IMPORT = /(?:^|[^\w.])(?:import|export)\s[^;]*?\sfrom\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)|^\s*import\s+["']([^"']+)["']/gm;
const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join("/");

/** Every module an entry point reaches, each with the module that imported it: Map(rel -> rel | null). */
function reach(entry) {
  const start = path.join(ROOT, entry);
  const seen = new Map([[start, null]]);
  const queue = [start];
  while (queue.length) {
    const file = queue.shift();
    let src;
    try { src = fs.readFileSync(file, "utf8"); } catch { continue; }
    for (const m of src.matchAll(IMPORT)) {
      const spec = m[1] ?? m[2] ?? m[3];
      if (!spec?.startsWith(".")) continue;
      const next = path.resolve(path.dirname(file), spec);
      if (seen.has(next)) continue;
      seen.set(next, file);
      queue.push(next);
    }
  }
  return new Map([...seen].map(([f, by]) => [rel(f), by ? rel(by) : null]));
}
const chain = (reached, file) => { const out = []; for (let at = file; at; at = reached.get(at)) out.unshift(at); return out.join(" -> "); };

test("no live entry point reaches the old plot's code (canon/, tools/story, tools/timeline, the Sign-Off, the scene audit)", () => {
  for (const [what, entry] of LIVE) {
    assert.ok(fs.existsSync(path.join(ROOT, entry)), `${what}: ${entry} exists`);
    const reached = reach(entry);
    assert.ok(reached.size > 1 || entry === "tools/house/pre-edit.mjs", `${what}: its imports were read`);
    const old = [...reached.keys()].filter((f) => OLD.test(f));
    assert.deepEqual(old.map((f) => chain(reached, f)), [], `${what} reaches the old plot's code`);
  }
});

test("the running Foundry module loads none of the timeline core it ships: only the old timeline tools use it, and it can leave with them", () => {
  const reached = reach("module/blank-inheritance/scripts/blank-inheritance.mjs");
  assert.ok(reached.size > 100, "the module's own graph was read");
  assert.deepEqual([...reached.keys()].filter((f) => /\/core\/timeline-[a-z-]+\.mjs$/.test(f)), []);
});
