/**
 * The GM Book: the GM's script for Episodes One and Two, on screen beside the table (design/gm-book.md).
 *
 * Replaces the Scene Runner for the episodes written as Book pages. Everything it decides lives in core/book/ (the page
 * grammar, the run state, the view model); this file is the Foundry half: it loads the compiled episode, renders it,
 * writes the run state, and turns a press into the module's existing plumbing (moving the table, the check console,
 * the choice prompt, fights, handouts, the stage, sound, the session log, The City).
 *
 * GM-ONLY BY CONSTRUCTION, like the Runner: it is never mounted on a player's client.
 *
 * Three rules from the review this file keeps (reviews/ui-ux-review-2026-10-25.md):
 * - Reading is not cueing (M3). Opening a scene changes what the GM reads; only Go live moves the table.
 * - Nothing irreversible hides behind a modal or looks reversible (G7, PAT-4). One-way actions arm on the first press
 *   and act on the second, in place, and say what cannot be undone.
 * - No invisible stored state (G8, G9, PAT-5). The one preference kept per browser, the Book's width, is shown on its
 *   header with the current choice lit.
 *
 * And one rule from Ingram (design/scene-edits.md): she rewrites scenes on the live server, and nothing old may
 * overwrite what she wrote. The Edit key opens the page itself; a save is a record in storage/ (foundry/book-edits.mjs)
 * that the Book shows at once and after every deploy, until tools/book/edits.mjs has merged it home.
 */

import { bookView, indexBook, TABS } from "../core/book/view.mjs";
import {
  clearLanding,
  closeScene,
  emptyBookState,
  goLive,
  markRead,
  normalizeBookState,
  recordPicks,
  recordResult,
  setAttitude,
  setEpisode,
  setReading,
  stampLanding,
  toggleFlag,
  undoResult
} from "../core/book/state.mjs";
import { FALLBACK_SKILL_SLUGS } from "../core/skills.mjs";
import { needsTravel } from "../core/travel-trigger.mjs";
import { fetchModuleJson } from "./io.mjs";
import { checkConsoleProvider, currentCheck, openCheckConsole, sessionResults, setCheckConsoleProvider } from "./check-console.mjs";
import { closeChoicePrompt, currentChoicePrompt, openChoicePrompt } from "./choice-prompt.mjs";
import { setUpFight } from "./fight-setup.mjs";
import { fileHandout } from "./handouts.mjs";
import { summonToStage } from "./stage.mjs";
import { primeStagePortraits, stagePortraitFor, summonDescriptorFor } from "./stage-cast.mjs";
import { applySoundscape } from "./audio-director.mjs";
import { recordLogEntry } from "./session-log.mjs";
import { fileToStory, openStorySoFar } from "./story-so-far.mjs";
import { bookEditsState, checkPage, loadBookEdits, overlayEpisode, resetBookEditsCache, saveBookEdit, saveBookSeal } from "./book-edits.mjs";
import { savedLabel } from "../core/book/edits.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const MODULE_ID = "blank-inheritance";
const TEMPLATE = `modules/${MODULE_ID}/templates/book/book.hbs`;
const SETTING_STATE = "bookState";
const SETTING_SIZE = "bookSize";
export const SIZES = Object.freeze([
  { id: "narrow", label: "Narrow", width: "clamp(520px, 30vw, 760px)" },
  { id: "comfortable", label: "Comfortable", width: "clamp(620px, 38vw, 1040px)" },
  { id: "wide", label: "Wide", width: "clamp(760px, 50vw, 1400px)" }
]);
const DEGREE_FROM_CONSOLE = { criticalSuccess: "crit", success: "success", failure: "fail", criticalFailure: "critfail" };
const DEGREE_TO_CONSOLE = { crit: "criticalSuccess", success: "success", fail: "failure", critfail: "criticalFailure" };
const ARM_MS = 6000;

/* ------------------------------------------------------------------ settings and state */

export function registerBookSettings() {
  game.settings.register(MODULE_ID, SETTING_STATE, {
    scope: "world",
    config: false,
    type: Object,
    default: emptyBookState(),
    onChange: () => refreshBook()
  });
  game.settings.register(MODULE_ID, SETTING_SIZE, {
    scope: "client",
    config: false,
    type: String,
    default: "comfortable",
    onChange: () => {
      applyBookWidth();
      relayout();
    }
  });
}

export function bookState() {
  try {
    return normalizeBookState(game.settings.get(MODULE_ID, SETTING_STATE));
  } catch {
    return emptyBookState();
  }
}

let writing = Promise.resolve();
/** Read, change by a pure step, write: one at a time, so two quick presses never lose one another. */
export function updateBook(step) {
  const run = writing.then(async () => {
    if (!game.user?.isGM) return bookState();
    const before = bookState();
    const after = step(before);
    if (!after || after === before) return before;
    await game.settings.set(MODULE_ID, SETTING_STATE, after);
    return after;
  });
  writing = run.catch(() => {});
  return run;
}

