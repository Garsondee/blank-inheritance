// Beads cards as the panel reads them: who they wait on, what kind of work they are, how long that takes, which road
// (epic) and gate they belong to. Pure: it takes the cards as `bd list --all --json` prints them.
export const INGRAM = "Ingram Blakelock";
export const CLAUDE = "Claude";

const OPEN = new Set(["open", "in_progress", "blocked", "hooked"]);
export const isOpen = (c) => OPEN.has(c.status);
const CONTAINER = new Set(["epic", "milestone"]);
export const isWork = (c) => !CONTAINER.has(c.issue_type);

/** The roads to the two gates. `label` is the label bd cards carry; `gate` is the milestone name they feed. */
export const ROADS = Object.freeze([
  { key: "induction", name: "Induction", gate: "Session 0" },
  { key: "story", name: "Book I plot", gate: "Session 1" },
  { key: "cast", name: "Cast arcs", gate: "Session 1" },
  { key: "episode-one", name: "Episode One", gate: "Session 1" },
  { key: "table", name: "Table", gate: "Session 1" },
  { key: "opening", name: "Opening", gate: "Session 1" },
  { key: "github", name: "GitHub", gate: null },
  { key: "desk", name: "Launch Control", gate: null },
]);

export function indexCards(cards) {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const children = new Map();
  const blockedBy = new Map();
  const blocks = new Map();
  for (const c of cards) {
    if (c.parent) children.set(c.parent, [...(children.get(c.parent) || []), c]);
    for (const d of c.dependencies || []) {
      if (d.type !== "blocks" || d.issue_id !== c.id) continue;
      blockedBy.set(c.id, [...(blockedBy.get(c.id) || []), d.depends_on_id]);
      blocks.set(d.depends_on_id, [...(blocks.get(d.depends_on_id) || []), c.id]);
    }
  }
  return { byId, children, blockedBy, blocks };
}

/** The open cards a card is waiting on. */
export function openBlockers(card, index) {
  return (index.blockedBy.get(card.id) || []).map((id) => index.byId.get(id)).filter((b) => b && isOpen(b));
}

/** The open cards waiting on a card. */
export function openDependents(card, index) {
  return (index.blocks.get(card.id) || []).map((id) => index.byId.get(id)).filter((b) => b && isOpen(b));
}

/** The epic a card sits under (walking up through sub-epics), or null. */
export function rootEpic(card, index) {
  let c = card;
  const seen = new Set();
  while (c && !seen.has(c.id)) {
    seen.add(c.id);
    if (c.issue_type === "epic" && !(c.parent && index.byId.get(c.parent)?.issue_type === "epic")) return c;
    c = c.parent ? index.byId.get(c.parent) : null;
  }
  return null;
}

/** The road an epic or card belongs to, from its labels (or its epic's). */
export function roadOf(card, index) {
  const epic = rootEpic(card, index) || card;
  for (const road of ROADS) if ((epic.labels || []).includes(road.key)) return road;
  for (const road of ROADS) if ((card.labels || []).includes(road.key)) return road;
  return null;
}

/** What kind of thing is being asked of her: decide, read, make, check or do. */
export function kindOf(card) {
  const title = String(card.title || "");
  const labels = card.labels || [];
  if (labels.includes("stage:awaiting-read") || /^(read|review)\b/i.test(title)) return "read";
  if (card.issue_type === "decision" || /^decide\b/i.test(title)) return "decide";
  if (/\b(painting|art|artwork|portrait|picture|place|site|siting|map)\b/i.test(title)) return "make";
  if (/\b(check|logistics|date|evening)\b/i.test(title)) return "check";
  return "do";
}

export const KIND_LABEL = Object.freeze({ decide: "Decide", read: "Read", make: "Make", check: "Check", do: "Do" });

/** Minutes of her time, from the card's own estimate when it has one, else a plain default for its kind. */
export function cardMinutes(card, { readMinutes = null } = {}) {
  const own = Number(card.estimated_minutes ?? card.estimate ?? 0);
  if (own > 0) return own;
  const kind = kindOf(card);
  if (kind === "read") return readMinutes ?? 20;
  if (kind === "decide") return 15;
  if (kind === "make") return 30;
  return 20;
}

/** Minutes to read a scene: its words at a careful pace, its re-read at a skimming pace, plus a few to settle in. */
export function readMinutesFor(sceneWords, rereadWords = 0) {
  const m = Math.ceil((sceneWords || 0) / 200 + (rereadWords || 0) / 300) + 3;
  return Math.min(60, Math.max(5, m));
}

/** The cards waiting on her: open, hers, real work. */
export const waitingOnIngram = (cards) => cards.filter((c) => isOpen(c) && isWork(c) && c.assignee === INGRAM && c.status !== "pinned");

/** The cards that are Claude's to do and nothing blocks (the ids `bd ready` listed). */
export const readyForClaude = (cards, readyIds) => cards.filter((c) => isOpen(c) && isWork(c) && c.assignee === CLAUDE && readyIds.has(c.id));
