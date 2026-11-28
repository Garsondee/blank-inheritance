/**
 * Rooms mode's half of the adventure's one bridge to Stagecraft (design/stagecraft/rooms.md §11). The bridge is
 * stagecraft-bridge.mjs and its siblings named stagecraft-*.mjs, the only files of the adventure that may name the module
 * (test/stagecraft-boundary.test.mjs, rule 3). Everything the adventure does with Stagecraft's floor plan passes through
 * here: allowing it on this screen, drawing this screen's view of a building, taking it down, hearing a press on it, the
 * plan's file and a scene's rooms entry, and the stage's own rules (where anybody can go, what a round's moves find, what
 * each seat may see), which the adventure is given and never works out for itself.
 *
 * The round, the record, the secret checks and the GM's desk are the adventure's own (foundry/rooms/).
 */

import { MODULE_ID } from "./stage-store.mjs";
import { fetchModuleJson } from "./io.mjs";
import { loadStages } from "./stagecraft-bridge.mjs";
import { STAGECRAFT_ID as NS, entryFor } from "../core/stagecraft-bridge.mjs";
import { roomsEntryOf, roomsObstacles } from "../core/rooms/live.mjs";

const rooms = () => game.modules.get(NS)?.api?.rooms ?? null;

/** A window's box on screen, if it is open and shown; else null. */
function boxOf(el) {
  if (!el || el.hidden || el.classList?.contains("minimized")) return null;
  const r = el.getBoundingClientRect?.();
  return r && r.width > 0 && r.height > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
}

// the size this screen's corner window last had, so the corner the plan keeps clear is the window's own (roomsObstacles)
let cornerSize = null;

/**
 * Rooms mode's windows, for the plan to keep clear of (core/rooms/live.mjs#roomsObstacles): this seat's corner window
 * (a player's round prompt, the GM's desk), its activity menu, and the corner itself while that window is shut. Nothing
 * while no plan is up.
 */
function roomsWindowsNow() {
  if (!roomsShowing()) return [];
  const seat = game.user?.isGM ? "gm" : "player";
  const own = boxOf(document.querySelector(seat === "gm" ? "#bi-rooms-desk" : ".bi-choice-window--rooms"));
  if (own) cornerSize = own;
  const open = [boxOf(document.querySelector("#bi-rooms-activity"))];
  return roomsObstacles({ seat, own, open, last: cornerSize });
}

Hooks.once(`${NS}.ready`, (api) => api?.rooms?.setObstacles?.(roomsWindowsNow));

/** Is Stagecraft here, with rooms mode in it? */
export const roomsAvailable = () => typeof rooms()?.show === "function" && !!rooms()?.core;

/** The stage's rules for a plan, pure (Stagecraft's core/rooms.mjs), or null when Stagecraft is not here. */
export const roomsCore = () => rooms()?.core ?? null;

/** Allow rooms mode on this screen, or withdraw it (which takes down a plan that is up), as the adventure's setting says. */
export function allowRoomsMode(on) {
  return rooms()?.allow?.(!!on) ?? false;
}

/** Draw this screen's view of a building: `{ plan, state, seat, tokens, picks, targets, mine }`. Returns whether it is up. */
export function drawRooms(payload) {
  const api = rooms();
  if (!api) return false;
  return api.showing() ? api.update(payload) : api.show(payload);
}

/** Take the plan down on this screen: the stage and its cards come back. */
export function hideRooms() {
  return rooms()?.hide() ?? false;
}

/** Is a plan up on this screen? */
export const roomsShowing = () => !!rooms()?.showing();

/** The drawing as it stands on this screen (its report), for checks. */
export const roomsDrawn = () => rooms()?.drawn?.() ?? null;

/**
 * A press on the plan, on the screen that pressed it: `fn({ landing, way, token, user, scene })`. A room gives its landing,
 * a way its id as this screen knows it, a stair's chip both, a token its id. Returns the hook's id.
 */
export function onRoomPressed(fn) {
  return Hooks.on(`${NS}.roomClicked`, fn);
}

const plans = new Map();

/** A plan by its id (`stagecraft/plans/<id>.json` in the adventure's folder), loaded once and kept. Null if it cannot be read. */
export async function loadPlan(id) {
  if (!id) return null;
  if (plans.has(id)) return plans.get(id);
  try {
    const plan = await fetchModuleJson(`stagecraft/plans/${id}.json`);
    const problems = rooms()?.core?.checkPlan?.(plan) ?? [];
    if (problems.length) console.warn(`Blank Inheritance | the plan "${id}" has problems:`, problems);
    plans.set(id, plan);
    return plan;
  } catch (err) {
    console.warn(`Blank Inheritance | could not read the plan "${id}":`, err);
    return null;
  }
}

/** A plan already loaded on this screen (for a judge that must answer at once), or null. */
export const planLoaded = (id) => plans.get(id) ?? null;

/**
 * A scene's rooms entry (core/rooms/live.mjs#roomsEntry), or null when it has none: its GM Book page's `## Rooms`, the
 * story's half, merged over its stage's `rooms` in stages.json, the drawing's half (core/rooms/page.mjs#mergeRoomsEntry;
 * the page wins). The page is read on the GM's screen alone: a player's screen draws the words her screen publishes in
 * the live record (table.mjs), so nothing of the page is fetched there. With no page rooms, the stage's entry as it is.
 */
export async function roomsEntryFor(scene) {
  if (!scene) return null;
  const stages = await loadStages();
  const sourceId = scene.getFlag?.(MODULE_ID, "sourceId") ?? null;
  const stage = entryFor(stages, sourceId)?.rooms ?? null;
  let page = null;
  // a room's own picture (a scene-set `sub`, like the flood tunnel's ladder head) never carries its building's plan, though
  // it names the building's page as its brief
  if (game.user?.isGM && scene.getFlag?.(MODULE_ID, "kind") !== "sub") {
    try {
      const { bookPageFor } = await import("./book.mjs");
      page = (await bookPageFor(sourceId, { briefRef: scene.getFlag?.(MODULE_ID, "briefRef") ?? null }))?.rooms ?? null;
    } catch (err) {
      console.warn("Blank Inheritance | could not read the page's rooms:", err);
    }
  }
  return roomsEntryOf({ page, stage });
}
