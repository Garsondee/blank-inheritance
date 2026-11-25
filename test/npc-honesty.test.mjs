// Everybody can lie (Ingram, 2026-11-25; design/npc-agent.md): a "never lies" in our words on a person, or a dropped Deception,
// is shown as a warning by check:npc-agent and read against their story. Mr. Ibuki's Fey curse is literal, by her design (C83).
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { HONESTY_ALLOW, honestyPhrases, personHonesty, treeHonesty } from "../tools/npc-agent/honesty.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("the rule's phrases are caught, in their usual shapes", () => {
  for (const text of ["He never lies.", "Never lies, in her meaning.", "She does not lie.", "he doesn't lie", "a man who will not lie",
    "she would never lie", "No Deception (C102)", "he never once lies", "she cannot tell a lie", "uses the Lie action"]) {
    assert.ok(honestyPhrases(text).length > 0, text);
  }
});

test("honest words that are not the rule's phrases pass", () => {
  for (const text of ["very honest and careful", "keeps back what the Directorate will not say", "Deception +14",
    "a lie detector on the wall", "lies awake at night", "the town that lies below the hill", "the believer"]) {
    assert.deepEqual(honestyPhrases(text), [], text);
  }
});

test("a person's file and roster row are read, the Paizo creature kept under reskin is not, and a dropped Deception is caught", () => {
  const file = { id: "x", designNotes: "Talk only. Never lies.", reskin: { base: { system: { details: { publicNotes: "never lies" } } } } };
  const row = { npcId: "x", reskin: { from: "never lies", notes: { publicNotes: "<p>She does not lie.</p>" }, skills: { deception: null } }, note: "fine" };
  const where = personHonesty("x", file, row).map((f) => f.where);
  assert.ok(where.includes("data/npcs/x.json designNotes"));
  assert.ok(where.includes("npc-roster.json x reskin.notes.publicNotes"));
  assert.ok(where.includes("npc-roster.json x reskin.skills.deception"));
  assert.ok(!where.some((w) => w.includes("reskin.base") || w.endsWith(".from")), "Paizo's own words and the source id are not ours");
  assert.deepEqual(personHonesty("x", { designNotes: "careful" }, { reskin: { skills: { deception: 14 } } }), []);
});

test("quoted words are hers or a person's, and are allowed, as on the plot side (C103); its phrases are ours too", () => {
  assert.deepEqual(honestyPhrases('Her first note read "she never lies", and was corrected.'), []);
  assert.deepEqual(honestyPhrases("He says “I never lie” to every officer."), []);
  for (const text of ["she tells no lies", "he says anything false", "never: Lie."]) assert.ok(honestyPhrases(text).length > 0, text);
});

test("Mr. Ibuki may be written as unable to lie: his curse is literal, by Ingram's design (C83)", () => {
  assert.ok(HONESTY_ALLOW.has("ibuki"));
  assert.deepEqual(personHonesty("ibuki", { designNotes: "He cannot lie: a Fey's curse." }, { reskin: { skills: { deception: null } } }), []);
});

// The real data is no longer held to the phrase list: on 25 November Ingram approved making it a warning in check:npc-agent,
// since a phrase is caught but only the person's story says whether it is wrong. This only proves the scan still runs on it.
test("REAL DATA: the scan reads every person in data/npcs and the roster without failing", () => {
  const found = treeHonesty(root);
  assert.ok(Array.isArray(found));
  for (const f of found) assert.ok(f.id && f.where && f.text, JSON.stringify(f));
});
