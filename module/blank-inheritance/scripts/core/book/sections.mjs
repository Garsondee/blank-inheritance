/**
 * The sections of a Book page the GM presents, each with a key of its own, for the tickbox at its head
 * (design/book-follows-the-table.md, part 1) and for the stage cues that fire when one is ticked (part 2).
 *
 * A key carries its kind, because ids of different kinds can meet on one page (a person "mordant", a lever
 * "ask-mordant" is fine, but nothing stops a lever and a person sharing an id):
 *   open:read-1 … open:read-n   each read-aloud block of the Open, numbered as the parser numbers them
 *   open:say                    the Open's "Then say", as one section
 *   lever:<id>                  each card in Play
 *   person:<id>                 each person, their own block or a cast member with none
 *   landing:<id>                each landing
 * Pure: no Foundry.
 */

export const SECTION_KINDS = Object.freeze(["open", "lever", "person", "landing"]);

/** Every section of the page, in the order the GM meets them: Open, Play's cards, People, Land. */
export function sectionsOf(scene) {
  const out = [];
  const read = scene?.open?.read ?? [];
  read.forEach((r, i) => out.push({ key: `open:${r.id}`, kind: "open", id: r.id, title: read.length > 1 ? `Read aloud, part ${i + 1}` : "Read aloud" }));
  if ((scene?.open?.say ?? []).length) out.push({ key: "open:say", kind: "open", id: "say", title: "Then say" });
  for (const l of scene?.levers ?? []) out.push({ key: `lever:${l.id}`, kind: "lever", id: l.id, title: l.title ?? l.id });
  const people = new Set();
  for (const p of scene?.people ?? []) if (p?.id && !people.has(p.id)) people.add(p.id) && out.push({ key: `person:${p.id}`, kind: "person", id: p.id, title: p.name ?? p.id });
  for (const id of scene?.cast ?? []) if (!people.has(id)) people.add(id) && out.push({ key: `person:${id}`, kind: "person", id, title: id });
  for (const l of scene?.landings ?? []) out.push({ key: `landing:${l.id}`, kind: "landing", id: l.id, title: l.title ?? l.id });
  return out;
}

export const sectionKey = (kind, id) => `${kind}:${id}`;
