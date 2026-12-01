/**
 * The campaign console — the Foundry-touching half.
 *
 * The deck: ONE mounted instrument panel across the bottom of the screen,
 * present in every scene (design/visual-identity.md, "The deck"). Not a
 * floating window: it is chrome, and chrome does not get dragged around or
 * closed by accident.
 *
 * Every decision about WHAT goes on it is made by core/console-model.mjs, and
 * every piece of arithmetic about how it is drawn by core/deck-layout.mjs and
 * core/vu-meter.mjs. This file only reads live Foundry state, hands it over,
 * and puts the answer in the document. See design/testing-strategy.md §1.
 */

import { consoleLayout, resolveMode, SEATS } from "../core/console-model.mjs";
import { actorForSeat, rollInitiative } from "./rolls.mjs";
import { deckCommsFor, phoneIsOpen, togglePhone } from "./phone.mjs";
import { showCheckConsole } from "./check-console.mjs";
import { toggleNotebook } from "./notebook.mjs";
import { toggleJournal } from "./journal.mjs";
import { deckObjectivesFor, openObjective, seenSoon, shoulderFighting, shoulderNow, toggleShoulder } from "./objectives-deck.mjs";
import { openConsoleTab, toggleConsoleWindow } from "./console-window.mjs";
import { afterDeckRender, deckBankFor, deckChecksFor, deckOrbFor, fitDeck, toggleActionPip } from "./deck.mjs";
import {
  chooseForFKey, deckDisplayFor, openSheetAt, pageSet, pressFKey, rollsOpen, showDisplayFace, toggleDisplayMode, togglePhosphor,
  toggleSet, wireFKeyDrops
} from "./display.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const MODULE_ID = "blank-inheritance";
const TEMPLATE_ROOT = `modules/${MODULE_ID}/templates/console`;

/**
 * The face partial for each content variant core/console-model.mjs resolves.
 *
 * Two variants may share one partial when they are the same hardware showing
 * different content — the player's selectors read downtime offers in theatre
 * of the mind and strikes in a fight, on the same two knobs. Every value is
 * preloaded through PARTS[].templates below, which is what registers it as a
 * Handlebars partial (loadTemplates keys partials by full path, so the lookup
 * in the track templates uses the path verbatim).
 */
const ZONE_PARTIALS = Object.freeze({
  ident: `${TEMPLATE_ROOT}/deck/deck-ident.hbs`,
  checks: `${TEMPLATE_ROOT}/deck/deck-checks.hbs`,
  orb: `${TEMPLATE_ROOT}/deck/deck-orb.hbs`,
  downtime: `${TEMPLATE_ROOT}/deck/deck-selectors.hbs`,
  strikes: `${TEMPLATE_ROOT}/deck/deck-selectors.hbs`,
  watcher: `${TEMPLATE_ROOT}/deck/deck-watcher.hbs`,
  director: `${TEMPLATE_ROOT}/deck/deck-director.hbs`
});

/** The objectives' screen, drawn inside the left shoulder of either seat (foundry/objectives-deck.mjs). */
const OBJECTIVES_PARTIAL = `${TEMPLATE_ROOT}/deck/deck-objectives.hbs`;

const PARTIAL_PATHS = Object.freeze([...new Set([...Object.values(ZONE_PARTIALS), OBJECTIVES_PARTIAL])]);

/**
 * Which mode the live world is in.
 *
 * The scale flag is read off the viewed scene rather than the active one, so
 * a GM previewing a Frame-scale map gets the Frame-scale deck without having
 * to activate it for the table. `null` is the honest answer for an unflagged
 * scene, and resolveMode degrades that to the pure-SF2E baseline.
 *
 * The GM's "in initiative but actually talking" override is deliberately not
 * wired yet: resolveMode already accepts and tests it, but there is no
 * control to set it, and registering a setting nobody can reach would just be
 * clutter in the settings panel.
 */
export function currentMode() {
  const viewed = canvas?.scene ?? game.scenes?.current ?? null;
  return resolveMode({
    combatStarted: game.combat?.started ?? false,
    sceneScale: viewed?.getFlag(MODULE_ID, "scale") ?? null,
    gmOverride: null
  });
}

/**
 * The shared chassis. Subclassed once per seat rather than branched inside,
 * so a player's client never constructs the GM's board at all — doctrine
 * Law 11 (redaction is removal, not hiding) as a structural property rather
 * than something the templates have to keep remembering.
 *
 * The chassis DOES fill the modules both seats carry identically — the two key
 * banks and the central instrument — because they are the same hardware on
 * either side of the table; only whose numbers they show differs, and that is
 * actorForSeat's job. What a seat may additionally do with the instrument is a
 * static property of the seat (CAN_WIND_CLOCK), never a check on the user.
 */
