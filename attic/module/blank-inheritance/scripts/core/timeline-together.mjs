/**
 * Working on the story together (design/linked-story.md, D098): who wrote what, whose move it is, and what changed since
 * you last looked. Ingram and Claude edit the same canon: she in the Timeline, Claude through the story tools. Nothing
 * here decides anything; it only makes the arrangement visible, so neither of us has to remember it.
 *
 *   authorship   how every fact in canon is held: her ink, joint ink (Claude's, she approved), Claude's drafts, pencil by each
 *   waiting      what is waiting on her (open decisions, merges to check, scenes to read) and on Claude (her notes)
 *   ledger       every record of change, newest first, each marked as hers (her words, her edits) or Claude's (imports, merges)
 *
 * Pure: the snapshot in, plain lists out.
 */

/** How the facts of canon are held. `yourInk` is what she decided; `joint` was Claude's and she approved it. */
export function authorshipOf(snap) {
  const c = { yourInk: 0, joint: 0, claudeDraft: 0, yourPencil: 0, claudePencil: 0, open: 0, cut: 0, total: 0 };
  for (const f of snap.facts || []) {
    c.total++;
    if (f.status === "decided") c.yourInk++;
    else if (f.status === "accepted") c.joint++;
    else if (f.status === "provisional" || f.status === "proposal") c.claudeDraft++;
    else if (f.status === "sketch") { if (f.by === "ingram") c.yourPencil++; else c.claudePencil++; }
    else if (f.status === "open") c.open++;
    else if (f.status === "cut") c.cut++;
  }
  return c;
}

/** Who a record of change is from: her words and her edits on the page are hers; an import or a merge is Claude's. */
export const whoOf = (d) => (d.kind === "import" || d.kind === "merge" ? "claude" : "you");

const num = (id) => Number(String(id).replace(/\D/g, "")) || 0;

/** What a record changed, as counts by verb: { add: 12, decide: 3 }. */
function verbs(d) {
  const out = {};
  for (const ch of d.changes || []) out[ch.verb] = (out[ch.verb] || 0) + 1;
  return out;
}

/**
 * Every record of change, newest first. `lastSeen` is the number of the newest record she had looked at: anything after it
 * is new to her. Records she has not read are the ones to look at first.
 */
export function ledgerOf(snap, { lastSeen = null, limit = 80 } = {}) {
  const seen = lastSeen == null ? null : num(lastSeen);
  return [...(snap.decisions || [])]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || num(b.id) - num(a.id))
    .slice(0, limit)
    .map((d) => ({
      id: d.id, date: d.date, kind: d.kind, who: whoOf(d), title: d.title, asked: d.asked || null,
      verbs: verbs(d), changes: (d.changes || []).length, words: (d.quotes || []).length,
      isNew: seen != null && num(d.id) > seen,
    }));
}

/** The decisions per day, split by who made them, for the last `days` days that have any: [{ date, you, claude }]. */
export function byDay(snap, days = 14) {
  const map = new Map();
  for (const d of snap.decisions || []) {
    const cur = map.get(d.date) || { date: d.date, you: 0, claude: 0 };
    cur[whoOf(d)]++;
    map.set(d.date, cur);
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-days);
}

/**
 * Whose move it is. `onYou` is what only she can do; `onClaude` is what she has asked Claude for (the notes she left on the
 * page that have no reply yet). Each entry has a count, a plain sentence and where to go.
 */
export function waitingOf(snap) {
  const facts = snap.facts || [];
  const open = facts.filter((f) => f.status === "open");
  const merges = (snap.merges || []).filter((m) => !m.undone && !m.gone && !m.accepted);
  const awaiting = (snap.scenes || []).filter((s) => s.state === "awaiting-read");
  const pencil = facts.filter((f) => f.status === "sketch" && f.by === "claude");
  const notes = (snap.timeline && snap.timeline.notes) || [];
  const parked = (snap.timeline && snap.timeline.parked) || [];
  const onYou = [
    { key: "open", n: open.length, text: "decisions only you can settle", go: "decisions" },
    { key: "merges", n: merges.length, text: "merges of Claude's to say look right, edit or undo", go: "merges" },
    { key: "scenes", n: awaiting.length, text: "scenes written and waiting for your read", go: "play" },
    { key: "pencil", n: pencil.length, text: "pieces of Claude's pencil you have not gone through (a standing backlog, not an ask)", go: "review", backlog: true },
  ].filter((x) => x.n);
  const answered = notes.filter((n) => n.state === "answered");
  const unanswered = notes.filter((n) => n.state === "open");
  const onClaude = [
    { key: "notes", n: unanswered.length, text: "of your notes with no answer from Claude yet", go: "notes", items: unanswered.map((n) => ({ id: n.id, on: n.on, text: n.text })) },
    { key: "answered", n: answered.length, text: "of Claude's answers to your notes waiting for you to mark them done", go: "notes", items: answered.map((n) => ({ id: n.id, on: n.on, text: n.text, reply: n.reply })) },
    { key: "parked", n: parked.length, text: "things you parked for later", go: "parked" },
  ].filter((x) => x.n);
  return { onYou, onClaude, countYou: onYou.filter((x) => !x.backlog).reduce((n, x) => n + x.n, 0), countClaude: unanswered.length };
}

/** Everything the Together view draws. */
export function togetherOf(snap, { lastSeen = null } = {}) {
  const ledger = ledgerOf(snap, { lastSeen });
  return {
    authorship: authorshipOf(snap),
    waiting: waitingOf(snap),
    ledger,
    days: byDay(snap),
    newSince: ledger.filter((l) => l.isNew).length,
    newest: (snap.decisions || []).reduce((m, d) => Math.max(m, num(d.id)), 0),
  };
}
