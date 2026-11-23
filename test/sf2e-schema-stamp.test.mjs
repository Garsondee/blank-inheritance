// REGRESSION (the Boss Agent's live finding, 2026-11-23): sf2e's world migration listed every Actor our build creates as
// Unmigrated ("Actors 20 / 39, Incomplete"): our 13 people and the cold open's six cast figures. Every older Actor carried
// system._migration.version 0.959; ours carried none. sf2e stamps a created Actor only when its source has no `system` or a
// migration ran (ActorPF2e.createDocuments -> migrateActorSource -> ensureSchemaVersion returns early on an empty migration list),
// and ours always arrive with a `system`. So every generated Actor, and each Item in it, carries the stamp sf2e's own compendium
// documents carry, and the world sync stamps any Actor of ours that lacks it.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { SF2E_SCHEMA_VERSION, schemaRepair, stampSf2eSchema } from "../module/blank-inheritance/scripts/core/generators/sf2e-schema.mjs";
import { buildNpcActorData } from "../module/blank-inheritance/scripts/core/generators/npc.mjs";
import { actorFor, make } from "../tools/npc-agent/agent.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const recipe = (n) => JSON.parse(readFileSync(path.join(root, "test", "fixtures", "npc-agent", `${n}.recipe.json`), "utf8"));
const stamped = (doc) => doc?.system?._migration?.version === SF2E_SCHEMA_VERSION;
// sf2e lists a document as unmigrated only below its latest version; a reskin keeps its pf2e base's own record (pf2e 8.7.1: 0.961)
const notFlagged = (doc) => Number(doc?.system?._migration?.version) >= SF2E_SCHEMA_VERSION;

test("the stamp is sf2e's own latest schema version, read from the system's source", { skip: !existsSync(path.join(root, "gamesystems", "sf2e", "sf2e.mjs")) && "the sf2e tree is not here" }, () => {
  const src = readFileSync(path.join(root, "gamesystems", "sf2e", "sf2e.mjs"), "utf8");
  const latest = Number(src.match(/static LATEST_SCHEMA_VERSION = ([0-9.]+);/)?.[1]);
  assert.equal(SF2E_SCHEMA_VERSION, latest, "sf2e moved its schema version: change core/generators/sf2e-schema.mjs with it");
});

test("a person, and the stage's cast figure (a bare person), are stamped, with every Item in them", async () => {
  const person = await buildNpcActorData({ id: "probe", name: "Probe", role: "x", statblock: { level: 1, strikes: [{ name: "Fist", strikeType: "melee", attackBonus: 5, traits: [], damage: [{ dice: "1d4", bonus: 2, damageType: "bludgeoning" }] }] } });
  assert.ok(stamped(person), "the Actor");
  assert.ok(person.items.length > 0 && person.items.every(stamped), "each Item");
  const figure = await buildNpcActorData({ id: "stage-basic:the-huge-one", name: "The huge one" });
  assert.ok(stamped(figure), "a cast figure (foundry/stage-figures.mjs#basicActorFor builds it this way)");
  assert.deepEqual(figure.system._migration, { version: SF2E_SCHEMA_VERSION, previous: null }, "exactly as sf2e's compendium documents carry it");
});

test("a made creature, a hazard and a reskin are stamped, with every Item in them", async () => {
  for (const name of ["dock-tough", "harbour-crab", "junction-box", "rising-tide", "smugglers-bosun"]) {
    const actor = await actorFor(make(recipe(name)), { tokenImage: null, portraitImage: null });
    assert.ok(notFlagged(actor), `${name}: the Actor (${JSON.stringify(actor.system._migration)})`);
    assert.ok((actor.items ?? []).every(notFlagged), `${name}: each Item`);
  }
});

test("a stamp already there is kept, and only a missing one is written", () => {
  const data = stampSf2eSchema({ system: { _migration: { version: 0.95, previous: 0.9 } }, items: [{ system: {} }, { system: { _migration: { version: 0.95 } } }] });
  assert.deepEqual(data.system._migration, { version: 0.95, previous: 0.9 }, "a reskin keeps its compendium base's own record");
  assert.equal(data.items[0].system._migration.version, SF2E_SCHEMA_VERSION);
  assert.equal(data.items[1].system._migration.version, 0.95);
});

test("the world's repair: only what is missing, Actor and Items, and nothing once it is done", () => {
  const plan = schemaRepair({ system: {}, items: [{ _id: "i1", system: {} }, { _id: "i2", system: { _migration: { version: SF2E_SCHEMA_VERSION } } }] });
  assert.deepEqual(plan.actorUpdate, { "system._migration": { version: SF2E_SCHEMA_VERSION, previous: null } });
  assert.deepEqual(plan.itemUpdates, [{ _id: "i1", "system._migration": { version: SF2E_SCHEMA_VERSION, previous: null } }]);
  assert.equal(schemaRepair({ system: { _migration: { version: SF2E_SCHEMA_VERSION } }, items: [] }), null, "idempotent");
  const sync = readFileSync(path.join(root, "module", "blank-inheritance", "scripts", "foundry", "world-sync.mjs"), "utf8");
  assert.match(sync, /step\("stamping sf2e's schema version", \(\) => stampOurActorsSchema\(\)\)/, "the world sync runs it");
  const repair = readFileSync(path.join(root, "module", "blank-inheritance", "scripts", "foundry", "sf2e-schema-repair.mjs"), "utf8");
  assert.match(repair, /await actor\.update\(plan\.actorUpdate\)/, "through the Document API");
  assert.match(repair, /await actor\.updateEmbeddedDocuments\("Item", plan\.itemUpdates\)/);
});
