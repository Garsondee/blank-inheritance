// A person's DC on a Book page is pressable (the UI/UX audit of 2026-11-29, proposal 7; her go the same day): it asks the
// table to roll against it, with the ways the SRD's own skill actions name for that DC (core/book/person-dc.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { waysAgainst, AGAINST } from "../../module/blank-inheritance/scripts/core/book/person-dc.mjs";
import { FALLBACK_SKILL_SLUGS } from "../../module/blank-inheritance/scripts/core/skills.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const srd = (f) => readFileSync(path.join(here, "../../reference/srd/player-core", f), "utf8");

test("a defence's DC is met with the skills whose actions the SRD makes against it", () => {
  assert.deepEqual(waysAgainst("Perception"), ["stealth", "deception"]);
  assert.deepEqual(waysAgainst("Will"), ["diplomacy", "intimidation"]);
  assert.deepEqual(waysAgainst("fortitude"), ["athletics"]);
});

test("each pairing is the SRD's own words", () => {
  assert.match(srd("skill-17-stealth.json"), /Stealth check against the Perception DC/);
  assert.match(srd("skill-6-deception.json"), /Deception check against the Perception DC/);
  assert.match(srd("skill-7-diplomacy.json"), /Diplomacy check against its Will DC/);
  assert.match(srd("skill-8-intimidation.json"), /Intimidation check against the target's Will DC/);
  assert.match(srd("skill-3-athletics.json"), /Athletics check against the target's Fortitude DC/);
  assert.deepEqual(Object.keys(AGAINST).sort(), ["fortitude", "perception", "will"]);
});

test("a skill's DC is met with that skill, a Lore's with that Lore, anything else with every skill for the GM to trim", () => {
  assert.deepEqual(waysAgainst("Society"), ["society"]);
  assert.deepEqual(waysAgainst("Old Kurose Lore"), ["old-kurose-lore"]);
  assert.deepEqual(waysAgainst("Reflex"), [...FALLBACK_SKILL_SLUGS], "no skill action in the SRD is made against a Reflex DC");
  assert.deepEqual(waysAgainst("Something odd"), [...FALLBACK_SKILL_SLUGS]);
});

test("the DC chip is a key that opens the console against it, for the players in the scene", () => {
  const hbs = readFileSync(path.join(here, "../../module/blank-inheritance/templates/book/book.hbs"), "utf8");
  assert.match(hbs, /class="bi-person__dc" data-action="askAgainst"[^>]*data-dc="\{\{dc\}\}" data-ways="\{\{ways\}\}"/);
  const book = readFileSync(path.join(here, "../../module/blank-inheritance/scripts/foundry/book.mjs"), "utf8");
  const ask = book.slice(book.indexOf("static async #onAskAgainst"), book.indexOf("static async #onAskRoll"));
  assert.ok(ask.includes('source: { kind: "book-person",'));
  assert.ok(ask.includes("asked: ask.asked,") && ask.includes("const ask = await askHow(event,"), "asked as the chooser says");
});
