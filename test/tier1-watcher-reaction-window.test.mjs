// The Watcher's B pieces (Ingram, 2026-11-28): the GM-only plan log beside the lamp (core/watcher-lamp.mjs), the
// reaction flash on every screen, and the React or Pass window for a PC's owner and the GMs (core/reaction-window.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CLOCK_GRACE_MS, PLAN_LOG_SIZE, STALE_MS, WATCHER_PLAN, lampView, mergePlans, planMessage, planView
} from "../module/blank-inheritance/scripts/core/watcher-lamp.mjs";

// Foundry's client formula (client/helpers/time.mjs#serverTime): the server's time at the last sync, plus what this
// machine's own clock has run since. A fast or slow machine reads the same server time.
const serverTimeOn = (clientNow, sync) => sync.serverTime + (clientNow - sync.clientTime);

test("clocks: a GM whose machine runs 12.4 s fast reads the lamp right, by the server's clock (the Boss, 2026-11-29)", () => {
  const FAST = 12_400;
  const serverAtWrite = 5_000_000;             // the server's own clock (uptime) when the agent writes
  const agentSync = { serverTime: 4_000_000, clientTime: 1_800_000_000_000 };           // the agent's machine: true time
  const gmSync = { serverTime: 4_000_000, clientTime: 1_800_000_000_000 + FAST };       // her machine: 12.4 s fast
  const agentClientNow = agentSync.clientTime + (serverAtWrite - agentSync.serverTime);
  const at = serverTimeOn(agentClientNow, agentSync);
  assert.equal(at, serverAtWrite);
  // Just inside the stale window by the server's clock, read on her fast machine:
  const later = STALE_MS - 3_000;
  const gmClientNow = gmSync.clientTime + (serverAtWrite + later - gmSync.serverTime);
  assert.equal(lampView({ online: true, flag: { active: true, at }, now: serverTimeOn(gmClientNow, gmSync) }).state, "ready");
  // What a Date.now() reading would have said on her machine against a Date.now() stamp from the agent's: 12.4 s older,
  // over the line. This is the skew the server clock removes.
  assert.equal(lampView({ online: true, flag: { active: true, at: agentClientNow }, now: gmClientNow }).state, "stale");
});

test("clocks: a stamp a few seconds ahead is fine; one from before a server restart is stale, never lit", () => {
  assert.equal(lampView({ online: true, flag: { active: true, at: 100_000 }, now: 100_000 - 12_400 }).state, "ready", "latency or a sync step");
  assert.equal(lampView({ online: true, flag: { active: true, at: 9_000_000 }, now: 30_000 }).state, "stale", "the server restarted");
  assert.ok(CLOCK_GRACE_MS >= 12_400 && CLOCK_GRACE_MS < STALE_MS);
});

test("clocks: the lamp is stamped and measured by game.time.serverTime, never Date.now()", () => {
  const lamp = readFileSync(path.join(root, "scripts/foundry/watcher-lamp.mjs"), "utf8");
  assert.match(lamp, /const serverNow = \(\) => game\.time\?\.serverTime \?\? Date\.now\(\);/);
  assert.match(lamp, /const now = serverNow\(\);\s*const \{ at \} = watcherStatusFlag/);
  assert.match(lamp, /lines: heard, now: serverNow\(\) \}\)/);
  assert.equal((lamp.match(/Date\.now\(\)/g) ?? []).length, 1, "only as serverNow's fallback before the game is ready");
});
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
