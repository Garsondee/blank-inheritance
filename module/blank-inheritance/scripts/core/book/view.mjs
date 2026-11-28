/**
 * The GM Book's view model: a compiled episode and the run state in, exactly what the page shows out.
 *
 * Everything the templates need is decided here, so the Foundry half (foundry/book.mjs) only fetches, renders and
 * writes. Pure: no Foundry, no DOM. design/gm-book.md §2 to §4.
 */

import { ATTITUDES } from "./parse.mjs";
import { hauntView } from "./haunt.mjs";
import { clockState } from "../scene-brief.mjs";
import { clockOf } from "./state.mjs";
import {
  attitudeOf,
  conditionHolds,
  flagIsSet,
  isClosed,
  isRead,
  isTicked,
  listNames,
  picksFor,
  resultsFor,
  whoSet
} from "./state.mjs";

export const TABS = Object.freeze(["open", "play", "land"]);

/**
 * Whether closing the live scene also takes the table to the next page (C158): yes, when the next page has a scene of its
 * own; a page still on the line in the rig goes too. Not a haunt's night, which is opened from its own place.
 */
export const closeTakesTheTable = (next) => Boolean(next?.backdrop) && next.kind !== "haunt";

/** What each part of a page is called on its tab: Intro, Main and Outro (C158); a haunt's Main and Outro are its night and morning. */
export const tabLabel = (id, haunt = false) => (haunt ? { open: "Intro", play: "The night", land: "Morning" } : { open: "Intro", play: "Main", land: "Outro" })[id];

/** The tickbox at the head of a section (core/book/sections.mjs for the keys). */
const tickOf = (state, sceneId, key) => ({ key, on: isTicked(state, sceneId, key) });

export const SHAPES = Object.freeze({
  speech: { label: "Speech", icon: "fa-scroll" },
  talk: { label: "Conversations", icon: "fa-comments" },
  choice: { label: "A choice", icon: "fa-code-branch" },
  fight: { label: "Fight", icon: "fa-burst" },
  look: { label: "Search", icon: "fa-magnifying-glass" },
  job: { label: "A job", icon: "fa-wrench" },
  montage: { label: "Everyone's moment", icon: "fa-users" },
  breather: { label: "Breather", icon: "fa-mug-hot" },
  journey: { label: "Journey", icon: "fa-route" },
  ending: { label: "Ending", icon: "fa-flag-checkered" },
  improvised: { label: "Made at the table", icon: "fa-plus" }
});

export const LEVER_STYLE = Object.freeze({
  talk: { label: "Talk", icon: "fa-comments" },
  look: { label: "Look", icon: "fa-magnifying-glass" },
  do: { label: "Do", icon: "fa-hand" },
  choice: { label: "Choice", icon: "fa-code-branch" },
  fight: { label: "Fight", icon: "fa-burst" },
  give: { label: "Give", icon: "fa-envelope-open-text" }
});

const DEGREE_LABEL = { any: "Any result", mark: "When it happens", crit: "Critical success", success: "Success", fail: "Failure", critfail: "Critical failure" };
const DEGREE_SHORT = { mark: "Happened", crit: "Crit", success: "Success", fail: "Fail", critfail: "Crit fail" };
const ATTITUDE_LABEL = { hostile: "Hostile", unfriendly: "Unfriendly", indifferent: "Indifferent", friendly: "Friendly", helpful: "Helpful" };
const WORDS_PER_MINUTE = 150;

/* ------------------------------------------------------------------ small words */

/** "just now", "12 min", "1 h 05", or "—" for a time that cannot be right (none, in the future, or over six hours). */
export function sinceLabel(since, now) {
  if (!Number.isFinite(since) || !Number.isFinite(now)) return "—";
  const ms = now - since;
  if (ms < 0 || ms > 6 * 3600 * 1000) return "—";
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}

export const wordCount = (text) => String(text ?? "").split(/\s+/).filter(Boolean).length;

/** How long a scene's read-aloud takes to say, at a steady 150 words a minute. */
export function readMinutes(scene) {
  const words = (scene.open?.read ?? []).reduce((n, block) => n + block.paragraphs.reduce((m, p) => m + wordCount(p), 0), 0);
  return words ? Math.max(1, Math.round(words / WORDS_PER_MINUTE)) : 0;
}

