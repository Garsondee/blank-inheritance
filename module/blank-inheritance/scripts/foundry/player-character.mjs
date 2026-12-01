/**
 * A player's own character, read from the world: the Foundry half of core/player-character.mjs (round four,
 * Ingram, 1 Dec 2026: "An assigned character would be any character which you (the player) have full ownership of").
 *
 * Every reader in the module asks characterOf(user) instead of reading `user.character`. Only the admin panel's
 * bookkeeping of Foundry's own assignment (admin-actions.mjs) still touches that field directly, because there it is
 * the field itself being kept, not the question "whose character is this".
 *
 * Ownership is read from the WORLD actor's own map (core/ownership.mjs, rule 3: never a token's synthetic copy).
 */
import { PLAYER_CHARACTER_TYPE, TOKEN_IN_SCENE, ownsOutright, pickPlayerCharacter } from "../core/player-character.mjs";

/** The player's own character (an Actor), or null. A GM keeps Foundry's assignment as it is. */
export function characterOf(user) {
  if (!user) return null;
  const assigned = user.character ?? null;
  if (user.isGM) return assigned;
  const owned = (globalThis.game?.actors?.contents ?? [])
    .filter((a) => a.type === PLAYER_CHARACTER_TYPE && ownsOutright(a._source?.ownership ?? a.ownership, user.id));
  if (!owned.length) return assigned; // nothing owned outright: Foundry's assignment, as the module read it before
  const ownedIds = owned.map((a) => a.id);
  const inSceneIds = TOKEN_IN_SCENE && owned.length > 1
    ? ownedIds.filter((id) => canvas?.scene?.tokens?.some((t) => t.actorId === id))
    : null;
  const id = pickPlayerCharacter({ assignedId: assigned?.id ?? null, ownedIds, inSceneIds });
  if (!id) return null;
  return id === assigned?.id ? assigned : (game.actors.get(id) ?? null);
}
