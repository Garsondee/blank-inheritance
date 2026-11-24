// What the GM reads aloud (reviews/plot-2.0/READ-ALOUD.md; Ingram, 2026-11-24): the faults a machine can hear, and the
// whole Book held to them, so that a new page that breaks a rule fails the suite. Each regression case is a line the first
// pass found and mended.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readBook } from "../../tools/book/build.mjs";
import { aloudFindings, sentences, spokenLines, words } from "../../tools/book/aloud.mjs";

const page = (id, extra) => ({ id, title: id, levers: [], landings: [], ...extra });
const bookOf = (...scenes) => [{ episode: { id: "x" }, cast: [], scenes }];
const rules = (books) => aloudFindings(books).map((f) => f.rule);

test("every line the GM speaks is listed: read-aloud, Then say, questions, options, first lines, told lines", () => {
  const lines = spokenLines(
    bookOf(
      page("a", {
        open: { read: ["The ferry *clears* the breakwater."], say: ["Ask one question."] },
        levers: [{ id: "q", ask: "What do you ask?", options: [{ label: "Yes", blurb: "You say yes." }] }],
        people: [{ id: "saba", opens: "That one is the Dreamer." }],
        landings: [{ id: "in", told: "The ferry comes in." }]
      })
    )
  );
  assert.deepEqual(
    lines.map((l) => l.text),
    ["The ferry clears the breakwater.", "Ask one question.", "What do you ask?", "Yes", "You say yes.", "That one is the Dreamer.", "The ferry comes in."]
  );
});

test("sentences split where a listener hears them end, and words are counted as said", () => {
  assert.deepEqual(sentences("It is warm. Nothing else remains. One: somebody's bad day."), ["It is warm.", "Nothing else remains.", "One: somebody's bad day."]);
  assert.equal(words("The porters cheer him by name: O-ka-be!"), 7);
});

test("the seam: a page that opens on the line the last one ended on is said twice (the first pass: the close, the roads)", () => {
  const before = bookOf(page("night", { landings: [{ id: "on", told: "Then the mind's eye goes looking for somebody." }] }), page("close", { open: { read: ["Then the mind's eye goes looking for somebody, and it finds you."] } }));
  assert.deepEqual(rules(before), ["seam"]);
  const morning = bookOf(page("close", { landings: [{ id: "found", told: "Then it is morning." }] }), page("roads", { open: { read: ["It is morning. Each of you comes in by one of five roads."] } }));
  assert.deepEqual(rules(morning), ["seam"]);
  const after = bookOf(page("close", { landings: [{ id: "found", told: "Then it is morning." }] }), page("roads", { open: { read: ["Each of you comes into Kurose this morning by one of five roads."] } }));
  assert.deepEqual(rules(after), []);
});

test("a bracket cannot be read aloud, and a dash is a stumble (the first pass: the page for the players)", () => {
  assert.deepEqual(rules(bookOf(page("p", { open: { read: ["Your recruit is away for a reason in the story (another duty, or Medical)."] } }))), ["bracket"]);
  assert.deepEqual(rules(bookOf(page("p", { open: { read: ["The bell rings — once."] } }))), ["dash"]);
  assert.deepEqual(rules(bookOf(page("p", { open: { read: ["A one-armed statue, twice the size of life."] } }))), [], "a hyphen in a word is no dash");
});

test("a sentence too long for one breath is found, and a list after a colon is given more room", () => {
  const stack = "In the harbour square children on their way home from cram school rub the toe of a bronze gnoll in a long coat twice the size of life for luck in tomorrow's examination and it shines and the pigeons lift.";
  assert.deepEqual(rules(bookOf(page("p", { open: { read: [stack] } }))), ["long"]);
  const list = "Each of you comes into Kurose this morning by one of five roads: the ferry across the bay, a lorry down the hill road, the tram, the train, or from home.";
  assert.deepEqual(rules(bookOf(page("p", { open: { read: [list] } }))), []);
});

test("a model's stock phrases are found where the GM would say them", () => {
  assert.deepEqual(rules(bookOf(page("p", { open: { read: ["The square is a tapestry of noise."] } }))), ["stock"]);
  assert.deepEqual(rules(bookOf(page("p", { open: { read: ["It isn't a statue, it's a promise."] } }))), ["stock"]);
  assert.deepEqual(rules(bookOf(page("p", { open: { read: ["She says one word and a number."] } }))), []);
});

test("the whole Book, as built, passes: a new page that breaks a rule fails here", async () => {
  const { books } = await readBook();
  const found = aloudFindings(books);
  assert.deepEqual(found.map((f) => `${f.page} · ${f.where} · ${f.rule}: ${f.text}`), []);
  assert.ok(spokenLines(books).length > 100, "the Book has its spoken lines");
});
