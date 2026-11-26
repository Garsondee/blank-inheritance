/**
 * The story's web (design/linked-story.md, D098): which things in canon are about which other things.
 *
 * Canon already holds one file per person, place, group and thing, but a fact is plain words, so nothing told you that
 * Kiri's facts are about Manako, or that Vetch stands on eighteen GM Book pages. This module reads those links out of
 * what is already written, and gathers the links that are already structured (a payoff, a thread, a road to an answer,
 * a scene's facts) into one typed graph, so every reader (Claude's research tools, the Timeline, the Foundry Codex) sees
 * the same web.
 *
 * Two kinds of link, never mixed up:
 *   - HARD links are things someone wrote down as a link: a fact's `payoff`, a thread's entities, a question's roads, a
 *     scene beat's facts, a Book page's cast.
 *   - SOFT links are names found in words. Every entity says what it is called (its title and the `names:` line of its
 *     file), and any text that uses one of those names is linked to it. A soft link is evidence, shown with the words
 *     that made it, never a claim that the story says more than it does.
 *
 * Pure: plain data in, plain data out, nothing from Node or Foundry, so the Timeline page can import it as it is.
 */

// ---- names ------------------------------------------------------------------------------------------------------

/** `names:` is a comma-separated list; a name with a leading minus takes a default name away. */
export function parseNames(raw) {
  const add = [];
  const drop = [];
  for (const part of String(raw ?? "").split(",")) {
    const n = part.trim().replace(/\s+/g, " ");
    if (!n) continue;
    if (n.startsWith("-")) { const d = n.slice(1).trim(); if (d) drop.push(d); } else add.push(n);
  }
  return { add, drop };
}

/** The one name every entity has without saying so: its title, with a leading "The" or "A" in lower case ("the Soldier"). */
export function defaultNames(title) {
  const t = String(title ?? "").trim().replace(/\s+/g, " ");
  if (!t) return [];
  return [t.replace(/^(The|A|An) /, (m) => m.toLowerCase())];
}

