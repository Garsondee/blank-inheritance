// Canon as plain data (design/plot-timeline.md §4): what the timeline page and the core timeline model read.
//
// {
//   version, presentYear, now: { chapter }, canonHash,
//   books:     [{ id, book, numeral, title, from, to, text, rows, status, by, source }]
//   entities:  [{ id, title, kind, notes }]
//   facts:     [{ id, entity, text, status, by, source, known, told, when, payoff, threads, heldBy, isTrue, truth,
//                 candidates, decideBy, retire, zone, origin }]
//   decisions: [{ id, date, title, kind, quotes: [paragraphs of her words], changes: [{ verb, target, rest }] }]
//   scenes:    [{ id, title, episode, chapter, day, time, state, inCanon, beats: [{ id, title, facts, gmFacts }] }]  (the plan's rows)
//   chapters:  [{ id, n, title, book, rank, text, status, by, source, beats: [{ id, text, status, by, source, kind, pace, threads, when }] }]
//   threads, questions, ideas: as tools/story/plot.mjs reads them, without line numbers
//   citations: { id: [{ file, at, as }] }
//   web:       { entityId: { related, links, pages, scenes, words, wordsTotal } }   the story's links (design/linked-story.md)
//   pages, book, rants   the GM Book's pages and cast, and Ingram's rants, so the page can say where things stand and what she said
//   order:     { id: seq }   play order across the campaign (lib.mjs#playOrder)
// }
import fs from "node:fs";
import { reportsView } from "./reports.mjs";
import path from "node:path";
import crypto from "node:crypto";

import { loadModel, citations, playOrder, NOW_CHAPTER, ROOT } from "./lib.mjs";
import { parseMeta, quotesOf } from "./format.mjs";
import { formatMeta } from "./edit.mjs";
import { allEdits } from "./daybook.mjs";
import { mergesOf, parseWas, itemHash, resolveAlias, reviewsOf } from "./merges.mjs";
import { coreView } from "./core.mjs";
import { PRESENT_YEAR } from "../../module/blank-inheritance/scripts/core/timeline-when.mjs";
import { neighbourhood } from "../../module/blank-inheritance/scripts/core/story-links.mjs";
import { entityWeb, linkGraph } from "./links.mjs";

export { quotesOf };

/**
 * What an import record says it kept out or softened, one string per bullet in its "## Conflicts" section, so the
 * timeline can put each in front of Ingram instead of leaving it in a Markdown file (D079). Bold marks are dropped.
 */
export function conflictsOf(text) { return bulletsOf(text, "Conflicts"); }

/** The bullets of one "## Heading" section of a record, each as one string (a bullet may run over several lines). */
export function bulletsOf(text, heading) {
  const lines = String(text).replace(/\r\n/g, "\n").split("\n");
  let on = false;
  let fence = false;
  const block = [];
  for (const line of lines) {
    if (/^```/.test(line)) fence = !fence;
    if (!fence && /^## /.test(line)) { on = line.trim() === `## ${heading}`; continue; }
    if (on) block.push(line);
  }
  const out = [];
  let open = false;
  for (const line of block) {
    if (/^- /.test(line)) { out.push(line.slice(2).trim()); open = true; }
    else if (!line.trim()) open = false;
    else if (open && /^\s+\S/.test(line)) out[out.length - 1] += ` ${line.trim()}`;
  }
  return out.map((s) => s.replace(/\*\*/g, ""));
}

/**
 * Every merge of Claude's on record (tools/story/merge.mjs), with what the page needs to show it: the pieces as they
 * were, whether the merged item has been edited since, whether she has said it looks right, and why it was made.
 */
export function mergesView(model) {
  const looksRight = new Set(allEdits(model).filter((e) => e.op === "mergeok").map((e) => e.merge));
  const reviews = reviewsOf(model);
  const facts = new Map(model.world.flatMap((e) => e.facts.map((f) => [f.id, f])));
  const ideas = new Map((model.ideas || []).map((i) => [i.id, i]));
  return mergesOf(model).map((m) => {
    const hit = (m.kind === "idea" ? ideas : facts).get(m.kept);
    const now = hit ? itemHash(hit.text, formatMeta(hit.meta, Object.keys(hit.meta))) : null;
    return {
      ref: m.ref, record: m.record, no: m.no, kind: m.kind, kept: m.kept, why: m.why, state: m.state, undone: m.undone,
      pieces: m.absorbed.map((id) => {
        const was = m.was.get(id);
        if (!was) return { id, text: "", by: null, known: null, told: null, when: null };
        const w = parseWas(was);
        let meta = {};
        try { meta = parseMeta(w.meta); } catch { /* the original's meta line is shown as is */ }
        return { id, text: w.text, by: meta.by || null, known: meta.known || null, told: meta.told || null, when: meta.when || null, state: meta.state || null };
      }),
      // Passed by her on the timeline, or by Claude on her word (D113): the page says which.
      accepted: looksRight.has(m.ref) || ["looks right", "edited"].includes(reviews.get(m.ref)?.verdict),
      passedBy: looksRight.has(m.ref) ? "ingram" : ["looks right", "edited"].includes(reviews.get(m.ref)?.verdict) ? "claude" : null,
      review: reviews.get(m.ref) || null,
      edited: Boolean(hit) && now !== m.after,
      gone: !hit,
    };
  });
}

/** A hash of every file under canon/, so a published copy can say which canon it was made from. */
export function canonHash(root = ROOT) {
  const h = crypto.createHash("sha256");
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir).sort()) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) walk(full);
      else h.update(`${path.relative(root, full).split(path.sep).join("/")}\n`).update(fs.readFileSync(full, "utf8").replace(/\r\n/g, "\n"));
    }
  };
  walk(path.join(root, "canon"));
  return h.digest("hex").slice(0, 16);
}

