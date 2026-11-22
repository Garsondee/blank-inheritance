// Scenes made at the table (design/improvised-scenes.md; D120): the sheet becomes a real Book page that parses and
// shows like an authored one, kept as an immutable record, newest record of a page winning.
import { test } from "node:test";
import assert from "node:assert/strict";

import * as I from "../../module/blank-inheritance/scripts/core/book/improvise.mjs";
import { parsePage } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { bookView } from "../../module/blank-inheritance/scripts/core/book/view.mjs";
import { emptyBookState } from "../../module/blank-inheritance/scripts/core/book/state.mjs";

const at = "2027-02-08T21:14:03.120Z";
const sheet = {
  title: "The noodle cart",
  place: { kind: "building", buildingId: "604d0eb1dfcec01e", describe: "A restaurant, 120 m from The Paper Lantern (116 m²)." },
  cast: ["vetch"],
  newPeople: [{ name: "Old Lin", is: "keeps the cart" }, { name: "" }],
  read: "Steam rolls off a cart under a striped awning.\n\nA radio plays an old song.",
  checks: [{ skill: "Diplomacy", dc: 15, gets: "Old Lin says who else asked about the drains." }, { skill: "Perception", dc: 16, gets: "" }, { skill: "", dc: 15 }],
  notes: "They went after Shucks."
};

test("the sheet becomes a page in the Book's grammar that parses", () => {
  const id = I.improvSceneId(sheet.title, at);
  assert.equal(id, "improv-20270208-the-noodle-cart");
  const text = I.improvPageText(sheet, { id, madeAt: at });
  const page = parsePage(text, { file: `${id}.md` });
  assert.equal(page.id, id);
  assert.equal(page.title, "The noodle cart");
  assert.equal(page.where, "A restaurant, 120 m from The Paper Lantern (116 m²).");
  assert.deepEqual(page.cast, ["vetch", "old-lin"]);
  assert.equal(page.open.read.length, 2);
  assert.equal(page.levers.length, 2, "an empty check is dropped");
  assert.equal(page.levers[0].kind, "talk");
  assert.equal(page.levers[0].check.dc, 15);
  assert.equal(page.levers[1].kind, "look");
  assert.equal(page.levers[1].title, "Perception check");
  assert.equal(page.people[0].name, "Old Lin");
  assert.deepEqual(page.landings.map((l) => l.id), ["went-well", "went-badly"]);
  assert.equal(page.notes, "They went after Shucks.");
  assert.throws(() => I.improvPageText({ ...sheet, title: " " }, { id, madeAt: at }));
});

test("the least sheet still makes a page: a title, and the place left for later", () => {
  const id = I.improvSceneId("Up the hill!", at);
  const page = parsePage(I.improvPageText({ title: "Up the hill!" }, { id, madeAt: at }));
  assert.equal(page.where, "Somewhere not yet on the map: decide later.");
  assert.equal(page.levers.length, 0);
});

test("a record is immutable and checked; the newest record of a page wins; the episode shows in the Book", () => {
  const id = I.improvSceneId(sheet.title, at);
  const text = I.improvPageText(sheet, { id, madeAt: at });
  const first = I.makeImprovRecord({ sceneId: id, title: sheet.title, text, place: sheet.place, at, rand: "abc123" });
  assert.deepEqual(I.validateImprovRecord(first), []);
  assert.equal(I.improvIdFromFilename(I.improvFilename(first)), first.id);
  assert.equal(I.improvIdFromFilename("book-edit-c1e1-x-20270208T211403120-abc123.json"), null);
  const later = I.makeImprovRecord({ sceneId: id, title: sheet.title, text: text.replaceAll("Old Lin says", "Old Lin admits"), place: sheet.place, at: "2027-02-08T21:30:00.000Z", rand: "def456" });
  const tampered = { ...first, text: first.text + "x" };
  assert.ok(I.validateImprovRecord(tampered).some((p) => /hash/.test(p)));
  const other = I.makeImprovRecord({ sceneId: I.improvSceneId("Second", at), title: "Second", text: I.improvPageText({ title: "Second" }, { id: I.improvSceneId("Second", at), madeAt: at }), at: "2027-02-08T22:00:00.000Z", rand: "ghi789" });
  const book = I.improvEpisode([later, other, first, tampered], (t, o) => parsePage(t, o), { cast: [{ id: "vetch", name: "Section Officer Vetch", start: "indifferent" }] });
  assert.deepEqual(book.problems, []);
  assert.deepEqual(book.scenes.map((s) => s.id), [id, other.sceneId], "made first, shown first");
  assert.match(book.scenes[0].levers[0].gets, /admits/, "the newest record of the page");
  assert.equal(book.scenes[0].improv.place.buildingId, "604d0eb1dfcec01e");
  const view = bookView(book, { ...emptyBookState(), reading: id }, { now: Date.parse(at), partyNames: {} });
  assert.equal(view.scene.title, "The noodle cart");
  assert.equal(view.levers.length, 2);
  assert.ok(view.people.some((p) => p.name === "Old Lin"));
});

test("the session log line says what and where", () => {
  const r = I.makeImprovRecord({ sceneId: "improv-20270208-x", title: "The noodle cart", text: "x", place: sheet.place, at, rand: "abcd" });
  assert.equal(I.improvLogLine(r), "Improvised: The noodle cart, at a restaurant, 120 m from The Paper Lantern (116 m²).");
  assert.equal(I.improvLogLine({ ...r, place: { kind: "location", id: "the-paper-lantern", name: "The Paper Lantern" } }), "Improvised: The noodle cart, at The Paper Lantern.");
  assert.equal(I.improvLogLine({ ...r, place: { kind: "later" } }), "Improvised: The noodle cart, at a place to decide later.");
});
