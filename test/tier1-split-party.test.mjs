// Tier 1: a split party is asked only where it is (the UI/UX audit of 2026-11-29, §2.4; her go the same day). On the Road
// In pages the six take different roads, and the players on another road got the check and the question too. The Book
// knows who is in the live scene (its state's `here`); the check and the question now carry it.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { openPrompt, applyPromptPick, promptAsks, askedRoster, promptTally } from "../module/blank-inheritance/scripts/core/choice-prompt.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (...p) => readFileSync(path.join(here, "..", "module", "blank-inheritance", "scripts", ...p), "utf8");
const choice = { label: "Which way?", options: [{ id: "left", label: "Left" }, { id: "right", label: "Right" }] };
const roster = [{ userId: "a", name: "A" }, { userId: "b", name: "B" }, { userId: "c", name: "C" }];

test("a question put to some of the party waits on them alone, and refuses a pick from anyone else", () => {
  const p = openPrompt({ id: "q", choicePoint: choice, asked: ["a", "b"] });
  assert.deepEqual(p.asked, ["a", "b"]);
  assert.equal(promptAsks(p, "a"), true);
  assert.equal(promptAsks(p, "c"), false);
  assert.deepEqual(askedRoster(p, roster).map((m) => m.userId), ["a", "b"]);
  assert.deepEqual(applyPromptPick(p, { userId: "c", optionId: "left" }), { ok: false, reason: "not-asked" });
  assert.equal(applyPromptPick(p, { userId: "a", optionId: "left" }).ok, true);
  assert.equal(promptTally(p, askedRoster(p, roster)).rows.length, 2);
});

test("a question with no one named is everyone's, as before", () => {
  for (const asked of [null, [], undefined]) {
    const p = openPrompt({ id: "q", choicePoint: choice, asked });
    assert.equal(p.asked, null);
    assert.equal(promptAsks(p, "c"), true);
    assert.equal(askedRoster(p, roster).length, 3);
  }
});

test("the Book puts its checks and questions to the players in the live scene", () => {
  const book = read("foundry", "book.mjs");
  const ask = book.slice(book.indexOf("static async #onAskPlayers"), book.indexOf("static async #onCloseQuestion"));
  assert.ok(ask.includes("asked: bookState().here ?? null"), "the question");
  // a check: the chooser (foundry/ask-picker.mjs), in scene by default when the party is split (2026-11-30)
  const roll = book.slice(book.indexOf("static async #onAskRoll"), book.indexOf("static async #onMarkResult"));
  assert.ok(roll.includes("asked: ask.asked,") && book.includes("const here = bookState().here ?? null;") && book.includes("return event?.shiftKey ? plain(here) : pickAsk({ here, title });"), "the check");
  const console_ = read("foundry", "check-console.mjs");
  assert.ok(console_.includes('asked: spec.mode === "open" ? [] : Array.isArray(spec.asked) && spec.asked.length ? spec.asked : checkRoster(),'), "the console takes it, else everyone; an open roll asks nobody");
  assert.ok(console_.includes("if (!opensWindow(session, game.user?.id)) {"), "a player not asked gets no window");
  const prompt = read("foundry", "choice-prompt.mjs");
  assert.ok(prompt.includes("if (!promptAsks(prompt, game.user?.id)) return;"), "a player not asked gets no question window");
  assert.ok(prompt.includes(".filter((u) => promptAsks(prompt, u.id))"), "the question waits on those it is put to");
});
