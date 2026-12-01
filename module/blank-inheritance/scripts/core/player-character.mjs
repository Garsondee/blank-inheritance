/**
 * Which character is a player's own: the pure half (round four, Ingram, 1 Dec 2026).
 *
 * Her words: "An assigned character would be any character which you (the player) have full ownership of. At the
 * moment I have a user Pippa and their assigned character but the UI / UX doesn't think these match." The module read
 * Foundry's `user.character` alone, the one field set in Foundry's User Configuration, so a player who owned a
 * character that had never been picked there had none, as far as the deck, the comms, the checks and the rooms knew.
 *
 * The rule, in order:
 *   1. the character Foundry has assigned to them, when they own it;
 *   2. else the one character they own outright (OWNER on its own ownership map, never through "default"), when
 *      there is exactly one;
 *   3. [a hook, off: TOKEN_IN_SCENE] else, of the characters they own, the one whose token is on the scene in front
 *      of them, when exactly one is. She foresaw the case ("the players will have flashback characters and we'll need
 *      to solve for that"): a player who owns their pilot and a flashback character owns two. Left off until she
 *      decides how a flashback is chosen;
 *   4. else whatever Foundry has assigned (owned or not, as the module read it before), or nobody.
 *
 * foundry/player-character.mjs#characterOf gathers the ids from the world and is what every reader calls.
 */

/** The flashback hook (rule 3). Off until Ingram decides how a player's flashback character is chosen. */
export const TOKEN_IN_SCENE = false;

/** sf2e's player-character actor type: the only kind counted as somebody's own. */
export const PLAYER_CHARACTER_TYPE = "character";

/** CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER. */
export const OWNER = 3;

/** True when the user owns the actor outright, on the actor's own ownership map (never "default", never INHERIT). */
export function ownsOutright(ownership, userId) {
  return Boolean(userId) && ownership?.[userId] === OWNER;
}

/**
 * The id of a player's own character, or null.
 * @param {object} input
 * @param {string|null} input.assignedId  Foundry's assignment (user.character), if any
 * @param {string[]} input.ownedIds        the player-character actors the user owns outright
 * @param {string[]|null} input.inSceneIds of those, the ones with a token on the viewed scene (read only when the hook is on)
 * @param {boolean} [input.tokenInScene]   the hook's switch; TOKEN_IN_SCENE unless a test says otherwise
 */
export function pickPlayerCharacter({ assignedId = null, ownedIds = [], inSceneIds = null, tokenInScene = TOKEN_IN_SCENE } = {}) {
  const owned = [...new Set(ownedIds.filter(Boolean))];
  if (assignedId && owned.includes(assignedId)) return assignedId;
  if (owned.length === 1) return owned[0];
  if (tokenInScene && owned.length > 1 && Array.isArray(inSceneIds)) {
    const here = owned.filter((id) => inSceneIds.includes(id));
    if (here.length === 1) return here[0];
  }
  return assignedId ?? null;
}
