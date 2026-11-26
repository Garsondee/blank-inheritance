/**
 * The plot timeline's other ways in (design/plot-timeline.md §4, D070, D079): the strip shows what happens when, but most
 * of the story is not an event in time (a trait, a secret, an open question), so the page also reaches everything by
 * who or what it is about, by what is still undecided, and by searching. Pure: the snapshot in, plain lists out. The page
 * on this PC uses it now, and a Foundry window can later.
 */
import { dueChapter, horizonOf } from "./timeline-health.mjs";

export const KIND_ORDER = Object.freeze(["person", "group", "place", "thing", "event", "concept"]);
export const KIND_TITLE = Object.freeze({ person: "People", group: "Groups", place: "Places", thing: "Things", event: "Events", concept: "The world" });

const INK = new Set(["decided", "accepted", "provisional", "proposal"]);
/** "ink", "pencil", "open" or null (a cut item is in no bucket). */
export const bucketOf = (status) => (status === "open" ? "open" : status === "sketch" ? "pencil" : status === "cut" ? null : INK.has(status) ? "ink" : null);

const clip = (text, n) => {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};

/** Every entity with what canon holds about it, for the "People & places" view. */
export function entityIndex(snap) {
  const threadsOf = new Map();
  const note = (entity, thread) => { if (!threadsOf.has(entity)) threadsOf.set(entity, new Set()); threadsOf.get(entity).add(thread); };
  for (const t of snap.threads || []) for (const e of t.entities || []) note(e, t.id);
  const out = (snap.entities || []).map((e) => ({ id: e.id, title: e.title, kind: e.kind || "thing", notes: e.notes || null, counts: { ink: 0, pencil: 0, open: 0, cards: 0 }, total: 0, dated: 0, snippet: "", threads: [], threadIds: [] }));
  const byId = new Map(out.map((e) => [e.id, e]));
  const firstInk = new Map();
  const firstPencil = new Map();
  for (const f of snap.facts || []) {
    const e = byId.get(f.entity);
    const b = bucketOf(f.status);
    if (!e || !b) continue;
    e.counts[b]++;
    e.total++;
    if (f.when) e.dated++;
    for (const t of f.threads || []) note(e.id, t);
    if (b === "ink" && !firstInk.has(e.id)) firstInk.set(e.id, f.text);
    if (b === "pencil" && !firstPencil.has(e.id)) firstPencil.set(e.id, f.text);
  }
  const titles = new Map((snap.threads || []).map((t) => [t.id, t.title]));
  // What a person holds is a card, or a pencil fact that is in none: counts.cards is that number (0 when nothing is grouped).
  const carded = new Map();
  for (const c of snap.cards || []) { const e = byId.get(c.entity); if (e && c.members.length) { e.counts.cards++; carded.set(c.entity, (carded.get(c.entity) || 0) + c.members.length); } }
  for (const e of out) if (e.counts.cards) e.counts.cards += e.counts.pencil - (carded.get(e.id) || 0);
  for (const e of out) {
    e.snippet = clip(firstInk.get(e.id) ?? firstPencil.get(e.id) ?? "", 150);
    e.threadIds = [...(threadsOf.get(e.id) || [])];
    e.threads = e.threadIds.map((id) => ({ id, title: titles.get(id) || id }));
  }
  return out;
}

/** Entities grouped by kind in a steady order, biggest first within a kind: [{ kind, title, entities }]. */
export function entityGroups(snap, { query = "", kinds = null } = {}) {
  const q = String(query || "").trim().toLowerCase();
  const list = entityIndex(snap).filter((e) => (!kinds || kinds.includes(e.kind)) && (!q || `${e.title} ${e.id} ${e.snippet}`.toLowerCase().includes(q)));
  const groups = new Map();
  for (const e of list) { if (!groups.has(e.kind)) groups.set(e.kind, []); groups.get(e.kind).push(e); }
  const order = (k) => { const i = KIND_ORDER.indexOf(k); return i < 0 ? 99 : i; };
  return [...groups].sort((a, b) => order(a[0]) - order(b[0])).map(([kind, entities]) => ({ kind, title: KIND_TITLE[kind] || kind, entities: entities.sort((a, b) => b.total - a.total || a.title.localeCompare(b.title)) }));
}

