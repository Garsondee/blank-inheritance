/**
 * The comms device's messages, the Foundry half (phase 3b of the deck's 1980s build, 30 Nov 2026). core/comms.mjs
 * decides; this keeps and carries. Agreed with the Watcher Live Play Agent (interface-agent/casio/PHASE-3-COMMS.md,
 * the notes folder):
 *
 * - ONE KEEPER: the active GM's client (game.users.activeGM?.isSelf, never a full-GM role test: when Ingram is away
 *   the Watcher, an Assistant GM, keeps it). It holds every thread in the module's storage
 *   (storage/comms/<world>.json), checks every message, writes it to the session log (tag "comms"), and hands it out.
 * - ASKING THE KEEPER: a screen sends, types, settles a thread (a GM) or asks for its threads by Foundry's own user
 *   query (CONFIG.queries), which names the asker; the keeper's answer is the acknowledgement ({ ok, id } or
 *   { ok: false, reason }).
 * - HANDING OUT: by socket with recipients, so a message reaches only its thread's members and the GMs; a player's copy
 *   of a character's reply carries only the character's name (core/comms.mjs#forPlayer). Never a world setting or a
 *   chat message, which reach every browser.
 * - EVERY GM SCREEN KEEPS A COPY (the Watcher's page reads its queue from its own), and hears the hooks
 *   `blank-inheritance.commsMessage` ({ message, thread }) and `blank-inheritance.commsQueue` (the queue).
 * - NO GM ONLINE: a player's message waits on their own screen (the outbox, a client setting) and goes when a GM's
 *   screen is ready and says it is keeping (a socket word, `comms-keeper`).
 * - CONTACTS: who in the world can be messaged, a GM-kept world setting (Ingram: "a decision we make together"):
 *   nobody until she says.
 */
import {
  COMMS_TYPING_MS, EVERYONE_THREAD, afterMessage, cleanText, forPlayer, newThread, pagerFeed, queueCounts, queueOf,
  recipientsFor, replyRefusal, seedContacts, linkContactActors, settleThread, threadIdFor, logLine, FIRST_CONTACTS
} from "../core/comms.mjs";
import { deriveFoundryId } from "../core/ids.mjs";
import { findWatcherUser } from "../core/watcher-lamp.mjs";
import { ensureDirectory, fetchModuleJson, writeStorageJson } from "./io.mjs";
import { recordLogEntry } from "./session-log.mjs";
import { currentMoment } from "./campaign-state.mjs";
import { characterOf } from "./player-character.mjs";

const MODULE_ID = "blank-inheritance";
const SOCKET = `module.${MODULE_ID}`;
const QUERY = `${MODULE_ID}.comms`;
const STORE_DIR = "comms";
export const CONTACTS_SETTING = "commsContacts";
export const OUTBOX_SETTING = "commsOutbox";
export const SEEN_SETTING = "commsSeen";
/** The people ids the first contacts were offered for, so one the GM removed is never put back (world, kept). */
export const SEEDED_SETTING = "commsContactsSeeded";
export const MESSAGE_HOOK = `${MODULE_ID}.commsMessage`;
export const QUEUE_HOOK = `${MODULE_ID}.commsQueue`;

/** This screen's copy: every thread on a GM's screen, a player's own on theirs. */
let store = { threads: {}, messages: {} };
/** Who is typing a reply where: { threadId: { userId, by, until } }. */
let typing = {};
/** The Watcher's drafts, GM screens only: { threadId: { text, at } }. */
let drafts = {};
let loadedFromDisk = false;
let saveTimer = null;
const listeners = new Set();

const now = () => game.time?.serverTime ?? Date.now();
const isKeeper = () => Boolean(game.users?.activeGM?.isSelf);
const gmIds = () => game.users.filter((u) => u.isGM && u.active).map((u) => u.id);
const playerIds = () => game.users.filter((u) => !u.isGM).map((u) => u.id);
const storeFile = () => `${game.world.id}.json`;

/* ---------------------------------------------------------------- */
/*  Registration                                                     */
/* ---------------------------------------------------------------- */

export function registerComms() {
  game.settings.register(MODULE_ID, CONTACTS_SETTING, {
    scope: "world", config: false, type: Array, default: [],
    onChange: () => notify()
  });
  game.settings.register(MODULE_ID, OUTBOX_SETTING, { scope: "client", config: false, type: Array, default: [] });
  game.settings.register(MODULE_ID, SEEN_SETTING, { scope: "client", config: false, type: Object, default: {} });
  game.settings.register(MODULE_ID, SEEDED_SETTING, { scope: "world", config: false, type: Array, default: [] });
  CONFIG.queries ??= {};
  CONFIG.queries[QUERY] = (data, { user } = {}) => keeperRequest(data, user);
}

