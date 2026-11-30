/**
 * The player's deck: a SHEET. One character, deep.
 *
 * Thin on purpose — the seat is the entire difference, and every consequence
 * of it is worked out in core/console-model.mjs. If this file ever grows a
 * branch on isGM, the split has been broken: see design/ux-doctrine.md's rule
 * that a GM console is never a player console with more buttons.
 *
 * The key banks and the central instrument are filled by the shared chassis
 * (command-bar.mjs). This seat owns its two shoulders: who I am (ident) and
 * what I can choose between (selectors).
 */

import { CommandBar } from "./command-bar.mjs";
import { SEATS } from "../core/console-model.mjs";
import { actorForSeat, rollCheck, rollStrike, rollStrikeDamage, useAction } from "./rolls.mjs";
import { requestOffer } from "./campaign-state.mjs";
import { toggleConsoleWindow } from "./console-window.mjs";
import { deckIdentFor, deckSelectorsFor } from "./deck.mjs";

export class PlayerBar extends CommandBar {
  static SEAT = SEATS.PLAYER;

  // `classes` arrays CONCATENATE up the inheritance chain rather than
  // replacing (application.mjs:459-461), so this adds to .bi-deck.
  static DEFAULT_OPTIONS = {
    classes: ["bi-deck--player"],
    actions: {
      rollCheck: PlayerBar.#onRollCheck,
      rollLore: PlayerBar.#onRollCheck,
      rollStrike: PlayerBar.#onRollStrike,
      rollDamage: PlayerBar.#onRollDamage,
      useAction: PlayerBar.#onUseAction,
      endTurn: PlayerBar.#onEndTurn,
      selectorStep: PlayerBar.#onSelectorStep,
      takeOffer: PlayerBar.#onTakeOffer,
      openSheet: PlayerBar.#onOpenSheet,
      openCharacterSheet: PlayerBar.#onOpenCharacterSheet,
      openPartySheet: PlayerBar.#onOpenPartySheet
    }
  };

  /**
   * Where each rotary selector was left. Client memory, deliberately: which
   * lore a player last dialled up is a hand position, not campaign state.
   */
  #selectorIndices = { lore: 0, downtime: 0, strike: 0, actionTheatre: 0, actionFight: 0 };

