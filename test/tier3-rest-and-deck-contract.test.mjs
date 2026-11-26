// Tier 3 — the haunts' event deck and rest (attic/canon/decisions/D050.md), pinned by reading the source. The GM Book runs them
// since the Scene Runner was retired (bd bi-jrj); the rules are tested in tier1-rest-and-deck.test.mjs and the Book's
// haunt pages in test/book/haunt.test.mjs.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { RESET_SETTINGS } from "../module/blank-inheritance/scripts/core/admin.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(repoRoot, "module", "blank-inheritance", rel), "utf8");
const schema = JSON.parse(readFileSync(path.join(repoRoot, "data", "schema", "scene-brief.schema.json"), "utf8"));

test("the schema carries the band, the rest and the deck", () => {
  assert.deepEqual(schema.properties.spectrum.enum, ["story", "mixed", "downtime"]);
  assert.deepEqual(schema.properties.rest.properties.hp.enum, ["quarter", "half", "three-quarters", "full"]);
  assert.deepEqual(schema.properties.events.items.required, ["id", "title", "text"]);
  assert.equal(schema.properties.deckRef.type, "string");
});

test("found live: the Book's list of whom a rest covers follows any player's character changing", () => {
  const entry = read("scripts/blank-inheritance.mjs");
  assert.match(entry, /Hooks\.on\("updateUser", \(user, changes\) => \{\s*if \(!\("character" in changes\)\) return;[\s\S]*?if \(game\.user\.isGM\) \{\s*refreshBook\(\);\s*refreshAdminPanel\(\);/);
});

test("the decks, the places' attitudes and the factions are world settings the Book registers and the admin reset puts back", () => {
  for (const key of ["runnerDecks", "hauntAttitudes", "hauntFactions"]) assert.ok(RESET_SETTINGS.includes(key), `${key} is not reset`);
  const book = read("scripts/foundry/book.mjs");
  assert.match(book, /registerDeckSettings\(\(\) => refreshBook\(\)\)/, "the Book registers the haunt settings and redraws when they change");
});

