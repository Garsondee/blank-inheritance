/**
 * The objectives on the deck: the left shoulder of every screen's deck shows them, one line each (design/objectives.md §3).
 *
 * Ingram, 2026-11-21: "I think we need to move the 'Objectives' system and put it in the lower UI rather than having it
 * floating. We could make it the default view instead of the 'Players / Cast' section at the bottom left and give the GM only a
 * button to either show the 'Players / Cast' or show objectives. For players just show the objectives there." The floating
 * tracker (top right, three sizes, a grip to drag it) is retired: it floated over the stage. Now:
 *
 *   - the GM's left shoulder shows the objectives by default, and a switch in its header shows the cast board instead;
 *   - a player's left shoulder shows their objectives by default. It held the player's dossier (armour, speed, Perception DC,
 *     hero and focus points, the Spells and Gear keys), not a list of players, so the same switch shows the dossier: taking
 *     it off every player's deck was more than she asked for;
 *   - a fight shows the other face (the turn order, the dossier) whatever was chosen, and the choice comes back after, as the
 *     floating tracker folded itself in a fight; O switches the faces, J opens the Journal;
 *   - a line opens the Journal on that objective (its giver, their words, every part, what it costs); new things light the
 *     lamp on the switch, and twelve seconds of the list on show counts as seen, as before.
 *
 * Each player's choice, the one they track and when they last looked are client settings: their own, never reset.
 */

import { deckShoulder, trackerModel } from "../core/objectives.mjs";
import { pageOf } from "../core/deck-layout.mjs";
import { currentMoment } from "./campaign-state.mjs";
import { objectiveStates } from "./objectives-store.mjs";

const MODULE_ID = "blank-inheritance";

export const SETTING_TRACKED = "objectivesTracked";
export const SETTING_SEEN = "objectivesLastSeen";
/** What the deck's left shoulder shows: "objectives" (the default) or "other" (the GM's cast, a player's dossier). */
export const SETTING_SHOULDER = "deckShoulder";
/** Lines a page, as the cast board (the deck's rule: nothing on it scrolls; it pages). */
export const OBJECTIVE_ROWS_PER_PAGE = 6;
/** How long the lamp stays lit, with the list on show, before this player counts as having seen it. */
const SEEN_AFTER_MS = 12000;

/** init: the three client settings. Client scope, so they are each player's own and never on the admin lists. */
export function registerObjectivesDeckSettings() {
  const client = { scope: "client", config: false, onChange: () => refreshObjectivesOnDeck() };
  game.settings.register(MODULE_ID, SETTING_TRACKED, { ...client, type: String, default: "" });
  game.settings.register(MODULE_ID, SETTING_SEEN, { ...client, type: String, default: "" });
  game.settings.register(MODULE_ID, SETTING_SHOULDER, { ...client, type: String, default: "objectives" });
}

const getSetting = (key, fallback) => {
  try {
    return game.settings.get(MODULE_ID, key) ?? fallback;
  } catch {
    return fallback;
  }
};

/** Is a fight running on the scene this screen is looking at? (Then the shoulder shows the turn order, or the dossier.) */
export const shoulderFighting = () => {
  const combat = game.combat;
  return Boolean(combat?.started) && (combat.scene?.id ?? canvas?.scene?.id) === canvas?.scene?.id;
};

/** What the left shoulder shows on this screen now: "objectives" or "other" (core/objectives.mjs#deckShoulder). */
export function shoulderNow({ followFight = true } = {}) {
  return deckShoulder(getSetting(SETTING_SHOULDER, "objectives"), { fighting: followFight && shoulderFighting() });
}

/**
 * The objectives for this screen's deck, a page of lines: the GM sees every open one, a player the group's and their own
 * character's (core/objectives.mjs#trackerModel). `memory` is the bar's own { page }, written back.
 */
export function deckObjectivesFor(memory = { page: 0 }) {
  const model = trackerModel(objectiveStates(), {
    userId: game.user.id,
    isGM: game.user.isGM,
    trackedId: getSetting(SETTING_TRACKED, "") || null,
    size: "lines",
    moment: currentMoment(),
    lastSeenIso: getSetting(SETTING_SEEN, "") || null,
    inCombat: false
  });
  const paged = pageOf(model.items, memory.page ?? 0, OBJECTIVE_ROWS_PER_PAGE);
  memory.page = paged.page;
  return { ...paged, count: model.count, empty: model.empty, lit: model.lit, ribbon: model.ribbons[0] ?? null };
}

let seenTimer = null;
/** The list is on show: if the lamp is lit, this player has seen what lit it twelve seconds from now. */
export function seenSoon(lit) {
  clearTimeout(seenTimer);
  if (lit) seenTimer = setTimeout(() => game.settings.set(MODULE_ID, SETTING_SEEN, new Date().toISOString()), SEEN_AFTER_MS);
}

/** O, or the switch: the other face of the shoulder. In a fight the fight's face shows whatever is chosen. */
export async function toggleShoulder(to = null) {
  const now = getSetting(SETTING_SHOULDER, "objectives");
  const next = to ?? (now === "objectives" ? "other" : "objectives");
  if (next !== now) await game.settings.set(MODULE_ID, SETTING_SHOULDER, next);
}

/** The Journal, on one objective (its Objectives tab). */
export async function openObjective(id) {
  const { openJournal } = await import("./journal.mjs");
  return openJournal({ tab: "objectives", select: id || null });
}

let pending = null;
/** Repaint the deck's left side soon: a burst of page updates (a chip that ticks and closes) becomes one render. */
export function refreshObjectivesOnDeck() {
  clearTimeout(pending);
  pending = setTimeout(() => import("./command-bar.mjs").then((m) => m.refreshCommandBar(["left"])).catch(() => {}), 60);
}
