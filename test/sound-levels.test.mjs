// Each player's own sound levels, before the Induction panel (Ingram, 2026-11-29: "Audio level personal calibration
// dialogue please"): core/sound-levels.mjs and foundry/sound-levels.mjs.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { SOUND_CHANNELS, calibrationPicks, inputToVolume, opensByItself, peakOf, volumeToInput } from "../module/blank-inheritance/scripts/core/sound-levels.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const BI = path.join(here, "..", "module", "blank-inheritance");
const read = (...p) => readFileSync(path.join(BI, ...p), "utf8");

test("three channels, each Foundry's own per-browser volume", () => {
  assert.deepEqual(SOUND_CHANNELS.map((c) => [c.id, c.setting, c.context]), [
    ["music", "globalPlaylistVolume", "music"], ["ambience", "globalAmbientVolume", "environment"], ["effects", "globalInterfaceVolume", "interface"]
  ]);
});

test("it opens by itself for a player who has not set their levels on this browser, never for a GM", () => {
  assert.equal(opensByItself({ isGM: false, done: false }), true);
  assert.equal(opensByItself({ isGM: false, done: true }), false);
  assert.equal(opensByItself({ isGM: true, done: false }), false);
});

test("a slider follows Foundry's own curve, both ways", () => {
  for (const v of [0, 0.125, 0.5, 1]) assert.ok(Math.abs(inputToVolume(volumeToInput(v)) - v) < 1e-9);
  assert.ok(Math.abs(inputToVolume(0.5) - Math.pow(0.5, 1.5)) < 1e-12);
  assert.equal(inputToVolume(2), 1);
  assert.equal(volumeToInput(-1), 0);
});

test("the previews are the game's own: its quietest calm track and loudest battle track by their loudest stretch, a crowd, a screen", () => {
  const lib = JSON.parse(read("data", "campaign", "audio", "library.json"));
  const picks = calibrationPicks(lib.assets);
  const byId = new Map(lib.assets.map((a) => [a.id, a]));
  for (const k of ["quiet", "loud", "ambience", "effect"]) assert.ok(picks[k] && byId.get(picks[k])?.encode?.path, k);
  assert.equal(byId.get(picks.quiet).proposal.kind, "music");
  assert.equal(byId.get(picks.loud).proposal.kind, "music");
  assert.ok(peakOf(byId.get(picks.loud)) - peakOf(byId.get(picks.quiet)) >= 4, "the loud passage is clearly louder than the quiet one");
  assert.equal(byId.get(picks.ambience).proposal.kind, "ambience");
  assert.equal(byId.get(picks.effect).proposal.kind, "interface");
  // made up: the quietest calm and the loudest battle win, a rejected file never
  const fake = [
    { id: "calm-a", status: "approved", proposal: { kind: "music", category: "relaxed" }, analysis: { maxShortTermLufs: -10 }, encode: { path: "a", gainDb: -8 } },
    { id: "calm-b", proposal: { kind: "music", category: "relaxed" }, analysis: { maxShortTermLufs: -12 }, encode: { path: "b", gainDb: -8 } },
    { id: "war-a", proposal: { kind: "music", category: "battle" }, analysis: { maxShortTermLufs: -6 }, encode: { path: "c", gainDb: -4 } },
    { id: "war-b", status: "rejected", proposal: { kind: "music", category: "battle" }, analysis: { maxShortTermLufs: 0 }, encode: { path: "d", gainDb: 0 } }
  ];
  const f = calibrationPicks(fake);
  assert.equal(f.quiet, "calm-b");
  assert.equal(f.loud, "war-a");
  assert.equal(f.ambience, null);
});

test("every word the dialogue says is in lang/en.json", () => {
  const lang = JSON.parse(read("lang", "en.json")).BLANKINHERITANCE.SoundLevels;
  const keys = ["MenuName", "MenuLabel", "MenuHint", "Title", "FormNumber", "Intro", "UnlockWhy", "Unlock", "Advice", "Later", "Done", "Asked"];
  for (const k of keys) assert.equal(typeof lang[k], "string", k);
  for (const c of SOUND_CHANNELS) { assert.equal(typeof lang.Channel[c.id], "string"); assert.equal(typeof lang.ChannelHint[c.id], "string"); }
  for (const p of ["quiet", "loud", "ambience", "dice", "effect", "luck"]) assert.equal(typeof lang.Preview[p], "string", p);
  assert.match(lang.Advice, /just hear it under your own voice/);
  assert.match(lang.Advice, /still be able to think clearly/);
});

test("set on this browser alone, reopened from the settings, sent again by the GM, and before the Induction panel", () => {
  const src = read("scripts", "foundry", "sound-levels.mjs");
  assert.ok(src.includes('game.settings.register(MODULE_ID, SETTING_DONE, { scope: "client", config: false, type: Boolean, default: false });'));
  assert.ok(src.includes('game.settings.registerMenu(MODULE_ID, "soundLevelsMenu", {') && src.includes("restricted: false"), "a player can reopen it");
  assert.ok(src.includes('onAudioMessage("audio.soundLevels", () => { if (!game.user?.isGM) openSoundLevels(); });'));
  assert.ok(src.includes('game.settings.set("core", input.dataset.setting, inputToVolume(value));'), "a slider writes Foundry's own volume as it moves");
  assert.ok(read("scripts", "foundry", "director-palette.mjs").includes("askEveryoneForSoundLevels()"), "the GM's ask is in the palette");
  const hbs = read("templates", "sound-levels", "sound-levels.hbs");
  assert.match(hbs, /\{\{#if locked\}\}[\s\S]*data-action="unlock"[\s\S]*\{\{else\}\}[\s\S]*data-setting="\{\{setting\}\}"/, "its first button turns the sound on");
});

test("the adventure's music stems follow the player's own music volume", () => {
  const src = read("scripts", "foundry", "audio-engine.mjs");
  assert.ok(src.includes("return game.audio?.music?.gainNode ?? chains.get(\"music\")?.duck ?? null;"));
});
