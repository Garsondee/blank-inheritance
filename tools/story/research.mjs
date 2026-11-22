// How Claude researches a story change (design/linked-story.md, D098): `story research` and `story ripple`.
//
// `story context <id>` says everything canon holds about ONE thing. A story change is never about one thing: improving
// Kiri's arc means knowing Manako, Cicada, the lieutenants' thread, the question of who wrote Cicada, where the table
// meets them and what Ingram has said about any of it. `research` follows the web out from what is being changed and
// gathers that in one brief, with a list of what to read next; `ripple` runs the other way, from a change to
// everything that leans on it, including play material she has already sealed.
import { loadModel } from "./lib.mjs";
import { importanceBand } from "../../module/blank-inheritance/scripts/core/timeline-views.mjs";
import { entityWeb, linkGraph } from "./links.mjs";
import { dependents, entityOfFact, idOf, nodeOf, typeOf } from "../../module/blank-inheritance/scripts/core/story-links.mjs";

const INK = new Set(["decided", "accepted", "provisional", "proposal"]);
const clip = (s, n) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What an id names and the entities it concerns: { kind, title, entities: [ids], node } or null. */
export function subjectOf(model, id) {
  const entity = model.world.find((e) => e.id === id);
  if (entity) return { kind: "entity", id, title: entity.title, entities: [id], node: nodeOf("entity", id) };
  const fact = model.world.flatMap((e) => e.facts).find((f) => f.id === id);
  if (fact) return { kind: "fact", id, title: fact.id, entities: [fact.entity], node: nodeOf("fact", id), fact };
  const thread = (model.threads || []).find((t) => t.id === id);
  if (thread) {
    const facts = model.world.flatMap((e) => e.facts).filter((f) => (f.threads || []).includes(id));
    return { kind: "thread", id, title: thread.title, entities: [...new Set([...thread.entities, ...facts.map((f) => f.entity)])], node: nodeOf("thread", id), item: thread };
  }
  const q = (model.questions || []).find((x) => x.id === id);
  if (q) {
    const ids = [q.answer, q.misdirect, ...q.roads.map((r) => r.fact)].filter(Boolean).map(entityOfFact);
    return { kind: "question", id, title: q.title, entities: [...new Set(ids)], node: nodeOf("question", id), item: q };
  }
  const row = model.plan.find((r) => r.scene === id);
  if (row) {
    const scene = model.scenes.find((s) => s.id === id);
    const fids = (scene?.json?.beats || []).flatMap((b) => [...(b.facts || []), ...(b.gmFacts || [])]);
    return { kind: "scene", id, title: row.title, entities: [...new Set(fids.map(entityOfFact))], node: nodeOf("scene", id), row };
  }
  const chapter = (model.chapters || []).find((c) => c.id === id);
  if (chapter) {
    const here = new Set([id, ...chapter.beats.map((b) => b.id)]);
    const facts = model.world.flatMap((e) => e.facts).filter((f) => /^in:/.test(f.told || "") && here.has(f.told.slice(3)));
    return { kind: "chapter", id, title: chapter.title, entities: [...new Set(facts.map((f) => f.entity))], node: nodeOf("chapter", id), item: chapter };
  }
  return null;
}

function factLine(f, full) {
  const bits = [f.status === "sketch" ? `pencil by ${f.by}` : f.status, `known: ${f.known}`, `told: ${f.told}`];
  return `- ${f.id}  [${bits.join(" · ")}]\n  ${full ? f.text : clip(f.text, 190)}`;
}

/**
 * One brief for a change: the things being changed in full, the web around them, the threads and questions they sit in,
 * where the table meets them, her words, what is hers to decide or sealed, and what to read next.
 */
