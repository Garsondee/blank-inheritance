// "Where does X live?" Ingram, 2026-10-14: "Could you remind me where the scene content, the actual prose and story are kept?"
// A search across people, places, scenes, facts, questions, ideas and cards that answers with what it is and the file it
// lives in, and an id the Timeline can open. Pure: it takes lists.

const lower = (s) => String(s ?? "").toLowerCase();
const KIND_BOOST = { scene: 6, person: 5, place: 5, thing: 4, question: 3, card: 2, idea: 1, fact: 1 };
const clip = (s, n) => (String(s).length > n ? `${String(s).slice(0, n - 1).trimEnd()}…` : String(s));

/**
 * Search. `data`: { cards: [{id,title,status}], scenes: [{id,title,state}], entities: [{id,title,kind}],
 * facts: [{id,entity,text}], questions: [{id,title}], ideas: [{id,text}] }.
 * Every word of the query has to appear; an exact id first, then a title that starts with it, then a title with it in, then text.
 */
export function findIn(query, data, { limit = 24 } = {}) {
  const q = lower(query).trim();
  if (q.length < 2) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const hits = [];
  const consider = (hit, id, title, text = "") => {
    const hay = `${lower(id)} ${lower(title)} ${lower(text)}`;
    if (!words.every((w) => hay.includes(w))) return;
    const t = lower(title);
    let score = lower(id) === q ? 100 : t === q ? 95 : t.startsWith(q) ? 80 : t.includes(q) ? 60 : lower(id).includes(q) ? 50 : 30;
    score += KIND_BOOST[hit.kind] ?? 0;
    hits.push({ ...hit, id, title: clip(title, 120), score });
  };

  for (const s of data.scenes || []) consider({ kind: "scene", file: `canon/scenes/${s.id}.json`, note: s.state, home: { type: "canon", id: s.id } }, s.id, s.title);
  for (const e of data.entities || []) consider({ kind: e.kind === "place" ? "place" : e.kind === "person" ? "person" : "thing", file: `canon/world/${e.id}.md`, note: e.kind || "", home: { type: "canon", id: e.id } }, e.id, e.title);
  for (const f of data.facts || []) consider({ kind: "fact", file: `canon/world/${f.entity}.md`, note: clip(f.text, 160), home: { type: "canon", id: f.id } }, f.id, f.id.split(".").slice(1).join(".") || f.id, f.text);
  for (const qn of data.questions || []) consider({ kind: "question", file: `canon/questions/${qn.id}.md`, note: "", home: { type: "canon", id: qn.id } }, qn.id, qn.title || qn.id);
  for (const i of data.ideas || []) consider({ kind: "idea", file: "canon/ideas/", note: clip(i.text || "", 160), home: { type: "canon", id: i.id } }, i.id, clip(i.text || i.id, 80), i.text);
  for (const c of data.cards || []) consider({ kind: "card", file: null, note: c.status, home: { type: "card", id: c.id } }, c.id, c.title);

  return hits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, limit);
}
