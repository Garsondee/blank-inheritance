// The lighting desk's looks (core/looks.mjs): a named lighting state, built-ins, and crossfading between two of them.

import { test } from "node:test";
import assert from "node:assert/strict";
import { BUILT_IN_LOOKS, BUILT_IN_LOOK_IDS, EFFECTS, EFFECT_IDS, effectStrength, identityLook, lookById, mixLooks, withLook } from "../scripts/core/looks.mjs";

test("identityLook ('As painted') is BUILT_IN_LOOKS' own as-painted look", () => {
  assert.deepEqual(BUILT_IN_LOOKS["as-painted"].look, identityLook());
});

test("withLook only changes what it names, deep-merging nested objects", () => {
  const base = identityLook();
  const changed = withLook(base, { master: 0.5, grade: { exposure: -1 } });
  assert.equal(changed.master, 0.5);
  assert.equal(changed.grade.exposure, -1);
  assert.equal(changed.grade.contrast, base.grade.contrast, "untouched nested fields are kept");
  assert.equal(base.master, 1, "the base itself is never mutated");
});

test("every built-in look is a complete, well-shaped look", () => {
  assert.equal(BUILT_IN_LOOK_IDS.length, 11);
  for (const id of BUILT_IN_LOOK_IDS) {
    const entry = BUILT_IN_LOOKS[id];
    assert.equal(entry.id, id);
    assert.ok(typeof entry.label === "string" && entry.label.length > 0);
    const l = entry.look;
    for (const field of ["master", "grade", "vignette", "bloom", "lanterns", "cards", "haze"]) assert.ok(field in l, `${id} is missing ${field}`);
    assert.ok(Number.isFinite(l.master) && l.master >= 0);
    assert.ok(Array.isArray(l.grade.shadowColour) && l.grade.shadowColour.length === 3);
  }
});

test("blackout really is nothing: master, lanterns and cards all at zero", () => {
  const b = BUILT_IN_LOOKS.blackout.look;
  assert.equal(b.master, 0);
  assert.equal(b.lanterns.level, 0);
  assert.equal(b.cards.ambient, 0);
});

test("lookById prefers a scene's own look over a built-in of the same id", () => {
  const authored = [{ id: "noir", label: "House noir", look: withLook(identityLook(), { master: 0.1 }) }];
  assert.equal(lookById("noir", authored).label, "House noir");
  assert.equal(lookById("dusk", authored).label, "Dusk", "falls back to the built-in for anything the scene didn't redefine");
  assert.equal(lookById("not-a-real-id", authored), null);
});

test("mixLooks(a, a, u) is a at every u: mixing a look with itself changes nothing", () => {
  const night = BUILT_IN_LOOKS.night.look;
  for (const u of [0, 0.25, 0.5, 0.75, 1]) assert.deepEqual(mixLooks(night, night, u), night);
});

test("mixLooks blends plain numbers and both-sided colours continuously", () => {
  const a = withLook(identityLook(), { master: 0, grade: { exposure: -2 } });
  const b = withLook(identityLook(), { master: 1, grade: { exposure: 2 } });
  const mid = mixLooks(a, b, 0.5);
  assert.equal(mid.master, 0.5);
  assert.equal(mid.grade.exposure, 0);

  const red = withLook(identityLook(), { grade: { shadowColour: [200, 0, 0], shadowStrength: 1 } });
  const blue = withLook(identityLook(), { grade: { shadowColour: [0, 0, 200], shadowStrength: 1 } });
  const midColour = mixLooks(red, blue, 0.5);
  assert.deepEqual(midColour.grade.shadowColour, [100, 0, 100]);
});

test("mixLooks snaps a nullable colour and a boolean/enum field at the fade's halfway mark, rather than blending them", () => {
  const asPainted = identityLook();
  const red = withLook(identityLook(), { lanterns: { colour: [255, 0, 0] }, cards: { footlights: true }, effect: "fire" });
  assert.equal(mixLooks(asPainted, red, 0.49).lanterns.colour, null, "still the as-painted side just before the midpoint");
  assert.deepEqual(mixLooks(asPainted, red, 0.5).lanterns.colour, [255, 0, 0], "snapped to the target at the midpoint");
  assert.equal(mixLooks(asPainted, red, 0.49).cards.footlights, null, "still the as-painted side (no opinion) just before the midpoint");
  assert.equal(mixLooks(asPainted, red, 0.5).cards.footlights, true);
  assert.equal(mixLooks(asPainted, red, 0.5).effect, "fire");
});

test("mixLooks clamps u outside 0..1", () => {
  const a = withLook(identityLook(), { master: 0 });
  const b = withLook(identityLook(), { master: 1 });
  assert.equal(mixLooks(a, b, -5).master, 0);
  assert.equal(mixLooks(a, b, 5).master, 1);
});

test("every effect's own flash rate is honestly reported, and none of the built-in ones exceeds the 3-a-second ceiling (WCAG 2.3.1)", () => {
  assert.equal(EFFECT_IDS.length, 5);
  for (const id of EFFECT_IDS) assert.ok(EFFECTS[id].flashesPerSec < 3, `${id} is ${EFFECTS[id].flashesPerSec}/s`);
});

test("effectStrength stays in 0..1 across a long run of time, for every effect", () => {
  for (const id of EFFECT_IDS) {
    for (let t = 0; t < 30; t += 0.37) {
      const s = effectStrength(id, t);
      assert.ok(s >= 0 && s <= 1, `${id} at t=${t} was ${s}`);
    }
  }
});

test("effectStrength is 0 for no effect and for an unknown id", () => {
  assert.equal(effectStrength(null, 1), 0);
  assert.equal(effectStrength("not-a-real-effect", 1), 0);
});
