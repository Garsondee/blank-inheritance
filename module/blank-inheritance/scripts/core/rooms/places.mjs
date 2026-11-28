/**
 * What the six have found at a place, kept between visits (design/stagecraft/rooms.md §8.5, the Book Agent's to place).
 * Pure.
 *
 * It lives in one world setting of its own, `roomsPlaces` (foundry/rooms/live.mjs), keyed by the place's id, which is
 * also its plan's: `{ v, places: { <place id>: { found, revealed, unfolded, wayStates, at } } }`. A reset leaves it
 * alone (core/admin.mjs KEPT_SETTINGS), as §8.5 asks: the Counting House the six searched in Episode Six is the same
 * building when they come back to it, whichever scene brings them. It holds ids, as the plan's own file does, and no
 * word of what is hidden: what a secret check found reaches it only once the GM has revealed it on the plan.
 *
 * Written when the plan is taken down (Back to the stage) and read when a building is put up fresh, into Stagecraft's
 * start state (`startState(plan, { arrive, tokens, found, revealed, unfolded })`, then each way's state).
 */

export const PLACES_VERSION = 1;
export const emptyPlaces = () => ({ v: PLACES_VERSION, places: {} });

const ids = (list) => [...new Set((Array.isArray(list) ? list : []).filter((x) => typeof x === "string" && x))].sort();

/** The stored record made safe to read: an older or broken one is replaced, not trusted. */
export function normalizePlaces(raw) {
  if (!raw || typeof raw !== "object" || raw.v !== PLACES_VERSION || !raw.places || typeof raw.places !== "object") return emptyPlaces();
  const places = {};
  for (const [id, p] of Object.entries(raw.places)) {
    if (!p || typeof p !== "object") continue;
    places[id] = {
      found: ids(p.found),
      revealed: ids(p.revealed),
      unfolded: ids(p.unfolded),
      wayStates: p.wayStates && typeof p.wayStates === "object" ? { ...p.wayStates } : {},
      at: p.at ?? null
    };
  }
  return { v: PLACES_VERSION, places };
}

/**
 * Keep what the table has found at a place, from the stage's state as the plan is taken down: the rooms found, the
 * hidden ways revealed, the floors unfolded, and each way's state (a door forced open stays open). Returns a new record.
 */
export function rememberPlace(record, placeId, state, { at = null } = {}) {
  if (!placeId || !state) return normalizePlaces(record);
  const base = normalizePlaces(record);
  return {
    ...base,
    places: {
      ...base.places,
      [placeId]: { found: ids(state.rooms), revealed: ids(state.revealed), unfolded: ids(state.floors), wayStates: { ...(state.wayStates ?? {}) }, at }
    }
  };
}

/** What the table already knows of a place, for the start state when it is put up again: empty lists when it is new. */
export function placeMemory(record, placeId) {
  const p = normalizePlaces(record).places[placeId];
  return p ? { found: p.found, revealed: p.revealed, unfolded: p.unfolded, wayStates: p.wayStates } : { found: [], revealed: [], unfolded: [], wayStates: {} };
}

/** Forget one place (a playtest run again from its start), or every place when no id is given. */
export function forgetPlace(record, placeId = null) {
  if (!placeId) return emptyPlaces();
  const base = normalizePlaces(record);
  const { [placeId]: _gone, ...rest } = base.places;
  return { ...base, places: rest };
}