const sizeId = () => {
  try {
    const id = game.settings.get(MODULE_ID, SETTING_SIZE);
    return SIZES.some((s) => s.id === id) ? id : "comfortable";
  } catch {
    return "comfortable";
  }
};

function applyBookWidth() {
  const size = SIZES.find((s) => s.id === sizeId()) ?? SIZES[1];
  document.body.style.setProperty("--bi-book-width", size.width);
}

/** Fit the deck, the session rail and the stage camera beside the Book's new edge (the Runner's own routine, shared). */
function relayout({ settle = true } = {}) {
  import("./deck.mjs").then((m) => m.fitDeck?.()).catch(() => {});
  import("./session-rail.mjs").then((m) => m.fitRail?.()).catch(() => {});
  import("./stage-camera.mjs").then((m) => m.refitStageCamera?.()).catch(() => {});
  import("./stagecraft-bridge.mjs").then((m) => m.fitStageBesideRunner?.()).catch(() => {});
  if (settle) setTimeout(() => relayout({ settle: false }), 320);
}

/* ------------------------------------------------------------------ the compiled episodes */

let index = null;
const episodes = new Map();

async function loadIndex() {
  if (!index) index = await fetchModuleJson("data/campaign/book/index.json").catch(() => ({ episodes: [] }));
  return index;
}

const overlaid = new Map();

/** An episode as the Book shows it: the compiled pages with Ingram's unmerged edits laid over them. */
async function loadEpisode(id) {
  if (!id) return null;
  if (!episodes.has(id)) episodes.set(id, await fetchModuleJson(`data/campaign/book/${id}.json`).catch(() => null));
  await loadBookEdits().catch((err) => console.warn("Blank Inheritance | The Book could not read the saved edits:", err));
  const version = bookEditsState().version;
  const cached = overlaid.get(id);
  if (cached?.version === version && cached.raw === episodes.get(id)) return cached.book;
  const book = overlayEpisode(episodes.get(id));
  overlaid.set(id, { version, raw: episodes.get(id), book });
  return book;
}

export function resetBookCache() {
  index = null;
  episodes.clear();
  overlaid.clear();
  resetBookEditsCache();
}

/** Every Book scene across every episode, by id: to know which episode a scene id (or a backdrop) belongs to. */
async function allScenes() {
  const out = [];
  for (const ep of (await loadIndex()).episodes ?? []) {
    const book = await loadEpisode(ep.id);
    for (const s of book?.scenes ?? []) out.push({ scene: s, episodeId: ep.id });
  }
  return out;
}

/** Where a scene's page sits in The Story So Far: ordered across episodes, labelled with its episode. */
async function storyPlace(scene) {
  const found = (await allScenes()).find((x) => x.scene.id === scene.id);
  const book = found ? await loadEpisode(found.episodeId) : null;
  const number = book?.episode?.number ?? 0;
  return { sceneId: scene.id, n: number * 100 + (scene.order ?? 0), title: `E${number} · ${scene.order ?? ""}. ${scene.title}` };
}

const partyNames = () =>
  Object.fromEntries((game.users?.contents ?? []).filter((u) => !u.isGM).map((u) => [u.id, u.character?.name ?? u.name]));

const castIndex = (book) => Object.fromEntries((book?.cast ?? []).map((p) => [p.id, p]));

/* ------------------------------------------------------------------ the table: moving it, and following it */

function backdropScene(briefRef) {
  if (!briefRef) return null;
  const matches = (game.scenes?.contents ?? []).filter((s) => s.getFlag(MODULE_ID, "briefRef") === briefRef);
  return matches.find((s) => s.getFlag(MODULE_ID, "kind") !== "sub") ?? matches[0] ?? null;
}

/** Move the table to a Book scene: its backdrop (with the map journey if the place changed), its sound, and the record. */
async function goLiveTo(scene) {
  const target = backdropScene(scene.backdrop);
  if (target && game.scenes.active?.id !== target.id) {
    const { cueScene } = await import("./director-panel.mjs");
    const fromRef = game.scenes.active?.getFlag(MODULE_ID, "locationRef") ?? null;
    const toRef = target.getFlag(MODULE_ID, "locationRef") ?? null;
    if (needsTravel(fromRef, toRef)) {
      const { runTravelSequence } = await import("./travel.mjs");
      await runTravelSequence(fromRef, toRef, target.id);
    } else await cueScene(target.id);
  }
  if (scene.sound) applySoundscape(scene.sound).catch((err) => console.warn("Blank Inheritance | The Book could not set the sound:", err));
  await updateBook((s) => goLive(s, scene.id, Date.now()));
  await recordLogEntry({ text: `Live: ${scene.title}.`, nowIso: new Date().toISOString(), scene: target?.name ?? null, subject: `book:${scene.id}` }).catch(() => {});
}

