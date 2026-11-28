/**
 * The GM's controls, for the GM alone: one compact panel with a row of small keys along its top, each showing one section.
 *
 * Where they stand (Ingram, 2026-11-21): "The Stagecraft UI needs to be smaller and when I said it should be attached to the
 * scene runner I meant it should be a button inside that Scene Runner perhaps at the top to open it... the current UI is
 * getting completely covered by the Foundry VTT UI." The wing rail she had chosen that morning stood against the edge of the
 * GM's left drawer, which is also where an open drawer pushes Foundry's own scene controls, so the two were drawn over each
 * other. Now another module gives the controls a home of its own (`api.controls.setHome`): the adventure's GM Book has a
 * Stage key on its top row that opens a drawer, and the panel stands in it, off the stage, under nothing. With no home given
 * (Stagecraft on its own), a small Stage key on the stage opens the same panel beside it.
 *
 *   Scene  the scene's own moments, its switches (Life, Board, Hands off), gathering people (formations), Tidy and Places
 *   Cast   who could still come on (the wings), and anyone else, found by name
 *   Light  the lighting desk: looks by name, the fade, Record, and anything another module docks there
 *   Chalk  who may draw, Freeze, Hide wall, Undo, Wipe, Wipe one, where the box of chalk stands
 *   Table  how every screen at the table is coping
 *   More   what is set up between sessions: Keep places, Edit stage
 *
 * A key shows what matters at a glance: how many are waiting (Cast), the colour of the light (Light), a coloured dot when a
 * screen at the table is struggling (Table), a mode that is on (More). The same marks, gathered, are what a home's own key
 * shows (`state()`, and the `stagecraft.controls` hook when they change). A control that cannot be used in this scene is not
 * shown. The cards the GM has chosen (shift-click) get a toolbar over them on the stage; what a press is waiting for is said
 * in a line at the top of the stage.
 *
 * The panel owns only where things are and which section is showing; each section's controls are the same components as
 * before (bar.mjs, blocking-bar.mjs, wings.mjs, health.mjs, light-desk.mjs), mounted into its sections.
 */

import { RAIL_KEYS, keyPlace, panelPlace, seltoolPlace, attentionOf } from "../core/rail.mjs";
import { marginsNow } from "./margins.mjs";
import { NS } from "./scene-data.mjs";

const t = (key, data) => (data ? game.i18n.format(`STAGECRAFT.Rail.${key}`, data) : game.i18n.localize(`STAGECRAFT.Rail.${key}`));

/** Small drawn icons, in the key's own colour, so the panel needs nothing from outside the module. 24 x 24. */
const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const RAIL_ICONS = Object.freeze({
  stage: svg('<path d="M3 6.5c3 1.2 6 1.8 9 1.8s6-.6 9-1.8"/><path d="M3 6.5V19M21 6.5V19M3 19h18"/><path d="M8.5 19v-4.5a3.5 3.5 0 0 1 7 0V19"/>'),
  scene: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>'),
  cast: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c.4-3.6 2.6-5.6 5.5-5.6s5.1 2 5.5 5.6"/><circle cx="17.2" cy="9" r="2.4"/><path d="M16.5 14.6c2.4.1 3.8 1.7 4.2 4.6"/>'),
  light: svg('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'),
  chalk: svg('<path d="M6.5 17.5 16 8" stroke-width="4.2"/><circle cx="4.2" cy="20.2" r=".8" fill="currentColor" stroke="none"/><circle cx="7.4" cy="21.4" r=".6" fill="currentColor" stroke="none"/>'),
  table: svg('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>'),
  more: svg('<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>')
});

/* ---------------------------------------------------------------- a home of the controls' own (api.controls.setHome) */

let homeProvider = null;
const live = new Set();

/**
 * Another module gives the GM's controls a home: `provider()` says where they stand now, an element (they stand in it, in a
 * wrapper of their own), `null` (that home is shut: the controls are put away, and no key of Stagecraft's own stands on the
 * stage, because the other module has the way in) or `undefined` (no home now: the Stage key on the stage). Returns a
 * function that takes it away.
 */