/** One effect in plain words, for a chip: "Filed so people see", "Vetch ▼", "Thread: who is Rand?". */
export function effectLabel(effect, { flags = {}, cast = {}, threads = {} } = {}) {
  if (effect.type === "set") return { kind: "flag", text: flags[effect.flag]?.short ?? flags[effect.flag]?.means ?? effect.flag, title: flags[effect.flag]?.means ?? effect.flag };
  if (effect.type === "clear") return { kind: "clear", text: `No longer: ${flags[effect.flag]?.short ?? effect.flag}`, title: flags[effect.flag]?.means ?? effect.flag };
  if (effect.type === "attitude") {
    const name = cast[effect.person]?.short ?? cast[effect.person]?.name ?? effect.person;
    const arrows = effect.steps > 0 ? "▲".repeat(effect.steps) : "▼".repeat(-effect.steps);
    return { kind: effect.steps > 0 ? "warmer" : "colder", text: `${name} ${arrows}`, title: `${name} moves ${Math.abs(effect.steps)} step${Math.abs(effect.steps) === 1 ? "" : "s"} ${effect.steps > 0 ? "warmer" : "colder"} towards the group` };
  }
  if (effect.type === "thread") return { kind: "thread", text: `${effect.answered ? "Answers" : "Thread"}: ${threads[effect.thread]?.title ?? effect.thread}`, title: threads[effect.thread]?.ask ?? effect.thread };
  return { kind: "other", text: "?", title: "" };
}

/* ------------------------------------------------------------------ indexes */

/** The lookups a page needs, made once per episode. */
export function indexBook(book) {
  const cast = Object.fromEntries((book.cast ?? []).map((p) => [p.id, p]));
  const flags = Object.fromEntries((book.episode?.flags ?? []).map((f) => [f.id, f]));
  const threads = Object.fromEntries((book.episode?.threads ?? []).map((t) => [t.id, t]));
  const scenes = book.scenes ?? [];
  const byId = Object.fromEntries(scenes.map((s) => [s.id, s]));
  return { cast, flags, threads, scenes, byId };
}

/* ------------------------------------------------------------------ the parts of a page */

function becauseLines(scene, state, idx) {
  return (scene.because ?? [])
    .filter((b) => conditionHolds(state, b.when, idx.cast))
    .map((b) => {
      const names = [...new Set(b.when.filter((c) => "flag" in c && c.is).flatMap((c) => whoSet(state, c.flag)))];
      return { text: b.text, who: names.length ? listNames(names) : null, condition: b.condition, lever: b.lever ?? null };
    });
}

function leverView(scene, lever, state, idx, partyNames, because = []) {
  const style = LEVER_STYLE[lever.kind];
  const available = !lever.onlyIf || conditionHolds(state, lever.onlyIf, idx.cast);
  const results = resultsFor(state, scene.id, lever.id);
  const effectsOf = (list) => (list ?? []).map((e) => effectLabel(e, idx));
  const outcomes = ["any", "mark", "crit", "success", "fail", "critfail"]
    .filter((d) => lever.outcomes?.[d])
    .map((d) => ({
      degree: d,
      label: DEGREE_LABEL[d],
      text: lever.outcomes[d].text,
      effects: effectsOf(lever.outcomes[d].effects),
      happened: results.some((r) => r.degree === d) || (d === "any" && results.some((r) => r.degree !== "mark"))
    }));
  const changesSomething = outcomes.some((o) => o.effects.length) || (lever.options ?? []).some((o) => o.effects.length);
  const weight = lever.check?.weight ?? (changesSomething ? "matters" : "texture");
  const picks = picksFor(state, scene.id, lever.id);
  const options = (lever.options ?? []).map((o) => {
    const who = Object.entries(picks).filter(([, id]) => id === o.id).map(([userId]) => partyNames[userId] ?? userId);
    return { ...o, effects: effectsOf(o.effects), who: who.length ? listNames(who) : null, chosen: who.length > 0 };
  });
  const elseWho = Object.entries(picks).filter(([, id]) => id === "something-else").map(([userId]) => partyNames[userId] ?? userId);
  const who = (lever.who ?? []).map((id) => idx.cast[id]?.short ?? idx.cast[id]?.name ?? id);
  // Everything this lever can make true, once each, for its tile: the GM sees what it pays off without opening it.
  const seen = new Set();
  const changes = [...outcomes.flatMap((o) => o.effects), ...options.flatMap((o) => o.effects)].filter((e) => !seen.has(e.text) && seen.add(e.text));
  return {
    ...lever,
    askEach: lever.each === true,
    tick: tickOf(state, scene.id, `lever:${lever.id}`),
    readId: lever.read?.length ? `lever:${lever.id}` : null,
    isRead: lever.read?.length ? isRead(state, scene.id, `lever:${lever.id}`) : false,
    because: because.filter((b) => b.lever === lever.id).map(({ text, who }) => ({ text, who })),
    changes,
    kindLabel: style.label,
    icon: style.icon,
    available,
    who: who.length ? who.join(", ") : null,
    check: lever.check ? { ...lever.check, ways: lever.check.ways, waysLabel: lever.check.label } : null,
    weight: lever.check || lever.options?.length ? weight : null,
    outcomes,
    results: results.map((r) => ({ ...r, label: DEGREE_SHORT[r.degree] })),
    options,
    elseWho: elseWho.length ? listNames(elseWho) : null,
    asked: Object.keys(picks).length > 0
  };
}

