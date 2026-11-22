// The launch board's report (bd, design/launch-checklist.md): how far each road to Session 0 and Session 1 has come,
// what waits on Ingram, and every card that has fallen out of step, so the board can never quietly go stale.
//
// Pure: it takes the cards as `bd list --all --json` prints them and a small view of canon, and returns lines. The
// command that gathers both and prints them is board-line.mjs, run by the SessionStart hook.
//
// A card keeps step with canon through its external ref:
//   canon:<scene id>   a scene in canon/plan; its label stage:<state> must match the plan's state
//   canon:<fact id>    an open question in canon; the card must close once canon settles it
//   canon:<S or D id>  one of her sources or a decision record: history that never settles, so it is never drift while the record exists
// and every Episode One scene in the plan must have a card.

export const STALE_DAYS = 14;
/** Whose cards wait on Ingram: the assignee her bd actor carries (git user.name). */
export const INGRAM = "Ingram Blakelock";
/** Short names for the epics, by title, so the progress line stays one line. */
const SHORT = [
  [/^Induction ready/, "Induction"],
  [/^Book I's plot/, "Book I plot"],
  [/recurring cast's arcs/, "Cast arcs"],
  [/^Episode One, playable/, "Episode One"],
  [/^The table, ready/, "Table"],
  [/^The opening titles/, "Opening"],
  [/^Beads replaces GitHub/, "GitHub"],
];

const OPEN = new Set(["open", "in_progress", "blocked", "hooked"]);
const isOpen = (c) => OPEN.has(c.status);
const day = (iso) => String(iso || "").slice(0, 10);
const daysBetween = (from, to) => Math.round((Date.parse(day(to)) - Date.parse(day(from))) / 86_400_000);
const shortName = (title) => (SHORT.find(([re]) => re.test(title)) || [null, title])[1];
const label = (c) => `${c.id} ${c.title}`;

/**
 * Cards out of step with canon.
 * `canon` = { scenes: Map<sceneId, state>, facts: Map<factId, status>, records?: Set<S/D id>, mergedInto(id) -> keptId | null,
 *             wantsCard(sceneId) -> boolean (the plan rows that must have a card) }
 */
export function drift(cards, canon) {
  const out = [];
  const refs = new Set();
  for (const c of cards) {
    const ref = String(c.external_ref || "");
    if (!ref.startsWith("canon:")) continue;
    const id = ref.slice("canon:".length);
    refs.add(id);
    if (!isOpen(c)) continue;
    if (canon.scenes.has(id)) {
      const state = canon.scenes.get(id);
      const stage = (c.labels || []).find((l) => l.startsWith("stage:"));
      if (stage !== `stage:${state}`) out.push(`${label(c)}: canon says ${state}, the card says ${stage ? stage.slice(6) : "nothing"}`);
    } else if (canon.facts.has(id)) {
      const status = canon.facts.get(id);
      if (status !== "open") out.push(`${label(c)}: settled in canon (${status}); close the card`);
    } else if (canon.records?.has(id)) {
      // a source or decision record: it never settles, so a card may keep pointing at her words
    } else {
      const kept = canon.mergedInto(id);
      out.push(kept ? `${label(c)}: ${id} was merged into ${kept}; point the card there` : `${label(c)}: ${id} is not in canon any more`);
    }
  }
  for (const [id, state] of canon.scenes) {
    if (canon.wantsCard(id) && !refs.has(id)) out.push(`${id} (${state}) is in the plan with no card`);
  }
  return out;
}

/** Open work cards nobody has touched for `days` days (pinned, deferred, epics and milestones excepted). */
export function stale(cards, today, days = STALE_DAYS) {
  return cards.filter((c) => isOpen(c) && !["epic", "milestone"].includes(c.issue_type) && daysBetween(c.updated_at, today) >= days);
}

/** Open cards whose due date has passed. */
export function pastDue(cards, today) {
  return cards.filter((c) => isOpen(c) && c.due_at && day(c.due_at) < day(today));
}

/**
 * The report. `ready` is the set of card ids bd ready lists (open, nothing blocking).
 * Returns the short form by default; `full` adds every card behind each count.
 */
export function boardReport(cards, { canon, today, ready = new Set(), full = false }) {
  const lines = [];
  const milestones = cards.filter((c) => c.issue_type === "milestone" && isOpen(c)).sort((a, b) => day(a.due_at).localeCompare(day(b.due_at)));
  const when = milestones.map((m) => {
    const name = m.title.split(":")[0];
    if (!m.due_at) return `${name}: no date`;
    const n = daysBetween(today, m.due_at);
    return n >= 0 ? `${name} in ${n} days (${day(m.due_at)})` : `${name} ${-n} days past ${day(m.due_at)}`;
  });
  lines.push(`Launch board: ${when.join(" · ") || "no open milestones"}.`);

  const rank = (title) => { const i = SHORT.findIndex(([re]) => re.test(title)); return i < 0 ? SHORT.length : i; };
  const epics = cards.filter((c) => c.issue_type === "epic").sort((a, b) => rank(a.title) - rank(b.title));
  const progress = epics.map((e) => {
    const kids = cards.filter((c) => c.parent === e.id);
    const done = kids.filter((c) => c.status === "closed").length;
    return `${shortName(e.title)} ${done}/${kids.length}`;
  });
  if (progress.length) lines.push(`  ${progress.join(" · ")}.`);

  const hers = cards.filter((c) => isOpen(c) && c.assignee === INGRAM);
  const urgent = hers.filter((c) => c.priority === 0);
  const mine = cards.filter((c) => isOpen(c) && c.assignee === "Claude" && ready.has(c.id));
  lines.push(`  Waiting on Ingram: ${hers.length}${urgent.length ? ` (P0: ${urgent.map((c) => c.title).join("; ")})` : ""}. Ready for Claude: ${mine.length}.`);

  const d = drift(cards, canon);
  const s = stale(cards, today);
  const p = pastDue(cards, today);
  const problems = [
    d.length ? `out of step with canon ${d.length}` : null,
    s.length ? `untouched ${STALE_DAYS}+ days ${s.length}` : null,
    p.length ? `past due ${p.length}` : null,
  ].filter(Boolean);
  lines.push(problems.length ? `  Needs attention: ${problems.join(" · ")} (node tools/beads/board-line.mjs --full).` : "  Nothing out of step, stale or past due.");
  if (full) {
    for (const x of d) lines.push(`    drift: ${x}`);
    for (const c of s) lines.push(`    stale: ${label(c)} (last touched ${day(c.updated_at)})`);
    for (const c of p) lines.push(`    past due: ${label(c)} (due ${day(c.due_at)})`);
  }
  return lines;
}
