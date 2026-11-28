/**
 * The reaction window and the reaction flash (pure; foundry/reaction-window.mjs sends, listens and shows).
 *
 * Ingram, 28 November 2026, after the first live combat test: "perhaps we could make something flash on screen to show
 * that you ARE taking a reaction to a player's move so that they understand what just happened", and "I had a thought
 * about using a popup dialogue which would alert both the GM and the player involved that there is a chance to use a
 * reaction in a valid way. If we can do this effectively we can give players the chance to choose each time if they
 * react or not BEFORE you continue the turn." Then: the pause is for "when an enemy gets a reaction" OR "when a player
 * could get a reaction".
 *
 * Both travel by the module socket. The flash is public (it names a reaction everyone is about to see), so it goes to
 * every connected user. The offer goes only to the PC's owners and the connected GMs (Foundry 14's server delivers a
 * module socket message only to the users named in `recipients`): the first answer, React or Pass, goes back to the
 * agent who asked, and the agent closes everyone else's dialog.
 */

export const WATCHER_FLASH = "watcher-flash";
export const WATCHER_OFFER = "watcher-offer";
export const WATCHER_ANSWER = "watcher-answer";
export const WATCHER_OFFER_CLOSE = "watcher-offer-close";

/** The house banner's kinds (foundry/sting.mjs#showNotice). */
export const FLASH_KINDS = ["info", "caution", "alert"];
export const ANSWERS = ["react", "pass"];

const clip = (text, max) => {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

/** The flash's words for a reaction being taken: "REACTION · Nodocite Gunner: Warpwave". */
export function reactionFlashText(name, reaction) {
  return clip(`Reaction · ${clip(name, 40)}: ${clip(reaction, 40)}`, 90);
}

/** A flash message: a banner kind and a short text. Unknown kinds become "alert". */
export function flashMessage({ kind = "alert", text } = {}) {
  if (!text) throw new Error("a flash needs its text");
  return { type: WATCHER_FLASH, kind: FLASH_KINDS.includes(kind) ? kind : "alert", text: clip(text, 90) };
}

/** Everyone connected but the sender: the flash is for the whole table. */
export function everyoneRecipients(users, selfId = null) {
  return (users ?? []).filter((u) => u?.active && u.id !== selfId).map((u) => u.id);
}

/**
 * Who is asked about a PC's reaction: its connected owners who are players, and the connected GMs, never the sender.
 * A PC with no player connected (or none at all) is asked of the GMs alone.
 * @param {Array<{id, isGM, active}>} users
 * @param {string[]} ownerIds  users with OWNER on the PC's actor
 */
export function offerRecipients(users, ownerIds = [], selfId = null) {
  const owners = new Set(ownerIds ?? []);
  return (users ?? [])
    .filter((u) => u?.active && u.id !== selfId && (u.isGM || owners.has(u.id)))
    .map((u) => u.id);
}

/** The offer sent to those recipients. `id` ties the answer to it. */
export function offerMessage({ id, tokenId = null, pcName, reaction, enemyName, what }) {
  if (!id || !pcName || !reaction || !enemyName) throw new Error("an offer needs its id, the PC, the reaction and the enemy");
  return {
    type: WATCHER_OFFER, id: String(id), tokenId,
    pcName: clip(pcName, 40), reaction: clip(reaction, 40), enemyName: clip(enemyName, 40), what: clip(what ?? "", 140)
  };
}

/** The dialog's sentence: "Tough is about to move out of your reach. Dae may react: Nimbus Surge." */
export function offerText(offer) {
  return `${offer.enemyName} ${offer.what || "acts"}. ${offer.pcName} may react: ${offer.reaction}.`;
}

/** An answer, or null if it isn't one. */
export function answerMessage({ id, answer }) {
  if (!id || !ANSWERS.includes(answer)) return null;
  return { type: WATCHER_ANSWER, id: String(id), answer };
}
export function parseAnswer(message) {
  if (message?.type !== WATCHER_ANSWER) return null;
  return answerMessage(message);
}
