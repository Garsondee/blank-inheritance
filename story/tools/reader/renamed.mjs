// Her read record survives a renamed section (the Boss, 25 November 2026). The reader keeps what she has read by
// section id, and an id is made from the heading, so renaming a heading left her record under the old id: "Before you
// pour" became "Before you read", and the change since was never shown to her. A record whose id the story no longer
// has is carried to the section it became: one she has no record for, in the same part, whose words are mostly the
// words she read (kept as a snapshot when she read them). It is carried in what the reader shows, never written back,
// so her file is left exactly as it is; her own "I have read it again" writes the new id, as for any change.
// Pure: it takes her record, the sections and a way to get a snapshot's words.

const words = (s) => new Set(String(s || '').toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []);
const part = (id) => String(id).split(/[./]/)[0];

/** How much two texts share: the words both have, over the words either has (0 to 1). */
export function overlap(a, b) {
  const x = words(a);
  const y = words(b);
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const w of x) if (y.has(w)) both += 1;
  return both / (x.size + y.size - both);
}

export const ENOUGH = 0.5;

/**
 * `read` as she has it, with each record left under an old id also under the id of the section it became.
 * `sections` are [{ id, text }] as the story stands; `snapshot(hash)` gives the words she read, or null. A record is
 * carried only when one section is clearly it: at least ENOUGH alike, and better than any other.
 */
export function carryRenamed(read, sections, snapshot) {
  const ids = new Set(sections.map((s) => s.id));
  const out = { ...read };
  const taken = new Set();
  for (const [old, rec] of Object.entries(read)) {
    if (ids.has(old) || !rec) continue;
    const was = snapshot(rec.hash);
    if (!was) continue;
    // both open with their title, which is what a rename changes, so the words are compared without it
    const untitled = (t) => String(t).split('\n').slice(1).join('\n');
    const body = untitled(was);
    const scored = sections
      .filter((s) => !(s.id in read) && !taken.has(s.id) && part(s.id) === part(old))
      .map((s) => ({ s, score: overlap(body, untitled(s.text)) }))
      .sort((a, b) => b.score - a.score);
    const [best, next] = scored;
    if (!best || best.score < ENOUGH || (next && next.score === best.score)) continue;
    out[best.s.id] = { ...rec, renamedFrom: old };
    taken.add(best.s.id);
  }
  return out;
}
