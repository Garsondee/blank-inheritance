/**
 * The demo/walkthrough runner — the Foundry-touching half of core/demo.mjs.
 *
 * ideas/entries/ui-demo-walkthrough-system.json, greenlit 2026-09-18 as the
 * proof for that same day's integration pass: "a nice big obvious button to
 * access a menu of possible demos... anything which breaks should break
 * during the demo because we always run real commands on the real server."
 *
 * Every step below either calls the exact exported function a macro/menu
 * click would use (openBook — there is no pre-existing button for
 * "start a session," a GM would run this from a macro too), or clicks a REAL
 * button on the REAL rendered GM Book / Deck, the same element a GM's
 * own mouse would land on. A step that cannot find its element, or whose
 * expected end state never arrives, throws — visibly stalling the demo at
 * exactly that step, which is the whole point: a renamed data-action or a
 * broken wire shows up here before it shows up live at the table.
 *
 * A menu of possible demos, per the idea's own framing — DEMOS is an array
 * for exactly that reason, even though only one exists today.
 */

import { advanceDemo, demoState, retreatDemo, validateDemo } from "../core/demo.mjs";
import { deriveFoundryId } from "../core/ids.mjs";
import { bookState, getBook, openBook } from "./book.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const MODULE_ID = "blank-inheritance";
const TEMPLATE_ROOT = `modules/${MODULE_ID}/templates/demo`;

// The Book episode the helpers open: set by the 2.0 demo that needs it (the old one, c1e1, is retired).
const EPISODE = null;

/** The Book scene the table is live on: the Book follows the table, whichever way it was moved. */
function liveScene() {
  return bookState().live ?? "";
}

/** Open the Book on a scene and wait until it is showing. */
async function openOnBook(sceneId) {
  await openBook(EPISODE, sceneId);
  await waitUntil(() => getBook()?.isOpen === true && bookState().reading === sceneId, { onTimeout: "the GM Book never opened on that scene" });
}

/** Go live on the scene the Book is showing: Go live is one-way, so it is pressed twice, as a GM would. */
async function goLiveOnBook() {
  await clickOnBook('[data-action="goLive"]');
  await new Promise((resolve) => setTimeout(resolve, 300));
  await clickOnBook('[data-action="goLive"]');
}

function stagedSting(portraitId) {
  const cast = canvas?.scene?.getFlag(MODULE_ID, "stage")?.cast ?? [];
  return cast.find((m) => m.portraitId === portraitId)?.sting ?? null;
}

/** Foundry's own deterministic scene id for a scene-set.json entry — the same derivation foundry/scene-build.mjs used to create it. */
function sceneFoundryId(sourceId) {
  return deriveFoundryId(`scene-${sourceId}`);
}