// Line numbers stay behind; `meta` (each field exactly as its file holds it) comes along, so the page can say what it
// saw when it saves a change (tools/timeline/ops.mjs checks `before` against the file).
const strip = (o) => { const { line, ...rest } = o; return rest; };

/** Every card: its title, and the pencil facts in it that still exist (a member a merge absorbed is followed to the item that holds it). */
export function cardsView(model) {
  const out = [];
  for (const e of model.world) {
    const pencil = new Set(e.facts.filter((f) => f.status === "sketch").map((f) => f.id));
    for (const c of e.cards || []) {
      const members = [...new Set(c.members.map((m) => resolveAlias(model.aliases, m)).filter((id) => pencil.has(id)))];
      out.push({ id: c.id, entity: e.id, title: c.title, members });
    }
  }
  return out;
}


const cut = (s, n) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };

/** One entity's place in the web, trimmed for the page: strongest links first, a few facts of evidence each, and her words that name it. */
export function webOf(model, entityId, { limit = 24 } = {}) {
  const { G } = linkGraph(model);
  const w = entityWeb(model, entityId, { relatedLimit: limit, wordsLimit: 8 });
  const n = neighbourhood(G, entityId, { limit: 14 });
  return {
    related: w.related.map((r) => ({ entity: r.entity, strength: r.strength, out: r.out.slice(0, 6), in: r.in.slice(0, 6), outN: r.out.length, inN: r.in.length, threads: r.threads, questions: r.questions, pages: r.pages.slice(0, 8), pagesN: r.pages.length, scenes: r.scenes.slice(0, 6) })),
    links: n.links.map((l) => [l.a, l.b, l.weight]),
    pages: w.pages.map((p) => ({ page: p.page, how: p.how })),
    scenes: w.scenes,
    words: w.words.map((x) => ({ id: x.id, kind: x.kind, date: x.date, title: x.title, via: x.via, paras: x.paras.slice(0, 2).map((q) => cut(q.text, 420)) })),
    wordsTotal: w.wordsTotal,
    ideas: w.ideas.slice(0, 8).map((i) => ({ id: i.id, state: i.state, status: i.status, by: i.by, via: i.via, text: cut(i.text, 200) })),
    ideasTotal: w.ideasTotal,
  };
}

