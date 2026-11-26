// The Narrative Agent's briefing (design/narrative-agent.md): the whole adventure in one read, near, middle and far,
// so a conversation about the plot starts informed instead of from a 23,000-word chapter brief.
//
//   node tools/story/story.mjs horizon           the briefing
//   node tools/story/story.mjs horizon --full    every open decision with its options, not only the near ones
//
// It reads the same snapshot the timeline page draws. Ids stay in [brackets] so the reader can look deeper
// (`story context <id>`) or point at the item on the page (`tools/timeline/point.mjs <id>`); they are for looking
// things up, never for saying aloud to Ingram.
import { decisionGroups } from "../../module/blank-inheritance/scripts/core/timeline-views.mjs";

const NUMERAL = ["I", "II", "III", "IV", "V"];
const STATUS_WORD = { decided: "ink", accepted: "ink", proposal: "ink", provisional: "ink", sketch: "pencil", open: "open", cut: "cut" };

/** At most `n` words of `text`, with an ellipsis when cut. */
export function clip(text, n) {
  const words = String(text ?? "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  return words.length <= n ? words.join(" ") : `${words.slice(0, n).join(" ")}…`;
}

/** A plan row's note as named parts: "Arrive: … // Do: … // Learn: …" → { arrive, do, learn, … }; the unnamed head as `lead`. */
export function noteParts(note) {
  const parts = {};
  for (const seg of String(note ?? "").split("//").map((s) => s.trim()).filter(Boolean)) {
    const m = seg.match(/^(?:[A-Z][a-z]+: )?([A-Z][a-z]+(?: [a-z]+)?): ([\s\S]*)$/);
    if (m && /^(Arrive|Do|Choose|Do or Choose|Learn|Next|Plant|After|Kind|Branch|Group|Fight|If skipped|Why each|Needs)$/.test(m[1])) parts[m[1].toLowerCase()] = m[2].trim();
    else if (!parts.lead) parts.lead = seg;
  }
  return parts;
}

/** One line for a scene: what it is, in a few words. */
function sceneLine(s) {
  const p = noteParts(s.note);
  const what = p.arrive || p.lead || p.do || p.choose || "";
  const learn = p.learn ? ` Learn: ${clip(p.learn, 22)}` : "";
  const kind = p.kind && p.kind !== "plot" ? ` (${p.kind})` : "";
  const state = s.state === "awaiting-read" ? "written, waiting for your read" : s.state === "unwritten" ? "not written" : s.state.replace(/-/g, " ");
  return `- ${s.title}${kind} · ${state} [${s.id}]\n  ${clip(what, 30)}${learn}`;
}

const bookOf = (snap, chapter) => (snap.books || []).find((b) => chapter >= b.from && chapter <= b.to) || null;
const row = (book, key) => (book.rows || []).find(([k]) => k === key)?.[1] || null;

/**
 * The briefing as text.
 * @param {object} snap  tools/story/snapshot.mjs#snapshot()
 * @param {{ full?: boolean, notes?: Array, today?: string }} opts  `notes` are her notes to Claude (daybook.mjs#notesOf)
 */
export function horizonReport(snap, { full = false, notes = [], today = new Date().toISOString().slice(0, 10) } = {}) {
  const facts = new Map((snap.facts || []).map((f) => [f.id, f]));
  const factWords = (id, n = 24) => (facts.has(id) ? clip(facts.get(id).text, n) : `(${id}: not in canon)`);
  const now = snap.now?.chapter ?? 1;
  const book = bookOf(snap, now);
  const counts = { ink: 0, pencil: 0, open: 0 };
  for (const f of snap.facts || []) if (counts[STATUS_WORD[f.status]] !== undefined) counts[STATUS_WORD[f.status]] += 1;
  const out = [];
  const say = (...lines) => out.push(...lines);

  say(`# The story, near, middle and far (canon ${snap.canonHash}, read ${today})`, "");
  say("For you to read, not to recite. Ink is what Ingram has settled; pencil is a draft nobody has confirmed (often Claude's);",
    "open is hers to decide. Never present pencil as settled, and never settle an open question in passing.",
    `Canon holds ${counts.ink} ink facts, ${counts.pencil} pencil and ${counts.open} open questions.`, "");

  // ---- near: the chapter the table is in
  const chapter = (snap.chapters || []).find((c) => c.n === now);
  say(`## Near: where the table is (Chapter ${now}${chapter && !/^the plan$/i.test(chapter.title) ? ` · ${chapter.title}` : ""}${book ? `, Book ${book.numeral} · ${book.title}` : ""})`, "");
  if (chapter?.learn) say(`What the table learns this chapter: ${chapter.learn}`, "");
  const order = snap.order || {};
  const nearScenes = (snap.scenes || []).filter((s) => s.chapter === now).sort((a, b) => (order[a.id] ?? 1e9) - (order[b.id] ?? 1e9));
  const episodes = [...new Set(nearScenes.map((s) => s.episode))];
  for (const ep of episodes) {
    const list = nearScenes.filter((s) => s.episode === ep);
    if (/rest/i.test(ep) && list.length > 2) { say(`### ${ep}`, `- ${list.length} rest scenes (${list.map((s) => s.title).join(", ")})`, ""); continue; }
    say(`### ${ep}`, ...list.map(sceneLine), "");
  }

  // ---- middle: the rest of this Book
  if (book) {
    say(`## Middle: the rest of Book ${book.numeral} · ${book.title} (chapters ${book.from} to ${book.to})`, "");
    for (const [k, v] of book.rows || []) say(`- ${k}: ${v}`);
    say("");
    for (const c of (snap.chapters || []).filter((x) => x.n > now && x.n <= book.to)) {
      say(`### Chapter ${c.n} · ${c.title}${c.rank ? ` (${c.rank})` : ""} [${c.id}]`);
      if (c.learn) say(`The table learns: ${c.learn}`);
      if (c.text) say(clip(c.text.split("\n")[0], 70));
      const scenes = (snap.scenes || []).filter((s) => s.chapter === c.n).sort((a, b) => (order[a.id] ?? 1e9) - (order[b.id] ?? 1e9));
      if (scenes.length) say(`Scenes (${scenes.length}): ${scenes.map((s) => s.title).join(" · ")}`);
      say(`Beats: ${(c.beats || []).length}`, "");
    }
  }

  // ---- far: every Book, and each chapter in a line
  say("## Far: the five Books", "");
  for (const b of snap.books || []) {
    const here = book && b.book === book.book ? " (the table is here)" : "";
    say(`### Book ${b.numeral} · ${b.title}, chapters ${b.from} to ${b.to}${here} · ${STATUS_WORD[b.status] || b.status}`);
    for (const key of ["The question", "Their jobs", "What the Watcher knows", "Manako", "It ends", "Deliberately loose"]) {
      const v = row(b, key);
      if (v) say(`- ${key}: ${v}`);
    }
    const lines = (snap.chapters || []).filter((c) => c.n >= b.from && c.n <= b.to).map((c) => `  - ${c.n}. ${c.title}${c.learn ? `: ${clip(c.learn, 20)}` : ""}`);
    if (lines.length) say("- Chapters:", ...lines);
    say("");
  }

  // ---- the engines: threads and fronts
  say("## The threads (what moves whether or not the party looks)", "");
  for (const t of [...(snap.threads || [])].sort((a, b) => (a.order ?? 99) - (b.order ?? 99))) {
    say(`### ${t.title}${t.kind === "front" ? " (a front: it acts on its own clock)" : ""} [${t.id}] · ${STATUS_WORD[t.status] || t.status}`);
    if (t.impulse) say(`- Wants: ${t.impulse}`);
    if (t.doom) say(`- If nobody stops it: ${t.doom}`);
    for (const [n, line] of Object.entries(t.byBook || {})) say(`- Book ${NUMERAL[Number(n) - 1] || n}: ${clip(line, full ? 200 : 45)}`);
    say("");
  }

  // ---- the mysteries
  say("## The questions the players will ask", "");
  for (const q of snap.questions || []) {
    const roads = q.roads || [];
    const weak = roads.length < 3 ? ` (only ${roads.length} road${roads.length === 1 ? "" : "s"}: the three-clue rule wants three)` : "";
    say(`- ${q.title} [${q.id}] · ${roads.length} roads${weak}`);
    if (q.raised || q.answered) say(`  Raised ${String(q.raised || "?").replace(/^in:/, "in ")}; answerable ${String(q.answered || "?").replace(/^in:/, "in ")}.`);
    if (q.answer) say(`  The answer: ${factWords(q.answer)}`);
  }
  say("");

  // ---- what waits on her
  say("## What waits on Ingram", "");
  for (const g of decisionGroups(snap)) {
    const near = g.key === "now" || g.key === "book";
    say(`### ${g.title} (${g.items.length})`);
    for (const d of g.items) {
      if (near || full) {
        say(`- ${d.entityTitle}: ${d.text} [${d.id}]`);
        if (d.candidates.length) say(...d.candidates.map((c, i) => `  ${String.fromCharCode(97 + i)}) ${c}`));
        if (d.decideBy) say(`  Needed: ${d.decideBy}.`);
        if (d.usedInside) say("  A written scene already leans on it.");
      } else say(`- ${d.entityTitle}: ${clip(d.text, 18)} [${d.id}]`);
    }
    say("");
  }
  if (!full) say("(`story horizon --full` gives every decision with its options.)", "");

  // ---- what she has done lately
  say("## Lately", "");
  const recent = [...(snap.decisions || [])].sort((a, b) => b.id.localeCompare(a.id)).slice(0, 8);
  const whose = { decision: "her words", timeline: "her edits on the timeline", import: "Claude's import", merge: "Claude's merge" };
  for (const d of recent) say(`- ${d.date} · ${d.title} (${whose[d.kind] || d.kind}) [${d.id}]`);
  const open = notes.filter((n) => n.state === "open");
  if (open.length) {
    say("", `Her open notes for Claude (${open.length}): answer these first.`);
    for (const n of open) say(`- ${n.id} on ${n.on}: "${clip(n.text, 40)}"`);
  }
  const waiting = (snap.merges || []).filter((m) => m.state === "live" && !m.accepted).length;
  if (waiting) say("", `${waiting} of Claude's merges are waiting for her to say they look right (housekeeping, not story: mention only if she asks).`);
  return out.join("\n");
}
