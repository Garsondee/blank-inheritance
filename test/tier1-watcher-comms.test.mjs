// The Watcher's side of the comms device (tools/live-play/comms.mjs): it answers players' messages to world
// characters, never a GM's, never its own or a GM's reply, and a ring never wakes it twice for one message.

import { test } from "node:test";
import assert from "node:assert/strict";
import { TYPING_RENEW_MS, commsRing, stillWaiting, wantsAnswer } from "../tools/live-play/comms.mjs";

const world = { id: "t1", kind: "world", contact: { name: "Nobu" } };

test("only a player's message in a world thread wants the Watcher's answer", () => {
  assert.equal(wantsAnswer({ id: "m1", from: { as: "player" } }, world), true);
  assert.equal(wantsAnswer({ id: "m1", from: { as: "character" } }, world), true, "a player writing in character");
  assert.equal(wantsAnswer({ id: "m2", from: { as: "character" }, by: "watcher" }, world), false, "its own reply");
  assert.equal(wantsAnswer({ id: "m3", from: { as: "character" }, by: "gm" }, world), false, "her reply as the character");
  assert.equal(wantsAnswer({ id: "m4", from: { as: "gm" } }, world), false, "her own word as GM");
  assert.equal(wantsAnswer({ id: "m5", from: { as: "player" } }, { ...world, kind: "players" }), false, "player to player: it reads, never answers");
  assert.equal(wantsAnswer({ id: "m6", from: { as: "player" } }, null), false);
});

test("one ring per message, named by thread and contact", () => {
  assert.deepEqual(commsRing({ id: "m1" }, world), { reason: "message: t1 Nobu", key: "comms:m1" });
});

test("a retry rings only while the thread still waits: not once a GM is replying, nor after it is answered", () => {
  assert.equal(stillWaiting([{ thread: "t1", state: "waiting" }], "t1"), true);
  assert.equal(stillWaiting([{ thread: { id: "t1" }, state: "waiting" }], "t1"), true);
  assert.equal(stillWaiting([{ thread: "t1", state: "replying" }], "t1"), false);
  assert.equal(stillWaiting([], "t1"), false, "answered, or settled by hand: out of the queue");
  assert.ok(TYPING_RENEW_MS < 90_000 && TYPING_RENEW_MS >= 30_000, "renewed well inside the 90 s mark");
});