async function waitUntil(predicate, { timeoutMs = 6000, intervalMs = 100, onTimeout } = {}) {
  const start = Date.now();
  for (;;) {
    if (await predicate()) return;
    if (Date.now() - start >= timeoutMs) throw new Error(onTimeout ?? "timed out waiting for the expected state");
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

/**
 * Click a real button on the real rendered GM Book.
 *
 * Waits briefly for the element to exist first — #onPickScene's own
 * `game.settings.set(...)` resolves before its OWN subsequent `this.render()`
 * repaints the DOM, and a raw `.click()` never awaits the handler it invokes
 * anyway, so a step that just changed the brief and immediately looks for
 * the NEW brief's own backdrop button can otherwise run a beat ahead of the
 * panel's own re-render (found live 2026-09-18, mid-demo, on exactly this
 * sequence). Still throws loudly, same as before, once the short wait is
 * actually exhausted — a genuinely moved/renamed data-action must still
 * stall the demo, not silently skip the step.
 */
async function clickOnBook(selector, { timeoutMs = 2000 } = {}) {
  const start = Date.now();
  for (;;) {
    const element = getBook()?.element?.querySelector(selector);
    if (element) return element.click();
    if (Date.now() - start >= timeoutMs) throw new Error(`Could not find "${selector}" on the GM Book — has it moved or been renamed?`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

/** Click a real button on the real rendered Deck. */
function clickOnDeck(selector) {
  const element = document.getElementById("bi-command-bar")?.querySelector(selector);
  if (!element) throw new Error(`Could not find "${selector}" on the Deck — has it moved or been renamed?`);
  element.click();
}

/**
 * The demos (a menu: core/demo.mjs). Empty since 2026-11-23: the two demos here walked the OLD plot's Episode One live (The Road
 * In, Kit Issue with Nobu, the Canteen with Taka, the candidates' map walk), and the old plot left the build (D154, card bi-a67).
 * They are kept whole in quarantine/old-plot/module/blank-inheritance/scripts/foundry/demo-runner.mjs. A 2.0 demo is added here
 * once 2.0 has scenes to walk; the helpers above (openOnBook, goLiveOnBook, clickOnBook, clickOnDeck, waitUntil) are for it.
 */
export const DEMOS = Object.freeze([]);

/* ---------------------------------------------------------------------- */
/*  The panel                                                              */
/* ---------------------------------------------------------------------- */

export class DemoRunner extends HandlebarsApplicationMixin(ApplicationV2) {
  #open = false;
  #demo = null;
  #index = 0;
  #busy = false;
  #error = null;

  static DEFAULT_OPTIONS = {
    id: "bi-demo-runner",
    tag: "div",
    classes: ["bi-demo-runner-standalone"],
    window: { frame: false, positioned: false },
    actions: {
      toggle: DemoRunner.#onToggle,
      start: DemoRunner.#onStart,
      next: DemoRunner.#onNext,
      back: DemoRunner.#onBack,
      reset: DemoRunner.#onReset,
      exit: DemoRunner.#onExit
    }
  };

  static PARTS = { body: { template: `${TEMPLATE_ROOT}/panel.hbs` } };

  /** Persistent chrome mounts into #interface, same idiom as every other panel here. */
  async _insertElement(element) {
    const existing = document.getElementById(element.id);
    if (existing) existing.replaceWith(element);
    else (document.getElementById("interface") ?? document.body).append(element);
    return element;
  }

  get open() {
    return this.#open;
  }

  toggle() {
    DemoRunner.#onToggle.call(this);
  }

  /** @override */
  async _prepareContext() {
    if (!this.#demo) {
      return {
        open: this.#open,
        running: false,
        demos: DEMOS.map((d) => ({ id: d.id, title: game.i18n.localize(d.titleKey) })),
        error: this.#error
      };
    }
    const state = demoState(this.#demo.steps, this.#index);
    return {
      open: this.#open,
      running: true,
      title: game.i18n.localize(this.#demo.titleKey),
      progress: state.progress,
      narration: game.i18n.localize(state.step.narrationKey),
      isFirst: state.isFirst,
      isLast: state.isLast,
      busy: this.#busy,
      canReset: Boolean(this.#demo.reset),
      error: this.#error
    };
  }

  static #onToggle() {
    this.#open = !this.#open;
    this.render({});
  }

  static #onStart(event, target) {
    const demo = DEMOS.find((d) => d.id === target.dataset.demoId);
    if (!demo) return;
    const problems = validateDemo(demo);
    if (problems.length) {
      this.#error = problems.join("; ");
      this.render({});
      return;
    }
    this.#demo = demo;
    this.#index = 0;
    this.#error = null;
    this.render({});
  }

  /** GM-paced by construction (design/ux-doctrine.md's own "judgement is never automated" reasoning) — a step only ever runs on a deliberate click here. */
  static async #onNext() {
    if (this.#busy || !this.#demo) return;
    const state = demoState(this.#demo.steps, this.#index);
    this.#busy = true;
    this.#error = null;
    this.render({});
    try {
      await state.step.run();
      this.#index = advanceDemo(this.#demo.steps, this.#index);
    } catch (err) {
      console.error(`Blank Inheritance | Demo step "${state.step.id}" failed:`, err);
      this.#error = err?.message ?? String(err);
    } finally {
      this.#busy = false;
      this.render({});
    }
  }

  static #onBack() {
    if (!this.#demo || this.#busy) return;
    this.#index = retreatDemo(this.#demo.steps, this.#index);
    this.#error = null;
    this.render({});
  }

  /**
   * "I have no way to reset things currently to before 'The Road In' so
   * that I can test that first transition" (Ingram, 2026-09-23) — rewinds
   * whatever the running demo's own `reset` does
   * and restarts its step sequence from the top, without leaving the demo
   * entirely the way Exit does.
   */
  static async #onReset() {
    if (this.#busy || !this.#demo?.reset) return;
    this.#busy = true;
    this.#error = null;
    this.render({});
    try {
      await this.#demo.reset();
      this.#index = 0;
    } catch (err) {
      console.error("Blank Inheritance | Demo reset failed:", err);
      this.#error = err?.message ?? String(err);
    } finally {
      this.#busy = false;
      this.render({});
    }
  }

  static #onExit() {
    this.#demo = null;
    this.#index = 0;
    this.#error = null;
    this.render({});
  }
}

let active = null;

export function mountDemoRunner() {
  if (!game.user?.isGM) return null;
  if (!active) active = new DemoRunner();
  active.render({ force: true });
  return active;
}

export function toggleDemoRunner() {
  (active ?? mountDemoRunner())?.toggle();
  return active;
}

export function getDemoRunner() {
  return active;
}

/** The "big obvious button" — a macro, same idiom as every other GM entry point in this module (createDirectorPanelMacroIfMissing, createSceneSetMacroIfMissing). */
export async function createDemoMacroIfMissing() {
  if (!game.user?.isGM) return;
  const macroId = await deriveFoundryId("demo-runner-macro");
  if (game.macros.get(macroId)) return;
  await Macro.create(
    {
      _id: macroId,
      name: game.i18n.localize("BLANKINHERITANCE.Demo.MacroName"),
      type: "script",
      img: "icons/svg/aura.svg",
      command: `await game.modules.get("${MODULE_ID}").api.toggleDemoRunner();`
    },
    { keepId: true }
  );
}
