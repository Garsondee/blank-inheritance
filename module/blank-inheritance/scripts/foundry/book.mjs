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
 * - No invisible stored state (G8, G9, PAT-5). The two preferences kept per browser are on show: the Book's width is its own
 *   edge, with a grip on it to drag (Ingram, 2026-11-21: "a way to shrink it's width"), and the size of its words is the
 *   number between A- and A+ on its header ("a + / - set of buttons to change font size").
 *
 * And one rule from Ingram (design/scene-edits.md): she rewrites scenes on the live server, and nothing old may
 * overwrite what she wrote. The Edit key opens the page itself; a save is a record in storage/ (foundry/book-edits.mjs)
 * that the Book shows at once and after every deploy, until tools/book/edits.mjs has merged it home.
 */

import { bookView, closeTakesTheTable, indexBook, pageAfter, ringAsideOf, sceneList, TABS, tabLabel, titleBarOf } from "../core/book/view.mjs";
import { roomsPageView } from "../core/book/rooms-view.mjs";
import { renderProse } from "../core/emphasis.mjs";
import { BOOK_WIDTH, bookWidthCss, bookZoomOf, clampBookWidth, stepTextSize, textSizeOf, textSizeView } from "../core/book/layout.mjs";
import {
  clearLanding,
  closeScene,
  emptyBookState,
  goLive,
  markRead,
  tickSection,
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
import { offMapLabel } from "../core/siting.mjs";
import { departureFromPages, goerChips, goersFor, isEveryone, isSplit, toggleGoer, whereEveryoneIs } from "../core/book/party.mjs";
import { fetchModuleJson, writeStorageJson } from "./io.mjs";
import { cardLights, checkConsoleProvider, currentCheck, openCheckConsole, partyLevel, sessionResults, setCheckConsoleProvider, standardDc, wayLabel } from "./check-console.mjs";
import { closeChoicePrompt, currentChoicePrompt, openChoicePrompt } from "./choice-prompt.mjs";
import { setUpFight } from "./fight-setup.mjs";
import { fileHandout, pickHandoutPlayer } from "./handouts.mjs";
import { summonToStage } from "./stage.mjs";
import { primeStagePortraits, stagePortraitFor, summonDescriptorFor } from "./stage-cast.mjs";
import { applySoundscape } from "./audio-director.mjs";
import { recordLogEntry } from "./session-log.mjs";
import { fileToStory, openStorySoFar } from "./story-so-far.mjs";
import { openCodex } from "./codex.mjs";
import { bookEditsState, checkPage, loadBookEdits, overlayEpisode, resetBookEditsCache, saveBookEdit, saveBookSeal } from "./book-edits.mjs";
import { IMPROV_EPISODE, PLACE_FAMILIES, currentPlaceId, improvLogLine, improvState, improvisedBook, loadImprov, placeChoices, resetImprovCache, saveImprovSheet, saveImprovText, suggestBuilding } from "./book-improvise.mjs";
import { SKILLS } from "../core/book/improvise.mjs";
import { archetypeChoices, backdropChoices, backdropLabel, bringFromCompendium, bringOn, levelChoices, makeBackdropScene, makeSomeone, portraitChoices, searchCompendium, trackerState, updateTrackers, TRACKER_KINDS } from "./improv-kit.mjs";
import { addTracker, endTracker, makeTracker, nudge as nudgeTracker, removeTracker, trackerView, updateTracker } from "../core/trackers.mjs";
import { savedLabel } from "../core/book/edits.mjs";
import { registerDeckSettings } from "./runner-rest-deck.mjs";
import {
  applyHauntRest,
  chooseHauntRumourSet,
  closeHauntNight,
  dealHauntRumours,
  drawHauntEvent,
  hauntContext,
  hauntEventMove,
  hauntEventResult,
  hauntEventRoll,
  playedHauntEvent,
  putBackHauntEvent,
  rumourRoll,
  shiftHauntRegular,
  toggleHauntSetback,
  toggleHauntUpgrade
} from "./book-haunts.mjs";
import { sectionsOf } from "../core/book/sections.mjs";
import { SOMETHING_ELSE, asksForEnding, endingLogLine, endingsOf, recordEnding } from "../core/book/endings.mjs";
import { endSession, registerSessionNotesSettings, saveNotesText, sessionNotes } from "./session-notes.mjs";
import { arrivalFor, bookStateExport, clockOf, hauntVisit, markMet, nudgeClock, recordEvent, setClockAuto } from "../core/book/state.mjs";
import { offPageLine } from "../core/check-console.mjs";
import { feedTrack, moveTrack, spendTrack, trackState, trackUses, trackView, useInWords } from "../core/book/tracks.mjs";
import { leverClock } from "../core/book/view.mjs";
import { clockStepOnRound, roundEnded } from "../core/fight-setup.mjs";
import { ringMoveFor } from "../core/day-ring.mjs";
import { loadAuthored, objectiveStates } from "./objectives-store.mjs";
import { runObjectiveTrigger } from "./objectives-runner.mjs";
import { characterOf } from "./player-character.mjs";

/**
 * The objectives a page's chips name, as they stand now and as they were written (for the words on each chip). The
 * authored files are fetched once each by the objectives store.
 */
async function objectivesFor(scene) {
  const ids = [...new Set((scene?.objectives ?? []).map((o) => o.objective))];
  if (!ids.length) return {};
  let states = {};
  try {
    states = Object.fromEntries(objectiveStates().map((s) => [s.id, s]));
  } catch {}
  const docs = {};
  for (const id of ids) {
    const doc = await loadAuthored(id).catch(() => null);
    if (doc) docs[id] = { title: doc.title, parts: Object.fromEntries((doc.parts ?? []).map((p) => [p.id, p.text])) };
  }
  return { states, docs };
}

const subsystemCache = new Map();

/** The subsystems behind a page's clocks, fetched once each. */
async function subsystemsFor(scene) {
  const out = {};
  for (const id of new Set((scene?.levers ?? []).map((l) => l.clock).filter(Boolean))) {
    if (!subsystemCache.has(id)) subsystemCache.set(id, await fetchModuleJson(`data/campaign/subsystems/${id}.json`).catch(() => null));
    if (subsystemCache.get(id)) out[id] = subsystemCache.get(id);
  }
  return out;
}

/**
 * The compactor rises by itself (D059, kept from the Runner): when a round of a fight set up from a Book card with a
 * clock ends, that clock goes up one, unless the GM switched it off on the card; the new threshold is said when one is
 * crossed. Only the active GM writes.
 */
Hooks.on("updateCombat", async (combat, changed, options = {}) => {
  if (!game.user?.isGM || !("round" in (changed ?? {}))) return;
  const activeGm = game.users?.activeGM;
  if (activeGm && activeGm.id !== game.user.id) return;
  const fight = combat?.getFlag?.(MODULE_ID, "fight");
  if (!fight?.beatId || !roundEnded(changed.round, { direction: options?.direction ?? 1 })) return;
  const found = (await allScenes()).find(({ scene }) => scene.backdrop === fight.briefId && scene.levers?.some((l) => l.id === fight.beatId && l.clock));
  if (!found) return;
  const lever = found.scene.levers.find((l) => l.id === fight.beatId);
  const subsystem = (await subsystemsFor(found.scene))[lever.clock];
  const before = leverClock(found.scene, lever, bookState(), subsystem);
  if (!before?.auto) return;
  const step = clockStepOnRound(before);
  if (!step) return;
  const next = await updateBook((s) => nudgeClock(s, found.scene.id, lever.id, before.poolId, step));
  const after = leverClock(found.scene, lever, next, subsystem);
  const crossed = after?.latest && after.latest.atValue !== before.latest?.atValue ? after.latest : null;
  await recordLogEntry({ text: `${after.name}: ${before.current} → ${after.current} (round ${changed.round}).`, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `clock::${before.poolId}` }).catch(() => {});
  ui.notifications.info(`${after.name} rises to ${after.current} of ${after.limit}.${crossed ? ` ${crossed.effect}` : ""}`);
});

/** When an objective changes (a chip here, the Console's board, a player's Journal), the Book's chips follow. */
for (const hook of ["createJournalEntryPage", "updateJournalEntryPage", "deleteJournalEntryPage"]) {
  Hooks.on(hook, (page) => {
    if (game.user?.isGM && page?.getFlag?.("blank-inheritance", "objective")) refreshBook();
  });
}

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

// The Book's prose is written with *italics* and **bold** (the pages' own Markdown, and every quoted line a person says):
// biProse escapes the text first and then turns only those marks into <em> and <strong> (core/emphasis.mjs#renderProse),
// so nothing authored can add a tag. Before it, every asterisk showed raw (QA's Q4 on Intake Medicals, 2026-11-24).
// Foundry's own Handlebars is a global; a test that loads this file without Foundry has none, and needs no helper.
const { Handlebars: HB } = globalThis;
HB?.registerHelper("biProse", (text) => new HB.SafeString(renderProse(typeof text === "string" ? text : String(text ?? ""), foundry.utils.escapeHTML)));

const MODULE_ID = "blank-inheritance";
const TEMPLATE = `modules/${MODULE_ID}/templates/book/book.hbs`;
const SETTING_STATE = "bookState";
const SETTING_WIDTH = "bookWidth";
// A new key on 28 November 2026 (C158): the old 90% is the new 100%, so every browser starts from the new baseline rather than
// carrying a size chosen against the old one (her 90% would otherwise have become 81%).
const SETTING_TEXT = "bookTextScale";
const DEGREE_FROM_CONSOLE = { criticalSuccess: "crit", success: "success", failure: "fail", criticalFailure: "critfail" };
const DEGREE_TO_CONSOLE = { crit: "criticalSuccess", success: "success", fail: "failure", critfail: "criticalFailure" };
const ARM_MS = 6000;

/* ------------------------------------------------------------------ settings and state */

let lastAside = null;

export function registerBookSettings() {
  registerSessionNotesSettings();
  // The haunts' decks, the places' attitudes and the factions' standing (core/event-deck.mjs, core/haunt-regulars.mjs,
  // D050 to D052): the Book runs the haunts now, so it registers them and redraws when they change.
  registerDeckSettings(() => refreshBook());
  game.settings.register(MODULE_ID, SETTING_STATE, {
    scope: "world",
    config: false,
    type: Object,
    default: emptyBookState(),
    onChange: (value) => {
      refreshBook();
      // the day ring shows a page's own words while it stands outside the story's clock (C159): repaint it when they change
      const aside = value?.liveAside ?? null;
      if (aside !== lastAside) {
        lastAside = aside;
        import("./command-bar.mjs").then((m) => m.refreshCommandBar?.()).catch(() => {});
      }
    }
  });
  game.settings.register(MODULE_ID, SETTING_WIDTH, {
    scope: "client",
    config: false,
    type: Number,
    default: 0,
    onChange: () => {
      applyBookWidth();
      relayout();
    }
  });
  game.settings.register(MODULE_ID, SETTING_TEXT, {
    scope: "client",
    config: false,
    type: Number,
    default: 1,
    onChange: () => {
      applyBookWidth();
      refreshBook();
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
    exportBookStateSoon(after);
    return after;
  });
  writing = run.catch(() => {});
  return run;
}

let exportTimer = null;
/** Copy the state into storage/ a moment after the last change, so the debrief gets the evening's flags and choices. */
function exportBookStateSoon(state) {
  clearTimeout(exportTimer);
  exportTimer = setTimeout(() => {
    const { filename, data } = bookStateExport(state, new Date().toISOString());
    writeStorageJson("", filename, data).catch((e) => console.warn("Blank Inheritance | the Book's state was not saved for the harvest:", e));
  }, 2000);
}

const setting = (key, fallback) => {
  try {
    return game.settings.get(MODULE_ID, key) ?? fallback;
  } catch {
    return fallback;
  }
};

/** The Book's width and the size of its words, as kept in this browser, drawn: --bi-book-width and --bi-book-zoom. */
function applyBookWidth() {
  document.body.style.setProperty("--bi-book-width", bookWidthCss(setting(SETTING_WIDTH, 0), window.innerWidth));
  document.body.style.setProperty("--bi-book-zoom", String(bookZoomOf(setting(SETTING_TEXT, 1))));
}

/**
 * The grip on the Book's edge: drag it to make the Book wider or narrower (the stage beside it refits as it goes, and the
 * width is kept when it is let go), an arrow key moves it a step, and a double-click puts it back to its usual width.
 */
function bindGrip(grip) {
  const keep = (px) => game.settings.set(MODULE_ID, SETTING_WIDTH, clampBookWidth(px, window.innerWidth));
  const pageWidth = () => grip.closest("#bi-book")?.querySelector(".bi-book")?.getBoundingClientRect().width ?? 0;
  grip.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const from = { x: event.clientX, w: pageWidth() };
    let live = from.w;
    let frame = null;
    grip.setPointerCapture?.(event.pointerId);
    grip.classList.add("is-dragging");
    const move = (e) => {
      live = clampBookWidth(from.w + e.clientX - from.x, window.innerWidth);
      document.body.style.setProperty("--bi-book-width", `${live}px`);
      frame ??= requestAnimationFrame(() => { frame = null; relayout({ settle: false }); });
    };
    const up = (e) => {
      grip.releasePointerCapture?.(e.pointerId);
      grip.classList.remove("is-dragging");
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", up);
      if (Math.abs(live - from.w) >= 1) keep(live);
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", up);
  });
  grip.addEventListener("dblclick", () => game.settings.set(MODULE_ID, SETTING_WIDTH, 0));
  grip.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    keep(pageWidth() + step * BOOK_WIDTH.step);
  });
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
  // The pages made at the table are their own part of the Book once there is one (design/improvised-scenes.md).
  const made = await loadImprov().catch(() => null);
  if (!made?.records?.length) return index;
  const pages = new Set(made.records.map((r) => r.sceneId)).size;
  return { ...index, episodes: [...(index.episodes ?? []).filter((e) => e.id !== IMPROV_EPISODE), { id: IMPROV_EPISODE, title: "Made at the table", number: null, kind: IMPROV_EPISODE, scenes: pages }] };
}

