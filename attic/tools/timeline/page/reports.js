// Reports (D119; design/session-cycle.md §4): what happened at the table, one report per evening, written in the debrief
// and corrected by Ingram. The newest first; open one to read it whole. Read-only here: she corrects a report by telling
// Claude, in the debrief or any day after, and the change shows on the next refresh.
import { inline } from "./core.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
let open = null;

/** A report section's Markdown, the little of it reports use: ### headings, lists, [ ] boxes, > her words, paragraphs. */
export function sectionHtml(body) {
  const out = [];
  let list = null, quote = null, para = [];
  const flush = () => {
    if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; }
    if (list) { out.push(`<ul>${list.join("")}</ul>`); list = null; }
    if (quote) { out.push(`<blockquote>${quote.map((q) => `<p>${inline(q)}</p>`).join("")}</blockquote>`); quote = null; }
  };
  for (const line of String(body || "").split("\n")) {
    const t = line.trim();
    if (!t) { flush(); continue; }
    let m;
    if ((m = t.match(/^###\s+(.+)$/))) { flush(); out.push(`<h4>${inline(m[1])}</h4>`); continue; }
    if ((m = t.match(/^>\s?(.*)$/))) { if (para.length || list) flush(); (quote ||= []).push(m[1]); continue; }
    if ((m = t.match(/^- \[( |x)\] (.+)$/))) { if (para.length || quote) flush(); (list ||= []).push(`<li class="todo${m[1] === "x" ? " done" : ""}"><span class="box">${m[1] === "x" ? "☑" : "☐"}</span> ${inline(m[2])}</li>`); continue; }
    if ((m = t.match(/^- (.+)$/))) { if (para.length || quote) flush(); (list ||= []).push(`<li>${inline(m[1])}</li>`); continue; }
    if (list || quote) flush();
    para.push(t);
  }
  flush();
  return out.join("");
}

/** Draw the Reports tab into `root`. ctx: { snap, redraw }. */
export function renderReports(root, { snap, redraw = null }) {
  root.classList.add("reportsview");
  const reports = [...(snap.reports || [])].sort((a, b) => b.played.localeCompare(a.played) || b.id.localeCompare(a.id));
  const head = el("div", "rp-head");
  head.innerHTML = `<h2>Reports</h2><p>What happened at the table, one report per evening: written with you in the debrief (<code>/debrief</code>), `
    + `then corrected by you. What it files becomes <b>Finished</b>: facts from actual play, which the next session is written from.</p>`;
  root.append(head);
  if (!reports.length) {
    root.append(el("p", "muted", "No session has been debriefed yet. After an evening at the table, say /debrief in a Claude session: it pulls the evening home from the server and asks you about it."));
    return;
  }
  const current = reports.find((r) => r.id === open) || null;
  if (!current) {
    const listEl = el("div", "rp-list");
    for (const r of reports) {
      const b = el("button", `rp-card st-${r.state}`);
      const todo = r.todo.filter((t) => !t.done).length;
      b.innerHTML = `<span class="rp-date">${esc(r.played)}</span><span class="rp-title">${esc(r.title)}</span>`
        + `<span class="rp-state">${r.state === "confirmed" ? "confirmed by you" : "draft: still being corrected"}</span>`
        + `<span class="rp-meta muted">${r.scenes.length} scene(s) · ${r.finished.length} Finished · ${todo} to prepare · ${r.open.length} question(s) open</span>`;
      b.onclick = () => { open = r.id; redraw?.(); };
      listEl.append(b);
    }
    root.append(listEl);
    return;
  }
  const back = el("button", "btn", "← All reports");
  back.onclick = () => { open = null; redraw?.(); };
  root.append(back);
  const doc = el("article", `rp-doc st-${current.state}`);
  doc.innerHTML = `<h3>${esc(current.title)}</h3><p class="muted">${esc(current.id)} · played ${esc(current.played)}${current.players ? ` · ${esc(current.players)}` : ""} · `
    + `${current.state === "confirmed" ? "confirmed by you" : "draft: still being corrected"}</p>`
    + current.sections.map((s) => `<section class="rp-sec${s.title === "Ingram" ? " hers" : ""}"><h3>${esc(s.title === "Ingram" ? "Your words" : s.title)}</h3>${sectionHtml(s.body) || '<p class="muted">—</p>'}</section>`).join("");
  root.append(doc);
}
