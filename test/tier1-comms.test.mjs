// Tier 1 — the comms device's messages, pure (core/comms.mjs; phase 3b, 30 Nov 2026): the format and the queue agreed
// with the Watcher Live Play Agent (interface-agent/casio/PHASE-3-COMMS.md), Ingram's answers of 30 Nov (any time, the
// device and the session log only, nobody contactable until she says).

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  COMMS_TEXT_MAX, COMMS_TYPING_MS, EVERYONE_THREAD, afterMessage, cleanText, forPlayer, isTyping, logLine, newThread,
  pagerFeed, queueCounts, queueOf, recipientsFor, replyRefusal, settleThread, shownState, threadIdFor,
  FIRST_CONTACTS, seedContacts, linkContactActors
} from "../module/blank-inheritance/scripts/core/comms.mjs";

test("the first contacts, her word of 30 Nov (\"Nobu, crew chiefs first\"): Nobu and the six crew chiefs, by DEPTH.md's people ids", () => {
  assert.deepEqual(FIRST_CONTACTS.map((c) => c.personId), ["nobu", "gribble", "little-dragon", "tomo", "moss", "sachi", "marrow"]);
  assert.deepEqual(FIRST_CONTACTS.map((c) => c.name), ["Nobu", "Gribble", "Little Dragon", "Tomo", "Moss", "Sachi", "Chief Marrow"]);
});

test("the first contacts are offered once: each joins with its people id, one already there is not doubled, one removed stays removed", () => {
  const first = seedContacts([], []);
  assert.deepEqual(first.added.map((c) => c.id), FIRST_CONTACTS.map((c) => `c-${c.personId}`));
  assert.ok(first.added.every((c) => c.personId && c.actorId === null && c.img === null), "no actor yet: the people id is what the Watcher reads");
  assert.equal(first.seeded.length, 7);
  const removed = first.contacts.filter((c) => c.personId !== "tomo");
  const again = seedContacts(removed, first.seeded);
  assert.deepEqual([again.added.length, again.contacts.length], [0, 6], "Tomo, removed by the GM, is never put back");
  const dropped = [{ id: "c-x", name: "Nobu", personId: "nobu", actorId: "A9", img: null }];
  const seeded = seedContacts(dropped, []);
  assert.equal(seeded.contacts.filter((c) => c.personId === "nobu").length, 1, "Nobu dropped in by hand is not doubled");
  const withActor = seedContacts([], [], { actorFor: (p) => (p === "gribble" ? { id: "G1", img: "gribble.webp" } : null) });
  assert.deepEqual(withActor.added.find((c) => c.personId === "gribble"), { id: "c-gribble", name: "Gribble", personId: "gribble", actorId: "G1", img: "gribble.webp" });
});

test("a contact with no actor takes the one the world makes for them later, by its people id", () => {
  const { contacts } = seedContacts([], []);
  const later = linkContactActors(contacts, (p) => (p === "nobu" ? { id: "N1", img: "nobu.webp" } : null));
  assert.equal(later.changed, true);
  assert.deepEqual(later.contacts.find((c) => c.personId === "nobu"), { id: "c-nobu", name: "Nobu", personId: "nobu", actorId: "N1", img: "nobu.webp" });
  assert.equal(linkContactActors(later.contacts, () => ({ id: "Z", img: null })).contacts.find((c) => c.personId === "nobu").actorId, "N1", "an actor already linked stays");
  assert.equal(linkContactActors(contacts, () => null).changed, false);
});

const NOBU = { id: "c-nobu", actorId: "A1", personId: "nobu", name: "Nobu", img: null };
const world = () => newThread({ id: "w.c-nobu.uA", kind: "world", members: ["uA"], contact: NOBU, at: 1000 });
const msg = (over) => ({ id: "m", thread: "w.c-nobu.uA", at: 2000, voice: "in-character", text: "hello", replyTo: null, ...over });

test("a thread's id is the same every time for the same people, so the first message starts it and the rest join it", () => {
  assert.equal(threadIdFor({ kind: "everyone" }), EVERYONE_THREAD);
  assert.equal(threadIdFor({ kind: "world", contactId: "c-nobu", userIds: ["uA"] }), "w.c-nobu.uA");
  assert.equal(threadIdFor({ kind: "players", userIds: ["uB", "uA"] }), threadIdFor({ kind: "players", userIds: ["uA", "uB"] }));
  assert.equal(threadIdFor({ kind: "players", userIds: ["uA"] }), null, "a players thread needs two");
  assert.equal(threadIdFor({ kind: "world", userIds: ["uA"] }), null, "a world thread needs its contact");
  assert.equal(threadIdFor({ kind: "nonsense" }), null);
});

