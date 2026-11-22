/**
 * The GM's chalk controls, in the wing rail's Chalk panel (rail.mjs; a strip across the top of the stage until 2026-11-21).
 * Everything here is real for every screen at once, because each press writes to the scene's own flags or to the chalk
 * journal, which Foundry sends to everyone.
 *
 *   Who may draw   as the scene says, off, in chalk zones only, or anywhere: the GM's override of a serious scene, or the reverse
 *   Freeze         keep the wall, take the chalk away
 *   Hide wall      put the wall out of sight without losing it
 *   Undo           take the newest stroke off the wall, whoever drew it
 *   Box here       then click the floor: the box of chalk stands there (armed by the blocking controls, blocking-bar.mjs)
 *   Wipe           clear the wall: a second press does it (arm.mjs), never a dialog
 *   Wipe one       a button for each person who has drawn here; a second press clears just theirs
 *
 * Hands off (only a GM moves cards) moved to the Scene panel with the scene's other switches.
 */

import { NS } from "./scene-data.mjs";
import { armOrAct, isArmed } from "./arm.mjs";

const t = (key, data) => (data ? game.i18n.format(`STAGECRAFT.Bar.${key}`, data) : game.i18n.localize(`STAGECRAFT.Bar.${key}`));

const MODES = ["", "off", "zones", "anywhere"];     // "" is "as the scene says"

export class StageBar {
  /** `mount` is where it goes (the rail's Chalk panel); without one, onto the stage itself. */
  constructor(host, { mount = null } = {}) {
    this.host = host;
    this.el = document.createElement("div");
    this.el.className = "stagecraft-chalk-tools";
    this.el.setAttribute("role", "toolbar");
    this.el.setAttribute("aria-label", t("Label"));
    this.el.innerHTML = `
      <div class="tools-sec">
        <h3 class="sec-head" data-head="mode"></h3>
        <div class="seg" role="radiogroup">${MODES.map((m) => `<button type="button" data-act="mode" data-mode="${m}" role="radio"></button>`).join("")}</div>
      </div>
      <div class="tools-sec">
        <div class="row">
          <button type="button" data-act="freeze"></button>
          <button type="button" data-act="hide"></button>
          <button type="button" data-act="undo"></button>
          <button type="button" data-act="box"></button>
        </div>
      </div>
      <div class="tools-sec">
        <div class="row">
          <button type="button" data-act="wipe" class="danger"></button>
          <button type="button" data-act="wipeone"></button>
        </div>
        <div class="who" hidden></div>
      </div>`;
    (mount ?? host.root).append(this.el);
    this.el.addEventListener("click", this.#click);
    this.refresh();
  }

  dispose() {
    this.el?.removeEventListener("click", this.#click);
    this.el?.remove();
    this.el = null;
  }

  get #scene() { return this.host.scene; }
  get #live() { return this.#scene.flags?.[NS]?.live ?? {}; }

  /** Show the state the scene is in now. */
  refresh() {
    if (!this.el) return;
    const chalk = this.host.chalk;
    if (!chalk) { this.el.hidden = true; return; }
    this.el.hidden = false;
    const policy = chalk.policy();
    const override = this.#live.chalk?.mode ?? null;
    const sceneMode = this.host.description?.chalk?.mode ?? "off";
    const set = (act, text, { on = false, tip = "", disabled = false } = {}) => {
      const b = this.el.querySelector(`[data-act="${act}"]`);
      if (!b || isArmed(b)) return;
      b.textContent = text;
      b.title = tip;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.classList.toggle("on", on);
      b.disabled = disabled;
    };
    this.el.querySelector('[data-head="mode"]').textContent = t("Mode.Label");
    for (const b of this.el.querySelectorAll('[data-act="mode"]')) {
      const m = b.dataset.mode;
      const on = (override ?? "") === m;
      b.textContent = m ? t(`Mode.${m}`) : t("Mode.scene", { mode: t(`Mode.${sceneMode}`) });
      b.title = t("Mode.Tip");
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.classList.toggle("on", on);
    }
    set("freeze", t("Freeze.Label"), { on: policy.locked, tip: t("Freeze.Tip") });
    set("hide", t("Hide.Label"), { on: this.#live.chalkHidden === true, tip: t("Hide.Tip") });
    set("undo", t("Undo.Label"), { tip: t("Undo.Tip"), disabled: !chalk.store.ready });
    set("box", t("Box.Label"), { on: this.host.blocking?.armed === "box", tip: t("Box.Tip") });
    set("wipe", t("Wipe.Label"), { tip: t("Wipe.Tip"), disabled: !chalk.store.ready });
    set("wipeone", t("WipeOne.Label"), { on: !this.el.querySelector(".who").hidden, tip: t("WipeOne.Tip"), disabled: !chalk.store.ready });
  }

  /** The people who have drawn here, a button each: a second press clears what that one drew. */
  #painters() {
    const box = this.el.querySelector(".who");
    const who = this.host.chalk?.painters() ?? [];
    if (!who.length) { box.replaceChildren(Object.assign(document.createElement("p"), { className: "none", textContent: t("WipeOne.None") })); return; }
    box.replaceChildren(...who.map((w) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.act = "wipeby";
      b.dataset.by = w.by;
      b.dataset.name = w.name;
      b.textContent = t("WipeOne.Who", { name: w.name, tiles: w.tiles });
      return b;
    }));
  }

  #click = (event) => {
    const button = event.target.closest("button[data-act]");
    if (!button || button.disabled) return;
    this.#act(button).catch((err) => console.warn(`${NS} | the chalk controls could not do "${button.dataset.act}"`, err));
  };

  async #act(button) {
    const scene = this.#scene;
    const chalk = this.host.chalk;
    const store = chalk?.store;
    const act = button.dataset.act;
    if (act === "mode") {
      await scene.update({ [`flags.${NS}.live.chalk.mode`]: button.dataset.mode || null });
    } else if (act === "freeze") {
      await scene.update({ [`flags.${NS}.live.chalk.locked`]: !chalk.policy().locked });
    } else if (act === "hide") {
      await scene.update({ [`flags.${NS}.live.chalkHidden`]: !(this.#live.chalkHidden === true) });
    } else if (act === "undo") {
      // the newest stroke on the whole wall, whoever made it (each layer keeps what its last strokes covered)
      await store.undo(scene.id);
    } else if (act === "box") {
      this.host.blocking?.arm("box");
    } else if (act === "wipe") {
      await armOrAct(button, t("Wipe.Confirm"), () => store.wipe(scene.id));
      return;
    } else if (act === "wipeone") {
      const box = this.el.querySelector(".who");
      box.hidden = !box.hidden;
      if (!box.hidden) this.#painters();
    } else if (act === "wipeby") {
      // one person's layer goes, and the rest stays
      await armOrAct(button, t("WipeOne.Confirm", { name: button.dataset.name }), async () => {
        await store.wipe(scene.id, { by: button.dataset.by });
        this.#painters();
      });
      return;
    }
    this.refresh();
  }
}
