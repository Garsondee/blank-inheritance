// The improv kit (design/improv-kit.md; D121): backdrops still free by category, the standard stage, someone made at the
// table from GM Core's numbers, the compendium search, and the five trackers from GM Core's subsystems.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import * as K from "../module/blank-inheritance/scripts/core/improv-kit.mjs";
import * as T from "../module/blank-inheritance/scripts/core/trackers.mjs";
import { buildNpcActorData } from "../module/blank-inheritance/scripts/core/generators/npc.mjs";

const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

test("the backdrop catalogue: every one categorised and labelled, and the shelf drops what is spent", () => {
  const cat = read("data/campaign/backdrops.json");
  const ids = new Set(cat.categories.map((c) => c.id));
  assert.ok(cat.backdrops.length >= 100);
  for (const b of cat.backdrops) {
    assert.ok(ids.has(b.category), `${b.id}: ${b.category}`);
    assert.ok(b.label.length > 8, b.id);
  }
  assert.equal(new Set(cat.backdrops.map((b) => b.id)).size, cat.backdrops.length);
  const shelf = K.backdropShelf(cat, new Set(["streets-01"]));
  const streets = shelf.find((c) => c.id === "streets");
  assert.ok(!streets.items.some((i) => i.id === "streets-01"), "a spent backdrop is not offered");
  assert.equal(streets.items[0].thumb, "modules/blank-inheritance/assets/backdrops/streets-02-thumb.webp");
  const one = { categories: [{ id: "a", label: "A" }, { id: "b", label: "B" }], backdrops: [{ id: "a-01", category: "a", label: "x", used: "improv-1" }] };
  assert.deepEqual(K.backdropShelf(one), [], "an empty category is not shown");
});

test("a backdrop becomes a standard Stagecraft stage and a scene the Book finds by its page", () => {
  const stage = K.standardStage({ src: K.backdropSrc("bars-01"), size: [1920, 1080.4] });
  assert.equal(stage.painting.src, "modules/blank-inheritance/assets/backdrops/bars-01.webp");
  assert.deepEqual(stage.painting.size, [1920, 1080]);
  assert.ok(stage.rig.horizon > 0 && stage.rig.horizon < 1);
  assert.deepEqual(stage.marks, []);
  const flags = K.improvSceneFlags({ pageId: "improv-20270208-cart", backdropId: "bars-01", stage });
  assert.equal(flags["blank-inheritance"].briefRef, "improv-20270208-cart");
  assert.equal(flags["blank-inheritance"].sourceId, "improv-improv-20270208-cart", "a source id, so the stage mirrors its cast");
  assert.equal(flags.stagecraft.stage, stage);
});

test("someone made at the table: GM Core's numbers for the archetype at the level, as a real SF2E NPC", async () => {
  const deps = { tables: read("module/blank-inheritance/rules/creature-building-math.json"), archetypes: read("data/campaign/npc-archetypes.json").archetypes };
  const p = K.madePerson({ name: "Old Lin", is: "keeps the noodle cart", archetype: "noncombat-adult", level: 1, at: "2027-02-08T21:14:03.120Z" }, deps);
  assert.equal(p.id, "improv-npc-old-lin-20270208211403");
  assert.equal(p.statblock.level, 1);
  assert.ok(p.statblock.hitPoints.max > 0 && p.statblock.ac > 0);
  const actor = await buildNpcActorData(p, { portraitImage: K.portraitSrc("people-01") });
  assert.equal(actor.type, "npc");
  assert.equal(actor.img, "modules/blank-inheritance/assets/people/people-01.webp");
  assert.throws(() => K.madePerson({ name: " ", archetype: "noncombat-adult", level: 1, at: "2027-02-08T21:14:03Z" }, deps));
  assert.throws(() => K.madePerson({ name: "X", archetype: "no-such", level: 1, at: "2027-02-08T21:14:03Z" }, deps));
  assert.deepEqual(K.levelChoices(1).map((l) => l.level), [0, 1, 2, 3, 4]);
  assert.deepEqual(K.levelChoices(0).map((l) => l.level), [-1, 0, 1, 2, 3]);
});

test("the creature-building numbers the Book reads are the extracted table, byte for byte", () => {
  assert.equal(fs.readFileSync("module/blank-inheritance/rules/creature-building-math.json", "utf8"), fs.readFileSync("tools/reference-extract/output/creature-building-math.json", "utf8"), "copy tools/reference-extract/output/creature-building-math.json into module/blank-inheritance/rules/");
});

