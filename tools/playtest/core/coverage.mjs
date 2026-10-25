/**
 * The coverage ledger: what the authored material OFFERS against what a run actually DID. Pure.
 * (design/playtest-process.md, section 6, Phase 3: "a scene is not done until each of its checks has been seen at a success and a
 * failure, each choice point taken both ways, and the refusal case run once".)
 *
 * Authored items come from the GM Book's compiled pages (data/book/<episode>.json): every page, every read-aloud block, every card,
 * every degree of every check, every option of every question (and the "Something else" the Book adds to each), every paper a card
 * gives, every landing, and at a haunt every event of its deck. The run's events come from the world: the Book's own run state (the
 * `bookState` world setting: what was read, rolled, picked, landed), the haunts' decks (`runnerDecks`: what the table saw), the papers
 * filed in the players' journals, and the dice tape. The Book replaced the Scene Runner on 2026-10-25 (bd bi-jrj, bi-orp).
 *
 * Tolerant on purpose. The run state has grown and will grow, and a ledger that throws on a field it has not met would fail exactly
 * when a run produced something new. An unknown field reads as "not seen" and is reported under `unread`, so a gap in the ledger is
 * visible, never silent.
 */

export const DEGREES = ["criticalFailure", "failure", "success", "criticalSuccess"];
const FROM_BOOK = { crit: "criticalSuccess", success: "success", fail: "failure", critfail: "criticalFailure" };
const STATE_KEYS = ["version", "episode", "reading", "live", "liveSince", "flags", "picks", "attitudes", "landings", "results", "read", "threads", "events", "story", "haunts", "clocks", "met"];

/**
 * Every item a set of Book episodes offers.
 * @param {object[]} books compiled Book episodes ({ episode, scenes }), in play order
 */
export function authoredItems(books) {
  const items = [];
  for (const book of books) {
    for (const page of book.scenes ?? []) {
      const scene = page.id;
      items.push({ id: scene, type: "scene", scene, kind: page.kind === "haunt" ? "haunt" : "scene" });
      for (const r of page.open?.read ?? []) items.push({ id: `${scene}#read:${r.id}`, type: "read", scene, read: r.id });
      for (const lever of page.levers ?? []) {
        items.push({ id: `${scene}#lever:${lever.id}`, type: "lever", scene, lever: lever.id, kind: lever.kind, conditional: Boolean(lever.onlyIf?.length) });
        if (lever.check) for (const degree of DEGREES) items.push({ id: `${scene}#check:${lever.id}:${degree}`, type: "degree", scene, lever: lever.id, degree, dc: lever.check.dc ?? null });
        if (lever.options?.length) {
          for (const option of lever.options) items.push({ id: `${scene}#choice:${lever.id}:${option.id}`, type: "choice", scene, lever: lever.id, option: option.id });
          items.push({ id: `${scene}#choice:${lever.id}:something-else`, type: "choice", scene, lever: lever.id, option: "something-else" });
        }
        if (lever.handout) items.push({ id: `${scene}#handout:${lever.handout.handoutId}`, type: "handout", scene, lever: lever.id, handout: lever.handout.handoutId });
      }
      for (const landing of page.landings ?? []) items.push({ id: `${scene}#landing:${landing.id}`, type: "landing", scene, landing: landing.id });
      for (const event of page.events ?? []) items.push({ id: `${scene}#event:${event.id}`, type: "event", scene, event: event.id });
    }
  }
  return items;
}

const degreeName = (value) => {
  if (typeof value === "number") return DEGREES[value] ?? null;
  if (typeof value !== "string") return null;
  if (FROM_BOOK[value]) return FROM_BOOK[value];
  const v = value.replace(/[^a-z]/gi, "").toLowerCase();
  return DEGREES.find((d) => d.toLowerCase() === v) ?? null;
};

/**
 * Events from the Book's run state (`bookState`), the haunts' decks (`runnerDecks`, by deck id) and the papers filed in the journals
 * (handout ids). Reads what it recognises: a scene the table went live on or landed, a read-aloud read, a roll recorded on a card, an
 * answer to a question, a landing stamped, an event the table saw.
 * @returns {{events:object[], unread:string[]}}
 */