export function researchBrief(model, ids, { related = 8 } = {}) {
  const lines = [];
  const subjects = [];
  const missing = [];
  for (const id of ids) { const s = subjectOf(model, id); if (s) subjects.push(s); else missing.push(id); }
  if (!subjects.length) return `Nothing in canon has ${ids.map((i) => `"${i}"`).join(" or ")}. Try an entity, fact, thread, question, scene or chapter id.`;
  const { graph, G, book, inputs } = linkGraph(model);
  const entityBy = new Map(model.world.map((e) => [e.id, e]));
  const factsByEntity = new Map(model.world.map((e) => [e.id, e.facts.filter((f) => f.status !== "cut")]));
  const subjectEntities = [...new Set(subjects.flatMap((s) => s.entities))].filter((e) => entityBy.has(e));
  const isSubject = new Set(subjectEntities);

  lines.push(`# Research brief · ${subjects.map((s) => s.id).join(", ")}`, "");
  lines.push("Read this before changing the story here. It follows the web out from what you are changing; every id below can be opened with `story context <id>`. Pencil is Claude's or waiting for Ingram; ink and open are hers.");
  if (missing.length) lines.push("", `(not in canon: ${missing.join(", ")})`);
  lines.push("");

  // 1. The things being changed.
  lines.push("## 1. What you are changing", "");
  for (const s of subjects) {
    if (s.kind === "entity") {
      const e = entityBy.get(s.id);
      const facts = factsByEntity.get(s.id) || [];
      const ink = facts.filter((f) => INK.has(f.status)), open = facts.filter((f) => f.status === "open"), pencil = facts.filter((f) => f.status === "sketch");
      lines.push(`### ${e.title} (${e.kind}) · ink ${ink.length} · open ${open.length} · pencil ${pencil.length}`);
      lines.push(`also called: ${[e.title, ...(e.names || [])].join(" · ")}`);
      const rate = importanceBand(e.importance);
      if (rate) lines.push(`plot importance ${rate.n}/10 (${rate.label}): ${rate.get} ${rate.defer} ${rate.secrets}`);
      else if (e.kind === "person") lines.push("plot importance: not rated (ask Ingram for 1 to 10; until then treat as Major)");
      for (const f of [...ink, ...open]) lines.push(factLine(f, true));
      for (const f of pencil.slice(0, 10)) lines.push(factLine(f, false));
      if (pencil.length > 10) lines.push(`  …and ${pencil.length - 10} more pencil facts (\`story context ${s.id}\`)`);
    } else if (s.kind === "fact") {
      lines.push(`### ${s.id}`, factLine(s.fact, true));
      const around = [s.fact.payoff, s.fact.truth, ...model.world.flatMap((e) => e.facts).filter((f) => f.payoff === s.id || f.truth === s.id).map((f) => f.id)].filter(Boolean);
      for (const id of [...new Set(around)]) { const f = model.world.flatMap((e) => e.facts).find((x) => x.id === id); if (f) lines.push(`  linked: ${factLine(f, false).replace(/\n/, " — ")}`); }
    } else if (s.kind === "thread") {
      const t = s.item;
      lines.push(`### Thread: ${t.title} (${t.kind}, ${t.lane || "no lane"}) · ${t.status}${t.by ? ` by ${t.by}` : ""}`, `impulse: ${t.impulse || "—"}`, `doom: ${t.doom || "—"}`, `entities: ${t.entities.join(", ") || "none"}`);
      for (const c of t.clocks) lines.push(`clock · ${c.name}: ${c.items.join(" → ")}`);
    } else if (s.kind === "question") {
      const q = s.item;
      lines.push(`### Question: ${q.title} · ${q.status}`, `answer: ${q.answer || "—"} · misdirect: ${q.misdirect || "—"} · raised: ${q.raised || "—"} · answered: ${q.answered || "—"}`);
      for (const r of q.roads) lines.push(`- road${r.core ? " (core)" : ""}: ${r.kind} · ${r.fact}`);
    } else if (s.kind === "scene") {
      lines.push(`### Scene: ${s.title} · ${s.row.episode} · ${s.row.state}`, s.row.note ? `plan note: ${s.row.note}` : "plan note: —");
    } else if (s.kind === "chapter") {
      lines.push(`### Chapter: ${s.item.title}`, clip(s.item.text, 400));
      for (const b of s.item.beats) lines.push(`- ${b.id} (${b.kind}, ${b.status}): ${clip(b.text, 160)}`);
    }
    lines.push("");
  }

  // 2. The web.
  lines.push("## 2. What they connect to, strongest first", "");
  const merged = new Map();
  for (const e of subjectEntities) {
    for (const r of entityWeb(model, e, { relatedLimit: 40, wordsLimit: 0 }).related) {
      if (isSubject.has(r.entity)) continue;
      const cur = merged.get(r.entity) || { entity: r.entity, strength: 0, via: [], threads: new Set(), questions: new Set(), pages: new Set() };
      cur.strength += r.strength;
      if (r.out.length) cur.via.push(`${e}'s ${r.out.slice(0, 2).join(", ")} name it`);
      if (r.in.length) cur.via.push(`${r.in.slice(0, 2).join(", ")} name ${e}`);
      for (const t of r.threads) cur.threads.add(t);
      for (const q of r.questions) cur.questions.add(q);
      for (const p of r.pages) cur.pages.add(p);
      merged.set(r.entity, cur);
    }
  }
  const web = [...merged.values()].sort((a, b) => b.strength - a.strength).slice(0, related * Math.max(1, Math.min(subjectEntities.length, 3)));
  if (!web.length) lines.push("(nothing else is linked yet)");
  for (const r of web) {
    const e = entityBy.get(r.entity);
    const facts = factsByEntity.get(r.entity) || [];
    const ink = facts.filter((f) => INK.has(f.status));
    lines.push(`- **${e.title}** (${r.entity}, ${e.kind}) · ink ${ink.length}, pencil ${facts.filter((f) => f.status === "sketch").length}`);
    lines.push(`  ${clip((ink[0] || facts[0])?.text || "", 170)}`);
    const why = [...r.via.slice(0, 2)];
    if (r.threads.size) why.push(`threads: ${[...r.threads].slice(0, 3).join(", ")}`);
    if (r.questions.size) why.push(`questions: ${[...r.questions].slice(0, 3).join(", ")}`);
    if (r.pages.size) why.push(`pages: ${r.pages.size}`);
    if (why.length) lines.push(`  because: ${why.join(" · ")}`);
  }
  lines.push("");

  // 3. Threads and questions they sit in.
  const threadIds = new Set(), questionIds = new Set();
  for (const e of subjectEntities) {
    for (const t of model.threads || []) if (t.entities.includes(e) || (factsByEntity.get(e) || []).some((f) => (f.threads || []).includes(t.id))) threadIds.add(t.id);
    for (const q of model.questions || []) if ([q.answer, q.misdirect, ...q.roads.map((r) => r.fact)].filter(Boolean).some((f) => entityOfFact(f) === e)) questionIds.add(q.id);
  }
  for (const s of subjects) { if (s.kind === "thread") threadIds.add(s.id); if (s.kind === "question") questionIds.add(s.id); }
  lines.push("## 3. Threads and questions they sit in", "");
  if (!threadIds.size && !questionIds.size) lines.push("(none)");
  for (const id of threadIds) { const t = model.threads.find((x) => x.id === id); lines.push(`- thread **${t.title}** (${id}, ${t.lane || "no lane"}): ${clip(t.impulse || t.text, 150)}`); }
  for (const id of questionIds) { const q = model.questions.find((x) => x.id === id); lines.push(`- question **${q.title}** (${id}, ${q.status}): answer ${q.answer || "—"}; raised ${q.raised || "—"}; answered ${q.answered || "—"}`); }
  lines.push("");

  // 4. Where the table meets them.
  lines.push("## 4. Where the table meets them", "");
  const pagesSeen = new Map();
  for (const e of subjectEntities) for (const p of entityWeb(model, e, { relatedLimit: 0, wordsLimit: 0 }).pages) if (!pagesSeen.has(p.page) || p.how === "stands") pagesSeen.set(p.page, { ...p, entity: e });
  const scenes = new Set(subjectEntities.flatMap((e) => entityWeb(model, e, { relatedLimit: 0, wordsLimit: 0 }).scenes));
  const toldAt = subjectEntities.flatMap((e) => (factsByEntity.get(e) || []).filter((f) => /^in:/.test(f.told || "")).map((f) => f.told.slice(3)));
  const tellAt = [...new Set(toldAt)];
  if (!pagesSeen.size && !scenes.size && !tellAt.length) lines.push("(the table does not meet them in written play material yet)");
  for (const p of pagesSeen.values()) lines.push(`- ${p.how === "stands" ? "stands on" : "named on"} ${p.page} · ${p.title || ""} (${p.episode || ""}${p.status ? `, ${p.status}` : ""}) — ${p.entity}`);
  for (const sc of scenes) lines.push(`- a scene tells something of them: ${sc}`);
  for (const t of tellAt) lines.push(`- facts are scheduled to be told in ${t}`);
  lines.push("");

  // 5. Ideas that name them (pencil: possibilities, never facts).
  lines.push("## 5. Ideas that name them", "");
  const ideaSeen = new Map();
  for (const e of subjectEntities) for (const i of entityWeb(model, e, { relatedLimit: 0, wordsLimit: 0, ideasLimit: 40 }).ideas) if (i.state !== "rejected" && !ideaSeen.has(i.id)) ideaSeen.set(i.id, i);
  if (!ideaSeen.size) lines.push("(no idea names them)");
  for (const i of [...ideaSeen.values()].slice(0, 10)) lines.push(`- ${i.id} [${i.state}${i.by ? `, by ${i.by}` : ""}] as "${i.via}": ${clip(i.text, 200)}`);
  lines.push("");

  // 6. Her words.
  lines.push("## 6. Her words that name them", "");
  const words = new Map();
  for (const e of subjectEntities) for (const w of entityWeb(model, e, { relatedLimit: 0, wordsLimit: 40 }).words) {
    const cur = words.get(w.id) || { ...w, names: new Set(), paras: [] };
    cur.names.add(e);
    for (const p of w.paras) if (!cur.paras.some((x) => x.text === p.text)) cur.paras.push(p);
    words.set(w.id, cur);
  }
  const ranked = [...words.values()].sort((a, b) => b.names.size - a.names.size || String(b.date).localeCompare(String(a.date))).slice(0, 8);
  if (!ranked.length) lines.push("(she has not talked about them in a decision or a rant)", "");
  for (const w of ranked) {
    lines.push(`### ${w.id} · ${w.date} · ${w.title}${w.kind === "rant" ? " (her rants)" : ""}`);
    for (const p of w.paras.slice(0, 3)) lines.push(p.text.split(/\n/).map((l) => `> ${l}`).join("\n"));
    lines.push("");
  }

  // 6. Hers to decide, and what is sealed.
  lines.push("## 7. Hers to decide, and what is sealed", "");
  const open = subjectEntities.flatMap((e) => (factsByEntity.get(e) || []).filter((f) => f.status === "open"));
  for (const f of open) lines.push(`- OPEN ${f.id}: ${clip(f.text, 160)}${f.candidates.length ? ` — candidates: ${f.candidates.join(" | ")}` : ""}`);
  const sealed = sealedDependents(model, subjectEntities, G, book);
  for (const s of sealed) lines.push(`- sealed: ${s}`);
  if (!open.length && !sealed.length) lines.push("(nothing open, nothing sealed)");
  lines.push("");

  // 8. Read next.
  lines.push("## 8. Read next, in this order", "");
  const next = [
    ...web.slice(0, 5).map((r) => `story context ${r.entity}`),
    ...[...questionIds].slice(0, 3).map((q) => `story context ${q}`),
    ...[...threadIds].slice(0, 3).map((t) => `story context ${t}`),
  ];
  lines.push(...(next.length ? next.map((n, i) => `${i + 1}. ${n}`) : ["(nothing more to read)"]));
  lines.push("", "Then write inside the filing rules (canon/README.md): your own ideas are pencil, her ink is hers, and run `story ripple <id>` on what you change.");
  void graph; void inputs;
  return lines.join("\n");
}