/**
 * At ready: the keeper reads the store and says it is keeping; any other screen asks the keeper for its threads and
 * sends what waited. A screen that waited for a GM acts on that word, never on the GM merely connecting: a GM's user is
 * active from the moment its socket connects, seconds before its screen can answer a query.
 */
export async function startComms() {
  game.socket.on(SOCKET, (payload) => onSocket(payload));
  Hooks.on("userConnected", (user, connected) => onUserConnected(user, connected));
  if (isKeeper()) {
    await loadFromDisk();
    await seedFirstContacts().catch((err) => console.error("Blank Inheritance | the first contacts could not be set:", err));
    announceKeeper();
  } else {
    await syncFromKeeper();
    await flushOutbox();
  }
  setInterval(expireTyping, 15_000);
}

/** A person's actor, if the world has one: a synced NPC carries its data id, which is its people id, as its source id. */
function actorForPerson(personId) {
  const actor = game.actors?.find((a) => a.getFlag?.(MODULE_ID, "sourceId") === personId);
  return actor ? { id: actor.id, img: actor.img ?? null } : null;
}

/**
 * The keeper offers the first contacts once (core/comms.mjs#FIRST_CONTACTS: "Nobu, crew chiefs first", Ingram, 30 Nov),
 * each with the people id the Watcher reads, and links any contact to an actor the world has made for them since.
 */
async function seedFirstContacts() {
  if (!isKeeper()) return;
  // each person's actor id is fixed before the actor exists: the sync makes it deriveFoundryId(<people id>) (core/ids.mjs,
  // keepId; the NPC Agent, 30 Nov), so a first contact carries it from the start and meets its actor when the sync makes it
  const fixed = Object.fromEntries(await Promise.all(FIRST_CONTACTS.map(async (p) => [p.personId, await deriveFoundryId(p.personId)])));
  const actorFor = (personId) => (fixed[personId] ? { id: fixed[personId], img: game.actors?.get(fixed[personId])?.img ?? null } : actorForPerson(personId));
  const contacts = game.settings.get(MODULE_ID, CONTACTS_SETTING) ?? [];
  const seeded = game.settings.get(MODULE_ID, SEEDED_SETTING) ?? [];
  const seed = seedContacts(contacts, seeded, { actorFor });
  const linked = linkContactActors(seed.contacts, actorFor);
  if (seed.added.length || linked.changed) await game.settings.set(MODULE_ID, CONTACTS_SETTING, linked.contacts);
  if (seed.seeded.length !== seeded.length) await game.settings.set(MODULE_ID, SEEDED_SETTING, seed.seeded);
}

/** The keeper is ready: every other screen hears it, and one that waited asks for its threads and sends its outbox. */
function announceKeeper() {
  const others = game.users.filter((u) => u.active && u.id !== game.user.id).map((u) => u.id);
  if (others.length) game.socket.emit(SOCKET, { type: "comms-keeper" }, { recipients: others });
}

async function keeperCame() {
  await syncFromKeeper();
  await flushOutbox();
}

/** Something on this screen changed: the pager, the open device and any listener redraw. */
function notify() {
  for (const fn of listeners) {
    try { fn(); } catch (err) { console.error("Blank Inheritance | comms listener", err); }
  }
}
export function onCommsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/* ---------------------------------------------------------------- */
/*  The keeper                                                       */
/* ---------------------------------------------------------------- */

async function loadFromDisk() {
  try {
    const data = await fetchModuleJson(`storage/${STORE_DIR}/${storeFile()}`, { fresh: true });
    if (data?.threads && data?.messages) store = { threads: { ...data.threads, ...store.threads }, messages: { ...data.messages, ...store.messages } };
  } catch {
    // no file yet: a world nobody has messaged in
  }
  loadedFromDisk = true;
  notify();
}

function saveSoon() {
  if (!isKeeper()) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      await ensureDirectory(`modules/${MODULE_ID}/storage/${STORE_DIR}`);
      await writeStorageJson(STORE_DIR, storeFile(), { version: 1, world: game.world.id, threads: store.threads, messages: store.messages });
    } catch (err) {
      console.error("Blank Inheritance | the comms store could not be written:", err);
    }
  }, 1500);
}

