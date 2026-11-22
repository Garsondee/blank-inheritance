/**
 * An episode at a glance (design/linked-story.md, D098): what it is, who and what it puts on stage, what the table learns
 * and what is held back, and what it sets up for the rest of the campaign. Pure: the snapshot in (tools/story/snapshot.mjs),
 * plain lists out, so the Timeline page and a test read exactly the same thing.
 *
 * The episodes are the GM Book's (c1e1, c1e2, the haunts); the story they belong to is canon's. This joins the two: a
 * page's cast stand for entities, an entity's facts are told in later scenes and chapters, a chapter's beats name entities,
 * a question raised here is answered there.
 */
import { buildNameIndex, mentionedEntities } from "./story-links.mjs";

const INK = new Set(["decided", "accepted", "provisional", "proposal"]);
const live = (f) => f.status !== "cut";

/** The words an IMPROVISED idea uses to say which episode it is for (Claude's pencil, made to fill a gap the briefing found; design/linked-story.md). */
const EPISODE_WORDS = Object.freeze({ c1e1: /\bEpisode One\b/, c1e2: /\bEpisode Two\b/ });

/** The episodes the Book plays, in play order: [{ key, title, point, days, level, threads, pages }]. */
export function episodesOf(snap) {
  const pages = snap.pages || [];
  return ((snap.book && snap.book.episodes) || []).map((e) => ({
    key: e.id, title: e.title, point: e.point || null, days: e.days || null, level: e.level || null, threads: e.threads || [],
    pages: pages.filter((p) => p.folder === e.id || p.episode === e.id),
  })).filter((e) => e.pages.length);
}

/** The chapter number a `told:` target belongs to (a chapter, a scene of the plan, or a beat), or null. */
function chapterOfTold(snap, told, beatChapter, sceneChapter) {
  if (!/^in:/.test(told || "")) return null;
  const id = told.slice(3);
  const m = id.match(/^chapter-(\d+)$/);
  if (m) return Number(m[1]);
  return beatChapter.get(id) ?? sceneChapter.get(id) ?? null;
}

/**
 * One episode, read against the whole story:
 *   pages     its pages in play order, with where, when, how long, who stands there
 *   cast      the entities that stand on its pages, with the facts of theirs the table is told here, and what they still hold
 *   mentioned the entities its pages only name
 *   places    the places its pages are set in
 *   told      the facts the table is told in its scenes
 *   raised    the questions its scenes raise, and where each is answered
 *   setsUp    what the rest of the campaign does with it: by chapter, the facts told and the beats that name the cast
 *   health    what is still open, in pencil, or awaiting her read
 */