function personView(scene, person, state, idx) {
  const base = idx.cast[person.id] ?? {};
  const merged = { ...base, ...person, name: person.name ?? base.name, id: person.id };
  const step = attitudeOf(state, person.id, idx.cast);
  // a person a player plays has no attitude to the group: they are of it (C158)
  const playedBy = merged["played by"] ?? null;
  return {
    ...merged,
    playedBy,
    tick: tickOf(state, scene.id, `person:${person.id}`),
    attitude: step,
    attitudeLabel: ATTITUDE_LABEL[step],
    attitudeIndex: ATTITUDES.indexOf(step),
    steps: playedBy ? [] : ATTITUDES.map((a, i) => ({ id: a, label: ATTITUDE_LABEL[a], on: a === step, index: i })),
    dcs: merged.dc ? Object.entries(merged.dc).map(([k, v]) => ({ name: k[0].toUpperCase() + k.slice(1), dc: v })) : []
  };
}

/** Everyone the scene names: its own People blocks first, then anyone in `cast:` with no block of their own. */
function peopleOf(scene, idx) {
  const own = scene.people ?? [];
  const named = new Set(own.map((p) => p.id));
  const extra = (scene.cast ?? []).filter((id) => !named.has(id)).map((id) => ({ id, name: idx.cast[id]?.name ?? id }));
  return [...own, ...extra];
}

function landingView(scene, landing, state, idx) {
  const stamp = state.landings[scene.id];
  return {
    ...landing,
    effects: (landing.effects ?? []).map((e) => effectLabel(e, idx)),
    stamped: stamp?.id === landing.id,
    tick: tickOf(state, scene.id, `landing:${landing.id}`),
    nextTitle: landing.next ? idx.byId[landing.next]?.title ?? landing.next : null
  };
}

/* ------------------------------------------------------------------ a fight's clock */

const TO_ENGINE_DEGREE = { crit: "criticalSuccess", success: "success", fail: "failure", critfail: "criticalFailure" };

/**
 * The clock on a card (`clock:` on a lever), as it stands: the subsystem's pool, started where the scene's results put it
 * (a failed Clear the jam starts the compactor at 1), plus every nudge by hand and every round of its fight. Null when
 * the card has no clock or its subsystem is not loaded.
 */
export function leverClock(scene, lever, state, subsystem) {
  if (!lever.clock || !subsystem) return null;
  const ticked = {};
  for (const l of scene.levers ?? []) {
    const last = resultsFor(state, scene.id, l.id).filter((r) => TO_ENGINE_DEGREE[r.degree]).at(-1);
    if (last) ticked[l.id] = { degree: TO_ENGINE_DEGREE[last.degree] };
  }
  const own = clockOf(state, scene.id, lever.id);
  const clock = clockState(subsystem, { ticked, adjust: own.adjust ?? {} });
  if (!clock) return null;
  return {
    ...clock,
    auto: own.auto !== false,
    steps: Array.from({ length: Math.max(0, clock.limit ?? 0) }, (_, i) => ({ n: i + 1, on: i < clock.current }))
  };
}

/* ------------------------------------------------------------------ objectives */

const OBJECTIVE_ACT_LABEL = { give: "Give", tick: "Tick", reveal: "Reveal", strike: "Strike out", close: "Close" };

