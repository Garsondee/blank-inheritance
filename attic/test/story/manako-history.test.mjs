// Manako's history as Ingram corrected it (D101 to D106): the story up to Episode One holds together, and the mistakes she caught stay fixed.
import { test } from "node:test";
import assert from "node:assert/strict";

import { loadModel } from "../../tools/story/lib.mjs";
import { entityNames } from "../../module/blank-inheritance/scripts/core/story-links.mjs";

const model = loadModel();
const fact = (id) => model.world.flatMap((e) => e.facts).find((f) => f.id === id);
const live = model.world.flatMap((e) => e.facts).filter((f) => f.status !== "cut");

test("First Impact is a name of the rift, so every fact that says it links there (D106: the story got it wrong because it didn't)", () => {
  const rift = model.world.find((e) => e.id === "rift");
  assert.ok(entityNames(rift).includes("First Impact"));
});

test("one timeline: twenty at a spill in 4879 AR (forty-two years ago), early sixties now, the conference within three years, the Envoy in 4920 AR (D108 made the years exact)", () => {
  assert.match(fact("manako.conscripted").text, /twenty/);
  assert.match(fact("manako.age-and-look").text, /early sixties/);
  for (const id of ["manako.the-sample-and-the-spill", "nobu.lab-assistant", "shucks.supervised-the-disgrace", "watcher.shaped-by-manako", "sap.last-sample"]) {
    assert.equal(fact(id).when, "4879 AR", id);
  }
  assert.equal(fact("manako.the-conference").when, "4882 AR");
  assert.equal(fact("cicada.envoy-when").when, "4920 AR");
  for (const f of live) assert.ok(!/forty-four years|thirty-eight years|fifteen years of/i.test(f.text), `${f.id} still carries an old date`);
});

test("no revenge list, no talking freely, no meaningless naming line, and Cicada is new", () => {
  for (const f of live) {
    assert.ok(!/nobody stayed to name her|when nobody had named her/i.test(f.text), `${f.id}: the line Ingram called meaningless`);
    assert.ok(!/talks freely about/i.test(f.text), `${f.id}: Manako is a book that takes a long time to open (D106)`);
    assert.ok(!/(?:his|Manako's) revenge list (?:gets|surfaces|began)|on Manako's revenge list/i.test(f.text), `${f.id}: canon keeps a list of who wronged him; he keeps no revenge list (D106)`);
  }
  assert.match(fact("manako.revenge-list").text, /doesn't keep a revenge list/);
  assert.match(fact("cicada.quietly").text, /very new/);
  assert.match(fact("cicada.size-at-the-start").text, /hundred/);
});
