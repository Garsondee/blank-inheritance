// Tier 1: a Luck Throw on the record (core/luck-record.mjs). The UI/UX audit of 2026-11-29 (§2.1): the wheel's result went
// nowhere but a chat card; her go the same day. Pure, with a look at the bridge that writes it.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { luckLine, LUCK_RATING_WORDS } from "../module/blank-inheritance/scripts/core/luck-record.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

test("a landed wheel is one plain line: who, what they asked, the rating and the outcome", () => {
  assert.equal(
    luckLine({ id: "w1", name: "Aiko", ask: "Can I jump onto the moving tram?", outcome: { id: "o", rating: "yes-but", text: "It costs you something." } }),
    "Luck Throw for Aiko: “Can I jump onto the moving tram?” Yes, but: It costs you something."
  );
  assert.equal(luckLine({ name: "Ren", ask: "", outcome: { rating: "jackpot", text: "Yes, and more." } }), "Luck Throw for Ren: Jackpot: Yes, and more.");
  assert.equal(luckLine({ name: "  ", outcome: { rating: "odd", text: "Something." } }), "Luck Throw for a player: Something.");
  assert.equal(luckLine({ name: "Ren", outcome: null }), null, "nothing to say, no line");
  assert.equal(luckLine(null), null);
});

test("every rating the wheel has is said in words", async () => {
  const { RATINGS } = await import("../module/stagecraft/scripts/core/luck.mjs");
  for (const r of RATINGS) assert.ok(LUCK_RATING_WORDS[r], r);
});

test("the bridge keeps each landed wheel once, from the acting GM's screen alone, in the log and on the live page", () => {
  const src = readFileSync(path.join(here, "../module/blank-inheritance/scripts/foundry/stagecraft-bridge.mjs"), "utf8");
  const hook = src.slice(src.indexOf('Hooks.on("stagecraft.luckThrow"'), src.indexOf("async function keepLuckThrow"));
  assert.match(hook, /if \(!game\.users\?\.activeGM\?\.isSelf \|\| !detail\?\.id \|\| luckKept\.has\(detail\.id\)\) return;/);
  const keep = src.slice(src.indexOf("async function keepLuckThrow"), src.indexOf("// The scene's authored moments"));
  assert.ok(keep.includes("recordLogEntry({ text,"), "the session log");
  assert.ok(keep.includes("recordEvent(s, { at: Date.now(), scene, text })"), "the live page's record");
});

test("the Book's Main tab has the Luck Throw key, shown only when Stagecraft's wheel is there", () => {
  const hbs = readFileSync(path.join(here, "../module/blank-inheritance/templates/book/book.hbs"), "utf8");
  assert.match(hbs, /\{\{#if luck\}\}[\s\S]*?data-action="luckThrow"/);
  const book = readFileSync(path.join(here, "../module/blank-inheritance/scripts/foundry/book.mjs"), "utf8");
  assert.ok(book.includes("luckThrow: GMBook.#onLuckThrow,"));
  assert.ok(book.includes('luck: (await import("./stagecraft-bridge.mjs")).luckAvailable(),'), "asked through the bridge (rule 3)");
  const bridge = readFileSync(path.join(here, "../module/blank-inheritance/scripts/foundry/stagecraft-bridge.mjs"), "utf8");
  assert.ok(bridge.includes('return typeof game.modules.get(NS)?.api?.luck?.choose === "function";'));
});

test("the adventure's mixer, built when a screen's sound unlocks, starts hushed if a Luck Throw's hush is standing", () => {
  const src = readFileSync(path.join(here, "../module/blank-inheritance/scripts/foundry/audio-engine.mjs"), "utf8");
  const install = src.slice(src.indexOf("export async function installAudioEngine"), src.indexOf("export function isEngineInstalled"));
  assert.match(install, /applyMix\(currentMix\(\)\);[\s\S]*?if \(hushed\) hushEngine\(true, 0\.05\);/);
});
