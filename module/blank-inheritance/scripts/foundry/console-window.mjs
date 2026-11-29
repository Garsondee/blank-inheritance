/**
 * The Console — the full mimetic sheet/dashboard surface, opened from its
 * own chassis button exactly the way foundry/phone.mjs opens the comm
 * device (same `.bi-terminal` chrome, same singleton mount/toggle idiom).
 *
 * One shared shell, seat-dependent tab list: every seat gets the five
 * sheet tabs (Overview/Skills/Strikes/Spells/Gear), reading through
 * `consoleActor()` for a player and `actorForSeat(DIRECTOR)` — whatever is
 * selected on canvas, falling back to the GM's own character — for a GM.
 * A GM therefore gets the FULL sheet of whatever token is selected, not a
 * cut-down version, which is what "quickly roll from whatever token" and
 * "access to all sorts of other things" both actually need. Three more
 * tabs (Party/Hub/Log) are GM-only, appended rather than replacing anything.
 *
 * Design doctrine this owes: design/ux-doctrine.md Law 18 (never recompute
 * what sf2e already computes — every number here is read off the live
 * actor, nothing is re-derived) and design/visual-identity.md's Paper/Glass
 * split (this whole surface is GLASS — numbers and controls; a feat or
 * spell's own rules text is left to its own item sheet rather than
 * reproduced here, so this never turns into a second, drifting copy of a
 * document Foundry already renders correctly in Paper).
 */

import { SEATS } from "../core/console-model.mjs";
import { consoleActor, actorForSeat, rollCheck, rollStrike, castSpell } from "./rolls.mjs";
import { sheetOverview, sheetSkillGroups, sheetStrikes, sheetSpellcasting, sheetInventory, sheetFeats, creditsOnHand } from "./sheet-data.mjs";
import { hasAnySpell, nonEmptySpellBlocks } from "../core/sheet-model.mjs";
import { partyOverviewData } from "./party.mjs";
import { currentEntries, localClock } from "./session-log.mjs";
import { formatLogEntriesForDisplay, filterLogEntries, logFilterOptions } from "../core/phone.mjs";
import { openDirectorPanel } from "./director-panel.mjs";
import { openBook } from "./book.mjs";
import { openEquipmentPanel } from "./equipment-panel.mjs";
import { openSceneCloseDialogue } from "./scene-close.mjs";
import { openInductionTerminal } from "./induction-terminal.mjs";
import { openAdminPanel } from "./admin-panel.mjs";
import { refreshCommandBar } from "./command-bar.mjs";
import { objectivesBoardData } from "./objectives-board.mjs";
import { openJournal } from "./journal.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const MODULE_ID = "blank-inheritance";
const TEMPLATE_ROOT = `modules/${MODULE_ID}/templates/console/window`;

/** Whichever actor this seat's sheet tabs are about — the one Foundry-touching decision every tab builder below shares. */
function resolveActor() {
  return game.user.isGM ? actorForSeat(SEATS.DIRECTOR) : consoleActor();
}

async function buildOverviewTab() {
  const actor = resolveActor();
  return { actor: actor ? { id: actor.id, name: actor.name } : null, overview: actor ? sheetOverview(actor) : null };
}

async function buildSkillsTab() {
  const actor = resolveActor();
  return { actor: actor ? { id: actor.id, name: actor.name } : null, groups: sheetSkillGroups(actor) };
}

async function buildStrikesTab() {
  const actor = resolveActor();
  return { actor: actor ? { id: actor.id, name: actor.name } : null, strikes: actor ? sheetStrikes(actor) : [] };
}

async function buildSpellsTab() {
  const actor = resolveActor();
  const allBlocks = actor ? await sheetSpellcasting(actor) : [];
  return { actor: actor ? { id: actor.id, name: actor.name } : null, blocks: nonEmptySpellBlocks(allBlocks), hasSpells: hasAnySpell(allBlocks) };
}

async function buildGearTab() {
  const actor = resolveActor();
  return {
    actor: actor ? { id: actor.id, name: actor.name } : null,
    inventory: actor ? sheetInventory(actor) : [],
    feats: actor ? sheetFeats(actor) : [],
    credits: actor ? creditsOnHand(actor) : 0
  };
}

