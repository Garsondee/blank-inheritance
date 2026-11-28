// Tier 2 — the per-player go-round stays visible to tooling.
//
// WHY THIS EXISTS. This campaign leans hard on a structure where the GM goes
// round the table and gives each character their own version of one beat. Six
// bespoke questions in The Hammer, six crew chiefs in Familiarisation, six
// physical states in Zero Six Hundred. That is six moments of spotlight, and a
// structure no tool can see is a structure that eventually gets "fixed". So
// `delivery: "each"` was added to the scene-brief schema to name it, and this
// test keeps that value in the schema.
//
// The measure of how much of a scene the players drive, and its threshold, were
// removed on 28 November 2026 (C155): how much a scene gives the players to do
// is judged by reading it, not by a count.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const schemaPath = path.join(repoRoot, "data", "schema", "scene-brief.schema.json");

test('the schema knows about delivery: "each"', () => {
  const schema = JSON.parse(readFileSync(schemaPath, "utf8"));
  const delivery = schema.properties.beats.items.properties.delivery;
  assert.ok(delivery.enum.includes("each"), "delivery enum lost its per-player go-round value");
  assert.match(delivery.description, /each = every player in turn/i);
});

// 3 test(s) that read the old plot's content are retired with it (D154, card bi-a67, 2026-11-23); the whole
// original is attic/quarantine/tests/tier2-scene-agency-shape.test.mjs.
