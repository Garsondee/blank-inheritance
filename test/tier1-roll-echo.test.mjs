// Link 1 between sf2e and the deck: every roll reaches the deck (core/roll-echo.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkContext, rollLogLine, rollSlug } from "../module/blank-inheritance/scripts/core/roll-echo.mjs";

test("a check's context is read from sf2e's flags, and damage is not a check", () => {
  const context = { type: "skill-check", domains: ["all", "check", "skill-check", "acrobatics"], outcome: "success" };
  assert.equal(checkContext({ sf2e: { context } }), context);
  assert.equal(checkContext({ pf2e: { context } }), context);
  assert.equal(checkContext({ sf2e: { context: { type: "damage-roll" } } }), null);
  assert.equal(checkContext({}), null);
});

test("a roll finds its key by the check's domains, in the deck's own order", () => {
  const slugs = ["acrobatics", "athletics", "perception", "fortitude", "reflex", "will"];
  assert.equal(rollSlug({ domains: ["all", "check", "skill-check", "athletics", "str-based"] }, slugs), "athletics");
  assert.equal(rollSlug({ domains: ["all", "saving-throw", "fortitude"] }, slugs), "fortitude");
  assert.equal(rollSlug({ type: "perception-check", domains: ["all"] }, slugs), "perception");
  assert.equal(rollSlug({ domains: ["all", "check", "stealth"] }, slugs), null, "a skill the deck is not showing lights nothing");
  assert.equal(rollSlug(null, slugs), null);
});

test("the log records a check with its degree, the DC only when the table may see it", () => {
  assert.equal(
    rollLogLine({ who: "Test player A", title: "Perception Check", total: 23, outcome: "success", dc: 20 }),
    "Test player A: Perception Check 23 vs DC 20, success"
  );
  assert.equal(
    rollLogLine({ who: "Test player A", title: "Stealth", total: 9, outcome: "criticalFailure", dc: 20, dcVisible: false }),
    "Test player A: Stealth 9, critical failure"
  );
  assert.equal(rollLogLine({ title: "Will Save", total: 14, outcome: null }), null, "no degree, no record: a bare roll stays in the chat");
  assert.equal(rollLogLine({ title: "", total: 12, outcome: "failure" }), "Check 12, failure");
});

const scripts = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "module", "blank-inheritance", "scripts");
const read = (f) => readFileSync(path.join(scripts, f), "utf8");

test("a roll made anywhere lights its deck key: noteRoll reads the slug from sf2e's domains", () => {
  const deck = read("foundry/deck.mjs");
  assert.match(deck, /lightKeyForRoll\(message\.flags\)/, "noteRoll lights the key for every check it reads out");
  assert.match(deck, /rollSlug\(checkContext\(flags\)/);
});

test("the log hears every check once: the acting GM only, and never a check the console already logs", () => {
  const echo = read("foundry/roll-echo.mjs");
  assert.match(echo, /game\.users\?\.activeGM\?\.isSelf/, "written by the acting GM's browser alone (boss-agent.md)");
  assert.match(echo, /consoleTagFrom\(context\.options\)/, "the check console logs its own checks");
  assert.match(read("blank-inheritance.mjs"), /registerRollEcho\(\)/, "the hook is registered");
});
