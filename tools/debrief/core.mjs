// The debrief's pure half (design/session-cycle.md §4; D119): what the harvest says an evening held, as a digest Claude
// reads before asking Ingram anything, and the skeleton of that evening's report. No file access here: debrief.mjs reads
// the harvest and hands the parsed JSON in, so every rule below can be tested on plain data.

import { latestImprov, placeWords, validateImprovRecord } from "../../module/blank-inheritance/scripts/core/book/improvise.mjs";
import { parsePage } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";

const hhmm = (iso) => String(iso || "").slice(11, 16);
const dayOf = (iso) => String(iso || "").slice(0, 10);

/** The pages made at the table that evening (design/improvised-scenes.md §3): what each was, where, who and which checks. */
function improvisedOf(records, days) {
  return latestImprov(records.filter((r) => validateImprovRecord(r).length === 0 && days.has(dayOf(r.at)))).map((r) => {
    let page = null;
    try { page = parsePage(r.text, { file: `${r.sceneId}.md` }); } catch { /* a page that no longer reads still says its title and place */ }
    return {
      id: r.sceneId, title: r.title, at: r.at, by: r.by, place: placeWords(r.place), placeKind: r.place?.kind ?? "later",
      buildingId: r.place?.buildingId ?? null, locationId: r.place?.id ?? null,
      cast: page?.cast ?? [], newPeople: (page?.people ?? []).map((p) => p.name),
      checks: (page?.levers ?? []).filter((l) => l.check).map((l) => `${l.check.label} DC ${l.check.dc}${l.gets ? `: ${l.gets}` : ""}`)
    };
  });
}

/** The next calendar day, so an evening that runs past midnight (UTC) is read whole. */
export function nextDay(date) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Gather one evening from what the harvest holds for its date and the morning after.
 * @param {{ date: string, sessions?: object[], chats?: object[], bookStates?: object[], haunts?: object|null }} input
 *   `sessions` and `chats` are the harvested files' JSON (`{ date, entries }`), `bookStates` the `book-state-<day>.json`
 *   files (`{ savedAt, state }`); any of them may be missing.
 */
export function gatherEvening({ date, sessions = [], chats = [], bookStates = [], haunts = null, improv = [] }) {
  const days = new Set([date, nextDay(date)]);
  const keep = (file) => file && days.has(file.date);
  const log = sessions.filter(keep).flatMap((f) => f.entries || []).sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const chat = chats.filter(keep).flatMap((f) => f.entries || []).sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const book = bookStates.filter((b) => b && days.has(dayOf(b.savedAt))).sort((a, b) => String(a.savedAt).localeCompare(String(b.savedAt))).pop() || null;

  // The scenes, in the order they went live; a scene's landing comes from its "Closed" line or the Book's landings.
  const scenes = [];
  const byId = new Map();
  for (const e of log) {
    const m = String(e.context?.subject || e.subject || "").match(/^book:([a-z0-9-]+)/);
    if (!m) continue;
    const id = m[1];
    if (!byId.has(id)) { const s = { id, title: null, live: null, closed: null, landing: null, lines: [] }; byId.set(id, s); scenes.push(s); }
    const s = byId.get(id);
    const live = String(e.text).match(/^Live: (.+?)\.?$/);
    const closed = String(e.text).match(/^Closed (.+?)(?:: (.+?))?\.?$/);
    if (live) { s.title ||= live[1]; s.live ||= e.at; }
    else if (closed) { s.title ||= closed[1]; s.closed = e.at; s.landing = closed[2] || s.landing; }
    else s.lines.push(e);
  }
  const state = book?.state || null;
  for (const [id, l] of Object.entries(state?.landings || {})) {
    if (!byId.has(id)) { const s = { id, title: null, live: null, closed: null, landing: null, lines: [] }; byId.set(id, s); scenes.push(s); }
    const s = byId.get(id);
    s.landing ||= l.title || l.custom || l.id || null;
  }

  const rolls = chat.filter((e) => e.check || (e.rolls || []).length).map((e) => ({
    at: e.at, who: e.speaker || e.author, what: String(e.text || "").split("\n")[0],
    total: e.check?.total ?? e.rolls?.[0]?.total ?? null, degree: e.check?.degree ?? null,
  }));
  // The GM's own typed lines: what a moment meant, the one thing nothing else records.
  const notes = log.filter((e) => !/^book:/.test(String(e.context?.subject || e.subject || "")) && !/^clock::/.test(String(e.context?.subject || "")));

  return {
    date, scenes, notes, rolls, book: state,
    savedAt: book?.savedAt || null,
    flags: Object.entries(state?.flags || {}).map(([flag, v]) => ({ flag, by: v.by || null, who: v.who || [] })),
    picks: Object.entries(state?.picks || {}).map(([where, answers]) => ({ where, answers })),
    attitudes: Object.entries(state?.attitudes || {}).map(([person, step]) => ({ person, step })),
    clocks: Object.entries(state?.clocks || {}).map(([id, c]) => ({ id, ...c })),
    events: (state?.events || []).filter((e) => days.has(dayOf(e.at))),
    haunts,
    improvised: improvisedOf(improv, days),
    empty: !log.length && !chat.length && !state && !improvisedOf(improv, days).length,
  };
}