/**
 * A page's objective chips (design/objectives.md), each with whether it has happened and whether it can be pressed now.
 * `objectives.states` is what the objectives store holds ({ id: { status, parts: [{ id, state }] } }); `objectives.docs`
 * is the authored objectives ({ id: { title, parts: { partId: text } } }), for the words on the chip.
 */
export function objectiveChips(scene, { states = {}, docs = {} } = {}) {
  return (scene.objectives ?? []).map((o, index) => {
    const state = states[o.objective] ?? null;
    const part = o.part ? state?.parts?.find((p) => p.id === o.part) ?? null : null;
    const done =
      o.act === "give" ? Boolean(state)
      : o.act === "close" ? Boolean(state) && state.status !== "active"
      : o.act === "reveal" ? Boolean(part)
      : o.act === "tick" ? part?.state === "done"
      : o.act === "strike" ? part?.state === "struck"
      : false;
    const doc = docs[o.objective] ?? null;
    return {
      index,
      act: o.act,
      actLabel: OBJECTIVE_ACT_LABEL[o.act] ?? o.act,
      objective: o.objective,
      part: o.part,
      lever: o.lever,
      when: o.when,
      title: doc?.title ?? o.objective,
      partText: o.part ? doc?.parts?.[o.part] ?? o.part : null,
      done,
      // Everything but a give waits for the objective to be given first.
      waiting: o.act !== "give" && !state,
      available: !done && (o.act === "give" || Boolean(state))
    };
  });
}

/* ------------------------------------------------------------------ the running order */

export function runningOrder(book, state, idx = indexBook(book)) {
  return idx.scenes.map((s, i) => {
    const stamp = state.landings[s.id];
    return {
      id: s.id,
      n: i + 1,
      title: s.title,
      minutes: s.minutes,
      readMinutes: readMinutes(s),
      shapes: (s.shape ?? []).map((id) => ({ id, ...(SHAPES[id] ?? { label: id, icon: "fa-circle" }) })),
      isLive: state.live === s.id,
      isReading: state.reading === s.id,
      isClosed: isClosed(state, s.id),
      landing: stamp?.title ?? null,
      where: s.where
    };
  });
}

/* ------------------------------------------------------------------ the page */

/**
 * @param book  { episode, scenes, cast } as tools/book/build.mjs writes it
 * @param state the run state (core/book/state.mjs)
 * @param opts.now          ms, for the time on the live scene
 * @param opts.partyNames   { userId: character name } for naming who chose what
 * @param opts.liveTitle    what the table's Foundry scene is called, when it is not one of the Book's
 * @param opts.haunt        for a haunt page, what the haunt engine has stored (core/book/haunt.mjs#hauntView)
 * @param opts.objectives   { states, docs }: the objectives as they stand, for the page's chips (objectiveChips)
 * @param opts.subsystems   { id: subsystem } for the cards with a clock (leverClock)
 */
