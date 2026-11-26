// The Codex's data (design/linked-story.md, D098): every person, place, group, thing, thread and question as one entry the
// GM can open at the table, with what canon has settled, what is hers to decide, who and what it is linked to, and where
// the GM Book stands on it. Written to data/campaign/codex.json by `story build`; the module turns it into a GM-only journal
// (core/codex.mjs, foundry/codex.mjs) whose pages link to each other.
//
// What goes in, by the same rule as the Actor notes (D080): the facts canon has settled (ink, and the scenes' own provisional
// and proposed facts), then the decisions still hers, then a COUNT of the pencil that is left out. Pencil is Claude's drafting
// and Ingram's unread ideas; play material never cites it until she inks it, and the Codex is something the GM reads aloud from.
import { entityNames } from "../../module/blank-inheritance/scripts/core/story-links.mjs";
import { ROOT } from "./lib.mjs";
import { entityWeb, linkGraph } from "./links.mjs";

const SETTLED = new Set(["decided", "accepted", "provisional", "proposal"]);
const KIND_ORDER = ["person", "group", "place", "thing", "event", "concept"];

export const CODEX_FILE = "data/campaign/codex.json";
const clip = (s, n) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };

/** The GM Book's cast ids and the NPC files' ids, each mapped to the entity it stands for. */
function castMaps(model) {
  const { book } = linkGraph(model);
  const byCast = {};
  const byNpc = {};
  for (const c of book.cast) { if (c.entity) byCast[c.id] = c.entity; if (c.entity && c.npc) byNpc[c.npc] = c.entity; }
  for (const [npc, canon] of model.npcCanon || []) { const [entity] = String(canon).split("."); if (entity && model.world.some((e) => e.id === entity)) byNpc[npc] = entity; }
  return { byCast, byNpc };
}

function entityEntry(model, e, graphs) {
  const { book } = graphs;
  const live = e.facts.filter((f) => f.status !== "cut");
  const settled = live.filter((f) => SETTLED.has(f.status));
  const open = live.filter((f) => f.status === "open");
  const pencil = live.filter((f) => f.status === "sketch");
  const web = entityWeb(model, e.id, { relatedLimit: 12, wordsLimit: 0 });
  const pageBy = new Map(book.pages.map((p) => [p.id, p]));
  const threads = (model.threads || []).filter((t) => t.entities.includes(e.id) || live.some((f) => (f.threads || []).includes(t.id)));
  const questions = (model.questions || []).filter((q) => [q.answer, q.misdirect, ...q.roads.map((r) => r.fact)].filter(Boolean).some((f) => String(f).split(".")[0] === e.id));
  return {
    id: e.id, type: "entity", kind: e.kind || "thing", title: e.title, names: entityNames(e),
    settled: settled.map((f) => ({ id: f.id, text: f.text, status: f.status, known: f.known, told: f.told })),
    open: open.map((f) => ({ id: f.id, text: f.text, candidates: f.candidates, decideBy: f.decideBy || null })),
    pencil: pencil.length,
    linked: web.related.map((r) => ({ id: r.entity, n: r.strength, out: r.out.length, in: r.in.length, threads: r.threads, questions: r.questions, pages: r.pages.length })),
    pages: web.pages.map((p) => ({ id: p.page, how: p.how, title: pageBy.get(p.page)?.title || p.page, episode: pageBy.get(p.page)?.episode || null, where: pageBy.get(p.page)?.where || null })),
    scenes: web.scenes,
    threads: threads.map((t) => t.id),
    questions: questions.map((q) => q.id),
  };
}

/** The whole Codex as the JSON the module reads. Deterministic: the same canon gives the same bytes. */
export function codexFile(model, root = ROOT) {
  const graphs = linkGraph(model, root);
  const entities = model.world.map((e) => entityEntry(model, e, graphs));
  const rank = (k) => { const i = KIND_ORDER.indexOf(k); return i < 0 ? 99 : i; };
  entities.sort((a, b) => rank(a.kind) - rank(b.kind) || a.title.localeCompare(b.title));
  const threads = (model.threads || []).map((t) => ({
    id: t.id, type: "thread", kind: t.kind || "thread", title: t.title, lane: t.lane || null, text: clip(t.text, 600), impulse: t.impulse || null, doom: t.doom || null,
    entities: t.entities, clocks: t.clocks.map((c) => ({ name: c.name, steps: c.items })), status: t.status, by: t.by || null,
  })).sort((a, b) => a.title.localeCompare(b.title));
  const questions = (model.questions || []).map((q) => ({
    id: q.id, type: "question", kind: "question", title: q.title, text: clip(q.text, 600), answer: q.answer || null, misdirect: q.misdirect || null, raised: q.raised || null, answered: q.answered || null,
    roads: q.roads.map((r) => ({ kind: r.kind, fact: r.fact, core: r.core })), status: q.status, by: q.by || null,
  })).sort((a, b) => a.title.localeCompare(b.title));
  const { byCast, byNpc } = castMaps(model);
  return {
    $schema: "../schema/codex.schema.json",
    $comment: "GENERATED from canon by `node tools/story/story.mjs build` (tools/story/codex.mjs); never edit by hand. The Foundry module turns it into the GM-only Codex journal.",
    version: 1,
    counts: { entities: entities.length, threads: threads.length, questions: questions.length },
    byCast: Object.fromEntries(Object.entries(byCast).sort(([a], [b]) => a.localeCompare(b))),
    byNpc: Object.fromEntries(Object.entries(byNpc).sort(([a], [b]) => a.localeCompare(b))),
    entries: [...entities, ...threads, ...questions],
  };
}

/**
 * Does the build's Codex carry canon? No, since 2026-11-23 (D154; the Boss Agent's answer (A)): canon/world is the old plot's
 * (D76, PROTOCOL section 2), and Ingram reads the Codex at the table, so old facts in it would mislead her. The world sync
 * rebuilds the Codex empty, and its old pages are kept in "Old plot (retired)" (module core/retire.mjs, the cut-over). codexFile
 * still builds the whole canon Codex, for the story tools and their tests. A 2.0 Codex built from the ledger is a later feature.
 */
export const CODEX_SHIPS_CANON = false;

/** What `story build` writes to data/campaign/codex.json: the canon Codex, or, while CODEX_SHIPS_CANON is false, an empty one. */
export function shippedCodex(model, root = ROOT) {
  if (CODEX_SHIPS_CANON) return codexFile(model, root);
  return {
    $schema: "../schema/codex.schema.json",
    $comment: "GENERATED by `node tools/story/story.mjs build` (tools/story/codex.mjs#shippedCodex); never edit by hand. EMPTY since 2026-11-23 (D154): canon/world is the old plot's, so the GM-only Codex journal is built with no pages until 2.0 has its own.",
    version: 1,
    counts: { entities: 0, threads: 0, questions: 0 },
    byCast: {},
    byNpc: {},
    entries: [],
  };
}

/** The file's text: its head as pretty JSON, then one entry per line so a change to one entry is one line of diff. */
export function codexText(codex) {
  const { entries, ...head } = codex;
  const top = JSON.stringify(head, null, 2).replace(/\n}$/, "");
  if (!entries.length) return `${top},\n  "entries": []\n}\n`;
  return `${top},\n  "entries": [\n${entries.map((e) => `    ${JSON.stringify(e)}`).join(",\n")}\n  ]\n}\n`;
}
