// A scripted session through both episodes (tools/book/playthrough.mjs): every move names a real scene, lever, option
// and landing, and the choices made early come back later, with names, where the pages say they will.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readBook } from "../../tools/book/build.mjs";
import { playthrough } from "../../tools/book/playthrough.mjs";
import { bookView } from "../../module/blank-inheritance/scripts/core/book/view.mjs";

const { books } = await readBook();
const seats = ["Susumu", "Masaru", "Etsuko", "Ren", "Hiroshi", "Yumiko"].map((name, i) => ({ id: `u${i + 1}`, name }));
const at = (stop) => {
  const state = playthrough(books, seats, { until: stop });
  const ep = books.find((b) => b.scenes.some((s) => s.id === stop));
  return bookView(ep, state, { now: Date.now() });
};

test("the whole session plays through both episodes without a missing scene, lever, option or landing", () => {
  const end = playthrough(books, seats);
  assert.ok(Object.keys(end.flags).length >= 40);
  assert.equal(Object.values(end.landings).filter((l) => l.closed).length, 21);
});

test("in the drains, the day's choices sit on the cards they change, naming who made them", () => {
  const v = at("c1e1-flood-tunnel");
  const on = (id) => v.levers.find((l) => l.id === id).because;
  assert.deepEqual(on("power-the-line").map((b) => b.who), ["Susumu and Masaru"]);
  assert.ok(on("clear-the-jam").some((b) => b.who === "Masaru" && /ferry/.test(b.text)));
  assert.ok(on("the-top").some((b) => /Rand, Medical/.test(b.text)));
});

test("Episode Two opens on what Episode One left behind", () => {
  const v = at("c1e2-as-discussed");
  assert.ok(v.because.some((b) => /vial/.test(b.text) && b.who === "Susumu, Masaru, Ren and Hiroshi"));
  // A lie on Form 12-B stands and is never checked (D093): nothing in Episode Two reads it.
  assert.ok(!v.because.some((b) => /Form 12-B/.test(b.text)));
  assert.ok(v.because.some((b) => /Manako/.test(b.text) && b.who === "Susumu"));
});

test("at the hearing, choices from both episodes come back", () => {
  const v = at("c1e2-the-hearing");
  assert.ok(v.because.length + v.becauseOnCards >= 10);
  assert.ok(v.levers.find((l) => l.id === "make-your-case").because.some((b) => b.who === "Ren" && /find out/.test(b.text)));
});
