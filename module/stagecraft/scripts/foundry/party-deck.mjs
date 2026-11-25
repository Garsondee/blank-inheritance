/**
 * The party's deck, on every screen (core/party-deck.mjs says where, and why): the party's own cards that are waiting, as
 * tiles in the band off the picture, two groups of three in seat order. A tile is the card's face and name; the player's own
 * is lit. Every screen sees the same deck, the GM's included, so she can bring a card on for an absent player.
 *
 * Drawn only while the deck is on (`partyDeckOn`), and nothing here is written to the scene: a tile is just where a racked
 * card is shown. Taking a card out and putting it back are the host's (foundry/host.mjs), through the same hold every card
 * has, and only for its own player or the GM (core `mayPull`).
 */

import { deckLayout, deckCards, tileForSlot, overDeck, mayPull, nudgeClear, PARTY_DECK } from "../core/party-deck.mjs";
import { marginsNow, registerMargins } from "./margins.mjs";
import { handsOff } from "./scene-data.mjs";

/** Whether the deck is on: the module's switch, or a bench page's own (`globalThis.STAGECRAFT_PARTY_DECK`). */
export const partyDeckOn = () => PARTY_DECK || globalThis.STAGECRAFT_PARTY_DECK === true;

/** A picture's address made routable, as the cards' own are (a Foundry install may live under a path). */
const route = (src) => (globalThis.foundry?.utils?.getRoute ? foundry.utils.getRoute(src) : src);
const t = (key, data) => (data ? game.i18n.format(`STAGECRAFT.PartyDeck.${key}`, data) : game.i18n.localize(`STAGECRAFT.PartyDeck.${key}`));

export class PartyDeck {
  constructor(host) {
    this.host = host;
    this.layout = null;
    this.reserveBottom = 0;
    this.drawn = "";
    this.el = document.createElement("div");
    this.el.className = "stagecraft-party-deck";
    this.el.setAttribute("role", "group");
    this.el.setAttribute("aria-label", t("Label"));
    (host.root ?? document.body).appendChild(this.el);
    // a press on a tile: its own player (or the GM) takes the card out (foundry/host.mjs#pullFromDeck)
    this.onDown = (e) => {
      const tile = e.target?.closest?.(".stagecraft-deck-tile");
      if (!tile || e.button !== 0) return;
      this.host.pullFromDeck?.(tile.dataset.card, e);
    };
    this.el.addEventListener("pointerdown", this.onDown);
    // the deck asks for a strip of its own only when there is no band off the picture to stand in (core/party-deck.mjs)
    this.margins = () => (this.reserveBottom > 0 ? { bottom: this.reserveBottom } : {});
    this.unmargin = registerMargins(this.margins);
    this.place();
  }

  /** Lay the deck out again for the window and the interface as they are now. */
  place() {
    const others = marginsNow({ except: this.margins });
    const lift = this.host.description?.rig?.lift ?? 0;
    // and clear of what stands in a corner of the window over a seat (Foundry's floating chat box): asked of the page itself
    this.layout = nudgeClear(deckLayout(window.innerWidth, window.innerHeight, others, { lift }), (t) => this.#covered(t));
    this.reserveBottom = this.layout.reserve > 0 ? others.bottom + this.layout.reserve : 0;
    this.drawn = "";
    this.frame();
  }

  /** Whether something of the interface stands over a seat: anything at its corners or middle that is not the stage's own. */
  #covered(t) {
    const root = this.host.root;
    const points = [[t.x + 2, t.y + 2], [t.x + t.w - 2, t.y + 2], [t.x + 2, t.y + t.h - 2], [t.x + t.w - 2, t.y + t.h - 2], [t.x + t.w / 2, t.y + t.h / 2]];
    for (const [x, y] of points) {
      for (const el of document.elementsFromPoint?.(x, y) ?? []) {
        if (root?.contains(el) || el === document.body || el === document.documentElement) break;   // down to the stage: clear here
        if (el.id === "interface" || el.id === "board") continue;   // Foundry's full-window layers, transparent to the pointer
        return true;
      }
    }
    return false;
  }

  /** Bring the tiles up to date with who is waiting; nothing is touched when nothing changed. */
  frame() {
    if (!this.layout) return;
    const waiting = deckCards(this.host.stage?.cards);
    const key = `${this.layout.where}|${this.layout.tiles.map((x) => `${x.x | 0},${x.y | 0},${x.h | 0}`).join(";")}|${waiting.map((c) => `${c.id}@${c.slot}:${c.name}:${c.portrait}`).join(";")}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const tiles = [];
    for (const c of waiting) {
      const at = tileForSlot(this.layout, c.slot);
      if (!at) continue;
      tiles.push(this.#tile(c, at));
    }
    this.el.replaceChildren(...tiles);
  }

  /** Whether a window point is over the deck (a card let go there is put away). */
  over(x, y) {
    return !!this.layout && overDeck(this.layout, x, y);
  }

  /** The tile at a window point, as `{ id }`, or null. */
  tileAt(x, y) {
    const el = document.elementFromPoint?.(x, y)?.closest?.(".stagecraft-deck-tile");
    return el && this.el.contains(el) ? { id: el.dataset.card } : null;
  }

  #tile(c, at) {
    const el = document.createElement("div");
    el.className = "stagecraft-deck-tile";
    el.dataset.card = c.id;
    Object.assign(el.style, { left: `${at.x}px`, top: `${at.y}px`, width: `${at.w}px`, height: `${at.h}px` });
    const person = this.host.stage?.cards.get(c.id)?.person;
    const mine = !!person && !game.user?.isGM && mayPull(person, game.user, { handsOff: handsOff(this.host.scene) });
    if (mine) el.classList.add("is-mine");
    if (c.colour) el.style.setProperty("--deck-colour", c.colour);
    const face = document.createElement("div");
    face.className = "deck-face";
    if (c.portrait) face.style.backgroundImage = `url("${route(c.portrait)}")`;
    const name = document.createElement("div");
    name.className = "deck-name";
    name.textContent = c.name;
    el.append(face, name);
    el.title = mine ? t("Yours", { name: c.name }) : c.name;
    return el;
  }

  dispose() {
    this.el.removeEventListener("pointerdown", this.onDown);
    this.unmargin?.();
    this.el.remove();
    this.layout = null;
  }
}
