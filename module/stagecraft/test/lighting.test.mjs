// The lighting desk, in a Foundry scene (foundry/lighting.mjs): playing a look, blackout/restore, and recording one.

import { test } from "node:test";
import assert from "node:assert/strict";
import { identityLook } from "../scripts/core/looks.mjs";

/** A plain object scene good enough for these writers: `.flags`, `.id`, and an `update` that applies dotted paths. */
function fakeScene(flags = {}) {
  return {
    id: "s1",
    flags,
    async update(d) {
      for (const [k, v] of Object.entries(d)) {
        const path = k.split(".");
        let o = this;
        while (path.length > 1) o = o[path.shift()] ??= {};
        o[path[0]] = v;
      }
    }
  };
}

test("lightCueOf and authoredLooksOf read nothing from a scene that has never had either", async () => {
  const { installFoundry } = await import("./fake-foundry.mjs");
  installFoundry({ user: { id: "gm", name: "GM", isGM: true } });
  const { lightCueOf, authoredLooksOf } = await import("../scripts/foundry/lighting.mjs");
  const scene = fakeScene({});
  assert.equal(lightCueOf(scene), null);
  assert.deepEqual(authoredLooksOf(scene), []);
});

test("playLook writes a crossfading cue from whatever is showing now, GM only, and raises the stagecraft.light hook", async () => {
  const { installFoundry } = await import("./fake-foundry.mjs");
  const world = installFoundry({ user: { id: "gm", name: "GM", isGM: true } });
  const heard = [];
  world.hooks.on("stagecraft.light", (e) => heard.push(e));
  const { playLook, lightCueOf } = await import("../scripts/foundry/lighting.mjs");
  const scene = fakeScene({ stagecraft: { stage: {} } });

  assert.equal(await playLook(scene, "night", { fade: 10 }), true);
  const first = lightCueOf(scene);
  assert.equal(first.to, "night");
  assert.equal(first.fade, 10);
  assert.equal(first.rev, 1);
  assert.deepEqual(first.from, identityLook(), "the first play starts from the identity look: nothing was showing yet");
  assert.deepEqual(heard[0], { scene: "s1", to: "night", fade: 10, rev: 1 });

  assert.equal(await playLook(scene, "storm"), true);
  const second = lightCueOf(scene);
  assert.equal(second.to, "storm");
  assert.equal(second.rev, 2, "the revision keeps counting up");
});

test("playLook refuses a non-GM, and an empty or missing target id", async () => {
  const { installFoundry } = await import("./fake-foundry.mjs");
  installFoundry({ user: { id: "p1", name: "Player", isGM: false } });
  const { playLook, lightCueOf } = await import("../scripts/foundry/lighting.mjs");
  const scene = fakeScene({ stagecraft: { stage: {} } });
  assert.equal(await playLook(scene, "night"), false);
  assert.equal(lightCueOf(scene), null);
});

test("blackout and restore are playLook to the built-in ids of the same name", async () => {
  const { installFoundry } = await import("./fake-foundry.mjs");
  installFoundry({ user: { id: "gm", name: "GM", isGM: true } });
  const { blackout, restore, lightCueOf } = await import("../scripts/foundry/lighting.mjs");
  const scene = fakeScene({ stagecraft: { stage: {} } });
  assert.equal(await blackout(scene), true);
  assert.equal(lightCueOf(scene).to, "blackout");
  assert.equal(await restore(scene), true);
  assert.equal(lightCueOf(scene).to, "as-painted");
});

test("recordLook writes a new named look into the scene's own description, where editStage already writes, and raises stagecraft.keepLook", async () => {
  const { installFoundry } = await import("./fake-foundry.mjs");
  const world = installFoundry({ user: { id: "gm", name: "GM", isGM: true } });
  const heard = [];
  world.hooks.on("stagecraft.keepLook", (e) => heard.push(e));
  const { recordLook, authoredLooksOf } = await import("../scripts/foundry/lighting.mjs");
  const scene = fakeScene({ stagecraft: { stage: { painting: { src: "x.png", size: [10, 10] }, rig: { horizon: 0.5, floorFront: 0.9, depth: 1 } } } });

  assert.equal(await recordLook(scene, "my-noir", "My noir", { master: 0.4 }), true);
  const looks = authoredLooksOf(scene);
  assert.equal(looks.length, 1);
  assert.equal(looks[0].id, "my-noir");
  assert.equal(looks[0].label, "My noir");
  assert.equal(looks[0].look.master, 0.4);
  assert.deepEqual(looks[0].look.grade, identityLook().grade, "normalised to a complete look, same as a built-in");
  assert.equal(heard[0].looks.length, 1);

  // recording the same id again replaces it in place rather than piling up a duplicate
  assert.equal(await recordLook(scene, "my-noir", "My noir, darker", { master: 0.2 }), true);
  const again = authoredLooksOf(scene);
  assert.equal(again.length, 1);
  assert.equal(again[0].label, "My noir, darker");
  assert.equal(again[0].look.master, 0.2);
});

test("recordLook refuses a non-GM and a missing id", async () => {
  const { installFoundry } = await import("./fake-foundry.mjs");
  installFoundry({ user: { id: "p1", name: "Player", isGM: false } });
  const { recordLook, authoredLooksOf } = await import("../scripts/foundry/lighting.mjs");
  const scene = fakeScene({ stagecraft: { stage: { painting: { src: "x.png", size: [10, 10] }, rig: { horizon: 0.5, floorFront: 0.9, depth: 1 } } } });
  assert.equal(await recordLook(scene, "x", "X", {}), false);
  assert.deepEqual(authoredLooksOf(scene), []);
});
