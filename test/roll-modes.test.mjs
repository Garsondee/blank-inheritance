// How a roll is asked (core/check-console.mjs#ROLL_MODES; foundry/ask-picker.mjs). Her word, 2026-11-30: "When I ask for a
// roll I should have the option of asking one player, multiple or all of them. Sometimes I want to setup a roll for anyone
// to be able to do, sometimes I'm specifically asking specific people to roll something now."

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ROLL_MODES, TAKERS, isOpenRoll, mayRoll, newSession, opensWindow, recordRoll, takenBy } from "../module/blank-inheritance/scripts/core/check-console.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (...p) => readFileSync(path.join(here, "..", "module", "blank-inheritance", ...p), "utf8");
const base = { id: "c", skills: ["society"], dc: 15 };

test("two ways to ask: now, of the players picked; or open to anyone, the first or each", () => {
  assert.deepEqual(ROLL_MODES, ["now", "open"]);
  assert.deepEqual(TAKERS, ["first", "each"]);
  const now = newSession({ ...base, asked: ["a"] });
  assert.equal(now.mode, "now");
  assert.equal(now.takers, undefined);
  const open = newSession({ ...base, mode: "open", takers: "each" });
  assert.equal(isOpenRoll(open), true);
  assert.equal(open.takers, "each");
  assert.equal(newSession({ ...base, mode: "nonsense" }).mode, "now");
  assert.equal(isOpenRoll({ id: "old" }), false, "a check from before the modes is a roll asked now");
});

test("asked now: only those picked may roll, and only their windows open", () => {
  const s = newSession({ ...base, asked: ["a", "b"] });
  assert.equal(mayRoll(s, "a"), true);
  assert.equal(mayRoll(s, "c"), false);
  assert.equal(opensWindow(s, "a"), true);
  assert.equal(opensWindow(s, "c"), false);
  const rolled = recordRoll(s, { userId: "a", degree: "success", at: 1 });
  assert.equal(mayRoll(rolled, "a"), false, "one roll each");
});

test("open to the first: anyone may take it until someone has, and a second roll is not the check's", () => {
  let s = newSession({ ...base, mode: "open", takers: "first" });
  assert.equal(opensWindow(s, "a"), false, "no window pops up for an open roll");
  assert.equal(mayRoll(s, "a"), true);
  assert.equal(mayRoll(s, "z"), true);
  s = recordRoll(s, { userId: "b", degree: "success", at: 1 });
  assert.equal(takenBy(s), "b");
  assert.equal(mayRoll(s, "a"), false);
  const again = recordRoll(s, { userId: "a", degree: "failure", at: 2 });
  assert.equal(again, s, "a second player's roll after it is refused");
  assert.deepEqual(Object.keys(recordRoll(s, { userId: "a", degree: "failure", via: "gm", at: 3 }).rolls).sort(), ["a", "b"], "the GM's own hand still goes in");
});

test("open to each: anyone may take it, once each", () => {
  let s = newSession({ ...base, mode: "open", takers: "each" });
  s = recordRoll(s, { userId: "a", degree: "success", at: 1 });
  s = recordRoll(s, { userId: "b", degree: "crit", at: 2 });
  assert.equal(takenBy(s), null);
  assert.equal(mayRoll(s, "c"), true);
  assert.equal(mayRoll(s, "a"), false);
});

test("the chooser's words are all in lang/en.json, and the three doors use it", () => {
  const lang = JSON.parse(read("lang", "en.json")).BLANKINHERITANCE;
  for (const k of ["Title", "Now", "NowHint", "Open", "OpenHint", "All", "InScene", "None", "First", "Each", "Ask", "NoPlayers"]) assert.equal(typeof lang.AskPicker[k], "string", k);
  for (const k of ["AskedOfYou", "OpenRoll", "FirstToRoll", "EachWhoWants", "TakenByShort", "Taken", "TakenBy", "ChipOpen", "ChipRoll", "ChipRolled"]) assert.equal(typeof lang.CheckConsole[k], "string", k);
  const book = read("scripts", "foundry", "book.mjs");
  assert.equal((book.match(/await askHow\(event,/g) ?? []).length, 2, "the Book's Ask for the roll and a person's DC");
  const console_ = read("scripts", "foundry", "check-console.mjs");
  assert.ok(console_.includes("const ask = await pickAsk({ title: wayLabel(slug) });"), "the palette's and the director bar's ask (askForWay)");
  assert.ok(console_.includes("if (!game.user?.isGM && !mayRoll(session, game.user?.id)) {"), "a player's roll is refused when it is not theirs to make");
  assert.ok(console_.includes("drawOpenRollChip(session);"), "an open roll stands as a chip on players' screens");
});

test("the player window's roll key follows the same rule, so an open roll, which asks nobody, can be taken from it", () => {
  const src = read("scripts", "foundry", "check-console.mjs");
  const from = src.indexOf("static async #onRoll(event, target) {");
  const onRoll = src.slice(from, src.indexOf("_onClose(options)", from));
  assert.ok(from > 0 && onRoll.length > 50, "the handler is found");
  assert.ok(onRoll.includes("if (!mayRoll(session, game.user.id)) return;"));
  assert.ok(!onRoll.includes("session.asked.includes(game.user.id)"), "found in the rig, 2026-11-30: the key did nothing on an open roll");
});