test("a message is plain trimmed text, never empty, at most 600 characters", () => {
  assert.deepEqual(cleanText("  hello   there \r\n friend  "), { ok: true, text: "hello there \n friend" });
  assert.deepEqual(cleanText("   "), { ok: false, reason: "empty" });
  assert.equal(cleanText("x".repeat(COMMS_TEXT_MAX)).ok, true);
  assert.deepEqual(cleanText("x".repeat(COMMS_TEXT_MAX + 1)), { ok: false, reason: "too-long" });
});

test("a world thread waits from a player's message until the character answers; a GM's own word answers nothing", () => {
  let t = world();
  assert.equal(t.state, "answered", "a new thread has nothing to answer");
  t = afterMessage(t, msg({ at: 2000, from: { userId: "uA", as: "player", name: "Player A" } }));
  assert.deepEqual([t.state, t.waitingSince], ["waiting", 2000]);
  t = afterMessage(t, msg({ at: 3000, from: { userId: "uA", as: "character", name: "Player A (character)" } }));
  assert.deepEqual([t.state, t.waitingSince], ["waiting", 2000], "still waiting since the first unanswered message");
  t = afterMessage(t, msg({ at: 3500, from: { userId: "gm", as: "gm", name: "GM" } }));
  assert.equal(t.state, "waiting", "the GM speaking as the GM answers nothing");
  t = afterMessage(t, msg({ at: 4000, from: { userId: "uW", as: "character", name: "Nobu", actorId: "A1" }, by: "watcher" }));
  assert.deepEqual([t.state, t.waitingSince, t.lastAnsweredBy, t.lastAt], ["answered", null, "watcher", 4000]);
  const everyone = afterMessage(newThread({ id: EVERYONE_THREAD, kind: "everyone", at: 1 }), msg({ at: 5, from: { as: "player" } }));
  assert.deepEqual([everyone.state, everyone.lastAt], [null, 5], "only world threads have a queue state");
});

test("typing marks a waiting thread as replying until it runs out, 90 seconds of the server's time", () => {
  const t = { ...world(), state: "waiting" };
  const typing = { userId: "gm", by: "gm", until: 10_000 + COMMS_TYPING_MS };
  assert.equal(isTyping(typing, 10_000), true);
  assert.equal(shownState(t, typing, 10_000), "replying");
  assert.equal(shownState(t, typing, 10_000 + COMMS_TYPING_MS + 1), "waiting", "a dropped draft never leaves it stuck");
  assert.equal(shownState({ ...t, state: "answered" }, typing, 10_000), "answered");
});

test("the keeper refuses a character's reply: not a world thread, too long, already answered, or a GM typing first", () => {
  const waiting = { ...world(), state: "waiting" };
  assert.equal(replyRefusal(newThread({ id: "p.a.b", kind: "players", members: ["a", "b"], at: 1 }), { text: "hi", by: "watcher", now: 1 }), "not-world");
  assert.equal(replyRefusal(null, { text: "hi", now: 1 }), "not-world");
  assert.equal(replyRefusal(waiting, { text: "x".repeat(COMMS_TEXT_MAX + 1), by: "watcher", now: 1 }), "too-long");
  assert.equal(replyRefusal({ ...waiting, state: "answered" }, { text: "hi", by: "watcher", now: 1 }), "answered");
  assert.equal(replyRefusal(waiting, { text: "hi", by: "watcher", typing: { by: "gm", until: 100 }, now: 50 }), "gm-replying");
  assert.equal(replyRefusal(waiting, { text: "hi", by: "watcher", typing: { by: "gm", until: 100 }, now: 150 }), null, "a GM's mark that ran out stops nobody");
  assert.equal(replyRefusal(waiting, { text: "hi", by: "gm", typing: { by: "gm", until: 100 }, now: 50 }), null, "the GM is never refused for their own typing");
});

test("a GM writing as the character is never refused for the thread's state: a follow-up after an answer, or the first word", () => {
  const answered = { ...world(), state: "answered" };
  assert.equal(replyRefusal(answered, { text: "It's ready.", by: "gm", now: 1 }), null, "Ingram may follow up after the Watcher answered");
  assert.equal(replyRefusal(world(), { text: "Come by the hangar.", by: "gm", now: 1 }), null, "or have the character write first");
  assert.equal(replyRefusal(answered, { text: "hi", by: "watcher", now: 1 }), "answered", "the Watcher still never answers twice");
  assert.equal(replyRefusal(answered, { text: "", by: "gm", now: 1 }), "empty");
  assert.equal(replyRefusal({ ...answered, kind: "players" }, { text: "hi", by: "gm", now: 1 }), "not-world");
});

