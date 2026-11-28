// The Watcher's lamp: what a GM's screen shows of the live-play agent (core/watcher-lamp.mjs; Ingram, 2026-11-28).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAX_LINE_LENGTH, MAX_LINES, STALE_MS, findWatcherUser, lampView, watcherStatusFlag
} from "../module/blank-inheritance/scripts/core/watcher-lamp.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const NOW = 1_800_000_000_000;

test("the lamp is lit only while the agent is online, active and recently heard from", () => {
  const flag = watcherStatusFlag({ active: true, lines: ["The khefak's turn.", "Closing on Chk Chk."] }, NOW);
  assert.deepEqual(lampView({ online: true, flag, now: NOW + 1000 }), { state: "ready", lit: true, lines: ["The khefak's turn.", "Closing on Chk Chk."] });
  assert.equal(lampView({ online: true, flag, now: NOW + STALE_MS + 1 }).state, "stale");
  assert.equal(lampView({ online: true, flag: { ...flag, active: false }, now: NOW }).state, "idle");
  assert.equal(lampView({ online: true, flag: { active: true, lines: [] }, now: NOW }).state, "stale", "no time: never lit");
  assert.deepEqual(lampView({ online: false, flag, now: NOW }), { state: "offline", lit: false, lines: [] });
  assert.equal(lampView({ online: true, flag: undefined, now: NOW }).state, "idle");
});

test("a status is a glance: at most two lines, each short, whitespace folded", () => {
  const long = "x".repeat(MAX_LINE_LENGTH + 40);
  const flag = watcherStatusFlag({ active: 1, lines: ["  one\n line ", "", long, "four"] }, NOW);
  assert.equal(flag.active, true);
  assert.equal(flag.at, NOW);
  assert.equal(flag.lines.length, MAX_LINES);
  assert.equal(flag.lines[0], "one line");
  assert.equal(flag.lines[1].length, MAX_LINE_LENGTH);
  assert.ok(flag.lines[1].endsWith("…"));
  assert.deepEqual(watcherStatusFlag({ lines: "single" }, NOW).lines, ["single"]);
  // A flag written by hand is capped on reading too.
  assert.equal(lampView({ online: true, flag: { active: true, at: NOW, lines: ["a", "b", "c"] }, now: NOW }).lines.length, MAX_LINES);
});

test("the agent's user is the one carrying the flag, whatever its name", () => {
  const users = [
    { id: "gm", name: "Gamemaster", flags: {} },
    { id: "w", name: "Renamed", flags: { "blank-inheritance": { watcher: { active: false, lines: [], at: 0 } } } }
  ];
  assert.equal(findWatcherUser(users)?.id, "w");
  assert.equal(findWatcherUser([{ id: "gm", flags: {} }]), null);
  assert.equal(findWatcherUser(undefined), null);
});

test("the lamp is wired in at init, drawn for GMs only, and never takes a click", () => {
  const root = path.join(here, "../module/blank-inheritance");
  const entry = readFileSync(path.join(root, "scripts/blank-inheritance.mjs"), "utf8");
  assert.match(entry, /import \{ registerWatcherLamp \} from "\.\/foundry\/watcher-lamp\.mjs";/);
  assert.match(entry, /\n  registerWatcherLamp\(\);/);
  const layer = readFileSync(path.join(root, "scripts/foundry/watcher-lamp.mjs"), "utf8");
  assert.match(layer, /if \(!game\.user\?\.isGM\) return;/);
  const css = readFileSync(path.join(root, "styles/bi-components.css"), "utf8");
  const block = css.slice(css.indexOf("#bi-watcher-lamp {"), css.indexOf("}", css.indexOf("#bi-watcher-lamp {")));
  assert.match(block, /pointer-events: none;/);
});
