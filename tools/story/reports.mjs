// Session reports (design/session-cycle.md §4; D119): what happened at the table on one evening, written by Claude from
// the debrief and corrected by Ingram, one file each in canon/reports/Rnnn.md.
//
// A report is to play what a decision record is to the plan: it holds her words (`## Ingram`, verbatim) about what
// happened, and a fact filed from it is **Finished** (her Core's fourth state): ink, `status: decided`, citing the report
// and carrying `finished: Rnnn`. Everything else in a report is Claude's summary, which she reads and corrects.
//
//   # R001 · 2027-02-08 · Session 1 · The Road In to the Canteen
//   session: 1                       (or x for Session X, the test session)
//   played: 2027-02-08
//   episodes: c1e1
//   scenes: episode-c1e1--the-road-in, episode-c1e1--assembly
//   players: who was at the table, as she names them
//   state: draft | confirmed         (confirmed: she has read it and has nothing left to correct)
//
//   ## At a glance / ## What happened (### <scene id> · title) / ## The players / ## Choices / ## What worked /
//   ## What didn't / ## Ingram / ## Finished (- `fact.id` — words) / ## Ripples / ## For next session (- [ ] item) /
//   ## Questions still open (- question)
import fs from "node:fs";
import path from "node:path";

export const REPORT_STATES = Object.freeze(["draft", "confirmed"]);
export const REPORT_SECTIONS = Object.freeze([
  "At a glance", "What happened", "The players", "Choices", "What worked", "What didn't",
  "Ingram", "Finished", "Ripples", "For next session", "Questions still open",
]);
const HEAD = /^# (R\d{3}) · (\d{4}-\d{2}-\d{2}) · (.+)$/;
const lf = (s) => String(s).replace(/\r\n/g, "\n");
const list = (v) => String(v || "").split(",").map((s) => s.trim()).filter(Boolean);

export function parseReport(text, file) {
  text = lf(text);
  const lines = text.split("\n");
  const head = lines[0].match(HEAD);
  if (!head) throw new Error(`${file}: the first line must be "# Rnnn · YYYY-MM-DD · title"`);
  const fields = {};
  let i = 1;
  for (; i < lines.length && !lines[i].startsWith("## "); i++) {
    const m = lines[i].match(/^([a-z][a-z-]*): (.*)$/);
    if (m) fields[m[1]] = m[2].trim();
  }
  const sections = [];
  for (; i < lines.length; i++) {
    const h = lines[i].match(/^## (.+)$/);
    if (h) sections.push({ title: h[1].trim(), body: [] });
    else if (sections.length) sections[sections.length - 1].body.push(lines[i]);
  }
  for (const s of sections) s.body = s.body.join("\n").trim();
  const body = (title) => sections.find((s) => s.title === title)?.body || "";
  const finished = [...body("Finished").matchAll(/^- `([a-z0-9-]+\.[a-z0-9-]+)`/gm)].map((m) => m[1]);
  const todo = [...body("For next session").matchAll(/^- \[( |x)\] (.+)$/gm)].map((m) => ({ done: m[1] === "x", text: m[2].trim() }));
  const open = [...body("Questions still open").matchAll(/^- (.+)$/gm)].map((m) => m[1].trim());
  return {
    id: head[1], date: head[2], title: head[3].trim(), file,
    session: fields.session || null, played: fields.played || head[2], state: fields.state || "draft",
    episodes: list(fields.episodes), scenes: list(fields.scenes), players: fields.players || null,
    sections, quotes: (body("Ingram").match(/^> /gm) || []).length, finished, todo, open, text,
  };
}

export function loadReports(root) {
  const dir = path.join(root, "canon", "reports");
  const out = { reports: [], problems: [] };
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir).filter((f) => /^R\d{3}\.md$/.test(f) || f.endsWith(".md") && f !== "README.md").sort()) {
    try { out.reports.push(parseReport(fs.readFileSync(path.join(dir, f), "utf8"), f)); }
    catch (e) { out.problems.push({ level: "error", where: "reports/" + f, message: e.message }); }
  }
  return out;
}

/** The rules a report and its Finished facts keep (called from lib.mjs's check). */
export function checkReports(model, { facts, scenesKnown }) {
  const problems = [];
  const err = (where, message) => problems.push({ level: "error", where, message });
  const warn = (where, message) => problems.push({ level: "note", where, message });
  const reports = new Map((model.reports || []).map((r) => [r.id, r]));
  for (const r of model.reports || []) {
    const at = "reports/" + r.file;
    if (r.file !== r.id + ".md") err(at, `file name must be ${r.id}.md`);
    if (!REPORT_STATES.includes(r.state)) err(at, `state must be ${REPORT_STATES.join(" or ")}, not "${r.state}"`);
    if (r.state === "confirmed" && r.quotes === 0) err(at, "a confirmed report needs her words under ## Ingram");
    for (const s of r.sections) if (!REPORT_SECTIONS.includes(s.title)) warn(at, `"## ${s.title}" is not one of a report's sections`);
    for (const id of r.scenes) if (scenesKnown && !scenesKnown.has(id)) warn(at, `scene ${id} is not in the chapter plan`);
    for (const id of r.finished) {
      const f = facts.get(id);
      if (!f) err(at, `## Finished lists ${id}, which is not a fact`);
      else if (f.meta?.finished !== r.id) err(at, `## Finished lists ${id}, but that fact doesn't say "finished: ${r.id}"`);
    }
  }
  for (const f of facts.values()) {
    const rid = f.meta?.finished;
    if (!rid) continue;
    const at = `world/${f.entity}.md → ${f.id}`;
    const r = reports.get(rid);
    if (!r) { err(at, `finished: ${rid} is not a report`); continue; }
    if (f.status !== "decided" && f.status !== "cut") err(at, `a Finished fact is ink (status: decided), found ${f.status}`);
    if (!f.source.includes(rid)) err(at, `a Finished fact must cite its report, ${rid}`);
    if (!r.finished.includes(f.id)) err(at, `${rid}'s ## Finished doesn't list this fact`);
    if (r.quotes === 0) err(at, `${rid} holds none of her words yet, so nothing filed from it can be Finished`);
  }
  return problems;
}

/** What the Timeline page's Reports tab draws. */
export function reportsView(model) {
  return (model.reports || []).map((r) => ({
    id: r.id, date: r.date, title: r.title, session: r.session, played: r.played, state: r.state,
    episodes: r.episodes, scenes: r.scenes, players: r.players, sections: r.sections, finished: r.finished,
    todo: r.todo, open: r.open, quotes: r.quotes,
  }));
}

/** The next free report id. */
export function nextReportId(model) {
  const n = Math.max(0, ...(model.reports || []).map((r) => Number(r.id.slice(1))));
  return "R" + String(n + 1).padStart(3, "0");
}