export function setControlsHome(provider) {
  if (typeof provider !== "function") throw new TypeError("a home for the controls must be a function");
  homeProvider = provider;
  refreshControls();
  return () => {
    if (homeProvider !== provider) return;
    homeProvider = null;
    refreshControls();
  };
}

/** Ask the home again, now (it opened, shut or was drawn afresh). */
export function refreshControls() {
  for (const controls of live) controls.redock();
}

function homeNow() {
  if (!homeProvider) return undefined;
  try {
    return homeProvider();
  } catch (err) {
    console.warn(`${NS} | the controls' home failed`, err);
    return undefined;
  }
}

/* ---------------------------------------------------------------- the panel */

export class StageControls {
  constructor(host) {
    this.host = host;
    this.openKey = null;
    this.lastKey = "scene";
    this.mode = "floating";         // "docked" in a home, "parked" (a home that is shut), or "floating" (on the stage)
    this.sections = new Map();
    this.buttons = new Map();
    this.badges = new Map();        // key -> { count, level }
    this.attention = null;
    this.#build();
    live.add(this);
    this.redock();
  }

  /** The container a component draws one key's section into. */
  section(key) { return this.sections.get(key); }

  /** A key of the panel (the lighting desk shows its swatch on its own). */
  button(key) { return this.buttons.get(key); }

  dispose() {
    live.delete(this);
    this.close();
    this.panel?.remove();
    this.dockEl?.remove();
    this.key?.remove();
    this.seltool?.remove();
    this.hintEl?.remove();
    this.panel = this.dockEl = this.key = this.seltool = this.hintEl = null;
  }

  /* ---------------------------------------------------------------- building */

  #build() {
    const root = this.host.root;
    // the Stage key, standing on the stage when nothing else gives the controls a home
    const key = document.createElement("button");
    key.type = "button";
    key.className = "stagecraft-stagekey";
    key.setAttribute("aria-expanded", "false");
    key.setAttribute("aria-controls", "stagecraft-controls");
    key.title = t("Label");
    key.innerHTML = `${RAIL_ICONS.stage}<span class="rail-name"></span><b class="rail-badge" hidden></b>`;
    key.querySelector(".rail-name").textContent = t("stageName");
    key.addEventListener("click", () => (this.panel.hidden ? this.open(this.lastKey) : this.close()));
    key.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.key = key;

    const panel = document.createElement("section");
    panel.className = "stagecraft-panel";
    panel.id = "stagecraft-controls";
    panel.setAttribute("aria-label", t("Label"));
    panel.hidden = true;
    // while a floor plan covers the stage (foundry/rooms.mjs), the top of the panel holds the key that shows the cards under
    // it for a moment (Ingram, C146: "A key or button on the GM panel"): off the picture, where the GM's controls already are
    const roomsBar = document.createElement("div");
    roomsBar.className = "stagecraft-rooms-bar";
    roomsBar.hidden = true;
    const roomsName = document.createElement("span");
    roomsName.className = "rooms-bar-name";
    roomsName.textContent = game.i18n.localize("STAGECRAFT.Rooms.BarName");
    const cardsKey = document.createElement("button");
    cardsKey.type = "button";
    cardsKey.className = "rooms-cards-key";
    cardsKey.addEventListener("click", () => this.onCardsKey?.());
    roomsBar.append(roomsName, cardsKey);
    panel.append(roomsBar);
    this.roomsBar = roomsBar;
    this.cardsKey = cardsKey;
    const tabs = document.createElement("nav");
    tabs.className = "stagecraft-tabs";
    tabs.setAttribute("role", "tablist");
    panel.append(tabs);
    for (const k of RAIL_KEYS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "rail-key";
      b.dataset.key = k;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", "false");
      b.setAttribute("aria-controls", `stagecraft-panel-${k}`);
      b.title = t(`${k}Tip`);
      b.innerHTML = `${RAIL_ICONS[k]}<span class="rail-name"></span><b class="rail-badge" hidden></b>`;
      b.querySelector(".rail-name").textContent = t(`${k}Name`);
      b.addEventListener("click", () => this.toggle(k));
      tabs.append(b);
      this.buttons.set(k, b);
      const body = document.createElement("div");
      body.className = "panel-body";
      body.id = `stagecraft-panel-${k}`;
      body.dataset.key = k;
      body.setAttribute("role", "tabpanel");
      body.setAttribute("aria-label", t(`${k}Name`));
      body.hidden = true;
      panel.append(body);
      this.sections.set(k, body);
    }
    // the panel never passes a press to the stage under it
    panel.addEventListener("pointerdown", (e) => e.stopPropagation());
    root.append(key, panel);
    this.tabs = tabs;
    this.panel = panel;

