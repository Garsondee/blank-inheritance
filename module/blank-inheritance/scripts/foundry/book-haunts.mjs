/**
 * The GM Book at a haunt: the Foundry half of core/book/haunt.mjs (design/gm-book.md §13, bd bi-jrj).
 *
 * A haunt page runs on the haunt engine the Scene Runner used (foundry/runner-rest-deck.mjs: the deck, the place's
 * attitudes, the factions, the rumour mill, the rest), so what the table did at a place before the Book carries on.
 * What belongs to tonight only (a result pressed, the rest applied, rumours dealt) is kept in the Book's run state and
 * cleared when the night closes. GM-only, like the rest of the Book.
 */

import { ATTITUDES } from "../core/book/parse.mjs";
import { DEGREE_TO_ENGINE, hauntBrief, restTonight, rollSpec } from "../core/book/haunt.mjs";
import { closeVisit, hauntVisit, recordDeal, recordRest, setEventMoved, setEventResult } from "../core/book/state.mjs";
import { conditionOf, eventShifts } from "../core/haunt-regulars.mjs";
import {
  applyRest,
  chooseRumourSet,
  dealRumoursFor,
  drawFor,
  hauntStores,
  putBackFor,
  restContext,
  shiftRegularFor,
  toggleSetbackFor,
  toggleUpgradeFor,
  witnessFor
} from "./runner-rest-deck.mjs";
import { FALLBACK_SKILL_SLUGS, PERCEPTION_SLUG } from "../core/skills.mjs";
import { openCheckConsole, standardDc } from "./check-console.mjs";
import { fetchModuleJson } from "./io.mjs";
import { recordLogEntry } from "./session-log.mjs";

const DEGREE_LABEL = { crit: "critical success", success: "success", fail: "failure", critfail: "critical failure" };

/** Which episode's rumours and events apply: the one the table was last live in; none before any (the old "c1e1" default left with the old plot, D154). */
export const hauntEpisode = (state) => state.story ?? null;

/** What the haunt engine has stored, plus tonight's visit and whose rest it is: the input of core/book/haunt.mjs#hauntView. */
export function hauntContext(page, state) {
  const brief = hauntBrief(page);
  let restWho = [];
  try {
    restWho = restContext(brief)?.who ?? [];
  } catch {}
  return { ...hauntStores(brief), visit: hauntVisit(state, page.id), restWho, episodeId: hauntEpisode(state) };
}

const step = (attitude) => ATTITUDES.indexOf(attitude);

/** Move the regulars an outcome names, and say exactly how far each really moved (an attitude stops at either end). */
async function applyShifts(brief, shifts, why) {
  const applied = [];
  for (const s of shifts) {
    const entry = await shiftRegularFor(brief, s.regular, s.change, why);
    const moved = entry ? step(entry.to) - step(entry.from) : 0;
    if (moved) applied.push({ regular: s.regular, change: moved });
  }
  return applied;
}

const takeBack = (brief, applied, why) => applyShifts(brief, applied.map((s) => ({ regular: s.regular, change: -s.change })), why);

export async function drawHauntEvent(page, state) {
  return drawFor(hauntBrief(page), hauntEpisode(state));
}

export async function playedHauntEvent(page, eventId) {
  return witnessFor(hauntBrief(page), eventId);
}

export async function putBackHauntEvent(page, eventId) {
  return putBackFor(hauntBrief(page), eventId);
}

/**
 * Record an event's result tonight and move whoever that result moves. Pressing the same result again takes it back;
 * pressing another replaces it, taking the first one's changes back first. Returns the Book state step to write.
 */
export async function hauntEventResult(page, state, eventId, degree) {
  const brief = hauntBrief(page);
  const event = page.events.find((e) => e.id === eventId);
  if (!event || !DEGREE_TO_ENGINE[degree]) return null;
  const had = hauntVisit(state, page.id).results[eventId] ?? null;
  if (had) await takeBack(brief, had.shifts ?? [], `${event.title}: result taken back`);
  if (had?.degree === degree) return (s) => setEventResult(s, page.id, eventId, null);
  const shifts = eventShifts(brief.events.find((e) => e.id === eventId), brief).filter((s) => s.when === DEGREE_TO_ENGINE[degree]);
  const applied = await applyShifts(brief, shifts, `${event.title}: ${DEGREE_LABEL[degree]}`);
  await recordLogEntry({ text: `${page.title}: ${event.title}, ${DEGREE_LABEL[degree]}.`, nowIso: new Date().toISOString(), subject: `book:${page.id}/${eventId}` }).catch(() => {});
  return (s) => setEventResult(s, page.id, eventId, { degree, shifts: applied });
}

