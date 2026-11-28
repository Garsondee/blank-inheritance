/**
 * Rooms mode's settings (design/stagecraft/rooms.md §8.5, §11):
 *
 *   roomsMode     the world's switch, off by default and kept across a reset: until a GM turns it on, no screen is allowed
 *                 to show a plan, so a deploy shows the table nothing of a feature still being built (the Boss, 28 November
 *                 2026). In Foundry's own settings, as Dynamic music is.
 *   roomsLive     the live record of the building on the screen (core/rooms/live.mjs): one GM-written world setting every
 *                 screen draws from, as the choice prompt's is. A reset clears it.
 *   roomsDesk     the GM's own, on her browser alone: what this building's secret checks found and what each was told,
 *                 for her desk until she reveals it. Never in a world setting, so no other screen holds it.
 */

import { emptyRoomsLive, ROOMS_LIVE_VERSION } from "../../core/rooms/live.mjs";

const MODULE_ID = "blank-inheritance";
export const SETTING_MODE = "roomsMode";
export const SETTING_LIVE = "roomsLive";
export const SETTING_DESK = "roomsDesk";

export function registerRoomsSettings({ onMode = () => {}, onLive = () => {} } = {}) {
  game.settings.register(MODULE_ID, SETTING_MODE, {
    name: "BLANKINHERITANCE.Settings.RoomsMode.Name",
    hint: "BLANKINHERITANCE.Settings.RoomsMode.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    onChange: onMode
  });
  game.settings.register(MODULE_ID, SETTING_LIVE, { scope: "world", config: false, type: Object, default: emptyRoomsLive(), onChange: onLive });
  game.settings.register(MODULE_ID, SETTING_DESK, { scope: "client", config: false, type: Object, default: { live: null, results: [], found: [] } });
}

/** Is rooms mode switched on in this world? */
export function roomsModeOn() {
  try {
    return game.settings.get(MODULE_ID, SETTING_MODE) === true;
  } catch {
    return false;
  }
}

/** The building on the screen now, or null. */
export function currentLive() {
  try {
    const stored = game.settings.get(MODULE_ID, SETTING_LIVE);
    return stored && typeof stored === "object" ? stored.live ?? null : null;
  } catch {
    return null;
  }
}

/** Write the live record (the GM's screen alone). */
export async function writeLive(live) {
  if (!game.user?.isGM) return null;
  await game.settings.set(MODULE_ID, SETTING_LIVE, { v: ROOMS_LIVE_VERSION, live });
  return live;
}

/** The GM's own desk record for a building: its results and the hidden things found, on this browser. */
export function deskRecord(liveId) {
  try {
    const stored = game.settings.get(MODULE_ID, SETTING_DESK);
    return stored?.live === liveId ? { results: stored.results ?? [], found: stored.found ?? [] } : { results: [], found: [] };
  } catch {
    return { results: [], found: [] };
  }
}

export async function writeDeskRecord(liveId, { results = [], found = [] } = {}) {
  if (!game.user?.isGM) return;
  await game.settings.set(MODULE_ID, SETTING_DESK, { live: liveId, results, found });
}
