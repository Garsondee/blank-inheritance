/**
 * Luck Throws in Foundry (design/stagecraft/luck.md): a GM's macro picks a player, every screen drops to black and brings out
 * the prize wheel (render/luck-wheel.mjs), only that player can grab and spin it, and every screen plays the same spin.
 * Ingram, 2026-11-29: "Imagine there is a macro button, I the GM can click it and select a player. The UI and screen would
 * fade to black for everyone including the GM ... the player who is chosen for this is the only one with a visible mouse
 * cursor and they can grab the wheel"; "make it really fun ... a gag for the players".
 *
 * It rides the module's own socket (socket.mjs), on its own listener, so it works on any scene, stage or none: Foundry's
 * server vouches for who sent each message, and core/luck.mjs#mayAct decides who may do what by that, on every screen, so a
 * player's screen that is not the chosen one can neither grab the wheel (it never takes the pointer) nor spin it (its
 * messages are refused everywhere). A spin is sent as its numbers, played from a moment on the server's clock
 * (game.time.serverTime, the same on every screen; memory note clocks-differ-across-screens). The chat line that keeps the
 * result is written by the acting GM alone (game.users.activeGM), and so is the macro.
 */

import { openChannel } from "./socket.mjs";
import { OUTCOMES, RATING_WORDS, CURTAIN, CUE_LEVEL, MUSIC, arrange, spinOf, nudgeOf, mayAct, makesMacro } from "../core/luck.mjs";
import { LuckWheel } from "../render/luck-wheel.mjs";
import { cover } from "./cover.mjs";
import { hush, musicIn, musicOut } from "./luck-music.mjs";

const NS = "stagecraft";
const CUES = `modules/${NS}/assets/luck`;
const now = () => (globalThis.game?.time?.serverTime ?? Date.now()) / 1000;
const say = (key, data) => (data ? game.i18n.format(key, data) : game.i18n.localize(key));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);

let channel = null;
let current = null;            // { id, player, wheel, outcomes }
const recorded = new Set();    // spins the acting GM has written into the chat
let sounds = null;             // the cues there are files for (assets/luck/sounds.json)
let announce = () => {};       // tells the world a wheel landed: the module's hook, handed in by the entry (stagecraft.mjs)

/**
 * On every screen, at "ready": listen for the wheel, and, on the acting GM's, make the macro if it is not there. `landed`
 * is told of every wheel that comes to rest on this screen (the entry raises the module's hook with it).
 */
export function installLuck({ landed = () => {} } = {}) {
  announce = landed;
  channel = openChannel((message, sender) => { if (message?.type === "wheel") receive(message, sender); });
  ensureMacro().catch((err) => console.warn(`${NS} | could not make the Luck Throw macro`, err));
}

function send(message) { channel?.send(message); }

/* ---------------------------------------------------------------- the GM's side */

/** The macro's button: a GM picks who is pushing their luck, and what they ask, and the wheel comes out. */
export async function chooseLuck() {
  if (!game.user?.isGM) return false;
  const players = game.users.filter((u) => !u.isGM && u.active);
  if (!players.length) { ui.notifications?.warn(say("STAGECRAFT.Luck.NoPlayers")); return false; }
  const options = players.map((u) => `<option value="${u.id}">${esc(u.character?.name ?? u.name)}${u.character ? ` (${esc(u.name)})` : ""}</option>`).join("");
  const content = `<div class="form-group"><label>${esc(say("STAGECRAFT.Luck.ChoosePlayer"))}</label><select name="player">${options}</select></div>`
    + `<div class="form-group"><label>${esc(say("STAGECRAFT.Luck.ChooseAsk"))}</label><input type="text" name="ask" maxlength="140" placeholder="${esc(say("STAGECRAFT.Luck.ChooseAskHint"))}"></div>`;
  const picked = await foundry.applications.api.DialogV2.prompt({
    window: { title: say("STAGECRAFT.Luck.ChooseTitle"), icon: "fa-solid fa-dharmachakra" },
    content,
    ok: { label: say("STAGECRAFT.Luck.ChooseGo"), callback: (event, button) => ({ player: button.form.elements.player.value, ask: button.form.elements.ask.value }) },
    rejectClose: false
  });
  return picked?.player ? startLuck(picked.player, picked.ask) : false;
}

