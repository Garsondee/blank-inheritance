/**
 * The comms device's messages: pure logic (phase 3b of the deck's 1980s build, 30 Nov 2026). foundry/comms.mjs keeps
 * and carries them; this decides what a thread is, what state it is in, what the keeper refuses, what the Watcher's
 * queue holds, what a player's copy may say, and what the pager shows.
 *
 * Agreed with the Watcher Live Play Agent (interface-agent/casio/PHASE-3-COMMS.md, the notes folder) and settled by
 * Ingram's answers of 30 Nov: messages go any time and wait for a GM; they stay in the device and the session log, never
 * the chat; nobody in the world can be messaged until she says (the contacts list). Threads are of three kinds:
 *   world:    players and a character in the world, whom the GM or the Watcher answers, under the character's name;
 *   players:  player to player (the GM sees it; the Watcher reads it and never answers in it);
 *   everyone: the whole table.
 */

export const COMMS_KINDS = Object.freeze(["world", "players", "everyone"]);
export const COMMS_VOICES = Object.freeze(["in-character", "as-myself"]);
/** A message's length, at most (plain text, never HTML). */
export const COMMS_TEXT_MAX = 600;
/** A "replying" mark lasts this long in the server's time unless renewed, so a dropped draft never sticks. */
export const COMMS_TYPING_MS = 90_000;
/** The everyone thread's id: there is one. */
export const EVERYONE_THREAD = "everyone";

/**
 * The first people who can be messaged: Ingram's word of 30 Nov 2026, "Nobu, crew chiefs first", so players can ask
 * their quartermaster and their machine's crew chief for new equipment or a changed Frame. Names and people ids are
 * DEPTH.md's (the ledger's cards): Nobu, the quartermaster; the crew chiefs, one to each pilot, "Gribble, Little Dragon,
 * Tomo, Moss and Sachi, with Chief Marrow for whoever was made to wait" (Book One, Episode One, the machine shop). The
 * people id is what the Watcher reads (plot.mjs brief) before it answers as them.
 */
export const FIRST_CONTACTS = Object.freeze([
  Object.freeze({ personId: "nobu", name: "Nobu" }),
  Object.freeze({ personId: "gribble", name: "Gribble" }),
  Object.freeze({ personId: "little-dragon", name: "Little Dragon" }),
  Object.freeze({ personId: "tomo", name: "Tomo" }),
  Object.freeze({ personId: "moss", name: "Moss" }),
  Object.freeze({ personId: "sachi", name: "Sachi" }),
  Object.freeze({ personId: "marrow", name: "Chief Marrow" })
]);

/**
 * The contacts after offering the first ones: each person not offered before (`seeded`, their people ids) joins, unless
 * already a contact; every one offered is remembered, so a contact the GM removed is never put back. `actorFor(personId)`
 * names an actor for them if the world has one ({ id, img }), else null. Pure: { contacts, seeded, added }.
 */
export function seedContacts(contacts = [], seeded = [], { first = FIRST_CONTACTS, actorFor = () => null } = {}) {
  const have = new Set(contacts.map((c) => c?.personId).filter(Boolean));
  const offered = new Set(seeded);
  const added = [];
  for (const p of first) {
    if (offered.has(p.personId)) continue;
    offered.add(p.personId);
    if (have.has(p.personId)) continue;
    const actor = actorFor(p.personId);
    added.push({ id: `c-${p.personId}`, name: p.name, personId: p.personId, actorId: actor?.id ?? null, img: actor?.img ?? null });
  }
  return { contacts: [...contacts, ...added], seeded: [...offered], added };
}

/** A contact with no actor yet takes one the world now has for their people id ({ id, img }), else stays as it is. */
export function linkContactActors(contacts = [], actorFor = () => null) {
  let changed = false;
  const out = contacts.map((c) => {
    if (c?.actorId || !c?.personId) return c;
    const actor = actorFor(c.personId);
    if (!actor) return c;
    changed = true;
    return { ...c, actorId: actor.id, img: c.img ?? actor.img ?? null };
  });
  return { contacts: out, changed };
}

