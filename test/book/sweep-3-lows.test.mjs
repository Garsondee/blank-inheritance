// The third sweep's lows on the live Book pages (reviews/depth-sweep-3-documents.md, "The live Book pages"):
// what the GM needs, not a card or an agent; Pell speaks for the landlord; the count is exact; Mordant is not rolled to talk.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readBook } from "../../tools/book/build.mjs";

const { books } = await readBook();
const scene = (id) => books.flatMap((b) => b.scenes).find((s) => s.id === id);
const person = (id) => books.flatMap((b) => b.cast ?? []).find((p) => p.id === id);
const all = (x) => JSON.stringify(x);

test("Episode 0 says whether the terminal gives the ten backgrounds yet, and names no card or agent", () => {
  const e0 = all(scene("e0-the-induction"));
  assert.match(e0, /The terminal does not yet give the ten backgrounds below as working sf2e items/);
  assert.doesNotMatch(e0, /bi-a67\.9\.1|NPC Agent/);
});

test("cast: Mr. Pell is the face of the landlord's business, not the six's landlord; the knight has no stray pronoun", () => {
  const cast = all(books.flatMap((b) => b.cast ?? []));
  assert.match(cast, /later the face of the landlord's business/);
  assert.doesNotMatch(cast, /the six's landlord/);
  assert.doesNotMatch(all(person("seasick-knight")), /ferry, she,/, "no stray pronoun (the entry is Dame Ottoline's since D186)");
});

test("Dawn: the count is the counted bells, nineteen at most, and the rhyme's twenty is the day every bell rings", () => {
  const dawn = all(scene("b1c1e1s1-dawn"));
  assert.match(dawn, /the Dawnflower is recorded and not counted, so the count runs to nineteen/);
  assert.doesNotMatch(dawn, /how many of the twenty bells/);
});

test("Intake Medicals: nothing is rolled to make him talk, beside the rolled Known by", () => {
  const s3 = scene("b1c1e1s3-intake-medicals");
  assert.match(s3.point, /Nothing is rolled to make him talk/);
  assert.doesNotMatch(all(s3), /Nothing is rolled: the levers/);
  const known = s3.levers.find((l) => l.id === "known-by").check;
  assert.deepEqual([known.label, known.dc], ["Medicine or Society", 13], "the Known by is still rolled");
});

test("the tram: beside a recruit is only another recruit, the four are felt, and nobody says why the stop is empty", () => {
  const tram = scene("b1c1e1s2-tram");
  assert.ok(tram.open.say.includes("You may ask one question of whoever is beside you."), "the spoken line stays");
  assert.match(all(tram), /Whoever is beside a recruit, for the one question, is another recruit on the tram, if any: nobody else on it is a card, and nobody on it says why the stop is empty/);
  assert.match(all(tram), /The four who have not slept are felt, not cards/);
  assert.deepEqual(tram.cast ?? [], [], "no new person on the tram");
});