/** Every name an entity goes by: its title, then the names its file lists, less any it takes away. De-duplicated, in order. */
export function entityNames({ title, names = [], dropNames = [] }) {
  const dropped = new Set(dropNames);
  const out = [];
  for (const n of [...defaultNames(title), ...names]) if (!dropped.has(n) && !out.includes(n)) out.push(n);
  return out;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isLower = (s) => /^\p{Ll}/u.test(s);
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * A name written with a lower-case first letter ("the party") matches either case of that letter, because it may begin a
 * sentence. A name written with a capital ("Watcher", "SAP") matches only as written, so a common word that happens to
 * be a name does not link every time it is used.
 */
export function buildNameIndex(entities) {
  const entries = [];
  const owners = new Map();
  for (const e of entities) {
    for (const name of entityNames(e)) {
      const loose = isLower(name);
      const key = loose ? lowerFirst(name) : name;
      if (!owners.has(key)) owners.set(key, new Set());
      owners.get(key).add(e.id);
      if (owners.get(key).size === 1) entries.push({ name, key, entity: e.id, loose });
    }
  }
  const clashes = [...owners].filter(([, set]) => set.size > 1).map(([key, set]) => ({ name: key, entities: [...set] }));
  const byKey = new Map(entries.map((x) => [x.key, x]));
  const parts = [...entries].sort((a, b) => b.name.length - a.name.length || a.name.localeCompare(b.name)).map((x) => {
    const first = x.name.charAt(0);
    return x.loose ? `[${first}${first.toUpperCase()}]${escapeRe(x.name.slice(1))}` : escapeRe(x.name);
  });
  const regex = parts.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(?:${parts.join("|")})(?![\\p{L}\\p{N}_])`, "gu") : null;
  return { entries, byKey, clashes, regex, size: entries.length };
}

/** Every use of a known name in `text`, left to right, longest name first: [{ entity, name, start, end }]. */
export function findMentions(text, index) {
  const s = String(text ?? "");
  if (!index?.regex || !s) return [];
  const out = [];
  index.regex.lastIndex = 0;
  for (const m of s.matchAll(index.regex)) {
    const hit = index.byKey.get(m[0]) || index.byKey.get(lowerFirst(m[0]));
    if (hit) out.push({ entity: hit.entity, name: hit.name, start: m.index, end: m.index + m[0].length });
  }
  return out;
}

/** The entities `text` names, with how often and by what: Map(entity -> { count, names: [..] }). `exclude` leaves one out (a file's own subject). */
export function mentionedEntities(text, index, { exclude = null } = {}) {
  const out = new Map();
  for (const m of findMentions(text, index)) {
    if (m.entity === exclude) continue;
    const cur = out.get(m.entity) || { count: 0, names: [] };
    cur.count++;
    if (!cur.names.includes(m.name)) cur.names.push(m.name);
    out.set(m.entity, cur);
  }
  return out;
}

/** The text cut into pieces for drawing: [{ text }] and, where a name was found, [{ text, entity }]. Joined, they are `text` exactly. */
export function linkify(text, index, { exclude = null } = {}) {
  const s = String(text ?? "");
  const out = [];
  let at = 0;
  for (const m of findMentions(s, index)) {
    if (m.entity === exclude) continue;
    if (m.start > at) out.push({ text: s.slice(at, m.start) });
    out.push({ text: s.slice(m.start, m.end), entity: m.entity });
    at = m.end;
  }
  if (at < s.length) out.push({ text: s.slice(at) });
  return out;
}

// ---- the graph --------------------------------------------------------------------------------------------------

/** Every kind of link there is, with the words the pages use for it. `hard` links were written down; the rest were read from words. */
export const EDGE_TYPES = Object.freeze({
  mentions: { label: "names", hard: false },
  says: { label: "her words name", hard: false },
  about: { label: "is about", hard: true },
  thread: { label: "belongs to the thread", hard: true },
  "pays-off": { label: "pays off", hard: true },
  truth: { label: "the truth is", hard: true },
  answers: { label: "answers", hard: true },
  misdirects: { label: "misleads toward", hard: true },
  road: { label: "is a road to", hard: true },
  raised: { label: "is raised in", hard: true },
  "answered-in": { label: "is answered in", hard: true },
  tells: { label: "tells the table", hard: true },
  relies: { label: "relies on", hard: true },
  "told-in": { label: "is told in", hard: true },
  reveals: { label: "reveals", hard: true },
  "happens-in": { label: "happens in", hard: true },
  clock: { label: "is a step of", hard: true },
  became: { label: "became", hard: true },
  follows: { label: "follows", hard: true },
  cites: { label: "a decision changed", hard: true },
  stages: { label: "is on stage in", hard: true },
  serves: { label: "serves", hard: true },
  placed: { label: "is set in", hard: true },
});

export const NODE_TYPES = Object.freeze(["entity", "fact", "thread", "question", "idea", "chapter", "beat", "scene", "decision", "rant", "page", "objective"]);

/** `type:id`, the one way any node is named in the graph. */
export const nodeOf = (type, id) => `${type}:${id}`;
export const typeOf = (node) => String(node).slice(0, String(node).indexOf(":"));
export const idOf = (node) => String(node).slice(String(node).indexOf(":") + 1);
/** The entity a fact belongs to: a fact id is entity.slug. */
export const entityOfFact = (factId) => String(factId).split(".")[0];

/** What a `told:` value names, as a node (`in:episode-c1e1--the-errand` is a scene, `in:chapter-06` a chapter, anything else a beat), or null. */
function toldNode(told, known) {
  if (!/^in:/.test(told || "")) return null;
  const id = told.slice(3);
  if (known.scenes.has(id)) return nodeOf("scene", id);
  if (known.chapters.has(id)) return nodeOf("chapter", id);
  if (known.beats.has(id)) return nodeOf("beat", id);
  return null;
}

/**
 * Every link in the story as typed edges.
 *
 * input (all plain arrays; any may be missing):
 *   entities  [{ id, title, kind, names, dropNames }]
 *   facts     [{ id, text, status, threads, payoff, truth, told, about }]
 *   threads   [{ id, title, text, impulse, doom, entities, clocks: [{ items }], byBook }]
 *   questions [{ id, title, text, answer, misdirect, raised, answered, roads: [{ fact }] }]
 *   ideas     [{ id, text, became, threads }]
 *   chapters  [{ id, title, text, beats: [{ id, text, threads, reveals, scene }] }]
 *   scenes    [{ id, title, note, after, facts, gmFacts }]       the plan's rows, with the facts their beats tell and rely on
 *   decisions [{ id, kind, quotes, changes: [{ verb, target }] }]
 *   rants     [{ id, quotes }]                                      Ingram's rants (canon/sources/S002.md), one per entry
 *   pages     [{ id, title, text, cast, backdrop, serves }]          GM Book pages; cast is entity ids already
 *   objectives[{ id, facts }]
 *
 * Returns { edges: [{ from, to, type, via? }], index }. `via` is the evidence: the name a soft link was read from.
 */
export function buildLinkGraph(input = {}) {
  const entities = input.entities || [];
  const index = buildNameIndex(entities);
  const known = {
    entities: new Set(entities.map((e) => e.id)),
    facts: new Set((input.facts || []).map((f) => f.id)),
    threads: new Set((input.threads || []).map((t) => t.id)),
    questions: new Set((input.questions || []).map((q) => q.id)),
    ideas: new Set((input.ideas || []).map((i) => i.id)),
    chapters: new Set((input.chapters || []).map((c) => c.id)),
    beats: new Set((input.chapters || []).flatMap((c) => (c.beats || []).map((b) => b.id))),
    scenes: new Set((input.scenes || []).map((s) => s.id)),
  };
  const edges = [];
  const seen = new Set();
  const add = (from, to, type, via = null) => {
    if (!from || !to || from === to) return;
    const key = `${from}\u0000${to}\u0000${type}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push(via ? { from, to, type, via } : { from, to, type });
  };
  /** Soft links: every entity the words name, except the one the words belong to. */
  const names = (from, text, ownEntity = null, type = "mentions") => {
    for (const [entity, hit] of mentionedEntities(text, index, { exclude: ownEntity })) add(from, nodeOf("entity", entity), type, hit.names.join(", "));
  };
  const entityNode = (id) => (known.entities.has(id) ? nodeOf("entity", id) : null);
  const itemNode = (id) => {
    if (known.facts.has(id)) return nodeOf("fact", id);
    if (known.beats.has(id)) return nodeOf("beat", id);
    if (known.scenes.has(id)) return nodeOf("scene", id);
    if (known.chapters.has(id)) return nodeOf("chapter", id);
    if (known.threads.has(id)) return nodeOf("thread", id);
    if (known.questions.has(id)) return nodeOf("question", id);
    if (known.ideas.has(id)) return nodeOf("idea", id);
    if (known.entities.has(id)) return nodeOf("entity", id);
    return null;
  };

  for (const f of input.facts || []) {
    const from = nodeOf("fact", f.id);
    const own = entityOfFact(f.id);
    names(from, f.text, own);
    for (const a of f.about || []) add(from, entityNode(a), "about");
    for (const t of f.threads || []) if (known.threads.has(t)) add(from, nodeOf("thread", t), "thread");
    if (f.payoff && known.facts.has(f.payoff)) add(from, nodeOf("fact", f.payoff), "pays-off");
    if (f.truth && known.facts.has(f.truth)) add(from, nodeOf("fact", f.truth), "truth");
    add(from, toldNode(f.told, known), "told-in");
  }
  for (const t of input.threads || []) {
    const from = nodeOf("thread", t.id);
    for (const e of t.entities || []) add(nodeOf("entity", e), from, "thread");
    names(from, [t.title, t.text, t.impulse, t.doom, ...Object.values(t.byBook || {})].filter(Boolean).join("\n"));
    for (const c of t.clocks || []) for (const i of c.items || []) add(itemNode(i), from, "clock");
  }
  for (const q of input.questions || []) {
    const from = nodeOf("question", q.id);
    names(from, [q.title, q.text].filter(Boolean).join("\n"));
    if (q.answer) add(from, itemNode(q.answer), "answers");
    if (q.misdirect) add(from, itemNode(q.misdirect), "misdirects");
    for (const r of q.roads || []) if (r.fact) add(itemNode(r.fact), from, "road");
    if (/^in:/.test(q.raised || "")) add(from, itemNode(q.raised.slice(3)), "raised");
    if (/^in:/.test(q.answered || "")) add(from, itemNode(q.answered.slice(3)), "answered-in");
  }
  for (const i of input.ideas || []) {
    const from = nodeOf("idea", i.id);
    names(from, i.text);
    for (const b of i.became || []) add(from, itemNode(b), "became");
    for (const t of i.threads || []) if (known.threads.has(t)) add(from, nodeOf("thread", t), "thread");
  }
  for (const c of input.chapters || []) {
    names(nodeOf("chapter", c.id), [c.title, c.text].filter(Boolean).join("\n"));
    for (const b of c.beats || []) {
      const from = nodeOf("beat", b.id);
      names(from, b.text);
      for (const t of b.threads || []) if (known.threads.has(t)) add(from, nodeOf("thread", t), "thread");
      for (const r of b.reveals || []) add(from, itemNode(r), "reveals");
      if (b.scene) add(from, itemNode(b.scene.startsWith("episode-") ? b.scene : `episode-${b.scene}`), "happens-in");
      add(from, nodeOf("chapter", c.id), "told-in");
    }
  }
  for (const s of input.scenes || []) {
    const from = nodeOf("scene", s.id);
    names(from, [s.title, s.note, s.text].filter(Boolean).join("\n"));
    for (const f of s.facts || []) add(from, itemNode(f), "tells");
    for (const f of s.gmFacts || []) add(from, itemNode(f), "relies");
    for (const a of s.after || []) add(from, itemNode(a), "follows");
  }
  for (const o of input.objectives || []) for (const f of o.facts || []) add(nodeOf("objective", o.id), itemNode(f), "relies");
  for (const d of input.decisions || []) {
    const from = nodeOf("decision", d.id);
    if (!["import", "merge"].includes(d.kind || "decision")) names(from, (d.quotes || []).join("\n"), null, "says");
    for (const ch of d.changes || []) if (ch.verb !== "approve") add(from, itemNode(ch.target), "cites");
  }
  for (const r of input.rants || []) names(nodeOf("rant", r.id), (r.quotes || []).join("\n"), null, "says");
  for (const p of input.pages || []) {
    const from = nodeOf("page", p.id);
    names(from, p.text);
    for (const e of p.cast || []) add(nodeOf("entity", e), from, "stages");
    if (p.backdrop && known.scenes.has(p.backdrop)) add(from, nodeOf("scene", p.backdrop), "happens-in");
    for (const q of p.serves || []) add(from, itemNode(q), "serves");
    for (const e of p.places || []) add(from, entityNode(e), "placed");
  }
  return { edges, index };
}


