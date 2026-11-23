// A scene's own people are put on its stage when it is first opened, whatever else got there first.
//
// Found 2026-11-23 by the QA Agent in the playtest rig (The Road In, R1 and R2). The ferry opened with only the recruits'
// rack, no deckhand and no seasick knight, and home with nobody but the rack. The lorry and the train were fine. Opening a
// road from the GM Book fires two things at once:
//   - the scene going live starts placePresent, which waits on loading the Book page;
//   - the Book's own state changing seats the party (followBookParty -> ensureParty).
// The party's cards write the scene's stage flag. placePresent then read "a stage flag exists" as "already staged" and put
// nobody on, and the flag stayed, so every later visit was empty too. Two writers of the cast at once can also lose one's
// cards. Now:
//   - "already staged" is the scene's own marker, or a published cast with anyone but the party in it (core castPlaced);
//   - the party and the Book's split wait for placePresent;
//   - the episode reset clears the marker with the stage.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { castPlaced, presentOnOpen } from "../module/blank-inheritance/scripts/core/stage-wings.mjs";

const read = (rel) => readFileSync(new URL(`../module/blank-inheritance/scripts/${rel}`, import.meta.url), "utf8");

test("a stage holding only the party's rack cards has not had its own people put on (R1, R2)", () => {
  const rackOnly = { layout: "line", cast: [{ portraitId: "pc-a", kind: "pc", actorId: "a" }, { portraitId: "pc-b", kind: "pc", actorId: "b" }] };
  assert.equal(castPlaced({ stage: rackOnly }), false);
  const cast = [{ id: "saba", present: true }, { id: "seasick-knight", present: true }];
  assert.deepEqual(presentOnOpen({ cast, kind: "beat", staged: castPlaced({ stage: rackOnly }) }).map((m) => m.id), ["saba", "seasick-knight"], "the ferry's two are put on");
  assert.deepEqual(presentOnOpen({ cast: [{ id: "home-opinion", present: true }], kind: "beat", staged: castPlaced({ stage: rackOnly }) }).map((m) => m.id), ["home-opinion"], "and home's");
});

test("once put on, they are not put on again: by the marker, or by anyone but the party on the stage", () => {
  assert.equal(castPlaced({ stage: null, placed: true }), true, "the marker, even with nobody left on the stage (the GM sent them all off)");
  assert.equal(castPlaced({ stage: { cast: [{ portraitId: "x", kind: "npc" }] } }), true, "a scene staged before the marker existed");
  assert.equal(castPlaced({ stage: { cast: [] } }), false);
  assert.equal(castPlaced({}), false);
  assert.equal(castPlaced(), false);
});

test("the bridge reads the marker, sets it, and makes the party and the Book's split wait for the present people", () => {
  const bridge = read("foundry/stagecraft-bridge.mjs");
  const fn = (name) => bridge.slice(bridge.indexOf(`function ${name}(`), bridge.indexOf("\n}\n", bridge.indexOf(`function ${name}(`)));
  assert.match(fn("placePresent"), /castPlaced\(\{ stage: scene\.getFlag\(MODULE_ID, "stage"\), placed: scene\.getFlag\(MODULE_ID, "presentPlaced"\) \}\)/);
  assert.match(fn("placePresent"), /setFlag\(MODULE_ID, "presentPlaced", true\)/);
  assert.doesNotMatch(fn("placePresent"), /getFlag\(MODULE_ID, "stage"\) !== undefined/, "a stage flag alone is not 'staged'");
  for (const name of ["ensureParty", "followBookParty"]) {
    const body = fn(name);
    const wait = body.indexOf("await placed(scene)");
    assert.ok(wait > 0, `${name} waits for the present people`);
    for (const write of ["summonToStage(", "removeFromStage("]) {
      const at = body.indexOf(write);
      if (at >= 0) assert.ok(wait < at, `${name} waits before it writes the cast (${write})`);
    }
  }
});

test("the episode reset clears the marker with the stage, so the scene's people are put on again next time", () => {
  const admin = read("foundry/admin-actions.mjs");
  assert.match(admin, /unsetFlag\(MODULE_ID, "presentPlaced"\)/);
});

test("a card whose art is a generic fallback (home's 'somebody with an opinion', generic-coat) is seated with that art", async () => {
  // the Boss asked of R2 whether the bridge can seat a card drawn by a "generic" registry entry with no npc behind it: the
  // stage's pictures are the files in assets/stage (stage-cast.mjs#primeStagePortraits), whatever their registry kind
  const { stagePortraitKey } = await import("../module/blank-inheritance/scripts/core/stage-names.mjs");
  const member = { id: "home-opinion", npcRef: "home-opinion", present: true, fromBook: true, portrait: "generic-coat" };
  assert.equal(stagePortraitKey(member), "generic-coat");
  assert.ok(existsSync(new URL("../module/blank-inheritance/assets/stage/generic-coat.webp", import.meta.url)), "the generic coat is staged");
});