export class CommandBar extends HandlebarsApplicationMixin(ApplicationV2) {
  /** Subclasses set this to a value from core/console-model.mjs's SEATS. */
  static SEAT = null;

  /** Whether this seat carries the key that winds the day on a quarter. */
  static CAN_WIND_CLOCK = false;

  static DEFAULT_OPTIONS = {
    id: "bi-command-bar",
    tag: "aside",
    // .bi-deck is the panel itself (bi-components.css §10), so the
    // application root element IS the faceplate rather than wrapping it. Safe
    // because application.mjs:460 only prepends the "application" class when
    // window.frame is true, which it is not here.
    classes: ["bi-deck"],
    window: { frame: false, positioned: false },
    actions: {
      openComms: CommandBar.#onOpenComms,
      openNotebook: CommandBar.#onOpenNotebook,
      openJournal: CommandBar.#onOpenJournal,
      openConsole: CommandBar.#onOpenConsole,
      openConsoleTab: CommandBar.#onOpenConsoleTab,
      toggleActionPip: CommandBar.#onToggleActionPip,
      rollInitiative: CommandBar.#onRollInitiative,
      deckShoulder: CommandBar.#onDeckShoulder,
      objectivesPage: CommandBar.#onObjectivesPage,
      openObjective: CommandBar.#onOpenObjective,
      displayMode: CommandBar.#onDisplayMode,
      openSheetTab: CommandBar.#onOpenSheetTab,
      displaySet: CommandBar.#onDisplaySet,
      fKey: CommandBar.#onFKey,
      setPage: CommandBar.#onSetPage,
      setChoose: CommandBar.#onSetChoose,
      displayPhosphor: CommandBar.#onDisplayPhosphor,
      gmLamp: CommandBar.#onGmLamp
    }
  };

  /**
   * One part per physical section of the panel, and this set never changes.
   *
   * ApplicationV2's _replaceHTML only replaces or appends the parts present
   * in a render result — a part dropped from the descriptor set is never
   * removed from the DOM. So mode must not vary this map. It varies what the
   * modules SHOW, and a shed module renders hidden.
   *
   * No part declares `scrollable`: nothing on the deck scrolls (tested).
   */
  static PARTS = {
    left: { template: `${TEMPLATE_ROOT}/track-left.hbs`, templates: PARTIAL_PATHS },
    instrument: { template: `${TEMPLATE_ROOT}/instrument.hbs`, templates: PARTIAL_PATHS },
    right: { template: `${TEMPLATE_ROOT}/track-right.hbs`, templates: PARTIAL_PATHS },
    // The display, the 1980s glass panel where the hotbar was (2026-11-30): absolutely placed over the left of the
    // deck, so it joins no track. Constant, like the others.
    display: { template: `${TEMPLATE_ROOT}/deck/deck-display.hbs`, templates: PARTIAL_PATHS },
    // The comms device, closed: the pager over the deck's top right (phase 3a, 2026-11-30). Constant, like the others.
    comms: { template: `${TEMPLATE_ROOT}/deck/deck-comms.hbs`, templates: PARTIAL_PATHS }
  };

  /** The actor the last render showed, so the instrument knows whose rolls to read out. */
  _deckSubjectId = null;

  /** Which page of the objectives the left shoulder shows: client memory, a hand position, as the cast board's page is. */
  _objectiveMemory = { page: 0 };

  /**
   * The left shoulder's two faces (foundry/objectives-deck.mjs): the objectives by default, or the seat's own (the GM's
   * Watcher, a player's dossier). On a player's deck a fight shows the dossier; on the GM's the chosen face holds
   * (`followFight: false`: the turn-order takeover went with the Cast board, 2026-11-28). Fills `zone.objectives`,
   * `zone.showObjectives` and `zone.fighting`.
   */
  _decorateShoulder(zone, { followFight = true } = {}) {
    zone.fighting = shoulderFighting();
    zone.showObjectives = shoulderNow({ followFight }) === "objectives";
    zone.objectives = deckObjectivesFor(this._objectiveMemory);
  }

  /**
   * Mount into #interface rather than document.body.
   *
   * Core's own idiom for persistent chrome, not a workaround —
   * client/applications/ui/main-menu.mjs:93-100 does exactly this, and
   * bi-foundry-bridge.css positions #bi-command-bar on the assumption that it
   * is a direct child of #interface (that file's own comment explains why it
   * cannot live in #ui-middle: 60% wide, pointer-events:none). Replacing an
   * existing node of the same id keeps a re-mount idempotent, which is what
   * makes re-asserting on every canvasReady safe.
   */
  async _insertElement(element) {
    const existing = document.getElementById(element.id);
    if (existing) existing.replaceWith(element);
    else (document.getElementById("interface") ?? document.body).append(element);
    return element;
  }

