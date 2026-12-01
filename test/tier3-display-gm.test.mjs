// Tier 3 — the GM's display, phase 5 of the deck's 1980s build (2026-11-30), as round two of the LCD design drew it and
// Ingram chose it (design/ui/lcd-gallery/round-2.js: instrument(), trackWindow(), partyWindow()): the GM's glass turns
// through TRACK, PARTY and MACRO; under it, four lamp keys that light by themselves (COMMS, WATCHER, ROLLS, TRACKS) and
// two F keys. TRACK answers her ask of the same day: "a screen which keeps track of ongoing processes so that I'm aware
// of what to look out for during normal play". The pure half is test/tier1-display.test.mjs.
//
// What this holds: the template draws each face and the lamp keys; foundry/display.mjs builds them from the Book's own
// state and tracks, the check console's lights, the party's conditions and the comms queue, and redraws when those
// change; the lamp keys only open things (her rule of ten levers counts what she must work by hand); the Book's tracks
// are read through one small export; the CSS's names are the display's own; the chips in a shoulder's head are 14px.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const moduleRoot = path.join(here, "..", "module", "blank-inheritance");
const read = (...parts) => readFileSync(path.join(moduleRoot, ...parts), "utf8");
const tpl = read("templates", "console", "deck", "deck-display.hbs");
const display = read("scripts", "foundry", "display.mjs");
const bar = read("scripts", "foundry", "command-bar.mjs");
const book = read("scripts", "foundry", "book.mjs");
const css = read("styles", "bi-components.css");
const lang = JSON.parse(read("lang", "en.json")).BLANKINHERITANCE.Display;