/** One entity's page: its facts in the order to trust them (open, ink, pencil), its ideas and where its threads go. */
export function entityPage(snap, id) {
  const entity = (snap.entities || []).find((e) => e.id === id);
  if (!entity) return null;
  const facts = (snap.facts || []).filter((f) => f.entity === id);
  const ofBucket = (b) => facts.filter((f) => bucketOf(f.status) === b);
  const threads = (snap.threads || []).filter((t) => (t.entities || []).includes(id) || facts.some((f) => (f.threads || []).includes(t.id)));
  const needle = new RegExp(`\\b${String(entity.title).replace(/^The /, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
  const ideas = (snap.ideas || []).filter((i) => needle.test(i.text || "") || (i.threads || []).some((t) => threads.some((x) => x.id === t) && false));
  const pencil = ofBucket("pencil");
  const byId = new Map(pencil.map((f) => [f.id, f]));
  const cards = (snap.cards || []).filter((c) => c.entity === id).map((c) => ({ id: c.id, title: c.title, facts: c.members.map((m) => byId.get(m)).filter(Boolean) })).filter((c) => c.facts.length);
  const carded = new Set(cards.flatMap((c) => c.facts.map((f) => f.id)));
  return { entity, open: ofBucket("open"), ink: ofBucket("ink"), pencil, cards, loose: pencil.filter((f) => !carded.has(f.id)), cut: facts.filter((f) => f.status === "cut"), threads, ideas };
}

// ---- search

const WHERE = {
  fact: (x) => x.id,
  beat: (x) => `beat:${x.id}`,
  idea: (x) => `idea:${x.id}`,
  question: (x) => `question:${x.id}`,
  thread: (x) => `thread:${x.id}`,
  entity: (x) => `entity:${x.id}`,
  scene: (x) => `scene:${x.id}`,
  chapter: (x) => `chapter:${x.id}`,
};

/**
 * Search the whole story: every word must appear somewhere in an item's id, title or words. Titles and ids rank above
 * words, ink above pencil. Returns [{ kind, id, target, title, snippet, status, by, score }] best first.
 */
export function searchAll(snap, query, { limit = 40 } = {}) {
  const terms = String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const out = [];
  // Pages you navigate by rank a little above the facts that merely mention them.
  const BOOST = { entity: 2, thread: 1, chapter: 0.6, question: 0.6 };
  const consider = (kind, x, title, text, status, by) => {
    const head = `${x.id} ${title}`.toLowerCase();
    const body = String(text || "").toLowerCase();
    let score = BOOST[kind] || 0;
    for (const t of terms) {
      if (head.includes(t)) score += 3;
      else if (body.includes(t)) score += 1;
      else return;
    }
    if (bucketOf(status) === "ink") score += 0.5;
    else if (bucketOf(status) === "open") score += 0.4;
    out.push({ kind, id: x.id, target: WHERE[kind](x), title: title || x.id, snippet: clip(text, 160), status: status || null, by: by || null, score });
  };
  for (const e of snap.entities || []) consider("entity", e, e.title, e.notes ? Object.values(e.notes).join(" ") : "", null, null);
  for (const t of snap.threads || []) consider("thread", t, t.title, `${t.text || ""} ${t.impulse || ""} ${t.doom || ""}`, t.status, t.by);
  for (const q of snap.questions || []) consider("question", q, q.title, q.text, q.status, q.by);
  for (const s of snap.scenes || []) consider("scene", s, s.title, s.episode, s.state === "approved" ? "decided" : s.inCanon ? "provisional" : "sketch", null);
  for (const c of snap.chapters || []) {
    consider("chapter", c, `Chapter ${c.n} · ${c.title}`, `${c.text || ""} ${c.learn || ""}`, c.status, c.by);
    for (const b of c.beats || []) consider("beat", b, "", b.text, b.status, b.by);
  }
  for (const i of snap.ideas || []) consider("idea", i, "", i.text, i.status, i.by);
  const entityTitle = new Map((snap.entities || []).map((e) => [e.id, e.title]));
  for (const f of snap.facts || []) {
    if (f.status === "cut") continue;
    consider("fact", f, entityTitle.get(f.entity) || f.entity, f.text, f.status, f.by);
  }
  return out.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}

// ---- not placed in time

/**
 * The facts the strip can't place, for one lane (or every lane), grouped by entity: [{ entity, title, facts }].
 * @param {{ unplaced: object[] }} tl  buildTimeline()'s result
 */
export function unplacedGroups(snap, tl, lane = "all") {
  const titles = new Map((snap.entities || []).map((e) => [e.id, e.title]));
  const groups = new Map();
  for (const u of tl.unplaced || []) {
    if (lane !== "all" && u.lane !== lane) continue;
    if (!groups.has(u.entity)) groups.set(u.entity, []);
    groups.get(u.entity).push(u);
  }
  const rank = { open: 0, ink: 1, pencil: 2 };
  return [...groups].map(([entity, facts]) => ({ entity, title: titles.get(entity) || entity, facts: facts.sort((a, b) => (rank[bucketOf(a.status)] ?? 3) - (rank[bucketOf(b.status)] ?? 3)) })).sort((a, b) => b.facts.length - a.facts.length || a.title.localeCompare(b.title));
}

// ---- what changed, and what the imports disagreed with

const KIND_WORD = { decision: "your words", import: "Claude's import", timeline: "your edits", merge: "Claude's merge" };

/** Every decision record, newest first, with what it holds. */
export function recentDecisions(snap) {
  return [...(snap.decisions || [])].sort((a, b) => b.id.localeCompare(a.id)).map((d) => ({
    id: d.id, date: d.date, title: d.title, kind: d.kind, kindWord: KIND_WORD[d.kind] || d.kind,
    changes: (d.changes || []).length, conflicts: (d.conflicts || []).length, quoted: (d.quotes || []).length,
  }));
}

/** One record in full: what was asked, her words, the conflicts, and its changes grouped by what was done. */
export function recordPage(snap, id) {
  const d = (snap.decisions || []).find((x) => x.id === id);
  if (!d) return null;
  const known = new Set([...(snap.facts || []).map((f) => f.id), ...(snap.ideas || []).map((i) => i.id), ...(snap.threads || []).map((t) => t.id), ...(snap.questions || []).map((q) => q.id), ...(snap.chapters || []).flatMap((c) => [c.id, ...(c.beats || []).map((b) => b.id)])]);
  const byVerb = new Map();
  for (const ch of d.changes || []) {
    if (!byVerb.has(ch.verb)) byVerb.set(ch.verb, []);
    byVerb.get(ch.verb).push({ id: ch.target, rest: ch.rest || "", exists: known.has(ch.target) });
  }
  return { ...d, kindWord: KIND_WORD[d.kind] || d.kind, groups: [...byVerb].map(([verb, targets]) => ({ verb, targets })) };
}

// ---- Claude's merges (tools/story/merge.mjs): pieces of one thing made one, each for her to accept, edit or undo

/** The live merge that made an item, if any: { ref, kept, why, pieces: [{ id, text, ... }], accepted, edited }. */
export function mergeFor(snap, id) {
  return (snap.merges || []).find((m) => m.kept === id && m.state === "live") || null;
}

/**
 * The merges she can still act on, grouped by the file they are in: [{ key, title, merges }], the ones not yet marked
 * "looks right" first. `toCheck` counts the live merges she has not looked at; `pieces` the items they replaced.
 */
export function mergesPage(snap) {
  const titles = new Map([...(snap.entities || []).map((e) => [e.id, e.title]), ...(snap.ideas || []).map((i) => [i.topic, `Ideas: ${i.topic}`])]);
  const text = new Map([...(snap.facts || []).map((f) => [f.id, f.text]), ...(snap.ideas || []).map((i) => [i.id, i.text])]);
  const live = (snap.merges || []).filter((m) => m.state === "live");
  const groups = new Map();
  for (const m of live) {
    const key = m.kind === "idea" ? `ideas:${(snap.ideas || []).find((i) => i.id === m.kept)?.topic || "ideas"}` : m.kept.split(".")[0];
    if (!groups.has(key)) groups.set(key, { key, title: m.kind === "idea" ? `Ideas · ${key.slice(6)}` : titles.get(key) || key, merges: [] });
    groups.get(key).merges.push({ ...m, text: text.get(m.kept) || "" });
  }
  const list = [...groups.values()].map((g) => ({ ...g, merges: g.merges.sort((a, b) => Number(a.accepted) - Number(b.accepted) || a.ref.localeCompare(b.ref, "en", { numeric: true })) }));
  list.sort((a, b) => b.merges.filter((m) => !m.accepted).length - a.merges.filter((m) => !m.accepted).length || a.title.localeCompare(b.title));
  return {
    groups: list,
    live: live.length,
    toCheck: live.filter((m) => !m.accepted).length,
    accepted: live.filter((m) => m.accepted).length,
    byClaude: live.filter((m) => m.passedBy === "claude").length,
    edited: live.filter((m) => m.edited).length,
    undone: (snap.merges || []).filter((m) => m.state === "undone").length,
    pieces: live.reduce((n, m) => n + m.pieces.length, 0),
  };
}

// ---- what is still hers to decide

/** One open fact as the Decisions view shows it. */
function decision(snap, f, titles) {
  const used = (snap.citations?.[f.id] || []).filter((w) => /canon\/(scenes|objectives)\//.test(w.file));
  const due = dueChapter(snap, f.decideBy);
  return {
    id: f.id, entity: f.entity, entityTitle: titles.get(f.entity) || f.entity, text: f.text, candidates: f.candidates || [], decideBy: f.decideBy || null,
    when: f.when || null, known: f.known, told: f.told, due, usedInside: used.length > 0, uses: used,
  };
}

/**
 * Every open fact, in groups by how soon it is needed: [{ key, title, items }].
 *   now    play material relies on it, or it is due by the chapter the table is in
 *   later  due after the horizon: ethereal (D114), an idea of where things could go
 *   event  its deadline is a moment in the story ("before a scene names him"), not a chapter or a Book
 *   none   no deadline written
 */
export function decisionGroups(snap) {
  const horizon = horizonOf(snap);
  const titles = new Map((snap.entities || []).map((e) => [e.id, e.title]));
  const items = (snap.facts || []).filter((f) => f.status === "open").map((f) => decision(snap, f, titles));
  const keyOf = (d) => (d.usedInside || d.due <= horizon ? "now" : d.due !== Infinity ? "later" : d.decideBy ? "event" : "none");
  const names = { now: "Needed now", later: "Later, and ethereal: after this chapter (D114)", event: "Needed when a scene reaches it", none: "No deadline written" };
  const groups = ["now", "later", "event", "none"].map((key) => ({ key, title: names[key], items: items.filter((d) => keyOf(d) === key).sort((a, b) => a.due - b.due || a.entityTitle.localeCompare(b.entityTitle) || a.id.localeCompare(b.id)) }));
  return groups.filter((g) => g.items.length);
}

/**
 * The `when` an answer implies: an open fact's `when` lists one date per candidate, in the candidates' own order, so
 * picking candidate i picks date i; when the two lists differ in length there is no way to tell, and she types it.
 */
export function whenForCandidate(openWhen, candidates, index) {
  const options = String(openWhen || "").split("|").map((s) => s.trim()).filter(Boolean);
  return options.length > 1 && options.length === (candidates || []).length ? options[index] ?? "" : "";
}

// ---- pointing: what a link, the address bar or Claude's pointer names (design/narrative-agent.md §4)

/** The page's views, which a pointer may name instead of an item. */
export const VIEW_NAMES = Object.freeze(["core", "play", "strip", "entities", "web", "episodes", "decisions", "together"]);
const PANELS = new Set(["recent", "merges", "health", "review", "notes"]);
// A bare id is tried against each kind in this order (a fact id wins, as the inspector's own links do).
const BARE = [["fact", ""], ["scene", "scene:"], ["beat", "beat:"], ["chapter", "chapter:"], ["question", "question:"], ["idea", "idea:"], ["thread", "thread:"], ["entity", "entity:"], ["record", "record:"], ["book", "book:"]];

function refSets(snap) {
  const ids = (list) => new Set((list || []).map((x) => x.id));
  return {
    fact: ids(snap.facts), scene: ids(snap.scenes), beat: new Set((snap.chapters || []).flatMap((c) => (c.beats || []).map((b) => b.id))),
    chapter: ids(snap.chapters), question: ids(snap.questions), idea: ids(snap.ideas), thread: ids(snap.threads),
    entity: ids(snap.entities), record: ids(snap.decisions), book: ids(snap.books),
  };
}

/**
 * The id the page opens for what `raw` names: a fact, scene, beat, chapter, question, idea, thread, person or place,
 * decision record or Book, bare or with its prefix (`scene:…`), or one of the page's views and panels. Null when canon
 * has no such thing (a merged fact's old id, say).
 */
export function itemRef(snap, raw) {
  const id = String(raw ?? "").trim();
  if (!id) return null;
  if (PANELS.has(id) || VIEW_NAMES.includes(id)) return id;
  const sets = refSets(snap);
  const m = id.match(/^([a-z]+):(.+)$/);
  if (m) {
    if (m[1] === "unplaced") return id;
    const kind = m[1] === "event" || m[1] === "reveal" ? "fact" : m[1];
    return sets[kind]?.has(m[2]) ? id : null;
  }
  for (const [kind, prefix] of BARE) if (sets[kind].has(id)) return `${prefix}${id}`;
  return null;
}

/** A few words naming what `ref` (from itemRef) is, for the pointer's card and Claude's "what is she looking at". */
export function itemTitle(snap, ref, { max = 90 } = {}) {
  const clip = (s) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > max ? `${t.slice(0, max - 1)}…` : t; };
  if (!ref) return "";
  if (VIEW_NAMES.includes(ref) || PANELS.has(ref)) return `the ${ref} view`;
  const [kind, ...rest] = ref.includes(":") ? ref.split(":") : ["fact", ref];
  const id = rest.join(":");
  const find = (list) => (list || []).find((x) => x.id === id);
  if (kind === "fact" || kind === "event" || kind === "reveal") {
    const f = find(snap.facts);
    return f ? `${(snap.entities || []).find((e) => e.id === f.entity)?.title || f.entity}: ${clip(f.text)}` : id;
  }
  if (kind === "chapter") { const c = find(snap.chapters); return c ? `Chapter ${c.n} · ${c.title}` : id; }
  if (kind === "beat") { const b = (snap.chapters || []).flatMap((c) => c.beats || []).find((x) => x.id === id); return b ? clip(b.text) : id; }
  if (kind === "idea") return clip(find(snap.ideas)?.text || id);
  if (kind === "book") { const b = find(snap.books); return b ? `Book ${b.numeral} · ${b.title}` : id; }
  if (kind === "record") { const d = find(snap.decisions); return d ? `${d.id} · ${d.title}` : id; }
  const list = { scene: snap.scenes, question: snap.questions, thread: snap.threads, entity: snap.entities }[kind];
  return clip((list || []).find((x) => x.id === id)?.title || id);
}

// ---- a person's file (Ingram, 2026-10-31: "an actual file on an actual person, age, ancestry, profession ... designed to answer
// critical questions the moment it gets read"; D101: a public side and a private side, and a plot-importance rating). A world file's
// "## File" section holds the rows, each citing the facts that say it, under "### Public" (what the table can always find out, guess or
// see) and "### Private" (what they should have a very hard time uncovering). The rating is the head line "importance: N" of the world
// file. What canon can compute (first met, what the table knows, what is still hers to decide) is added here, never written by hand.

/** The public side, in order, whether filled or not: an empty one reads "not filed", which is itself an answer. */
export const PUBLIC_FIELDS = Object.freeze(["Name", "Age", "Gender", "Ancestry", "Profession", "Where", "Known for", "Manner"]);

/** The private side: the truth under the public face. */
export const PRIVATE_FIELDS = Object.freeze(["Truth", "Wants", "Secret", "Hidden past", "Ties", "Allegiance", "Danger", "Breaks on", "Never", "Fate"]);

export const FILE_FIELDS = Object.freeze([...PUBLIC_FIELDS, ...PRIVATE_FIELDS]);

/**
 * What a plot-importance rating tells Claude to do (D101, her words: "how important it is to get ideas right about this character, how much you
 * should defer to me and how critical it is to keep their secrets"). The band edges and the wording are Claude's reading of her sentence.
 */
export const IMPORTANCE_BANDS = Object.freeze([
  { min: 9, label: "Critical", get: "Get every idea right: check it against the whole web before it goes in.", defer: "Propose, never decide: ask her before anything changes.", secrets: "Guard every secret: nothing on the public side, and every scene with them is read for leaks." },
  { min: 7, label: "Major", get: "Check it against what canon holds before it goes in.", defer: "Draft in pencil, tell her, and expect her to correct it.", secrets: "Guard the secrets, and read the scenes that touch them." },
  { min: 4, label: "Supporting", get: "Fit what canon already says; no deeper check.", defer: "Draft freely in pencil and tell her.", secrets: "Keep the secrets; a slip is cheap." },
  { min: 1, label: "Colour", get: "Make it fun and consistent; it can be redone.", defer: "Fill gaps yourself in pencil and say so.", secrets: "Few or none worth guarding." },
]);

/** The band for a rating, or null when it is not a whole number from 1 to 10. */
export function importanceBand(n) {
  const v = typeof n === "number" ? n : /^\d+$/.test(String(n ?? "").trim()) ? Number(n) : NaN;
  if (!Number.isInteger(v) || v < 1 || v > 10) return null;
  return { n: v, ...IMPORTANCE_BANDS.find((b) => v >= b.min) };
}

/**
 * Whether a fact may stand behind a public row: the world already knows it (known some or everyone) or a scene tells the table
 * (told in:<scene>). Anything held by few or nobody and told later is private by nature.
 */
export function isPublicFact(fact) {
  return fact?.known === "some" || fact?.known === "everyone" || /^in:/.test(fact?.told || "");
}

/**
 * A File section's text: an optional "status: sketch · by: claude" first line, then "### Public" and "### Private" headings, each with
 * "Label: value [fact.id, fact.id]" rows. Each row carries the side it sits under; `headed` says which headings were written.
 */
export function parseFile(text) {
  const rows = [];
  const headed = { public: false, private: false };
  let status = null, by = null, side = "public";
  for (const raw of String(text || "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const head = line.match(/^###\s*(public|private)\b/i);
    if (head) { side = head[1].toLowerCase(); headed[side] = true; continue; }
    const meta = !rows.length && line.match(/^status:\s*([a-z]+)(?:\s*·\s*by:\s*([a-z]+))?\s*$/);
    if (meta) { status = meta[1]; by = meta[2] || null; continue; }
    const m = line.match(/^([A-Z][^:]{0,39}):\s*(.*?)\s*(?:\[([^\]]*)\])?$/);
    if (m) rows.push({ label: m[1].trim(), value: m[2].trim(), cites: m[3] ? m[3].split(",").map((c) => c.trim()).filter(Boolean) : [], side });
  }
  return { status, by, rows, headed };
}

const firstSentence = (text, n = 240) => {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  const end = t.search(/[.!?](\s|$)/);
  const s = end > 0 ? t.slice(0, end + 1) : t;
  return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;
};

/** One person's file: both sides (every standard field present, empty if unfiled), the rating, then what canon computes about them. */
export function personFile(snap, id) {
  const entity = (snap.entities || []).find((e) => e.id === id);
  if (!entity) return null;
  const parsed = parseFile(entity.notes?.File);
  const side = (name, fields) => {
    const mine = parsed.rows.filter((r) => r.side === name);
    const byLabel = new Map(mine.map((r) => [r.label.toLowerCase(), r]));
    return [
      ...fields.map((label) => byLabel.get(label.toLowerCase()) || { label, value: "", cites: [], side: name, unfiled: true }),
      ...mine.filter((r) => !fields.some((f) => f.toLowerCase() === r.label.toLowerCase())),
    ];
  };
  const facts = (snap.facts || []).filter((f) => f.entity === id && f.status !== "cut");
  const order = snap.order || {};
  let first = null;
  for (const f of facts) {
    const at = f.told === "start" ? "start" : /^in:/.test(f.told || "") ? f.told.slice(3) : null;
    const o = at === "start" ? -1 : at ? order[at] : undefined;
    if (o !== undefined && (!first || o < first.o)) first = { at, o };
  }
  const scene = first && first.at !== "start" ? (snap.scenes || []).find((s) => s.id === first.at) : null;
  const openFacts = facts.filter((f) => f.status === "open").map((f) => ({ id: f.id, text: firstSentence(f.text), candidates: f.candidates || [], decideBy: f.decideBy || null }));
  return {
    entity, status: parsed.status, by: parsed.by, filed: parsed.rows.length > 0,
    importance: importanceBand(entity.importance), importanceRaw: entity.importance ?? null,
    publicRows: side("public", PUBLIC_FIELDS),
    privateRows: side("private", PRIVATE_FIELDS),
    firstMet: first ? (first.at === "start" ? "known from the start" : scene ? `${scene.title}${scene.episode ? ` (${scene.episode})` : ""}` : first.at) : null,
    firstMetId: first ? first.at : null,
    told: facts.filter((f) => f.told === "start" || /^in:/.test(f.told || "")).length,
    held: facts.filter((f) => f.told === "later").length,
    open: openFacts.length,
    openFacts,
    total: facts.length,
  };
}

/**
 * One passage of her words, split for the page so it is never cut mid-sentence (D115: a passage cut at 900 characters
 * ended on a line of Claude's she was quoting, and read as a note): whole paragraphs up to about `limit` characters in
 * `head` (always at least the first), the rest in `rest`.
 */
export function quoteParts(q, limit = 900) {
  const paras = String(q).split(/\n\s*\n/);
  let shown = 0, n = 0;
  while (n < paras.length && (n === 0 || shown + paras[n].length <= limit)) shown += paras[n++].length;
  return { head: paras.slice(0, n).join("\n\n"), rest: paras.slice(n).join("\n\n") };
}