    // the line that says what a press is waiting for ("Huddle: click the floor where they gather")
    this.hintEl = document.createElement("div");
    this.hintEl.className = "stagecraft-hint";
    this.hintEl.setAttribute("role", "status");
    this.hintEl.hidden = true;
    root.append(this.hintEl);

    // the chosen cards' own toolbar
    this.seltool = document.createElement("div");
    this.seltool.className = "stagecraft-seltool";
    this.seltool.setAttribute("role", "toolbar");
    this.seltool.setAttribute("aria-label", t("ChosenLabel"));
    this.seltool.hidden = true;
    this.seltool.addEventListener("pointerdown", (e) => e.stopPropagation());
    root.append(this.seltool);
  }

  /* ---------------------------------------------------------------- where the panel stands */

  /**
   * Ask the home where the panel stands now, and put it there: in the home's element (always open, a section showing), put
   * away (the home is shut), or on the stage behind its own key.
   */
  redock() {
    if (!this.panel) return;
    const home = homeNow();
    const el = home && typeof home === "object" && typeof home.append === "function" ? home : null;
    if (el) {
      if (!this.dockEl) {
        this.dockEl = document.createElement("div");
        this.dockEl.id = "stagecraft-dock";
        this.dockEl.className = "stagecraft-docked";
      }
      if (this.dockEl.parentElement !== el) el.append(this.dockEl);
      if (this.panel.parentElement !== this.dockEl) this.dockEl.append(this.panel);
      this.mode = "docked";
      this.key.hidden = true;
      this.panel.hidden = false;
      this.panel.classList.add("docked");
      this.panel.style.left = this.panel.style.top = this.panel.style.maxHeight = "";       // where it stood on the stage
      if (!this.openKey) this.open(this.lastKey);
    } else {
      if (this.panel.parentElement !== this.host.root) this.host.root.append(this.panel);
      this.dockEl?.remove();
      this.panel.classList.remove("docked");
      const wasDocked = this.mode === "docked";
      this.mode = home === null ? "parked" : "floating";
      this.key.hidden = this.mode === "parked";
      if (wasDocked || this.mode === "parked") this.close();
    }
    this.place();
  }

  /* ---------------------------------------------------------------- open, shut */

  get isOpen() { return this.openKey !== null && !this.panel?.hidden; }

  /** A key pressed: in a home it shows its section (one always shows); on the stage it shows it, or puts the panel away. */
  toggle(key) {
    if (this.mode !== "docked" && this.openKey === key && !this.panel.hidden) this.close(); else this.open(key);
  }

  open(key) {
    if (!this.sections.has(key) || this.buttons.get(key)?.hidden || this.mode === "parked") return false;
    if (this.openKey && this.openKey !== key) this.#shut(this.openKey);
    this.openKey = key;
    this.lastKey = key;
    this.panel.hidden = false;
    this.sections.get(key).hidden = false;
    const b = this.buttons.get(key);
    b.setAttribute("aria-selected", "true");
    b.classList.add("on");
    this.key.setAttribute("aria-expanded", "true");
    this.key.classList.add("on");
    this.panel.dataset.key = key;
    this.place();
    this.host.pace?.poke(performance.now());
    // the sections whose content is made when shown
    if (key === "light") this.host.lightKey?.open();
    if (key === "table") this.host.healthBoard?.asked();
    return true;
  }

  /**
   * Put the panel away. Returns true if it was open on the stage (so Escape is not also taken by something else). A panel in
   * a home is that home's to put away: it is never shut from the stage.
   */
  close() {
    if (this.mode === "docked") return false;
    const was = this.isOpen;
    if (this.openKey) this.#shut(this.openKey);
    this.openKey = null;
    if (this.panel) this.panel.hidden = true;
    this.key?.setAttribute("aria-expanded", "false");
    this.key?.classList.remove("on");
    return was;
  }

  #shut(key) {
    this.sections.get(key).hidden = true;
    const b = this.buttons.get(key);
    b?.setAttribute("aria-selected", "false");
    b?.classList.remove("on");
    if (key === "light") this.host.lightKey?.close();
    if (key === "cast") this.host.wings?.clearFind?.();
  }

  /* ---------------------------------------------------------------- where */

  /** On the stage: the Stage key clear of the interface round the window's top left, and the open panel beside it. */
  place() {
    const root = this.host.root;
    if (!root || !this.panel || this.mode !== "floating") return;
    const r = root.getBoundingClientRect();
    const at = keyPlace(marginsNow());
    this.key.style.left = `${Math.round(at.left - r.left)}px`;
    this.key.style.top = `${Math.round(at.top - r.top)}px`;
    if (!this.panel.hidden) {
      const p = panelPlace(at, window.innerWidth, window.innerHeight);
      this.panel.style.left = `${Math.round(p.left - r.left)}px`;
      this.panel.style.top = `${Math.round(p.top - r.top)}px`;
      this.panel.style.maxHeight = `${p.maxHeight}px`;
    }
  }

  /**
   * A small mark on a key: a number, or a dot for a level that needs the GM's eye ("warn": someone is slow, "bad": someone is
   * struggling, "on": a mode is on that is switched off from this key, such as Edit stage). Any other level ("ok", "plain",
   * "stale" before anyone has reported, null) shows nothing. The marks together are what the Stage key (or a home's own key)
   * shows: `state()`, and the `stagecraft.controls` hook when that changes.
   */
  setBadge(key, { count = null, level = null } = {}) {
    const badge = this.buttons.get(key)?.querySelector(".rail-badge");
    if (!badge) return;
    const show = (count !== null && count > 0) || level === "warn" || level === "bad" || level === "on";
    badge.hidden = !show;
    badge.textContent = count !== null && count > 0 ? String(count) : "";
    badge.dataset.level = level ?? "";
    this.badges.set(key, { count, level });
    const attention = attentionOf(this.badges);
    const dot = this.key?.querySelector(".rail-badge");
    if (dot) { dot.hidden = !attention; dot.dataset.level = attention ?? ""; }
    if (attention !== this.attention) {
      this.attention = attention;
      Hooks.callAll("stagecraft.controls", this.state());
    }
  }

  /** What the keys show now: { attention, mode, open, keys: { [key]: { count, level } } }. */
  state() {
    return { attention: this.attention, mode: this.mode, open: this.openKey, keys: Object.fromEntries(this.badges) };
  }

  /** Show or hide a key that the scene has nothing for. */
  showKey(key, on) {
    const b = this.buttons.get(key);
    if (!b || b.hidden === !on) return;
    b.hidden = !on;
    if (!on && this.openKey === key) {
      this.#shut(key);
      this.openKey = null;
      if (this.mode === "docked") this.open("scene"); else this.close();
    }
  }

  /**
   * The cards' key, at the top of the panel while a floor plan is up on this screen: `on` shows it, `peeking` says whether
   * the cards are showing under the plan now, and `onToggle` is called on a press. The Stage key wears the "on" dot while
   * the plan is up, so a GM whose panel is put away still sees that the cards are hidden.
   */
  roomsKey({ on = false, peeking = false, onToggle = null } = {}) {
    if (!this.roomsBar) return;
    this.roomsBar.hidden = !on;
    this.onCardsKey = on ? onToggle : null;
    this.cardsKey.textContent = game.i18n.localize(peeking ? "STAGECRAFT.Rooms.HideCards" : "STAGECRAFT.Rooms.ShowCards");
    this.cardsKey.setAttribute("aria-pressed", peeking ? "true" : "false");
    this.cardsKey.classList.toggle("on", !!peeking);
    this.key?.classList.toggle("rooms-up", !!on);
  }

  /** The line at the top of the stage: what a press is waiting for, and how many are chosen. Empty: hidden. */
  hint(text) {
    if (!this.hintEl) return;
    this.hintEl.hidden = !text;
    this.hintEl.textContent = text ?? "";
  }

  /* ---------------------------------------------------------------- the chosen cards' toolbar */

  /** The GM's choice changed (shift-click, a formation made, Escape): the toolbar is built afresh. */
  selectionChanged() {
    const n = this.host.selected?.size ?? 0;
    const tool = this.seltool;
    if (!tool) return;
    tool.hidden = n === 0;
    if (!n) { tool.replaceChildren(); return; }
    const blocking = this.host.blocking;
    const button = (label, act, extra = {}) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.dataset.act = act;
      for (const [k, v] of Object.entries(extra)) b.dataset[k] = v;
      return b;
    };
    const count = document.createElement("span");
    count.className = "chosen";
    count.textContent = t("ChosenCount", { n });
    const kinds = blocking?.formationKinds?.() ?? [];
    const forms = kinds.map((k) => button(blocking.formationLabel(k), "form", { kind: k }));
    // two rows: how many, and the few things done to them at once; then where they could gather
    const row = (className, ...items) => { const r = document.createElement("div"); r.className = className; r.append(...items); return r; };
    tool.replaceChildren(
      row("seltool-acts", count, button(t("ChosenDown"), "down"), button(t("ChosenKeep"), "keep"), button(t("ChosenClear"), "clear")),
      row("seltool-forms", ...forms)
    );
    for (const b of tool.querySelectorAll('[data-act="form"]')) b.classList.toggle("on", blocking?.armed === b.dataset.kind);
    tool.onclick = (e) => {
      const b = e.target.closest("button[data-act]");
      if (!b) return;
      this.host.pace?.poke(performance.now());
      if (b.dataset.act === "form") blocking?.arm(b.dataset.kind);
      else if (b.dataset.act === "down") blocking?.knockChosen();
      else if (b.dataset.act === "keep") blocking?.keepChosen(b);
      else if (b.dataset.act === "clear") { this.host.selected.clear(); blocking?.selectionChanged(); this.selectionChanged(); }
    };
    tool.ondblclick = (e) => {
      const b = e.target.closest('button[data-act="form"]');
      if (b) blocking?.formNow(b.dataset.kind);
    };
    this.frame(true);
  }

  /** Each frame the stage draws: the chosen cards' toolbar stands over them as the picture now puts them. */
  frame(force = false) {
    const tool = this.seltool;
    const host = this.host;
    if (!tool || tool.hidden || !host.stage || !host.backend?.project) return;
    const boxes = [];
    for (const id of host.selected ?? []) {
      const c = host.stage.cards.get(id);
      if (!c) continue;
      const half = (c.w ?? 280) * (c.grow ?? 1) / 2;
      const h = (c.h ?? 468) * (c.grow ?? 1);
      const head = host.backend.project({ X: c.puppet.x, Y: h, Z: c.Z });
      const foot = host.backend.project({ X: c.puppet.x, Y: 0, Z: c.Z });
      const side = host.backend.project({ X: c.puppet.x + half, Y: 0, Z: c.Z });
      const w = Math.abs(side.x - foot.x);
      boxes.push({ left: foot.x - w, right: foot.x + w, top: head.y, bottom: foot.y });
    }
    const at = seltoolPlace(boxes, tool.offsetWidth || 400, tool.offsetHeight || 46, host.root.clientWidth, host.root.clientHeight);
    if (!at) return;
    const key = `${at.x},${at.y}`;
    if (!force && key === this.toolAt) return;
    this.toolAt = key;
    tool.style.transform = `translate(${at.x}px, ${at.y}px)`;
  }

  /** The scene changed: keys with nothing to offer here are hidden, and the panel goes where its home says. */
  refresh() {
    const host = this.host;
    this.showKey("chalk", !!host.chalk);
    this.redock();
  }
}
