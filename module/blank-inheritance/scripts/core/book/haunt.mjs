/**
 * A haunt in the GM Book: a parsed haunt page (core/book/parse.mjs#parseHaunt) as the haunt engine reads it, and as the
 * Book shows it.
 *
 * The engine is the one the Scene Runner used since D050 to D052 (core/event-deck.mjs, core/haunt-regulars.mjs,
 * core/rumours.mjs, core/rest.mjs, and foundry/runner-rest-deck.mjs for the settings they live in). `hauntBrief` builds
 * the brief-shaped object those functions have always taken, with the same ids, so a deck's played events, a place's
 * attitudes and a faction's grudge carry on exactly where they were. `hauntView` is everything the page shows, decided
 * here so the Foundry half only reads the settings and renders. Pure: no Foundry, no DOM.
 */

import { ATTITUDES } from "./parse.mjs";
import { deckView, normalizeDeckState } from "../event-deck.mjs";
import { conditionOf, eventShifts, normalizePlaceState, regularsView } from "../haunt-regulars.mjs";
import { setsFor } from "../rumours.mjs";
import { REST_GRADES as ENGINE_GRADES } from "../rest.mjs";

const TO_ENGINE = Object.freeze({ crit: "criticalSuccess", success: "success", fail: "failure", critfail: "criticalFailure" });
const FROM_ENGINE = Object.freeze(Object.fromEntries(Object.entries(TO_ENGINE).map(([k, v]) => [v, k])));
const DEGREE_LABEL = Object.freeze({ crit: "Critical success", success: "Success", fail: "Failure", critfail: "Critical failure" });
const ATTITUDE_LABEL = Object.freeze({ hostile: "Hostile", unfriendly: "Unfriendly", indifferent: "Indifferent", friendly: "Friendly", helpful: "Helpful" });
export const EVENT_STYLE = Object.freeze({
  roll: { label: "Roll", icon: "fa-dice-d20" },
  buff: { label: "Buff", icon: "fa-star" },
  roleplay: { label: "Talk", icon: "fa-comments" },
  dilemma: { label: "Dilemma", icon: "fa-scale-balanced" },
  informant: { label: "Informant", icon: "fa-ear-listen" },
  plot: { label: "More than it seems", icon: "fa-eye" },
  danger: { label: "Danger", icon: "fa-triangle-exclamation" }
});
export const REST_LABEL = Object.freeze({ quarter: "A quarter of max HP", half: "Half of max HP", "three-quarters": "Three quarters of max HP", full: "All their HP" });

/* ------------------------------------------------------------------ the engine's shape */

/** A page's event as the engine has always stored one. */
function engineEvent(event) {
  const outcomes = {};
  const shifts = [];
  for (const [degree, outcome] of Object.entries(event.outcomes ?? {})) {
    if (outcome.text) outcomes[TO_ENGINE[degree]] = outcome.text;
    for (const e of outcome.effects) shifts.push({ regular: e.person, change: e.steps, when: TO_ENGINE[degree] });
  }
  for (const e of event.moves?.effects ?? []) shifts.push({ regular: e.person, change: e.steps, when: "any" });
  const out = { id: event.id, kind: event.kind, title: event.title, text: event.text ?? "" };
  if (event.ask) out.prompt = event.ask;
  if (event.roll) out.check = event.roll;
  if (Object.keys(outcomes).length) out.outcomes = outcomes;
  if (shifts.length) out.shifts = shifts;
  if (event.note) out.note = event.note;
  if (event.fight) out.fight = { ...event.fight };
  if (event.episodes?.length) out.episodes = [...event.episodes];
  return out;
}