let improvCache = null;
/** The pages made at the table as an episode, with every compiled episode's cast so a page can name anyone in it. */
async function improvisedEpisode() {
  const version = improvState().version;
  if (improvCache?.version === version) return improvCache.book;
  const cast = [];
  for (const ep of (await loadIndex()).episodes ?? []) {
    if (ep.id === IMPROV_EPISODE) continue;
    cast.push(...((await loadEpisode(ep.id))?.cast ?? []));
  }
  const book = await improvisedBook(cast);
  improvCache = { version: improvState().version, book };
  return book;
}

const overlaid = new Map();

/** An episode as the Book shows it: the compiled pages with Ingram's unmerged edits laid over them. */
async function loadEpisode(id) {
  if (!id) return null;
  if (id === IMPROV_EPISODE) return improvisedEpisode();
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
  improvCache = null;
  resetImprovCache();
}

/** Every episode in play order, `[{ episode, scenes }]`: the scene list's groups, and the page after a close (C159). */
async function allBooks() {
  const out = [];
  for (const ep of (await loadIndex()).episodes ?? []) {
    const book = await loadEpisode(ep.id);
    if (book?.episode) out.push({ episode: book.episode, scenes: book.scenes ?? [] });
  }
  return out;
}

/**
 * How the GM asks a roll from the Book (her word, 2026-11-30: "the option of asking one player, multiple or all of them"):
 * the chooser (foundry/ask-picker.mjs), in scene by default when the party is split; Shift on the key asks that default at
 * once.
 */
async function askHow(event, { title = "" } = {}) {
  const here = bookState().here ?? null;
  const { pickAsk, defaultAsk: plain } = await import("./ask-picker.mjs");
  return event?.shiftKey ? plain(here) : pickAsk({ here, title });
}
const defaultAsk = () => ({ mode: "now", takers: "first", asked: bookState().here ?? null });

/** Every track the Book declares, across every episode (an episode's `## Tracks`, core/book/tracks.mjs), by id. */
async function bookTracks() {
  const out = new Map();
  for (const { episode } of await allBooks()) for (const t of episode.tracks ?? []) if (!out.has(t.id)) out.set(t.id, t);
  return out;
}

/**
 * The tracks running now, as the Book declares them: the episode the table is in (its `## Tracks`), and any other
 * track that has moved (its count is in the Book's state), so a story never set still shows what is running. For the
 * GM's TRACK face on the deck's display (phase 5 of the 1980s deck, 30 Nov 2026), which reads their counts from
 * bookState() as they move: what is running, without a strip of its own in the Book. Read only.
 */
export async function storyTrackDefs() {
  const state = bookState();
  const story = await loadEpisode(state.story ?? (await loadIndex()).episodes?.[0]?.id ?? null);
  const own = story?.episode?.tracks ?? [];
  const running = [...(await bookTracks()).values()].filter((t) => state.tracks?.[t.id] && !own.some((o) => o.id === t.id));
  return [...own, ...running];
}

/**
 * Move a track by a pure step (core/book/tracks.mjs: feedTrack, spendTrack), on the acting GM's screen alone (a second GM's
 * screen, the Watcher's, would count it twice). Each threshold it crosses is a notice and a log line; its payoff line is
 * already on the live page's record (the step put it there). Her word, 2026-11-30: "it records the results, then this
 * automatically tallies towards an objective even if that objective is a long way away".
 */
async function moveBookTrack(trackId, step) {
  if (!game.users?.activeGM?.isSelf) return null;
  const track = (await bookTracks()).get(trackId);
  if (!track) { console.warn(`Blank Inheritance | No track "${trackId}" is declared in the Book.`); return null; }
  let out = null;
  await updateBook((s) => { out = step(s, track); return out.state; });
  for (const h of out?.crossed ?? []) {
    const text = `${track.name} ${out.value}: ${h.text}`;
    ui.notifications?.info(text);
    await recordLogEntry({ text, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `track:${track.id}` }).catch(() => {});
  }
  return out;
}

/**
 * Running now: what to look out for during normal play, in the Trackers drawer (her word, 2026-11-30: "Do you have ways for me to manually nudge results up and down incase I'm feeling generous or they
 * do something that might step them backwards? Would it be possible for me to have a screen which keeps track of ongoing
 * processes so that I'm aware of what to look out for during normal play?"). The Book's tracks, each with its
 * count, its next threshold and where it comes up; then what is open on the table this moment: a check (how it was asked,
 * who has rolled), a question (how many have answered). The GM's own trackers follow, as before.
 */
async function runningNow(state) {
  const books = await allBooks();
  const tracks = [...(await bookTracks()).values()].map((t) => ({ ...trackView(state, t), uses: trackUses(books, t.id).map(useInWords) }));
  const open = [];
  const check = currentCheck();
  if (check) {
    const words = check.skills.map((s) => wayLabel(s)).join(", ");
    const rolled = Object.keys(check.rolls ?? {}).length;
    const how = check.mode === "open" ? `open to anyone${check.takers === "first" ? ", the first to roll" : ""}` : `asked of ${check.asked.length}`;
    open.push({ icon: "fa-dice-d20", text: `A check: ${words}${Number.isFinite(check.dc) ? `, DC ${check.dc}` : ""}, ${how}; ${rolled} rolled` });
  }
  try {
    const { currentChoicePrompt, choiceRoster } = await import("./choice-prompt.mjs");
    const prompt = currentChoicePrompt();
    if (prompt) open.push({ icon: "fa-code-branch", text: `A question: ${prompt.question || "the players' choice"}; ${Object.keys(prompt.picks ?? {}).length} of ${choiceRoster(prompt).length} answered` });
  } catch { /* no question to read */ }
  return { tracks, open, any: tracks.length > 0 || open.length > 0 };
}

/** A page goes live: what it costs its tracks (`costs:` in its front matter), spent once for the page. */
async function spendForPage(scene) {
  for (const c of scene?.costs ?? []) {
    await moveBookTrack(c.track, (s, track) => spendTrack(s, track, `page:${scene.id}`, c.amount, true, { at: Date.now(), scene: scene.id }));
  }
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

/**
 * Where a scene's page sits in The Story So Far: ordered across episodes, labelled with its episode. A haunt's page sits
 * at the end of the episode the table is in, since a night's rest comes after the day.
 */
async function storyPlace(scene) {
  if (scene.kind === "improvised") {
    const story = await loadEpisode(bookState().story ?? (await loadIndex()).episodes?.[0]?.id ?? null);
    const number = story?.episode?.number ?? 0;
    return { sceneId: scene.id, n: number * 100 + 60 + (scene.order ?? 0), title: `E${number} · Made at the table · ${scene.title}` };
  }
  if (scene.kind === "haunt") {
    const story = await loadEpisode(bookState().story ?? (await loadIndex()).episodes?.[0]?.id ?? null);
    const number = story?.episode?.number ?? 0;
    return { sceneId: scene.id, n: number * 100 + 80 + (scene.order ?? 0), title: `E${number} · The night · ${scene.title}` };
  }
  const found = (await allScenes()).find((x) => x.scene.id === scene.id);
  const book = found ? await loadEpisode(found.episodeId) : null;
  const number = book?.episode?.number ?? 0;
  return { sceneId: scene.id, n: number * 100 + (scene.order ?? 0), title: `E${number} · ${scene.order ?? ""}. ${scene.title}` };
}

/**
 * The day ring follows the story (design/ux-doctrine.md §7a, "the ring is the fiction's time of day"): when the table
 * goes live on a scene, the ring moves to the page's own `clock:` (bi-a67.72). Forward only, and a page with no clock
 * (the Induction, a cold open, a haunt) leaves it alone: core/day-ring.mjs ringMoveFor is the rule.
 */
async function followDayRing(scene) {
  if (!game.user?.isGM) return;
  const { currentMoment, setMoment } = await import("./campaign-state.mjs");
  const next = ringMoveFor(scene, currentMoment());
  if (next) await setMoment(next);
}

/** Every Book scene across every episode, as `[{ scene, episodeId }]`: for the rooms bridge to find a scene's page (core/rooms/page.mjs#pageForBackdrop). */
export const bookScenes = () => allScenes();

/**
 * A Foundry scene's compiled page with `## Rooms`, by the scene's sourceId (a page's own id, or its backdrop) and its
 * briefRef, the live page first when several share a backdrop: core/rooms/page.mjs#pageForBackdrop. Null when none.
 */
export async function bookPageFor(sourceId, { briefRef = null } = {}) {
  const { pageForBackdrop } = await import("../core/rooms/page.mjs");
  return pageForBackdrop(await allScenes(), { sourceId, briefRef, live: bookState()?.live ?? null });
}

/** Which Book a scene id belongs to: its episode id, or null. */
async function episodeOf(sceneId) {
  return (await allScenes()).find((x) => x.scene.id === sceneId)?.episodeId ?? null;
}

const partyNames = () =>
  Object.fromEntries((game.users?.contents ?? []).filter((u) => !u.isGM).map((u) => [u.id, characterOf(u)?.name ?? u.name]));

const castIndex = (book) => Object.fromEntries((book?.cast ?? []).map((p) => [p.id, p]));

/* ------------------------------------------------------------------ the table: moving it, and following it */

function backdropScene(briefRef) {
  if (!briefRef) return null;
  // A page's backdrop names a Scene Set entry by its briefRef, or by its id (the scene's sourceId) when it has none: the landing.
  const matches = (game.scenes?.contents ?? []).filter((s) => {
    const ref = s.getFlag(MODULE_ID, "briefRef");
    return ref ? ref === briefRef : s.getFlag(MODULE_ID, "sourceId") === briefRef;
  });
  return matches.find((s) => s.getFlag(MODULE_ID, "kind") !== "sub") ?? matches[0] ?? null;
}

/** The place a Book page happens: its backdrop scene's place on the map, or null (off the map, or not placed yet). */
function placeOfPage(scene) {
  return backdropScene(scene?.backdrop)?.getFlag(MODULE_ID, "locationRef") ?? null;
}

let offMapByBrief = null;

/**
 * Why a page is off the map on purpose, in words ("A view from above"), or null: the reason its Scene Set entry carries
 * (core/siting.mjs OFF_MAP_REASONS, set in the Location Editor's Story tab). Read once from the shipped Scene Set.
 */
async function offMapOfPage(scene) {
  if (!offMapByBrief) {
    // The repo's data/ ships as the module's data/campaign/, so the Scene Set is data/campaign/campaign/ (as city-layer.mjs reads it).
    const set = await fetchModuleJson("data/campaign/campaign/scene-set.json").catch(() => null);
    // Keyed as a page's backdrop names an entry: its briefRef, or its id when it has none (the landing).
    offMapByBrief = new Map((set?.scenes ?? []).filter((e) => e.offMap?.reason && e.kind !== "sub").map((e) => [e.briefRef ?? e.id, e.offMap.reason]));
  }
  const reason = offMapByBrief.get(scene?.backdrop);
  return reason ? offMapLabel(reason) : null;
}

const placeNames = new Map();

/** A place's name, from its location file, for the party line ("Old landing" when the file has none). */
async function placeNameFor(ref) {
  if (!placeNames.has(ref)) {
    const loc = await fetchModuleJson(`data/campaign/locations/${ref}.json`).catch(() => null);
    placeNames.set(ref, loc?.name ?? String(ref).replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()));
  }
  return placeNames.get(ref);
}

/**
 * The party while it is split (design/world-map-destinations.md §7: the Scene Runner's party block, restored in the
 * Book). A choice still open on The City; or the groups being run one at a time, whose turn it is, and each player's
 * destination, which the GM can still change; or, split by hand from Go live, who stands where. Null while the party
 * is together.
 */
async function splitContext(city, roster, names) {
  const st = city.cityState();
  const dests = st.departure?.destinations ?? [];
  if (st.queue?.length) {
    const label = new Map(dests.map((d) => [d.id, d.label]));
    return {
      isQueue: true,
      question: st.departure?.question ?? null,
      groups: st.queue.map((e) => ({
        label: e.destinationIds.map((id) => label.get(id) ?? id).join(" · "),
        names: e.userIds.map((uid) => names[uid] ?? uid).join(", "),
        isNow: e.key === st.currentKey,
        done: e.done
      })),
      players: roster
        .filter((m) => st.assignment?.[m.userId])
        .map((m) => ({ userId: m.userId, name: names[m.userId], options: dests.map((d) => ({ id: d.id, label: d.label, selected: d.id === st.assignment[m.userId] })) }))
    };
  }
  if (st.departure && st.departure.status !== "gone") {
    const decided = new Set([...Object.keys(st.departure.picks ?? {}), ...Object.keys(st.departure.ready ?? {})]);
    return { isChoosing: true, question: st.departure.question ?? null, decided: roster.filter((m) => decided.has(m.userId)).length, total: roster.length };
  }
  const groups = whereEveryoneIs(roster, st.pawns ?? {}, { names });
  if (!isSplit(groups)) return null;
  for (const g of groups) g.label = g.placeRef ? await placeNameFor(g.placeRef) : "Not on the map yet";
  return { isWhere: true, groups: groups.map((g) => ({ label: g.label, names: g.names.join(", ") })) };
}

/**
 * Move the table to a Book scene: its backdrop, its sound, and the record. `goers` is who goes (user ids), or the whole
 * party when it is null (Ingram, 2026-11-22: everyone together, or who goes where).
 *
 * With the party on the map, each one going walks there from wherever their pawn stands, all at once, and the rest stay
 * where they are: what the Scene Runner did before the Book replaced it, and how a split party comes back together when
 * everyone goes. Before anyone has a pawn, a change of place plays the party's journey across the map. The same place,
 * or a scene off the map on purpose (a view from above, a dream: core/siting.mjs OFF_MAP_REASONS), is a straight cut.
 * A scene already on show only walks whoever is joining it.
 */
/** The Foundry scene the Book itself is activating, so Foundry's activate hook does not take it for her press (C159). */
let bookActivating = null;

