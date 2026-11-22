// The story's names on the page (design/linked-story.md, D098): any words canon holds, drawn with every name that stands
// for a person, place, group or thing as a link to it. The same reader the story tools use (core/story-links.mjs), so a
// name links here exactly where `story context` finds it.
import { buildNameIndex, linkify } from "./core/story-links.mjs";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const KIND_WORD = { person: "person", group: "group", place: "place", thing: "thing", event: "event", concept: "idea" };
const cache = new WeakMap();

/** The name index of a snapshot, built once per snapshot. */
export function nameIndexOf(snap) {
  if (!snap) return null;
  if (!cache.has(snap)) cache.set(snap, { index: buildNameIndex(snap.entities || []), by: new Map((snap.entities || []).map((e) => [e.id, e])) });
  return cache.get(snap);
}

/**
 * HTML for `text` with its names as links. `as: "a"` makes <a data-go="entity:id"> (for plain text); `as: "span"` makes
 * <span data-nm="id"> for text that is already inside a link, where a second anchor would be invalid. `exclude` leaves the
 * thing the words belong to unlinked, so a fact about Kiri does not link "Kiri" to herself.
 */
export function linkedHtml(snap, text, { exclude = null, as = "a" } = {}) {
  const known = nameIndexOf(snap);
  if (!known) return esc(text);
  return linkify(String(text ?? ""), known.index, { exclude }).map((p) => {
    if (!p.entity) return esc(p.text);
    const e = known.by.get(p.entity);
    const title = e ? `${e.title} · ${KIND_WORD[e.kind] || e.kind}` : p.entity;
    return as === "span"
      ? `<span class="nm k-${esc(e?.kind || "thing")}" data-nm="${esc(p.entity)}" title="${esc(title)}">${esc(p.text)}</span>`
      : `<a class="nm k-${esc(e?.kind || "thing")}" data-go="entity:${esc(p.entity)}" title="${esc(title)}">${esc(p.text)}</a>`;
  }).join("");
}

/** Make the name links inside `root` open their entity (links inside another link stop that link from firing too). */
export function wireNames(root, open) {
  for (const n of root.querySelectorAll("[data-nm]")) {
    n.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); open(`entity:${n.dataset.nm}`); });
  }
}
