/**
 * Rooms mode on a screen (design/stagecraft/rooms.md): a building's floor plan, drawn over a darkened stage, the cards
 * hidden, the people as round tokens in the rooms they are in. Every rule is the core's (core/rooms.mjs says where anybody
 * can go and what anybody may see; core/rooms-draw.mjs lays the drawing out and fits its words); this file only puts the
 * drawing on the page, keeps the tokens from one drawing to the next so that a move is a glide, marks what is new so that
 * it can unfold, and says when a room, a way or a token is clicked.
 *
 * Off until the caller turns it on: `roomsOn()` is the module's switch (off), a calling module's allowance on this screen
 * (`api.rooms.allow`: the adventure gives it behind a world setting of its own, so that a deploy never shows the table half
 * a feature), or a bench page's own (`globalThis.STAGECRAFT_ROOMS`). Nothing here is written to the scene: what a screen
 * shows is what it is given, and the caller keeps the plan's state. The GM's key for the cards is in the GM's own panel
 * (foundry/rail.mjs#roomsKey), never on the picture.
 */

import { drawPlan, newlyUnfolded, DRAW } from "../core/rooms-draw.mjs";
import { indexPlan } from "../core/rooms.mjs";
import { marginsNow } from "./margins.mjs";
import { isCalm } from "./settings.mjs";

/** The module's own switch for rooms mode: off. */
export const ROOMS_SWITCH = false;
let allowed = false;
/** A calling module allows rooms mode on this screen, or withdraws it. Returns whether it is allowed now. */
export function allowRooms(on) {
  allowed = !!on;
  return allowed;
}
/** Whether rooms mode may be shown: the switch, a caller's allowance, or a bench page's own (`globalThis.STAGECRAFT_ROOMS`). */
export const roomsOn = () => ROOMS_SWITCH || allowed || globalThis.STAGECRAFT_ROOMS === true;

/** The breath of space between the plan and whatever stands round it. */
const BREATH = 20;
const route = (src) => (globalThis.foundry?.utils?.getRoute ? foundry.utils.getRoute(src) : src);
const t = (key) => game.i18n.localize(`STAGECRAFT.Rooms.${key}`);
const make = (tag, cls) => { const el = document.createElement(tag); if (cls) el.className = cls; return el; };

export class RoomsLayer {
  constructor(host) {
    this.host = host;
    this.shown = false;
    this.peeking = false;
    this.payload = null;
    this.drawnSvg = "";
    this.drawnState = null;
    this.last = null;
    this.el = make("div", "stagecraft-rooms");
    this.el.hidden = true;
    this.wash = make("div", "rooms-wash");
    this.plan = make("div", "rooms-plan");
    this.marks = make("div", "rooms-marks");
    this.el.append(this.wash, this.plan, this.marks);
    (host.root ?? document.body).appendChild(this.el);
    // a press on a room, a way or a token: said, for whoever decides what it means (the adventure's round)
    this.onDown = (e) => {
      if (e.button !== 0) return;
      const hit = e.target?.closest?.("[data-landing], [data-way], [data-token]");
      if (!hit || !this.el.contains(hit)) return;
      Hooks.callAll("stagecraft.roomClicked", {
        scene: this.host.scene?.id ?? null, user: game.user?.id ?? null,
        landing: hit.dataset.landing ?? null, way: hit.dataset.way ?? null, token: hit.dataset.token ?? null
      });
    };
    this.el.addEventListener("pointerdown", this.onDown);
    this.measurer = null;
  }

  /** Is the plan over the stage now, with the cards hidden? (While the GM peeks at the cards, it is up but not covering.) */
  get covering() {
    return this.shown && !this.peeking;
  }