/** The keeper answers a screen's query: send, type, or hand over its threads. */
async function keeperRequest(data, user) {
  if (!isKeeper()) return { ok: false, reason: "not-keeper" };
  if (!user) return { ok: false, reason: "unknown" };
  if (!loadedFromDisk) await loadFromDisk();
  if (data?.op === "send") return keeperSend(data, user);
  if (data?.op === "typing") return keeperTyping(data, user);
  if (data?.op === "settle") return keeperSettle(data, user);
  if (data?.op === "sync") return keeperSync(user);
  return { ok: false, reason: "unknown-op" };
}

function contactById(id) {
  return (game.settings.get(MODULE_ID, CONTACTS_SETTING) ?? []).find((c) => c?.id === id) ?? null;
}

/** The thread a send is for: an existing one, or a new one its first message starts. */
function resolveThread(target = {}, user) {
  if (target.threadId) return store.threads[target.threadId] ?? null;
  const at = now();
  if (target.kind === "everyone") return store.threads[EVERYONE_THREAD] ?? newThread({ id: EVERYONE_THREAD, kind: "everyone", at });
  if (target.kind === "world") {
    const contact = contactById(target.contactId);
    if (!contact) return null;
    const owner = user.isGM ? target.userIds?.[0] : user.id;
    const id = threadIdFor({ kind: "world", contactId: contact.id, userIds: [owner] });
    if (!id) return null;
    const card = { id: contact.id, actorId: contact.actorId ?? null, personId: contact.personId ?? null, name: contact.name, img: contact.img ?? null };
    return store.threads[id] ?? newThread({ id, kind: "world", members: [owner], contact: card, at });
  }
  if (target.kind === "players") {
    const members = [...new Set([user.id, ...(target.userIds ?? [])])].filter((id) => !game.users.get(id)?.isGM);
    const id = threadIdFor({ kind: "players", userIds: members });
    return id ? store.threads[id] ?? newThread({ id, kind: "players", members, at }) : null;
  }
  return null;
}

function keeperSend(data, user) {
  const clean = cleanText(data.text);
  if (!clean.ok) return { ok: false, reason: clean.reason };
  let thread = resolveThread(data.target, user);
  if (!thread) return { ok: false, reason: "no-thread" };
  if (!user.isGM && thread.kind !== "everyone" && !thread.members.includes(user.id)) return { ok: false, reason: "not-member" };
  const asContact = Boolean(data.asContact);
  const by = data.by === "watcher" ? "watcher" : "gm";
  // in character only (Ingram, 30 Nov: "this is only for in character communication"): a GM writes as the thread's
  // character, a player as their own character, and nobody as themselves
  if (user.isGM && !asContact) return { ok: false, reason: "in-character" };
  if (!user.isGM && !characterOf(user)) return { ok: false, reason: "no-character" };
  if (asContact) {
    if (!user.isGM) return { ok: false, reason: "not-gm" };
    const reason = replyRefusal(thread, { text: clean.text, by, typing: typing[thread.id], now: now() });
    if (reason) return { ok: false, reason };
  }
  const voice = "in-character";
  const from = asContact
    ? { userId: user.id, as: "character", name: thread.contact?.name ?? "", actorId: thread.contact?.actorId ?? null }
    : { userId: user.id, as: "character", name: characterOf(user).name, actorId: characterOf(user).id };
  const message = {
    id: foundry.utils.randomID(16), thread: thread.id, at: now(), from, voice, text: clean.text,
    replyTo: typeof data.replyTo === "string" ? data.replyTo : null, ...(asContact ? { by } : {})
  };
  thread = afterMessage(thread, message);
  // the character has spoken: whoever was replying is done, and every screen that showed it hears so
  const hadMark = asContact && Boolean(typing[thread.id]);
  if (hadMark) delete typing[thread.id];
  store.threads[thread.id] = thread;
  (store.messages[thread.id] ??= []).push(message);
  saveSoon();
  logMessage(message, thread);
  handOut(message, thread);
  if (hadMark) broadcastTyping(thread);
  return { ok: true, id: message.id, thread: thread.id };
}

/** The session log, tag "comms": who to whom, the voice, and who typed a character's reply. */
function logMessage(message, thread) {
  const names = (ids) => ids.map((id) => game.users.get(id)?.name).filter(Boolean).join(", ");
  const toName = message.from.as === "character" && message.by
    ? names(thread.members)
    : thread.kind === "players" ? names(thread.members.filter((id) => id !== message.from.userId)) : "";
  recordLogEntry({ text: logLine(message, thread, { toName }), nowIso: new Date().toISOString(), scene: game.scenes?.active?.name ?? null, subject: `thread:${thread.id}` })
    .catch((err) => console.error("Blank Inheritance | a comms message could not be logged:", err));
}