/** Bring the wheel out for `playerId`, on every screen. A GM's only. */
export function startLuck(playerId, ask = "") {
  if (!game.user?.isGM) return false;
  const user = game.users.get(playerId);
  if (!user || user.isGM) return false;
  const message = {
    type: "wheel", op: "start", id: foundry.utils.randomID(), player: user.id,
    name: user.character?.name ?? user.name, colour: user.color?.css ?? (typeof user.color === "string" ? user.color : "#d2a752"),
    ask: String(ask ?? "").trim().slice(0, 140), at: now() + 0.4, outcomes: arrange(OUTCOMES)
  };
  send(message);
  open(message);
  return true;
}

/** Put the wheel away, on every screen. A GM's only. */
export function closeLuck() {
  if (!game.user?.isGM || !current) return false;
  const message = { type: "wheel", op: "close", id: current.id, at: now() + 0.05 };
  send(message);
  current.wheel.close(message.at);
  return true;
}

/* ---------------------------------------------------------------- every screen */

/** A message about the wheel, honoured only from who may send it (core/luck.mjs#mayAct, the sender as the server vouches). */
function receive(m, sender) {
  const user = game.users.get(sender);
  const player = m.op === "start" ? m.player : current?.player;
  if (!mayAct(m.op, { sender, player, senderIsGM: !!user?.isGM })) return;
  if (m.op === "start") { if (validStart(m)) open(m); return; }
  if (!current || m.id !== current.id) return;
  if (m.op === "hold" && Number.isFinite(m.turn)) current.wheel.hold(m.turn);
  else if (m.op === "hand" && [m.x, m.y].every(Number.isFinite)) current.wheel.handAtShare(m.x, m.y, m.grip);
  else if (m.op === "spin" && validSpin(m.spin, current.outcomes.length) && Number.isFinite(m.at)) current.wheel.throw(m.spin, m.at);
  else if (m.op === "close" && Number.isFinite(m.at)) current.wheel.close(m.at);
  else if (m.op === "again") current.wheel.again();
  else if (m.op === "nudge" && validSpin(m.spin, current.outcomes.length) && Number.isFinite(m.at)) current.wheel.nudge(m.spin, m.at);
  else if (m.op === "accept" && Number.isInteger(m.wedge)) accepted(current, m.wedge);
}

/* ---------------------------------------------------------------- the GM's last word on a landed wheel */

/** The chosen player may throw it once more; nothing was recorded. A GM's only. */
function againLuck(m, wheel) {
  if (!game.user?.isGM) return;
  send({ type: "wheel", op: "again", id: m.id });
  wheel.again();
}

/** Turn the landed wheel a wedge, `dir` +1 or -1, on every screen; it lands there instead. A GM's only. */
function nudgeLuck(m, wheel, dir) {
  if (!game.user?.isGM || !wheel.settled || wheel.accepted) return;
  const spin = nudgeOf({ from: wheel.turn, n: m.outcomes.length, dir });
  const message = { type: "wheel", op: "nudge", id: m.id, spin, at: now() };
  send(message);
  wheel.nudge(spin, message.at);
}

/** The result stands: every screen marks it accepted, and it is recorded (the hook, and the chat line). A GM's only. */
function acceptLuck(m, wheel) {
  if (!game.user?.isGM || !wheel.settled || wheel.accepted) return;
  const wedge = wheel.spin?.wedge;
  if (!Number.isInteger(wedge)) return;
  send({ type: "wheel", op: "accept", id: m.id, wedge });
  accepted(current, wedge);
}

