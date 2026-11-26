// "Where does X live?"
import { test } from "node:test";
import assert from "node:assert/strict";

import { findIn } from "../../tools/launch-control/core/find.mjs";

const data = {
  scenes: [{ id: "episode-c1e1--assembly", title: "Assembly", state: "awaiting-read" }],
  entities: [{ id: "rupiah", title: "Rupiah", kind: "person" }, { id: "kurose-harbour", title: "Kurose Harbour", kind: "place" }],
  facts: [{ id: "rupiah.at-assembly", entity: "rupiah", text: "Rupiah stands on the platform at Assembly, high admin, watching." }, { id: "shucks.hand", entity: "shucks", text: "His right hand is somewhere in the city." }],
  questions: [{ id: "whats-under-the-tarp", title: "What's under the tarp in Hangar Four?" }],
  ideas: [{ id: "idea--rupiahs-nemesis", text: "A pitch from the old campaign, never played: Rupiah's nemesis." }],
  cards: [{ id: "bi-bm3.12", title: "Episode One: Assembly", status: "open" }],
};

test("an exact id comes first, then titles, then text, and each hit says what it is and where it lives", () => {
  const hits = findIn("rupiah", data);
  assert.equal(hits[0].id, "rupiah");
  assert.equal(hits[0].kind, "person");
  assert.equal(hits[0].file, "canon/world/rupiah.md");
  assert.deepEqual(hits[0].home, { type: "canon", id: "rupiah" });
  assert.ok(hits.some((h) => h.id === "rupiah.at-assembly" && h.file === "canon/world/rupiah.md"));
  assert.ok(hits.some((h) => h.kind === "idea"));
});

test("a scene is found by its title and points at its file; a card points at the card", () => {
  const hits = findIn("assembly", data);
  assert.equal(hits[0].kind, "scene");
  assert.equal(hits[0].file, "canon/scenes/episode-c1e1--assembly.json");
  assert.ok(hits.some((h) => h.kind === "card" && h.home.type === "card"));
});

test("every word has to match, anywhere in the id, the title or the text", () => {
  assert.deepEqual(findIn("under tarp", data).map((h) => h.id), ["whats-under-the-tarp"]);
  assert.deepEqual(findIn("right hand", data).map((h) => h.id), ["shucks.hand"]);
  assert.deepEqual(findIn("zzzz", data), []);
  assert.deepEqual(findIn("a", data), []);
  assert.deepEqual(findIn("   ", data), []);
});

test("the list is capped", () => {
  const many = { facts: Array.from({ length: 100 }, (_, i) => ({ id: `x.f${i}`, entity: "x", text: "common words here" })) };
  assert.equal(findIn("common", many, { limit: 10 }).length, 10);
});