/** When the table's scene changes by any route, the Book follows it if that scene is one of its backdrops. */
Hooks.on("updateScene", async (doc, change) => {
  if (!game.user?.isGM || change?.active !== true) return;
  const briefRef = doc.getFlag(MODULE_ID, "briefRef");
  if (!briefRef) return;
  const state = bookState();
  const found = (await allScenes()).find(({ scene }) => scene.backdrop === briefRef);
  if (found && state.live !== found.scene.id) await updateBook((s) => goLive(s, found.scene.id, Date.now()));
});

/* ------------------------------------------------------------------ checks: the console reports back */

let consoleWrapped = false;
const recordedHands = new Map();

function wrapCheckConsole() {
  if (consoleWrapped) return;
  consoleWrapped = true;
  const before = checkConsoleProvider();
  setCheckConsoleProvider({
    async context(session) {
      if (session?.source?.kind !== "book") return before.context ? before.context(session) : null;
      const found = await leverOf(session);
      if (!found) return null;
      const outcomes = {};
      for (const [d, c] of Object.entries(DEGREE_TO_CONSOLE)) if (found.lever.outcomes?.[d] || found.lever.outcomes?.any) outcomes[c] = (found.lever.outcomes[d] ?? found.lever.outcomes.any).text;
      return { title: found.lever.title, outcomes, bySkill: null, recordedDegree: null, tally: null, canMark: true };
    },
    async record(args) {
      if (args?.session?.source?.kind !== "book") return before.record?.(args);
      const found = await leverOf(args.session);
      const degree = DEGREE_FROM_CONSOLE[args.degree];
      if (!found || !degree) return;
      const who = args.userId ? partyNames()[args.userId] ?? null : null;
      if (args.kind === "hand" && args.userId) {
        const seen = recordedHands.get(args.session.id) ?? new Set();
        seen.add(args.userId);
        recordedHands.set(args.session.id, seen);
      }
      await updateBook((s) => recordResult(s, found.scene, found.lever, { who, degree, at: Date.now(), cast: castIndex(found.book) }));
    }
  });
}

async function leverOf(session) {
  const { sceneId, leverId } = session?.source ?? {};
  for (const { scene, episodeId } of await allScenes()) {
    if (scene.id !== sceneId) continue;
    const lever = scene.levers.find((l) => l.id === leverId);
    if (lever) return { scene, lever, book: await loadEpisode(episodeId) };
  }
  return null;
}

/**
 * When a check the Book opened closes, its rolls are written onto the lever: every roll the GM did not already set by
 * hand. The console's own setting changes on every client; only the GM's does this.
 */
let lastSession = null;
Hooks.on("updateSetting", async (setting) => {
  if (!game.user?.isGM) return;
  const key = setting?.key ?? "";
  if (key.endsWith(".checkConsole")) {
    const now = currentCheck();
    const was = lastSession;
    lastSession = now;
    if (was?.source?.kind === "book" && (!now || now.id !== was.id)) {
      const found = await leverOf(was);
      const hands = recordedHands.get(was.id) ?? new Set();
      const rows = sessionResults(was).filter((r) => r.degree && !hands.has(r.userId));
      for (const r of rows) {
        await updateBook((s) => recordResult(s, found.scene, found.lever, { who: r.name, degree: DEGREE_FROM_CONSOLE[r.degree], at: Date.now(), cast: castIndex(found.book) }));
      }
      recordedHands.delete(was.id);
    }
    refreshBook();
  }
  if (key.endsWith(".choicePrompt")) refreshBook();
});

/* ------------------------------------------------------------------ the window */

let active = null;