  /** @override */
  async _prepareContext() {
    const mode = currentMode();
    const seat = this.constructor.SEAT;
    const layout = consoleLayout(mode, seat);

    // Read once per render and shared by every module: the two banks and the
    // instrument's flanks are cut from ONE split, so a key can never appear
    // on both sides or on neither.
    const actor = actorForSeat(seat);
    // The Director's banks never go dead: with nothing selected they ask the
    // table instead (core/deck-layout.mjs#askTheTable).
    const deck = { mode, actor, checks: deckChecksFor(actor, { ask: seat === SEATS.DIRECTOR }) };
    this._deckSubjectId = actor?.id ?? null;

    for (const track of Object.values(layout.tracks)) {
      for (const zone of track.zones) {
        zone.template = ZONE_PARTIALS[zone.partial] ?? null;
        if (zone.hidden) continue;
        this.#decorateSharedZone(zone, deck);
        // Awaited in a plain loop rather than gathered with Promise.all: zones
        // are single digits, and a rejected decorator should take down the one
        // render rather than leaving the others half-applied.
        await this._decorateZone(zone, layout, deck);
      }
    }
    // The display reads the same subject: a player's character, or the GM's selected token (foundry/display.mjs).
    layout.display = deckDisplayFor(actor, { seat, deckMode: mode });
    layout.comms = deckCommsFor({ seat });
    return layout;
  }

  #decorateSharedZone(zone, { mode, actor, checks }) {
    if (zone.partial === "checks") {
      // one bank since round four: both halves' columns in one panel, left half first (core/deck-layout.mjs#splitChecks)
      zone.bank = deckBankFor(checks, "both");
      return;
    }
    if (zone.partial === "orb") {
      zone.orb = deckOrbFor(actor, { mode, seat: this.constructor.SEAT, canAdvance: this.constructor.CAN_WIND_CLOCK, checks });
    }
  }

  /**
   * Hook for a seat to fill its own modules. Base does nothing: the outer
   * modules are where the two seats genuinely differ (a sheet vs a board).
   *
   * May be async — the downtime selector reads campaign content off disk.
   */
  async _decorateZone(_zone, _layout, _deck) {}

  /** A seat's rotary selectors step here, by wheel or by key. Base has none. */
  _stepSelector(_selector, _delta) {}

  /** A seat's rotary selector is set straight to an option from its dropdown (2026-11-30). Base has none. */
  _pickSelector(_selector, _index) {}

  /** @override */
  _onRender(context, options) {
    super._onRender?.(context, options);
    // the objectives on show with something new: twelve seconds from now this player has seen it, as the floating tracker did
    const shoulder = Object.values(context?.tracks ?? {}).flatMap((track) => track.zones ?? []).find((zone) => zone.showObjectives);
    seenSoon(Boolean(shoulder?.objectives?.lit));
    // the F keys take drops as the hotbar's slots do (foundry/display.mjs#dropOnFKey)
    wireFKeyDrops(this.element);
    afterDeckRender(this, {
      isGM: game.user?.isGM ?? false,
      subjectId: this._deckSubjectId,
      onStep: (selector, delta) => this._stepSelector(selector, delta),
      onPick: (selector, index) => this._pickSelector(selector, index)
    });
  }

  /** MODE on the display: CHAR or MACRO (a client setting; its change re-renders the deck). */
  static #onDisplayMode() {
    toggleDisplayMode();
  }

  /** A key under the display's glass: sf2e's own sheet, at its tab. */
  static #onOpenSheetTab(_event, target) {
    openSheetAt(actorForSeat(this.constructor.SEAT), target.dataset.tab);
  }

  /** SET, the display's second pusher: program an F key, or back out (phase 2b). */
  static #onDisplaySet() {
    toggleSet();
  }

  /** F1 to F3: run the key's macro; empty, or in SET, choose it to program. */
  static async #onFKey(_event, target) {
    await pressFKey(target.dataset.slot);
  }

  /** PHOSPHOR, on the display's right side: the deck's liquid crystal green, or back (phase 4). */
  static #onDisplayPhosphor() {
    togglePhosphor();
  }

  /**
   * The GM's lamp keys under the glass (phase 5): each lights by itself and, pressed, opens what it watches; none of
   * them changes the game. COMMS the comms device; WATCHER its face on the left shoulder; ROLLS the open check's window
   * (or says none is open: never a dead key); TRACKS the TRACK face.
   */
  static async #onGmLamp(_event, target) {
    const lamp = target.dataset.lamp;
    if (lamp === "comms") {
      if (!phoneIsOpen()) togglePhone();
    } else if (lamp === "watcher") {
      await toggleShoulder("other");
    } else if (lamp === "rolls") {
      if (rollsOpen()) showCheckConsole();
      else ui.notifications?.info(game.i18n.localize("BLANKINHERITANCE.Display.NoCheck"));
    } else if (lamp === "tracks") {
      await showDisplayFace("track");
    }
  }

  /** SET's ▲ and ▼. */
  static #onSetPage(_event, target) {
    pageSet(target.dataset.dir);
  }

  /** SET: what the F key will do, for this seat's subject and this scene's list of actions. */
  static async #onSetChoose(_event, target) {
    await chooseForFKey(target.dataset.choice, actorForSeat(this.constructor.SEAT), { deckMode: currentMode() });
  }

  static #onOpenComms() {
    togglePhone();
  }

  /** The Notes pill: the party's shared notebook, on either seat. */
  static #onOpenNotebook() {
    toggleNotebook();
  }

  /** The Journal pill: objectives, papers, people and the record (design/objectives.md). */
  static #onOpenJournal() {
    toggleJournal();
  }

  /** The left shoulder's switch: the objectives, or the seat's own face (the GM's cast, a player's dossier). */
  static async #onDeckShoulder(event, target) {
    await toggleShoulder(target.dataset.face === "objectives" ? "objectives" : "other");
  }

  /** The objectives' page keys in the shoulder's header. */
  static #onObjectivesPage(event, target) {
    this._objectiveMemory.page = Math.max(0, (this._objectiveMemory.page ?? 0) + Number(target.dataset.step || 0));
    refreshCommandBar(["left"]);
  }

  /** A line of the objectives: the Journal, open on it. */
  static #onOpenObjective(event, target) {
    openObjective(target.dataset.objectiveId);
  }

  static #onOpenConsole() {
    toggleConsoleWindow();
  }

  /** A pill straight to one Console tab (Sheet, Spells, Gear, Log) — one press, not two. */
  static #onOpenConsoleTab(_event, target) {
    openConsoleTab(target.dataset.tab);
  }

  /**
   * The Initiative key under the left flank: roll the deck's subject into the
   * encounter through sf2e's own initiative statistic. The key is disabled
   * while there is nothing to roll into (core/deck-combat.mjs).
   */
  static async #onRollInitiative(event) {
    await rollInitiative({ actor: actorForSeat(this.constructor.SEAT), event });
  }

  /**
   * In a fight the instrument's bezel is the action budget, and each quarter
   * of it is a key: tap one to mark that action spent. Client-side only — it
   * is a finger on a list, not a rule, and sf2e already owns what actions a
   * creature actually has. Resets when that creature's turn comes round.
   */
  static #onToggleActionPip(event, target) {
    toggleActionPip(actorForSeat(this.constructor.SEAT), Number(target.dataset.index));
    this.render({ parts: ["instrument"] });
  }
}

