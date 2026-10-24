// The lighting desk's own small logic (core/light-desk.mjs): which looks are there to summon, and a swatch colour.

import { test } from "node:test";
import assert from "node:assert/strict";
import { allLooks, cssColour, matchLooks, swatchColour } from "../scripts/core/light-desk.mjs";
import { BUILT_IN_LOOK_IDS, BUILT_IN_LOOKS, identityLook, withLook } from "../scripts/core/looks.mjs";

test("allLooks lists every built-in, in order, with no scene looks", () => {
  assert.deepEqual(allLooks([]).map((l) => l.id), BUILT_IN_LOOK_IDS);
});

test("allLooks puts a scene's own look over a built-in of the same id, in the built-in's own place", () => {
  const house = { id: "noir", label: "House noir", look: identityLook() };
  const looks = allLooks([house]);
  assert.equal(looks.length, BUILT_IN_LOOK_IDS.length);
  assert.equal(looks.find((l) => l.id === "noir"), house);
});

test("allLooks appends a scene's own looks that are not built-ins, after the library", () => {
  const mine = { id: "my-own", label: "Mine", look: identityLook() };
  const looks = allLooks([mine]);
  assert.equal(looks.length, BUILT_IN_LOOK_IDS.length + 1);
  assert.equal(looks.at(-1), mine);
});

test("matchLooks with an empty query returns everything, untouched order", () => {
  const looks = allLooks([]);
  assert.deepEqual(matchLooks(looks, ""), looks);
  assert.deepEqual(matchLooks(looks, "   "), looks);
});

test("matchLooks finds a look by a word of its label or its id, every word required", () => {
  const looks = allLooks([]);
  assert.deepEqual(matchLooks(looks, "night").map((l) => l.id), ["night"]);
  assert.deepEqual(matchLooks(looks, "emergency").map((l) => l.id), ["emergency"]);
  assert.deepEqual(matchLooks(looks, "nope not a look"), []);
});

test("matchLooks is case-insensitive and matches a prefix of a word", () => {
  const looks = allLooks([]);
  assert.deepEqual(matchLooks(looks, "MOON"), matchLooks(looks, "moonlight"));
});

test("swatchColour reads emergency's own gel red, and blackout as near-black", () => {
  assert.deepEqual(swatchColour(BUILT_IN_LOOKS.emergency.look), [220, 40, 40]);
  const black = swatchColour(BUILT_IN_LOOKS.blackout.look);
  assert.ok(black.every((c) => c < 50), `blackout should read near-black, got ${black}`);
});

test("swatchColour falls back through lanterns, then ambient, then a neutral tone, and never throws on the identity look", () => {
  const lanternOnly = withLook(identityLook(), { lanterns: { colour: [10, 20, 30] } });
  assert.deepEqual(swatchColour(lanternOnly), [10, 20, 30]);
  const ambientOnly = withLook(identityLook(), { cards: { ambientColour: [5, 6, 7] } });
  assert.deepEqual(swatchColour(ambientOnly), [5, 6, 7]);
  const neutral = swatchColour(identityLook());
  assert.equal(neutral.length, 3);
  assert.ok(neutral.every((c) => c >= 0 && c <= 255));
});

test("swatchColour never throws on a missing look", () => {
  assert.deepEqual(swatchColour(null), [140, 140, 140]);
});

test("cssColour prints a lowercase hex triple, clamped to a byte", () => {
  assert.equal(cssColour([0, 128, 255]), "#0080ff");
  assert.equal(cssColour([-10, 300, 128.6]), "#00ff81");
});