/** An event's "whatever happens" change: press when it lands, press again to take it back. */
export async function hauntEventMove(page, state, eventId) {
  const brief = hauntBrief(page);
  const event = page.events.find((e) => e.id === eventId);
  if (!event) return null;
  const had = hauntVisit(state, page.id).moved[eventId] ?? null;
  if (had) {
    await takeBack(brief, had, `${event.title}: taken back`);
    return (s) => setEventMoved(s, page.id, eventId, null);
  }
  const shifts = eventShifts(brief.events.find((e) => e.id === eventId), brief).filter((s) => s.when === "any");
  const applied = await applyShifts(brief, shifts, event.title);
  return (s) => setEventMoved(s, page.id, eventId, applied);
}

/** Open the check console for an event's roll, with the skills its words name, at the party's level DC (and any +). */
export async function hauntEventRoll(page, eventId) {
  const event = page.events.find((e) => e.id === eventId);
  const spec = rollSpec(event?.roll);
  if (!spec) return null;
  return openCheckConsole({
    briefId: `book:${page.id}`,
    key: eventId,
    source: { kind: "book-haunt", sceneId: page.id, eventId },
    skills: spec.ways.length ? spec.ways : [...FALLBACK_SKILL_SLUGS, PERCEPTION_SLUG],
    dc: standardDc() + spec.plus,
    blind: false
  });
}

export async function shiftHauntRegular(page, regularId, change) {
  return shiftRegularFor(hauntBrief(page), regularId, change, "the GM's call");
}

export const toggleHauntUpgrade = (page, id) => toggleUpgradeFor(hauntBrief(page), id);
export const toggleHauntSetback = (page, id) => toggleSetbackFor(hauntBrief(page), id);
export const chooseHauntRumourSet = (page, setId) => chooseRumourSet(hauntBrief(page), setId);

/** Deal one player's three rumours for a result, and keep them on tonight's page. */
export async function dealHauntRumours(page, state, degree, who = null) {
  const statements = await dealRumoursFor(hauntBrief(page), DEGREE_TO_ENGINE[degree], hauntEpisode(state));
  if (!statements) return null;
  return (s) => recordDeal(s, page.id, { who, degree, statements: statements.map(({ key, text, isTrue, plot, hint }) => ({ key, text, isTrue, plot, hint })) });
}

/** Roll the rumour mill in secret for whoever is here: any skill they can justify, at the party's level DC. */
export async function rumourRoll(page) {
  return openCheckConsole({
    briefId: `book:${page.id}`,
    key: "rumours",
    source: { kind: "book-rumour", sceneId: page.id },
    skills: [...FALLBACK_SKILL_SLUGS],
    dc: standardDc(),
    blind: true
  });
}

/** Tonight's rest, as it applies with tonight's upgrades and setbacks: heal whoever it covers, once. */
export async function applyHauntRest(page, state) {
  const brief = hauntBrief(page);
  if (hauntVisit(state, page.id).rest) return null;
  const tonight = restTonight(page, conditionOf(brief, hauntStores(brief).placeState));
  if (!tonight) return null;
  const results = await applyRest({ ...brief, rest: { hp: tonight.hp, buff: tonight.buff } });
  return (s) => recordRest(s, page.id, results, Date.now(), page.title);
}

/**
 * The night is over. Events the table played (a result was pressed) never come back; anything else still on the table
 * goes back in the deck, unseen. Then The City moves on: the next group's night if the party split, else nothing (the
 * GM goes live on the morning when ready). Returns { step, next } where `next` says whether The City moved the table.
 */
export async function closeHauntNight(page, state) {
  const brief = hauntBrief(page);
  const visit = hauntVisit(state, page.id);
  const onTable = hauntStores(brief).deckState.drawn;
  for (const id of onTable) {
    if (visit.results[id] || visit.moved[id]) await witnessFor(brief, id);
    else await putBackFor(brief, id);
  }
  await recordLogEntry({ text: `${page.title}: the night is over.`, nowIso: new Date().toISOString(), subject: `book:${page.id}` }).catch(() => {});
  let moved = false;
  try {
    const { onCitySceneClosed } = await import("./city-state.mjs");
    const dataBrief = await fetchModuleJson(`data/campaign/scene-briefs/${page.backdrop ?? page.id}.json`).catch(() => null);
    moved = await onCitySceneClosed(page.backdrop ?? page.id, dataBrief);
  } catch (err) {
    console.error("Blank Inheritance | The City could not take the night's close:", err);
  }
  return { step: (s) => closeVisit(s, page.id, { at: Date.now(), title: page.title }), moved };
}
