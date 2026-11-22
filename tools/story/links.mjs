// The story's web, built from canon (design/linked-story.md, D098): everything in canon and the GM Book gathered as the
// plain data module core/story-links.mjs reads, and the graph that comes out. The Timeline's snapshot, `story context`,
// `story research`, `story ripple` and the Foundry Codex all read it through here, so they cannot disagree.
import { ROOT, loadModel } from "./lib.mjs";
import { quotesOf } from "./format.mjs";
import { loadRants } from "./rants.mjs";
import { bookIndex } from "./book-index.mjs";
import { parseSceneNote } from "../../module/blank-inheritance/scripts/core/timeline-play.mjs";
import { appearances, buildLinkGraph, buildNameIndex, findMentions, ideasAbout, indexGraph, relatedEntities, scenesTelling, wordsAbout } from "../../module/blank-inheritance/scripts/core/story-links.mjs";

/** Every string a JSON document holds, joined: the words of a scene or a check, for finding names in. */
export function stringsOf(value, out = []) {
  if (typeof value === "string") { if (value.length > 2 && /\s/.test(value)) out.push(value); }
  else if (Array.isArray(value)) for (const v of value) stringsOf(v, out);
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (!/^(id|ref|file|type|kind|\$schema|hash)$/.test(k)) stringsOf(v, out);
  return out;
}

/** The plan's `After:` tokens as scene ids (the `episode-` prefix may be left off; `group:` tokens and unknown names are dropped). */
function afterOf(note, sceneIds) {
  return parseSceneNote(note).after
    .filter((t) => !/^group:/.test(t))
    .map((t) => (sceneIds.has(t) ? t : sceneIds.has(`episode-${t}`) ? `episode-${t}` : null))
    .filter(Boolean);
}

/** The inputs of buildLinkGraph, read from the model of canon. */
export function linkInputs(model, root = ROOT) {
  const names = buildNameIndex(model.world.map((e) => ({ id: e.id, title: e.title, names: e.names || [], dropNames: e.dropNames || [] })));
  const book = bookIndex(root, { entityIds: new Set(model.world.map((e) => e.id)), resolve: (text) => findMentions(text, names)[0]?.entity || null });
  const rants = loadRants(root);
  const sceneIds = new Set(model.plan.map((r) => r.scene));
  const canonScenes = new Map(model.scenes.map((s) => [s.id, s]));
  const inputs = {
    entities: model.world.map((e) => ({ id: e.id, title: e.title, kind: e.kind, names: e.names || [], dropNames: e.dropNames || [] })),
    facts: model.world.flatMap((e) => e.facts.filter((f) => f.status !== "cut").map((f) => ({
      id: f.id, text: f.text, status: f.status, threads: f.threads, payoff: f.payoff, truth: f.truth, told: f.told, about: f.about || [],
    }))),
    threads: (model.threads || []).map((t) => ({ id: t.id, title: t.title, text: t.text, impulse: t.impulse, doom: t.doom, entities: t.entities, clocks: t.clocks, byBook: t.byBook })),
    questions: (model.questions || []).map((q) => ({ id: q.id, title: q.title, text: q.text, answer: q.answer, misdirect: q.misdirect, raised: q.raised, answered: q.answered, roads: q.roads })),
    ideas: (model.ideas || []).map((i) => ({ id: i.id, text: i.text, became: i.became, threads: i.threads })),
    chapters: (model.chapters || []).map((c) => ({ id: c.id, title: c.title, text: c.text, beats: c.beats.map((b) => ({ id: b.id, text: b.text, threads: b.threads, reveals: b.reveals, scene: b.scene || null })) })),
    scenes: model.plan.map((r) => {
      const s = canonScenes.get(r.scene);
      const beats = s?.json?.beats || [];
      return {
        id: r.scene, title: r.title, note: r.note || "",
        text: s ? stringsOf(s.json).join("\n") : "",
        facts: beats.flatMap((b) => b.facts || []), gmFacts: beats.flatMap((b) => b.gmFacts || []), after: afterOf(r.note, sceneIds),
      };
    }),
    objectives: (model.objectives || []).map((o) => ({ id: o.id, facts: o.json?.facts || [] })),
    decisions: model.decisions.map((d) => ({ id: d.id, kind: d.kind || "decision", quotes: quotesOf(d.text), changes: d.changes })),
    rants: rants.map((r) => ({ id: r.id, quotes: r.quotes })),
    pages: book.pages.map((p) => ({ id: p.id, title: p.title, text: [p.title, p.point, p.where, p.text].filter(Boolean).join("\n"), cast: p.castEntities, backdrop: p.backdrop, serves: [], places: p.place ? [p.place] : [] })),
  };
  return { inputs, book, rants };
}

