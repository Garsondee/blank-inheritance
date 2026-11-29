// node --test test/tier3-shared-clock-contract.test.mjs
// Times one screen stamps and another reads go by the server's clock, which Foundry keeps in step on every screen
// (game.time.serverTime), never by each computer's own. Found 29 November 2026: Ingram's PC ran 12.4 s ahead of the live
// server, so by her own clock every roll arrived "old" and no dice were ever thrown on her screen, on the full 3D stage
// as anywhere. The pure rule is module/stagecraft/test/dice-decide.test.mjs (messageAge); this holds the Foundry halves.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("a roll's age is read against the server's clock, not this computer's", () => {
  const dice = read("module/stagecraft/scripts/foundry/dice.mjs");
  assert.match(dice, /const age = messageAge\(message\.timestamp, game\.time\?\.serverTime \?\? Date\.now\(\)\);/);
  assert.doesNotMatch(dice, /Date\.now\(\) - \(?message\.timestamp/, "the roll's age by the local clock again: a fast clock drops every roll");
});

test("a journey on the map is stamped and followed by the server's clock, so every screen's camera moves together", () => {
  const camera = read("module/blank-inheritance/scripts/foundry/travel-camera.mjs");
  assert.match(camera, /startedAt: game\.time\?\.serverTime \?\? Date\.now\(\)/, "stamped by the server's clock");
  assert.match(camera, /\(\(game\.time\?\.serverTime \?\? Date\.now\(\)\) - journey\.startedAt\)/, "followed by the server's clock");
  assert.doesNotMatch(camera, /Date\.now\(\) - journey\.startedAt/);
});
