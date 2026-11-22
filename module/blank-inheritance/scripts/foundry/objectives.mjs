/**
 * Objectives — the wiring (design/objectives.md, D057). Three calls from the module's entry point:
 *
 *   registerObjectives()   init: the deck's client settings, the O and J keys, and the hooks that keep the deck's objectives,
 *                          the Journal and the harvest export current
 *   startObjectives()      ready: the GM's client makes sure the entry exists (and repairs page ownership)
 *   remountObjectives()    canvasReady: the deck's objectives are drawn afresh
 *
 * The objectives are on every screen's deck, its left shoulder (foundry/objectives-deck.mjs). Until 2026-11-21 they were a
 * tracker floating at the top right; Ingram: "move the 'Objectives' system and put it in the lower UI rather than having it
 * floating".
 */

import { MODULE_ID } from "../core/objectives.mjs";
import { ensureObjectives, objectivesEntry, onObjectivePageCreated, scheduleObjectivesExport } from "./objectives-store.mjs";
import { refreshObjectivesOnDeck, registerObjectivesDeckSettings, toggleShoulder } from "./objectives-deck.mjs";
import { refreshJournal, toggleJournal } from "./journal.mjs";

const isObjectivePage = (page) => Boolean(page?.parent) && page.parent === objectivesEntry();

export function registerObjectives() {
  registerObjectivesDeckSettings();

  game.keybindings.register(MODULE_ID, "objectivesSize", {
    name: game.i18n.localize("BLANKINHERITANCE.Objectives.KeySize"),
    editable: [{ key: "KeyO" }],
    onDown: () => {
      toggleShoulder();
      return true;
    }
  });
  game.keybindings.register(MODULE_ID, "journal", {
    name: game.i18n.localize("BLANKINHERITANCE.Journal.Keybinding"),
    editable: [{ key: "KeyJ" }],
    onDown: () => {
      toggleJournal();
      return true;
    }
  });

  const changed = (page) => {
    if (!isObjectivePage(page)) return;
    refreshObjectivesOnDeck();
    refreshJournal();
    scheduleObjectivesExport();
    // the GM's board in the Console (lazy: the Console imports half the module)
    if (game.user.isGM) import("./console-window.mjs").then((m) => m.refreshConsoleWindow()).catch(() => {});
  };
  Hooks.on("createJournalEntryPage", (page) => {
    if (isObjectivePage(page)) onObjectivePageCreated(page);
    changed(page);
  });
  Hooks.on("updateJournalEntryPage", changed);
  Hooks.on("deleteJournalEntryPage", changed);
  // The notebook's people and the Papers feed the Journal's other tabs.
  Hooks.on("updateJournalEntry", () => refreshJournal());
  // A fight shows the shoulder's other face (the turn order, the dossier), and the objectives come back after.
  for (const hook of ["combatStart", "updateCombat", "deleteCombat"]) Hooks.on(hook, () => refreshObjectivesOnDeck());
  // A deadline's chip warms with the world's clock.
  Hooks.on("updateSetting", (setting) => {
    if (setting?.key === `${MODULE_ID}.campaignMoment`) {
      refreshObjectivesOnDeck();
      refreshJournal();
    }
  });
}

export async function startObjectives() {
  if (game.user.isGM) await ensureObjectives();
  refreshObjectivesOnDeck();
}

export function remountObjectives() {
  refreshObjectivesOnDeck();
}
