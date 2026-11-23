// A person's own people on their sheet (the Boss Agent, 2026-11-23): every person speaks at least Common, so no talk-only sheet
// shows no tongue; and a PF2E people's Speeds, senses and traits that sf2e cannot carry as an ancestry (an athamaru swims; an orc
// sees in the dark) come from the roster row, looked up in PF2E's own data and named in the sheet's notes.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";

import { generate, load, withPersonExtras } from "../tools/npc-generator/apply.mjs";
import { buildNpcActorData } from "../module/blank-inheritance/scripts/core/generators/npc.mjs";

const { tables, archetypes, roster } = load();
const row = (over = {}) => ({ npcId: "probe", archetype: "tough-worker", level: 0, skills: [], appearsIn: ["x"], note: "probe", ...over });

test("a person with nothing said of their tongues speaks Common", () => {
  const sb = generate(row(), { tables, archetypes });
  assert.deepEqual(sb.languages, ["common"]);
  assert.equal(sb.notes, undefined, "no note unless the row gives one");
  assert.deepEqual(sb.speed, { land: 25 });
});

test("a row's own tongues, speeds, senses, traits and note reach the statblock, and only those", () => {
  const sb = generate(row({
    traits: ["humanoid", "amphibious"], languages: ["common", "thalassic"], speeds: { land: 20, swim: 25 },
    senses: [{ name: "low-light-vision" }], notes: "Athamaru, from PF2E's own data."
  }), { tables, archetypes });
  assert.deepEqual(sb.traits, ["humanoid", "amphibious"]);
  assert.deepEqual(sb.languages, ["common", "thalassic"]);
  assert.deepEqual(sb.speed, { land: 20, swim: 25 });
  assert.deepEqual(sb.perception.senses, [{ name: "low-light-vision" }]);
  assert.ok(Number.isInteger(sb.perception.proficiency.modifier), "the archetype's Perception is kept beside the sense");
  assert.equal(sb.notes, "Athamaru, from PF2E's own data.");
  assert.deepEqual(withPersonExtras({ speed: { land: 25 } }, {}).languages, ["common"]);
});

test("on the sf2e Actor: the swim Speed, the sense, the tongues and the note, where the sheet shows them", async () => {
  const sb = generate(row({ languages: ["common", "thalassic"], speeds: { land: 20, swim: 25 }, senses: [{ name: "low-light-vision" }], notes: "From PF2E." }), { tables, archetypes });
  const actor = await buildNpcActorData({ id: "probe", name: "Probe", role: "x", statblock: sb });
  assert.equal(actor.system.attributes.speed.value, 20);
  assert.deepEqual(actor.system.attributes.speed.otherSpeeds, [{ type: "swim", value: 25 }]);
  assert.deepEqual(actor.system.perception.senses, [{ type: "low-light-vision" }]);
  assert.deepEqual(actor.system.details.languages.value, ["common", "thalassic"]);
  assert.equal(actor.system.details.publicNotes, "From PF2E.");
});

test("REAL DATA: every person on the roster has a tongue on their sheet, and every extra names where it came from", () => {
  for (const person of roster.people) {
    if (person.reskin) continue; // a reskinned person's tongues are its Paizo base's (test/npc-person-reskin.test.mjs)
    const sb = generate(person, { tables, archetypes });
    assert.ok(sb.languages.length > 0, `${person.npcId} speaks something`);
    if (person.speeds || person.senses) assert.ok(/pf2e|sf2e/i.test(person.notes ?? ""), `${person.npcId}: a speed or sense from their people says where it came from`);
  }
});
