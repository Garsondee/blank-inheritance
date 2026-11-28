// The Watcher's lamp: what a GM's screen shows of the live-play agent (core/watcher-lamp.mjs; Ingram, 2026-11-28),
// and, by her word of the same day, "the players should not be allowed to see this, only GMs": the lines never reach a
// player's browser.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAX_LINE_LENGTH, MAX_LINES, STALE_MS, WATCHER_ASK, WATCHER_LINES, cleanLines, findWatcherUser, gmRecipients, lampView,
  linesMessage, watcherStatusFlag
} from "../module/blank-inheritance/scripts/core/watcher-lamp.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "../module/blank-inheritance");
const NOW = 1_800_000_000_000;

test("the lamp is lit only while the agent is online, active and recently heard from", () => {
  const flag = watcherStatusFlag({ active: true }, NOW);
  const lines = ["The khefak's turn.", "Closing on Chk Chk."];
  assert.deepEqual(lampView({ online: true, flag, lines, now: NOW + 1000 }), { state: "ready", lit: true, lines });
  assert.equal(lampView({ online: true, flag, now: NOW + STALE_MS + 1 }).state, "stale");
  assert.equal(lampView({ online: true, flag: { ...flag, active: false }, now: NOW }).state, "idle");
  assert.equal(lampView({ online: true, flag: { active: true }, now: NOW }).state, "stale", "no time: never lit");
  assert.deepEqual(lampView({ online: false, flag, lines, now: NOW }), { state: "offline", lit: false, lines: [] });
  assert.equal(lampView({ online: true, flag: undefined, now: NOW }).state, "idle");
});

test("the flag carries only whether the agent is active and when: never a line of what it thinks", () => {
  const flag = watcherStatusFlag({ active: 1, lines: ["a secret plan"] }, NOW);
  assert.deepEqual(flag, { active: true, at: NOW });
  // Lines an older version left in a flag are never shown: only what came by the GMs' socket.
  assert.deepEqual(lampView({ online: true, flag: { active: true, at: NOW, lines: ["old"] }, now: NOW }).lines, []);
});

test("a status is a glance: at most two lines, each short, whitespace folded", () => {
  const long = "x".repeat(MAX_LINE_LENGTH + 40);
  const lines = cleanLines(["  one\n line ", "", long, "four"]);
  assert.equal(lines.length, MAX_LINES);
  assert.equal(lines[0], "one line");
  assert.equal(lines[1].length, MAX_LINE_LENGTH);
  assert.ok(lines[1].endsWith("…"));
  assert.deepEqual(cleanLines("single"), ["single"]);
  assert.deepEqual(linesMessage(["a", "b", "c"], NOW), { type: WATCHER_LINES, lines: ["a", "b"], at: NOW });
});

test("the lines go to the connected GMs only, Assistant GMs included, never the sender", () => {
  const users = [
    { id: "gm", isGM: true, active: true },
    { id: "watcher", isGM: true, active: true },
    { id: "away", isGM: true, active: false },
    { id: "p1", isGM: false, active: true }
  ];
  assert.deepEqual(gmRecipients(users, "watcher"), ["gm"]);
  assert.deepEqual(gmRecipients([{ id: "p1", isGM: false, active: true }], "watcher"), [], "no GM, nobody hears");
});

test("the agent's user is the one carrying the flag, whatever its name", () => {
  const users = [
    { id: "gm", name: "Gamemaster", flags: {} },
    { id: "w", name: "Renamed", flags: { "blank-inheritance": { watcher: { active: false, at: 0 } } } }
  ];
  assert.equal(findWatcherUser(users)?.id, "w");
  assert.equal(findWatcherUser([{ id: "gm", flags: {} }]), null);
  assert.equal(findWatcherUser(undefined), null);
});

