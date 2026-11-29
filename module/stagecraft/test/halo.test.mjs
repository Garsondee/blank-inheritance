// The gold outline round a controlled card (Ingram, 2026-11-29: "The highlight for when a card is selected is badly aligned
// with the card and has cut off hard edges on the blurs"). Its picture is a canvas (no canvas here), so this holds the
// numbers and the placement it is drawn by.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HALO_PAD } from "../scripts/render/canvas-art.mjs";

const art = readFileSync(new URL("../scripts/render/canvas-art.mjs", import.meta.url), "utf8");
const cards = readFileSync(new URL("../scripts/render/three/cards.mjs", import.meta.url), "utf8");

test("the halo's glow fades out inside its own picture: the room round the card is well over twice the blur", () => {
  const blur = Number(art.match(/export function haloCanvas[\s\S]*?ctx\.shadowBlur = (\d+(?:\.\d+)?);/)[1]);
  assert.ok(HALO_PAD >= 2.4 * blur, `room ${HALO_PAD} px for a ${blur} px blur: a canvas blur spreads about twice its size, and was cut square at 12 for 11`);
  assert.match(cards, /PlaneGeometry\(W \+ 2 \* HALO_PAD, H \+ 2 \* HALO_PAD\)/, "the halo's plane is its picture's size, so the glow is not squeezed or stretched");
});

test("the halo lies in the card face's own plane, just behind the face, so it stays on the card however the card is turned or lifted", () => {
  const face = Number(cards.match(/face\.position\.set\(0, H \/ 2, skin\.thickness \/ 2 \+ (\d+(?:\.\d+)?)\);/)[1]);
  const halo = Number(cards.match(/this\.halo\.position\.set\(0, H \/ 2, skin\.thickness \/ 2 \+ (\d+(?:\.\d+)?)\);/)[1]);
  assert.ok(halo < face, "behind the face, which covers its middle");
  assert.ok(face - halo <= 0.2, "and no deeper: set behind the whole card, the outline slid off the card's edge (regression)");
  assert.doesNotMatch(cards, /this\.halo\.position\.set\(0, H \/ 2, -\(/, "never at the card's back again");
});
