/**
 * The GM's notepad: end-of-session notes, and End the session (design/session-notes.md, bd bi-lfb.13) -- the pure half.
 *
 * Ingram, 25 November 2026 (C117): "I need a GM only macro button which is for bringing up a big notepad for me to
 * record lots of information in for you. Just a text box which is large and probably a button to let me end the session
 * once I take all the notes at the end about what players are wanting to do next and their thoughts."
 *
 * The store is one world setting: { version, current, ended }. `current` is the evening being written (null until her
 * first word), and `ended` the last evenings she closed, newest last. End the session stamps the end and moves the
 * evening to `ended`; it changes nothing else. Pure: no Foundry, no file system.
 */

export const NOTES_VERSION = 1;
export const MAX_ENDED = 20;
export const NOTES_PREFIX = "session-notes-";

export function emptyNotes() {
  return { version: NOTES_VERSION, current: null, ended: [] };
}

const isEvening = (e) => e && typeof e === "object" && typeof e.id === "string" && typeof e.text === "string";

/** A stored value made safe: anything unrecognised is an empty notepad, never a thrown error at the table. */
export function normalizeNotes(raw) {
  if (!raw || typeof raw !== "object" || raw.version !== NOTES_VERSION) return emptyNotes();
  return {
    version: NOTES_VERSION,
    current: isEvening(raw.current) ? raw.current : null,
    ended: Array.isArray(raw.ended) ? raw.ended.filter(isEvening).slice(-MAX_ENDED) : []
  };
}

