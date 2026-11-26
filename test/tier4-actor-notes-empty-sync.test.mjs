// The world sync itself (foundry/sync.mjs#runRealContentSync) over every real NPC file, in the repo's mocked Foundry
// (test/support/mock-foundry.mjs). It syncs first with data/campaign/actor-notes.json as it stood on 26 November 2026, as her
// world was synced, then with the file kept empty (D189, the canon cut). The second sync must skip every NPC Actor by its source
// hash and leave each exactly as it was: emptying the file writes nothing in her world.
// test/tier1-actor-notes-empty.test.mjs proves the same at the level of the functions the sync calls.
//
// Run with the sync's hash as it was before D189 (`contentHash(notes ? { source, notes } : source)`), the second sync rebuilt
// all 21 NPC Actors: a person with no entry hashed differently from the same person with their blurb-only entry. That is why
// the sync builds and hashes everyone through core/actor-notes.mjs#sheetEntry.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { installMockFoundry } from "./support/mock-foundry.mjs";
import { runRealContentSync } from "../module/blank-inheritance/scripts/foundry/sync.mjs";
import { deriveFoundryId } from "../module/blank-inheritance/scripts/core/ids.mjs";
import { npcBlurb } from "../module/blank-inheritance/scripts/core/actor-notes.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => JSON.parse(readFileSync(path.join(ROOT, rel), "utf8"));
const TEMPLATE = path.join(ROOT, "gamesystems", "sf2e", "template.json");
const NOTES = "data/campaign/campaign/actor-notes.json";

test("the world sync, run again with the emptied actor-notes.json, skips every NPC Actor by hash and changes none (D189)", async (t) => {
  if (!existsSync(TEMPLATE)) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const templateJson = JSON.parse(readFileSync(TEMPLATE, "utf8"));
  // sf2e declares these in its data model, not in template.json, which the mock checks every Actor against; the 2.0 people use
  // them (the elite/weak adjustment, and a caster's focus points). Declared here, in memory, the same for both syncs.
  templateJson.Actor.npc.attributes.adjustment = null;
  templateJson.Actor.npc.resources = { ...(templateJson.Actor.npc.resources ?? {}), focus: { value: null, max: null } };

  const ids = readdirSync(path.join(ROOT, "data", "npcs")).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, "")).sort();
  assert.ok(ids.length > 0, "there are NPC files to sync");
  const moduleFiles = {};
  for (const id of ids) moduleFiles[`data/campaign/npcs/${id}.json`] = read(`data/npcs/${id}.json`);
  // That morning's file, each blurb as the old build would make it from the NPC file now (an NPC file changed since would have
  // had its blurb rebuilt by that build too); for a file unchanged since, this is the entry exactly as it was.
  const before = read("test/fixtures/actor-notes/2026-11-26-before-the-canon-cut.json");
  moduleFiles[NOTES] = { ...before, npcs: Object.fromEntries(Object.entries(before.npcs).filter(([id]) => ids.includes(id)).map(([id, e]) => [id, { ...e, blurb: npcBlurb(moduleFiles[`data/campaign/npcs/${id}.json`]) }])) };

  const { world, uninstall } = installMockFoundry({ moduleManifest: read("module/blank-inheritance/module.json"), moduleFiles, templateJson, browse: true });
  // The 2.0 people are reskins, whose links the sync mends against the world's sf2e packs; the mock has none, so both syncs build
  // with the same empty link map.
  if (!globalThis.game.packs) globalThis.game.packs = new Map();
  const actorState = async () => {
    const out = new Map();
    for (const id of ids) {
      const actor = world.actors.get(await deriveFoundryId(id));
      out.set(id, actor ? JSON.stringify({ system: actor.system, sourceHash: actor.getFlag("blank-inheritance", "sourceHash") }) : null);
    }
    return out;
  };
  // A person's result names them by their id; a case that threw is named npc:<id>.
  const npcResults = (report) => (report.results ?? []).filter((r) => ids.includes(r.sourceId) || String(r.sourceId ?? "").startsWith("npc:"));
  try {
    const first = await runRealContentSync({ quiet: true, episodePaths: [] });
    assert.equal(first.fatalError, null);
    const was = await actorState();
    assert.deepEqual(ids.filter((id) => !was.get(id)), [], "the first sync made an Actor for every NPC file");

    moduleFiles[NOTES] = read("data/campaign/actor-notes.json");
    assert.deepEqual(moduleFiles[NOTES].npcs, {}, "the second sync reads the emptied file");
    const second = await runRealContentSync({ quiet: true, episodePaths: [] });
    assert.equal(second.fatalError, null);
    const results = npcResults(second);
    assert.equal(results.length, ids.length, "every NPC file was synced again");
    assert.deepEqual(results.filter((r) => r.skipped !== true).map((r) => r.sourceId), [], "no NPC Actor is rebuilt: each is skipped by its source hash");
    const now = await actorState();
    assert.deepEqual(ids.filter((id) => now.get(id) !== was.get(id)), [], "every Actor is exactly as it was");
  } finally {
    uninstall();
  }
});
