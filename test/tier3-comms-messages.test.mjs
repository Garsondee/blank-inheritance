// Tier 3 — MSG, the comms device's messages (phase 3b of the deck's 1980s build, 30 Nov 2026): the Foundry half's
// contract. core/comms.mjs decides (test/tier1-comms.test.mjs); foundry/comms.mjs keeps and carries; foundry/comms-app.mjs
// shows. The format and transport were agreed with the Watcher Live Play Agent (the notes folder's
// interface-agent/casio/PHASE-3-COMMS.md, its "AGREED" section), and Ingram settled the rest on 30 Nov: messages go any
// time and wait for a GM; they stay in the device and the session log, never the chat; nobody in the world can be
// messaged until she says ("Characters who are contactable should be a decision we make together").
//
// What this holds: one keeper, the active GM's screen (so the Watcher keeps it when she is away); every screen asks it by
// Foundry's own user query; every socket message names its recipients, so a thread reaches only its members and the GMs,
// and a player's copy of a character's reply says nothing of who typed it; the store lives in module storage, which the
// deploy never touches; the Watcher's API and hooks are where it was told they would be; MSG is drawn on the crystal in
// the deck's one type. Where Foundry itself must behave a certain way (the query names its asker, players may query,
// the server honours recipients), the local Foundry tree is read, and the test skips loudly without it.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..");
const moduleRoot = path.join(repo, "module", "blank-inheritance");
const read = (...parts) => readFileSync(path.join(moduleRoot, ...parts), "utf8");
const comms = read("scripts", "foundry", "comms.mjs");
const app = read("scripts", "foundry", "comms-app.mjs");
const phone = read("scripts", "foundry", "phone.mjs");
const entry = read("scripts", "blank-inheritance.mjs");
const admin = read("scripts", "core", "admin.mjs");
const logEntry = read("scripts", "core", "log-entry.mjs");
const css = read("styles", "bi-components.css");
const lang = JSON.parse(read("lang", "en.json")).BLANKINHERITANCE;

const FOUNDRY = path.join(repo, "foundryvtt", "Foundry Virtual Tabletop", "resources", "app");
const haveFoundry = existsSync(path.join(FOUNDRY, "common", "constants.mjs"));
const SKIP = "foundryvtt/ not present locally (gitignored): skipping loudly rather than failing or silently passing.";
const foundry = (...parts) => readFileSync(path.join(FOUNDRY, ...parts), "utf8");

/** The body of a named function in comms.mjs, up to the next top-level function. */
function fn(source, name) {
  const at = source.search(new RegExp(`\\n(?:export )?(?:async )?function ${name}\\(`));
  assert.ok(at >= 0, `no function ${name}`);
  const next = source.slice(at + 1).search(/\n(?:export )?(?:async )?function |\n\/\*\*/);
  return source.slice(at, next < 0 ? undefined : at + 1 + next);
}