/** The evening's id: its date, and "-2", "-3" for a later evening the same day. `nowIso` is the local date's ISO. */
export function eveningId(nowIso, taken = []) {
  const day = String(nowIso ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error(`Expected an ISO timestamp, got ${JSON.stringify(nowIso)}.`);
  const used = new Set(taken);
  if (!used.has(day)) return day;
  let n = 2;
  while (used.has(`${day}-${n}`)) n += 1;
  return `${day}-${n}`;
}

const takenIds = (notes) => [...notes.ended.map((e) => e.id), ...(notes.current ? [notes.current.id] : [])];

/** Her text, as she typed it. The first word of an evening begins it. Saving the same text again changes nothing. */
export function writeNotes(notes, text, { nowIso, localDay = nowIso } = {}) {
  const value = String(text ?? "");
  if (notes.current) {
    if (notes.current.text === value) return notes;
    return { ...notes, current: { ...notes.current, text: value, updatedAt: nowIso } };
  }
  if (!value.trim()) return notes;
  const id = eveningId(localDay, takenIds(notes));
  return { ...notes, current: { id, text: value, startedAt: nowIso, updatedAt: nowIso, endedAt: null } };
}

/**
 * End the session: the evening is stamped and kept, and the box is empty for the next one. An evening with no notes
 * is still ended and stamped (she may have nothing to say). Returns the new store and the evening that ended.
 */
export function endEvening(notes, { nowIso, localDay = nowIso } = {}) {
  const current = notes.current ?? { id: eveningId(localDay, takenIds(notes)), text: "", startedAt: nowIso, updatedAt: nowIso, endedAt: null };
  const ended = { ...current, endedAt: nowIso };
  return { notes: { ...notes, current: null, ended: [...notes.ended, ended].slice(-MAX_ENDED) }, ended };
}

export const notesFilename = (id) => `${NOTES_PREFIX}${id}.json`;

/** An id from a file name, or null for anything that is not one of these files. */
export function idFromFilename(name) {
  const m = String(name).match(/^session-notes-(\d{4}-\d{2}-\d{2}(?:-\d+)?)\.json$/);
  return m ? m[1] : null;
}

const toMs = (at) => (typeof at === "number" ? at : Date.parse(at));

/**
 * The evening's record, kept with her notes: the session log's lines, and the Book's ticks, endings and results, each
 * only from while the evening ran (an earlier evening's ticks stay with that evening). `log` is the session log's
 * entries ({ at, text, scene }); `book` the Book's state.
 */
export function eveningRecord(evening, { log = [], book = {} } = {}) {
  const since = toMs(evening.startedAt);
  const until = evening.endedAt ? toMs(evening.endedAt) : Infinity;
  const inEvening = (at) => {
    const t = toMs(at);
    return Number.isFinite(t) ? t >= since && t <= until : false;
  };
  const byPage = (pages, keep) => {
    const out = {};
    for (const [page, entries] of Object.entries(pages ?? {})) {
      const kept = Object.fromEntries(Object.entries(entries ?? {}).filter(([, v]) => keep(v)));
      if (Object.keys(kept).length) out[page] = kept;
    }
    return out;
  };
  const results = {};
  for (const [key, list] of Object.entries(book.results ?? {})) {
    const kept = (Array.isArray(list) ? list : []).filter((r) => inEvening(r?.at));
    if (kept.length) results[key] = kept;
  }
  return {
    log: log.filter((e) => inEvening(e.at)).map((e) => ({ at: e.at, text: e.text, scene: e.scene ?? null })),
    ticks: byPage(book.ticks, (at) => inEvening(at)),
    endings: byPage(book.endings, (n) => inEvening(n?.at)),
    results
  };
}

/** The file saved to the module's storage for the harvest: her notes, and the evening's record. */
export function notesExport(evening, record) {
  return { $comment: "Ingram's end-of-session notes (design/session-notes.md). Written by the GM's notepad; brought home by npm run notes.", version: NOTES_VERSION, evening: { ...evening }, record };
}

/** Is this a valid notes file, as the harvest reads it? A list of what is wrong; empty when it is good. */
export function validateNotesFile(data) {
  const problems = [];
  if (!data || typeof data !== "object") return ["not an object"];
  if (data.version !== NOTES_VERSION) problems.push(`version is ${data.version}, not ${NOTES_VERSION}`);
  if (!isEvening(data.evening)) problems.push("no evening with an id and text");
  if (!data.record || typeof data.record !== "object") problems.push("no record");
  return problems;
}

const DEGREE_WORDS = { crit: "critical success", success: "success", fail: "failure", critfail: "critical failure", mark: "it happened" };

const clock = (at) => {
  const t = toMs(at);
  return Number.isFinite(t) ? new Date(t).toISOString().slice(11, 16) : "--:--";
};

/** The page Claude reads first when planning the next evening: her notes word for word, then what happened, in order. */
export function notesMarkdown(data) {
  const e = data.evening;
  const r = data.record ?? {};
  const lines = [`# Session notes · ${e.id}`, ""];
  lines.push(`Begun ${e.startedAt ?? "?"}; ${e.endedAt ? `ended ${e.endedAt}` : "**still open** (End the session was not pressed yet)"}. Times are UTC.`, "");
  lines.push("## Her notes, word for word", "");
  lines.push(e.text.trim() ? e.text.replace(/\s+$/, "") : "*(none written)*", "");
  lines.push("## What happened, in order (the session log)", "");
  if (r.log?.length) for (const l of r.log) lines.push(`- ${clock(l.at)} ${l.text}`);
  else lines.push("- (nothing logged)");
  lines.push("", "## The Book: ticks, endings and rolls", "");
  const pages = new Set([...Object.keys(r.ticks ?? {}), ...Object.keys(r.endings ?? {}), ...Object.keys(r.results ?? {}).map((k) => k.split("/")[0])]);
  if (!pages.size) lines.push("- (nothing ticked or rolled)");
  for (const page of [...pages].sort()) {
    lines.push(`- **${page}**`);
    for (const [key, at] of Object.entries(r.ticks?.[page] ?? {})) lines.push(`  - ticked ${key} (${clock(at)})`);
    for (const [key, n] of Object.entries(r.endings?.[page] ?? {})) lines.push(`  - ${key}: something else${n.note ? `: ${n.note}` : ""}`);
    for (const [k, list] of Object.entries(r.results ?? {})) {
      if (k.split("/")[0] !== page) continue;
      for (const res of list) lines.push(`  - ${k.split("/")[1]}: ${res.who ?? "the table"}, ${DEGREE_WORDS[res.degree] ?? res.degree} (${clock(res.at)})`);
    }
  }
  return `${lines.join("\n")}\n`;
}

/** Her notes as an entry for the rants archive: a dated heading, one line on what it is, then her words, quoted. */
export function rantsEntry(data) {
  const e = data.evening;
  const quoted = e.text.replace(/\s+$/, "").split("\n").map((l) => (l ? `> ${l}` : ">")).join("\n");
  return `\n## ${e.id} · end-of-session notes (the GM's notepad)\n\nHer notes at the end of the evening, typed in the GM Book's notepad and brought home by npm run notes.\n\n${quoted}\n`;
}
