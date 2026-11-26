// The launch board's report (bd, design/launch-checklist.md): how far each road to Session 0 and Session 1 has come,
// what waits on Ingram, and every card that has fallen out of step, so the board can never quietly go stale.
//
// Pure: it takes the cards as `bd list --all --json` prints them, and returns lines. The command that gathers them and
// prints the report is board-line.mjs, run by the SessionStart hook.
//
// Until 26 November 2026 a card kept step with canon through its external ref (canon:<scene id>, a scene in canon/plan;
// canon:<fact id>, an open question in canon; canon:<S or D id>, one of her sources or a decision record), and the board
// checked each against canon, and that every Episode One scene in the plan had a card. The canon cut (D189) retires canon/
// with the old plot, so the board no longer reads it: an open card whose external ref still names canon is reported
// instead (oldRefs), to be pointed at its 2.0 home or closed.

export const STALE_DAYS = 14;
/** Whose cards wait on Ingram: the assignee her bd actor carries (git user.name). */
export const INGRAM = "Ingram Blakelock";
/** Short names for the open epics, by title, in road order, so the progress line stays one line (the clean slate, C136). */
const SHORT = [
  [/^Blank Inheritance 2\.0/, "2.0 line"],
  [/^The machines in Foundry/, "Machines"],
  [/^Session 0, the Induction/, "Induction"],
  [/^The table/, "Table"],
  [/^The adventure module/, "Module"],
  [/^Stagecraft/, "Stagecraft"],
  [/^Art/, "Art"],
  [/^Audio/, "Audio"],
  [/^Video/, "Video"],
  [/^The house/, "House"],
];

const OPEN = new Set(["open", "in_progress", "blocked", "hooked"]);
const isOpen = (c) => OPEN.has(c.status);
const day = (iso) => String(iso || "").slice(0, 10);
const daysBetween = (from, to) => Math.round((Date.parse(day(to)) - Date.parse(day(from))) / 86_400_000);
const shortName = (title) => (SHORT.find(([re]) => re.test(title)) || [null, title])[1];
const label = (c) => `${c.id} ${c.title}`;

/** Open cards whose external ref still names the retired canon (canon:<id>, D189): each to point at its 2.0 home, or close. */
export function oldRefs(cards) {
  return cards
    .filter((c) => isOpen(c) && String(c.external_ref || "").startsWith("canon:"))
    .map((c) => `${label(c)}: its external ref ${c.external_ref} names the retired canon; point it at its 2.0 home or close it`);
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
export function boardReport(cards, { today, ready = new Set(), full = false }) {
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
  // open epics only: a closed one is finished, and its count would only crowd the line
  const epics = cards.filter((c) => c.issue_type === "epic" && isOpen(c)).sort((a, b) => rank(a.title) - rank(b.title));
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

  const d = oldRefs(cards);
  const s = stale(cards, today);
  const p = pastDue(cards, today);
  const problems = [
    d.length ? `point at the retired canon ${d.length}` : null,
    s.length ? `untouched ${STALE_DAYS}+ days ${s.length}` : null,
    p.length ? `past due ${p.length}` : null,
  ].filter(Boolean);
  lines.push(problems.length ? `  Needs attention: ${problems.join(" · ")} (node tools/beads/board-line.mjs --full).` : "  Nothing out of step, stale or past due.");
  if (full) {
    for (const x of d) lines.push(`    old ref: ${x}`);
    for (const c of s) lines.push(`    stale: ${label(c)} (last touched ${day(c.updated_at)})`);
    for (const c of p) lines.push(`    past due: ${label(c)} (due ${day(c.due_at)})`);
  }
  return lines;
}