/** A thread's id, the same every time for the same people, so the first message starts it and the rest join it. */
export function threadIdFor({ kind, contactId = null, userIds = [] } = {}) {
  if (kind === "everyone") return EVERYONE_THREAD;
  if (kind === "world") return contactId && userIds[0] ? `w.${contactId}.${userIds[0]}` : null;
  if (kind === "players") {
    const ids = [...new Set(userIds.filter(Boolean))].sort();
    return ids.length >= 2 ? `p.${ids.join(".")}` : null;
  }
  return null;
}

/** A typed line as it may be sent: trimmed plain text within the limit, or the reason it may not. */
export function cleanText(text) {
  const clean = String(text ?? "").replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").trim();
  if (!clean) return { ok: false, reason: "empty" };
  if (clean.length > COMMS_TEXT_MAX) return { ok: false, reason: "too-long" };
  return { ok: true, text: clean };
}

/** A new thread. `contact` (world threads): { id, actorId, personId, name, img }. */
export function newThread({ id, kind, members = [], contact = null, at }) {
  return {
    id,
    kind,
    members: [...new Set(members)],
    contact: kind === "world" ? contact : null,
    state: kind === "world" ? "answered" : null,
    startedAt: at,
    lastAt: at,
    waitingSince: null,
    lastAnsweredBy: null
  };
}

/**
 * The thread after a message: a world thread is `waiting` from the first player's message the character has not yet
 * answered (its waitingSince the oldest such), and `answered` once the character speaks. A GM's own word (as the GM)
 * answers nothing.
 */
export function afterMessage(thread, message) {
  const next = { ...thread, lastAt: message.at };
  if (thread.kind !== "world") return next;
  if (message.from?.as === "character" && message.by) {
    return { ...next, state: "answered", waitingSince: null, lastAnsweredBy: message.by };
  }
  if (message.from?.as === "player" || (message.from?.as === "character" && !message.by)) {
    return { ...next, state: "waiting", waitingSince: thread.state === "waiting" && thread.waitingSince != null ? thread.waitingSince : message.at };
  }
  return next;
}

/** Whether someone is typing a reply in the thread now: { userId, by, until } with `until` still ahead. */
export function isTyping(typing, now) {
  return Boolean(typing && Number(typing.until) > Number(now));
}

/** The state to show: a waiting world thread with a live typing mark is `replying`. */
export function shownState(thread, typing, now) {
  if (thread?.kind !== "world") return null;
  return thread.state === "waiting" && isTyping(typing, now) ? "replying" : thread.state;
}

/**
 * Why the keeper refuses a character's reply, or null. Decided on the keeper, so a GM who starts typing a second
 * before the Watcher sends still wins: `not-world`, `too-long`, `answered` (the Watcher's reply when the character has
 * the last word already, so a question is never answered twice), `gm-replying` (the Watcher's reply while a GM is
 * typing in the thread). A GM writing as the character is never refused for the thread's state: Ingram may follow up
 * ("It's ready") after an answer, or have the character write first.
 */
export function replyRefusal(thread, { text, by, typing = null, now }) {
  if (!thread || thread.kind !== "world") return "not-world";
  const clean = cleanText(text);
  if (!clean.ok) return clean.reason === "too-long" ? "too-long" : "empty";
  if (by !== "watcher") return null;
  if (thread.state === "answered") return "answered";
  if (isTyping(typing, now) && typing.by === "gm") return "gm-replying";
  return null;
}

/**
 * The GM settles a world thread by hand (PHASE-3-COMMS.md: "the GM can also mark a thread answered or hand it back"):
 * `answered` takes it out of the Watcher's queue; `waiting` puts it back, waiting since it was handed back (or since
 * it already waited). Null for anything else.
 */