  /**
   * Show the plan: `{ plan, state, seat?, tokens?, picks?, targets?, mine?, words? }`. `seat` is "gm" or "player" (this
   * screen's user by default); `tokens` maps a token id to `{ name, colour, img, badge, badgeTitle }`; `picks` is
   * `[{ token, target }]`; `targets` are where this screen's player may go this round (their token's, from `targetsFor`),
   * which light up; `mine` is their token, whose pick is drawn stronger. Resolves to whether it is shown (false while rooms
   * mode is off).
   */
  show(payload) {
    if (!roomsOn() || !payload?.plan || !payload?.state) return false;
    this.payload = payload;
    this.shown = true;
    this.el.hidden = false;
    this.host.root?.classList.add("rooms-on");
    this.el.classList.toggle("is-gm", this.#seat() === "gm");
    this.el.classList.toggle("is-calm", isCalm());
    this.render();
    this.#gmKey();
    this.host.coverChanged?.();
    return true;
  }

  /** The same plan with a new state, picks or tokens: what is new unfolds, a token that moved glides. */
  update(payload) {
    if (!this.shown) return false;
    this.payload = { ...this.payload, ...payload };
    this.render();
    return true;
  }

  /** Take the plan away: the stage and its cards come back as they were. */
  hide() {
    if (!this.shown) return false;
    this.shown = false;
    this.peeking = false;
    this.el.hidden = true;
    this.el.classList.remove("is-peeking");
    this.host.root?.classList.remove("rooms-on");
    this.drawnSvg = "";
    this.drawnState = null;
    this.plan.replaceChildren();
    this.marks.replaceChildren();
    this.#gmKey();
    this.host.coverChanged?.();
    return true;
  }

  /** The GM's key: the cards for a moment, under the plan, and hidden again. Returns whether they are showing. */
  peek(on) {
    if (!this.shown) return false;
    this.peeking = !!on;
    this.el.classList.toggle("is-peeking", this.peeking);
    this.#gmKey();
    this.host.coverChanged?.();
    return this.peeking;
  }

  /** The cards' key in the GM's own panel, while the plan is up on a GM's screen. */
  #gmKey() {
    const gm = this.shown && this.#seat() === "gm" && !!game.user?.isGM;
    this.host.rail?.roomsKey({ on: gm, peeking: this.peeking, onToggle: () => this.peek(!this.peeking) });
  }

  /** The window or the interface round the stage moved: lay the plan out again. */
  place() {
    if (this.shown) this.render({ relayout: true });
  }

  /**
   * The plan's box: the window less what Foundry and the other modules keep along its edges, and a breath; and below the
   * Stage key, when it stands on the stage because nothing gives the controls a home (the bench's GM screen put it on
   * the cellar's title).
   */
  box() {
    const m = marginsNow();
    let box = { x: m.left + BREATH, y: m.top + BREATH, w: Math.max(200, window.innerWidth - m.left - m.right - 2 * BREATH), h: Math.max(160, window.innerHeight - m.top - m.bottom - 2 * BREATH) };
    const rail = this.host.rail;
    if (rail?.mode === "floating" && rail.key && !rail.key.hidden) {
      const k = rail.key.getBoundingClientRect();
      if (k.width && k.right > box.x && k.left < box.x + box.w && k.bottom > box.y && k.top < box.y + box.h) {
        const top = k.bottom + 8;
        box = { ...box, y: top, h: Math.max(160, box.y + box.h - top) };
      }
    }
    return box;
  }

  /** The drawing as it stands: its report (for checks), its tokens and its picks. */
  drawn() {
    return this.last;
  }

