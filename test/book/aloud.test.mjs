// What the GM reads aloud (story/READ-ALOUD.md; Ingram, 2026-11-24): the listing of every spoken line that the read-aloud
// pass reads by ear. Only the code is tested here. The style rules and their run over the whole Book were removed on
// 28 November 2026 (C155), since prose is judged by reading.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spokenLines } from "../../tools/book/aloud.mjs";

const page = (id, extra) => ({ id, title: id, levers: [], landings: [], ...extra });
const bookOf = (...scenes) => [{ episode: { id: "x" }, cast: [], scenes }];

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

test("each line keeps its page and where on it, a lever's read-aloud and the closing included, in play order", () => {
  const lines = spokenLines(
    bookOf(
      page("one", { open: { read: [{ paragraphs: ["First.", "Second."] }] }, levers: [{ id: "look", read: [{ paragraphs: ["A card's own."] }] }] }),
      page("two", { closing: { read: ["The end of the night."] }, landings: [{ id: "out", told: "" }] })
    )
  );
  assert.deepEqual(
    lines.map((l) => `${l.page} · ${l.where} · ${l.text}`),
    ["one · read-aloud · First.", "one · read-aloud · Second.", "one · look: read-aloud · A card's own.", "two · closing read-aloud · The end of the night."]
  );
  assert.deepEqual(spokenLines(undefined), [], "no Book, no lines");
});
