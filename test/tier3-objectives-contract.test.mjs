// Tier 3 — objectives' wiring, checked against the files themselves (design/objectives.md, D057).
//
// What these protect: the objectives stand on every screen's deck, its left shoulder, by default (Ingram, 2026-11-21: "move
// the 'Objectives' system and put it in the lower UI rather than having it floating"), with a switch to the seat's own face
// and the fight's face shown in a fight; every button on the shoulder and in the Journal has a handler; their settings are
// each player's own, so a reset never touches them; O and J are not taken by anything else in the module; the floating
// tracker is gone and nothing still draws or covers for it; the deploy ships data/objectives.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { SYNCED_CAMPAIGN_DIRS } from "../tools/module-sync/stage-campaign-data.mjs";
import { deckShoulder, DECK_SHOULDER } from "../module/blank-inheritance/scripts/core/objectives.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mod = path.join(repoRoot, "module", "blank-inheritance");
const read = (rel) => readFileSync(path.join(mod, rel), "utf8");

const onDeck = read("scripts/foundry/objectives-deck.mjs");
const commandBar = read("scripts/foundry/command-bar.mjs");
const journal = read("scripts/foundry/journal.mjs");
const wiring = read("scripts/foundry/objectives.mjs");
const entry = read("scripts/blank-inheritance.mjs");
const bridge = read("scripts/foundry/stagecraft-bridge.mjs");
const css = read("styles/bi-objectives.css");
const watcherTpl = read("templates/console/deck/deck-watcher.hbs");
const identTpl = read("templates/console/deck/deck-ident.hbs");
const objectivesTpl = read("templates/console/deck/deck-objectives.hbs");
const manifest = JSON.parse(read("module.json"));

