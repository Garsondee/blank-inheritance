// node --test test/tier3-scene-curtain-contract.test.mjs
// The black curtain a change of scene passes through (C158, bi-92s.4; core/scene-fade.mjs is its rule, tested in
// test/scene-fade.test.mjs). This holds the Foundry half to what the rule needs, by reading its source: the socket is
// opened at start-up, the cut under the curtain carries no transition of the scene's own, a screen lifts its curtain
// only once it has drawn the target scene (listening from the start, with a most-time), and the table's scene changes
// in play go through it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../module/blank-inheritance/scripts/${p}`, import.meta.url), "utf8");
const curtain = read("foundry/scene-curtain.mjs");

test("every screen opens the curtain's socket at start-up, beside the opening titles'", () => {
  const main = read("blank-inheritance.mjs");
  assert.match(main, /import \{ registerSceneCurtain \} from "\.\/foundry\/scene-curtain\.mjs";/);
  assert.match(main, /registerSceneCurtain\(\);/);
});

test("the cut under the curtain carries no transition of the scene's own: the curtain is the transition", () => {
  assert.match(curtain, /await cueScene\(sceneId, \{ transition: \{ type: null \}, pullUsers \}\);/);
  const fn = curtain.match(/export async function changeSceneThroughBlack\([\s\S]*?\n\}/)[0];
  assert.ok(fn.indexOf("game.socket.emit") < fn.indexOf("await wait(fade.downMs)"), "the other screens are told before the GM's own curtain goes down");
  assert.ok(fn.indexOf("await wait(fade.downMs)") < fn.indexOf("await cueScene("), "the scene changes only once the curtain is down");
  assert.match(fn, /if \(!game\.user\?\.isGM/, "only a GM changes the table's scene");
});

test("a screen lifts its curtain only once it has drawn the target scene, listening from the start, never holding for ever", () => {
  const play = curtain.match(/async function play\([\s\S]*?\n\}/)[0];
  assert.ok(play.indexOf("sceneDrawn(") < play.indexOf("fadeTo(1"), "it listens for the scene before the curtain goes down");
  assert.ok(play.indexOf("await drawn") < play.indexOf("fadeTo(0"), "it lifts after the scene is drawn");
  assert.ok(play.indexOf("stageDrawnFor(") < play.indexOf("fadeTo(1"), "it listens for the stage before the curtain goes down");
  assert.ok(play.indexOf("await staged") < play.indexOf("fadeTo(0"), "it lifts only once the stage is drawing (regression: begun under the stage's build, the fade stuttered)");
  const bridge = read("foundry/stagecraft-curtain.mjs");
  assert.match(bridge, /Hooks\.on\(`\$\{NS\}\.stageReady`/, "it hears Stagecraft's own word that the stage is drawing");
  assert.match(bridge, /api\.scenes\?\.isStage\?\.\(scene\)/, "a scene that is not a stage is not waited for");
  assert.match(curtain, /CURTAIN_HOLD_MOST_MS/, "a scene that never loads does not hold the table in the dark");
  assert.match(curtain, /Hooks\.on\("canvasReady"/);
  assert.match(curtain, /decideCurtain\(\{ payload, senderIsGM: game\.users\?\.get\(senderId\)\?\.isGM === true, handled \}\)/, "whether a GM sent it comes from Foundry's relayed id, never from the message");
});

test("the GM Book's Go live goes through the curtain: its straight cut was the hard cut she saw at the cold open (C158)", () => {
  const book = read("foundry/book.mjs");
  const fn = book.match(/async function goLiveTo\([\s\S]*?\n\}/);
  assert.ok(fn, "goLiveTo is missing");
  assert.match(fn[0], /await changeSceneThroughBlack\(target\.id\)/, "Go live's straight cut no longer passes through the black curtain");
  assert.doesNotMatch(fn[0], /cueScene\(target\.id\)/, "Go live cuts straight to the scene again, with no fade");
});

test("the table's scene changes in play go through the curtain: travel, the pawns' walks", () => {
  const travel = read("foundry/travel.mjs");
  const city = read("foundry/city-state.mjs");
  assert.doesNotMatch(travel, /transitionType: "fade"/, "travel no longer cross-fades in Foundry's own way");
  assert.doesNotMatch(city, /transitionType: "fade"/, "nor the walks on the map");
  assert.match(travel, /changeSceneThroughBlack\(destinationSceneId\)/);
  assert.match(city, /changeSceneThroughBlack\(sceneId\)/);
});
