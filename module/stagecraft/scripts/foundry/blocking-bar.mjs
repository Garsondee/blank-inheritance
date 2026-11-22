/**
 * The GM's blocking (stage.md §7): where people stand and how they get there. Since 2026-11-21 it lives in the wing rail's
 * panels (rail.mjs) instead of a strip across the top of the stage:
 *
 *   Scene panel   the scene's own moments (the adventure's authored blocking, api.blocking.registerMoments), its switches
 *                 (Life: people go about their business; Board: the fight board, only where the scene has positions; Hands off:
 *                 only a GM moves cards), gathering people (the eleven formations: press one, then click the floor or a person;
 *                 a double press puts it at the scene's own spot), and Tidy and Places
 *   More panel    what is set up between sessions: Keep places (where they stand now is where the scene puts them), Edit stage
 *   chosen cards  the same formations on the toolbar over whoever the GM has shift-clicked (rail.mjs)
 *
 * "Box here" (where the box of chalk stands) is on the Chalk panel (bar.mjs) and is armed through `arm("box")`. The line that
 * says what a press is waiting for is the rail's (`rail.hint`). Keep places asks for a second press instead of a dialog (arm.mjs).
 */

import { NS, handsOff } from "./scene-data.mjs";
import { FORMATIONS } from "../core/formations.mjs";
import { arrange, backToPlaces, keepPlaces, setChalkBox, tidyUp, lifeOn, boardOn, setLife, setBoard, momentsFor, setDown } from "./blocking.mjs";
import { armOrAct, isArmed } from "./arm.mjs";

const t = (key, data) => (data ? game.i18n.format(`STAGECRAFT.Blocking.${key}`, data) : game.i18n.localize(`STAGECRAFT.Blocking.${key}`));
const KEY = { line: "Line", huddle: "Huddle", talk: "Talk", gangup: "Gangup", panel: "Panel", standoff: "Standoff", circle: "Circle", queue: "Queue", scatter: "Scatter", audience: "Audience", position: "Position" };