export function eventsFromBook(state, { decks = {}, handouts = [] } = {}) {
  const events = [];
  const unread = [];
  if (!state || typeof state !== "object") return { events, unread: ["the Book's state is not an object"] };
  const split = (key) => {
    const at = String(key).lastIndexOf("/");
    return at < 0 ? null : { scene: key.slice(0, at), lever: key.slice(at + 1) };
  };
  if (typeof state.live === "string") events.push({ kind: "scene", scene: state.live });
  for (const [scene, ids] of Object.entries(state.read ?? {})) {
    for (const id of Array.isArray(ids) ? ids : []) if (!String(id).startsWith("lever:")) events.push({ kind: "read", scene, read: id });
  }
  for (const [key, list] of Object.entries(state.results ?? {})) {
    const at = split(key);
    if (!at) {
      unread.push(`results: a key with no card, "${key}"`);
      continue;
    }
    events.push({ kind: "scene", scene: at.scene }, { kind: "lever", ...at });
    for (const r of Array.isArray(list) ? list : []) {
      const degree = degreeName(r?.degree);
      if (degree) events.push({ kind: "degree", ...at, degree });
    }
  }
  for (const [key, picks] of Object.entries(state.picks ?? {})) {
    const at = split(key);
    if (!at) {
      unread.push(`picks: a key with no card, "${key}"`);
      continue;
    }
    events.push({ kind: "scene", scene: at.scene }, { kind: "lever", ...at });
    for (const option of Object.values(picks ?? {})) if (typeof option === "string") events.push({ kind: "choice", ...at, option });
  }
  for (const [scene, landing] of Object.entries(state.landings ?? {})) {
    events.push({ kind: "scene", scene });
    if (landing?.id && !landing.custom) events.push({ kind: "landing", scene, landing: landing.id });
  }
  for (const [deck, d] of Object.entries(decks ?? {})) {
    if (String(deck).includes("#")) continue;
    for (const id of d?.witnessed ?? []) events.push({ kind: "event", scene: deck, event: id });
  }
  for (const h of handouts) events.push({ kind: "handout", handout: h });
  for (const key of Object.keys(state)) if (!STATE_KEYS.includes(key)) unread.push(`unread field "${key}"`);
  return { events, unread: [...new Set(unread)] };
}

/**
 * Events from the dice tape: a roll with a known check and degree counts toward that check. The check console's key is the card's
 * id (a roll from the Runner's day carried "beat:<id>"); `sceneOf(entry)` says which page it was on.
 */
export function eventsFromTape(tape, { sceneOf = () => null } = {}) {
  const events = [];
  for (const roll of tape) {
    const degree = degreeName(roll.degree);
    const lever = typeof roll.check === "string" ? roll.check.replace(/^beat:/, "") : null;
    const scene = sceneOf(roll);
    if (degree && lever && scene) events.push({ kind: "degree", scene, lever, degree, forced: Boolean(roll.forced) });
  }
  return events;
}

/** Mark each item seen (with a count) by the events that match it. Returns new items; the input is untouched. */
export function applyEvents(items, events) {
  const seen = new Map();
  const bump = (id, extra = {}) => {
    const cur = seen.get(id) ?? { count: 0, forced: 0 };
    cur.count++;
    if (extra.forced) cur.forced++;
    seen.set(id, cur);
  };
  const handouts = new Set();
  for (const e of events) {
    if (e.kind === "scene") bump(e.scene);
    else if (e.kind === "read") bump(`${e.scene}#read:${e.read}`);
    else if (e.kind === "lever") bump(`${e.scene}#lever:${e.lever}`);
    else if (e.kind === "degree") bump(`${e.scene}#check:${e.lever}:${e.degree}`, e);
    else if (e.kind === "choice") bump(`${e.scene}#choice:${e.lever}:${e.option}`);
    else if (e.kind === "landing") bump(`${e.scene}#landing:${e.landing}`);
    else if (e.kind === "event") bump(`${e.scene}#event:${e.event}`);
    else if (e.kind === "handout" && e.handout) handouts.add(e.handout);
  }
  return items.map((item) => {
    // A paper is filed once for the whole table, wherever it was given.
    const hit = item.type === "handout" ? (handouts.has(item.handout) ? { count: 1, forced: 0 } : null) : seen.get(item.id);
    return { ...item, seen: hit?.count ?? 0, forced: hit?.forced ?? 0 };
  });
}

/** The summary the control room and the report use. */
export function summarize(items) {
  const group = (type) => {
    const list = items.filter((i) => i.type === type);
    return { total: list.length, seen: list.filter((i) => i.seen > 0).length };
  };
  const checks = new Map();
  for (const d of items.filter((i) => i.type === "degree")) {
    const key = `${d.scene}#${d.lever}`;
    const entry = checks.get(key) ?? { scene: d.scene, lever: d.lever, dc: d.dc, degrees: {} };
    entry.degrees[d.degree] = d.seen;
    checks.set(key, entry);
  }
  const checkRows = [...checks.values()].map((c) => ({ ...c, both: (c.degrees.success > 0 || c.degrees.criticalSuccess > 0) && (c.degrees.failure > 0 || c.degrees.criticalFailure > 0) }));
  const landed = new Set(items.filter((i) => i.type === "landing" && i.seen > 0).map((i) => i.scene));
  const withLandings = [...new Set(items.filter((i) => i.type === "landing").map((i) => i.scene))];
  return {
    scenes: group("scene"),
    reads: group("read"),
    levers: group("lever"),
    degrees: group("degree"),
    checks: { total: checkRows.length, seenBothWays: checkRows.filter((c) => c.both).length, rows: checkRows },
    choices: group("choice"),
    handouts: group("handout"),
    landings: { total: withLandings.length, seen: withLandings.filter((s) => landed.has(s)).length },
    events: group("event"),
    gaps: {
      scenesNotLanded: withLandings.filter((s) => !landed.has(s)),
      readsNotRead: items.filter((i) => i.type === "read" && i.seen === 0).map((i) => i.id),
      checksNotSeenBothWays: checkRows.filter((c) => !c.both).map((c) => `${c.scene}#${c.lever}`),
      choicesNotTaken: items.filter((i) => i.type === "choice" && i.seen === 0).map((i) => i.id)
    }
  };
}