export function settleThread(thread, state, { at } = {}) {
  if (thread?.kind !== "world" || !["answered", "waiting"].includes(state)) return null;
  if (state === "answered") return { ...thread, state, waitingSince: null, lastAnsweredBy: "gm" };
  return { ...thread, state, waitingSince: thread.state === "waiting" && thread.waitingSince != null ? thread.waitingSince : at };
}

/**
 * A message as a player's screen receives it: a character's reply carries only the character's name, never who typed
 * it (the GM or the Watcher); the GMs' copies keep from.userId and `by`.
 */
export function forPlayer(message) {
  if (message?.from?.as !== "character" || !message.by) return message;
  const { by: _by, ...rest } = message;
  return { ...rest, from: { as: "character", name: message.from.name, actorId: message.from.actorId ?? null } };
}

/** Who receives a thread's messages: its members, and every GM (the Watcher is one). */
export function recipientsFor(thread, gmIds = [], allPlayerIds = []) {
  const members = thread?.kind === "everyone" ? allPlayerIds : thread?.members ?? [];
  return [...new Set([...members, ...gmIds])];
}

/**
 * The Watcher's queue (and the GM's TO ANSWER count): world threads waiting or being replied to, oldest first, each
 * with its last messages. `threads`: { id: thread }; `messages`: { threadId: [message] }.
 */
export function queueOf(threads = {}, messages = {}, { typing = {}, now = 0, limit = 10 } = {}) {
  return Object.values(threads)
    .filter((t) => t.kind === "world" && t.state === "waiting")
    .sort((a, b) => (a.waitingSince ?? a.lastAt) - (b.waitingSince ?? b.lastAt))
    .map((t) => ({
      thread: t.id,
      kind: t.kind,
      contact: t.contact,
      members: t.members,
      waitingSince: t.waitingSince,
      lastAnsweredBy: t.lastAnsweredBy,
      state: shownState(t, typing[t.id], now),
      messages: (messages[t.id] ?? []).slice(-limit)
    }));
}

/** The GM's three counts: TO ANSWER, REPLYING, ANSWERED (world threads). */
export function queueCounts(threads = {}, { typing = {}, now = 0 } = {}) {
  const counts = { waiting: 0, replying: 0, answered: 0 };
  for (const t of Object.values(threads)) {
    const s = shownState(t, typing[t.id], now);
    if (s && s in counts) counts[s] += 1;
  }
  return counts;
}

/**
 * For the pager: the latest message in this person's threads that someone else wrote, and how many threads have
 * something new since they last looked (`seen`: { threadId: lastSeenAt }). The GM's count is the queue instead.
 */
export function pagerFeed(threads = {}, messages = {}, { userId, gm = false, seen = {}, typing = {}, now = 0 } = {}) {
  let latest = null;
  let unread = 0;
  for (const t of Object.values(threads)) {
    const list = messages[t.id] ?? [];
    const others = list.filter((m) => m.from?.userId !== userId);
    const last = others.at(-1);
    if (last && (!latest || last.at > latest.at)) latest = last;
    if (last && last.at > (seen[t.id] ?? 0)) unread += 1;
  }
  const queue = gm ? queueCounts(threads, { typing, now }) : null;
  const count = gm ? queue.waiting + queue.replying : unread;
  return { latest: latest ? { from: latest.from?.name ?? "", text: latest.text } : null, count };
}

/** The session log's line for a message: tagged "comms", who to whom, and the voice. */
export function logLine(message, thread, { toName = "" } = {}) {
  const voice = message.voice === "in-character" ? "in character" : "as themselves";
  const to = toName || (thread?.kind === "everyone" ? "everyone" : thread?.contact?.name ?? "");
  const by = message.by ? `, by the ${message.by === "watcher" ? "Watcher" : "GM"}` : "";
  return `comms: ${message.from?.name ?? "?"} to ${to} (${voice}${by}): ${message.text}`;
}
