/**
 * The lighting desk's interface, for the GM alone (design/stagecraft/lighting.md). Two modes in one component, as
 * Ingram asked for: a key showing a swatch of whatever the stage is lit by right now; and, on a press, the desk —
 * type-to-summon first (a search box over every look, built-in and the scene's own), the fade time, Record, and a
 * strip slot other modules dock into (the music desk's own strip).
 *
 * Since 2026-11-21 the key is the wing rail's Light key and the desk is drawn into the rail's Light panel (rail.mjs;
 * the host passes `key` and `mount`). Without them, as before, it makes its own small round key and opens the desk as
 * a popover on the page itself (the same reasoning a card's menu uses, card-menu.mjs: the stage sits under every
 * window, so nothing here is drawn INTO it). Where the key has stood: top right on its own; then (2026-10-25, Ingram:
 * "bad positioning, it's under the Foundry VTT UI... put it in the Stagecraft general controls which are centered on
 * the scene") in the centred row; now on the rail, beside the GM's left drawer.
 *
 * Not built yet, by design (ledger group W): a full fader/colour-wheel programmer, Blind preview before GO, and a cue
 * LIST (several looks queued in order) — the type-to-summon key is the primary surface Ingram asked for; these are
 * the "larger UI mode" extras to grow into once she has used this.
 *
 * Verified live: tools/stagecraft/bench/light-desk-check.mjs (no Foundry needed, the module's own bench).
 */

import { NS } from "./scene-data.mjs";
import { sharedNow } from "./blocking.mjs";
import { lightCueOf, authoredLooksOf, playLook, recordLook } from "./lighting.mjs";
import { liveLook } from "../core/light-cue.mjs";
import { allLooks, cssColour, matchLooks, swatchColour } from "../core/light-desk.mjs";

const t = (key) => game.i18n.localize(key);

/** A fade a GM reaches for most: a snap, an ordinary cross, and a sneak nobody notices happening (design's own numbers). Each name is a plain literal key, not built from `id` — the language-file test can only check a key it can read whole out of the source. */
const FADE_PRESETS = Object.freeze([
  { sec: 0, key: "STAGECRAFT.Light.Fade.snap" },
  { sec: 4, key: "STAGECRAFT.Light.Fade.cross" },
  { sec: 60, key: "STAGECRAFT.Light.Fade.sneak" }
]);

const stripProviders = new Set();

/**
 * Add your own strip to the lighting desk (the music desk's own, say): `provider()` returns an HTMLElement, or a
 * promise of one, mounted into the desk's strip slot every time it opens. Returns a function that takes it away.
 */
export function registerDeskStrip(provider) {
  if (typeof provider !== "function") throw new TypeError("a desk strip provider must be a function");
  stripProviders.add(provider);
  return () => stripProviders.delete(provider);
}

export class LightDesk {
  /**
   * `key` and `mount` put the desk in the wing rail (rail.mjs): the rail's Light key shows the swatch and opens the rail's
   * Light panel, and the desk is drawn into `mount` there, with the rail deciding when it opens and shuts. Without them it makes
   * its own key and opens as a popover under it.
   */
  constructor(host, { key = null, mount = null } = {}) {
    this.host = host;
    this.fadeSec = 4;
    this.panel = null;
    this.mount = mount;
    this.onDown = (e) => { if (this.panel && !this.panel.contains(e.target) && e.target !== this.key) this.close(); };
    this.onKey = (e) => { if (this.panel && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); this.close(); } };