test("the template draws TRACK (a row a track, ROLLS IN), PARTY (a row a character, lit lamps or CLEAR) and the GM's lamp keys", () => {
  assert.match(tpl, /<div class="bi-display" data-mode="\{\{display\.mode\}\}" data-seat="\{\{display\.seat\}\}"/);
  assert.match(tpl, /\{\{#if display\.isTrack\}\}[\s\S]*class="bi-dtrack\{\{#if this\.near\}\} is-near\{\{\/if\}\}"[\s\S]*\{\{biSeg this\.short "fourteen"\}\}[\s\S]*class="bi-dtrack__bars"[\s\S]*\{\{biSeg this\.label "fourteen"\}\}/);
  assert.match(tpl, /\{\{biSeg display\.rollsLabel "fourteen"\}\}[\s\S]*BLANKINHERITANCE\.Display\.RollsIn/);
  assert.match(tpl, /\{\{#if display\.isParty\}\}[\s\S]*class="bi-dpc"[\s\S]*class="bi-cond bi-cond--mini is-lit" data-tone="\{\{this\.tone\}\}"[\s\S]*\{\{biSeg "CLEAR" "fourteen"\}\}/);
  assert.match(tpl, /\{\{#each display\.lampKeys\}\}[\s\S]*data-action="gmLamp" data-lamp="\{\{this\.id\}\}"[\s\S]*class="bi-display__keylamp"/);
  assert.match(tpl, /aria-label="\{\{display\.modeTip\}\}" data-tooltip="\{\{display\.modeTip\}\}"/, "MODE says what it turns through, for each seat");
});

test("the GM's glass is built from the Book's own state and tracks, the check console's lights, the party's conditions and the queue", () => {
  assert.match(display, /try \{ state = normalizeBookState\(game\.settings\.get\(MODULE_ID, "bookState"\)\); \} catch \{ state = null; \}/);
  assert.match(display, /trackRows\(state \? trackDefs\.map\(\(d\) => \(\{ \.\.\.trackView\(state, d\), thresholds: d\.thresholds \?\? \[\] \}\)\) : \[\]\)/);
  assert.match(display, /const rolls = rollsIn\(session \? cardLights\(session\) : \[\]\);/);
  assert.match(display, /return session && !checkIsStale\(session, Date\.now\(\)\) \? session : null;/, "a check left standing past an evening lights nothing");
  assert.match(display, /checkRoster\(\)\.map\(\(id\) => characterOf\(game\.users\.get\(id\)\)\)\.filter\(Boolean\)/);
  assert.match(display, /conditions: conditionsOf\(actor\)/, "the party's lamps are read as CHAR reads them");
  assert.match(display, /gmLamps\(\{ queue: queue\.waiting \+ queue\.replying, watcher: Boolean\(deckWatcherFor\(\)\?\.lit\), rolls, tracksNear: tracks\.some\(\(t\) => t\.near\) \}\)/);
  assert.match(display, /sheetKeys: gm \? \[\] :/);
  assert.match(display, /fKeys: gm \? keys\.slice\(0, GM_F_KEYS\) : keys,/);
  assert.match(display, /lamps: gm \? \[\] : conditionLamps/, "CHAR's bank is a player's");
  for (const key of ["LampComms", "LampCommsTip", "LampWatcher", "LampWatcherTip", "LampRolls", "LampRollsTip", "LampTracks", "LampTracksTip", "RollsIn", "RollsInTip", "NoCheck", "Tracks", "TrackAgainst", "TrackNext", "Party", "PartyClear", "ModeTipGm"]) {
    assert.equal(typeof lang[key], "string", `the string Display.${key}`);
  }
});

test("it redraws when what it shows changes: the Book's state (and its tracks), the open check, the queue", () => {
  assert.match(display, /if \(doc\?\.key === `\$\{MODULE_ID\}\.bookState`\) loadTrackDefs\(\);\s*else if \(doc\?\.key === `\$\{MODULE_ID\}\.checkConsole`\) redrawDisplay\(\);/);
  assert.match(display, /Hooks\.on\("updateSetting", onSetting\);\s*Hooks\.on\("createSetting", onSetting\);/);
  assert.match(display, /onCommsChange\(\(\) => redrawDisplay\(\)\);/);
  // the Book is the GM's and large: read when wanted, through its one export for this
  assert.match(display, /const \{ storyTrackDefs \} = await import\("\.\/book\.mjs"\);/);
  assert.doesNotMatch(display, /^import .* from "\.\/book\.mjs";/m);
  assert.match(book, /export async function storyTrackDefs\(\) \{\s*const state = bookState\(\);\s*const story = await loadEpisode\(state\.story \?\? \(await loadIndex\(\)\)\.episodes\?\.\[0\]\?\.id \?\? null\);/);
  // found live: with no story set the Book's first episode (e0) declares none, so a track that has moved shows too
  assert.match(book, /const running = \[\.\.\.\(await bookTracks\(\)\)\.values\(\)\]\.filter\(\(t\) => state\.tracks\?\.\[t\.id\] && !own\.some\(\(o\) => o\.id === t\.id\)\);\s*return \[\.\.\.own, \.\.\.running\];/);
});

test("MODE turns through the seat's faces; the lamp keys only open what they watch, never a lever", () => {
  assert.match(display, /const seat = game\.user\?\.isGM \? "director" : "player";[\s\S]*nextDisplayMode\(seat, now\)/);
  assert.match(bar, /gmLamp: CommandBar\.#onGmLamp/);
  const handler = bar.slice(bar.indexOf("static async #onGmLamp"), bar.indexOf("static async #onGmLamp") + 700);
  assert.match(handler, /if \(lamp === "comms"\) \{\s*if \(!phoneIsOpen\(\)\) togglePhone\(\);/);
  assert.match(handler, /lamp === "watcher"\) \{\s*await toggleShoulder\("other"\);/);
  assert.match(handler, /if \(rollsOpen\(\)\) showCheckConsole\(\);\s*else ui\.notifications\?\.info\(game\.i18n\.localize\("BLANKINHERITANCE\.Display\.NoCheck"\)\);/, "never a dead key");
  assert.match(handler, /lamp === "tracks"\) \{\s*await showDisplayFace\("track"\);/);
  assert.doesNotMatch(handler, /updateBook|moveBookTrack|setSetting|game\.settings\.set/, "nothing here changes the game");
});

test("the CSS: the display's own names (the Book has its .bi-track), six keys under the GM's glass, the head chips at 14px", () => {
  const start = css.indexOf("/* --- The GM's display: TRACK, PARTY and the lamp keys");
  const end = css.indexOf("/* --- The display's F keys and SET (phase 2b");
  assert.ok(start > 0 && end > start);
  const block = css.slice(start, end);
  assert.doesNotMatch(block.replace(/\/\*[\s\S]*?\*\//g, ""), /\.bi-track\b/, "never the Book's class");
  // the lamp keys a little wider than the F keys: lit, "Comms" with its count was cut to "Com…" in an even sixth (seen)
  assert.match(block, /\.bi-display\[data-seat="director"\] \.bi-display__keys \{ grid-template-columns: repeat\(4, minmax\(0, 1\.1fr\)\) repeat\(2, minmax\(0, 0\.8fr\)\); \}/);
  const outside = (css.slice(0, start) + css.slice(end)).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(outside, /\.bi-dtrack|\.bi-dpc|\.bi-display__lampkey|\.bi-display__keylamp|\.bi-cond--mini/, "no other rule names them");
  assert.doesNotMatch(read("styles", "bi-book.css") + read("styles", "bi-foundry-bridge.css"), /\.bi-dtrack|\.bi-dpc\b/);
  assert.match(css, /\.bi-dtrack\.is-near \.bi-dtrack__num \{ animation: bi-display-blink 1\.1s steps\(1, end\) infinite; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.bi-dtrack\.is-near \.bi-dtrack__num \{ animation: none; \}/);
  // the chips in a shoulder's 15px head take the deck's one type from .bi-deck__chip (14px): no smaller size of their own
  assert.doesNotMatch(css, /\.bi-deck-shoulder__readouts \.bi-deck__chip (em|b) \{ font-size: (9|11)px; \}/);
  assert.match(css, /\.bi-deck-shoulder__readouts \.bi-deck__chip \{ height: 15px; padding: 0 5px; align-items: center; box-sizing: border-box; \}/);
});