async function buildObjectivesTab() {
  return objectivesBoardData();
}

async function buildPartyTab() {
  return partyOverviewData();
}

/** GM-only launcher tiles onto the panels that already exist as their own real windows — the console becomes a hub onto them rather than a second copy of them. */
const HUB_TILES = [
  { id: "director-panel", labelKey: "BLANKINHERITANCE.Console.Window.Hub.DirectorPanel", faIcon: "fa-solid fa-clapperboard", open: () => openDirectorPanel() },
  { id: "gm-book", labelKey: "BLANKINHERITANCE.Console.Window.Hub.Book", faIcon: "fa-solid fa-book-open", open: () => openBook() },
  { id: "equipment", labelKey: "BLANKINHERITANCE.Console.Window.Hub.Equipment", faIcon: "fa-solid fa-toolbox", open: () => openEquipmentPanel() },
  { id: "scene-close", labelKey: "BLANKINHERITANCE.Console.Window.Hub.SceneClose", faIcon: "fa-solid fa-clapperboard", open: async () => { const { closeThroughBook } = await import("./book.mjs"); if (!(await closeThroughBook())) openSceneCloseDialogue(); } },
  { id: "induction", labelKey: "BLANKINHERITANCE.Console.Window.Hub.Induction", faIcon: "fa-solid fa-id-card", open: () => openInductionTerminal() },
  { id: "admin", labelKey: "BLANKINHERITANCE.Console.Window.Hub.Admin", faIcon: "fa-solid fa-screwdriver-wrench", open: () => openAdminPanel() }
];

async function buildHubTab() {
  return { tiles: HUB_TILES.map((t) => ({ id: t.id, labelKey: t.labelKey, faIcon: t.faIcon })) };
}

async function buildLogTab(app) {
  const all = formatLogEntriesForDisplay(currentEntries());
  const { types, scenes } = logFilterOptions(all);
  const { type, scene } = app.logFilters;
  const entries = filterLogEntries(all, { type, scene }).map((e) => ({ ...e, clock: localClock(e.at) }));
  return {
    entries,
    count: game.i18n.format("BLANKINHERITANCE.Console.Window.Log.Count", { shown: entries.length, total: all.length }),
    typeFilters: [
      { value: "", label: game.i18n.localize("BLANKINHERITANCE.Console.Window.Log.AllTypes"), active: !type },
      ...types.map((t) => ({ value: t, label: t, active: t === type }))
    ],
    sceneFilters: [
      { value: "", label: game.i18n.localize("BLANKINHERITANCE.Console.Window.Log.AllScenes"), active: !scene },
      ...scenes.map((s) => ({ value: s, label: s, active: s === scene }))
    ]
  };
}

