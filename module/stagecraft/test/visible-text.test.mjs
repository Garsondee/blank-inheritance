// api.cards.visibleText (2026-11-23): the words a screen draws on its cards, for the playtest rig's leak scan,
// which reads page text and so could never see a name the canvas draws as pixels.

import { test } from "node:test";
import assert from "node:assert/strict";
import { labelsOf } from "../scripts/core/titleblock.mjs";
import { createApi } from "../scripts/api.mjs";
import { SkinRegistry } from "../scripts/skins/registry.mjs";

test("labelsOf: each card's name, its line of text and its badges, each once, no blanks", () => {
  assert.deepEqual(
    labelsOf([
      { id: "a", name: "the tall one in a long coat" },
      { id: "b", name: "Captain Vale", title: "on an upturned box", badges: ["Frightened 1", "", "Frightened 1"] },
      { id: "c", name: "A Name\nand a second line" },
      { id: "d", name: "Captain Vale" },
      null
    ]),
    ["the tall one in a long coat", "Captain Vale", "on an upturned box", "Frightened 1", "A Name", "and a second line"]
  );
  assert.deepEqual(labelsOf([]), []);
  assert.deepEqual(labelsOf([{ id: "only-an-id" }]), ["only-an-id"], "a card with no name shows its id, so that is what is drawn");
});

test("api.cards.visibleText reads the cards this screen holds, as they were sent to it, and nothing without a stage", () => {
  const current = { host: null };
  const api = createApi({ skins: new SkinRegistry(), current });
  assert.deepEqual(api.cards.visibleText(), []);
  current.host = { stage: { cards: new Map([
    ["x", { person: { id: "x", name: "the small one" } }],
    ["y", { person: { id: "y", name: "Ash", badges: ["Prone"] } }]
  ]) } };
  assert.deepEqual(api.cards.visibleText(), ["the small one", "Ash", "Prone"]);
});