// ---- reading the graph ------------------------------------------------------------------------------------------

/**
 * The graph with the lookups every question below needs, built once: adjacency by node, each entity's facts, which
 * entities each scene tells, and how many facts of one entity name another. Everything else takes this, not the raw edges.
 */
export function indexGraph(graph) {
  const adj = new Map();
  const at = (n) => { if (!adj.has(n)) adj.set(n, { out: [], in: [] }); return adj.get(n); };
  for (const e of graph.edges) { at(e.from).out.push(e); at(e.to).in.push(e); }
  const factsByEntity = new Map();
  const note = (map, k, v) => { if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
  for (const n of adj.keys()) if (typeOf(n) === "fact") note(factsByEntity, entityOfFact(idOf(n)), idOf(n));
  const sceneEntities = new Map();
  for (const [n, a] of adj) {
    if (typeOf(n) !== "scene") continue;
    sceneEntities.set(idOf(n), new Set(a.out.filter((e) => e.type === "tells" && typeOf(e.to) === "fact").map((e) => entityOfFact(idOf(e.to)))));
  }
  const pairs = new Map();
  for (const e of graph.edges) {
    if ((e.type === "mentions" || e.type === "about") && typeOf(e.from) === "fact" && typeOf(e.to) === "entity") {
      const a = entityOfFact(idOf(e.from)), b = idOf(e.to);
      if (a === b) continue;
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      pairs.set(key, (pairs.get(key) || 0) + 1);
    }
  }
  return { edges: graph.edges, index: graph.index, adj, factsByEntity, sceneEntities, pairs };
}

const pushNew = (list, v) => { if (!list.includes(v)) list.push(v); };

/** The entities in a thread or question node: those linked straight to it, and the owners of the facts linked to it. */
function membersOf(G, node) {
  const out = new Set();
  const a = G.adj.get(node);
  if (!a) return out;
  for (const e of [...a.in, ...a.out]) {
    const other = e.from === node ? e.to : e.from;
    if (typeOf(other) === "entity") out.add(idOf(other));
    else if (typeOf(other) === "fact") out.add(entityOfFact(idOf(other)));
  }
  return out;
}

/**
 * The entities linked to one entity, strongest first, each with the evidence: `out` are this entity's facts that name
 * the other, `in` the other's facts that name this one, `threads` and `questions` the ones they share, `pages` the Book
 * pages where both stand or are named, `scenes` the scenes that tell something of each.
 */
export function relatedEntities(G, entityId, { limit = 60 } = {}) {
  const me = nodeOf("entity", entityId);
  const rel = new Map();
  const slot = (id) => {
    if (!rel.has(id)) rel.set(id, { entity: id, out: [], in: [], threads: [], questions: [], pages: [], scenes: [] });
    return rel.get(id);
  };
  const myFacts = G.factsByEntity.get(entityId) || [];
  for (const f of myFacts) {
    for (const e of G.adj.get(nodeOf("fact", f))?.out || []) {
      if (typeOf(e.to) === "entity" && (e.type === "mentions" || e.type === "about")) pushNew(slot(idOf(e.to)).out, f);
    }
  }
  for (const e of G.adj.get(me)?.in || []) {
    if (typeOf(e.from) === "fact" && (e.type === "mentions" || e.type === "about")) {
      const other = entityOfFact(idOf(e.from));
      if (other !== entityId) pushNew(slot(other).in, idOf(e.from));
    }
  }
  const myThreads = new Set([...(G.adj.get(me)?.out || []).filter((e) => e.type === "thread").map((e) => e.to)]);
  const myQuestions = new Set();
  for (const f of myFacts) {
    for (const e of G.adj.get(nodeOf("fact", f))?.out || []) {
      if (e.type === "thread" || e.type === "clock") myThreads.add(e.to);
      if (e.type === "road") myQuestions.add(e.to);
    }
    for (const e of G.adj.get(nodeOf("fact", f))?.in || []) if (e.type === "answers" || e.type === "misdirects") myQuestions.add(e.from);
  }
  for (const t of myThreads) for (const m of membersOf(G, t)) if (m !== entityId) pushNew(slot(m).threads, idOf(t));
  for (const q of myQuestions) for (const m of membersOf(G, q)) if (m !== entityId) pushNew(slot(m).questions, idOf(q));
  const myPages = new Set();
  for (const e of G.adj.get(me)?.out || []) if (e.type === "stages") myPages.add(e.to);
  for (const e of G.adj.get(me)?.in || []) if (typeOf(e.from) === "page") myPages.add(e.from);
  for (const p of myPages) {
    const here = new Set();
    for (const e of G.adj.get(p)?.in || []) if (e.type === "stages") here.add(idOf(e.from));
    for (const e of G.adj.get(p)?.out || []) if (e.type === "mentions" && typeOf(e.to) === "entity") here.add(idOf(e.to));
    for (const h of here) if (h !== entityId) pushNew(slot(h).pages, idOf(p));
  }
  for (const [scene, ents] of G.sceneEntities) if (ents.has(entityId)) for (const o of ents) if (o !== entityId) pushNew(slot(o).scenes, scene);
  const scored = [...rel.values()].map((r) => ({
    ...r,
    strength: r.out.length + r.in.length + 2 * r.threads.length + 2 * r.questions.length + 1.5 * r.pages.length + r.scenes.length,
  }));
  return scored.filter((r) => r.strength > 0).sort((a, b) => b.strength - a.strength || a.entity.localeCompare(b.entity)).slice(0, limit);
}

/**
 * The Book pages an entity stands on, is the place of, or is named on: [{ page, how: "stands" | "set" | "named" }], in that order.
 * A person stands on a page; a place is where a page is set; anything else is only named.
 */
export function appearances(G, entityId) {
  const me = nodeOf("entity", entityId);
  const out = new Map();
  for (const e of G.adj.get(me)?.out || []) if (e.type === "stages") out.set(idOf(e.to), "stands");
  for (const e of G.adj.get(me)?.in || []) if (typeOf(e.from) === "page" && e.type === "placed") out.set(idOf(e.from), "set");
  for (const e of G.adj.get(me)?.in || []) if (typeOf(e.from) === "page" && !out.has(idOf(e.from))) out.set(idOf(e.from), "named");
  const rank = { stands: 0, set: 1, named: 2 };
  return [...out].map(([page, how]) => ({ page, how })).sort((a, b) => rank[a.how] - rank[b.how]);
}

/** The scenes that tell something of an entity (a scene beat cites one of its facts). */
export function scenesTelling(G, entityId) {
  return [...G.sceneEntities].filter(([, ents]) => ents.has(entityId)).map(([scene]) => scene);
}

/** Her words (decisions and rants) that name an entity: [{ node, via }], `via` being the name that matched. */
export function wordsAbout(G, entityId) {
  return (G.adj.get(nodeOf("entity", entityId))?.in || []).filter((e) => e.type === "says").map((e) => ({ node: e.from, via: e.via }));
}

/** The ideas that name an entity (an idea is pencil, never a fact): [{ id, via }], `via` being the name that matched. */
export function ideasAbout(G, entityId) {
  return (G.adj.get(nodeOf("entity", entityId))?.in || []).filter((e) => e.type === "mentions" && typeOf(e.from) === "idea").map((e) => ({ id: idOf(e.from), via: e.via }));
}

/** Everything that points at `node`, with how: what leans on it. */
export function dependents(G, node) {
  return (G.adj.get(node)?.in || []).map((e) => ({ from: e.from, type: e.type, via: e.via || null }));
}

/** A small neighbourhood for drawing: the centre, its strongest related entities, and the weight of every link among them. */
export function neighbourhood(G, entityId, { limit = 14 } = {}) {
  const related = relatedEntities(G, entityId, { limit });
  const nodes = [entityId, ...related.map((r) => r.entity)];
  const set = new Set(nodes);
  const links = related.map((r) => ({ a: entityId, b: r.entity, weight: r.strength, centre: true }));
  for (const [key, weight] of G.pairs) {
    const [a, b] = key.split("|");
    if (a !== entityId && b !== entityId && set.has(a) && set.has(b)) links.push({ a, b, weight, centre: false });
  }
  return { center: entityId, nodes, related, links };
}
