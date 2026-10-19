// Briefs: the only way a decision reaches her through the panel. Ingram, 2026-10-17: "often you will ask my opinion on a
// decision narratively but you won't give me enough context to be able to make a decision." So a decision brief cannot be
// posted without the context (where it sits, what is fixed, why now, each option played out short to long, how it survives
// players going another way, a recommendation), and a call that leaves a field out is refused with the field named.
// Pure. Design: design/control-panel.md sections 1 and 6.

const text = (v) => (typeof v === "string" ? v.trim() : "");
const MAX_BRIEFS = 80;

const DECISION_FIELDS = [
  ["title", "a short title"],
  ["where", "where it sits in the plot"],
  ["fixed", "what is already fixed and cannot move"],
  ["whyNow", "why it has to be decided now"],
];
const OPTION_FIELDS = [
  ["label", "what the option is, in a few words"],
  ["short", "how it plays out in the next scene or two"],
  ["medium", "how it plays out over the next few episodes"],
  ["long", "how it plays out by the end of the book or beyond"],
  ["ifPlayersDeviate", "how it survives the players going another way"],
];

/** Check a brief posted by Claude. Returns { ok: true, brief } or { ok: false, missing: [...], message }. */
export function validateBrief(input) {
  const kind = text(input?.kind) || "decision";
  const missing = [];
  const brief = { kind, title: text(input?.title), ref: text(input?.ref) || null };

  if (kind === "decision") {
    for (const [f, say] of DECISION_FIELDS) {
      brief[f] = text(input?.[f]);
      if (!brief[f]) missing.push(`${f} (${say})`);
    }
    const options = Array.isArray(input?.options) ? input.options : [];
    if (options.length < 2 || options.length > 4) missing.push("options (two to four, each a real way to go)");
    brief.options = options.slice(0, 4).map((o, i) => {
      const key = text(o?.key) || String.fromCharCode(97 + i);
      const clean = { key };
      for (const [f, say] of OPTION_FIELDS) {
        clean[f] = text(o?.[f]);
        if (!clean[f]) missing.push(`options[${i}].${f} (${say})`);
      }
      return clean;
    });
    const keys = brief.options.map((o) => o.key);
    if (new Set(keys).size !== keys.length) missing.push("options (each needs its own key)");
    const rec = input?.recommendation;
    brief.recommendation = { key: text(rec?.key), why: text(rec?.why) };
    if (!brief.recommendation.key || !keys.includes(brief.recommendation.key)) missing.push("recommendation.key (the key of the option you recommend)");
    if (!brief.recommendation.why) missing.push("recommendation.why (why you recommend it)");
  } else if (kind === "questions") {
    if (!brief.title) missing.push("title");
    brief.context = text(input?.context);
    const qs = Array.isArray(input?.questions) ? input.questions : [];
    if (qs.length < 1 || qs.length > 4) missing.push("questions (one to four)");
    brief.questions = qs.slice(0, 4).map((q, i) => ({ key: text(q?.key) || `q${i + 1}`, text: text(q?.text), why: text(q?.why) }));
    brief.questions.forEach((q, i) => {
      if (!q.text) missing.push(`questions[${i}].text`);
    });
  } else if (kind === "notice") {
    if (!brief.title) missing.push("title");
    brief.text = text(input?.text);
    if (!brief.text) missing.push("text");
  } else {
    return { ok: false, missing: ["kind (decision, questions or notice)"], message: `Unknown brief kind "${kind}". Use decision, questions or notice.` };
  }

  if (missing.length) return { ok: false, missing, message: `This ${kind} brief cannot be posted yet. It still needs: ${missing.join("; ")}.` };
  return { ok: true, brief };
}

/** Store a validated brief as open; returns its id. */
export function addBrief(state, brief, at) {
  const next = state.briefs.length ? Math.max(...state.briefs.map((b) => Number(b.id.slice(1)) || 0)) + 1 : 1;
  const stored = { id: `b${next}`, ...brief, status: "open", postedAt: at, answer: null };
  state.briefs = [...state.briefs, stored];
  if (state.briefs.length > MAX_BRIEFS) {
    const open = state.briefs.filter((b) => b.status === "open");
    const closed = state.briefs.filter((b) => b.status !== "open").slice(-(MAX_BRIEFS - open.length));
    state.briefs = [...closed, ...open].sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  }
  return stored;
}

/**
 * Record her answer, verbatim. A decision takes a chosen option, her own words, or both; questions take her answers by key.
 * Returns the stored brief, or throws with a plain message.
 */
export function answerBrief(state, id, answer, at) {
  const brief = state.briefs.find((b) => b.id === id);
  if (!brief) throw new Error(`There is no brief ${id}.`);
  if (brief.status !== "open") throw new Error(`Brief ${id} is already ${brief.status}.`);
  if (brief.kind === "decision") {
    const choice = text(answer?.choice);
    const words = typeof answer?.words === "string" ? answer.words.trim() : "";
    if (choice && !brief.options.some((o) => o.key === choice)) throw new Error(`Option ${choice} is not one of this brief's options.`);
    if (!choice && !words) throw new Error("An answer needs a chosen option or her own words.");
    brief.answer = { choice: choice || null, words: words || null, at };
  } else if (brief.kind === "questions") {
    const given = answer?.answers || {};
    const answers = {};
    for (const q of brief.questions) if (typeof given[q.key] === "string" && given[q.key].trim()) answers[q.key] = given[q.key].trim();
    if (!Object.keys(answers).length) throw new Error("Answer at least one question.");
    brief.answer = { answers, at };
  } else brief.answer = { at };
  brief.status = "answered";
  return brief;
}

export function dismissBrief(state, id, at) {
  const brief = state.briefs.find((b) => b.id === id);
  if (!brief) throw new Error(`There is no brief ${id}.`);
  brief.status = "dismissed";
  brief.dismissedAt = at;
  return brief;
}

/** Her answer as the message that goes back to Claude: framed as the panel's, with her words quoted and flagged as hers. */
export function answerMessage(brief) {
  const a = brief.answer;
  const lines = [`Ingram answered brief ${brief.id} ("${brief.title}") in Launch Control.`];
  if (brief.kind === "decision") {
    const opt = brief.options.find((o) => o.key === a.choice);
    if (opt) lines.push(`She chose option ${opt.key}: ${opt.label}.`);
    if (a.words) lines.push(`Her own words, typed in the pane (record them verbatim as hers, never reworded):`, `> ${a.words.replace(/\n/g, "\n> ")}`);
    lines.push("File it by the filing rules (canon decision record, then the ripple), and tell her what changed.");
  } else if (brief.kind === "questions") {
    lines.push("Her answers, typed in the pane (record them verbatim as hers, never reworded):");
    for (const q of brief.questions) if (a.answers[q.key]) lines.push(`${q.key}. ${q.text}`, `> ${a.answers[q.key].replace(/\n/g, "\n> ")}`);
    lines.push("Append them to the rants file and act on them as the Narrative Agent would.");
  }
  return lines.join("\n");
}