/** The digest Claude reads first, in plain lines: what the harvest knows, and what it can't know. */
export function digest(evening) {
  const out = [`# What the harvest holds for the evening of ${evening.date}`, ""];
  if (evening.empty) {
    out.push("Nothing: no session log, no chat and no Book state for this date or the morning after.",
      "The debrief runs on her words alone (design/session-cycle.md §4).", "");
    return out.join("\n");
  }
  out.push("## Scenes, in the order they went live", "");
  if (!evening.scenes.length) out.push("- (the Book logged no scene going live)");
  for (const s of evening.scenes) {
    out.push(`- \`${s.id}\`${s.title ? ` · ${s.title}` : ""}: live ${hhmm(s.live) || "?"}, ${s.closed ? `closed ${hhmm(s.closed)}` : "never closed"}${s.landing ? `, landed: ${s.landing}` : ""}`);
    for (const l of s.lines) out.push(`  - ${hhmm(l.at)} ${l.text}`);
  }
  if (evening.improvised?.length) {
    out.push("", "## Made at the table", "", "Pages the GM made mid-session (filed by `npm run book:improvised` as canon/book/improvised/<id>.md). Each needs its place made official (`places adopt`, or `places find` if it was left for later) and its new people given world files.", "");
    for (const p of evening.improvised) {
      out.push(`- \`${p.id}\` · ${p.title} (${hhmm(p.at)}): ${p.place}${p.buildingId ? ` [building ${p.buildingId}]` : ""}${p.locationId ? ` [${p.locationId}]` : ""}`);
      if (p.cast.length) out.push(`  - who: ${p.cast.join(", ")}${p.newPeople.length ? ` (new: ${p.newPeople.join(", ")})` : ""}`);
      for (const c of p.checks) out.push(`  - check: ${c}`);
    }
  }
  out.push("", "## The GM's own notes", "");
  if (!evening.notes.length) out.push("- (none typed)");
  for (const n of evening.notes) out.push(`- ${hhmm(n.at)}${n.tag ? ` [${n.tag}]` : ""} ${n.text}${n.context?.scene ? ` (${n.context.scene})` : ""}`);
  out.push("", "## Flags the Book set", "");
  if (!evening.flags.length) out.push("- (none)");
  for (const f of evening.flags) out.push(`- \`${f.flag}\`${f.by ? ` by ${f.by}` : ""}${f.who.length ? `, by ${f.who.join(", ")}` : ""}`);
  out.push("", "## Each player's answers", "");
  if (!evening.picks.length) out.push("- (none)");
  for (const p of evening.picks) out.push(`- ${p.where}: ${Object.entries(p.answers).map(([u, o]) => `${u} → ${o}`).join("; ")}`);
  out.push("", "## Where people stand now", "");
  if (!evening.attitudes.length) out.push("- (nobody moved)");
  for (const a of evening.attitudes) out.push(`- ${a.person}: ${a.step}`);
  if (evening.clocks.length) {
    out.push("", "## Clocks", "");
    for (const c of evening.clocks) out.push(`- ${c.id}: ${JSON.stringify(Object.fromEntries(Object.entries(c).filter(([k]) => k !== "id")))}`);
  }
  out.push("", `## Rolls in chat (${evening.rolls.length})`, "");
  for (const r of evening.rolls.slice(0, 80)) out.push(`- ${hhmm(r.at)} ${r.who}: ${r.what}${r.total != null ? ` = ${r.total}` : ""}${r.degree ? ` (${r.degree})` : ""}`);
  if (evening.rolls.length > 80) out.push(`- … and ${evening.rolls.length - 80} more`);
  out.push("", "## What the harvest can't know", "",
    "- Why the players chose what they chose, what they said in character, what made the table laugh or go quiet.",
    "- Anything that happened off the Book: an improvised scene, a ruling, a player's idea the GM said yes to.",
    "- What worked and what didn't. These come from her, in the debrief.", "");
  if (!evening.savedAt) out.push("*No Book state was harvested for this evening: flags and answers above may be missing.*", "");
  return out.join("\n");
}