/** Sealed or approved play material that names these entities: her seal approves what a page says (D097), so a change reopens it. */
function sealedDependents(model, entities, G, book) {
  const out = [];
  const set = new Set(entities);
  for (const p of book.pages) {
    if (!["live", "final"].includes(p.status)) continue;
    const n = (G.adj.get(nodeOf("page", p.id))?.out || []).filter((e) => e.type === "mentions" && set.has(idOf(e.to))).length;
    if (n || p.castEntities.some((e) => set.has(e))) out.push(`GM Book page ${p.id} (${p.status}) names them; its seal covers what it says`);
  }
  for (const r of model.plan) {
    if (r.state !== "approved") continue;
    const ents = G.sceneEntities.get(r.scene);
    if (ents && [...set].some((e) => ents.has(e))) out.push(`scene ${r.scene} is approved and tells facts about them; a change reopens her read`);
  }
  return out;
}

// ---- ripple -----------------------------------------------------------------------------------------------------

const HARD_LABEL = { tells: "tells it to the table", relies: "relies on it", "pays-off": "pays it off", truth: "is the belief whose truth it is", answers: "is the question it answers", misdirects: "is the question it misleads", road: "is a road to a question", clock: "uses it as a clock step", became: "idea became it", reveals: "beat reveals it", cites: "a decision changed it", follows: "follows it", "told-in": "is told in it", thread: "belongs to it", about: "is about it", stages: "stands on it" };