/* ---------------------------------------------------------------------- */
/*  The singleton                                                          */
/* ---------------------------------------------------------------------- */

let active = null;

/** The mounted bar, or null. */
export function getCommandBar() {
  return active;
}

/**
 * Mount the bar, or re-assert an already-mounted one.
 *
 * Called on ready and again on every canvasReady. A scene change repaints
 * #board, a sibling of #interface, so it leaves us alone — but re-asserting
 * is cheap and means a future core change that DOES tear down #interface
 * cannot silently leave the table without a console.
 *
 * render({force: true}) rather than a bare render(): on an application that
 * has never rendered, a non-forced render is a silent no-op.
 */
export function mountCommandBar(BarClass) {
  if (active && active.constructor === BarClass) {
    reportFailedRender(active.render({ force: true }));
    return active;
  }
  active?.close();
  active = new BarClass();
  reportFailedRender(active.render({ force: true }));
  return active;
}

/**
 * A render that throws must say so, with our name on it. render() hands back a
 * promise, so the try/catch around mountCommandBar (blank-inheritance.mjs,
 * canvasReady) never saw a failure: it surfaced as a bare "Uncaught (in
 * promise)" with the deck silently missing (found 2026-10-01, when a scene's
 * tokens made the cast board recurse -- core/ownership.mjs). Promise.resolve so
 * a test double whose render() returns nothing is fine.
 */
function reportFailedRender(rendered) {
  Promise.resolve(rendered).catch((err) => {
    console.error("Blank Inheritance | The command bar failed to render:", err);
  });
}

/**
 * Re-render the mounted bar, optionally only some parts.
 *
 * Never mark a part `root: true` in PARTS — that forces a full re-render and
 * defeats the point of asking for one.
 */
export function refreshCommandBar(parts = null) {
  if (!active) return null;
  reportFailedRender(active.render(parts ? { parts } : {}));
  return active;
}

/** Remove the bar entirely, leaving nothing of ours in the DOM. */
export function unmountCommandBar() {
  active?.close();
  active = null;
  fitDeck();
}