/** A regular as the engine reads a cast member: the brief block holds attitude, the lines by attitude, faction and doors. */
function engineCast(r) {
  const brief = {
    attitude: r.start,
    byAttitude: { ...r.byAttitude },
    faction: r.faction ?? null,
    doors: r.doors.map((d) => ({ ...d })),
    wants: r.wants ?? null,
    opensWith: r.opens ?? null,
    willDiscuss: r.tells.map((t) => ({ topic: t.first, note: t.second })),
    willNotDiscuss: r.never.map((t) => ({ topic: t.first, why: t.second })),
    coercible: r.pushed.map((t) => ({ topic: t.first, how: t.second })),
    voice: { register: r.voice ?? null, tics: [...r.tics], samples: [...r.samples] },
    questions: r.asked.map((t) => ({ q: t.first, a: t.second })),
    statblock: r.statblock ?? null
  };
  const out = { id: r.id, npcRef: r.npc ?? r.id, label: r.name, role: r.role ?? null, arrival: r.arrival ?? null, brief };
  if (r.walkOn) out.walkOn = true;
  return out;
}

/**
 * The brief-shaped object the haunt engine takes. The id, the place (intro.position.locationRef) and the deck id are the
 * keys its settings are stored under, so they are the page's own: a page converted from a scene brief keeps its id.
 */
export function hauntBrief(page) {
  if (page?.kind !== "haunt") return null;
  const strip = ({ line, ...rest }) => rest;
  return {
    id: page.id,
    title: page.title,
    ...(page.deck ? { deckRef: page.deck } : {}),
    intro: { where: page.where ?? null, position: { locationRef: page.place } },
    haunt: {
      everyVisit: page.placeNotes?.everyVisit ?? null,
      changes: page.placeNotes?.changes ?? null,
      ...(page.discovery ? { discovery: true } : {}),
      ...(page.oneTime ? { oneTime: true } : {}),
      upgrades: (page.upgrades ?? []).map(strip),
      setbacks: (page.setbacks ?? []).map(strip)
    },
    rest: page.rest ? { ...page.rest } : null,
    cast: (page.regulars ?? []).map(engineCast),
    events: (page.events ?? []).map(engineEvent),
    rumours: (page.rumours ?? []).map((s) => ({ id: s.id, episode: s.episode, set: s.set, truths: s.truths.map((t) => ({ ...t })), lies: s.lies.map((t) => ({ ...t })) }))
  };
}

/* ------------------------------------------------------------------ a roll, read from its words */

const WAY_WORDS = Object.freeze([
  "acrobatics", "arcana", "athletics", "computers", "crafting", "deception", "diplomacy", "intimidation", "medicine",
  "nature", "occultism", "performance", "piloting", "religion", "society", "stealth", "survival", "thievery",
  "perception", "fortitude", "reflex", "will"
]);

/**
 * What an event's roll can be made with, read from how it is written ("Diplomacy (Make an Impression) against Kiku's
 * Will DC, or the level-based DC (15 at level 1)"): the skills and saves it names in order, leaving out a DC someone else
 * sets ("Kiku's Will DC"), and how far above the level-based DC it is ("+5"). The check console opens with these, at the
 * party's own level; the GM can change either there.
 */
export function rollSpec(prose) {
  const text = String(prose ?? "");
  if (!text.trim()) return null;
  const ways = [];
  const re = /\b([A-Z][a-z]+)\b(?!\s+DC)/g;
  let m;
  while ((m = re.exec(text))) {
    const word = m[1].toLowerCase();
    if (WAY_WORDS.includes(word) && !ways.includes(word)) ways.push(word);
  }
  // "Sense Motive" is Perception in SF2E.
  if (/Sense Motive/.test(text) && !ways.includes("perception")) ways.push("perception");
  const plus = Number(text.match(/level-based DC\s*\+\s*(\d+)/i)?.[1] ?? 0);
  return { ways, plus };
}

/* ------------------------------------------------------------------ what the page shows */

const titleCase = (id) => String(id ?? "").split("-").map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(" ");

/**
 * The rest as it applies tonight: a setback in effect that changes the rest wins (the place got worse), else an
 * upgrade the group has unlocked that changes it, else the page's own. `because` names what changed it.
 */
