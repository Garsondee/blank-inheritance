/**
 * Whether a roll is thrown on this screen, and what the cards do about it. Pure (dice.md §1, §3, §7.1, §12).
 *
 * The Foundry side (foundry/dice.mjs) gathers the facts: the message's dice and who may see them, the player's and the
 * GM's switches, whether another dice module is showing it, and what the adventure's chooser said. This file only
 * weighs them, so the rules are tested without Foundry.
 */

/** The four moods a card can show at a result (dice.md §7.1). */
export const MOODS = Object.freeze(["delight", "pleased", "annoyed", "upset"]);

/** The stage's own emotes for each mood, in the order they are shown. */
export const MOOD_EMOTES = Object.freeze({
  delight: Object.freeze(["sparkle", "laugh"]),
  pleased: Object.freeze(["pleased"]),
  annoyed: Object.freeze(["wince"]),
  upset: Object.freeze(["gloom"])
});

/** How long after the numbers face the table the roller reacts, and the gap between two emotes of one mood (seconds). */
export const REACT_AFTER = 0.35;
export const REACT_GAP = 1.6;

/** A message older than this when it arrives (a reload, a late joiner reading the log) is never thrown. */
export const FRESH_FOR = 10;

/**
 * Should this screen throw this roll? Returns null when it should, else the reason it should not (for the console).
 *
 * @param f.dice        the dice read from the message (core/dice/read.mjs#diceOf `dice`)
 * @param f.sight       core/dice/read.mjs#sightOf's answer for this screen
 * @param f.player      this player's "show dice" switch
 * @param f.world       the table's master switch (the GM's)
 * @param f.sceneOff    the scene's own "dice off" switch
 * @param f.stage       is a stage on this screen, able to draw dice?
 * @param f.other       is another dice module showing this roll?
 * @param f.age         seconds since the message was made
 * @param f.choice      what the chooser said: null (do not throw) or { from?, mood? }
 */
export function whyNot({ dice, sight, player = true, world = true, sceneOff = false, stage = true, other = false, age = 0, choice = null }) {
  if (!dice?.length) return "no dice";
  if (!world) return "dice are off for the table";
  if (!player) return "dice are off on this screen";
  if (!stage) return "no stage on this screen";
  if (sceneOff) return "dice are off for this scene";
  if (other) return "another dice module shows it";
  if (!(age <= FRESH_FOR)) return "an old message";
  if (!choice) return "the chooser passed";
  if (!sight || sight.look === "none") return "not for this screen";
  return null;
}

/**
 * Whether the stage on this screen can throw dice at all: one is running with its dice, and it is the 3D stage (the dice in
 * its own scene) or the plain stage in a browser with WebGL (the dice over it, render/three/dice-stage.mjs). Only a
 * browser with no WebGL at all cannot draw them. Was the 3D stage alone, so a screen on the plain stage never saw a roll
 * (Ingram, 29 November 2026, at the cold open: "no stagecraft scene should prevent dice being thrown").
 */
export function stageCanThrow({ running = false, hasDice = false, backend = null, webgl = false } = {}) {
  if (!running || !hasDice) return false;
  return backend === "three" || (backend === "flat" && webgl);
}

/**
 * How old a roll's message is, in seconds, by the server's own clock: its timestamp is the server's, so its age is read
 * against Foundry's synced server time (`game.time.serverTime`), never this computer's clock. Ingram's PC ran 12.4 s
 * ahead of the live server (measured 29 November 2026), so by her own clock every roll arrived "old" and was never thrown,
 * on the full 3D stage as anywhere. A message with no timestamp is new.
 */
export function messageAge(timestamp, serverNow) {
  if (!Number.isFinite(timestamp) || !Number.isFinite(serverNow)) return 0;
  return (serverNow - timestamp) / 1000;
}

/** The dice actually thrown: at most `most`, the kept ones first so a big pool still shows the numbers that count. */
export function capDice(dice, most = 40) {
  const n = Math.max(1, Math.floor(most));
  if (dice.length <= n) return dice;
  const kept = dice.filter((d) => d.kept !== false);
  const rest = dice.filter((d) => d.kept === false);
  return [...kept, ...rest].slice(0, n);
}

/** Does the total need a plate of its own? When it is not simply the number on the one kept die. */
export function needsPlate(dice, total) {
  if (!Number.isFinite(total)) return false;
  const kept = dice.filter((d) => d.kept !== false);
  if (kept.length !== 1) return kept.length > 1;
  const d = kept[0];
  const value = d.face === "tens" ? (d.result === 10 ? 0 : d.result * 10) : d.result;
  return value !== total;
}

/**
 * Who reacts, and how, a moment after the numbers are up (dice.md §7.1). Nothing when this screen may not read the
 * number (a smile would tell it), when there is no mood, or when nobody's card threw it.
 * Returns [{ card, emote, at }] with `at` in seconds after the numbers are up.
 */
export function reactionsOf({ mood, from, read, near = [] }) {
  if (!read || !from || !MOOD_EMOTES[mood]) return [];
  const out = MOOD_EMOTES[mood].map((emote, i) => ({ card: from, emote, at: REACT_AFTER + i * REACT_GAP }));
  // a critical either way gets a smaller echo from the party's cards standing near: one emote each, a beat later
  if (mood === "delight" || mood === "upset") {
    const echo = mood === "delight" ? "pleased" : "sweat";
    near.filter((id) => id !== from).slice(0, 3).forEach((card, i) => out.push({ card, emote: echo, at: REACT_AFTER + 0.5 + i * 0.25 }));
  }
  return out;
}