test("the compendium search: by name or trait, in the level range, nearest the party first", () => {
  const e = [
    { uuid: "a", name: "Giant Centipede", level: -1, traits: ["animal"] },
    { uuid: "b", name: "Security Guard", level: 1, traits: ["human"] },
    { uuid: "c", name: "Space Pirate Captain", level: 5, traits: ["human"] },
    { uuid: "d", name: "Guard Robot", level: 2, traits: ["tech"] }
  ];
  assert.deepEqual(K.compendiumMatches(e, { party: 1, min: -1, max: 4 }).map((x) => x.uuid), ["b", "d", "a"]);
  assert.deepEqual(K.compendiumMatches(e, { query: "guard", party: 1 }).map((x) => x.uuid), ["b", "d"]);
  assert.deepEqual(K.compendiumMatches(e, { query: "human", party: 1, max: 10 }).map((x) => x.uuid), ["b", "c"]);
});

test("trackers: five kinds from GM Core, moved by + and - and by a check's degree", () => {
  assert.deepEqual(Object.keys(T.TRACKER_KINDS), ["progress", "influence", "chase", "infiltration", "countdown"]);
  let p = T.makeTracker("progress", { name: "Fix the pump", size: "long" }, { id: "t1" });
  assert.equal(p.goal, 8);
  p = T.applyDegree(p, "crit");
  p = T.applyDegree(p, "success");
  assert.equal(p.points, 3);
  p = T.applyDegree(p, "critfail");
  assert.equal(p.points, 2);
  p = T.nudge(p, "points", 99);
  assert.equal(T.trackerView(p).done, true);
  assert.throws(() => T.applyDegree(p, "great"));

  const inf = T.makeTracker("influence", { name: "Old Lin", person: "Old Lin", thresholds: [{ at: 2, text: "he talks" }, { at: 4, text: "he helps" }] }, { id: "t2" });
  assert.match(T.trackerView(T.nudge(inf, "points", 2)).line, /2 of 6 · next at 4: he helps/);

  let ch = T.makeTracker("chase", { count: 3, need: 2, lead: 1 }, { id: "t3" });
  ch = T.nudge(ch, "have", 3);
  assert.equal(ch.at, 1, "three points clear the first obstacle and one goes on the second");
  assert.equal(ch.obstacles[1].have, 1);
  ch = T.nudge(ch, "have", -5);
  assert.equal(ch.at, 1, "a lost point never takes back a cleared obstacle");
  assert.equal(ch.obstacles[1].have, 0);
  ch = T.nudge(ch, "other", 1);
  assert.match(T.trackerView(ch).line, /2 ahead/);

  let inl = T.makeTracker("infiltration", { name: "The depot" }, { id: "t4" });
  assert.deepEqual(inl.thresholds.map((x) => x.at), [5, 10, 15]);
  inl = T.applyDegree(T.applyDegree(inl, "critfail"), "fail");
  assert.equal(inl.awareness, 3, "failures raise Awareness");
  inl = T.nudge(inl, "awareness", 3);
  assert.match(T.trackerView(inl).line, /They are on guard/);
  inl = T.nudge(inl, "awareness", 99);
  assert.match(T.trackerView(inl).line, /Found out/);

  let cd = T.makeTracker("countdown", { name: "The tide", length: 3, unit: "rounds", then: "the tunnel floods" }, { id: "t5" });
  assert.equal(T.trackerView(cd).line, "3 rounds left · then the tunnel floods");
  cd = T.nudge(cd, "filled", 5);
  assert.equal(T.trackerView(cd).line, "Time's up: the tunnel floods");

  let s = T.addTracker(T.emptyTrackers(), p);
  s = T.addTracker(s, cd);
  s = T.updateTracker(s, "t1", (t) => T.endTracker(t));
  assert.equal(s.list[0].ended, true);
  assert.equal(T.removeTracker(s, "t5").list.length, 1);
  assert.deepEqual(T.normalizeTrackers({ list: [{ id: "x", kind: "nope" }, p] }).list.map((t) => t.id), ["t1"]);
  assert.throws(() => T.makeTracker("duel", {}, { id: "z" }));
});
