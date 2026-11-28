// The Watcher's B pieces (Ingram, 2026-11-28): the GM-only plan log beside the lamp (core/watcher-lamp.mjs), the
// reaction flash on every screen, and the React or Pass window for a PC's owner and the GMs (core/reaction-window.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PLAN_LOG_SIZE, WATCHER_PLAN, mergePlans, planMessage, planView } from "../module/blank-inheritance/scripts/core/watcher-lamp.mjs";
import {
  WATCHER_ANSWER, WATCHER_FLASH, WATCHER_OFFER, answerMessage, everyoneRecipients, flashMessage, offerMessage, offerRecipients,
  offerText, parseAnswer, reactionFlashText
} from "../module/blank-inheritance/scripts/core/reaction-window.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "../module/blank-inheritance");

test("a plan travels clipped and typed, and the log keeps the latest per creature, newest first", () => {
  const p = planMessage({ creature: "Reality-Warped Khefak", round: 3, now: "Closing on Chk Chk.", next: "Claw, Grab.", since: 2 }, 100);
  assert.equal(p.type, WATCHER_PLAN);
  assert.deepEqual(planView(p), { creature: "Reality-Warped Khefak", when: "round 3, the plan since round 2", now: "Closing on Chk Chk.", next: "Claw, Grab." });
  assert.equal(planView(planMessage({ creature: "X", round: 2, now: "y", since: 2 }, 1)).when, "round 2");
  assert.equal(planMessage({ creature: "X", now: "y".repeat(400) }).now.length, 200);
  assert.throws(() => planMessage({ creature: "X" }));
  let log = [];
  log = mergePlans(log, planMessage({ creature: "Khefak", round: 1, now: "a" }, 1));
  log = mergePlans(log, planMessage({ creature: "Gunner", round: 1, now: "b" }, 2));
  log = mergePlans(log, planMessage({ creature: "Khefak", round: 2, now: "c" }, 3));
  assert.deepEqual(log.map((x) => `${x.creature}:${x.now}`), ["Khefak:c", "Gunner:b"]);
  for (let k = 0; k < 6; k++) log = mergePlans(log, planMessage({ creature: `C${k}`, now: "x" }, 10 + k));
  assert.equal(log.length, PLAN_LOG_SIZE);
  assert.equal(log[0].creature, "C5");
});

test("the flash names the reaction and goes to everyone connected", () => {
  assert.equal(reactionFlashText("Nodocite Gunner", "Warpwave"), "Reaction · Nodocite Gunner: Warpwave");
  assert.deepEqual(flashMessage({ text: "Reaction · Tough: Reactive Strike" }), { type: WATCHER_FLASH, kind: "alert", text: "Reaction · Tough: Reactive Strike" });
  assert.equal(flashMessage({ kind: "nonsense", text: "x" }).kind, "alert");
  assert.equal(flashMessage({ kind: "caution", text: "x" }).kind, "caution");
  const users = [{ id: "gm", active: true, isGM: true }, { id: "w", active: true, isGM: true }, { id: "p", active: true }, { id: "away", active: false }];
  assert.deepEqual(everyoneRecipients(users, "w"), ["gm", "p"]);
});

test("the offer goes to the PC's connected owners and the GMs only, never another player", () => {
  const users = [
    { id: "gm", active: true, isGM: true }, { id: "watcher", active: true, isGM: true },
    { id: "daePlayer", active: true, isGM: false }, { id: "otherPlayer", active: true, isGM: false }, { id: "awayGM", active: false, isGM: true }
  ];
  assert.deepEqual(offerRecipients(users, ["daePlayer"], "watcher"), ["gm", "daePlayer"]);
  assert.deepEqual(offerRecipients(users, [], "watcher"), ["gm"], "a PC with no player: the GMs decide");
  const o = offerMessage({ id: 7, tokenId: "t1", pcName: "Dae", reaction: "Nimbus Surge", enemyName: "Tough", what: "is about to move out of your reach" });
  assert.equal(o.type, WATCHER_OFFER);
  assert.equal(o.id, "7");
  assert.equal(offerText(o), "Tough is about to move out of your reach. Dae may react: Nimbus Surge.");
  assert.throws(() => offerMessage({ id: 1, pcName: "Dae" }));
});

test("only React or Pass is an answer", () => {
  assert.deepEqual(answerMessage({ id: "7", answer: "react" }), { type: WATCHER_ANSWER, id: "7", answer: "react" });
  assert.equal(answerMessage({ id: "7", answer: "maybe" }), null);
  assert.equal(parseAnswer({ type: WATCHER_ANSWER, id: "7", answer: "pass" }).answer, "pass");
  assert.equal(parseAnswer({ type: "other", id: "7", answer: "pass" }), null);
});

test("wired: the plan log and the offer go only to named recipients; the flash uses the house banner; registered at init", () => {
  const entry = readFileSync(path.join(root, "scripts/blank-inheritance.mjs"), "utf8");
  assert.match(entry, /registerReactionWindow\(\);/);
  assert.match(entry, /mod\.api = \{[\s\S]*?watcherPlan,[\s\S]*?watcherFlash,[\s\S]*?watcherOffer,/);
  const lamp = readFileSync(path.join(root, "scripts/foundry/watcher-lamp.mjs"), "utf8");
  const win = readFileSync(path.join(root, "scripts/foundry/reaction-window.mjs"), "utf8");
  for (const src of [lamp, win]) for (const emit of src.match(/game\.socket\.emit\([^;]*\);/g) ?? []) {
    assert.match(emit, /\{ recipients[:\s]/, `every send names its recipients: ${emit}`);
  }
  assert.match(lamp, /message\?\.type === WATCHER_PLAN\) \{\s*if \(!game\.user\?\.isGM\) return;/, "a non-GM drops a plan");
  assert.match(win, /import \{ showNotice \} from "\.\/sting\.mjs";/, "one banner system: the house's");
  const deck = readFileSync(path.join(root, "templates/console/deck/deck-watcher.hbs"), "utf8");
  assert.match(deck, /\{\{#each watcher\.plans\}\}/);
});