export function restTonight(page, condition) {
  const setback = (condition?.setbacks ?? []).find((s) => s.active && page.setbacks.find((x) => x.id === s.id)?.rest);
  const upgrade = (condition?.upgrades ?? []).filter((u) => u.unlocked && page.upgrades.find((x) => x.id === u.id)?.rest).at(-1);
  const from = setback ? page.setbacks.find((x) => x.id === setback.id) : upgrade ? page.upgrades.find((x) => x.id === upgrade.id) : null;
  const rest = { hp: from?.rest?.hp ?? page.rest?.hp ?? null, buff: from?.rest?.buff ?? page.rest?.buff ?? null };
  if (!rest.hp || !ENGINE_GRADES[rest.hp]) return null;
  return { ...rest, label: REST_LABEL[rest.hp], because: from ? from.title : null };
}

/**
 * Everything a haunt page shows, from the page and the engine's stored state.
 *
 * @param ctx.deckState    the deck's stored state (runnerDecks[deck id])
 * @param ctx.placeState   the place's stored state (hauntAttitudes[place])
 * @param ctx.factionState every faction's stored standing (hauntFactions)
 * @param ctx.rumourState  the rumour mill's stored state (runnerDecks["<deck id>#rumours"])
 * @param ctx.visit        tonight's visit in the Book's run state ({ results, rest, ... })
 * @param ctx.restWho      [{ name, value, max }]: whose characters tonight's rest heals
 * @param ctx.episodeId    the Book episode the table is in, for which rumour sets and events apply
 */