/** A message out to the screens that may see it: the GMs whole, its members as a player may see it. */
function handOut(message, thread) {
  const gms = gmIds().filter((id) => id !== game.user.id);
  const players = recipientsFor(thread, [], playerIds()).filter((id) => game.users.get(id)?.active);
  if (gms.length) game.socket.emit(SOCKET, { type: "comms-message", message, thread }, { recipients: gms });
  if (players.length) game.socket.emit(SOCKET, { type: "comms-message", message: forPlayer(message), thread: threadForPlayer(thread) }, { recipients: players });
  received(message, thread);
}

/** A thread as a player's screen holds it: no queue bookkeeping, nothing about who answered. */
function threadForPlayer(thread) {
  const { lastAnsweredBy: _l, waitingSince: _w, ...rest } = thread;
  return rest;
}

function keeperTyping(data, user) {
  if (!user.isGM) return { ok: false, reason: "not-gm" };
  const thread = store.threads[data.thread];
  if (!thread) return { ok: false, reason: "no-thread" };
  if (data.on) typing[thread.id] = { userId: user.id, by: data.by === "watcher" ? "watcher" : "gm", until: now() + COMMS_TYPING_MS };
  else delete typing[thread.id];
  broadcastTyping(thread);
  return { ok: true };
}

function broadcastTyping(thread) {
  const mark = typing[thread.id] ?? null;
  const gms = gmIds().filter((id) => id !== game.user.id);
  const players = recipientsFor(thread, [], playerIds()).filter((id) => game.users.get(id)?.active);
  if (gms.length) game.socket.emit(SOCKET, { type: "comms-typing", thread: thread.id, mark }, { recipients: gms });
  if (players.length) game.socket.emit(SOCKET, { type: "comms-typing", thread: thread.id, mark: mark ? { until: mark.until } : null }, { recipients: players });
  onTypingMark(thread.id, mark);
}

/** The GM marks a world thread answered, or puts it back in the queue: every GM screen hears it (players keep no state). */
function keeperSettle(data, user) {
  if (!user.isGM) return { ok: false, reason: "not-gm" };
  const thread = store.threads[data.thread];
  if (!thread) return { ok: false, reason: "no-thread" };
  const next = settleThread(thread, data.state, { at: now() });
  if (!next) return { ok: false, reason: "not-world" };
  store.threads[next.id] = next;
  saveSoon();
  const gms = gmIds().filter((id) => id !== game.user.id);
  if (gms.length) game.socket.emit(SOCKET, { type: "comms-thread", thread: next }, { recipients: gms });
  onThread(next);
  return { ok: true };
}

/** The keeper's sweep: a typing mark that ran out goes, and the thread is waiting again on every screen. */
function expireTyping() {
  if (!isKeeper()) return;
  const t = now();
  for (const [id, mark] of Object.entries(typing)) {
    if (Number(mark?.until) <= t) {
      delete typing[id];
      const thread = store.threads[id];
      if (thread) broadcastTyping(thread);
    }
  }
}

/** A screen's threads: a GM's, all of them; a player's, their own and the table's. */
function keeperSync(user) {
  if (user.isGM) return { ok: true, threads: store.threads, messages: store.messages, typing };
  const threads = {};
  const messages = {};
  for (const t of Object.values(store.threads)) {
    if (t.kind !== "everyone" && !t.members.includes(user.id)) continue;
    threads[t.id] = threadForPlayer(t);
    messages[t.id] = (store.messages[t.id] ?? []).map(forPlayer);
  }
  return { ok: true, threads, messages, typing: {} };
}

/* ---------------------------------------------------------------- */
/*  Every screen                                                     */
/* ---------------------------------------------------------------- */

function received(message, thread) {
  store.threads[thread.id] = { ...(store.threads[thread.id] ?? {}), ...thread };
  const list = (store.messages[thread.id] ??= []);
  if (!list.some((m) => m.id === message.id)) list.push(message);
  if (game.user.isGM) delete drafts[thread.id];
  Hooks.callAll(MESSAGE_HOOK, { message, thread });
  if (game.user.isGM) Hooks.callAll(QUEUE_HOOK, commsQueue());
  notify();
}