async function goLiveTo(scene, { goers = null } = {}) {
  const target = backdropScene(scene.backdrop);
  const toRef = target?.getFlag(MODULE_ID, "locationRef") ?? null;
  const city = await import("./city-state.mjs");
  const roster = city.cityRoster();
  const going = goers ?? roster.map((m) => m.userId);
  const onMap = Boolean(toRef) && city.hasPawns();
  // the scene this changes to is the Book's own doing, not her press of Activate in Foundry (the hook below, C159)
  bookActivating = target?.id ?? null;
  try {
    if (target && game.scenes.active?.id !== target.id) {
      const fromRef = game.scenes.active?.getFlag(MODULE_ID, "locationRef") ?? null;
      if (onMap) await city.sendGoersTo(going, toRef, target.id);
      else if (needsTravel(fromRef, toRef)) {
        const { runTravelSequence } = await import("./travel.mjs");
        await runTravelSequence(fromRef, toRef, target.id);
      } else {
        // through black, on every screen (foundry/scene-curtain.mjs, bi-92s.4: "We need a much much longer fade from black")
        const { changeSceneThroughBlack } = await import("./scene-curtain.mjs");
        await changeSceneThroughBlack(target.id);
      }
    } else if (target && onMap) {
      await city.sendGoersTo(going, toRef, target.id, { cueIt: false });
    }
  } finally {
    bookActivating = null;
  }
  if (scene.sound) applySoundscape(scene.sound).catch((err) => console.warn("Blank Inheritance | The Book could not set the sound:", err));
  const episodeId = await episodeOf(scene.id);
  const isHaunt = scene.kind === "haunt" || scene.kind === "improvised";
  await updateBook((s) => {
    // Who is in the scene now: the goers, joined to whoever was already in it; null when that is everyone.
    const joined = goers && s.live === scene.id && Array.isArray(s.here) ? [...new Set([...s.here, ...goers])] : goers;
    const here = joined && !isEveryone(roster, joined) ? joined : null;
    return goLive(s, scene.id, Date.now(), { episodeId, isHaunt, here, aside: ringAsideOf(scene) });
  });
  await spendForPage(scene).catch((err) => console.warn("Blank Inheritance | A page's cost could not be spent:", err));
  await followDayRing(scene).catch((err) => console.error("Blank Inheritance | Could not move the day ring:", err));
  await recordLogEntry({ text: `Live: ${scene.title}.`, nowIso: new Date().toISOString(), scene: target?.name ?? null, subject: `book:${scene.id}` }).catch(() => {});
}

/**
 * Where the GM is looking, when it is not the live page's own scene: `{ title, scene }` for the key back, or null. Only for
 * the page the table is live on, and only when that page has a scene of its own (a page off the map has none to go back to).
 */
function awayFromLive(view, page) {
  if (!game.user?.isGM || !view?.live?.isLive || !page?.backdrop) return null;
  const target = backdropScene(page.backdrop);
  if (!target || canvas?.scene?.id === target.id) return null;
  return { title: page.title, scene: canvas?.scene?.name ?? null };
}

/** The GM moved her own view (the Map, a scene opened by hand): the Book's way back shows, or goes. */
Hooks.on("canvasReady", () => refreshBook());

/** The City's record changed (a pick, Go, a group done, a player moved): the Book's party line follows it. */
Hooks.on("updateSetting", (setting) => {
  if (setting?.key !== `${MODULE_ID}.cityState`) return;
  const app = foundry.applications.instances.get("bi-book");
  if (app?.rendered) app.render();
});

/**
 * When the table's scene changes by any route, the Book follows it if that scene is one of its backdrops. When The City
 * takes a group to a haunt (a night's rest, the next group's turn after a split), the Book also opens that haunt's
 * page: the GM pressed Go on The City, so the table moving there is what they asked for. When the table leaves the
 * haunts for the story again, a Book still on a haunt page follows it back.
 */
Hooks.on("updateScene", async (doc, change) => {
  // Foundry's Activate moves the Book, as if she had pressed Activate in it (C159: "When I activate a scene in Foundry VTT
  // that should automatically change the state of the Book too but only if I activate. 'View Scene' is previewing"). Only
  // the acting GM's client acts (two GMs in the world would otherwise both write), and never on a scene the Book is
  // activating itself. Only a scene that belongs to a page counts: a battlemap of her own changes nothing.
  if (!game.users?.activeGM?.isSelf || change?.active !== true) return;
  if (bookActivating && doc.id === bookActivating) return;
  const key = doc.getFlag(MODULE_ID, "briefRef") ?? doc.getFlag(MODULE_ID, "sourceId");
  if (!key) return;
  const state = bookState();
  const found = await pageForScene(doc);
  if (!found) return;
  const briefRef = key;
  const isHaunt = found.scene.kind === "haunt";
  // the Book follows her: the page goes live, and it is the page she reads
  const follow = true;
  await followDayRing(found.scene).catch((err) => console.error("Blank Inheritance | Could not move the day ring:", err));
  if (state.live === found.scene.id && (!follow || state.reading === found.scene.id)) return;
  // When The City runs one group's scene after a split, the scene's people are that group.
  let here;
  try {
    const city = await import("./city-state.mjs");
    const st = city.cityState();
    const entry = (st.queue ?? []).find((e) => e.key === st.currentKey && e.briefRef === briefRef);
    if (entry?.userIds?.length) here = isEveryone(city.cityRoster(), entry.userIds) ? null : entry.userIds;
  } catch (err) {
    console.warn("Blank Inheritance | The Book could not ask The City who is in this scene:", err);
  }
  await updateBook((s) => {
    let next = goLive(s, found.scene.id, Date.now(), { episodeId: found.episodeId, isHaunt, here, aside: ringAsideOf(found.scene) });
    if (follow) next = setReading(setEpisode(next, found.episodeId), found.scene.id);
    return next;
  });
  await spendForPage(found.scene).catch((err) => console.warn("Blank Inheritance | A page's cost could not be spent:", err));
});

/**
 * The page a Foundry scene belongs to: the page whose backdrop is the scene's briefRef, or its sourceId when it has none (as
 * Go live matches them, backdropScene), the live page first when several share it. A sub scene (a room's own picture) has
 * no page of its own. Returns `{ scene, episodeId }` or null.
 */
async function pageForScene(doc) {
  if (doc.getFlag(MODULE_ID, "kind") === "sub") return null;
  const key = doc.getFlag(MODULE_ID, "briefRef") ?? doc.getFlag(MODULE_ID, "sourceId");
  if (!key) return null;
  const all = (await allScenes()).filter(({ scene }) => scene.backdrop === key);
  return all.find(({ scene }) => scene.id === bookState().live) ?? all[0] ?? null;
}

/**
 * Tell the Stagecraft stage a cue has come (the hook the Runner's triggers used, so foundry/stagecraft-bridge.mjs
 * answers it unchanged), and keep it in the session log.
 */
function fireStageCue(scene, cue, beatId = null) {
  Hooks.callAll("blankInheritance.triggerFired", { briefId: scene.backdrop ?? scene.id, beatId, trigger: { id: cue.id, kind: "stage", label: cue.label } });
  recordLogEntry({ text: `Stage: ${cue.label}`, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `book:${scene.id}` }).catch(() => {});
}

/** Close one group's turn on The City, when the scene just closed is the turn it is waiting on. */
async function advanceCityQueue(briefRef) {
  if (!briefRef) return false;
  try {
    const { cityState, onCitySceneClosed } = await import("./city-state.mjs");
    const state = cityState();
    const current = (state.queue ?? []).find((e) => e.key === state.currentKey);
    if (current?.briefRef !== briefRef) return false;
    return await onCitySceneClosed(briefRef, null);
  } catch (err) {
    console.error("Blank Inheritance | The City could not move on from this scene:", err);
    return false;
  }
}

/* ------------------------------------------------------------------ checks: the console reports back */

let consoleWrapped = false;
const recordedHands = new Map();