// Each `template` is written as a fully static path literal, one per tab,
// on purpose — matching command-bar.mjs's own ZONE_PARTIALS convention
// rather than computing the path from `t.id`. tier0-architecture.test.mjs's
// "every template an application part names actually exists on disk" check
// only resolves a template string built from TEMPLATE_ROOT plus a literal
// suffix; a computed suffix (formerly `tab-${t.id}.hbs`) reads its own
// unsubstituted placeholder text and always fails, found live 2026-09-17
// running that suite. (This comment deliberately avoids writing that exact
// backtick pattern itself, which the same regex-based check also matches.)
const SHEET_TABS = [
  { id: "overview", labelKey: "BLANKINHERITANCE.Console.Window.Tab.Overview", faIcon: "fa-solid fa-id-badge", template: `${TEMPLATE_ROOT}/tab-overview.hbs`, build: buildOverviewTab },
  { id: "skills", labelKey: "BLANKINHERITANCE.Console.Window.Tab.Skills", faIcon: "fa-solid fa-bullseye", template: `${TEMPLATE_ROOT}/tab-skills.hbs`, build: buildSkillsTab },
  { id: "strikes", labelKey: "BLANKINHERITANCE.Console.Window.Tab.Strikes", faIcon: "fa-solid fa-burst", template: `${TEMPLATE_ROOT}/tab-strikes.hbs`, build: buildStrikesTab },
  { id: "spells", labelKey: "BLANKINHERITANCE.Console.Window.Tab.Spells", faIcon: "fa-solid fa-wand-sparkles", template: `${TEMPLATE_ROOT}/tab-spells.hbs`, build: buildSpellsTab },
  { id: "gear", labelKey: "BLANKINHERITANCE.Console.Window.Tab.Gear", faIcon: "fa-solid fa-briefcase", template: `${TEMPLATE_ROOT}/tab-gear.hbs`, build: buildGearTab }
];
const DIRECTOR_ONLY_TABS = [
  { id: "party", labelKey: "BLANKINHERITANCE.Console.Window.Tab.Party", faIcon: "fa-solid fa-people-group", template: `${TEMPLATE_ROOT}/tab-party.hbs`, build: buildPartyTab },
  // The GM's objectives board (design/objectives.md): just happened, up next, might go.
  { id: "objectives", labelKey: "BLANKINHERITANCE.Console.Window.Tab.Objectives", faIcon: "fa-solid fa-diamond", template: `${TEMPLATE_ROOT}/tab-objectives.hbs`, build: buildObjectivesTab },
  { id: "hub", labelKey: "BLANKINHERITANCE.Console.Window.Tab.Hub", faIcon: "fa-solid fa-grid-2", template: `${TEMPLATE_ROOT}/tab-hub.hbs`, build: buildHubTab },
  { id: "log", labelKey: "BLANKINHERITANCE.Console.Window.Tab.Log", faIcon: "fa-solid fa-clipboard-list", template: `${TEMPLATE_ROOT}/tab-log.hbs`, build: buildLogTab }
];

const TAB_TEMPLATES = Object.fromEntries([...SHEET_TABS, ...DIRECTOR_ONLY_TABS].map((t) => [t.id, t.template]));

export class ConsoleWindow extends HandlebarsApplicationMixin(ApplicationV2) {
  #open = false;
  #activeTabId = "overview";
  // The Log tab's own filter state -- client-transient like SceneRunner's
  // #rulesQuery, never a world setting: which entries a GM narrowed down to
  // is a fact about one person's own review pass, not the campaign.
  #logTypeFilter = "";
  #logSceneFilter = "";

  static DEFAULT_OPTIONS = {
    id: "bi-console-window",
    tag: "div",
    classes: ["bi-console-window-standalone"],
    window: { frame: false, positioned: false },
    actions: {
      toggle: ConsoleWindow.#onToggle,
      switchTab: ConsoleWindow.#onSwitchTab,
      rollCheck: ConsoleWindow.#onRollCheck,
      rollStrike: ConsoleWindow.#onRollStrike,
      castSpell: ConsoleWindow.#onCastSpell,
      openHubTile: ConsoleWindow.#onOpenHubTile,
      selectPartyRow: ConsoleWindow.#onSelectPartyRow,
      setLogFilter: ConsoleWindow.#onSetLogFilter,
      openObjective: ConsoleWindow.#onOpenObjective
    }
  };

  static PARTS = {
    body: { template: `${TEMPLATE_ROOT}/shell.hbs`, templates: Object.values(TAB_TEMPLATES) }
  };

  get tabs() {
    return game.user.isGM ? [...SHEET_TABS, ...DIRECTOR_ONLY_TABS] : SHEET_TABS;
  }