test("the GM settles a world thread by hand: answered leaves the Watcher's queue, waiting puts it back", () => {
  const waiting = { ...world(), state: "waiting", waitingSince: 2000 };
  assert.deepEqual(
    (({ state, waitingSince, lastAnsweredBy }) => ({ state, waitingSince, lastAnsweredBy }))(settleThread(waiting, "answered", { at: 9000 })),
    { state: "answered", waitingSince: null, lastAnsweredBy: "gm" }
  );
  const back = settleThread({ ...world(), state: "answered" }, "waiting", { at: 9000 });
  assert.deepEqual([back.state, back.waitingSince], ["waiting", 9000], "handed back, it waits from now");
  assert.equal(settleThread(waiting, "waiting", { at: 9000 }).waitingSince, 2000, "already waiting keeps its place in the queue");
  assert.equal(queueOf({ [back.id]: back }).length, 1);
  assert.equal(queueOf({ [waiting.id]: settleThread(waiting, "answered", { at: 9000 }) }).length, 0);
  assert.equal(settleThread({ ...world(), kind: "players" }, "answered", { at: 1 }), null, "only world threads have a queue");
  assert.equal(settleThread(waiting, "replying", { at: 1 }), null, "replying is a typing mark, never set by hand");
  assert.equal(settleThread(null, "answered", { at: 1 }), null);
});

test("a player's copy of a character's reply carries only the character's name; the GM's copy keeps who typed it", () => {
  const reply = msg({ from: { userId: "uW", as: "character", name: "Nobu", actorId: "A1" }, by: "watcher" });
  const seen = forPlayer(reply);
  assert.deepEqual(seen.from, { as: "character", name: "Nobu", actorId: "A1" });
  assert.equal("by" in seen, false);
  assert.equal(reply.by, "watcher", "the GM's copy is untouched");
  const own = msg({ from: { userId: "uA", as: "player", name: "Player A" } });
  assert.equal(forPlayer(own), own, "a player's own words are carried as they are");
});

test("a thread's messages go to its members and every GM; the everyone thread to every player", () => {
  assert.deepEqual(recipientsFor(world(), ["gm", "uW"]).sort(), ["gm", "uA", "uW"]);
  assert.deepEqual(recipientsFor(newThread({ id: EVERYONE_THREAD, kind: "everyone", at: 1 }), ["gm"], ["uA", "uB"]).sort(), ["gm", "uA", "uB"]);
});

test("the Watcher's queue: waiting world threads, oldest first, each with its last ten messages; the GM's three counts", () => {
  const a = { ...world(), id: "w.a", state: "waiting", waitingSince: 300 };
  const b = { ...world(), id: "w.b", state: "waiting", waitingSince: 100 };
  const c = { ...world(), id: "w.c", state: "answered" };
  const messages = { "w.b": Array.from({ length: 14 }, (_, i) => msg({ id: `m${i}`, at: i })) };
  const q = queueOf({ a, b, c }, messages, { typing: { "w.a": { by: "watcher", until: 999 } }, now: 500 });
  assert.deepEqual(q.map((x) => x.thread), ["w.b", "w.a"]);
  assert.equal(q[0].messages.length, 10);
  assert.equal(q[0].messages.at(-1).id, "m13");
  assert.equal(q[1].state, "replying");
  assert.deepEqual(queueCounts({ a, b, c }, { typing: { "w.a": { until: 999 } }, now: 500 }), { waiting: 1, replying: 1, answered: 1 });
});

test("the pager: the latest message someone else wrote, and how many threads have something new; the GM's count is the queue", () => {
  const t1 = { ...world(), id: "t1" };
  const t2 = { ...newThread({ id: EVERYONE_THREAD, kind: "everyone", at: 1 }) };
  const messages = {
    t1: [msg({ at: 10, from: { userId: "uA", name: "Player A" } }), msg({ at: 20, text: "your order is ready", from: { userId: "uW", name: "Nobu" } })],
    [EVERYONE_THREAD]: [msg({ at: 15, text: "where is everyone", from: { userId: "uB", name: "Player B" } })]
  };
  const feed = pagerFeed({ t1, [EVERYONE_THREAD]: t2 }, messages, { userId: "uA", seen: { [EVERYONE_THREAD]: 15 } });
  assert.deepEqual(feed, { latest: { from: "Nobu", text: "your order is ready" }, count: 1 });
  assert.deepEqual(pagerFeed({}, {}, { userId: "uA" }), { latest: null, count: 0 });
  const gmFeed = pagerFeed({ t1: { ...t1, state: "waiting", waitingSince: 10 } }, messages, { userId: "gm", gm: true, now: 30 });
  assert.equal(gmFeed.count, 1, "the GM's count is what waits");
});

test("the session log's line: tagged comms, who to whom, the voice, and who typed a character's reply", () => {
  const line = logLine(msg({ text: "your order is ready", from: { name: "Nobu", as: "character" }, by: "watcher", voice: "in-character" }), world(), { toName: "Player A" });
  assert.equal(line, "comms: Nobu to Player A (in character, by the Watcher): your order is ready");
  assert.equal(logLine(msg({ text: "hi all", from: { name: "Player B" }, voice: "as-myself" }), newThread({ id: EVERYONE_THREAD, kind: "everyone", at: 1 })), "comms: Player B to everyone (as themselves): hi all");
});