export function briefEpisode(snap, key) {
  const episode = episodesOf(snap).find((e) => e.key === key);
  if (!episode) return null;
  const order = snap.order || {};
  const entityBy = new Map((snap.entities || []).map((e) => [e.id, e]));
  const facts = (snap.facts || []).filter(live);
  const byEntity = new Map();
  for (const f of facts) { if (!byEntity.has(f.entity)) byEntity.set(f.entity, []); byEntity.get(f.entity).push(f); }
  const sceneRows = (snap.scenes || []).filter((s) => s.id.startsWith(`episode-${key}--`));
  const sceneIds = new Set(sceneRows.map((s) => s.id));
  const lastOrder = Math.max(-1, ...sceneRows.map((s) => order[s.id] ?? -1));
  const beatChapter = new Map();
  for (const c of snap.chapters || []) for (const b of c.beats || []) beatChapter.set(b.id, c.n);
  const sceneChapter = new Map((snap.scenes || []).map((s) => [s.id, s.chapter]));

  // Who stands where.
  const stands = new Map();
  for (const p of episode.pages) for (const e of p.castEntities || []) { if (!stands.has(e)) stands.set(e, []); stands.get(e).push(p.id); }
  const pageIds = new Set(episode.pages.map((p) => p.id));
  const named = new Map();
  for (const [entity, w] of Object.entries(snap.web || {})) {
    if (stands.has(entity)) continue;
    const here = (w.pages || []).filter((x) => pageIds.has(x.page)).map((x) => x.page);
    if (here.length) named.set(entity, here);
  }

  const toldHere = facts.filter((f) => /^in:/.test(f.told || "") && sceneIds.has(f.told.slice(3)));
  const bucket = (list) => ({ ink: list.filter((f) => INK.has(f.status)).length, pencil: list.filter((f) => f.status === "sketch").length, open: list.filter((f) => f.status === "open").length });
  const cast = [...stands].map(([entity, pages]) => {
    const own = byEntity.get(entity) || [];
    const told = own.filter((f) => toldHere.includes(f));
    const later = own.filter((f) => /^in:/.test(f.told || "") && (order[f.told.slice(3)] ?? -1) > lastOrder);
    const e = entityBy.get(entity);
    return { entity, title: e?.title || entity, kind: e?.kind || "thing", pages, told: told.map((f) => f.id), laterN: later.length, held: own.filter((f) => f.told === "later").length, ...bucket(own) };
  }).sort((a, b) => b.pages.length - a.pages.length || b.told.length - a.told.length || a.title.localeCompare(b.title));

  const places = [];
  const seenPlace = new Map();
  for (const p of episode.pages) {
    const id = p.place || null;
    if (!id || !entityBy.has(id)) continue;
    if (!seenPlace.has(id)) { const e = entityBy.get(id); seenPlace.set(id, { entity: id, title: e.title, pages: [] }); places.push(seenPlace.get(id)); }
    seenPlace.get(id).pages.push(p.id);
  }

  // Questions this episode raises, and where each is answered.
  const raised = (snap.questions || []).filter((q) => /^in:/.test(q.raised || "") && sceneIds.has(q.raised.slice(3))).map((q) => ({
    id: q.id, title: q.title, status: q.status, raisedIn: q.raised.slice(3), answeredIn: /^in:/.test(q.answered || "") ? q.answered.slice(3) : null,
    answeredChapter: chapterOfTold(snap, q.answered, beatChapter, sceneChapter), roads: (q.roads || []).length, core: (q.roads || []).filter((r) => r.core).length,
  }));

  // What the rest of the campaign does with the people on stage.
  const index = buildNameIndex(snap.entities || []);
  const castSet = new Set(stands.keys());
  const byChapter = new Map();
  const slot = (n) => { if (!byChapter.has(n)) byChapter.set(n, { n, title: null, facts: [], beats: [] }); return byChapter.get(n); };
  for (const c of snap.chapters || []) if (c.n >= 1) {
    const s = slot(c.n);
    s.title = c.title;
    for (const b of c.beats || []) {
      if ((order[b.id] ?? -1) <= lastOrder) continue;
      const hit = [...mentionedEntities(b.text, index).keys()].filter((e) => castSet.has(e));
      if (hit.length) s.beats.push({ id: b.id, text: b.text, kind: b.kind, entities: hit, status: b.status });
    }
  }
  for (const entity of castSet) for (const f of byEntity.get(entity) || []) {
    if (!/^in:/.test(f.told || "") || (order[f.told.slice(3)] ?? -1) <= lastOrder) continue;
    const n = chapterOfTold(snap, f.told, beatChapter, sceneChapter);
    if (n != null) slot(n).facts.push({ id: f.id, entity, text: f.text, status: f.status, told: f.told });
  }
  const setsUp = [...byChapter.values()].filter((c) => c.facts.length || c.beats.length).sort((a, b) => a.n - b.n);

  // Plants and payoffs among what is told here.
  const payoffs = toldHere.filter((f) => f.payoff).map((f) => ({ plant: f.id, payoff: f.payoff }));
  // Held back: the world knows it and the table has not been told; secrets: nobody in the world knows it yet.
  const laterFacts = [...castSet].flatMap((e) => (byEntity.get(e) || []).filter((f) => f.told === "later" || (/^in:/.test(f.told || "") && (order[f.told.slice(3)] ?? -1) > lastOrder)));
  const heldBack = laterFacts.filter((f) => f.known !== "nobody").map((f) => f.id);
  const secrets = laterFacts.filter((f) => f.known === "nobody").map((f) => f.id);

  const stateCounts = {};
  for (const s of sceneRows) stateCounts[s.state] = (stateCounts[s.state] || 0) + 1;
  const stageFacts = [...castSet].flatMap((e) => byEntity.get(e) || []);
  return {
    key, title: episode.title, point: episode.point, days: episode.days, level: episode.level, threads: episode.threads,
    pages: episode.pages, minutes: episode.pages.reduce((n, p) => n + (Number(String(p.minutes || "").split("-").pop()) || 0), 0),
    scenes: sceneRows, cast, mentioned: [...named].map(([entity, pages]) => ({ entity, title: entityBy.get(entity)?.title || entity, kind: entityBy.get(entity)?.kind || "thing", pages })).sort((a, b) => b.pages.length - a.pages.length),
    improvised: (snap.ideas || []).filter((i) => /^IMPROVISED\b/.test(i.text || "") && i.state !== "rejected" && EPISODE_WORDS[key]?.test(i.text)).map((i) => ({ id: i.id, text: i.text, state: i.state || null })),
    places, told: toldHere.map((f) => ({ id: f.id, entity: f.entity, text: f.text, status: f.status, known: f.known })), raised, setsUp, payoffs, heldBack, secrets,
    health: { ...bucket(stageFacts), scenes: stateCounts, pagesSealed: episode.pages.filter((p) => p.status === "live").length, pagesDrafted: episode.pages.filter((p) => p.status !== "live").length },
  };
}