  /** Read by the free buildLogTab() function below, which cannot reach a private field directly. */
  get logFilters() {
    return { type: this.#logTypeFilter, scene: this.#logSceneFilter };
  }

  /** Same idiom as command-bar.mjs/phone.mjs — persistent chrome mounts into #interface, not document.body. */
  async _insertElement(element) {
    const existing = document.getElementById(element.id);
    if (existing) existing.replaceWith(element);
    else (document.getElementById("interface") ?? document.body).append(element);
    return element;
  }

  /** @override */
  async _prepareContext() {
    const tabs = this.tabs;
    const active = tabs.find((t) => t.id === this.#activeTabId) ?? tabs[0];
    this.#activeTabId = active?.id ?? "overview";
    const data = active ? await active.build(this) : {};
    return {
      open: this.#open,
      isGM: game.user.isGM,
      titleKey: game.user.isGM ? "BLANKINHERITANCE.Console.Window.DirectorTitle" : "BLANKINHERITANCE.Console.Window.PlayerTitle",
      tabs: tabs.map((t) => ({ id: t.id, labelKey: t.labelKey, faIcon: t.faIcon, current: t.id === active?.id })),
      active: { id: active?.id ?? null, template: active ? TAB_TEMPLATES[active.id] : null, ...data }
    };
  }

  /** Open or close the window from outside its own button — the deck's Sheet and Console pills. */
  toggle() {
    ConsoleWindow.#onToggle.call(this);
  }

  /**
   * Open straight onto one tab — the deck's Spells, Gear and Log pills. A
   * press on the pill for the tab already showing closes the window again,
   * so the same key is both door and way out (feedback_midsession_ui_one_press).
   * An id this seat has no tab for (a player asking for Log) opens the
   * window on its first tab rather than doing nothing.
   */
  openTab(tabId) {
    const exists = this.tabs.some((t) => t.id === tabId);
    if (this.#open && (!exists || this.#activeTabId === tabId)) {
      this.#open = false;
    } else {
      this.#open = true;
      if (exists) this.#activeTabId = tabId;
    }
    this.render();
  }

  static #onToggle() {
    this.#open = !this.#open;
    this.render();
  }

  static #onSwitchTab(_event, target) {
    this.#activeTabId = target.dataset.tabId;
    this.render();
  }

  static async #onRollCheck(event, target) {
    await rollCheck({ actor: resolveActor(), slug: target.dataset.slug, event });
  }

  static async #onRollStrike(event, target) {
    await rollStrike({
      actor: resolveActor(),
      actionIndex: Number(target.dataset.actionIndex),
      variantIndex: Number(target.dataset.variantIndex),
      event
    });
  }

  static async #onCastSpell(_event, target) {
    await castSpell({
      actor: resolveActor(),
      entryIndex: Number(target.dataset.entryIndex),
      spellIndex: Number(target.dataset.spellIndex),
      groupId: target.dataset.groupId
    });
    this.render({ parts: ["body"] });
  }

  static #onOpenHubTile(_event, target) {
    HUB_TILES.find((t) => t.id === target.dataset.tileId)?.open();
  }

  /** A Party row doubles as a token-select shortcut, so clicking a hurt PC on the roster is the same one click as clicking their token would have been. */
  static #onSelectPartyRow(_event, target) {
    const token = canvas?.tokens?.placeables?.find((t) => t.actor?.id === target.dataset.actorId);
    if (!token) return;
    // Through the token's own control(), so the canvas and the deck never disagree about what is selected.
    token.control({ releaseOthers: true });
    refreshCommandBar(["right"]);
  }

  /**
   * One chip per real tag or scene actually present in the log, plus "All" —
   * both filter rows share this one handler, told apart by data-axis, rather
   * than two near-identical handlers for what is the same interaction twice.
   */
/** A row on the objectives board opens that objective in the Journal (or the Journal itself, from the header). */
  static #onOpenObjective(_event, target) {
    openJournal({ tab: "objectives", select: target.dataset.objectiveId ?? null });
  }

  static #onSetLogFilter(_event, target) {
    if (target.dataset.axis === "scene") this.#logSceneFilter = target.dataset.value ?? "";
    else this.#logTypeFilter = target.dataset.value ?? "";
    this.render({ parts: ["body"] });
  }
}

let active = null;

/** Mount the console, or re-assert an already-mounted one — same lifecycle as the command bar and the phone. */
export function mountConsoleWindow() {
  if (!active) active = new ConsoleWindow();
  active.render({ force: true });
  return active;
}

/** Repaint the mounted console in place — cheap, and a no-op render on a closed-but-mounted panel, same as refreshCommandBar. */
export function refreshConsoleWindow() {
  active?.render();
}

/** Open or close the mounted console window; mounts it first if nothing has yet. */
export function toggleConsoleWindow() {
  (active ?? mountConsoleWindow()).toggle();
}

/** Open (or, if already showing it, close) the console on one tab. */
export function openConsoleTab(tabId) {
  (active ?? mountConsoleWindow()).openTab(tabId);
}
