/**
 * What the six have found at each place, kept between visits (design/stagecraft/rooms.md §8.5; core/rooms/places.mjs is
 * the rule). One world setting, `roomsPlaces`, written by the GM's screen alone, and kept across a reset
 * (core/admin.mjs KEPT_SETTINGS). It holds ids only, never a word of what is hidden.
 */

import { emptyPlaces, normalizePlaces, rememberPlace, placeMemory, forgetPlace } from "../../core/rooms/places.mjs";

const MODULE_ID = "blank-inheritance";
export const SETTING_PLACES = "roomsPlaces";

export function registerRoomsPlaces() {
  game.settings.register(MODULE_ID, SETTING_PLACES, { scope: "world", config: false, type: Object, default: emptyPlaces() });
}

const stored = () => {
  try {
    return normalizePlaces(game.settings.get(MODULE_ID, SETTING_PLACES));
  } catch {
    return emptyPlaces();
  }
};

/** What the table already knows of a place: `{ found, revealed, unfolded, wayStates }`. */
export const knownOfPlace = (placeId) => placeMemory(stored(), placeId);

/** Keep what the table has found at a place, from the stage's state (the GM's screen alone). */
export async function keepPlace(placeId, state) {
  if (!game.user?.isGM || !placeId || !state) return;
  await game.settings.set(MODULE_ID, SETTING_PLACES, rememberPlace(stored(), placeId, state, { at: Date.now() }));
}

/** Forget a place, so its next visit starts from the page (a playtest run again). */
export async function forgetKnownPlace(placeId) {
  if (!game.user?.isGM) return;
  await game.settings.set(MODULE_ID, SETTING_PLACES, forgetPlace(stored(), placeId));
}