export class BlockingBar {
  /** `scene` and `more` are where the two parts go (the rail's Scene and More panels); without them, onto the stage itself. */
  constructor(host, { scene = null, more = null } = {}) {
    this.host = host;
    this.armed = null;               // the formation (or "box") waiting for a click on the floor
    this.el = document.createElement("div");
    this.el.className = "stagecraft-scene-tools";
    this.el.setAttribute("role", "toolbar");
    this.el.setAttribute("aria-label", t("Label"));
    this.el.innerHTML = `
      <div class="tools-sec moments-sec">
        <h3 class="sec-head" data-head="moments"></h3>
        <div class="moments"></div>
        <p class="none" hidden></p>
      </div>
      <div class="tools-sec">
        <h3 class="sec-head" data-head="switches"></h3>
        <div class="row">
          <button type="button" data-act="life"></button>
          <button type="button" data-act="board"></button>
          <button type="button" data-act="hands"></button>
        </div>
      </div>
      <div class="tools-sec">
        <h3 class="sec-head" data-head="gather"></h3>
        <div class="grid forms">${FORMATIONS.map((k) => `<button type="button" data-act="form" data-kind="${k}"></button>`).join("")}</div>
        <p class="how" data-how="gather"></p>
        <div class="row">
          <button type="button" data-act="tidy"></button>
          <button type="button" data-act="places"></button>
        </div>
      </div>`;
    this.moreEl = document.createElement("div");
    this.moreEl.className = "stagecraft-prep-tools";
    this.moreEl.innerHTML = `
      <div class="tools-sec">
        <div class="col">
          <button type="button" data-act="keep"></button>
          <button type="button" data-act="edit"></button>
        </div>
        <p class="how" data-how="prep"></p>
      </div>`;
    (scene ?? host.root).append(this.el);
    (more ?? host.root).append(this.moreEl);
    for (const el of [this.el, this.moreEl]) {
      el.addEventListener("click", this.#click);
      el.addEventListener("dblclick", this.#double);
    }
    this.refresh();
  }

  dispose() {
    for (const el of [this.el, this.moreEl]) {
      el?.removeEventListener("click", this.#click);
      el?.removeEventListener("dblclick", this.#double);
      el?.remove();
    }
    this.el = this.moreEl = null;
    this.host.rail?.hint("");
  }

  get #scene() { return this.host.scene; }

  /** A button of either part. */
  #$(selector) { return this.el?.querySelector(selector) ?? this.moreEl?.querySelector(selector) ?? null; }

  /** Does this scene have a fight board to show (positions: zones of kind `area`)? */
  #hasBoard() { return (this.host.stage?.zones ?? []).some((z) => z.kind === "area"); }

  /** The formations, in order, and what each is called (the chosen cards' toolbar shows the same). */
  formationKinds() { return [...FORMATIONS]; }
  formationLabel(kind) { return t(`Form.${KEY[kind]}.Label`); }

  /** Show the state the scene is in now. */
  refresh() {
    if (!this.el) return;
    const scene = this.#scene;
    const set = (button, text, { on = false, tip = "", hidden = false } = {}) => {
      if (!button || isArmed(button)) return;
      button.textContent = text;
      button.title = tip;
      button.hidden = hidden;
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.classList.toggle("on", on);
    };
    const n = this.host.selected?.size ?? 0;
    this.el.querySelector('[data-head="moments"]').textContent = t("Moments");
    this.el.querySelector('[data-head="switches"]').textContent = t("Switches");
    this.el.querySelector('[data-head="gather"]').textContent = n ? t("GatherChosen", { n }) : t("GatherAll");
    this.el.querySelector('[data-how="gather"]').textContent = t("GatherHow");
    this.moreEl.querySelector('[data-how="prep"]').textContent = t("PrepHow");
    set(this.#$('[data-act="life"]'), t("Life.Label"), { on: lifeOn(scene), tip: t("Life.Tip") });
    set(this.#$('[data-act="board"]'), t("Board.Label"), { on: boardOn(scene), tip: t("Board.Tip"), hidden: !this.#hasBoard() });
    set(this.#$('[data-act="hands"]'), t("Hands.Label"), { on: handsOff(scene), tip: t("Hands.Tip") });
    for (const b of this.el.querySelectorAll('[data-act="form"]')) {
      const k = b.dataset.kind;
      set(b, t(`Form.${KEY[k]}.Label`), { on: this.armed === k, tip: `${t(`Form.${KEY[k]}.Tip`)} ${t("Form.How")}` });
    }
    set(this.#$('[data-act="tidy"]'), t("Tidy.Label"), { tip: t("Tidy.Tip") });
    set(this.#$('[data-act="places"]'), t("Places.Label"), { tip: t("Places.Tip") });
    set(this.#$('[data-act="keep"]'), t("Keep.Label"), { tip: t("Keep.Tip") });
    set(this.#$('[data-act="edit"]'), t("Edit.Label"), { on: !!this.host.editor?.on, tip: t("Edit.Tip") });
    const moments = momentsFor(scene);
    const list = this.el.querySelector(".moments");
    list.innerHTML = moments.map((m, i) => `<button type="button" data-act="moment" data-i="${i}" title="${escape(m.tip ?? "")}">${escape(m.label)}</button>`).join("");
    const none = this.el.querySelector(".none");
    none.hidden = moments.length > 0;
    none.textContent = t("NoMoments");
    this.moments = moments;
    this.#hint();
  }

  /** The line that says what a press is waiting for, and how many are chosen (the rail shows it). */
  #hint() {
    const n = this.host.selected?.size ?? 0;
    const parts = [];
    if (this.armed) parts.push(this.armed === "box" ? t("Box.Armed") : t("Armed", { name: this.formationLabel(this.armed) }));
    if (n) parts.push(t("Selected", { n }));
    this.host.rail?.hint(parts.join(" · "));
  }

  /** The selection changed (shift-click on a card, a formation made, Escape): the words that count it, and the chosen cards' toolbar. */
  selectionChanged() {
    if (!this.el) return;
    const n = this.host.selected?.size ?? 0;
    this.el.querySelector('[data-head="gather"]').textContent = n ? t("GatherChosen", { n }) : t("GatherAll");
    this.#hint();
    this.host.rail?.selectionChanged();
  }

  /** Wait for a click on the floor for this formation (or "box": where the box of chalk goes); the same again puts it away. */
  arm(kind) {
    this.armed = this.armed === kind ? null : kind;
    this.refresh();
    this.host.rail?.selectionChanged();
    this.host.bar?.refresh();
    return this.armed;
  }

  /** Put the waiting formation away (Escape, a right click, or it was used). */
  disarm() {
    if (!this.armed) return false;
    this.armed = null;
    this.refresh();
    this.host.rail?.selectionChanged();
    this.host.bar?.refresh();
    return true;
  }

  /** A formation at once, at the scene's own spot, for the chosen cards or the scene's own people. */
  formNow(kind) {
    this.armed = null;
    const ids = this.host.selected?.size ? [...this.host.selected] : null;
    return arrange(this.#scene, kind, { ids, party: !!ids }, this.host)
      .then(() => this.refresh())
      .catch((err) => console.warn(`${NS} | the formation could not be made`, err));
  }

  /** Knock the chosen cards down, or stand them back up (as a Ctrl-click does one at a time). */
  async knockChosen() {
    for (const id of this.host.selected ?? []) {
      const c = this.host.stage?.cards.get(id);
      await setDown(this.#scene, id, !c?.downTo).catch((err) => console.warn(`${NS} | could not knock down ${id}`, err));
    }
  }

  /** Where the chosen cards stand now is where the scene puts them from now on: a second press does it. */
  keepChosen(button) {
    const ids = this.host.selected?.size ? [...this.host.selected] : null;
    return armOrAct(button, t("KeepConfirm", { n: ids?.length ?? 0 }), async () => {
      const n = await keepPlaces(this.#scene, this.host, ids);
      ui.notifications?.info(t("Keep.Done", { n }));
    });
  }

  /**
   * A click on the stage while a formation is waiting: on a card, that card is who it is about (the one ganged up on, the
   * one who speaks first) and where it gathers; on the floor, that is where. Returns true when the click was taken.
   */
  async placeArmed({ card = null, at = null }) {
    const kind = this.armed;
    if (!kind) return false;
    this.disarm();
    if (kind === "box") {
      // the box of chalk goes where the floor was clicked (a click on a card is not a place)
      if (at) await setChalkBox(this.#scene, at);
      return true;
    }
    const ids = this.host.selected?.size ? [...this.host.selected] : null;
    const opts = { ids, focus: card ?? at ?? null };
    if (card && kind === "gangup") opts.target = card;
    if (card && kind === "talk") opts.speakers = [card, ...(ids ?? []).filter((id) => id !== card)];
    if (ids && kind === "talk" && !card) opts.speakers = ids.slice(0, 2);
    // a card the GM named or selected is part of it, even one of the party's
    if (card || ids) opts.party = true;
    if (card && ids && !ids.includes(card)) opts.ids = [...ids, card];
    await arrange(this.#scene, kind, opts, this.host);
    return true;
  }

  #click = (event) => {
    const button = event.target.closest("button[data-act]");
    if (!button || button.disabled) return;
    this.#act(button).catch((err) => console.warn(`${NS} | the blocking controls could not do "${button.dataset.act}"`, err));
  };

  /** A double press on a formation puts it at the scene's own spot, without waiting for a click. */
  #double = (event) => {
    const button = event.target.closest('button[data-act="form"]');
    if (button) this.formNow(button.dataset.kind);
  };

  async #act(button) {
    const scene = this.#scene;
    const act = button.dataset.act;
    if (act === "life") await setLife(scene, !lifeOn(scene));
    else if (act === "board") await setBoard(scene, !boardOn(scene));
    else if (act === "hands") await scene.update({ [`flags.${NS}.live.handsOff`]: !handsOff(scene) });
    else if (act === "form") { this.arm(button.dataset.kind); return; }
    else if (act === "tidy") await tidyUp(scene, this.host);
    else if (act === "places") await backToPlaces(scene);
    else if (act === "edit") {
      // the handles are drawn all over the painting: the panel steps out of their way (the More key keeps a dot meanwhile)
      if (this.host.editor?.toggle()) this.host.rail?.close();
    }
    else if (act === "boxhere") { this.arm("box"); return; }
    else if (act === "keep") {
      // everyone (or the chosen): where they stand now is where the scene puts them from now on
      const ids = this.host.selected?.size ? [...this.host.selected] : null;
      const done = armOrAct(button, t("KeepConfirm", { n: ids?.length ?? 0 }), () => keepPlaces(scene, this.host, ids));
      if (done) ui.notifications?.info(t("Keep.Done", { n: await done }));
      return;
    }
    else if (act === "moment") await this.moments?.[Number(button.dataset.i)]?.run?.(scene);
    this.refresh();
  }
}

function escape(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