/** A new report's skeleton, filled with what the harvest knows; every summary line is Claude's until she corrects it. */
export function reportSkeleton({ id, date, session, evening, title = null }) {
  const scenes = evening?.scenes || [];
  const episodes = [...new Set(scenes.map((s) => (s.id.match(/^episode-(c\d+e\d+)--/) || [])[1]).filter(Boolean))];
  const name = session ? (String(session).toLowerCase() === "x" ? "Session X" : `Session ${session}`) : "Session";
  const lines = [
    `# ${id} · ${date} · ${name}${title ? ` · ${title}` : ""}`,
    `session: ${session ?? "?"}`,
    `played: ${date}`,
    `episodes: ${episodes.join(", ")}`,
    `scenes: ${scenes.map((s) => s.id).join(", ")}`,
    "players: ",
    "state: draft",
    "",
    "## At a glance",
    "",
    "*Three to five plain sentences once the first round of questions is answered.*",
    "",
    "## What happened",
    "",
  ];
  const made = new Map((evening?.improvised || []).map((p) => [p.id, p]));
  for (const s of scenes) {
    const p = made.get(s.id);
    lines.push(`### ${s.id} · ${s.title || "?"}${p ? " (made at the table)" : ""}`, "");
    if (p) lines.push(`Where: ${p.place}`, "");
    lines.push(s.landing ? `The Book recorded it landing: ${s.landing}.` : "*Not closed in the Book: how it ended is a question for her.*", "");
  }
  if (!scenes.length) lines.push("*The Book logged no scenes: the first question is what was played.*", "");
  lines.push(
    "## The players", "", "*One line per character: what they did and what they wanted.*", "",
    "## Choices", "", ...(evening?.flags || []).map((f) => `- \`${f.flag}\`: *why, from her*`), ...(evening?.flags?.length ? [] : ["*What the table chose, and why.*"]), "",
    "## What worked", "", "## What didn't", "",
    "## Ingram", "", "*Her words in the debrief, verbatim, under a dated heading per round.*", "",
    "## Finished", "", "*The facts filed from this evening, each `finished: " + id + "`.*", "",
    "## Ripples", "", "*What each force does next (30 minutes, 24 hours, a week); what the Watcher saw; attitudes; choices paid off by name.*", "",
    "## For next session", "", "- [ ] *what to prepare, fine-tune or drill before the next Monday*", "",
    "## Questions still open", "",
  );
  return lines.join("\n") + "\n";
}

/** Dates the harvest has a session for that no report covers yet. */
export function evenings({ sessionDates = [], bookDates = [], reports = [] }) {
  const covered = new Set(reports.flatMap((r) => [r.played, nextDay(r.played)]));
  return [...new Set([...sessionDates, ...bookDates])].sort().filter((d) => !covered.has(d));
}