/** On every screen, the accepted wedge: the wheel marks it, and the result is recorded once. */
function accepted(cur, wedge) {
  if (!cur || cur.wheel.spin?.wedge !== wedge) return;
  const outcome = cur.wheel.accept();
  if (outcome) recordLuck(cur.m, outcome);
}

function validStart(m) {
  return typeof m.id === "string" && typeof m.player === "string" && Number.isFinite(m.at) && Array.isArray(m.outcomes)
    && m.outcomes.length >= 2 && m.outcomes.length <= 64 && m.outcomes.every((o) => o && typeof o.text === "string" && typeof o.rating === "string");
}

function validSpin(s, n) {
  return !!s && [s.from, s.distance, s.duration, s.wedge].every(Number.isFinite) && s.duration > 0 && s.duration < 30
    && Number.isInteger(s.wedge) && s.wedge >= 0 && s.wedge < n;
}

/** The wheel on this screen: the chosen player's takes the pointer, a GM's has the small controls, every other only watches. */
async function open(m) {
  current?.wheel.dispose();
  current = null;
  await Promise.all([loadSounds(), document.fonts?.load?.('700 40px "Modesto Condensed"').catch(() => {})]);
  const wheel = new LuckWheel({
    outcomes: m.outcomes, player: { id: m.player, name: m.name, colour: m.colour }, ask: m.ask ?? "",
    thrower: game.user.id === m.player, isGM: !!game.user.isGM, now, words: say, sound: cue,
    onHold: (turn) => send({ type: "wheel", op: "hold", id: m.id, turn }),
    onHand: (x, y, grip) => send({ type: "wheel", op: "hand", id: m.id, x, y, grip: !!grip }),
    onThrow: (spin) => throwIt(m, wheel, spin),
    onSpinFor: () => { if (game.user.isGM) throwIt(m, wheel, spinOf({ from: wheel.turn, omega: 1.3 + Math.random() * 2.2, n: m.outcomes.length, nudge: Math.random() - 0.5 })); },
    onClose: () => closeLuck(),
    onAgain: () => againLuck(m, wheel),
    onNudge: (dir) => nudgeLuck(m, wheel, dir),
    onAccept: () => acceptLuck(m, wheel)
  });
  wheel.begin(m.at);
  // the stage beneath rests while the wheel is up: drawn unseen, it made the wheel slow and jerky (2026-11-29)
  const uncover = cover();
  const dispose = wheel.dispose.bind(wheel);
  // the scene's own sound comes back as the curtain lifts, whatever put the wheel away
  wheel.dispose = () => { uncover(); musicOut(); hush(false, MUSIC.back); dispose(); };
  wheel.root.dataset.luck = m.id;          // for checks (tools/stagecraft/luck-rig-check.mjs)
  current = { id: m.id, player: m.player, wheel, outcomes: m.outcomes, m };
  // tidied away once the curtain has lifted again
  const watch = setInterval(() => {
    if (current?.wheel !== wheel) { clearInterval(watch); return; }
    if (wheel.gone) { wheel.dispose(); current = null; clearInterval(watch); }
  }, 250);
}

/** A spin, sent to every screen as its numbers and played here too, all from the same moment on the server's clock. */
function throwIt(m, wheel, spin) {
  // from the moment of letting go: a lead here froze the wheel on the thrower's screen (her word, 2026-11-29: "the moment it
  // starts to spin it spends time frozen first"); the screens that hear it late catch up smoothly (LuckWheel#throw)
  const message = { type: "wheel", op: "spin", id: m.id, spin, at: now() };
  send(message);
  wheel.throw(spin, message.at);
}

/**
 * The GM accepted it: the hook on every screen; the chat line, once, from the acting GM. Until 2026-11-29 this was done as
 * the wheel came to rest; the GM now has the last word first (respin, a wedge either way), and Accept records it.
 */