export function hauntView(page, { deckState = null, placeState = null, factionState = {}, rumourState = {}, visit = null, restWho = [], episodeId = null } = {}) {
  const brief = hauntBrief(page);
  const results = visit?.results ?? {};
  const deck = deckView(brief.events, normalizeDeckState(deckState), { episodeId });
  const byId = new Map(page.events.map((e) => [e.id, e]));
  const names = new Map(page.regulars.map((r) => [r.id, r.name]));
  const shiftLabel = (s) => ({ regular: s.regular, change: s.change, text: `${names.get(s.regular) ?? s.regular} ${s.change > 0 ? "▲".repeat(s.change) : "▼".repeat(-s.change)}`, warmer: s.change > 0 });
  const drawn = deck.drawn.map((engine) => {
    const event = byId.get(engine.id);
    const shifts = eventShifts(brief.events.find((e) => e.id === engine.id), brief);
    const result = results[engine.id]?.degree ?? null;
    const moved = Boolean(visit?.moved?.[engine.id]);
    return {
      id: event.id,
      kind: event.kind,
      kindLabel: EVENT_STYLE[event.kind].label,
      icon: EVENT_STYLE[event.kind].icon,
      title: event.title,
      text: event.text,
      ask: event.ask,
      roll: event.roll,
      rollSpec: rollSpec(event.roll),
      note: event.note,
      fight: event.fight,
      outcomes: ["crit", "success", "fail", "critfail"]
        .filter((d) => event.outcomes[d])
        .map((d) => ({
          degree: d,
          label: DEGREE_LABEL[d],
          text: event.outcomes[d].text,
          shifts: shifts.filter((s) => s.when === TO_ENGINE[d]).map(shiftLabel),
          happened: result === d
        })),
      moves: shifts.filter((s) => s.when === "any").map(shiftLabel),
      moved,
      result,
      resultLabel: result ? DEGREE_LABEL[result] ?? "Played" : null,
      resultShifts: (results[engine.id]?.shifts ?? []).map(shiftLabel),
      isAlert: event.kind === "danger" || event.kind === "plot"
    };
  });
  const place = normalizePlaceState(placeState);
  const engineRegulars = regularsView(brief, place, factionState ?? {});
  const regulars = engineRegulars.map((r) => {
    const own = page.regulars.find((x) => x.id === r.id);
    return {
      ...r,
      attitudeLabel: ATTITUDE_LABEL[r.attitude],
      personalLabel: ATTITUDE_LABEL[r.personal],
      factionLabel: r.faction ? titleCase(r.faction) : null,
      steps: ATTITUDES.map((a, i) => ({ id: a, label: ATTITUDE_LABEL[a], on: a === r.attitude, index: i })),
      npc: own?.npc ?? r.id,
      walkOn: own?.walkOn ?? false,
      wants: own?.wants ?? null,
      opens: own?.opens ?? null,
      voice: own?.voice ?? null,
      tics: own?.tics ?? [],
      samples: own?.samples ?? [],
      tells: own?.tells ?? [],
      never: own?.never ?? [],
      pushed: own?.pushed ?? [],
      asked: own?.asked ?? [],
      statblock: own?.statblock ?? null,
      // Each door with the attitude it turns at, in the order the page lists them (regularsView keeps that order).
      doors: r.doors.map((d, i) => ({ ...d, at: own?.doors?.[i]?.at ?? null, atLabel: ATTITUDE_LABEL[own?.doors?.[i]?.at] ?? null })),
      opensDoors: r.doors.filter((d) => d.kind === "opens"),
      closesDoors: r.doors.filter((d) => d.kind === "closes")
    };
  });
  const walkOns = page.regulars.filter((r) => r.walkOn).map((r) => ({ id: r.id, npc: r.npc ?? r.id, name: r.name, role: r.role, wants: r.wants, opens: r.opens, voice: r.voice, statblock: r.statblock }));
  const condition = conditionOf(brief, place);
  const sets = setsFor(brief.rumours, episodeId);
  let rumours = null;
  if (sets.length) {
    const current = sets.find((s) => s.id === rumourState?.setId) ?? sets[0];
    const last = rumourState?.last?.setId === current.id ? rumourState.last : null;
    rumours = {
      lead: page.rumoursLead,
      sets: sets.map((s) => ({ id: s.id, n: s.set, current: s.id === current.id, used: (rumourState?.used?.[s.id] ?? []).length, size: s.truths.length + s.lies.length })),
      current: current.id,
      last: last ? { degree: FROM_ENGINE[last.degree] ?? last.degree, label: DEGREE_LABEL[FROM_ENGINE[last.degree]] ?? last.degree, statements: last.statements } : null,
      // Tonight's deals, newest first: who heard which three, each marked true or false for the GM.
      deals: [...(visit?.deals ?? [])].reverse().map((d) => ({ ...d, label: DEGREE_LABEL[d.degree] ?? d.degree })),
      degrees: ["crit", "success", "fail", "critfail"].map((d) => ({ degree: d, engine: TO_ENGINE[d], label: DEGREE_LABEL[d] }))
    };
  }
  const tonight = restTonight(page, condition);
  return {
    isHaunt: true,
    discovery: page.discovery,
    oneTime: page.oneTime,
    place: page.placeNotes,
    alert: deck.alert,
    regulars: regulars.filter((r) => !r.walkOn),
    walkOns,
    deck: { lead: page.deckLead, total: deck.total, remaining: deck.remaining, witnessed: deck.witnessed, drawn, canDraw: deck.remaining > 0 },
    rumours,
    upgrades: condition.upgrades.map((u) => ({ ...u, rest: page.upgrades.find((x) => x.id === u.id)?.rest ?? null })),
    setbacks: condition.setbacks.map((s) => ({ ...s, rest: page.setbacks.find((x) => x.id === s.id)?.rest ?? null })),
    rest: tonight ? { ...tonight, who: restWho, applied: visit?.rest ?? null } : null,
    closing: page.closing,
    notes: String(page.notes ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  };
}

export { TO_ENGINE as DEGREE_TO_ENGINE, FROM_ENGINE as DEGREE_FROM_ENGINE };
