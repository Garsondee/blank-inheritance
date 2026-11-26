// Link 2 between sf2e and the deck: the bezel's action pips spend themselves (core/action-spend.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { actionCostOf, spendPips, spendsNow } from "../module/blank-inheritance/scripts/core/action-spend.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");

test("what a card cost: a strike is one action, an item says its own, free and passive cost nothing", () => {
  assert.deepEqual(actionCostOf({ contextType: "attack-roll" }), { actions: 1 });
  assert.deepEqual(actionCostOf({ itemCost: { type: "action", value: 2 } }), { actions: 2 });
  assert.deepEqual(actionCostOf({ itemCost: { type: "reaction", value: null } }), { reaction: true });
  assert.equal(actionCostOf({ itemCost: { type: "free", value: null } }), null);
  assert.equal(actionCostOf({ itemCost: null }), null);
  assert.equal(actionCostOf({ itemCost: { type: "action", value: 7 } }), null, "a nonsense cost spends nothing");
});

test("spending fills the first unspent action pips, never more than are left, and the reaction has its own pip", () => {
  assert.deepEqual(spendPips([false, false, false, false], { actions: 2 }), [true, true, false, false]);
  assert.deepEqual(spendPips([true, false, false, false], { actions: 1 }), [true, true, false, false], "a pip spent by hand is not spent twice");
  assert.deepEqual(spendPips([true, true, false, false], { actions: 3 }), [true, true, true, false], "only what is left");
  assert.deepEqual(spendPips([false, false, false, false], { reaction: true }), [false, false, false, true]);
  assert.deepEqual(spendPips(undefined, null), [false, false, false, false]);
});

test("actions spend only on the creature's own turn in a started fight; a reaction on any turn", () => {
  assert.equal(spendsNow({ actions: 1 }, { started: true, isTheirTurn: true }), true);
  assert.equal(spendsNow({ actions: 1 }, { started: true, isTheirTurn: false }), false);
  assert.equal(spendsNow({ reaction: true }, { started: true, isTheirTurn: false }), true);
  assert.equal(spendsNow({ actions: 1 }, { started: false, isTheirTurn: true }), false, "outside a fight the bezel is not counting");
});

test("sf2e still gives actions and feats an actionCost of { type, value }", (t) => {
  const bundle = path.join(repoRoot, "gamesystems", "sf2e", "sf2e.mjs");
  if (!existsSync(bundle)) {
    t.skip("gamesystems/sf2e/ absent (gitignored): cannot check sf2e's actionCost.");
    return;
  }
  const source = readFileSync(bundle, "utf8");
  assert.match(source, /get actionCost\(\) \{\s*let e = this\.system\.actionType\.value \|\| `passive`;\s*return e === `passive` \? null : \{\s*type: e,\s*value: this\.system\.actions\.value/);
});

test("the deck spends from every card it hears, then repaints", () => {
  const scripts = path.join(repoRoot, "module", "blank-inheritance", "scripts");
  const deck = readFileSync(path.join(scripts, "foundry", "deck.mjs"), "utf8");
  assert.match(deck, /export function spendActionsFor\(message\)/);
  assert.match(deck, /message\.item\?\.actionCost/, "the cost is sf2e's own, read from the card's item");
  const entry = readFileSync(path.join(scripts, "blank-inheritance.mjs"), "utf8");
  assert.match(entry, /if \(spendActionsFor\(message\)\) refreshCommandBar\(\)/, "a spend repaints the bezel");
});