function recordLuck(m, outcome) {
  announce({ id: m.id, player: m.player, name: m.name, ask: m.ask ?? "", outcome: { id: outcome.id, rating: outcome.rating, text: outcome.text } });
  if (!game.users.activeGM?.isSelf || recorded.has(m.id)) return;
  recorded.add(m.id);
  const content = `<div class="stagecraft-luck-chat"><div class="stagecraft-luck-chat-who">${esc(say("STAGECRAFT.Luck.ChatSpun", { name: m.name }))}</div>`
    + (m.ask ? `<div class="stagecraft-luck-chat-ask">“${esc(m.ask)}”</div>` : "")
    + `<div class="stagecraft-luck-chat-rating stagecraft-luck-${esc(outcome.rating)}">${esc(RATING_WORDS[outcome.rating] ?? outcome.rating)}</div>`
    + `<div class="stagecraft-luck-chat-text">${esc(outcome.text)}</div></div>`;
  ChatMessage.create({ content, speaker: { alias: say("STAGECRAFT.Luck.Title") }, flags: { [NS]: { luck: { id: m.id, player: m.player, outcome: outcome.id } } } })
    .catch((err) => console.warn(`${NS} | could not keep the Luck Throw in the chat`, err));
}

/* ---------------------------------------------------------------- the sounds, silent until there are files for them */

/** The cues there are files for: assets/luck/sounds.json, { "<cue>": "<file in that folder>" }; none yet, none played. */
async function loadSounds() {
  if (sounds) return sounds;
  try {
    const r = await fetch(`${CUES}/sounds.json`, { cache: "no-cache" });
    const list = r.ok ? await r.json() : {};
    sounds = Object.fromEntries(Object.entries(list).filter(([k, v]) => !k.startsWith("_") && typeof v === "string" && v));
  } catch { sounds = {}; }
  return sounds;
}

/**
 * A moment in the wheel, on this screen: its sound, and the music round it. The curtain falling hushes the scene; the wheel
 * shown brings its music in; the wheel put away takes it out (her word, 2026-11-29: "fade down the music playing in the scene during the Fade to black and slowly fade in quietly the music I've downloaded").
 */
function cue(name) {
  if (name === "luck-curtain") hush(true, CURTAIN.down);
  else if (name === "luck-reveal") musicIn(sounds?.["luck-music"] ? `${CUES}/${sounds["luck-music"]}` : null, interfaceVolume());
  else if (name === "luck-close") musicOut();
  play(name);
}

function interfaceVolume() {
  try { return Number(game.settings.get("core", "globalInterfaceVolume") ?? 0.5); } catch { return 0.5; }
}

/** Play a cue on this screen alone (every screen plays its own, in time with its own wheel). */
function play(cue) {
  const file = sounds?.[cue];
  if (!file) return;
  try {
    const volume = CUE_LEVEL * interfaceVolume();
    foundry.audio.AudioHelper.play({ src: `${CUES}/${file}`, volume, loop: false }, false);
  } catch { /* a sound that cannot play is simply not heard */ }
}

/* ---------------------------------------------------------------- the macro */

/**
 * The GM's button, made once: a script macro that opens the chooser. Only on a full Gamemaster's screen, the designated one
 * (core/luck.mjs#makesMacro): never an Assistant's, so a helper's login never writes the world.
 */
async function ensureMacro() {
  if (!makesMacro({ role: game.user?.role, designated: !!game.users.activeGM?.isSelf, gamemaster: CONST.USER_ROLES.GAMEMASTER })) return;
  if (game.macros.some((m) => m.getFlag?.(NS, "luck"))) return;
  await Macro.create({
    name: say("STAGECRAFT.Luck.MacroName"), type: "script", img: "icons/svg/d20-highlight.svg",
    command: "game.modules.get(\"stagecraft\")?.api?.luck?.choose();", flags: { [NS]: { luck: true } }
  });
}

/** For checks: the wheel on this screen, if it is out. */
export function luckNow() { return current; }