export class GMBook extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "bi-book",
    tag: "section",
    classes: ["bi-book-host"],
    window: { frame: false, positioned: false },
    actions: {
      toggle: GMBook.#onToggle,
      part: GMBook.#onPart,
      focusLever: GMBook.#onFocusLever,
      openScene: GMBook.#onOpenScene,
      drawer: GMBook.#onDrawer,
      size: GMBook.#onSize,
      goLive: GMBook.#onGoLive,
      readOut: GMBook.#onReadOut,
      readPage: GMBook.#onReadPage,
      readClose: GMBook.#onReadClose,
      markRead: GMBook.#onMarkRead,
      askPlayers: GMBook.#onAskPlayers,
      closeQuestion: GMBook.#onCloseQuestion,
      pickByHand: GMBook.#onPickByHand,
      askRoll: GMBook.#onAskRoll,
      markResult: GMBook.#onMarkResult,
      undoResult: GMBook.#onUndoResult,
      give: GMBook.#onGive,
      fight: GMBook.#onFight,
      departure: GMBook.#onDeparture,
      tool: GMBook.#onTool,
      stage: GMBook.#onStage,
      attitude: GMBook.#onAttitude,
      stamp: GMBook.#onStamp,
      stampElse: GMBook.#onStampElse,
      unstamp: GMBook.#onUnstamp,
      closeScene: GMBook.#onCloseScene,
      toggleFlag: GMBook.#onToggleFlag,
      note: GMBook.#onNote,
      storySoFar: GMBook.#onStorySoFar,
      episode: GMBook.#onEpisode,
      editPage: GMBook.#onEditPage,
      saveEdit: GMBook.#onSaveEdit,
      cancelEdit: GMBook.#onCancelEdit,
      sealPage: GMBook.#onSealPage
    }
  };

  // The body keeps its scroll across a re-render, so a press never throws the GM back to the top of the page.
  static PARTS = { book: { template: TEMPLATE, scrollable: [".bi-book__body"] } };

  #open = false;
  #tab = "open";
  #drawer = null;
  #armed = null;
  #armTimer = null;
  #readOut = null;
  #focus = null;
  #shown = null;
  #moving = null;
  /** The page being edited: { sceneId, text, check, saving, error }, or null. */
  #editing = null;
  #checkTimer = null;

  get isOpen() {
    return this.#open;
  }

  /** Show or hide the Book. The host stays mounted (its spine is the Book's own labelled key); only the page slides. */
  setOpen(open) {
    this.#open = Boolean(open);
    this.render();
    applyBookWidth();
    relayout();
  }

  async _prepareContext() {
    const state = bookState();
    const idx = await loadIndex();
    const episodeId = state.episode ?? idx.episodes?.[0]?.id ?? null;
    const book = await loadEpisode(episodeId);
    await primeStagePortraits().catch(() => null);
    const view = book ? bookView(book, state, { now: Date.now(), partyNames: partyNames(), liveTitle: game.scenes?.active?.name ?? null }) : { empty: true };
    // A different scene always opens clean on its Open, however it was reached (Next, the episode list, Close, the API).
    const shown = view.scene?.id ?? null;
    if (shown !== this.#shown) {
      if (this.#shown !== null) {
        this.#tab = "open";
        this.#drawer = null;
        this.#focus = null;
        this.#readOut = null;
        this.#armed = null;
      }
      this.#shown = shown;
    }
    const prompt = currentChoicePrompt();
    const check = currentCheck();
    if (!view.empty) {
      for (const p of view.people) p.portrait = p.portrait ?? (p.npc ? stagePortraitFor(p.npc) ?? null : null);
      for (const l of view.levers) {
        l.promptOpen = prompt?.briefId === `book:${view.scene.id}` && prompt?.beatId === l.id;
        l.promptCount = l.promptOpen ? Object.keys(prompt.picks ?? {}).length : 0;
        l.checkOpen = check?.source?.kind === "book" && check?.source?.sceneId === view.scene.id && check?.source?.leverId === l.id;
        l.armed = this.#armed === `lever:${l.id}`;
        // One card open at a time, in place; a card with its question or check out on the table opens itself.
        l.focused = this.#focus === l.id || l.promptOpen || l.checkOpen;
      }
    }
    const size = sizeId();
    const page = view.empty ? null : book.scenes.find((s) => s.id === view.scene.id) ?? null;
    if (this.#editing && this.#editing.sceneId !== page?.id) this.#editing = null;
    const edit = page?.edit ?? null;
    return {
      open: this.#open,
      view,
      tab: this.#tab,
      tabs: TABS.map((id, i) => ({ id, n: i + 1, label: { open: "Open", play: "Play", land: "Land" }[id], on: id === this.#tab, count: id === "play" ? view.leverCounts?.available ?? 0 : id === "land" ? view.landings?.length ?? 0 : view.open?.read?.length ?? 0 })),
      drawer: this.#drawer,
      sizes: SIZES.map((s) => ({ ...s, on: s.id === size })),
      armedGoLive: this.#armed === "goLive",
      moving: this.#moving,
      armedClose: this.#armed === "close",
      readOut: this.#readOut ? { ...this.#readOut, page: view.open?.read?.[this.#readOut.page] ?? null, total: view.open?.read?.length ?? 0, n: this.#readOut.page + 1, last: this.#readOut.page >= (view.open?.read?.length ?? 1) - 1 } : null,
      episodes: (idx.episodes ?? []).map((e) => ({ ...e, on: e.id === episodeId })),
      stamped: view.stamp && !view.closed ? view.stamp : null,
      canEdit: Boolean(page?.source && page?.file),
      editInfo: edit ? { ...edit, since: savedLabel(edit.at, Date.now()) } : null,
      editing: this.#editing ? { ...this.#editing, canSave: this.#editing.check.ok && this.#editing.text !== page?.source && !this.#editing.saving } : null,
      armedDiscard: this.#armed === "discardEdit",
      canSeal: Boolean(page?.file && page?.sourceHash) && view.scene?.isDraft && !this.#editing,
      armedSeal: this.#armed === "seal",
      sealInfo: page?.sealPending ? { ...page.sealPending, since: savedLabel(page.sealPending.at, Date.now()) } : null
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    this.element.classList.toggle("bi-book--open", this.#open);
    const note = this.element.querySelector(".bi-book__note-input");
    note?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        GMBook.#onNote.call(this, event);
      }
    });
    if (this.#readOut) this.element.querySelector(".bi-book__readout")?.focus();
    const area = this.element.querySelector(".bi-book__edit-text");
    if (area && this.#editing) {
      // Typing never re-renders the window (the caret and the scroll stay where they are): the check under the box and
      // the Save key are updated in place, a moment after the typing stops.
      area.addEventListener("input", () => {
        if (!this.#editing) return;
        this.#editing.text = area.value;
        clearTimeout(this.#checkTimer);
        this.#checkTimer = setTimeout(() => this.#updateEditStatus(), 250);
      });
      if (!this.#editing.focused) {
        this.#editing.focused = true;
        area.focus();
        area.setSelectionRange(0, 0);
      }
    }
    this.element.querySelector(".bi-book__readout")?.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight" || event.key === " " || event.key === "PageDown") {
        event.preventDefault();
        GMBook.#onReadPage.call(this, event, { dataset: { step: "1" } });
      } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        GMBook.#onReadPage.call(this, event, { dataset: { step: "-1" } });
      } else if (event.key === "Escape") GMBook.#onReadClose.call(this);
    });
  }

  /* ---------------------------------------------------------------- helpers */

  async #updateEditStatus() {
    const { scene } = await this.#current();
    if (!this.#editing || !scene) return;
    this.#editing.check = checkPage(this.#editing.text, scene);
    const status = this.element?.querySelector(".bi-book__edit-status");
    if (status) {
      status.textContent = this.#editing.check.message;
      status.classList.toggle("is-ok", this.#editing.check.ok);
      status.classList.toggle("is-bad", !this.#editing.check.ok);
    }
    const save = this.element?.querySelector(".bi-book__edit-save");
    if (save) save.disabled = !(this.#editing.check.ok && this.#editing.text !== scene.source && !this.#editing.saving);
  }

  /** While a page is being edited, nothing else may take the Book somewhere else and lose the text. */
  #blockedByEdit() {
    if (!this.#editing) return false;
    ui.notifications.info("Save or cancel the page you are editing first.");
    return true;
  }

  async #current() {
    const state = bookState();
    const idx = await loadIndex();
    const book = await loadEpisode(state.episode ?? idx.episodes?.[0]?.id);
    const view = indexBook(book ?? {});
    const scene = view.byId[state.reading] ?? view.scenes[0] ?? null;
    return { state, book, scene };
  }

  /** The first press arms a one-way action and says so; a second press within six seconds does it. */
  #arm(key) {
    if (this.#armed === key) {
      this.#armed = null;
      clearTimeout(this.#armTimer);
      return true;
    }
    this.#armed = key;
    clearTimeout(this.#armTimer);
    this.#armTimer = setTimeout(() => {
      this.#armed = null;
      this.render();
    }, ARM_MS);
    this.render();
    return false;
  }

  /* ---------------------------------------------------------------- navigation */

  static #onToggle() {
    this.setOpen(!this.isOpen);
  }

  // Not "tab": ApplicationV2 keeps that action name for its own tab groups.
  static #onPart(event, target) {
    if (this.#blockedByEdit()) return;
    if (TABS.includes(target.dataset.part)) this.#tab = target.dataset.part;
    this.render();
  }

  static async #onFocusLever(event, target) {
    const id = target.dataset.leverId;
    this.#focus = this.#focus === id ? null : id;
    await this.render();
    // An opened card is brought into view where it is, never moved: the board around it stays put.
    if (this.#focus) this.element.querySelector(`.bi-lever.is-focused`)?.scrollIntoView({ block: "nearest" });
  }

  static async #onOpenScene(event, target) {
    if (this.#blockedByEdit()) return;
    const id = target.dataset.sceneId;
    if (!id) return;
    this.#tab = "open";
    this.#drawer = null;
    this.#readOut = null;
    this.#armed = null;
    this.#focus = null;
    await updateBook((s) => setReading(s, id));
  }

  static async #onEpisode(event, target) {
    if (this.#blockedByEdit()) return;
    const id = target.dataset.episodeId;
    if (!id) return;
    const book = await loadEpisode(id);
    this.#tab = "open";
    await updateBook((s) => setReading(setEpisode(s, id), book?.scenes?.[0]?.id ?? null));
  }

  static #onDrawer(event, target) {
    if (this.#blockedByEdit()) return;
    const which = target.dataset.drawer;
    this.#drawer = this.#drawer === which ? null : which;
    this.render();
  }

  static async #onSize(event, target) {
    if (SIZES.some((s) => s.id === target.dataset.size)) await game.settings.set(MODULE_ID, SETTING_SIZE, target.dataset.size);
    this.render();
  }

  /* ---------------------------------------------------------------- going live */

  static async #onGoLive() {
    if (this.#moving || !this.#arm("goLive")) return;
    const { scene } = await this.#current();
    if (!scene) return;
    // A journey across the map takes half a minute: say so, and refuse a second press until it lands.
    this.#moving = scene.title;
    this.render();
    try {
      await goLiveTo(scene);
    } catch (err) {
      console.error("Blank Inheritance | The Book could not move the table:", err);
      ui.notifications.warn("The Book could not move the table to that scene. The scene is still open here.");
    } finally {
      this.#moving = null;
    }
    this.render();
  }

  /* ---------------------------------------------------------------- the read-aloud */

  static #onReadOut(event, target) {
    this.#readOut = { page: Number(target.dataset.page ?? 0) || 0 };
    this.render();
  }

  static async #onReadPage(event, target) {
    if (!this.#readOut) return;
    const { scene } = await this.#current();
    const total = scene?.open?.read?.length ?? 0;
    const page = scene?.open?.read?.[this.#readOut.page];
    // Turning a page means it was read: file it for the players.
    if (page && Number(target.dataset.step) > 0) await this.#fileRead(scene, page);
    const next = this.#readOut.page + Number(target.dataset.step || 1);
    if (next >= total) this.#readOut = null;
    else this.#readOut = { page: Math.max(0, next) };
    this.render();
  }

  static #onReadClose() {
    this.#readOut = null;
    this.render();
  }

  static async #onMarkRead(event, target) {
    const { scene, state } = await this.#current();
    const id = target.dataset.readId ?? "";
    // A card's own read-aloud is filed under "lever:<id>", the Open's pages under their own ids.
    const lever = id.startsWith("lever:") ? scene?.levers?.find((l) => `lever:${l.id}` === id) : null;
    const page = lever ? { id, paragraphs: lever.read ?? [] } : scene?.open?.read?.find((r) => r.id === id);
    if (!page) return;
    const already = (state.read[scene.id] ?? []).includes(page.id);
    if (already) await updateBook((s) => markRead(s, scene.id, page.id, false));
    else await this.#fileRead(scene, page);
  }

  async #fileRead(scene, page) {
    await updateBook((s) => markRead(s, scene.id, page.id, true));
    await fileToStory({ ...(await storyPlace(scene)), key: page.id, kind: "read", paragraphs: page.paragraphs }).catch((err) =>
      console.warn("Blank Inheritance | Could not file to The Story So Far:", err)
    );
  }

  /* ---------------------------------------------------------------- levers */

  async #lever(target) {
    const { scene, book, state } = await this.#current();
    const lever = scene?.levers?.find((l) => l.id === target.dataset.leverId);
    return { scene, book, state, lever };
  }

  static async #onAskPlayers(event, target) {
    const { scene, lever } = await this.#lever(target);
    if (!lever?.options) return;
    await openChoicePrompt({
      briefId: `book:${scene.id}`,
      beatId: lever.id,
      choicePoint: { label: lever.ask ?? lever.title, options: lever.options.map((o) => ({ id: o.id, label: o.label, blurb: o.blurb })) }
    });
    this.render();
  }

  static async #onCloseQuestion(event, target) {
    const { scene, book, lever } = await this.#lever(target);
    if (!lever) return;
    const prompt = await closeChoicePrompt();
    if (!prompt || prompt.beatId !== lever.id) return this.render();
    await updateBook((s) => recordPicks(s, scene, lever, prompt.picks ?? {}, { names: partyNames(), at: Date.now(), cast: castIndex(book) }));
  }

  /** The table answered out loud: the GM records the group's answer without a prompt. */
  static async #onPickByHand(event, target) {
    const { scene, book, lever, state } = await this.#lever(target);
    const optionId = target.dataset.optionId;
    if (!lever || !optionId) return;
    const picks = { ...(state.picks[`${scene.id}/${lever.id}`] ?? {}) };
    if (picks.table === optionId) delete picks.table;
    else picks.table = optionId;
    await updateBook((s) => recordPicks(s, scene, lever, picks, { names: { ...partyNames(), table: "The table" }, at: Date.now(), cast: castIndex(book) }));
  }

  static async #onAskRoll(event, target) {
    const { scene, lever } = await this.#lever(target);
    if (!lever?.check) return;
    wrapCheckConsole();
    const skills = lever.check.ways.includes("any-skill") ? [...FALLBACK_SKILL_SLUGS] : lever.check.ways;
    await openCheckConsole({
      briefId: `book:${scene.id}`,
      key: lever.id,
      source: { kind: "book", sceneId: scene.id, leverId: lever.id },
      skills,
      dc: lever.check.dc,
      blind: lever.check.blind
    });
    this.render();
  }

  static async #onMarkResult(event, target) {
    const { scene, book, lever } = await this.#lever(target);
    if (!lever) return;
    await updateBook((s) => recordResult(s, scene, lever, { who: null, degree: target.dataset.degree, at: Date.now(), cast: castIndex(book) }));
  }

  static async #onUndoResult(event, target) {
    const { scene, lever } = await this.#lever(target);
    if (lever) await updateBook((s) => undoResult(s, scene.id, lever.id));
  }

  static async #onGive(event, target) {
    const { scene, lever } = await this.#lever(target);
    if (!lever?.handout || !this.#arm(`lever:${lever.id}`)) return;
    const brief = await fetchModuleJson(`data/campaign/scene-briefs/${lever.handout.briefRef}.json`).catch(() => null);
    const handout = brief?.handouts?.find((h) => h.id === lever.handout.handoutId);
    if (!handout) return ui.notifications.warn(`The handout ${lever.handout.handoutId} could not be found.`);
    await fileHandout(handout, { audience: "table", confirm: false });
    await recordLogEntry({ text: `Gave: ${handout.title ?? handout.id}.`, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `book:${scene.id}/${lever.id}` }).catch(() => {});
    this.render();
  }

  static async #onFight(event, target) {
    const { scene, lever } = await this.#lever(target);
    if (!lever?.encounter || !this.#arm(`lever:${lever.id}`)) return;
    const encounter = await fetchModuleJson(`data/campaign/encounters/${lever.encounter}.json`).catch(() => null);
    if (!encounter) return ui.notifications.warn(`The encounter ${lever.encounter} could not be found.`);
    await setUpFight(encounter, { briefId: scene.backdrop, beatId: lever.id });
    this.render();
  }

  static async #onDeparture(event, target) {
    const { scene, lever } = await this.#lever(target);
    if (!lever?.departure) return;
    const brief = await fetchModuleJson(`data/campaign/scene-briefs/${lever.departure}.json`).catch(() => null);
    if (!brief?.outro?.departure) return ui.notifications.warn("That departure could not be found.");
    const { openCityDeparture } = await import("./city-state.mjs");
    await openCityDeparture(brief.outro.departure, { sourceBriefId: lever.departure });
    this.render();
  }

  /** A lever's GM tool, by name: an unknown name opens nothing (the build refuses it first). */
  static async #onTool(event, target) {
    const { lever } = await this.#lever(target);
    if (lever?.tool === "equipment-locker") {
      const { openEquipmentPanel } = await import("./equipment-panel.mjs");
      openEquipmentPanel();
    }
  }

  /* ---------------------------------------------------------------- people */

  static async #onStage(event, target) {
    const { book } = await this.#current();
    const person = castIndex(book)[target.dataset.personId];
    const scene = canvas?.scene;
    if (!person || !scene) return ui.notifications.warn("There is no scene on the canvas to put them on.");
    const member = { id: person.npc ?? person.id, npcRef: person.npc ?? person.id, label: person.name, called: person.called };
    await summonToStage(scene, summonDescriptorFor(member, "announced"));
  }

  static async #onAttitude(event, target) {
    const { scene, book } = await this.#current();
    const person = castIndex(book)[target.dataset.personId];
    await updateBook((s) => setAttitude(s, target.dataset.personId, target.dataset.step, { at: Date.now(), scene: scene?.id, name: person?.name ?? target.dataset.personId, why: "the GM's call" }));
  }

  /* ---------------------------------------------------------------- landings */

  static async #onStamp(event, target) {
    const { scene } = await this.#current();
    const landing = scene?.landings?.find((l) => l.id === target.dataset.landingId);
    if (!landing) return;
    await updateBook((s) => (s.landings[scene.id]?.id === landing.id ? clearLanding(s, scene.id) : stampLanding(s, scene, landing, { at: Date.now() })));
  }

  static async #onStampElse() {
    const input = this.element.querySelector(".bi-book__else-input");
    const text = input?.value?.trim();
    if (!text) return input?.focus();
    const { scene } = await this.#current();
    await updateBook((s) => stampLanding(s, scene, { custom: text }, { at: Date.now() }));
  }

  static async #onUnstamp() {
    const { scene } = await this.#current();
    await updateBook((s) => clearLanding(s, scene.id));
  }

  static async #onCloseScene() {
    if (!this.#arm("close")) return;
    const { scene, book, state } = await this.#current();
    if (!scene) return;
    const stamp = state.landings[scene.id];
    await updateBook((s) => closeScene(s, scene, { at: Date.now(), cast: castIndex(book) }));
    const landing = stamp && !stamp.custom ? scene.landings.find((l) => l.id === stamp.id) : null;
    const told = landing?.told ?? (stamp?.custom ? null : null);
    if (told) await fileToStory({ ...(await storyPlace(scene)), key: "told", kind: "told", paragraphs: [told] }).catch(() => {});
    await recordLogEntry({ text: `Closed ${scene.title}${stamp?.title ? `: ${stamp.title}` : ""}.`, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `book:${scene.id}` }).catch(() => {});
    // Move the GM's page on; the table moves only when they press Go live.
    const next = (landing?.next && book.scenes.find((s) => s.id === landing.next)) || book.scenes[book.scenes.indexOf(scene) + 1];
    if (next) {
      this.#tab = "open";
      await updateBook((s) => setReading(s, next.id));
    }
  }

  static async #onToggleFlag(event, target) {
    const { scene } = await this.#current();
    await updateBook((s) => toggleFlag(s, target.dataset.flag, { at: Date.now(), scene: scene?.id }));
  }

  /* ---------------------------------------------------------------- capture */

  static async #onNote(event) {
    const input = this.element.querySelector(".bi-book__note-input");
    const text = input?.value?.trim();
    if (!text) return;
    const { scene } = await this.#current();
    await recordLogEntry({ text, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: scene ? `book:${scene.id}` : "book" });
    input.value = "";
    ui.notifications.info("Noted.");
  }

  /* ---------------------------------------------------------------- editing the page */

  static async #onEditPage() {
    if (this.#editing) return GMBook.#onCancelEdit.call(this);
    const { scene } = await this.#current();
    if (!scene?.source) return ui.notifications.warn("This page cannot be edited here: it was built without its text.");
    this.#drawer = null;
    this.#readOut = null;
    this.#editing = { sceneId: scene.id, text: scene.source, check: checkPage(scene.source, scene), saving: false, error: null, focused: false };
    this.render();
  }

  static async #onSaveEdit() {
    const { book, scene } = await this.#current();
    if (!this.#editing || !scene || this.#editing.saving) return;
    const text = this.element?.querySelector(".bi-book__edit-text")?.value ?? this.#editing.text;
    this.#editing.text = text;
    this.#editing.check = checkPage(text, scene);
    if (!this.#editing.check.ok || text === scene.source) return this.render();
    this.#editing.saving = true;
    this.#editing.error = null;
    this.render();
    try {
      await saveBookEdit({ scene, episode: book.episode.id, text });
      this.#editing = null;
      overlaid.clear();
      ui.notifications.info(`Saved: ${scene.title}. Your version is what the Book shows now.`);
      await recordLogEntry({ text: `Edited the page: ${scene.title}.`, nowIso: new Date().toISOString(), subject: `book:${scene.id}` }).catch(() => {});
    } catch (err) {
      console.error("Blank Inheritance | The Book could not save the edit:", err);
      this.#editing.saving = false;
      this.#editing.error = `Not saved: ${err?.message ?? err}. Your text is still here; try Save again.`;
    }
    this.render();
  }

  static async #onCancelEdit() {
    if (!this.#editing) return;
    const { scene } = await this.#current();
    const text = this.element?.querySelector(".bi-book__edit-text")?.value ?? this.#editing.text;
    if (text !== scene?.source && !this.#arm("discardEdit")) return;
    this.#editing = null;
    this.render();
  }

  /** Her seal on the page (D097): one-way, so the first press arms it and says what it means. */
  static async #onSealPage() {
    const { book, scene } = await this.#current();
    if (!scene?.sourceHash || !this.#arm("seal")) return;
    try {
      await saveBookSeal({ scene, episode: book.episode.id });
      overlaid.clear();
      ui.notifications.info(`Sealed: ${scene.title}. It is approved as it reads now.`);
      await recordLogEntry({ text: `Sealed the page: ${scene.title}.`, nowIso: new Date().toISOString(), subject: `book:${scene.id}` }).catch(() => {});
    } catch (err) {
      console.error("Blank Inheritance | The Book could not save the seal:", err);
      ui.notifications.error(`Not sealed: ${err?.message ?? err}`);
    }
    this.render();
  }

  static #onStorySoFar() {
    openStorySoFar();
  }
}

/* ------------------------------------------------------------------ mounting */

export function mountBook() {
  if (!game.user?.isGM) return null;
  wrapCheckConsole();
  applyBookWidth();
  if (!active) active = new GMBook();
  active.render({ force: true });
  return active;
}

export function refreshBook() {
  if (active?.rendered) active.render();
  return active;
}

export function toggleBook() {
  const book = active ?? mountBook();
  book?.setOpen(!book.isOpen);
  return book;
}

/** Open the Book on an episode (and a scene of it). The once-per-session action. */
export async function openBook(episodeId = null, sceneId = null) {
  if (!game.user?.isGM) return null;
  if (episodeId) await updateBook((s) => setReading(setEpisode(s, episodeId), sceneId ?? s.reading));
  const book = mountBook();
  book?.setOpen(true);
  return book;
}

export function getBook() {
  return active;
}
