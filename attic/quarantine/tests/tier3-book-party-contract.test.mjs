// Tier 3 — who goes where, in the GM Book (Ingram, 2026-11-22; bd bi-5a4): "I want the ability to have players either
// choose to all go to the next scene together, I want to be able to select who goes where ... and we should allow for
// the party splitting or being given choices of where to go, splitting, recombining etc etc. If this used to be
// functionality but isn't present any more then that's what we need."
//
// What the Scene Runner did and the Book had lost (the Runner was retired 2026-10-25, bd bi-jrj): walking every pawn on
// an ordinary move once the party is on the map (city-state.mjs, instead of the old single party marker), the party
// block (the groups being run in turn, whose turn it is, each player's destination that the GM can still change), and a
// choice put to the players without authoring it first. The arithmetic is core/book/party.mjs (tier1-book-party); this
// file pins the wiring, read as source like every tier3 contract here (the adapters reach foundry.* at module scope).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const moduleRoot = path.resolve(here, "..", "module", "blank-inheritance");
const read = (...parts) => readFileSync(path.join(moduleRoot, ...parts), "utf8");

const book = read("scripts", "foundry", "book.mjs");
const city = read("scripts", "foundry", "city-state.mjs");
const template = read("templates", "book", "book.hbs");
const css = read("styles", "bi-book.css");

const NEW_ACTIONS = ["goer", "choose", "choosePage", "chooseKind", "chooseCancel", "chooseOpen"];

test("every new control in the Book's template has its action registered", () => {
  for (const action of NEW_ACTIONS) {
    assert.match(template, new RegExp(`data-action="${action}"`), `the template has ${action}`);
    assert.match(book, new RegExp(`\\b${action}: GMBook\\.#on`), `book.mjs registers ${action}`);
  }
});

test("by Go live: a chip per player, Let them choose, and Go live naming who goes when it is not everyone", () => {
  assert.match(template, /class="bi-book__whogoes" role="group" aria-label="Who goes"/);
  assert.match(template, /data-action="goer" data-user-id="\{\{userId\}\}" aria-pressed=/);
  assert.match(template, /Press again: \{\{#if whoGoes\}\}\{\{#if whoGoes\.everyone\}\}show <em>\{\{view\.scene\.title\}\}<\/em> to everyone\{\{else\}\}send \{\{whoGoes\.names\}\} to/);
  assert.match(template, /Go live\{\{#if whoGoes\}\}\{\{#unless whoGoes\.everyone\}\} <span class="bi-book__golive-who">with \{\{whoGoes\.names\}\}/);
  assert.match(template, /the table is here · \{\{view\.live\.since\}\}\{\{#if liveWho\}\}/, "a live scene says who is in it when it is not everyone");
});

test("Go live with nobody going is refused, and the goers are what goLiveTo moves", () => {
  assert.match(book, /if \(goers && !goers\.length\) return ui\.notifications\.warn\("Nobody is going/);
  assert.match(book, /await goLiveTo\(scene, \{ goers \}\);/);
  assert.match(book, /async function goLiveTo\(scene, \{ goers = null \} = \{\}\)/);
});

test("with the party on the map, Go live walks each goer's pawn there and leaves the rest, as the Runner did", () => {
  assert.match(book, /const onMap = Boolean\(toRef\) && city\.hasPawns\(\);/);
  assert.match(book, /if \(onMap\) await city\.sendGoersTo\(going, toRef, target\.id\);/);
  assert.match(book, /else if \(needsTravel\(fromRef, toRef\)\) \{/, "before anyone has a pawn, the old journey still plays");
  assert.match(book, /await city\.sendGoersTo\(going, toRef, target\.id, \{ cueIt: false \}\);/, "joining a scene already on show walks only the joiners");
  assert.match(city, /export async function sendGoersTo\(userIds, placeRef, sceneId, \{ cueIt = true \} = \{\}\)/);
  assert.match(city, /const \{ legs, pawns \} = moveGoers\(state\.pawns \?\? \{\}, userIds, placeRef\);/);
});

test("the Book remembers who is in a scene: the goers on Go live, and the group The City sends after a split", () => {
  assert.match(book, /return goLive\(s, scene\.id, Date\.now\(\), \{ episodeId, isHaunt, here \}\);/);
  assert.match(book, /const entry = \(st\.queue \?\? \[\]\)\.find\(\(e\) => e\.key === st\.currentKey && e\.briefRef === briefRef\);/);
  assert.match(book, /let next = goLive\(s, found\.scene\.id, Date\.now\(\), \{ episodeId: found\.episodeId, isHaunt, here \}\);/);
});

test("the party block is back: whose turn it is, and every player's destination the GM can change after Go", () => {
  assert.match(template, /<ol class="bi-book__party-queue">/);
  assert.match(template, /<select data-bi-reassign data-user-id="\{\{userId\}\}" aria-label="Move \{\{name\}\}">/);
  assert.match(book, /select\[data-bi-reassign\]/);
  assert.match(book, /await reassignCityPlayer\(select\.dataset\.userId, select\.value\);/);
  assert.match(book, /Hooks\.on\("updateSetting", \(setting\) => \{\s*if \(setting\?\.key !== `\$\{MODULE_ID\}\.cityState`\) return;/, "the Book follows The City's record");
});

test("Let them choose builds a choice on The City from Book pages, and a page with no place to walk to cannot be offered", () => {
  assert.match(book, /departureFromPages\(pages, \{ kind: this\.#choosing\.kind, question: this\.#choosing\.question \}\)/);
  assert.match(book, /await openCityDeparture\(departure, \{ sourceBriefId: live\?\.backdrop \?\? null \}\);/);
  assert.match(template, /\{\{#if real\}\}<button type="button" class="bi-book__choose-page/);
  // Ingram asked that a scene nobody travels to never look as if it lacks a place: it is shown as a meta place (her
  // name for it, 2026-11-22; stored as offMap, core/siting.mjs OFF_MAP_REASONS), apart from one not placed yet.
  assert.match(book, /why: real \? null : offMap \? `Meta place: \$\{offMap\}` : "No place on the map yet"/);
  // Deploy pushes the repo's data/ to the server as the module's data/campaign/ (tools/module-sync/deploy.mjs, the data
  // channel), so the Scene Set is one folder deeper there, as city-layer.mjs reads it; the module folder's own local copy
  // of data/campaign/ is never shipped.
  assert.match(book, /fetchModuleJson\("data\/campaign\/campaign\/scene-set\.json"\)/);
  const sceneSet = JSON.parse(readFileSync(path.resolve(moduleRoot, "..", "..", "data", "campaign", "scene-set.json"), "utf8"));
  const fromUpHere = sceneSet.scenes.find((s) => s.briefRef === "episode-c1e1--from-up-here" && s.kind !== "sub");
  assert.equal(fromUpHere?.offMap?.reason, "view-from-above", "the opening is off the map on purpose, so the Book cuts straight from it");
  assert.equal(fromUpHere?.locationRef ?? null, null);
  assert.match(book, /return reason \? offMapLabel\(reason\) : null;/);
});

test("each new part has its look in the Book's stylesheet", () => {
  for (const selector of [".bi-book__whogoes", ".bi-book__goer.is-going", ".bi-book__party ", ".bi-book__party-now", ".bi-book__choose-panel", ".bi-book__choose-page.is-off"]) {
    assert.ok(css.includes(`#bi-book ${selector}`), `bi-book.css styles ${selector.trim()}`);
  }
});