/** What leans on `id` (an entity, fact, thread, question or scene), so a change reaches everything it should. */
export function ripple(model, id) {
  const subject = subjectOf(model, id);
  if (!subject) return `Nothing in canon has the id "${id}".`;
  const { G, book, inputs } = linkGraph(model);
  const lines = [`# Ripple · ${id} (${subject.kind})`, ""];
  const titleOf = (node) => {
    const t = typeOf(node), i = idOf(node);
    if (t === "page") return book.pages.find((p) => p.id === i)?.title || i;
    if (t === "scene") return model.plan.find((r) => r.scene === i)?.title || i;
    if (t === "entity") return model.world.find((e) => e.id === i)?.title || i;
    if (t === "thread") return model.threads.find((x) => x.id === i)?.title || i;
    if (t === "question") return model.questions.find((x) => x.id === i)?.title || i;
    return i;
  };
  const nodes = subject.kind === "entity" ? [subject.node, ...(G.factsByEntity.get(id) || []).map((f) => nodeOf("fact", f))] : [subject.node];
  // A fact is also read through the thing it is about: whatever names that thing may be leaning on this fact.
  const nameNodes = subject.kind === "fact" ? [nodeOf("entity", subject.entities[0])] : nodes;
  const hard = [], soft = [];
  for (const n of nodes) for (const d of dependents(G, n)) {
    if (d.type === "mentions" || d.type === "says") { if (n === subject.node || typeOf(n) === "entity") soft.push({ ...d, to: n }); continue; }
    if (typeOf(d.from) === "fact" && entityOfFact(idOf(d.from)) === id && subject.kind === "entity") continue; // its own facts
    hard.push({ ...d, to: n });
  }
  if (subject.kind === "fact") for (const n of nameNodes) for (const d of dependents(G, n)) if ((d.type === "mentions" || d.type === "says") && d.from !== subject.node) soft.push({ ...d, to: n });
  lines.push("## Written down: these name it as a link", "");
  if (!hard.length) lines.push("(nothing is linked to it by name or id)");
  const byType = new Map();
  for (const h of hard) { if (!byType.has(h.type)) byType.set(h.type, []); byType.get(h.type).push(h); }
  for (const [type, list] of byType) {
    if (type === "cites") { lines.push(`**decisions that changed ${subject.kind === "entity" ? "its facts" : "it"}**: ${[...new Set(list.map((h) => idOf(h.from)))].join(", ")}`); continue; }
    lines.push(`**${HARD_LABEL[type] || type}** (${list.length})`);
    for (const h of list.slice(0, 12)) lines.push(`- ${h.from}${typeOf(h.from) === "fact" ? "" : ` · ${titleOf(h.from)}`}${typeOf(h.to) === "fact" && subject.kind === "entity" ? ` (of ${idOf(h.to)})` : ""}`);
    if (list.length > 12) lines.push(`- …and ${list.length - 12} more`);
  }
  lines.push("", `## Read from words: these use ${subject.kind === "fact" ? `the name of what it is about (${subject.entities[0]}), so they may lean on it` : "its name"}`, "");
  const factMentions = soft.filter((s) => typeOf(s.from) === "fact").map((s) => idOf(s.from));
  const pageMentions = soft.filter((s) => typeOf(s.from) === "page").map((s) => s.from);
  const otherMentions = soft.filter((s) => !["fact", "page", "decision", "rant"].includes(typeOf(s.from)));
  if (subject.kind === "entity" || subject.kind === "fact") {
    lines.push(`- ${plural([...new Set(factMentions)].length, "fact")} of other things name it${factMentions.length ? `: ${[...new Set(factMentions)].slice(0, 14).join(", ")}${new Set(factMentions).size > 14 ? ", …" : ""}` : ""}`);
    lines.push(`- ${plural(new Set(pageMentions).size, "GM Book page")} name it${pageMentions.length ? `: ${[...new Set(pageMentions)].map((p) => idOf(p)).slice(0, 12).join(", ")}` : ""}`);
    if (otherMentions.length) lines.push(`- also named in: ${[...new Set(otherMentions.map((o) => o.from))].slice(0, 12).join(", ")}`);
    const said = soft.filter((s) => ["decision", "rant"].includes(typeOf(s.from)));
    lines.push(`- her words name it in ${plural(new Set(said.map((s) => s.from)).size, "record")}${said.length ? `: ${[...new Set(said.map((s) => idOf(s.from)))].slice(0, 10).join(", ")}` : ""}`);
  } else lines.push("(a name-based ripple is for an entity or a fact)");
  lines.push("", "## Sealed or approved: a change reopens her read", "");
  const entities = subject.entities;
  const sealed = sealedDependents(model, entities, G, book);
  if (subject.kind === "fact") {
    for (const d of dependents(G, subject.node)) if (d.type === "tells" || d.type === "relies") { const row = model.plan.find((r) => r.scene === idOf(d.from)); if (row?.state === "approved") sealed.push(`scene ${row.scene} is approved and ${d.type} on ${id}`); }
  }
  lines.push(...(sealed.length ? [...new Set(sealed)].map((s) => `- ${s}`) : ["(no sealed page or approved scene depends on it)"]));
  lines.push("", "Update or re-read each of these, or say why not, in your report.");
  void inputs;
  return lines.join("\n");
}

export function runResearch(args, model = loadModel()) {
  const [sub, ...rest] = args;
  if (sub === "ripple") return ripple(model, rest[0]);
  return researchBrief(model, args.filter((a) => !a.startsWith("--")));
}