/** A thread's state changed with no message (the GM settled it): GM screens only. */
function onThread(thread) {
  if (!game.user.isGM) return;
  store.threads[thread.id] = { ...(store.threads[thread.id] ?? {}), ...thread };
  Hooks.callAll(QUEUE_HOOK, commsQueue());
  notify();
}

function onTypingMark(threadId, mark) {
  if (mark) typing[threadId] = mark;
  else delete typing[threadId];
  if (game.user.isGM) Hooks.callAll(QUEUE_HOOK, commsQueue());
  notify();
}

function onSocket(payload) {
  if (payload?.type === "comms-message" && payload.message && payload.thread) return received(payload.message, payload.thread);
  if (payload?.type === "comms-typing" && payload.thread) return onTypingMark(payload.thread, payload.mark ?? null);
  if (payload?.type === "comms-thread" && payload.thread?.id) return onThread(payload.thread);
  if (payload?.type === "comms-keeper" && !isKeeper()) return keeperCame();
  if (payload?.type === "comms-draft" && game.user.isGM && payload.thread) {
    drafts[payload.thread] = payload.text ? { text: String(payload.text).slice(0, 600), at: now() } : null;
    if (!drafts[payload.thread]) delete drafts[payload.thread];
    notify();
  }
}

async function askKeeper(op, data = {}) {
  const gm = game.users?.activeGM;
  if (!gm) return { ok: false, reason: "no-gm" };
  if (gm.isSelf) return keeperRequest({ op, ...data }, game.user);
  try {
    return await gm.query(QUERY, { op, ...data }, { timeout: 10_000 });
  } catch (err) {
    return { ok: false, reason: "no-answer", detail: String(err?.message ?? err) };
  }
}

async function syncFromKeeper() {
  const answer = await askKeeper("sync");
  if (!answer?.ok) return;
  store = { threads: answer.threads ?? {}, messages: answer.messages ?? {} };
  typing = answer.typing ?? {};
  if (game.user.isGM) Hooks.callAll(QUEUE_HOOK, commsQueue());
  notify();
}

/**
 * A GM went: if this screen keeps it now (the Watcher, when Ingram leaves), it reads the store from disk and says so.
 * A GM who comes says so itself once its screen is ready (announceKeeper), and only then do waiting screens act.
 */
async function onUserConnected(user, connected) {
  if (!user?.isGM || connected || !isKeeper()) return;
  if (!loadedFromDisk) await loadFromDisk();
  announceKeeper();
}

/* ---------------------------------------------------------------- */
/*  Sending                                                          */
/* ---------------------------------------------------------------- */

/**
 * Send a message: { target: { threadId } | { kind, contactId?, userIds? }, voice, text, replyTo?, asContact?, by? }.
 * With no GM online a player's message waits on this screen (the outbox) and goes when one comes.
 */
export async function sendMessage(request) {
  const clean = cleanText(request?.text);
  if (!clean.ok) return { ok: false, reason: clean.reason };
  if (!game.users?.activeGM && !game.user.isGM) {
    const outbox = [...(game.settings.get(MODULE_ID, OUTBOX_SETTING) ?? [])];
    outbox.push({ ...request, text: clean.text, queuedAt: Date.now() });
    await game.settings.set(MODULE_ID, OUTBOX_SETTING, outbox);
    notify();
    return { ok: true, queued: true };
  }
  return askKeeper("send", { ...request, text: clean.text });
}

/** Why a send may go later: nobody kept it this time, but somebody will. Anything else was refused for good. */
const TRANSIENT = new Set(["no-gm", "no-answer", "not-keeper"]);

async function flushOutbox() {
  if (game.user.isGM || !game.users?.activeGM) return;
  const outbox = [...(game.settings.get(MODULE_ID, OUTBOX_SETTING) ?? [])];
  if (!outbox.length) return;
  const left = [];
  for (const item of outbox) {
    const answer = await askKeeper("send", item);
    if (!answer?.ok && TRANSIENT.has(answer?.reason)) left.push(item);
  }
  await game.settings.set(MODULE_ID, OUTBOX_SETTING, left);
  notify();
}

/** What waits on this screen for a GM. */
export function outbox() {
  return game.settings.get(MODULE_ID, OUTBOX_SETTING) ?? [];
}

/* ---------------------------------------------------------------- */
/*  Reading (the device, the pager, the Watcher)                     */
/* ---------------------------------------------------------------- */

export function commsContacts() {
  return game.settings.get(MODULE_ID, CONTACTS_SETTING) ?? [];
}