test("one keeper: the active GM's screen (so the Watcher, an Assistant GM, keeps it when Ingram is away), never a role test", () => {
  assert.match(comms, /const isKeeper = \(\) => Boolean\(game\.users\?\.activeGM\?\.isSelf\);/);
  assert.doesNotMatch(comms, /USER_ROLES|hasRole\(|\.role\s*(===|>=|>)/, "a full-GM test would leave the Watcher unable to keep it");
  assert.match(fn(comms, "keeperRequest"), /if \(!isKeeper\(\)\) return \{ ok: false, reason: "not-keeper" \};/);
  assert.match(fn(comms, "saveSoon"), /if \(!isKeeper\(\)\) return;/, "only the keeper writes the store");
});

test("every screen asks the keeper by Foundry's own user query, which names the asker", () => {
  assert.match(comms, /const QUERY = `\$\{MODULE_ID\}\.comms`;/);
  assert.match(comms, /CONFIG\.queries\[QUERY\] = \(data, \{ user \} = \{\}\) => keeperRequest\(data, user\);/);
  assert.match(fn(comms, "askKeeper"), /return await gm\.query\(QUERY, \{ op, \.\.\.data \}, \{ timeout: 10_000 \}\);/);
  assert.match(fn(comms, "askKeeper"), /if \(gm\.isSelf\) return keeperRequest\(\{ op, \.\.\.data \}, game\.user\);/, "the keeper asks itself directly");
  for (const op of ["send", "typing", "settle", "sync"]) assert.match(fn(comms, "keeperRequest"), new RegExp(`data\\?\\.op === "${op}"`));
});

test("Foundry: a query handler is given the asking user, and players may query by default", { skip: !haveFoundry && SKIP }, () => {
  const users = foundry("client", "documents", "collections", "users.mjs");
  assert.match(users, /const queryContext = \{\.\.\.queryOptions, user\};\s*const value = await queryHandler\(queryData, queryContext\);/);
  const constants = foundry("common", "constants.mjs");
  const at = constants.indexOf("QUERY_USER: {");
  assert.ok(at >= 0, "QUERY_USER is a permission");
  assert.match(constants.slice(at, at + 260), /defaultRole: USER_ROLES\.PLAYER/);
  assert.match(foundry("client", "documents", "user.mjs"), /async query\(queryName, queryData, queryOptions\) \{/);
});

test("every socket message names its recipients: a thread reaches its members and the GMs, never every browser", () => {
  const emits = comms.match(/game\.socket\.emit\(/g) ?? [];
  const named = comms.match(/game\.socket\.emit\(SOCKET, [^;]*\{ recipients: [^}]+\}\);/g) ?? [];
  assert.ok(emits.length >= 6, "the message, typing, draft and thread emits");
  assert.equal(named.length, emits.length, "an emit without recipients would reach every screen");
  assert.doesNotMatch(comms + app, /ChatMessage|createChatMessage|whisper/, "the device only, never the chat (Ingram, 30 Nov)");
  assert.doesNotMatch(comms, /scope: "world"[^}]*type: Object/, "no message ever rides a world setting");
});

test("Foundry: the server delivers a module socket message only to the named recipients", { skip: !haveFoundry && SKIP }, () => {
  const server = foundry("dist", "server", "sockets.mjs");
  assert.match(server, /function handleCustomSocket\([a-z],[a-z],\{recipients:[a-z]\}=\{\},[a-z]\)\{if\(Array\.isArray\([a-z]\)\)/);
});

test("a player's copy says nothing of who typed a character's reply; drafts and typing hands stay with the GMs", () => {
  const handOut = fn(comms, "handOut");
  assert.match(handOut, /\{ type: "comms-message", message, thread \}, \{ recipients: gms \}/, "the GMs' copy whole");
  assert.match(handOut, /\{ type: "comms-message", message: forPlayer\(message\), thread: threadForPlayer\(thread\) \}, \{ recipients: players \}/);
  assert.match(handOut, /recipientsFor\(thread, \[\], playerIds\(\)\)\.filter\(\(id\) => game\.users\.get\(id\)\?\.active\)/);
  assert.match(fn(comms, "threadForPlayer"), /const \{ lastAnsweredBy: _l, waitingSince: _w, \.\.\.rest \} = thread;/);
  assert.match(fn(comms, "keeperSync"), /messages\[t\.id\] = \(store\.messages\[t\.id\] \?\? \[\]\)\.map\(forPlayer\);/);
  assert.match(fn(comms, "keeperSync"), /if \(t\.kind !== "everyone" && !t\.members\.includes\(user\.id\)\) continue;/, "a player gets their own threads and the table's");
  assert.match(fn(comms, "broadcastTyping"), /mark: mark \? \{ until: mark\.until \} : null \}, \{ recipients: players \}/, "a player learns the line is busy, not who");
  assert.match(fn(comms, "commsDraft"), /\{ type: "comms-draft", thread, text: String\(text \?\? ""\) \}, \{ recipients: gms\.filter/);
  assert.match(fn(comms, "onSocket"), /payload\?\.type === "comms-draft" && game\.user\.isGM/);
  assert.match(fn(comms, "keeperSettle"), /\{ type: "comms-thread", thread: next \}, \{ recipients: gms \}/, "a thread settled by hand: GMs only");
  assert.match(fn(comms, "onThread"), /if \(!game\.user\.isGM\) return;/);
});

test("the keeper checks every send: in character only, a member of the thread, a character's voice only for a GM, the time from the server", () => {
  const send = fn(comms, "keeperSend");
  // her word, 30 Nov: "remove the ability to send messages out of character ... this is only for in character communication"
  assert.match(send, /if \(user\.isGM && !asContact\) return \{ ok: false, reason: "in-character" \};\s*if \(!user\.isGM && !characterOf\(user\)\) return \{ ok: false, reason: "no-character" \};/);
  assert.match(send, /const voice = "in-character";/);
  assert.match(send, /: \{ userId: user\.id, as: "character", name: characterOf\(user\)\.name, actorId: characterOf\(user\)\.id \};/, "a player as their own character");
  assert.doesNotMatch(send, /as: "player"|as: "gm"/, "nobody as themselves");
  assert.match(send, /if \(!user\.isGM && thread\.kind !== "everyone" && !thread\.members\.includes\(user\.id\)\) return \{ ok: false, reason: "not-member" \};/);
  assert.match(send, /if \(!user\.isGM\) return \{ ok: false, reason: "not-gm" \};/);
  assert.match(send, /replyRefusal\(thread, \{ text: clean\.text, by, typing: typing\[thread\.id\], now: now\(\) \}\)/);
  assert.match(send, /return \{ ok: true, id: message\.id, thread: thread\.id \};/, "the Watcher's acknowledgement");
  // regression (found scripting the live check, 30 Nov): the mark was dropped on the keeper alone, so players saw "the
  // line is busy" and the GM "replying" for up to 90 seconds after the character had answered
  assert.match(send, /const hadMark = asContact && Boolean\(typing\[thread\.id\]\);\s*if \(hadMark\) delete typing\[thread\.id\];/);
  assert.match(send, /handOut\(message, thread\);\s*if \(hadMark\) broadcastTyping\(thread\);/);
  assert.match(comms, /const now = \(\) => game\.time\?\.serverTime \?\? Date\.now\(\);/, "screens' clocks differ; the server's is the one truth");
  assert.match(fn(comms, "keeperTyping"), /until: now\(\) \+ COMMS_TYPING_MS/);
  assert.match(comms, /setInterval\(expireTyping, 15_000\);/, "a dropped draft's mark runs out by itself");
});

test("the Watcher's API and hooks are where it was told they would be", () => {
  for (const name of ["commsQueue", "commsThread", "commsReply", "commsTyping", "commsDraft"]) {
    assert.match(comms, new RegExp(`export (?:async )?function ${name}\\(`), `${name} is exported`);
    assert.match(entry, new RegExp(`\\n\\s+${name},\\n`), `${name} is on the module's api`);
  }
  assert.match(entry, /import \{ commsDraft, commsQueue, commsReply, commsThread, commsTyping, registerComms, startComms \} from "\.\/foundry\/comms\.mjs";/);
  assert.match(fn(comms, "commsReply"), /askKeeper\("send", \{ target: \{ threadId: thread \}, text, replyTo, asContact: true, by: "watcher", voice: "in-character" \}\)/);
  assert.match(comms, /export const MESSAGE_HOOK = `\$\{MODULE_ID\}\.commsMessage`;/);
  assert.match(comms, /export const QUEUE_HOOK = `\$\{MODULE_ID\}\.commsQueue`;/);
  assert.match(fn(comms, "received"), /Hooks\.callAll\(MESSAGE_HOOK, \{ message, thread \}\);/);
  assert.match(fn(comms, "received"), /if \(game\.user\.isGM\) Hooks\.callAll\(QUEUE_HOOK, commsQueue\(\)\);/);
  const queue = fn(comms, "commsQueue");
  assert.match(queue, /members: entry\.members\.map\(memberCard\)/);
  assert.match(fn(comms, "memberCard"), /return \{ userId, name: user\?\.name \?\? "", characterId: characterOf\(user\)\?\.id \?\? null, characterName: characterOf\(user\)\?\.name \?\? null \};/);
  assert.match(fn(comms, "context"), /moment: currentMoment\(\),\s*scene: game\.scenes\?\.active\?\.name \?\? null,\s*gmOnline:/);
});

test("comms starts with the module: registered at init, started at ready once the device is mounted", () => {
  assert.match(entry, /registerDisplay\(\);\n\s+registerComms\(\);/);
  const ready = entry.slice(entry.indexOf("mountPhone();"), entry.indexOf("mountPhone();") + 500);
  assert.match(ready, /await startComms\(\);/);
  assert.match(fn(comms, "startComms"), /game\.socket\.on\(SOCKET, \(payload\) => onSocket\(payload\)\);/);
  assert.match(fn(comms, "startComms"), /if \(isKeeper\(\)\) \{\s*await loadFromDisk\(\);\s*await seedFirstContacts\(\)\.catch\([^;]+\);\s*announceKeeper\(\);\s*\} else \{\s*await syncFromKeeper\(\);\s*await flushOutbox\(\);\s*\}/);
});

test("the store: module storage, one file a world, which the deploy never touches", () => {
  assert.match(comms, /const STORE_DIR = "comms";/);
  assert.match(comms, /const storeFile = \(\) => `\$\{game\.world\.id\}\.json`;/);
  assert.match(fn(comms, "saveSoon"), /await ensureDirectory\(`modules\/\$\{MODULE_ID\}\/storage\/\$\{STORE_DIR\}`\);/);
  assert.match(fn(comms, "saveSoon"), /await writeStorageJson\(STORE_DIR, storeFile\(\), \{ version: 1, world: game\.world\.id, threads: store\.threads, messages: store\.messages \}\);/);
  assert.match(fn(comms, "loadFromDisk"), /fetchModuleJson\(`storage\/\$\{STORE_DIR\}\/\$\{storeFile\(\)\}`, \{ fresh: true \}\)/);
  const deploy = readFileSync(path.join(repo, "tools", "module-sync", "deploy.mjs"), "utf8");
  assert.match(deploy, /ignoreRemote: \(p\) => p\.startsWith\("storage\/"\)/, "a prune never deletes the messages");
});

test("no GM online: a player's message waits on their own screen and goes once a GM's screen says it is keeping", () => {
  assert.match(comms, /game\.settings\.register\(MODULE_ID, OUTBOX_SETTING, \{ scope: "client", config: false, type: Array, default: \[\] \}\);/);
  assert.match(fn(comms, "sendMessage"), /if \(!game\.users\?\.activeGM && !game\.user\.isGM\) \{/);
  // a GM's user is active from the moment its socket connects, seconds before its screen can answer: a waiting screen
  // acts on the keeper's own word, never on userConnected (found while planning the live check, 30 Nov)
  assert.match(fn(comms, "announceKeeper"), /game\.socket\.emit\(SOCKET, \{ type: "comms-keeper" \}, \{ recipients: others \}\);/);
  assert.match(fn(comms, "onSocket"), /if \(payload\?\.type === "comms-keeper" && !isKeeper\(\)\) return keeperCame\(\);/);
  assert.match(fn(comms, "keeperCame"), /await syncFromKeeper\(\);\s*await flushOutbox\(\);/);
  assert.match(fn(comms, "onUserConnected"), /if \(!user\?\.isGM \|\| connected \|\| !isKeeper\(\)\) return;\s*if \(!loadedFromDisk\) await loadFromDisk\(\);\s*announceKeeper\(\);/, "a keeper that takes over when a GM leaves says so too");
  assert.match(comms, /const TRANSIENT = new Set\(\["no-gm", "no-answer", "not-keeper"\]\);/);
  assert.match(fn(comms, "flushOutbox"), /if \(!answer\?\.ok && TRANSIENT\.has\(answer\?\.reason\)\) left\.push\(item\);/, "a message that found nobody ready keeps waiting, never lost");
  assert.match(app, /\$\("\[data-msg-note\]"\)\.textContent = waiting \? L\("Waiting", \{ n: waiting \}\) : "";/, "the screen says so");
});

test("contacts: Nobu and the crew chiefs first (her word, 30 Nov), offered once by the keeper; only a GM adds or removes; kept through a story reset", () => {
  assert.match(comms, /game\.settings\.register\(MODULE_ID, CONTACTS_SETTING, \{\s*scope: "world", config: false, type: Array, default: \[\],/);
  assert.match(comms, /game\.settings\.register\(MODULE_ID, SEEDED_SETTING, \{ scope: "world", config: false, type: Array, default: \[\] \}\);/);
  assert.match(admin, /commsContacts: "who in the world can be messaged on the comms device, chosen with Ingram \(30 Nov 2026\): never reset with the story",/);
  assert.match(admin, /commsContactsSeeded: "which of the first contacts \(Nobu and the crew chiefs\) were offered, so one she removed stays removed",/);
  const seed = fn(comms, "seedFirstContacts");
  assert.match(seed, /if \(!isKeeper\(\)\) return;/, "one screen writes it");
  // each person's actor id is fixed before the actor exists (the sync's deriveFoundryId of the people id, the NPC Agent's
  // word of 30 Nov): a first contact carries it from the start
  assert.match(seed, /FIRST_CONTACTS\.map\(async \(p\) => \[p\.personId, await deriveFoundryId\(p\.personId\)\]\)/);
  assert.match(seed, /const seed = seedContacts\(contacts, seeded, \{ actorFor \}\);\s*const linked = linkContactActors\(seed\.contacts, actorFor\);/);
  // a synced NPC carries its data id, which is its people id, as its source id: a contact finds its actor by it
  assert.match(fn(comms, "actorForPerson"), /game\.actors\?\.find\(\(a\) => a\.getFlag\?\.\(MODULE_ID, "sourceId"\) === personId\)/);
  assert.match(fn(comms, "setCommsContacts"), /if \(!game\.user\.isGM\) return;/);
  assert.match(app, /if \(!event\.target\.closest\?\.\("\[data-msg-drop\]"\) \|\| !gm\) return;/);
  assert.match(app, /const personId = actor\.getFlag\?\.\("blank-inheritance", "sourceId"\) \?\? null;/, "the Watcher reads the person's whole brief before speaking");
  assert.match(fn(comms, "resolveThread"), /const contact = contactById\(target\.contactId\);\s*if \(!contact\) return null;/, "a player cannot write to someone who is not a contact");
});

test("the session log: every message, one entry, tag comms, subject thread:<id>", () => {
  assert.match(logEntry, /"comms"/);
  assert.match(fn(comms, "logMessage"), /recordLogEntry\(\{ text: logLine\(message, thread, \{ toName \}\), nowIso: new Date\(\)\.toISOString\(\), scene: game\.scenes\?\.active\?\.name \?\? null, subject: `thread:\$\{thread\.id\}` \}\)/);
  assert.match(fn(comms, "keeperSend"), /logMessage\(message, thread\);/);
});

test("MSG is the first app on both seats, and a message redraws the pager on the deck", () => {
  assert.match(phone, /const MSG_APP = \{ id: "msg", labelKey: "BLANKINHERITANCE\.Phone\.Msg", faIcon: "fa-solid fa-comments", render: renderMessages \};/);
  assert.match(phone, /const feed = pagerFeedHere\(\);\s*return \{\s*open: phoneIsOpen\(\),\s*\.\.\.pagerLines\(\{ idle, latest: feed\.latest, count: feed\.count \}\),/);
  assert.match(phone, /countTip: game\.i18n\.localize\(gm \? "BLANKINHERITANCE\.Phone\.CountTipGm" : "BLANKINHERITANCE\.Phone\.CountTip"\)/, "what the count counts, on a hand over it, never the word queue");
  assert.match(phone, /onCommsChange\(\(\) => \{\s*foundry\.applications\.instances\.get\("bi-command-bar"\)\?\.render\(\{ parts: \["comms"\] \}\);\s*\}\);/);
  assert.doesNotMatch(phone, /refreshApp\("msg"\)/, "a remount would wipe a half-written message");
  assert.equal(lang.Phone.Msg, "Messages");
});

test("MSG keeps a half-written message: it repaints its lists, never the compose line; Enter sends, Shift+Enter breaks the line", () => {
  assert.match(app, /const stop = onCommsChange\(paint\);/);
  assert.doesNotMatch(app, /\[data-msg-compose\]"\)\.innerHTML|\[data-msg-text\]"\)\.outerHTML/);
  assert.match(app, /text\.value = view\.drafts\[view\.open\] \?\? "";/, "switching apps and back keeps it too");
  assert.match(app, /const openThread = \(id\) => \{\s*view\.drafts\[view\.open\] = text\.value;\s*view\.open = id;\s*text\.value = view\.drafts\[id\] \?\? "";/, "each thread its own draft: a reply begun in one is never sent to another");
  assert.match(app, /if \(sending \|\| !text\.value\.trim\(\)\) return;/, "Enter twice sends once");
  assert.match(app, /if \(!target\) return ui\.notifications\?\.warn\(game\.i18n\.localize\(REFUSED\["no-thread"\]\)\);/, "nowhere to send says so, never nothing");
});

test("in character only, and the table's thread can be written to first (round three; and a regression found live on 30 Nov)", () => {
  // Everyone had no start, so its first message went nowhere, silently; the GM does not write there (in character only)
  assert.match(app, /add\(\{ id: EVERYONE_THREAD, title: L\("Everyone"\), kind: "everyone", fresh: fresh\(EVERYONE_THREAD\), start: \{ kind: "everyone" \}, writable \}\);/);
  // her word: "remove the ability to send messages out of character": no voices, no "As myself", no "As GM"
  assert.doesNotMatch(app, /voicesFor|data-msg-voice|AsMyself|AsGm|InCharacterAs|view\.voice/);
  assert.match(app, /answer = await sendMessage\(\{ target, text: text\.value, voice: "in-character", asContact: gm, by: "gm" \}\);/);
  assert.match(app, /compose\.hidden = !row\?\.writable;/, "a GM reads the table's and the players' threads without writing in them");
  assert.match(app, /if \(!gm && !characterOf\(game\.user\)\) cannot\.textContent = L\("NoCharacter"\);/, "a player with no character is told why they cannot write");
  // in character, the device names people by their characters
  assert.match(app, /return characterOf\(user\)\?\.name \?\? user\?\.name \?\? "";/);
  assert.match(app, /event\.target === text && event\.key === "Enter" && !event\.shiftKey/);
  assert.match(app, /maxlength="600"/);
  assert.match(app, /const esc = \(s\) => foundry\.utils\.escapeHTML\(String\(s \?\? ""\)\);/, "a message is text, never HTML");
  assert.doesNotMatch(app, /\$\{m\.text\}|\$\{m\.from\?\.name\}|\$\{r\.title\}/, "nothing a player typed reaches the page unescaped");
});

test("the GM's device: one count, no word beside it; who typed a reply; the Watcher's draft; Mark read or Mark unread, never the word queue", () => {
  // what is still to be answered (one being typed is still to be); REPLYING and ANSWERED went. No word beside the count,
  // as on the pager (Ingram, 2026-11-30: "Remove the word 'NEW' - we don't want expanding LCD display areas that makes
  // no sense"): what it counts is said under a hand, in the pager's own words.
  assert.match(app, /const n = Math\.min\(99, c\.waiting \+ c\.replying\);/);
  assert.doesNotMatch(app, /bi-msg__countlbl|L\("New"\)/, "no NEW beside the count");
  assert.match(app, /const tip = esc\(game\.i18n\.localize\(game\.user\?\.isGM \? "BLANKINHERITANCE\.Phone\.CountTipGm" : "BLANKINHERITANCE\.Phone\.CountTip"\)\);/);
  assert.match(app, /<span class="bi-msg__count" role="img" aria-label="\$\{n\} \$\{tip\}" data-tooltip="\$\{tip\}">/);
  assert.doesNotMatch(app, /ToAnswer|"Replying"|"Answered"|BackToQueue|MarkAnswered/);
  assert.match(app, /const by = game\.user\.isGM && m\.by \? ` · \$\{L\(m\.by === "watcher" \? "ByWatcher" : "ByGm"\)\}` : "";/);
  assert.match(app, /const draft = draftIn\(view\.open\);/);
  assert.match(app, /data-msg-settle="\$\{thread\.state === "waiting" \? "answered" : "waiting"\}">\$\{esc\(L\(thread\.state === "waiting" \? "MarkRead" : "MarkUnread"\)\)\}/);
  assert.deepEqual([lang.Comms.MarkRead, lang.Comms.MarkUnread], ["Mark read", "Mark unread"]);
  assert.equal(lang.Comms.New, undefined, "the NEW word is gone from the language file");
  assert.doesNotMatch(JSON.stringify(lang.Comms) + JSON.stringify(lang.Phone), /queue/i, "never the word, on the device or the pager");
  assert.match(app, /commsTyping\(\{ thread: thread\.id, on: true, by: "gm" \}\);/, "a GM typing as the character makes the Watcher stand aside");
  assert.match(app, /return mark\.by === "watcher" \? L\("WatcherTyping"\) : L\("GmTyping"\);/);
});

test("every string MSG shows is in the language file", () => {
  const keys = [...app.matchAll(/"BLANKINHERITANCE\.Comms\.([A-Za-z.]+)"/g)].map((m) => m[1]);
  assert.ok(keys.length >= 30);
  const missing = keys.filter((k) => typeof k.split(".").reduce((o, p) => o?.[p], lang.Comms) !== "string");
  assert.deepEqual(missing, []);
});

test("MSG on the crystal: the crystal's own tokens (PHOSPHOR turns it green), the deck's one type at 14px, no dimmed ink", () => {
  const start = css.indexOf("/* --- MSG, the comms device's messages");
  const end = css.indexOf("/* --- SETUP, the comms device's settings");
  assert.ok(start >= 0 && end > start);
  const block = css.slice(start, end).replace(/\/\*[\s\S]*?\*\//g, "");
  const fonts = [...block.matchAll(/font: (\d+) ([\d.]+)px/g)];
  assert.ok(fonts.length >= 10);
  for (const [, weight, px] of fonts) {
    assert.equal(Number(px), 14, `a font at ${px}px in MSG`);
    assert.ok(["600", "700"].includes(weight), `weight ${weight}: SCREEN is 600, KEY and LEGEND 700`);
  }
  assert.doesNotMatch(block, /#[0-9a-f]{3,8}\b|rgb\(/i, "colours only from the crystal's tokens");
  const dimmed = [...block.matchAll(/([^{}]+)\{[^}]*opacity: ([\d.]+)/g)].filter(([, sel]) => !/::placeholder/.test(sel));
  assert.deepEqual(dimmed.map(([, sel]) => sel.trim()), [], "an LCD's ink is on or off");
  assert.doesNotMatch(block, /\.bi-msg__countlbl/, "no word beside the count (round three: \"Remove the word 'NEW'\")");
});

test("regression (seen in the pictures, 30 Nov): MSG's names are its own, and its keys say how they are laid out; no head (round three)", () => {
  // the September Console prototype's MESSAGING block shared seven names (.bi-msg, __list, __thread, __text, __send,
  // __empty): its `.bi-msg__thread { flex: 1; flex-direction: column }` made each thread row a tall block with its lamp
  // over its name, and its `.bi-msg__list { width: 220px }` wrapped every message early
  const start = css.indexOf("/* --- MSG, the comms device's messages");
  const end = css.indexOf("/* --- SETUP, the comms device's settings");
  const outside = (css.slice(0, start) + css.slice(end)).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepEqual([...outside.matchAll(/(^|\n)\s*([^{}\n]*\.bi-msg[^{}\n]*)\{/g)].map((m) => m[2].trim()), [], "no other rule names MSG's classes");
  // Foundry's own `button` rule centres a button's content in a flex box: a row says it is a row, from the left
  assert.match(css, /\.bi-msg__thread \{\s*appearance: none;\s*flex: none;\s*display: flex;\s*flex-direction: row;\s*justify-content: flex-start;/);
  // her word (round three): "we have a way to select messages on the left but then repeat the title at the top": no
  // head; and no voices, in character only
  assert.doesNotMatch(css.slice(start, end).replace(/\/\*[\s\S]*?\*\//g, ""), /\.bi-msg__(head|title|kind|voice|voices)\b/);
  assert.doesNotMatch(app, /data-msg-head|bi-msg__head/);
  // the GM's character threads name the character and whom they are with, on two lines
  assert.match(css, /\.bi-msg__thread\.is-two \{ height: 40px; \}/);
  assert.match(css, /\.bi-msg__keys \{ display: flex; align-items: center; justify-content: space-between; gap: 8px; \}/);
  assert.doesNotMatch(app, /role="listitem"|role="list"/, "a thread is a button a screen reader can press");
  assert.match(app, /aria-current="true"/);
});