function wrapCheckConsole() {
  if (consoleWrapped) return;
  consoleWrapped = true;
  const before = checkConsoleProvider();
  setCheckConsoleProvider({
    async context(session) {
      const kind = session?.source?.kind;
      if (kind === "book-haunt" || kind === "book-rumour") {
        const found = await hauntOf(session);
        if (!found) return null;
        if (kind === "book-rumour") return { title: `${found.page.title}: getting the room talking`, outcomes: {}, bySkill: null, recordedDegree: null, tally: null, canMark: true };
        const event = found.page.events.find((e) => e.id === session.source.eventId);
        const outcomes = {};
        for (const [d, c] of Object.entries(DEGREE_TO_CONSOLE)) if (event?.outcomes?.[d]?.text) outcomes[c] = event.outcomes[d].text;
        return { title: event?.title ?? found.page.title, outcomes, bySkill: null, recordedDegree: null, tally: null, canMark: true };
      }
      if (kind === "book-person") {
        const { name, against } = session.source;
        return { title: name && against ? `Against ${name}'s ${against}` : null, outcomes: {}, bySkill: null, recordedDegree: null, tally: null, canMark: false };
      }
      if (kind !== "book") return before.context ? before.context(session) : null;
      const found = await leverOf(session);
      if (!found) return null;
      const outcomes = {};
      for (const [d, c] of Object.entries(DEGREE_TO_CONSOLE)) if (found.lever.outcomes?.[d] || found.lever.outcomes?.any) outcomes[c] = (found.lever.outcomes[d] ?? found.lever.outcomes.any).text;
      return { title: found.lever.title, outcomes, bySkill: null, recordedDegree: null, tally: null, canMark: true };
    },
    async record(args) {
      const kind = args?.session?.source?.kind;
      if (kind === "book-haunt" || kind === "book-rumour") {
        const degree = DEGREE_FROM_CONSOLE[args.degree];
        const found = await hauntOf(args.session);
        if (!found || !degree) return;
        if (args.kind === "hand" && args.userId) {
          const seen = recordedHands.get(args.session.id) ?? new Set();
          seen.add(args.userId);
          recordedHands.set(args.session.id, seen);
        }
        return recordHauntRoll(found.page, args.session, degree, args.userId ? partyNames()[args.userId] ?? null : null);
      }
      if (kind !== "book") return before.record?.(args);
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

/** The haunt page a check the Book opened at a haunt belongs to. */
async function hauntOf(session) {
  const id = session?.source?.sceneId;
  for (const { scene, episodeId } of await allScenes()) if (scene.id === id && scene.kind === "haunt") return { page: scene, book: await loadEpisode(episodeId) };
  return null;
}

/**
 * A roll at a haunt has landed: an event's result moves whoever it moves (the first result tonight only: the event
 * happened once), and a roll at the rumour mill deals that player their three.
 */
async function recordHauntRoll(page, session, degree, who) {
  if (session.source.kind === "book-rumour") {
    const step = await dealHauntRumours(page, bookState(), degree, who);
    if (step) await updateBook(step);
    return;
  }
  const eventId = session.source.eventId;
  if (hauntVisit(bookState(), page.id).results[eventId]) return;
  const step = await hauntEventResult(page, bookState(), eventId, degree);
  if (step) await updateBook(step);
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
    if ((was?.source?.kind === "book-haunt" || was?.source?.kind === "book-rumour") && (!now || now.id !== was.id)) {
      const found = await hauntOf(was);
      const hands = recordedHands.get(was.id) ?? new Set();
      const rows = sessionResults(was).filter((r) => r.degree && !hands.has(r.userId));
      for (const r of rows) if (found) await recordHauntRoll(found.page, was, DEGREE_FROM_CONSOLE[r.degree], r.name ?? null);
      recordedHands.delete(was.id);
    }
    if (was?.source?.kind === "book" && (!now || now.id !== was.id)) {
      const found = await leverOf(was);
      // the tracks its check feeds (`feeds bells`), from every roller's degree as the check closes (core/book/tracks.mjs)
      for (const feed of found?.lever?.check?.feeds ?? []) {
        const results = sessionResults(was).map((r) => ({ name: r.name, degree: DEGREE_FROM_CONSOLE[r.degree] ?? null }));
        await moveBookTrack(feed.track, (s, track) => feedTrack(s, track, results, { once: feed.once, at: Date.now(), scene: found.scene.id }));
      }
      const hands = recordedHands.get(was.id) ?? new Set();
      const rows = sessionResults(was).filter((r) => r.degree && !hands.has(r.userId));
      for (const r of rows) {
        await updateBook((s) => recordResult(s, found.scene, found.lever, { who: r.name, degree: DEGREE_FROM_CONSOLE[r.degree], at: Date.now(), cast: castIndex(found.book) }));
      }
      recordedHands.delete(was.id);
    }
    // a check asked off the page while a page is live goes on that page's record when it closes (the UI/UX audit of
    // 2026-11-29, §2.7), written by the acting GM alone
    // and a check against a person's DC, the same way, said as against them
    const against = was?.source?.kind === "book-person" ? `Against ${was.source.name}'s ${was.source.against}` : null;
    if ((was?.source?.kind === "adhoc" || against) && (!now || now.id !== was.id) && game.users?.activeGM?.isSelf && bookState().live) {
      const text = offPageLine({ title: against, labels: was.skills.map(wayLabel), dc: was.dc, results: sessionResults(was).map((r) => ({ name: r.name, degree: r.degree, rolled: true })) });
      const scene = bookState().live;
      if (text) await updateBook((s) => recordEvent(s, { at: Date.now(), scene, text }));
    }
    refreshBook();
  }
  if (key.endsWith(".choicePrompt")) refreshBook();
  // a page with ## Rooms shows the building as it stands (design/stagecraft/rooms.md §8.3)
  if (key.endsWith(".roomsLive") || key.endsWith(".roomsMode")) refreshBook();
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
      textSize: GMBook.#onTextSize,
      admin: GMBook.#onAdmin,
      goLive: GMBook.#onGoLive,
      readOut: GMBook.#onReadOut,
      readPage: GMBook.#onReadPage,
      readClose: GMBook.#onReadClose,
      markRead: GMBook.#onMarkRead,
      tick: GMBook.#onTick,
      endingPick: GMBook.#onEndingPick,
      endingElse: GMBook.#onEndingElse,
      endingDismiss: GMBook.#onEndingDismiss,
      notesEnd: GMBook.#onNotesEnd,
      askPlayers: GMBook.#onAskPlayers,
      closeQuestion: GMBook.#onCloseQuestion,
      pickByHand: GMBook.#onPickByHand,
      askRoll: GMBook.#onAskRoll,
      luckThrow: GMBook.#onLuckThrow,
      bookTrackNudge: GMBook.#onBookTrackNudge,
      askAgainst: GMBook.#onAskAgainst,
      markResult: GMBook.#onMarkResult,
      undoResult: GMBook.#onUndoResult,
      give: GMBook.#onGive,
      fight: GMBook.#onFight,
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
      codex: GMBook.#onCodex,
      episode: GMBook.#onEpisode,
      editPage: GMBook.#onEditPage,
      saveEdit: GMBook.#onSaveEdit,
      cancelEdit: GMBook.#onCancelEdit,
      sealPage: GMBook.#onSealPage,
      hauntDraw: GMBook.#onHauntDraw,
      hauntPlayed: GMBook.#onHauntPlayed,
      hauntPutBack: GMBook.#onHauntPutBack,
      hauntResult: GMBook.#onHauntResult,
      hauntMove: GMBook.#onHauntMove,
      hauntRoll: GMBook.#onHauntRoll,
      regularShift: GMBook.#onRegularShift,
      regularStage: GMBook.#onRegularStage,
      hauntUpgrade: GMBook.#onHauntUpgrade,
      hauntSetback: GMBook.#onHauntSetback,
      rumourSet: GMBook.#onRumourSet,
      rumourDeal: GMBook.#onRumourDeal,
      rumourRoll: GMBook.#onRumourRoll,
      hauntRest: GMBook.#onHauntRest,
      closeNight: GMBook.#onCloseNight,
      objectiveAct: GMBook.#onObjectiveAct,
      clockNudge: GMBook.#onClockNudge,
      clockAuto: GMBook.#onClockAuto,
      stageCue: GMBook.#onStageCue,
      backToScene: GMBook.#onBackToScene,
      previewScene: GMBook.#onPreviewScene,
      activateScene: GMBook.#onActivateScene,
      rooms: GMBook.#onRooms,
      locations: GMBook.#onLocations,
      improvise: GMBook.#onImprovise,
      improvSave: GMBook.#onImprovSave,
      improvCancel: GMBook.#onImprovCancel,
      improvAnother: GMBook.#onImprovAnother,
      improvBackdropCat: GMBook.#onImprovBackdropCat,
      improvBackdrop: GMBook.#onImprovBackdrop,
      peopleTab: GMBook.#onPeopleTab,
      peoplePortraitCat: GMBook.#onPeoplePortraitCat,
      peoplePortrait: GMBook.#onPeoplePortrait,
      peopleMake: GMBook.#onPeopleMake,
      peopleSearch: GMBook.#onPeopleSearch,
      peopleFromCompendium: GMBook.#onPeopleFromCompendium,
      peopleBringOn: GMBook.#onPeopleBringOn,
      trkAdd: GMBook.#onTrackerAdd,
      trkNudge: GMBook.#onTrackerNudge,
      trkEnd: GMBook.#onTrackerEnd,
      trkRemove: GMBook.#onTrackerRemove,
      goer: GMBook.#onGoer,
      choose: GMBook.#onChoose,
      choosePage: GMBook.#onChoosePage,
      chooseKind: GMBook.#onChooseKind,
      chooseCancel: GMBook.#onChooseCancel,
      chooseOpen: GMBook.#onChooseOpen
    }
  };

  /** The Location Editor on the Campaign Map, where a scene is placed (the key the Scene Runner's header had). */
  static async #onLocations() {
    const { openLocationEditorOnMap } = await import("./location-editor.mjs");
    await openLocationEditorOnMap();
  }

  // The body keeps its scroll across a re-render, so a press never throws the GM back to the top of the page.
  // one scroll for the page, and the window beside it keeps its own place too (C158)
  static PARTS = { book: { template: TEMPLATE, scrollable: [".bi-book", ".bi-book__window"] } };

  #open = false;
  #tab = "open";
  #drawer = null;
  #armed = null;
  // The section whose ending is being asked, in place on its card: { sceneId, key } (design/book-follows-the-table.md §1b).
  #asking = null;
  // The notepad (design/session-notes.md): what she is typing, held here so a redraw never costs a word; when it was
  // last saved; her place in the box across a redraw; and the evening End the session just closed, to say so.
  #notesDraft = null;
  #notesSaved = null;
  #notesSaving = false;
  #notesTimer = null;
  #notesCaret = null;
  #notesEnded = null;
  #armTimer = null;
  #readOut = null;
  #focus = null;
  #shown = null;
  #moving = null;
  /** Who goes when Go live is pressed: null for everyone, or the user ids lit on the chips (core/book/party.mjs). */
  #goers = null;
  /** Let them choose: { pages, kind, question } while the panel is open, else null. */
  #choosing = null;
  /** The page being edited: { sceneId, text, check, saving, error }, or null. */
  #editing = null;
  #checkTimer = null;
  /** The sheet for a scene made at the table (design/improvised-scenes.md), or null. */
  #improvising = null;
  /** The Bring on drawer (design/improv-kit.md §2): which way, what is picked, the last search. */
  #people = { tab: "make", category: null, portraitId: null, name: "", is: "", archetype: null, level: null, query: "", results: null, busy: null, error: null };
  /** The Trackers drawer's form (design/improv-kit.md §3). */
  #trk = { kind: "progress", error: null };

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
    const reading = book?.scenes?.find((s) => s.id === state.reading) ?? book?.scenes?.[0] ?? null;
    const haunt = reading?.kind === "haunt" ? hauntContext(reading, state) : null;
    const objectives = await objectivesFor(reading);
    const subsystems = await subsystemsFor(reading);
    const view = book ? bookView(book, state, { now: Date.now(), partyNames: partyNames(), liveTitle: game.scenes?.active?.name ?? null, haunt, objectives, subsystems }) : { empty: true };
    if (!view.empty) {
      for (const c of [...(view.objectives ?? []), ...view.levers.flatMap((l) => l.objectives ?? [])]) c.armed = this.#armed === `objective:${c.index}`;
      // The card being asked how it ended carries its endings, in the page's words, while the question is still open.
      const asking = this.#asking;
      if (asking && reading?.id === asking.sceneId && asksForEnding(reading, state, asking.key)) {
        const lever = view.levers.find((l) => `lever:${l.id}` === asking.key);
        if (lever) lever.asking = { endings: endingsOf(reading, asking.key), somethingElse: SOMETHING_ELSE };
      }
    }
    if (view.haunt) {
      for (const r of [...view.haunt.regulars, ...view.haunt.walkOns]) r.portrait = r.npc ? stagePortraitFor(r.npc) ?? null : null;
      for (const e of view.haunt.deck.drawn) {
        e.checkOpen = currentCheck()?.source?.kind === "book-haunt" && currentCheck()?.source?.eventId === e.id;
        e.rollLabel = e.rollSpec?.ways?.length ? e.rollSpec.ways.map((w) => w[0].toUpperCase() + w.slice(1)).join(", ") : "any skill";
      }
      if (view.haunt.rumours) view.haunt.rumours.checkOpen = currentCheck()?.source?.kind === "book-rumour";
      view.haunt.armedRest = this.#armed === "hauntRest";
      view.haunt.armedClose = this.#armed === "closeNight";
    }
    // A different scene always opens clean on its Open, however it was reached (Next, the episode list, Close, the API).
    const shown = view.scene?.id ?? null;
    if (shown !== this.#shown) {
      if (this.#shown !== null) {
        this.#tab = "open";
        this.#drawer = null;
        this.#focus = null;
        this.#readOut = null;
        this.#armed = null;
        this.#goers = null;
        this.#choosing = null;
        this.#asking = null;
      }
      this.#shown = shown;
    }
    const prompt = currentChoicePrompt();
    const check = currentCheck();
    if (!view.empty) {
      // A `portrait:` is a stage art id (H10, core/stage-names.mjs#stagePortraitKey) or a path; else the person's NPC id.
      for (const p of view.people) {
        const key = p.portrait ?? p.npc ?? null;
        p.portrait = key ? (key.includes("/") ? key : stagePortraitFor(key) ?? null) : null;
      }
      // the tracks: where the GM needs them only (her word, 2026-11-30), on the card that feeds or costs one, and on a page
      // that reads one (`reads:`), never on a strip of their own
      const tracks = await bookTracks();
      const named = (id) => tracks.get(id) ?? null;
      view.tracks = (reading?.reads ?? []).map((id) => named(id)).filter(Boolean).map((t) => trackView(state, t));
      for (const l of view.levers) {
        const raw = reading?.levers?.find((x) => x.id === l.id);
        l.trackLines = [
          ...(raw?.check?.feeds ?? []).map((f) => named(f.track)).filter(Boolean).map((t) => ({ icon: "fa-arrow-trend-up", text: `Feeds ${t.name} · ${trackState(state, t).value} now` })),
          ...(raw?.costs ?? []).map((c) => ({ c, t: named(c.track) })).filter((x) => x.t).map(({ c, t }) => ({ icon: "fa-hourglass-half", text: `Costs ${c.amount} ${t.name} · ${trackState(state, t).value} left` }))
        ];
        l.promptOpen = prompt?.briefId === `book:${view.scene.id}` && prompt?.beatId === l.id;
        l.promptCount = l.promptOpen ? Object.keys(prompt.picks ?? {}).length : 0;
        l.checkOpen = check?.source?.kind === "book" && check?.source?.sceneId === view.scene.id && check?.source?.leverId === l.id;
        // the six lights on the card itself while its check is open, as the console's bank shows them
        l.lights = l.checkOpen ? cardLights(check) : null;
        l.armed = this.#armed === `lever:${l.id}`;
        // A paper for one player alone says so on its card (QA C2, bi-a67.10): the GM picks whose it is after the second press.
        l.handoutToOne = Boolean(l.handout && !l.handout.briefRef && (book?.handouts ?? []).some((h) => h.id === l.handout.handoutId && h.to === "one"));
        // One card open at a time, in place; a card with its question or check out on the table opens itself.
        l.focused = this.#focus === l.id || l.promptOpen || l.checkOpen;
      }
    }
    const page = view.empty ? null : book.scenes.find((s) => s.id === view.scene.id) ?? null;
    if (this.#editing && this.#editing.sceneId !== page?.id) this.#editing = null;
    const edit = page?.edit ?? null;
    if (!view.empty && page?.rooms) view.rooms = await roomsContext(page);
    const party = await this.#partyContext(book, view, state);
    return {
      ...party,
      open: this.#open,
      improvising: await this.#improvContext(),
      people: this.#drawer === "people" ? await this.#peopleContext() : null,
      trackers: this.#drawer === "trackers" ? this.#trackersContext() : null,
      running: this.#drawer === "trackers" ? await runningNow(state) : null,
      showTabs: !this.#editing && !this.#improvising,
      view,
      // the Luck Throw, when Stagecraft's wheel is there to throw (the UI/UX audit of 2026-11-29, §2.1)
      luck: (await import("./stagecraft-bridge.mjs")).luckAvailable(),
      tab: this.#tab,
      // Intro, Main and Outro, with no numbers or counts (C158, Ingram 28 November 2026)
      tabs: TABS.map((id) => ({ id, label: tabLabel(id, Boolean(view.haunt)), on: id === this.#tab })),
      drawer: this.#drawer,
      notes: this.#drawer === "notes" ? this.#notesContext() : null,
      textSize: textSizeView(setting(SETTING_TEXT, 1)),
      adminOpen: Boolean(foundry.applications.instances.get("bi-admin")?.rendered),
      armedGoLive: this.#armed === "goLive",
      moving: this.#moving,
      // the GM is looking at another scene (the Map, a scene she opened herself): the way back to the live page's own
      // (C158: "I clicked the Map button and now I can't work out how to get back to the first scene")
      awayFrom: awayFromLive(view, page),
      armedCloseRead: this.#armed === "close:read",
      armedCloseLive: this.#armed === "close:live",
      moving: this.#moving,
      // the second closing key, only where the next page has a scene the table can be taken to
      // what closing this page leads to, across episodes, so a close is never a dead end (C159)
      closeNext: await (async () => {
        if (!page) return null;
        const stamp = state.landings?.[page.id];
        const landing = stamp && !stamp.custom ? page.landings?.find((l) => l.id === stamp.id) : null;
        const after = pageAfter(await allBooks(), page.id, landing?.next ?? null);
        return after ? { title: after.scene.title, canGo: closeTakesTheTable(after.scene) } : null;
      })(),
      // the title bar: where this page is, plainly, and how long it runs (C159)
      titleBar: view.empty ? null : titleBarOf(book?.episode, view.scene),
      // the scene list behind the title key and the Episode key, every episode divided by Book, Chapter and Episode (C159)
      sceneGroups: this.#drawer === "episode" ? sceneList(await allBooks(), state, { armed: this.#armed }) : null,
      readOut: this.#readOut ? { ...this.#readOut, page: view.open?.read?.[this.#readOut.page] ?? null, total: view.open?.read?.length ?? 0, n: this.#readOut.page + 1, last: this.#readOut.page >= (view.open?.read?.length ?? 1) - 1 } : null,
      episodes: (idx.episodes ?? []).map((e) => ({ ...e, on: e.id === episodeId })),
      stamped: view.stamp && !view.closed ? view.stamp : null,
      canEdit: Boolean(page?.source && page?.file),
      editInfo: edit ? { ...edit, since: savedLabel(edit.at, Date.now()) } : null,
      editing: this.#editing ? { ...this.#editing, canSave: this.#editing.check.ok && this.#editing.text !== page?.source && !this.#editing.saving } : null,
      armedDiscard: this.#armed === "discardEdit",
      canSeal: Boolean(page?.file && page?.sourceHash) && view.scene?.isDraft && !this.#editing && page?.kind !== "improvised",
      armedSeal: this.#armed === "seal",
      sealInfo: page?.sealPending ? { ...page.sealPending, since: savedLabel(page.sealPending.at, Date.now()) } : null
    };
  }

  async _preRender(context, options) {
    await super._preRender?.(context, options);
    const box = this.element?.querySelector?.("textarea[name='bi-notes']");
    this.#notesCaret = box && document.activeElement === box ? { start: box.selectionStart, end: box.selectionEnd, scroll: box.scrollTop } : null;
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    // The notepad: every keystroke is held here, saved 0.6 s after she stops and when she leaves the box; her place in
    // it survives a redraw (design/session-notes.md).
    const notesBox = this.element.querySelector("textarea[name='bi-notes']");
    if (notesBox) {
      notesBox.addEventListener("input", () => {
        this.#notesDraft = notesBox.value;
        clearTimeout(this.#notesTimer);
        this.#notesTimer = setTimeout(() => this.#saveNotes(), 600);
      });
      notesBox.addEventListener("blur", () => this.#saveNotes());
      if (this.#notesCaret) {
        const { start, end, scroll } = this.#notesCaret;
        notesBox.focus({ preventScroll: true });
        notesBox.setSelectionRange(start, end);
        notesBox.scrollTop = scroll;
      }
    }
    this.element.classList.toggle("bi-book--open", this.#open);
    // The party while split: each player's destination, which the GM can still change after Go.
    for (const select of this.element.querySelectorAll("select[data-bi-reassign]")) {
      select.addEventListener("change", async () => {
        const { reassignCityPlayer } = await import("./city-state.mjs");
        await reassignCityPlayer(select.dataset.userId, select.value);
        this.render();
      });
    }
    // Let them choose: the question is kept as it is typed, so a press elsewhere in the panel never loses it.
    this.element.querySelector("[name='bi-choose-question']")?.addEventListener("input", (event) => {
      if (this.#choosing) this.#choosing.question = event.target.value;
    });
    const note = this.element.querySelector(".bi-book__note-input");
    note?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        GMBook.#onNote.call(this, event);
      }
    });
    if (this.#readOut) this.element.querySelector(".bi-book__readout")?.focus();
    // The ending strip takes the focus itself, not a button, so a stray Enter or Space records no ending. Escape is
    // "Just the tick", and Enter in the note is "Something else".
    const ending = this.element.querySelector(".bi-ending");
    if (ending) {
      ending.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          GMBook.#onEndingDismiss.call(this);
        } else if (event.key === "Enter" && event.target.matches("input[name='bi-ending-note']")) {
          event.preventDefault();
          ending.querySelector("[data-action='endingElse']")?.click();
        }
      });
      ending.focus({ preventScroll: false });
    }
    // The sheet's Where and its kind of place change what it offers: read what is typed, find a building, draw again.
    for (const el of this.element.querySelectorAll("[data-improv-refresh]")) {
      el.addEventListener("change", () => this.#refreshImprov({ skip: 0 }));
    }
    if (this.#improvising && !this.#improvising.focused) {
      this.#improvising.focused = true;
      this.element.querySelector(".bi-improv__title")?.focus();
    }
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
    const grip = this.element.querySelector(".bi-book__grip");
    if (grip) bindGrip(grip);
    // the stage's controls stand in the Stage drawer while it is open, and go where the Book now says whenever it is drawn
    import("./stagecraft-bridge.mjs").then((m) => m.refreshStageControls?.()).catch(() => {});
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
  /** Show one of the page's parts (TABS: open, play, land), as its tab would. */
  showPart(part) {
    if (!TABS.includes(part)) return;
    this.#tab = part;
    this.render();
  }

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

  /** The Admin key on the Book's top line: the admin panel, open or put away (foundry/admin-button.mjs). */
  static async #onAdmin() {
    const { toggleAdminPanel } = await import("./admin-button.mjs");
    await toggleAdminPanel();
  }

  /** A- and A+: the Book's words a step smaller or bigger (kept in this browser; the header shows the size). */
  static async #onTextSize(event, target) {
    await game.settings.set(MODULE_ID, SETTING_TEXT, stepTextSize(setting(SETTING_TEXT, 1), Number(target.dataset.step)));
  }

  /* ---------------------------------------------------------------- going live */

  static async #onGoLive() {
    if (this.#moving) return;
    const { cityRoster } = await import("./city-state.mjs");
    const goers = this.#goers === null ? null : goersFor(cityRoster(), this.#goers);
    if (goers && !goers.length) return ui.notifications.warn("Nobody is going: light at least one player's chip.");
    if (!this.#arm("goLive")) return;
    const { scene } = await this.#current();
    if (!scene) return;
    // A journey across the map takes half a minute: say so, and refuse a second press until it lands.
    this.#moving = scene.title;
    this.render();
    try {
      await goLiveTo(scene, { goers });
      this.#goers = null;
    } catch (err) {
      console.error("Blank Inheritance | The Book could not move the table:", err);
      ui.notifications.warn("The Book could not move the table to that scene. The scene is still open here.");
    } finally {
      this.#moving = null;
    }
    this.render();
  }

  /* ---------------------------------------------------------------- who goes where (core/book/party.mjs) */

  /** One player's chip by Go live: lit, they go; dark, they stay where they are. */
  static async #onGoer(event, target) {
    const { cityRoster } = await import("./city-state.mjs");
    this.#goers = toggleGoer(cityRoster(), this.#goers, target.dataset.userId);
    if (this.#armed === "goLive") this.#armed = null;
    this.render();
  }

  /** Let them choose: the panel opens with the page being read already on offer. */
  static #onChoose() {
    this.#choosing = { pages: this.#shown ? [this.#shown] : [], kind: "free", question: "" };
    this.render();
  }

  static #onChoosePage(event, target) {
    if (!this.#choosing) return;
    const pages = new Set(this.#choosing.pages);
    const id = target.dataset.pageId;
    if (pages.has(id)) pages.delete(id);
    else pages.add(id);
    this.#choosing = { ...this.#choosing, pages: [...pages] };
    this.render();
  }

  static #onChooseKind(event, target) {
    if (!this.#choosing) return;
    this.#choosing = { ...this.#choosing, kind: target.dataset.kind === "together" ? "together" : "free" };
    this.render();
  }

  static #onChooseCancel() {
    this.#choosing = null;
    this.render();
  }

  /** Put the choice to the players: the pages on offer become a departure on The City, and the table goes there. */
  static async #onChooseOpen() {
    if (!this.#choosing) return;
    const state = bookState();
    const idx = await loadIndex();
    const book = await loadEpisode(state.episode ?? idx.episodes?.[0]?.id ?? null);
    const offered = (book?.scenes ?? []).filter((s) => this.#choosing.pages.includes(s.id));
    const pages = await Promise.all(offered.map(async (s) => ({ id: s.id, title: s.title, placeRef: placeOfPage(s), briefRef: s.backdrop ?? null, offMap: await offMapOfPage(s) })));
    const { departure, skipped } = departureFromPages(pages, { kind: this.#choosing.kind, question: this.#choosing.question });
    if (!departure) return ui.notifications.warn("None of those pages has a place on the map to go to.");
    const live = (book?.scenes ?? []).find((s) => s.id === state.live) ?? null;
    const { openCityDeparture } = await import("./city-state.mjs");
    await openCityDeparture(departure, { sourceBriefId: live?.backdrop ?? null });
    this.#choosing = null;
    if (skipped.length) ui.notifications.info(`Left out, with no place on the map to walk to: ${skipped.map((s) => s.title).join(", ")}.`);
    this.render();
  }

  /** What the Book shows of the party: the chips by Go live, the choice panel, and the party while it is split. */
  async #partyContext(book, view, state) {
    const none = { whoGoes: null, choosing: null, party: null, liveWho: null };
    if (view.empty || !game.user?.isGM) return none;
    let city;
    try {
      city = await import("./city-state.mjs");
    } catch (err) {
      console.warn("Blank Inheritance | The Book could not reach The City:", err);
      return none;
    }
    const roster = city.cityRoster();
    const names = Object.fromEntries(roster.map((m) => [m.userId, m.characterName || m.name]));
    const chips = goerChips(roster, this.#goers);
    const going = chips.filter((c) => c.going);
    return {
      whoGoes: roster.length ? { chips, everyone: going.length === roster.length, names: going.map((c) => c.name).join(", ") } : null,
      choosing: this.#choosing ? await this.#choosingContext(book) : null,
      party: await splitContext(city, roster, names),
      liveWho: Array.isArray(state.here) && state.here.length ? state.here.map((id) => names[id] ?? id).join(", ") : null
    };
  }

  /**
   * The pages of this Book that can be offered, each with its place. A page at a meta place (off the map on purpose)
   * says why, in the Location Editor's words ("Meta place: A view from above"); one not placed yet says so. Neither can
   * be walked to.
   */
  async #choosingContext(book) {
    const pages = await Promise.all((book?.scenes ?? []).filter((s) => s.kind !== "haunt").map(async (s) => {
      const real = Boolean(placeOfPage(s));
      const offMap = real ? null : await offMapOfPage(s);
      return { id: s.id, title: s.title, real, on: real && this.#choosing.pages.includes(s.id), why: real ? null : offMap ? `Meta place: ${offMap}` : "No place on the map yet" };
    }));
    return { together: this.#choosing.kind === "together", question: this.#choosing.question, pages, count: pages.filter((p) => p.on).length };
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

  /** The GM ticks a section off as presented (design/book-follows-the-table.md, part 1): kept in the Book's state, logged. */
  static async #onTick(event, target) {
    if (!game.user?.isGM) return;
    const { scene, state } = await this.#current();
    const key = target.dataset.tickKey ?? "";
    const section = sectionsOf(scene).find((x) => x.key === key);
    if (!scene || !section) return;
    const on = !(state.ticks?.[scene.id] && Object.prototype.hasOwnProperty.call(state.ticks[scene.id], key));
    const nowIso = new Date().toISOString();
    await updateBook((st) => tickSection(st, scene.id, key, on, { at: nowIso, title: section.title }));
    // a card that costs a track (`costs: daylight 2`) spends it as it is ticked, and gives it back as it is unticked
    const costed = key.startsWith("lever:") ? scene.levers?.find((l) => `lever:${l.id}` === key) : null;
    for (const c of costed?.costs ?? []) {
      await moveBookTrack(c.track, (s, track) => spendTrack(s, track, `${scene.id}/${costed.id}`, c.amount, on, { at: Date.now(), scene: scene.id }));
    }
    // a tick is the GM's own mark: it is kept on the page with its time, and logged nowhere (C158: Lately was full of them)
    // A section the page gives several endings asks what the players did, in place on its card, never in a modal
    // (design/book-follows-the-table.md §1b; PAT-4). The tick is already made: "Just the tick", or Escape, leaves it so.
    if (on && asksForEnding(scene, bookState(), key)) this.#asking = { sceneId: scene.id, key };
    else if (this.#asking?.sceneId === scene.id && this.#asking?.key === key) this.#asking = null;
    this.render();
  }

  /** The ending strip: one press on an ending the page names records it through the card's own path. */
  static async #onEndingPick(event, target) {
    await this.#recordEnding(target.dataset.ending, null);
  }

  /** "Something else", with the line typed beside it: a note, which fires nothing. */
  static async #onEndingElse(event, target) {
    const note = target.closest(".bi-ending")?.querySelector("input[name='bi-ending-note']")?.value ?? null;
    await this.#recordEnding(SOMETHING_ELSE, note);
  }

  /** "Just the tick": the strip goes, and nothing is recorded beyond the tick. */
  static #onEndingDismiss() {
    this.#asking = null;
    this.render();
  }

  async #recordEnding(ending, note) {
    const asking = this.#asking;
    this.#asking = null;
    if (!asking || !ending) return this.render();
    const { book, scene } = await this.#current();
    if (!scene || scene.id !== asking.sceneId) return this.render();
    const section = sectionsOf(scene).find((x) => x.key === asking.key);
    const at = Date.now();
    await updateBook((s) => recordEnding(s, scene, asking.key, { ending, note, at, cast: castIndex(book), names: partyNames() }));
    const text = endingLogLine(section?.title ?? asking.key, scene, asking.key, ending, note);
    if (text) await recordLogEntry({ text, nowIso: new Date(at).toISOString(), scene: canvas?.scene?.name ?? null, subject: `book:${scene.id}` }).catch(() => {});
    this.render();
  }

  /* ---------------------------------------------------------------- the notepad (design/session-notes.md) */

  #notesContext() {
    const notes = sessionNotes();
    const time = (iso) => (iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) : null);
    const ended = this.#notesEnded;
    return {
      text: this.#notesDraft ?? notes.current?.text ?? "",
      status: this.#notesSaving ? "Saving…" : this.#notesSaved ? `Saved ${time(this.#notesSaved)}` : notes.current ? `Saved ${time(notes.current.updatedAt)}` : "",
      armedEnd: this.#armed === "endSession",
      ended: ended
        ? {
            day: new Date(ended.startedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" }),
            at: time(ended.endedAt)
          }
        : null
    };
  }

  /** Save what is in the box now (on a pause in typing, and when she leaves the box). */
  async #saveNotes() {
    clearTimeout(this.#notesTimer);
    if (this.#notesDraft === null) return;
    const text = this.#notesDraft;
    this.#notesSaving = true;
    this.#paintNotesStatus();
    try {
      await saveNotesText(text);
      this.#notesSaved = new Date().toISOString();
      if (this.#notesDraft === text) this.#notesDraft = null;
    } catch (err) {
      console.error("Blank Inheritance | The notes were not saved:", err);
      ui.notifications.warn("Your notes could not be saved just now. They are still in the box; keep it open and try again.");
    } finally {
      this.#notesSaving = false;
      this.#paintNotesStatus();
    }
  }

  /** The "Saved 21:14" line changes in place: redrawing the Book for it would move her caret. */
  #paintNotesStatus() {
    const el = this.element?.querySelector(".bi-notes__status");
    if (el) el.textContent = this.#notesContext().status;
  }

  /** End the session: one-way, armed by the first press (PAT-4). Stamps the end and saves the notes for Claude. */
  static async #onNotesEnd() {
    if (!game.user?.isGM) return;
    if (!this.#arm("endSession")) return;
    const box = this.element.querySelector("textarea[name='bi-notes']");
    const text = box ? box.value : this.#notesDraft;
    clearTimeout(this.#notesTimer);
    try {
      const ended = await endSession(text);
      this.#notesEnded = ended;
      this.#notesDraft = null;
      this.#notesSaved = null;
      this.#notesCaret = null;
      if (ended) ui.notifications.info("Session ended. Your notes are saved for Claude.");
    } catch (err) {
      console.error("Blank Inheritance | The session could not be ended:", err);
      ui.notifications.error("The session could not be ended just now. Your notes are still in the box.");
    }
    this.render();
  }

  /** Open the Book on the notepad (the GM's "Session notes" macro). */
  showNotes() {
    this.#drawer = "notes";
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
      choicePoint: { label: lever.ask ?? lever.title, options: lever.options.map((o) => ({ id: o.id, label: o.label, blurb: o.blurb })) },
      // only the players in the scene, when the party is split (bookState().here; null is everyone)
      asked: bookState().here ?? null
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

  /**
   * The GM moves a track by hand, a point at a time, being generous or stepping it back (her word, 2026-11-30: "Do you have ways for me to manually nudge results up and down incase I'm feeling generous or they
   * do something that might step them backwards? Would it be possible for me to have a screen which keeps track of ongoing
   * processes so that I'm aware of what to look out for during normal play?").
   * Logged, so it is on the record; a threshold reached pays off as if a roll had got there, and stepping back never takes a
   * payoff back.
   */
  static async #onBookTrackNudge(event, target) {
    const id = target.dataset.track;
    const delta = Number(target.dataset.delta);
    if (!id || !Number.isFinite(delta) || !delta) return;
    const { scene } = await this.#current();
    const out = await moveBookTrack(id, (s, track) => moveTrack(s, track, delta, { at: Date.now(), scene: bookState().live ?? scene?.id ?? null }));
    if (out) {
      const track = (await bookTracks()).get(id);
      await recordLogEntry({ text: `You gave ${track?.name ?? id} ${delta > 0 ? "+" : ""}${delta} (now ${out.value}).`, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `track:${id}` }).catch(() => {});
    }
    this.render();
  }

  /**
   * A player pushing their luck outside the rules: Stagecraft's prize wheel, through its own chooser (who, and what they
   * ask). Its result comes back on the hook `stagecraft.luckThrow` and goes on the record (foundry/stagecraft-bridge.mjs).
   * Before 2026-11-29 the wheel had no door but a world macro (the UI/UX audit, §2.1; her go the same day).
   */
  static async #onLuckThrow() {
    await (await import("./stagecraft-bridge.mjs")).chooseLuck();
  }

  /**
   * A person's DC pressed: the check console opens against it, with the ways a player meets it (core/book/person-dc.mjs)
   * and the DC set, for the players in the scene. Its rolls go on the page when it closes. The UI/UX audit of 2026-11-29
   * (proposal 7; her go the same day).
   */
  static async #onAskAgainst(event, target) {
    const { scene } = await this.#current();
    const dc = Number(target.dataset.dc);
    const ways = String(target.dataset.ways ?? "").split(",").filter(Boolean);
    if (!scene || !Number.isFinite(dc) || !ways.length) return;
    wrapCheckConsole();
    const ask = await askHow(event, { title: `${target.dataset.personName ?? ""}: ${target.dataset.against ?? ""} ${dc}` });
    if (!ask) return;
    await openCheckConsole({
      briefId: `book:${scene.id}`,
      key: `person:${target.dataset.personId}:${target.dataset.against}`,
      source: { kind: "book-person", sceneId: scene.id, personId: target.dataset.personId, name: target.dataset.personName ?? null, against: target.dataset.against ?? null },
      skills: ways,
      dc,
      asked: ask.asked,
      mode: ask.mode,
      takers: ask.takers
    });
    this.render();
  }

  static async #onAskRoll(event, target) {
    const { scene, lever } = await this.#lever(target);
    if (!lever?.check) return;
    wrapCheckConsole();
    const skills = lever.check.ways.includes("any-skill") ? [...FALLBACK_SKILL_SLUGS] : lever.check.ways;
    // this card's check already open: it only comes forward, nothing to choose
    const open = currentCheck();
    const ask = open?.source?.kind === "book" && open.source.sceneId === scene.id && open.source.leverId === lever.id ? defaultAsk() : await askHow(event, { title: lever.title });
    if (!ask) return;
    await openCheckConsole({
      briefId: `book:${scene.id}`,
      key: lever.id,
      source: { kind: "book", sceneId: scene.id, leverId: lever.id },
      skills,
      dc: lever.check.dc,
      wayDcs: lever.check.wayDcs ?? null,
      blind: lever.check.blind,
      // of whom, and how (foundry/ask-picker.mjs): the players picked, in scene by default when the party is split
      asked: ask.asked,
      mode: ask.mode,
      takers: ask.takers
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
    // The Book's own handout (bi-a67.19), in the compiled episodes. (An old brief's went with the old plot: the build
    // refuses one, the UI/UX audit of 2026-11-29, §2.9.)
    let handout = null;
    const index = await loadIndex();
    for (const e of index.episodes ?? []) {
      handout = (await loadEpisode(e.id))?.handouts?.find((h) => h.id === lever.handout.handoutId) ?? null;
      if (handout) break;
    }
    if (!handout) return ui.notifications.warn(`The handout ${lever.handout.handoutId} could not be found.`);
    // A paper for one player alone (`to: one player`, bi-a67.10) asks the GM whose it is; any other goes to the table.
    const audience = handout.to === "one" ? await pickHandoutPlayer(handout.title ?? handout.id) : "table";
    if (!audience) return;
    if (!(await fileHandout(handout, { audience, confirm: false }))) return;
    await recordLogEntry({ text: `Gave: ${handout.title ?? handout.id}.`, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `book:${scene.id}/${lever.id}` }).catch(() => {});
    // Giving the paper gives the objective it carries (D059): the press was the deliberate act, so nothing more is asked.
    for (const o of (scene.objectives ?? []).filter((x) => x.lever === lever.id && x.act === "give")) {
      await runObjectiveTrigger({ act: "give", objectiveRef: o.objective }, { scene: canvas?.scene?.name ?? scene.title, confirm: false, quiet: true }).catch((err) =>
        console.error(`Blank Inheritance | Could not give "${o.objective}" with its handout:`, err)
      );
    }
    this.render();
  }

  /**
   * An objective chip: give, tick, reveal, strike out or close, at the moment it happens. Giving puts it on every
   * player's screen, so it arms first; closing asks for the Record's paragraph (objectives-runner.mjs).
   */
  static async #onObjectiveAct(event, target) {
    const { scene } = await this.#current();
    const index = Number(target.dataset.index);
    const o = scene?.objectives?.[index];
    if (!o) return;
    if (o.act === "give" && !this.#arm(`objective:${index}`)) return;
    const changed = await runObjectiveTrigger({ act: o.act, objectiveRef: o.objective, partRef: o.part }, { scene: canvas?.scene?.name ?? scene.title, confirm: false });
    if (changed) await recordLogEntry({ text: `Objective: ${o.act} ${o.objective}${o.part ? `/${o.part}` : ""}.`, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `book:${scene.id}` }).catch(() => {});
    this.render();
  }

  static async #onFight(event, target) {
    const { scene, lever } = await this.#lever(target);
    if (!lever?.encounter || !this.#arm(`lever:${lever.id}`)) return;
    const encounter = await fetchModuleJson(`data/campaign/encounters/${lever.encounter}.json`).catch(() => null);
    if (!encounter) return ui.notifications.warn(`The encounter ${lever.encounter} could not be found.`);
    await setUpFight(encounter, { briefId: scene.backdrop, beatId: lever.id, clockAuto: clockOf(bookState(), scene.id, lever.id).auto !== false });
    // A stage cue on the fight's card fires with it: the nest wakes on the stage as the combat starts.
    for (const cue of (scene.stage ?? []).filter((c) => c.lever === lever.id)) fireStageCue(scene, cue, lever.id);
    this.render();
  }

  /** A stage cue, pressed: the Stagecraft stage calls on whoever it names and plays its blocking (stagecraft-bridge.mjs). */
  /**
   * The page's rooms keys (design/stagecraft/rooms.md §8.3), each the rooms desk's own function (foundry/rooms/table.mjs):
   * Show the rooms, Back to the stage, Where do you go?, Go, We're here, Play this room, Back to the plan, Search again,
   * Found in time, Reveal, and Forget this place (what the six found here, kept between visits).
   */
  static async #onRooms(event, target) {
    const key = target.dataset.key;
    const table = await import("./rooms/table.mjs");
    const { landing, token, result, thing, place } = target.dataset;
    if (key === "show") await table.showRooms();
    else if (key === "back") await table.backToStage();
    else if (key === "round") await table.openRound();
    else if (key === "go") await table.go();
    else if (key === "here") await table.weAreHere(landing);
    else if (key === "play") await table.playRoom(landing);
    else if (key === "plan") await table.backToPlan();
    else if (key === "again") await table.lookAgain(token);
    else if (key === "intime") await table.foundNow(landing);
    else if (key === "reveal") await table.revealFind(result, thing);
    else if (key === "forget") {
      const { forgetKnownPlace } = await import("./rooms/places.mjs");
      await forgetKnownPlace(place);
      ui.notifications.info(game.i18n.format("BLANKINHERITANCE.Rooms.Forgotten", { place }));
    }
    refreshBook();
  }

  /**
   * Preview, from the scene list: the page opens here to read, in whatever episode it is, and the table stays where it is
   * (C159: "two small square buttons ... one for previewing the scene and one for activating it").
   */
  static async #onPreviewScene(event, target) {
    if (this.#blockedByEdit()) return;
    const { sceneId, episodeId } = target.dataset;
    if (!sceneId) return;
    this.#tab = "open";
    this.#readOut = null;
    this.#focus = null;
    await updateBook((s) => setReading(episodeId ? setEpisode(s, episodeId) : s, sceneId));
  }

  /** Activate, from the scene list: the table goes to that page, by Go live's own way. One-way: it arms on the first press. */
  static async #onActivateScene(event, target) {
    if (this.#blockedByEdit() || this.#moving) return;
    const { sceneId, episodeId } = target.dataset;
    if (!sceneId || !this.#arm(`activate:${sceneId}`)) return;
    const book = await loadEpisode(episodeId);
    const scene = book?.scenes?.find((s) => s.id === sceneId);
    if (!scene) return;
    this.#tab = "open";
    await updateBook((s) => setReading(episodeId ? setEpisode(s, episodeId) : s, sceneId));
    this.#moving = scene.title;
    this.render();
    try {
      await goLiveTo(scene);
    } catch (err) {
      console.error("Blank Inheritance | The Book could not move the table:", err);
      ui.notifications.warn("The Book could not move the table to that scene. It is open here to read.");
    } finally {
      this.#moving = null;
    }
    this.render();
  }

  /** Back to the live page's scene, on this screen only: the table never moved (C158). */
  static async #onBackToScene() {
    const { scene } = await this.#current();
    const target = backdropScene(scene?.backdrop);
    if (!target) return ui.notifications.warn("This page has no scene of its own to go back to.");
    await target.view();
    this.render();
  }

  static async #onStageCue(event, target) {
    const { scene } = await this.#current();
    const cue = scene?.stage?.[Number(target.dataset.index)];
    if (cue) fireStageCue(scene, cue, cue.lever);
  }

  /** The clock on a card, one step by hand (the round's own rise is the updateCombat hook's). */
  static async #onClockNudge(event, target) {
    const { scene, lever, state } = await this.#lever(target);
    if (!lever?.clock) return;
    const subsystem = (await subsystemsFor(scene))[lever.clock];
    const before = leverClock(scene, lever, state, subsystem);
    const delta = Math.sign(Number(target.dataset.delta) || 0);
    if (!before || !delta || (delta > 0 && !before.canRaise) || (delta < 0 && !before.canLower)) return;
    const next = await updateBook((s) => nudgeClock(s, scene.id, lever.id, before.poolId, delta));
    const after = leverClock(scene, lever, next, subsystem);
    await recordLogEntry({ text: `${after.name}: ${before.current} → ${after.current}.`, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `clock::${before.poolId}` }).catch(() => {});
  }

  /** Whether the clock rises by itself as the fight's rounds end; shown on the card, so nothing is hidden. */
  static async #onClockAuto(event, target) {
    const { scene, lever, state } = await this.#lever(target);
    if (!lever?.clock) return;
    const auto = !(clockOf(state, scene.id, lever.id).auto !== false);
    await updateBook((s) => setClockAuto(s, scene.id, lever.id, auto));
    for (const combat of game.combats?.filter((c) => c.getFlag(MODULE_ID, "fight")?.beatId === lever.id && c.getFlag(MODULE_ID, "fight")?.briefId === scene.backdrop) ?? []) {
      await combat.setFlag(MODULE_ID, "fight", { ...combat.getFlag(MODULE_ID, "fight"), clockAuto: auto });
    }
  }

  /** A lever's GM tool, by name: an unknown name opens nothing (the build refuses it first). */
  static async #onTool(event, target) {
    const { lever } = await this.#lever(target);
    if (lever?.tool === "equipment-locker") {
      const { openEquipmentPanel } = await import("./equipment-panel.mjs");
      openEquipmentPanel();
    } else if (lever?.tool === "record-of-the-six") {
      // GM-only: a page per recruit to write the Induction's answers on, read again by later pages (bi-a67.22).
      const { openRecordOfSix } = await import("./record-of-six.mjs");
      await openRecordOfSix();
    }
  }

  /* ---------------------------------------------------------------- people */

  static async #onStage(event, target) {
    const { book } = await this.#current();
    const person = castIndex(book)[target.dataset.personId];
    const scene = canvas?.scene;
    if (!person || !scene) return ui.notifications.warn("There is no scene on the canvas to put them on.");
    const member = { id: person.npc ?? person.id, npcRef: person.npc ?? person.id, label: person.name, called: person.called, portrait: person.portrait };
    await summonToStage(scene, summonDescriptorFor(member, arrivalFor(bookState(), person)));
    await updateBook((s) => markMet(s, person.id, Date.now()));
  }

  static async #onAttitude(event, target) {
    const { scene, book } = await this.#current();
    const person = castIndex(book)[target.dataset.personId];
    // `from`: where they stood before, their cast start when the ledger has never moved them (design/npc-agent.md, Attitudes)
    await updateBook((s) => setAttitude(s, target.dataset.personId, target.dataset.step, { at: Date.now(), scene: scene?.id, name: person?.name ?? target.dataset.personId, why: "the GM's call", by: "gm", from: person?.start ?? "indifferent" }));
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

  /**
   * Close the scene, two ways (C158, Ingram 28 November 2026: "Two buttons then, one previews the next scene and the other one
   * activates it. Simple."): `data-then="read"` opens the next page for reading and the table stays where it is (review M3);
   * `data-then="live"` takes the table there too, by Go live's own way. Both arm on the first press, as every one-way key does.
   */
  static async #onCloseScene(event, target) {
    const then = target?.dataset?.then === "live" ? "live" : "read";
    if (!this.#arm(`close:${then}`)) return;
    const { scene, book, state } = await this.#current();
    if (!scene) return;
    const stamp = state.landings[scene.id];
    await updateBook((s) => closeScene(s, scene, { at: Date.now(), cast: castIndex(book) }));
    const landing = stamp && !stamp.custom ? scene.landings.find((l) => l.id === stamp.id) : null;
    const told = landing?.told ?? (stamp?.custom ? null : null);
    if (told) await fileToStory({ ...(await storyPlace(scene)), key: "told", kind: "told", paragraphs: [told] }).catch(() => {});
    await recordLogEntry({ text: `Closed ${scene.title}${stamp?.title ? `: ${stamp.title}` : ""}.`, nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `book:${scene.id}` }).catch(() => {});
    // If this scene was one group's turn after a split on The City, the next group's scene starts (or the muster
    // opens). A scene The City did not send anyone to is left alone: its own departure is a card, pressed by hand.
    const queued = await advanceCityQueue(scene.backdrop);
    // The GM's page moves on, into the next episode when this was its last page (C159: no dead ends); with "live" the
    // table goes too, unless The City is running the party's groups in turn and moves them itself.
    const after = pageAfter(await allBooks(), scene.id, landing?.next ?? null);
    const next = after?.scene ?? null;
    if (next) {
      this.#tab = "open";
      await updateBook((s) => setReading(after.episodeId ? setEpisode(s, after.episodeId) : s, next.id));
      if (then === "live" && !queued && closeTakesTheTable(next)) {
        this.#moving = next.title;
        this.render();
        try {
          await goLiveTo(next);
        } catch (err) {
          console.error("Blank Inheritance | The Book could not move the table on:", err);
          ui.notifications.warn(`The scene is closed, but the table could not be moved to ${next.title}. Press Go live there.`);
        } finally {
          this.#moving = null;
        }
      }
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

  /* ---------------------------------------------------------------- a scene made at the table */

  /** What the sheet draws: the choices it offers and what has been typed so far. */
  async #improvContext() {
    const s = this.#improvising;
    if (!s) return null;
    const places = await placeChoices().catch(() => []);
    const cast = [];
    const seen = new Set();
    for (const ep of (await loadIndex()).episodes ?? []) {
      if (ep.id === IMPROV_EPISODE) continue;
      for (const p of (await loadEpisode(ep.id))?.cast ?? []) if (!seen.has(p.id)) { seen.add(p.id); cast.push({ id: p.id, name: p.name, on: s.cast.includes(p.id) }); }
    }
    cast.sort((a, b) => a.name.localeCompare(b.name));
    const looks = (game.scenes?.contents ?? [])
      .filter((sc) => sc.getFlag(MODULE_ID, "briefRef") && sc.getFlag(MODULE_ID, "kind") !== "sub")
      .map((sc) => ({ ref: sc.getFlag(MODULE_ID, "briefRef"), name: sc.name, on: sc.getFlag(MODULE_ID, "briefRef") === s.backdrop }))
      .sort((a, b) => a.name.localeCompare(b.name));
    const here = currentPlaceId();
    const hereName = here ? places.find((p) => p.id === here)?.name ?? here : null;
    const shelf = await backdropChoices().catch((err) => { console.warn("Blank Inheritance | The backdrops could not be read:", err); return []; });
    const category = shelf.find((c) => c.id === s.backdropCategory) ?? null;
    return {
      ...s,
      shelf: shelf.map((c) => ({ id: c.id, label: c.label, count: c.items.length, on: c.id === s.backdropCategory })),
      backdrops: category ? category.items.map((b) => ({ ...b, on: b.id === s.backdropId })) : [],
      backdropLabel: s.backdropId ? await backdropLabel(s.backdropId).catch(() => s.backdropId) : null,
      places,
      cast,
      looks,
      hereName,
      families: PLACE_FAMILIES.map((f) => ({ ...f, on: f.id === s.family })),
      skills: SKILLS,
      checks: s.checks.map((c, i) => ({ ...c, n: i + 1, skills: SKILLS.map((k) => ({ name: k, on: k === c.skill })) })),
      whereLater: s.where === "later",
      whereNear: s.where === "near",
      wherePlace: s.where === "place",
      // Typing never redraws the sheet, so the keys stay on while it is being filled; Make it says what is missing.
      canSave: !s.saving
    };
  }

  /** Read the sheet as typed into this.#improvising (typing never re-renders it). */
  #readImprovForm() {
    const s = this.#improvising;
    const root = this.element?.querySelector(".bi-improv");
    if (!s || !root) return s;
    const val = (sel) => root.querySelector(sel)?.value ?? "";
    s.title = val(".bi-improv__title");
    s.where = root.querySelector("input[name=bi-improv-where]:checked")?.value ?? s.where;
    s.family = val(".bi-improv__family") || s.family;
    s.placeName = val(".bi-improv__place");
    s.cast = [...(root.querySelector(".bi-improv__cast")?.selectedOptions ?? [])].map((o) => o.value);
    s.newPeople = val(".bi-improv__people");
    s.read = val(".bi-improv__read");
    s.checks = s.checks.map((c, i) => ({
      skill: val(`.bi-improv__skill[data-n="${i + 1}"]`),
      dc: Number(val(`.bi-improv__dc[data-n="${i + 1}"]`)) || c.dc,
      gets: val(`.bi-improv__gets[data-n="${i + 1}"]`)
    }));
    s.notes = val(".bi-improv__notes");
    s.backdrop = val(".bi-improv__backdrop") || null;
    return s;
  }

  static #onImprovBackdropCat(event, target) {
    const s = this.#readImprovForm();
    if (!s) return;
    s.backdropCategory = s.backdropCategory === target.dataset.category ? null : target.dataset.category;
    this.render();
  }

  static #onImprovBackdrop(event, target) {
    const s = this.#readImprovForm();
    if (!s) return;
    s.backdropId = s.backdropId === target.dataset.backdrop ? null : target.dataset.backdrop;
    this.render();
  }

  /* ---------------------------------------------------------------- someone to bring on (design/improv-kit.md §2) */

  async #peopleContext() {
    const p = this.#people;
    const level = (() => { try { return partyLevel(); } catch { return 1; } })();
    const [archetypes, portraits] = await Promise.all([archetypeChoices().catch(() => []), portraitChoices().catch(() => [])]);
    if (!p.archetype && archetypes.length) p.archetype = archetypes[0].id;
    if (p.level === null) p.level = level;
    const cat = portraits.find((c) => c.id === p.category) ?? portraits[0] ?? null;
    const made = game.actors.filter((a) => a.getFlag(MODULE_ID, "madeAtTheTable") || a.getFlag(MODULE_ID, "fromCompendium")).map((a) => ({ id: a.id, name: a.name, img: a.img, level: a.system?.details?.level?.value ?? null }));
    return {
      ...p,
      make: p.tab === "make",
      compendium: p.tab === "compendium",
      archetypes: archetypes.map((a) => ({ ...a, on: a.id === p.archetype })),
      levels: levelChoices(level).map((l) => ({ ...l, on: l.level === p.level })),
      categories: portraits.map((c) => ({ id: c.id, label: c.label, count: c.items.length, on: c.id === cat?.id })),
      portraits: (cat?.items ?? []).map((i) => ({ ...i, on: i.id === p.portraitId })),
      made: made.reverse()
    };
  }

  #readPeopleForm() {
    const root = this.element?.querySelector(".bi-people");
    if (!root) return this.#people;
    const val = (sel) => root.querySelector(sel)?.value;
    const p = this.#people;
    if (val(".bi-people__name") !== undefined) p.name = val(".bi-people__name");
    if (val(".bi-people__is") !== undefined) p.is = val(".bi-people__is");
    if (val(".bi-people__archetype")) p.archetype = val(".bi-people__archetype");
    if (val(".bi-people__level") !== undefined && val(".bi-people__level") !== "") p.level = Number(val(".bi-people__level"));
    if (val(".bi-people__query") !== undefined) p.query = val(".bi-people__query");
    return p;
  }

  static #onPeopleTab(event, target) {
    this.#readPeopleForm();
    this.#people.tab = target.dataset.tab;
    this.#people.error = null;
    this.render();
  }

  static #onPeoplePortraitCat(event, target) {
    this.#readPeopleForm();
    this.#people.category = target.dataset.category;
    this.render();
  }

  static #onPeoplePortrait(event, target) {
    this.#readPeopleForm();
    this.#people.portraitId = this.#people.portraitId === target.dataset.portrait ? null : target.dataset.portrait;
    this.render();
  }

  async #bring(actor) {
    try {
      await bringOn(actor);
      await recordLogEntry({ text: `Brought on: ${actor.name}.`, nowIso: new Date().toISOString(), scene: game.scenes.active?.name ?? null, subject: "book:people" }).catch(() => {});
      ui.notifications.info(`${actor.name} is on the stage.`);
    } catch (err) {
      console.error("Blank Inheritance | Could not bring someone on:", err);
      this.#people.error = `${actor.name} was made, but could not be put on the stage: ${err?.message ?? err}`;
    }
  }

  static async #onPeopleMake() {
    const p = this.#readPeopleForm();
    if (p.busy) return;
    if (!String(p.name ?? "").trim()) { p.error = "Give them a name."; return this.render(); }
    p.busy = "Making…";
    p.error = null;
    this.render();
    try {
      const actor = await makeSomeone({ name: p.name, is: p.is, archetype: p.archetype, level: p.level, portraitId: p.portraitId });
      await recordLogEntry({ text: `Made at the table: ${actor.name}${p.is ? `, ${p.is}` : ""} (${p.archetype}, level ${p.level}).`, nowIso: new Date().toISOString(), subject: "book:people" }).catch(() => {});
      await this.#bring(actor);
      Object.assign(p, { name: "", is: "", portraitId: null });
    } catch (err) {
      console.error("Blank Inheritance | Could not make someone:", err);
      p.error = `Not made: ${err?.message ?? err}`;
    }
    p.busy = null;
    this.render();
  }

  static async #onPeopleSearch() {
    const p = this.#readPeopleForm();
    p.busy = "Searching…";
    this.render();
    try {
      const level = (() => { try { return partyLevel(); } catch { return 1; } })();
      p.results = (await searchCompendium({ query: p.query, party: level })).map((e) => ({ ...e, traits: (e.traits ?? []).slice(0, 4).join(", ") }));
      p.error = p.results.length ? null : "Nothing in the compendium matches near the party's level.";
    } catch (err) {
      console.error("Blank Inheritance | The compendium could not be searched:", err);
      p.error = `The compendium could not be searched: ${err?.message ?? err}`;
    }
    p.busy = null;
    this.render();
  }

  static async #onPeopleFromCompendium(event, target) {
    const p = this.#readPeopleForm();
    if (p.busy) return;
    p.busy = "Bringing them in…";
    this.render();
    try {
      const actor = await bringFromCompendium(target.dataset.uuid);
      await recordLogEntry({ text: `From the compendium: ${actor.name} (level ${actor.system?.details?.level?.value ?? "?"}).`, nowIso: new Date().toISOString(), subject: "book:people" }).catch(() => {});
      await this.#bring(actor);
    } catch (err) {
      console.error("Blank Inheritance | Could not bring that creature in:", err);
      p.error = `Not brought in: ${err?.message ?? err}`;
    }
    p.busy = null;
    this.render();
  }

  static async #onPeopleBringOn(event, target) {
    const actor = game.actors.get(target.dataset.actorId);
    if (!actor) return;
    await this.#bring(actor);
    this.render();
  }

  /* ---------------------------------------------------------------- trackers (design/improv-kit.md §3) */

  #trackersContext() {
    const list = trackerState().list.map((t) => {
      const v = trackerView(t);
      const fields = t.kind === "chase" ? [["have", "Chase Points"], ["other", "The other side"]] : t.kind === "infiltration" ? [["awareness", "Awareness"], ["edge", "Edge"]] : t.kind === "countdown" ? [["filled", "Time gone"]] : [["points", "Points"]];
      return { ...v, fields: fields.map(([field, label]) => ({ field, label })) };
    });
    return {
      ...this.#trk,
      kinds: Object.entries(TRACKER_KINDS).map(([id, k]) => ({ id, label: k.label, hint: k.hint, from: k.from, on: id === this.#trk.kind })),
      kind: this.#trk.kind,
      isProgress: this.#trk.kind === "progress",
      isInfluence: this.#trk.kind === "influence",
      isChase: this.#trk.kind === "chase",
      isInfiltration: this.#trk.kind === "infiltration",
      isCountdown: this.#trk.kind === "countdown",
      hint: TRACKER_KINDS[this.#trk.kind].hint,
      list,
      any: list.length > 0
    };
  }

  static async #onTrackerAdd(event, target) {
    const root = this.element?.querySelector(".bi-trkform");
    const kind = target.dataset.kind ?? root?.querySelector(".bi-trkform__kind")?.value ?? this.#trk.kind;
    if (target.dataset.kind) { this.#trk.kind = kind; this.#trk.error = null; return this.render(); }
    const val = (sel) => root?.querySelector(sel)?.value ?? "";
    const thresholds = val(".bi-trkform__thresholds").split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const m = line.match(/^(\d+)\s*[:.\-–]?\s*(.*)$/);
      return m ? { at: Number(m[1]), text: m[2] } : null;
    }).filter(Boolean);
    try {
      const t = makeTracker(kind, {
        name: val(".bi-trkform__name"), size: val(".bi-trkform__size") || undefined, goal: val(".bi-trkform__goal") || undefined,
        thresholds: thresholds.length ? thresholds : undefined, person: val(".bi-trkform__name"),
        count: val(".bi-trkform__count") || undefined, need: val(".bi-trkform__need") || undefined, lead: val(".bi-trkform__lead") || undefined,
        max: val(".bi-trkform__max") || undefined, length: val(".bi-trkform__length") || undefined, unit: val(".bi-trkform__unit") || undefined, then: val(".bi-trkform__then") || undefined
      }, { id: foundry.utils.randomID(8), at: new Date().toISOString() });
      await updateTrackers((s) => addTracker(s, t));
      await recordLogEntry({ text: `Tracker: ${trackerView(t).label} · ${t.name}.`, nowIso: new Date().toISOString(), subject: "book:trackers" }).catch(() => {});
      this.#trk.error = null;
    } catch (err) {
      this.#trk.error = err?.message ?? String(err);
    }
    this.render();
  }

  static async #onTrackerNudge(event, target) {
    const { id, field, delta } = target.dataset;
    await updateTrackers((s) => updateTracker(s, id, (t) => nudgeTracker(t, field, Number(delta))));
    this.render();
  }

  static async #onTrackerEnd(event, target) {
    const t = trackerState().list.find((x) => x.id === target.dataset.id);
    if (!t) return;
    await updateTrackers((s) => updateTracker(s, t.id, (x) => endTracker(x, !x.ended)));
    if (!t.ended) await recordLogEntry({ text: `Tracker ended: ${t.name} (${trackerView(t).line}).`, nowIso: new Date().toISOString(), subject: "book:trackers" }).catch(() => {});
    this.render();
  }

  static async #onTrackerRemove(event, target) {
    if (!this.#arm(`trkRemove:${target.dataset.id}`)) return this.render();
    await updateTrackers((s) => removeTracker(s, target.dataset.id));
    this.render();
  }

  async #refreshImprov({ skip }) {
    const s = this.#readImprovForm();
    if (!s) return;
    s.skip = skip;
    s.suggestion = null;
    s.finding = null;
    if (s.where === "near") {
      if (!currentPlaceId()) s.finding = "The table's scene has no place on the map, so there is nothing to search round. Pick a place, or decide later.";
      else {
        s.finding = "Looking…";
        this.render();
        try {
          s.suggestion = await suggestBuilding(s.family, { skip });
          s.finding = s.suggestion ? null : skip ? "No more of that kind within 600 m." : "None of that kind within 600 m. Try another kind, or decide later.";
        } catch (err) {
          console.error("Blank Inheritance | The Book could not search the map:", err);
          s.finding = "The map's buildings could not be read. Pick a place, or decide later.";
        }
      }
    }
    this.render();
  }

  static async #onImprovise() {
    if (this.#improvising) return GMBook.#onImprovCancel.call(this);
    if (this.#blockedByEdit()) return;
    this.#drawer = null;
    this.#readOut = null;
    const dc = (() => { try { return standardDc(); } catch { return 15; } })();
    this.#improvising = {
      // D121: an improvised scene needs no place on the map. The finder stays for Claude's own tool (design/map-finder.md).
      title: "", where: "later", family: "food", backdropCategory: null, backdropId: null, placeName: "", cast: [], newPeople: "", read: "",
      checks: [0, 1, 2].map(() => ({ skill: "", dc, gets: "" })), notes: "", backdrop: null,
      suggestion: null, skip: 0, finding: null, saving: false, error: null, focused: false
    };
    if (this.#improvising.where === "near") return this.#refreshImprov({ skip: 0 });
    this.render();
  }

  static async #onImprovAnother() {
    if (!this.#improvising) return;
    await this.#refreshImprov({ skip: (this.#improvising.skip ?? 0) + 1 });
  }

  static #onImprovCancel() {
    this.#improvising = null;
    this.render();
  }

  static async #onImprovSave(event, target) {
    const s = this.#readImprovForm();
    if (!s || s.saving) return;
    if (!s.title.trim()) { s.error = "Give it a title."; return this.render(); }
    if (s.where === "near" && !s.suggestion) { s.error = "No building was found near here: pick a place the story has, or decide later."; return this.render(); }
    const places = await placeChoices().catch(() => []);
    let place = { kind: "later" };
    if (s.where === "near" && s.suggestion) place = s.suggestion;
    else if (s.where === "place") {
      const name = s.placeName.trim().toLowerCase();
      const hit = places.find((p) => p.name.toLowerCase() === name || p.id === name);
      if (!hit) { s.error = s.placeName.trim() ? `No place is called "${s.placeName.trim()}". Pick one from the list, or decide later.` : "Pick a place from the list, or decide later."; return this.render(); }
      place = { kind: "location", id: hit.id, name: hit.name };
    }
    const newPeople = s.newPeople.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const [name, ...rest] = line.split(/\s*[:,–-]\s+/);
      return { name: name.trim(), is: rest.join(", ").trim() };
    });
    s.saving = true;
    s.error = null;
    this.render();
    try {
      const record = await saveImprovSheet({ title: s.title, place, cast: s.cast, newPeople, read: s.read, checks: s.checks, notes: s.notes, backdrop: s.backdropId ? null : s.backdrop, backdropId: s.backdropId ?? null });
      // A backdrop from the library becomes a scene of its own, a Stagecraft stage found by this page (design/improv-kit.md §1).
      if (record.backdropId) await makeBackdropScene({ pageId: record.sceneId, title: record.title, backdropId: record.backdropId });
      improvCache = null;
      await recordLogEntry({ text: improvLogLine(record), nowIso: new Date().toISOString(), scene: canvas?.scene?.name ?? null, subject: `book:${record.sceneId}` }).catch(() => {});
      this.#improvising = null;
      this.#tab = "open";
      await updateBook((st) => setReading(setEpisode(st, IMPROV_EPISODE), record.sceneId));
      ui.notifications.info(`Made: ${record.title}. It is in the Book under Made at the table.`);
      if (target?.dataset?.live === "yes") {
        const scene = (await loadEpisode(IMPROV_EPISODE))?.scenes?.find((x) => x.id === record.sceneId);
        if (scene) await goLiveTo(scene);
      }
    } catch (err) {
      console.error("Blank Inheritance | The Book could not keep the new scene:", err);
      s.saving = false;
      s.error = `Not kept: ${err?.message ?? err}. What you typed is still here; try again.`;
    }
    this.render();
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
      if (book.episode.id === IMPROV_EPISODE) await saveImprovText({ scene, text });
      else await saveBookEdit({ scene, episode: book.episode.id, text });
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

  /** The Codex (design/linked-story.md): at a person's page when the key is on a person, at the top from the footer. */
  static #onCodex(event, target) {
    const castId = target?.dataset?.personId || null;
    openCodex(castId ? { castId } : {});
  }

  /* ---------------------------------------------------------------- a haunt (book-haunts.mjs) */

  async #haunt() {
    const { scene, state, book } = await this.#current();
    return scene?.kind === "haunt" ? { page: scene, state, book } : {};
  }

  static async #onHauntDraw() {
    const { page, state } = await this.#haunt();
    if (!page) return;
    const event = await drawHauntEvent(page, state);
    if (!event) ui.notifications.info("The deck is empty: every event here has been played or is on the table.");
    this.#tab = "play";
    this.render();
  }

  static async #onHauntPlayed(event, target) {
    const { page } = await this.#haunt();
    if (page) await playedHauntEvent(page, target.dataset.eventId);
  }

  static async #onHauntPutBack(event, target) {
    const { page } = await this.#haunt();
    if (page) await putBackHauntEvent(page, target.dataset.eventId);
  }

  static async #onHauntResult(event, target) {
    const { page, state } = await this.#haunt();
    if (!page) return;
    const step = await hauntEventResult(page, state, target.dataset.eventId, target.dataset.degree);
    if (step) await updateBook(step);
  }

  static async #onHauntMove(event, target) {
    const { page, state } = await this.#haunt();
    if (!page) return;
    const step = await hauntEventMove(page, state, target.dataset.eventId);
    if (step) await updateBook(step);
  }

  static async #onHauntRoll(event, target) {
    const { page } = await this.#haunt();
    if (!page) return;
    wrapCheckConsole();
    await hauntEventRoll(page, target.dataset.eventId);
    this.render();
  }

  static async #onRegularShift(event, target) {
    const { page } = await this.#haunt();
    if (page) await shiftHauntRegular(page, target.dataset.regularId, Number(target.dataset.change));
  }

  static async #onRegularStage(event, target) {
    const { page } = await this.#haunt();
    const r = page?.regulars?.find((x) => x.id === target.dataset.regularId);
    const scene = canvas?.scene;
    if (!r || !scene) return ui.notifications.warn("There is no scene on the canvas to put them on.");
    await summonToStage(scene, summonDescriptorFor({ id: r.npc ?? r.id, npcRef: r.npc ?? r.id, label: r.name }, arrivalFor(bookState(), { id: r.npc ?? r.id })));
    await updateBook((s) => markMet(s, r.npc ?? r.id, Date.now()));
  }

  static async #onHauntUpgrade(event, target) {
    const { page } = await this.#haunt();
    if (page) await toggleHauntUpgrade(page, target.dataset.id);
  }

  static async #onHauntSetback(event, target) {
    const { page } = await this.#haunt();
    if (page) await toggleHauntSetback(page, target.dataset.id);
  }

  static async #onRumourSet(event, target) {
    const { page } = await this.#haunt();
    if (page) await chooseHauntRumourSet(page, target.dataset.setId);
  }

  static async #onRumourDeal(event, target) {
    const { page, state } = await this.#haunt();
    if (!page) return;
    const step = await dealHauntRumours(page, state, target.dataset.degree, null);
    if (step) await updateBook(step);
  }

  static async #onRumourRoll() {
    const { page } = await this.#haunt();
    if (!page) return;
    wrapCheckConsole();
    await rumourRoll(page);
    this.render();
  }

  /** The night's rest heals the characters it covers: one-way, so it arms first. */
  static async #onHauntRest() {
    if (!this.#arm("hauntRest")) return;
    const { page, state } = await this.#haunt();
    if (!page) return;
    const step = await applyHauntRest(page, state);
    if (step) await updateBook(step);
    else ui.notifications.info("Tonight's rest has already been applied.");
  }

  /** The night is over: one-way, so it arms first. The City then moves the next group on, if the party split. */
  static async #onCloseNight() {
    if (!this.#arm("closeNight")) return;
    const { page, state } = await this.#haunt();
    if (!page) return;
    const { step, moved } = await closeHauntNight(page, state);
    await updateBook(step);
    ui.notifications.info(moved ? `${page.title} is over. The City is taking the next group to theirs.` : `${page.title} is over. When the table is ready, open the morning and go live.`);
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

/**
 * A page's rooms for the Play tab: the page's own (core/book/rooms-view.mjs), with the rooms desk's live half while
 * this page's building is up, each result in the GM's words (foundry/rooms/results.mjs).
 */
async function roomsContext(page) {
  const [{ deskNow, onRoomsChanged }, { currentLive }, { resultView, showsNow }] = await Promise.all([import("./rooms/table.mjs"), import("./rooms/live.mjs"), import("./rooms/results.mjs")]);
  if (!roomsListening) {
    roomsListening = true;
    onRoomsChanged(() => refreshBook());
  }
  const desk = await deskNow().catch(() => ({ up: false, mode: false }));
  const live = currentLive();
  const view = roomsPageView(page, desk, { placeUp: !!live && live.planId === page.rooms.place });
  for (const room of view.rooms) for (const l of room.landings) l.results = (l.results ?? []).filter((r) => showsNow(r, view.roundNo)).map(resultView);
  view.cues = (page.stage ?? []).map((c, index) => ({ ...c, index })).filter((c) => c.room);
  for (const room of view.rooms) room.cues = view.cues.filter((c) => c.room === room.id);
  return view;
}
let roomsListening = false;

export function refreshBook() {
  if (active?.rendered) active.render();
  return active;
}

export function toggleBook() {
  const book = active ?? mountBook();
  book?.setOpen(!book.isOpen);
  return book;
}

/**
 * Change the table's scene through the Book, as its Go live does: the page that scene belongs to goes live, through black
 * on every screen, with the journey and the goers' pawns. For the GM's other doors to a scene (the palette's Cut to, the
 * Director's Panel). The UI/UX audit of 2026-11-29 (§2.5, §2.6; her go the same day): three ways changed the table's scene and two closed
 * one, and only the Book's did the whole of it. Returns false, doing nothing, for a scene no page owns (a battlemap of her own, the landing):
 * the caller cuts to it as before.
 */
export async function cutToThroughBook(doc) {
  if (!game.user?.isGM || !doc) return false;
  const found = await pageForScene(doc);
  if (!found) return false;
  await updateBook((s) => setReading(setEpisode(s, found.episodeId), found.scene.id));
  await goLiveTo(found.scene);
  return true;
}

/**
 * Close the scene through the Book: the Book opens on the live page's Outro, where its landing is stamped and Close files
 * it into the Story So Far and moves the Book on. For the GM's other doors to a close (the palette, the console's hub, the
 * Director's Panel). The UI/UX audit of 2026-11-29 (§2.5, §2.6; her go the same day): three ways changed the table's scene and two closed
 * one, and only the Book's did the whole of it. Returns false when no page is live: the caller opens its own close, as before.
 */
export async function closeThroughBook() {
  if (!game.user?.isGM) return false;
  const live = bookState().live;
  if (!live) return false;
  const found = (await allScenes()).find(({ scene }) => scene.id === live);
  if (!found) return false;
  const book = await openBook(found.episodeId, found.scene.id);
  book?.showPart("land");
  return true;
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

/**
 * The episode the table is in, as the rest of the module names it (data/episodes/<ref>.json): the objectives board, the
 * opening titles and the Palette ask this now that the Scene Runner is retired (it kept the same in `runnerEpisode`).
 */
export async function currentEpisodeRef() {
  return (await loadEpisode(bookState().story ?? (await loadIndex()).episodes?.[0]?.id))?.episode?.ref ?? null;
}

/** The scene brief whose Foundry scene the table is on, by the Book's live scene (what `runnerBrief` used to hold). */
export async function currentBriefRef() {
  const live = bookState().live;
  return live ? (await allScenes()).find(({ scene }) => scene.id === live)?.scene?.backdrop ?? null : null;
}

/** Open the Book on the page whose backdrop is this scene brief (the admin panel's jump, a cue by brief), if there is one. */
export async function openBookOnBrief(briefRef) {
  const found = (await allScenes()).find(({ scene }) => scene.backdrop === briefRef);
  if (!found) return null;
  return openBook(found.episodeId, found.scene.id);
}

/** Open the Book on the first page of the Book episode an episode file belongs to (the opening titles' episode). */
export async function openBookOnEpisodeRef(ref, briefRef = null) {
  if (briefRef && (await openBookOnBrief(briefRef))) return getBook();
  for (const ep of (await loadIndex()).episodes ?? []) {
    const book = await loadEpisode(ep.id);
    if (book?.episode?.ref === ref) return openBook(ep.id, book.scenes?.[0]?.id ?? null);
  }
  return null;
}