/** The GM marks a world thread answered, or hands it back to the queue (the device's key on the thread's head). */
export async function settleCommsThread(threadId, state) {
  if (!game.user?.isGM) return { ok: false, reason: "not-gm" };
  return askKeeper("settle", { thread: threadId, state });
}

/** The GM adds or removes a contact (Ingram: "a decision we make together"). */
export async function setCommsContacts(list) {
  if (!game.user.isGM) return;
  await game.settings.set(MODULE_ID, CONTACTS_SETTING, list);
}

export function threadsHere() {
  return Object.values(store.threads).sort((a, b) => b.lastAt - a.lastAt);
}

export function messagesOf(threadId) {
  return store.messages[threadId] ?? [];
}

export function typingIn(threadId) {
  const mark = typing[threadId];
  return mark && Number(mark.until) > now() ? mark : null;
}

export function draftIn(threadId) {
  return game.user.isGM ? drafts[threadId] ?? null : null;
}

export function queueCountsHere() {
  return queueCounts(store.threads, { typing, now: now() });
}

/** The pager's feed for this screen: the latest message someone else wrote, and the count. */
export function pagerFeedHere() {
  return pagerFeed(store.threads, store.messages, {
    userId: game.user.id, gm: game.user.isGM, seen: game.settings.get(MODULE_ID, SEEN_SETTING) ?? {}, typing, now: now()
  });
}

/** This person has looked at a thread now: its messages are no longer new. */
export async function markSeen(threadId) {
  const seen = { ...(game.settings.get(MODULE_ID, SEEN_SETTING) ?? {}) };
  const last = messagesOf(threadId).at(-1)?.at ?? 0;
  if ((seen[threadId] ?? 0) >= last) return;
  seen[threadId] = last;
  await game.settings.set(MODULE_ID, SEEN_SETTING, seen);
  notify();
}

function memberCard(userId) {
  const user = game.users.get(userId);
  return { userId, name: user?.name ?? "", characterId: characterOf(user)?.id ?? null, characterName: characterOf(user)?.name ?? null };
}

/** What the Watcher needs to answer in the moment: the world's day and time, where the party is, who is in. */
function context() {
  const watcher = findWatcherUser(game.users.contents);
  return {
    moment: currentMoment(),
    scene: game.scenes?.active?.name ?? null,
    gmOnline: game.users.some((u) => u.isGM && u.active && u.id !== watcher?.id),
    playersOnline: game.users.filter((u) => !u.isGM && u.active).length
  };
}

/** The Watcher's queue, on any GM's screen (api.commsQueue). */
export function commsQueue() {
  if (!game.user?.isGM) return [];
  const ctx = context();
  return queueOf(store.threads, store.messages, { typing, now: now() }).map((entry) => ({
    ...entry,
    members: entry.members.map(memberCard),
    context: ctx
  }));
}

/** A thread's whole history, on a GM's screen (api.commsThread). */
export function commsThread(id, { limit = 50 } = {}) {
  if (!game.user?.isGM) return null;
  const thread = store.threads[id];
  if (!thread) return null;
  return { thread: { ...thread, members: thread.members.map(memberCard) }, messages: messagesOf(id).slice(-limit) };
}

/** The Watcher answers as the thread's character (api.commsReply): the keeper decides whether it may. */
export async function commsReply({ thread, text, replyTo = null } = {}) {
  if (!game.user?.isGM) return { ok: false, reason: "not-gm" };
  return askKeeper("send", { target: { threadId: thread }, text, replyTo, asContact: true, by: "watcher", voice: "in-character" });
}

/** A replying mark (api.commsTyping): it runs out by itself after 90 seconds unless renewed. */
export async function commsTyping({ thread, on = true, by = "watcher" } = {}) {
  if (!game.user?.isGM) return { ok: false, reason: "not-gm" };
  return askKeeper("typing", { thread, on: Boolean(on), by });
}

/** The Watcher's draft, to the GMs only (api.commsDraft); never to a player. */
export function commsDraft({ thread, text = "" } = {}) {
  if (!game.user?.isGM) return { ok: false, reason: "not-gm" };
  const gms = gmIds();
  game.socket.emit(SOCKET, { type: "comms-draft", thread, text: String(text ?? "") }, { recipients: gms.filter((id) => id !== game.user.id) });
  drafts[thread] = text ? { text: String(text).slice(0, 600), at: now() } : null;
  if (!drafts[thread]) delete drafts[thread];
  notify();
  return { ok: true };
}