test("wired for GMs only: drawn only for a GM, lines kept only by a GM, sent only with recipients", () => {
  const entry = readFileSync(path.join(root, "scripts/blank-inheritance.mjs"), "utf8");
  assert.match(entry, /import \{ registerWatcherLamp, (?:watcherPlan, )?watcherSay \} from "\.\/foundry\/watcher-lamp\.mjs";/);
  assert.match(entry, /\n  registerWatcherLamp\(\);/);
  assert.match(entry, /mod\.api = \{[\s\S]*?watcherSay,/, "the agent publishes through the module's API");
  const layer = readFileSync(path.join(root, "scripts/foundry/watcher-lamp.mjs"), "utf8");
  assert.match(layer, /if \(!game\.user\?\.isGM\) return;/);
  assert.match(layer, /if \(message\?\.type === WATCHER_LINES\) \{\s*if \(!game\.user\?\.isGM\) return;/, "a non-GM drops the lines");
  for (const emit of layer.match(/game\.socket\.emit\([^;]*\);/g)) {
    assert.match(emit, /\{ recipients[:\s]/, `every send names its recipients: ${emit}`);
  }
  assert.match(layer, /watcher\.-=lines/, "an older flag's lines are deleted on the next update");
  assert.match(layer, /WATCHER_ASK/);
  assert.ok(WATCHER_ASK && WATCHER_LINES && WATCHER_ASK !== WATCHER_LINES);
});

test("the Watcher is a face of the GM's deck, in Cast's old place; the floating plate is gone", () => {
  // Ingram, 2026-11-28: "replace 'Cast' in the bottom UI with this panel with 'Watcher' as the title".
  const css = readFileSync(path.join(root, "styles/bi-components.css"), "utf8");
  assert.doesNotMatch(css, /#bi-watcher-lamp\b/, "no plate under the top band");
  assert.doesNotMatch(css, /\.bi-deck-cast/, "nothing of the Cast board's styles left");
  const layer = readFileSync(path.join(root, "scripts/foundry/watcher-lamp.mjs"), "utf8");
  assert.doesNotMatch(layer, /document\.body\.appendChild/, "the lamp draws nothing of its own");
  const director = readFileSync(path.join(root, "scripts/foundry/director-bar.mjs"), "utf8");
  assert.match(director, /zone\.id === "watcher"[\s\S]*?zone\.watcher = deckWatcherFor\(\);/);
  const model = readFileSync(path.join(root, "scripts/core/console-model.mjs"), "utf8");
  const directorZones = model.slice(model.indexOf("[SEATS.DIRECTOR]"));
  assert.match(directorZones, /id: "watcher", track: "left", slot: "outer"/, "the Watcher sits in the Director's left shoulder");
  assert.doesNotMatch(model.slice(0, model.indexOf("[SEATS.DIRECTOR]")), /"watcher"/, "no player seat has a Watcher zone");
  const tpl = readFileSync(path.join(root, "templates/console/deck/deck-watcher.hbs"), "utf8");
  assert.match(tpl, /BLANKINHERITANCE\.Deck\.Watcher/);
  assert.ok(!existsSync(path.join(root, "templates/console/deck/deck-cast.hbs")), "the Cast template is gone");
  assert.ok(!existsSync(path.join(root, "scripts/foundry/cast.mjs")) && !existsSync(path.join(root, "scripts/core/cast.mjs")));
});

test("Foundry's server still delivers a module socket message only to the named recipients", (t) => {
  const sockets = path.join(here, "..", "foundryvtt", "Foundry Virtual Tabletop", "resources", "app", "dist", "server", "sockets.mjs");
  if (!existsSync(sockets)) {
    t.skip("foundryvtt/ absent (gitignored): cannot check handleCustomSocket.");
    return;
  }
  const source = readFileSync(sockets, "utf8");
  assert.match(source, /function handleCustomSocket\(e,t,\{recipients:o\}=\{\},s\)\{if\(Array\.isArray\(o\)\)for\(let s of o\)/);
  assert.ok(JSON.parse(readFileSync(path.join(root, "module.json"), "utf8")).socket === true, "the module's socket is on");
});