    if (key) {
      this.key = key;
      this.ownKey = false;
    } else {
      this.key = document.createElement("button");
      this.key.type = "button";
      this.key.className = "stagecraft-light-key";
      this.key.setAttribute("aria-haspopup", "true");
      this.key.setAttribute("aria-expanded", "false");
      this.key.addEventListener("click", () => this.toggle());
      (host.topRow ?? host.root).append(this.key);
      this.ownKey = true;
    }
    this.key.title = t("STAGECRAFT.Light.Key");
    this.refresh();
  }

  get isOpen() { return !!this.panel; }
  get #scene() { return this.host.scene; }

  dispose() {
    this.close();
    if (this.ownKey) this.key?.remove();
    this.key = null;
  }

  /** The key's own swatch: whatever the stage is actually lit by right now. Also redraws the open panel's list, so a GO from another screen is seen here too. */
  refresh() {
    if (!this.key) return;
    this.key.style.setProperty("--swatch", cssColour(swatchColour(this.#liveLook())));
    if (this.panel) this.#renderList();
  }

  #liveLook() {
    return liveLook(lightCueOf(this.#scene), authoredLooksOf(this.#scene), sharedNow());
  }

  toggle() { if (this.isOpen) this.close(); else this.open(); }

  open() {
    if (this.panel || !this.key) return;
    const el = document.createElement("div");
    el.id = "stagecraft-light-desk";
    if (this.mount) el.classList.add("docked");
    else el.setAttribute("popover", "manual");
    el.setAttribute("role", this.mount ? "group" : "dialog");
    el.setAttribute("aria-label", t("STAGECRAFT.Light.Label"));
    el.innerHTML = `
      <input type="search" class="light-desk-search" placeholder="${t("STAGECRAFT.Light.Search")}" autocomplete="off">
      <div class="light-desk-list" role="listbox"></div>
      <div class="light-desk-fade">
        ${FADE_PRESETS.map((p) => `<button type="button" data-fade="${p.sec}">${t(p.key)}</button>`).join("")}
        <label>${t("STAGECRAFT.Light.Fade.Label")} <input type="number" min="0" max="600" step="1" class="light-desk-fade-n" value="${this.fadeSec}"> ${t("STAGECRAFT.Light.Fade.Sec")}</label>
      </div>
      <div class="light-desk-record">
        <input type="text" class="light-desk-name" placeholder="${t("STAGECRAFT.Light.NamePlaceholder")}">
        <button type="button" class="light-desk-record-btn">${t("STAGECRAFT.Light.Record")}</button>
      </div>
      <div class="light-desk-strips"></div>
    `;
    this.panel = el;
    if (this.mount) {
      this.mount.append(el);
    } else {
      document.body.append(el);
      this.key.setAttribute("aria-expanded", "true");
      try { el.showPopover?.(); } catch { /* already shown, or no popovers here: the z-index holds it on top */ }
    }

    el.querySelector(".light-desk-search").addEventListener("input", (e) => this.#renderList(e.target.value));
    for (const b of el.querySelectorAll("[data-fade]")) {
      b.addEventListener("click", () => {
        this.fadeSec = Number(b.dataset.fade);
        el.querySelector(".light-desk-fade-n").value = this.fadeSec;
      });
    }
    el.querySelector(".light-desk-fade-n").addEventListener("change", (e) => { this.fadeSec = Math.max(0, Math.min(600, Number(e.target.value) || 0)); });
    el.querySelector(".light-desk-record-btn").addEventListener("click", () => this.#record());

    this.#renderList();
    this.#mountStrips();
    if (this.mount) return;               // in the rail's panel: the rail places it, and puts it away
    this.#place();
    document.addEventListener("pointerdown", this.onDown, true);
    document.addEventListener("keydown", this.onKey, true);
  }

  close() {
    if (!this.panel) return;
    document.removeEventListener("pointerdown", this.onDown, true);
    document.removeEventListener("keydown", this.onKey, true);
    this.panel.remove();
    this.panel = null;
    if (!this.mount) this.key?.setAttribute("aria-expanded", "false");
  }

  /** The panel hangs under the key, kept on screen (the same corner-clamping reasoning card-menu.mjs's own placement uses). */
  #place() {
    if (!this.panel || !this.key) return;
    const r = this.key.getBoundingClientRect();
    const top = Math.min(r.bottom + 6, window.innerHeight - 40);
    const right = Math.max(8, window.innerWidth - r.right);
    this.panel.style.top = `${Math.max(8, top)}px`;
    this.panel.style.right = `${right}px`;
  }

  #renderList(query = this.panel?.querySelector(".light-desk-search")?.value ?? "") {
    if (!this.panel) return;
    const matches = matchLooks(allLooks(authoredLooksOf(this.#scene)), query);
    const list = this.panel.querySelector(".light-desk-list");
    // nothing played yet is "as-painted" showing, exactly as it reads on the stage, so that is what is marked current
    const current = lightCueOf(this.#scene)?.to ?? "as-painted";
    list.innerHTML = matches.length
      ? matches.map((l) => `<button type="button" role="option" data-id="${l.id}" aria-selected="${l.id === current}"><i style="background:${cssColour(swatchColour(l.look))}"></i>${l.label}</button>`).join("")
      : `<p class="light-desk-empty">${t("STAGECRAFT.Light.Nothing")}</p>`;
    for (const b of list.querySelectorAll("[data-id]")) b.addEventListener("click", () => playLook(this.#scene, b.dataset.id, { fade: this.fadeSec }));
  }

  async #mountStrips() {
    const slot = this.panel?.querySelector(".light-desk-strips");
    if (!slot) return;
    slot.innerHTML = "";
    for (const provider of stripProviders) {
      try {
        const el = await provider();
        if (el instanceof HTMLElement && this.panel) slot.append(el);
      } catch (err) {
        console.warn(`${NS} | a desk strip failed`, err);
      }
    }
  }

  /** Record: whatever is showing right now, kept under a name of its own. The id is made from the name; recording the same name again overwrites it in place (foundry/lighting.mjs#recordLook). */
  async #record() {
    const field = this.panel?.querySelector(".light-desk-name");
    const name = field?.value?.trim();
    if (!name) return;
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || `look-${Date.now()}`;
    await recordLook(this.#scene, id, name, this.#liveLook());
    if (field) field.value = "";
    this.#renderList();
  }
}