export function bookView(book, state, { now = Date.now(), partyNames = {}, liveTitle = null, haunt = null, objectives = {}, subsystems = {} } = {}) {
  const idx = indexBook(book);
  const order = runningOrder(book, state, idx);
  const sceneId = state.reading && idx.byId[state.reading] ? state.reading : idx.scenes[0]?.id;
  const scene = idx.byId[sceneId];
  if (!scene) return { empty: true, episode: book.episode ?? null, order };
  const at = idx.scenes.indexOf(scene);
  const liveScene = state.live ? idx.byId[state.live] : null;
  const isLive = state.live === scene.id;
  const isHaunt = scene.kind === "haunt";
  const people = isHaunt ? [] : peopleOf(scene, idx).map((p) => personView(scene, p, state, idx));
  const because = becauseLines(scene, state, idx);
  const chips = objectiveChips(scene, objectives);
  const cues = (scene.stage ?? []).map((c, index) => ({ ...c, index }));
  const levers = (scene.levers ?? []).map((l) => ({
    ...leverView(scene, l, state, idx, partyNames, because),
    objectives: chips.filter((c) => c.lever === l.id),
    stageCues: cues.filter((c) => c.lever === l.id),
    clockView: leverClock(scene, l, state, subsystems[l.clock])
  }));
  const stamp = state.landings[scene.id] ?? null;
  return {
    empty: false,
    episode: { ...book.episode, sceneCount: idx.scenes.length, isHaunts: book.episode?.kind === "haunts" || isHaunt },
    scene: {
      id: scene.id,
      title: scene.title,
      n: at + 1,
      point: scene.point,
      where: scene.where,
      when: scene.when,
      minutes: scene.minutes,
      readMinutes: readMinutes(scene),
      status: scene.status,
      isDraft: scene.status !== "live" && scene.status !== "final",
      shapes: (scene.shape ?? []).map((id) => ({ id, ...(SHAPES[id] ?? { label: id, icon: "fa-circle" }) })),
      backdrop: scene.backdrop,
      notes: scene.notes,
      isHaunt,
      minutesLabel: scene.minutesLabel ?? null
    },
    haunt: isHaunt ? hauntView(scene, haunt ?? {}) : null,
    prev: at > 0 ? { id: idx.scenes[at - 1].id, title: idx.scenes[at - 1].title } : null,
    next: at < idx.scenes.length - 1 ? { id: idx.scenes[at + 1].id, title: idx.scenes[at + 1].title } : null,
    live: {
      isLive,
      id: state.live,
      title: liveScene?.title ?? liveTitle ?? null,
      since: isLive ? sinceLabel(state.liveSince, now) : null
    },
    because: because.filter((b) => !b.lever).map(({ text, who, condition }) => ({ text, who, condition })),
    becauseOnCards: because.filter((b) => b.lever).length,
    open: {
      read: (scene.open?.read ?? []).map((r, i) => ({ ...r, n: i + 1, isRead: isRead(state, scene.id, r.id) })),
      // In the order written: directions stay between the read-aloud they direct.
      flow: (scene.open?.flow ?? (scene.open?.read ?? []).map((r) => ({ kind: "read", id: r.id }))).map((f) => {
        if (f.kind !== "read") return { isNote: true, text: f.text };
        const i = (scene.open?.read ?? []).findIndex((r) => r.id === f.id);
        const r = scene.open.read[i];
        return { isRead: false, isNote: false, ...r, n: i + 1, done: isRead(state, scene.id, r.id), tick: tickOf(state, scene.id, `open:${r.id}`) };
      }),
      say: scene.open?.say ?? [],
      sayTick: tickOf(state, scene.id, "open:say"),
      notes: scene.open?.notes ?? []
    },
    levers,
    leverCounts: { total: levers.length, available: levers.filter((l) => l.available).length },
    // The chips no card names: shown together at the top of Play.
    objectives: chips.filter((c) => !c.lever || !levers.some((l) => l.id === c.lever)),
    // The stage cues no card names: buttons in the Open, pressed as the moment comes.
    stageCues: cues.filter((c) => !c.lever && !c.room),
    people,
    secrets: scene.secrets ?? [],
    ifThey: scene.ifThey ?? [],
    landings: (scene.landings ?? []).map((l) => landingView(scene, l, state, idx)),
    stamp,
    closed: isClosed(state, scene.id),
    threads: (scene.threads ?? []).map((t) => ({ ...t, title: idx.threads[t.id]?.title ?? t.id, ask: idx.threads[t.id]?.ask ?? null, state: state.threads[t.id] ?? null })),
    order,
    record: recordView(book, state, idx)
  };
}

/** The episode's record: every flag that is true and who made it so, every attitude moved, every thread. */
export function recordView(book, state, idx = indexBook(book)) {
  const flags = (book.episode?.flags ?? []).map((f) => ({
    id: f.id,
    means: f.means,
    short: f.short ?? f.means,
    log: f.log,
    set: flagIsSet(state, f.id),
    who: listNames(whoSet(state, f.id)) || null
  }));
  const attitudes = Object.values(idx.cast)
    .filter((p) => !p["played by"] && (state.attitudes[p.id] || p.start))
    .map((p) => ({ id: p.id, name: p.name, attitude: attitudeOf(state, p.id, idx.cast), label: ATTITUDE_LABEL[attitudeOf(state, p.id, idx.cast)], moved: Boolean(state.attitudes[p.id]) }));
  const threads = (book.episode?.threads ?? []).map((t) => ({ ...t, state: state.threads[t.id] ?? null }));
  return { flags, attitudes, threads, events: [...(state.events ?? [])].reverse().slice(0, 40) };
}
