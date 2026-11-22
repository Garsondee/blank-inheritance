// Ingram, 2026-10-31: on the read-only copy the decision chips did nothing and there was nowhere to type her own answer. The copy cannot
// save, but it must still let her answer: chips fill a text box, and a Copy button makes a line to paste into the chat.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { ROOT } from "../../tools/story/lib.mjs";

const views = fs.readFileSync(path.join(ROOT, "tools/timeline/page/views.js"), "utf8");
const card = views.slice(views.indexOf("function decisionCard"), views.indexOf("// ---- Recent changes"));

test("a decision card always has a text box, and its chips are buttons that fill it, live or read-only", () => {
  assert.ok(card.includes('const answer = el("textarea", "ed-text");'), "the box is not only for the live page");
  assert.ok(card.includes('const b = el("button", "cand", c);'), "a chip is a real button in both modes");
  assert.ok(!card.includes("cand ro"), "no inert chips");
  assert.ok(!/if \(editing\) b\.addEventListener/.test(card), "the click is not gated on editing");
});

test("the read-only copy says it cannot save, and offers Copy my answer for Claude with the decision's id in the line", () => {
  assert.ok(views.includes("This is the read-only copy, so nothing here is saved."));
  assert.ok(card.includes("Copy my answer for Claude"));
  assert.ok(card.includes("My answer to ${d.id} (${d.entityTitle}): ${t}"));
  assert.ok(card.includes("navigator.clipboard.writeText"));
});

test("the live page keeps its Decide and Note for Claude buttons", () => {
  assert.ok(card.includes('"Decide"') && card.includes('"Note for Claude"') && card.includes("editing.answer"));
});