  /** @override */
  async _decorateZone(zone, _layout, { mode, actor, checks }) {
    if (zone.id === "ident") {
      // the objectives by default; the switch in the header (or a fight) shows the dossier (foundry/objectives-deck.mjs). The
      // dossier is worked out either way: the keys along the bottom read it.
      this._decorateShoulder(zone);
      if (zone.fighting) zone.showObjectives = false;
      zone.ident = deckIdentFor(actor);
      return;
    }
    if (zone.id === "selectors") {
      zone.selectors = await deckSelectorsFor(actor, { mode, indices: this.#selectorIndices, checks });
      return;
    }
    if (zone.id === "orb") {
      // Two keys beside the instrument, in the signal orange (Ingram, 2026-11-30: "a differently coloured and obvious
      // button for players to open their character sheet or party sheet"). The party's is live only where this player
      // may at least see the party.
      const party = game.actors?.party ?? null;
      zone.sheetKeys = {
        sheet: Boolean(actor),
        party: Boolean(party?.testUserPermission?.(game.user, "LIMITED")),
        partyMissing: !party
      };
    }
  }

  /** @override A dropdown's choice: the knob goes straight to it. */
  _pickSelector(selector, index) {
    if (!(selector in this.#selectorIndices) || !Number.isInteger(index) || index < 0) return;
    this.#selectorIndices[selector] = index;
    this.render({ parts: ["right"] });
  }

  /** @override */
  _stepSelector(selector, delta) {
    if (!(selector in this.#selectorIndices)) return;
    this.#selectorIndices[selector] = Math.max(0, this.#selectorIndices[selector] + delta);
    this.render({ parts: ["right"] });
  }

  /**
   * `this` is the application instance; ApplicationV2 binds it when it
   * dispatches a [data-action] click (application.mjs).
   */
  static async #onRollCheck(event, target) {
    if (!target.dataset.slug) return;
    await rollCheck({ actor: actorForSeat(PlayerBar.SEAT), slug: target.dataset.slug, event });
  }

  static async #onRollStrike(event, target) {
    await rollStrike({
      actor: actorForSeat(PlayerBar.SEAT),
      actionIndex: Number(target.dataset.actionIndex),
      variantIndex: Number(target.dataset.variantIndex),
      event
    });
  }

  /** Damage, or critical damage, for the strike the knob is on. */
  static async #onRollDamage(event, target) {
    await rollStrikeDamage({
      actor: actorForSeat(PlayerBar.SEAT),
      actionIndex: Number(target.dataset.actionIndex),
      critical: target.dataset.critical === "1",
      event
    });
  }

  /**
   * End my own turn. Foundry itself refuses a player's turn change unless
   * they own the current combatant (common/documents/combat.mjs,
   * `_canChangeTurn`), so this can never pass somebody else's turn — and the
   * key is only live when it is theirs anyway (core/deck-combat.mjs).
   */
  static async #onEndTurn() {
    const combat = game.combat;
    if (!combat?.started || !combat.combatant?.isOwner) return;
    await combat.nextTurn();
  }

  /** Use whichever action the Action knob is on, through sf2e's own action.use. */
  static async #onUseAction(event, target) {
    if (!target.dataset.slug) return;
    await useAction({
      actor: actorForSeat(PlayerBar.SEAT),
      slug: target.dataset.slug,
      variant: target.dataset.variant || null,
      event
    });
  }

  /**
   * A click on a knob turns it one detent: the right half clockwise, the left
   * half back, the way a hand reaches for a real selector. A keyboard press
   * (event.detail 0 — no pointer position to read) steps clockwise; the arrow
   * keys step either way (foundry/deck.mjs).
   */
  static #onSelectorStep(event, target) {
    let delta = 1;
    if (event.detail > 0) {
      const rect = target.getBoundingClientRect();
      delta = event.clientX < rect.left + rect.width / 2 ? -1 : 1;
    }
    this._stepSelector(target.dataset.selector, delta);
  }

  /**
   * Spend this quarter's slice — or take it back by clicking the same offer
   * again. One control, both directions.
   *
   * Fire and forget: the write happens on the GM's client and comes back as a
   * world-setting change, which repaints every deck at the table including
   * this one. Repainting here as well would show the player a result their
   * teammates cannot see yet.
   */
  static async #onTakeOffer(event, target) {
    if (!target.dataset.offerId) return;
    await requestOffer(target.dataset.offerId);
  }

  static #onOpenSheet() {
    toggleConsoleWindow();
  }

  /** The character's own sf2e sheet, or why there is none. */
  static #onOpenCharacterSheet() {
    const actor = actorForSeat(PlayerBar.SEAT);
    if (actor?.sheet) actor.sheet.render(true);
    else ui.notifications?.info(game.i18n.localize("BLANKINHERITANCE.Deck.NoCharacterSheet"));
  }

  /**
   * sf2e's party sheet (game.actors.party), or why it cannot open: the world may have no party actor yet, or this
   * player may not be allowed to see it (the Boss, 2026-11-30: "make it say so rather than do nothing").
   */
  static #onOpenPartySheet() {
    const party = game.actors?.party;
    if (!party) ui.notifications?.info(game.i18n.localize("BLANKINHERITANCE.Deck.NoPartySheet"));
    else if (!party.testUserPermission?.(game.user, "LIMITED")) ui.notifications?.info(game.i18n.localize("BLANKINHERITANCE.Deck.PartyHidden"));
    else party.sheet?.render(true);
  }
}