const actionsOf = (src) => new Set([...src.matchAll(/^\s{6}([a-zA-Z]+): [A-Za-z]+\.#on[A-Za-z]+,?$/gm)].map((m) => m[1]));
const usedActions = (tpl) => new Set([...tpl.matchAll(/data-action="([a-zA-Z]+)"/g)].map((m) => m[1]));

test("the objectives are the default face of the deck's left shoulder, on the GM's and a player's; a fight shows a player's dossier", () => {
  assert.deepEqual([...DECK_SHOULDER], ["objectives", "other"]);
  assert.equal(deckShoulder(undefined), "objectives", "nothing chosen: the objectives");
  assert.equal(deckShoulder("other"), "other");
  assert.equal(deckShoulder("objectives", { fighting: true }), "other", "a fight: a player's dossier");
  assert.equal(deckShoulder("nonsense"), "objectives");
  for (const [name, tpl, own] of [["the GM's", watcherTpl, "BLANKINHERITANCE.Deck.Watcher"], ["a player's", identTpl, "BLANKINHERITANCE.Deck.Dossier"]]) {
    assert.match(tpl, /data-action="deckShoulder" data-face="objectives"/, `${name} shoulder has the Objectives key`);
    assert.ok(tpl.includes(`data-face="other"`) && tpl.includes(own), `${name} shoulder's other key names its own face`);
    assert.ok(tpl.includes('{{> "modules/blank-inheritance/templates/console/deck/deck-objectives.hbs"}}'), `${name} shoulder draws the objectives`);
  }
  assert.match(identTpl, /\{\{#if fighting\}\}/, "a player's shoulder shows the dossier in a fight, without the switch");
  // The GM's shoulder keeps the chosen face in a fight: the turn order went with the Cast board (Ingram, 2026-11-28).
  assert.doesNotMatch(watcherTpl, /\{\{#if fighting\}\}/);
  assert.match(commandBar, /OBJECTIVES_PARTIAL = `\$\{TEMPLATE_ROOT\}\/deck\/deck-objectives\.hbs`/, "the partial is preloaded with the deck's own");
  assert.match(read("scripts/foundry/director-bar.mjs"), /this\._decorateShoulder\(zone, \{ followFight: false \}\);/);
  assert.match(read("scripts/foundry/player-bar.mjs"), /this\._decorateShoulder\(zone\);/);
});

test("the shoulder's list is the deck's own hardware: six a page, paged from its header, never scrolled; a line opens the Journal", () => {
  assert.match(onDeck, /export const OBJECTIVE_ROWS_PER_PAGE = 6;/);
  assert.match(css, /\.bi-deck-obj__rows \{[^}]*grid-template-rows: repeat\(6, minmax\(0, 1fr\)\);/s);
  assert.doesNotMatch(css.slice(css.indexOf("the objectives on the deck's left shoulder")), /overflow-y:\s*(auto|scroll)/, "nothing on the deck scrolls");
  assert.match(objectivesTpl, /data-action="openObjective" data-objective-id="\{\{this\.id\}\}"/);
  assert.match(onDeck, /openJournal\(\{ tab: "objectives", select: id \|\| null \}\)/);
});

test("every button on the deck's objectives and in the Journal has a handler", () => {
  const deckActions = actionsOf(commandBar);
  for (const tpl of [watcherTpl, identTpl, objectivesTpl]) {
    for (const action of usedActions(tpl)) {
      if (["openSheet"].includes(action)) continue; // the player's own (player-bar.mjs)
      assert.ok(deckActions.has(action), `the deck uses data-action="${action}", which the command bar does not handle`);
    }
  }
  const have = actionsOf(journal);
  for (const action of usedActions(read("templates/journal/journal.hbs"))) assert.ok(have.has(action), `the Journal uses data-action="${action}", which has no handler`);
});

test("the objectives' settings on the deck are each player's own, so the admin reset never touches them", () => {
  assert.match(onDeck, /const client = \{ scope: "client"/);
  assert.doesNotMatch(onDeck, /scope: "world"/);
  for (const key of ['SETTING_TRACKED = "objectivesTracked"', 'SETTING_SEEN = "objectivesLastSeen"', 'SETTING_SHOULDER = "deckShoulder"']) assert.ok(onDeck.includes(key), key);
  assert.match(entry, /registerObjectives\(\);/, "init");
  assert.match(entry, /await startObjectives\(\);/, "ready");
});

test("the floating tracker is retired: nothing mounts it, styles it, or keeps cards clear of it", () => {
  assert.equal(existsSync(path.join(mod, "scripts/foundry/objectives-tracker.mjs")), false);
  assert.equal(existsSync(path.join(mod, "templates/objectives/tracker.hbs")), false);
  assert.doesNotMatch(css, /#bi-objectives/, "no rule for it is left");
  assert.doesNotMatch(bridge, /#bi-objectives/, "the stage keeps faces clear of the deck, which now holds the objectives");
  assert.doesNotMatch(wiring, /mountObjectivesTracker/);
  assert.match(wiring, /refreshObjectivesOnDeck\(\);/, "a change repaints the deck's objectives");
});

test("O and J belong to objectives alone in the module; O switches the shoulder's face", () => {
  assert.match(wiring, /editable: \[\{ key: "KeyO" \}\],\s*onDown: \(\) => \{\s*toggleShoulder\(\);/);
  assert.match(wiring, /editable: \[\{ key: "KeyJ" \}\]/);
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith(".mjs")) files.push(full);
    }
  };
  walk(path.join(mod, "scripts"));
  for (const file of files) {
    if (file.endsWith(path.join("foundry", "objectives.mjs"))) continue;
    const src = readFileSync(file, "utf8");
    assert.doesNotMatch(src, /key: "Key[OJ]"/, `${path.relative(repoRoot, file)} also binds O or J`);
  }
});

test("the Journal keeps Q and E from Foundry only while it is the window in front", () => {
  assert.match(journal, /key === "q" \|\| key === "e"/);
  assert.match(journal, /event\.stopPropagation\(\)/);
  assert.match(journal, /ui\.activeWindow !== this/);
  assert.match(journal, /closest\?\.\("input, textarea, select, \[contenteditable\]"\)/, "typing a q in the form is not a tab change");
  // Foundry's own keys listen on the window, so the document's capture phase runs first (found live: a listener on
  // the window element lost its keys whenever a re-render dropped focus).
  assert.match(journal, /document\.addEventListener\("keydown", this\.#keys, true\)/);
});

test("the deploy ships data/objectives and the stylesheet is loaded", () => {
  assert.ok(SYNCED_CAMPAIGN_DIRS.includes("objectives"));
  assert.ok(manifest.styles.includes("styles/bi-objectives.css"));
});

test("the player's deck has the Journal key, on either face of its shoulder", () => {
  assert.match(identTpl, /data-action="openJournal"/);
  assert.match(commandBar, /openJournal: CommandBar\.#onOpenJournal/);
  const pills = identTpl.slice(identTpl.indexOf('<div class="bi-deck__pills'));
  assert.doesNotMatch(pills, /\{\{#if showObjectives\}\}/, "the keys along the bottom are there whatever the shoulder shows");
});

test("the GM's objectives board is a GM-only Console tab, and its rows open the Journal", () => {
  const consoleSrc = read("scripts/foundry/console-window.mjs");
  const directorOnly = consoleSrc.match(/const DIRECTOR_ONLY_TABS = \[[\s\S]*?\];/)?.[0] ?? "";
  assert.match(directorOnly, /id: "objectives"/, "the board is in the GM's tabs, never a player's");
  assert.doesNotMatch(consoleSrc.match(/const SHEET_TABS = \[[\s\S]*?\];/)?.[0] ?? "", /objectives/);
  assert.match(consoleSrc, /openObjective: ConsoleWindow\.#onOpenObjective/);
  assert.match(consoleSrc, /openJournal\(\{ tab: "objectives", select: /);
  const tpl = read("templates/console/window/tab-objectives.hbs");
  assert.match(tpl, /data-action="openObjective"/);
  assert.match(journal, /select\(objectiveId\)/);
  assert.match(wiring, /refreshConsoleWindow\(\)/, "the board repaints when an objective changes");
});