const cache = new WeakMap();

/** { graph, G, inputs, book, rants }: the web of canon, built once per model. */
export function linkGraph(model = loadModel(), root = ROOT) {
  if (cache.has(model)) return cache.get(model);
  const { inputs, book, rants } = linkInputs(model, root);
  const graph = buildLinkGraph(inputs);
  const out = { graph, G: indexGraph(graph), inputs, book, rants };
  cache.set(model, out);
  return out;
}

// ---- what a reader asks of the web ------------------------------------------------------------------------------

const STOP_QUOTE = 700;
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** The paragraphs of `quotes` that name `entityId`, each with the names that matched. */
function parasNaming(quotes, entityId, index) {
  const out = [];
  for (const q of quotes) for (const para of q.split(/\n{2,}/)) {
    const hit = findMentions(para, index).filter((m) => m.entity === entityId);
    if (hit.length) out.push({ text: clip(para.trim(), STOP_QUOTE), names: [...new Set(hit.map((h) => h.name))] });
  }
  return out;
}

/**
 * Everything the web says about one entity, ready to print or draw:
 *   related   the entities linked to it, strongest first, each with the evidence (see core relatedEntities)
 *   pages     the Book pages it stands on or is named on, with where and when
 *   scenes    the scenes that tell something of it
 *   words     her words (decisions, then rants) that name it: [{ id, kind, date, title, via, paras }], newest first
 *   ideas     the ideas that name it (pencil, never facts): [{ id, state, by, via, text }], live ones first
 */
export function entityWeb(model, entityId, { relatedLimit = 12, wordsLimit = 10, ideasLimit = 12 } = {}) {
  const { G, graph, book, rants, inputs } = linkGraph(model);
  const pageById = new Map(book.pages.map((p) => [p.id, p]));
  const decisions = new Map(model.decisions.map((d) => [d.id, d]));
  const rantById = new Map(rants.map((r) => [r.id, r]));
  const quotesOfDecision = new Map(inputs.decisions.map((d) => [d.id, d.quotes]));
  const words = [];
  for (const w of wordsAbout(G, entityId)) {
    const kind = w.node.startsWith("rant:") ? "rant" : "decision";
    const id = w.node.slice(w.node.indexOf(":") + 1);
    const rec = kind === "rant" ? rantById.get(id) : decisions.get(id);
    if (!rec) continue;
    const quotes = kind === "rant" ? rec.quotes : quotesOfDecision.get(id) || [];
    const paras = parasNaming(quotes, entityId, graph.index);
    if (paras.length) words.push({ id, kind, date: rec.date, title: rec.title, via: w.via, paras });
  }
  words.sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.id.localeCompare(a.id));
  const ideaById = new Map((model.ideas || []).map((i) => [i.id, i]));
  const ideaRank = { live: 0, parked: 1, adopted: 2, rejected: 3 };
  const ideas = ideasAbout(G, entityId)
    .map((h) => { const i = ideaById.get(h.id); return i ? { id: i.id, state: i.state || "live", status: i.status || "sketch", by: i.by || null, via: h.via, text: clip(String(i.text || ""), 240) } : null; })
    .filter(Boolean)
    .sort((a, b) => (ideaRank[a.state] ?? 1) - (ideaRank[b.state] ?? 1) || a.id.localeCompare(b.id));
  return {
    related: relatedEntities(G, entityId, { limit: relatedLimit }),
    pages: appearances(G, entityId).map((a) => ({ ...a, ...(pageById.get(a.page) ? { title: pageById.get(a.page).title, episode: pageById.get(a.page).episode, status: pageById.get(a.page).status, where: pageById.get(a.page).where, when: pageById.get(a.page).when } : {}) })),
    scenes: scenesTelling(G, entityId),
    words: words.slice(0, wordsLimit),
    wordsTotal: words.length,
    ideas: ideas.slice(0, ideasLimit),
    ideasTotal: ideas.length,
  };
}
