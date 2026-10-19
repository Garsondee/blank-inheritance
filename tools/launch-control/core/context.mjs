// A plain-text brief of the whole state, for Claude to read at the start of any session (and for the chat). Pure.
import { countdownText, minutesText } from "./time.mjs";

const DOT = { green: "ok", amber: "check", red: "NOT OK", grey: "unknown" };

/** The zone a timestamp is written in: "UTC" for a trailing Z, else "UTC+01:00" for the offset it carries. */
const zoneOf = (iso) => {
  const offset = /([+-]\d\d:\d\d)$/.exec(String(iso));
  return offset && !/Z$/.test(String(iso)) ? `UTC${offset[1]}` : "UTC";
};

export function contextText(s, { scenes = false } = {}) {
  const out = [];
  out.push(`LAUNCH CONTROL, ${s.at.slice(0, 16).replace("T", " ")} ${zoneOf(s.at)}`);
  out.push(s.clock.gates.map((g) => `${g.name} in ${countdownText(g.days)} (${g.dateText})`).join(" · "));
  out.push("");
  const t = s.queue.totals;
  out.push(`WAITING ON INGRAM: ${t.count} items, about ${minutesText(t.minutes)} (${t.quick} take under 10 minutes).`);
  if (s.next) out.push(`Next move: ${s.next.id} ${s.next.title}. ${s.next.why}`);
  out.push("");
  out.push(`TODAY'S THREE (${s.plan.date}):`);
  if (!s.plan.items.length) out.push("  not chosen yet");
  for (const i of s.plan.items) out.push(`  [${i.done ? "x" : " "}] ${i.id} ${i.title}`);
  out.push("");
  out.push("SAFE?");
  for (const l of s.safety.lights) out.push(`  ${l.label}: ${DOT[l.light]}. ${l.text}`);
  out.push("");
  out.push(`SCENES (chapter ${s.scenes.chapter}): ${s.scenes.totals.ready} of ${s.scenes.totals.written} written scenes are ready to run; ${s.scenes.totals.unwritten} not written; ${s.scenes.totals.seamFail} broken and ${s.scenes.totals.seamWarn} noted hand-offs; ${s.scenes.totals.changed} changed since she read them.`);
  out.push(`  Ready means: ${s.scenes.definition.required.join(", ")}${s.scenes.definition.proposed ? " (a proposal; her call, " + (s.scenes.definition.cardId || "no card") + ")" : ""}.`);
  if (scenes) {
    out.push("");
    out.push("EVERY SCENE IN THE PLAN (ladder: " + s.scenes.rungs.map((r) => r.label).join(", ") + "; ● yes ◐ look ✕ no ○ not yet · waits):");
    const M = { ok: "●", warn: "◐", fail: "✕", todo: "○", na: "·" };
    for (const r of s.scenes.rows) {
      const marks = s.scenes.rungs.map((g) => M[r.rungs[g.key]?.state ?? "na"]).join("");
      out.push(`  ${String(r.n).padStart(2)}. [${r.ep}] ${r.title} (${r.state}) ${marks}${r.ready ? " READY" : r.step ? " next: " + r.step.text : ""}  ${r.id}`);
    }
  }
  out.push("");
  out.push("PACE:");
  for (const p of s.pace) out.push(`  ${p.line}`);
  out.push(`  ${s.buffer.line}`);
  out.push("");
  out.push("WORRIES:");
  for (const w of s.worries) out.push(`  ${DOT[w.light]}: ${w.label}. ${w.evidence}`);
  if (s.focus) out.push("", `FOCUS: ${s.focus.title}${s.focus.note ? ` (${s.focus.note})` : ""}`);
  if (s.briefs.open.length) {
    out.push("", "OPEN BRIEFS (waiting for her answer):");
    for (const b of s.briefs.open) out.push(`  ${b.id} [${b.kind}] ${b.title}`);
  }
  if (s.parked.length) {
    out.push("", "PARKED THOUGHTS:");
    for (const p of s.parked) out.push(`  ${p.id}: ${p.text}`);
  }
  if (s.handoff.length) {
    out.push("", "HAND-OFF NOTES (newest first):");
    for (const h of s.handoff) out.push(`  ${h.at.slice(0, 16).replace("T", " ")} (${h.by}): ${h.text}`);
  }
  if (s.errors?.length) out.push("", `PROBLEMS READING: ${s.errors.join("; ")}`);
  return out.join("\n");
}

/** The few lines a new session starts with: where things stand, what is next, and where the last one stopped. */
export function sessionStartText(s) {
  const out = [`Launch Control: ${s.line}.`];
  if (s.next) out.push(`  Next move for Ingram: ${s.next.id} ${s.next.title}. ${s.next.why}`);
  const items = s.plan.items;
  if (items.length) out.push(`  Today's three: ${items.filter((i) => i.done).length} of ${items.length} done.`);
  if (s.briefs.open.length) out.push(`  Waiting for her answer in the pane: ${s.briefs.open.map((b) => `${b.id} ${b.title}`).join("; ")}.`);
  if (s.parked.length) out.push(`  Parked thoughts: ${s.parked.length} (call the state tool).`);
  if (s.focus) out.push(`  Focus: ${s.focus.title}${s.focus.note ? ` (${s.focus.note})` : ""}.`);
  const note = s.handoff[0];
  if (note) out.push(`  Where the last session stopped (${note.at.slice(0, 16).replace("T", " ")}): ${note.text}`);
  const bad = s.safety.lights.filter((l) => l.light === "red" || l.light === "amber");
  for (const l of bad) out.push(`  Safety, ${l.label}: ${l.text}`);
  if (s.scenes.hidden.count) out.push(`  ${s.scenes.hidden.count} scene${s.scenes.hidden.count === 1 ? " awaits" : "s await"} her read with no card of ${s.scenes.hidden.count === 1 ? "its" : "their"} own (about ${Math.round(s.scenes.hidden.minutes)} min).`);
  out.push("  The state tool (mcp__launch-control__state) gives the rest; briefs go to her with post_brief, never as a story question in chat.");
  return out.join("\n");
}