/** The GM Book as the page needs it: each page's place in play, and the cast with the entity each stands for. */
export function bookView(model) {
  const { book, rants } = linkGraph(model);
  return {
    pages: book.pages.map((p) => ({ id: p.id, title: p.title, episode: p.episode, folder: p.folder, status: p.status, kind: p.kind, where: p.where, when: p.when, point: p.point, minutes: p.minutes, cast: p.cast, castEntities: p.castEntities, threads: p.threads, place: p.place, backdrop: p.backdrop })),
    book: { episodes: book.episodes, cast: book.cast.map((c) => ({ id: c.id, name: c.name, short: c.short, entity: c.entity, is: c.is })) },
    rants: rants.map((r) => ({ id: r.id, date: r.date, title: r.title, answering: r.answering, first: cut(r.quotes[0] || "", 320), n: r.quotes.length })),
  };
}

export function snapshot(model = loadModel(), { root = ROOT, web = true } = {}) {
  const { order } = playOrder(model);
  const cardOf = new Map(cardsView(model).flatMap((c) => c.members.map((id) => [id, c.id])));
  const cites = citations(model);
  const canonScenes = new Map(model.scenes.map((s) => [s.id, s]));
  // A scene a session report covers has been played (D119): the first report that names it.
  const playedIn = new Map();
  for (const r of [...(model.reports || [])].sort((a, b) => a.played.localeCompare(b.played))) for (const id of r.scenes) if (!playedIn.has(id)) playedIn.set(id, r.id);
  return {
    version: 1,
    presentYear: PRESENT_YEAR,
    now: { chapter: NOW_CHAPTER },
    // Session reports (D119): what happened at the table, newest last.
    reports: reportsView(model),
    // The Core (D116): the short document of the story's critical decisions, each line with its age and author.
    core: coreView(root),
    canonHash: canonHash(root),
    books: (model.books || []).map(strip),
    entities: model.world.map((e) => ({ id: e.id, title: e.title, kind: e.kind, lane: e.lane || null, importance: e.importance ?? null, notes: e.notes, names: e.names || [], dropNames: e.dropNames || [] })),
    cards: cardsView(model),
    facts: model.world.flatMap((e) => e.facts.map((f) => ({
      id: f.id, entity: f.entity, text: f.text, status: f.status, by: f.by || null, source: f.source, known: f.known, told: f.told,
      when: f.when, payoff: f.payoff || null, threads: f.threads || [], heldBy: f.heldBy, isTrue: f.isTrue, truth: f.truth,
      candidates: f.candidates, decideBy: f.decideBy, retire: f.retire, zone: f.zone, origin: f.origin || null, meta: f.meta, card: cardOf.get(f.id) || null,
    }))),
    decisions: model.decisions.map((d) => ({ id: d.id, date: d.date, title: d.title, kind: d.kind || "decision", asked: (d.text.match(/^asked: (.+)$/m) || [])[1] || null, quotes: quotesOf(d.text), conflicts: ["import", "merge"].includes(d.kind) ? conflictsOf(d.text) : [], left: d.kind === "merge" ? bulletsOf(d.text, "Not merged") : [], overlaps: d.kind === "merge" ? bulletsOf(d.text, "Possible overlaps across files") : [], changes: d.changes })),
    merges: mergesView(model),
    scenes: model.plan.map((r) => {
      const s = canonScenes.get(r.scene);
      return {
        id: r.scene, title: r.title, episode: r.episode, chapter: Number((r.file.match(/^chapter-(\d+)\.md$/) || [])[1]) || null,
        day: r.day, time: r.time, state: r.state, note: r.note || "", inCanon: Boolean(s), played: playedIn.get(r.scene) || null,
        beats: s ? (s.json.beats || []).map((b) => ({ id: b.id, title: b.title || null, facts: b.facts || [], gmFacts: b.gmFacts || [] })) : [],
      };
    }),
    chapters: (model.chapters || []).map((c) => ({ ...strip(c), beats: c.beats.map(strip) })),
    threads: (model.threads || []).map((t) => ({ ...strip(t), clocks: t.clocks.map(({ line, ...c }) => c) })),
    questions: (model.questions || []).map((q) => ({ ...strip(q), roads: q.roads.map(({ line, ...r }) => r) })),
    ideas: (model.ideas || []).map(strip),
    citations: Object.fromEntries([...cites.entries()]),
    order: Object.fromEntries(order),
    ...(web ? { web: Object.fromEntries(model.world.map((e) => [e.id, webOf(model, e.id)])), ...bookView(model) } : {}),
  };
}