  #seat() {
    return this.payload?.seat ?? (game.user?.isGM ? "gm" : "player");
  }

  /** A word's width in the plan's own face, as the page draws it. */
  #measure() {
    if (this.measurer) return this.measurer;
    const ctx = document.createElement("canvas").getContext("2d");
    const face = getComputedStyle(this.el).getPropertyValue("--rooms-font").trim() || "sans-serif";
    this.measurer = (text, px, spacing = 0) => {
      ctx.font = `${px}px ${face}`;
      return ctx.measureText(String(text)).width + spacing * Math.max(0, [...String(text)].length - 1);
    };
    return this.measurer;
  }

  render({ relayout = false } = {}) {
    const { plan, state, tokens = {}, picks = [], targets = [], words = {} } = this.payload;
    if (relayout) this.measurer = null;
    const drawn = drawPlan({
      plan, state, seat: this.#seat(), box: this.box(), measure: this.#measure(), tokens, picks, targets,
      words: { notYet: t("NotYet"), up: t("Up"), down: t("Down"), key: t("Key"), ...words }
    });
    this.last = drawn;
    if (drawn.svg !== this.drawnSvg) {
      const before = this.drawnState;
      this.plan.innerHTML = drawn.svg;
      const svg = this.plan.firstElementChild;
      svg?.setAttribute("width", String(window.innerWidth));
      svg?.setAttribute("height", String(window.innerHeight));
      // what is new since the last drawing unfolds or glows, unless this is the first drawing or the screen is calm
      if (before && !isCalm()) this.#markNew(before, state, plan);
      this.drawnSvg = drawn.svg;
      this.drawnState = state;
    }
    this.#place(this.marks, ".rooms-token", "token", drawn.tokens.filter((x) => x.x !== null), (el, x) => this.#token(el, x));
    this.#place(this.marks, ".rooms-pick", "pick", drawn.picks, (el, x) => this.#pick(el, x));
  }

  #markNew(before, state, plan) {
    for (const floor of newlyUnfolded(before, state)) this.plan.querySelector(`.rooms-floor[data-floor="${CSS.escape(floor)}"]`)?.classList.add("is-unfolding");
    const rooms = new Set((state.rooms ?? []).filter((r) => !(before.rooms ?? []).includes(r)));
    for (const el of this.plan.querySelectorAll(".rooms-room[data-landing]")) if (rooms.has(el.dataset.landing.split("@")[0])) el.classList.add("is-new");
    const gm = this.#seat() === "gm";
    const { waysById } = indexPlan(plan);
    for (const id of (state.revealed ?? []).filter((w) => !(before.revealed ?? []).includes(w))) {
      const drawnId = gm ? id : `way:${waysById.get(id)?.n}`;
      for (const el of this.plan.querySelectorAll(`[data-way="${CSS.escape(drawnId)}"]`)) el.classList.add("is-new");
    }
  }

  /** Keep a layer's marks in step with a list: one element per item, kept by key, moved rather than made again. */
  #place(layer, selector, kind, list, paint) {
    const keyOf = (x) => (kind === "token" ? x.id : `${x.token}`);
    const existing = new Map([...layer.querySelectorAll(selector)].map((el) => [el.dataset.key, el]));
    for (const item of list) {
      const key = keyOf(item);
      let el = existing.get(key);
      if (!el) {
        el = make("div", kind === "token" ? "rooms-token" : "rooms-pick");
        el.dataset.key = key;
        if (kind === "token") el.dataset.token = item.id;
        layer.append(el);
      }
      existing.delete(key);
      paint(el, item);
    }
    for (const el of existing.values()) el.remove();
  }

  #token(el, x) {
    const size = x.size ?? DRAW.token;
    el.style.width = el.style.height = `${size}px`;
    el.style.transform = `translate(${x.x - size / 2}px, ${x.y - size / 2}px)`;
    el.classList.toggle("is-person", x.kind !== "pc");
    if (x.colour) el.style.setProperty("--token-colour", x.colour);
    el.style.backgroundImage = x.img ? `url("${route(x.img)}")` : "";
    const initial = x.img ? "" : String(x.name ?? "?").slice(0, 1);
    el.replaceChildren(...(initial ? [document.createTextNode(initial)] : []));
    // the badge the caller gives (what the person is doing, such as an exploration activity): a Font Awesome icon by its
    // class, or a short word, in a small disc at the token's lower right
    const badge = x.badge ?? "";
    if (badge) {
      const b = make("span", "rooms-badge");
      if (/^fa-[\w-]+$/.test(badge)) b.classList.add("fa-solid", badge);
      else b.textContent = badge;
      el.append(b);
    }
    el.dataset.badge = badge;
    el.title = x.badgeTitle ? `${x.name ?? ""} · ${x.badgeTitle}` : x.name ?? "";
  }

  #pick(el, x) {
    // the drawing says how wide: a second pick of the same way is a ring round the first
    const size = x.ring ?? (x.size ?? DRAW.token) + 8;
    el.style.width = el.style.height = `${size}px`;
    el.style.transform = `translate(${x.x - size / 2}px, ${x.y - size / 2}px)`;
    if (x.colour) el.style.setProperty("--token-colour", x.colour);
    el.classList.toggle("is-mine", x.token === this.payload?.mine);
  }

  dispose() {
    this.el.removeEventListener("pointerdown", this.onDown);
    this.el.remove();
    this.shown = false;
  }
}
