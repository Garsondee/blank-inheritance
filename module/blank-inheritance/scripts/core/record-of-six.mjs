/**
 * The record of the six: what the GM keeps from the Induction (DEPTH.md, Rule · The record of the six; bd bi-a67.22). Pure.
 *
 * One GM-only journal, "The record of the six", with a page per recruit, made from E0's card in the GM Book. Each page is
 * a short form of headings with room under each, which the GM fills in at the table as the four questions go round. Later
 * pages read it back by its headings (The Road In reads the road at once, Home who is home, each level mark the hope and
 * fear), so a heading is the field's key, and a heading the GM renames is a field that is no longer read.
 *
 * It is not synced content: its flags carry a sourceId and no sourceHash, so the world sync never retires it.
 */

export const RECORD_SOURCE_ID = "record-of-the-six";
export const RECORD_TITLE = "The record of the six";
export const TOGETHER_TITLE = "The six together (for you alone)";

/** One recruit's fields, in the rule's order: who, what they chose, their answers. */
export const RECORD_FIELDS = Object.freeze([
  { id: "people", label: "Their people", hint: "And whether hidden (with their tell) or made." },
  { id: "background", label: "Background, Lore and feat", hint: "" },
  { id: "credits", label: "Credits left", hint: "What is left of their 150." },
  { id: "road", label: "Road in", hint: "The ferry, a lorry, the tram or the train, or the letter on the mat at home." },
  { id: "home", label: "Who is home", hint: "Family in Kurose, or a letter to somebody a long way off." },
  { id: "hope", label: "Hope", hint: "What they hope for here." },
  { id: "fear", label: "Fear", hint: "What they are afraid of." },
  { id: "why", label: "Why they report", hint: "On Moonday next, when they could have run." },
  { id: "known", label: "Who they already know", hint: "Only if the player said; never because they must." },
  { id: "ties", label: "Ties to the others", hint: "Only if two players made one: siblings, neighbours, a debt, an old quarrel. Write it on both pages." }
]);

const escape = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A recruit's empty page: each field a heading, its hint in italics, and an empty line to write on. */
export function recordPageHtml() {
  return RECORD_FIELDS.map((f) => `<h3>${escape(f.label)}</h3>${f.hint ? `<p><em>${escape(f.hint)}</em></p>` : ""}<p></p>`).join("\n");
}

/** The page for the six together: the GM's read of the classes against each other. */
export function togetherPageHtml() {
  return "<h3>The six classes, read against each other</h3><p><em>Support that stacks, jobs that two players both do, what a telepath does to an intrigue.</em></p><p></p>";
}

/**
 * Which pages are missing: one per player (each non-GM user, named by their character, else by the user), and the six
 * together. `have` is the set of player ids already with a page; `haveTogether`, whether that page exists.
 */
export function recordPagesToMake(players, have = new Set(), haveTogether = false) {
  // `sort` keeps the six together last, whenever a recruit's page is added (the QA Agent, 2026-11-23).
  const out = (players ?? [])
    .filter((p) => p && !have.has(p.id))
    .map((p, i) => ({ kind: "recruit", userId: p.id, name: p.character || p.name, html: recordPageHtml(), sort: (have.size + i + 1) * 100 }));
  if (!haveTogether) out.push({ kind: "together", userId: null, name: TOGETHER_TITLE, html: togetherPageHtml(), sort: TOGETHER_SORT });
  return out;
}

/** The six together's place: after every recruit's page, however many join. */
export const TOGETHER_SORT = 1_000_000;

const text = (html) =>
  String(html ?? "")
    .replace(/<em>[\s\S]*?<\/em>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

/**
 * A recruit's page read back: { road, home, hope, ... } with what the GM wrote under each heading, the hints left out.
 * A field with nothing written is "". Headings are matched by their words, case and spacing aside.
 */
export function readRecord(html) {
  const out = Object.fromEntries(RECORD_FIELDS.map((f) => [f.id, ""]));
  const byLabel = new Map(RECORD_FIELDS.map((f) => [f.label.toLowerCase(), f.id]));
  const parts = String(html ?? "").split(/<h[1-6][^>]*>/i).slice(1);
  for (const part of parts) {
    const [heading, ...rest] = part.split(/<\/h[1-6]>/i);
    const id = byLabel.get(text(heading).toLowerCase());
    if (id) out[id] = text(rest.join(" "));
  }
  return out;
}
