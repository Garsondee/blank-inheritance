/**
 * Trackers: a way to keep score of any task the table imagines (design/improv-kit.md section 3; D121). Pure: no Foundry.
 *
 * Five kinds, each one of GM Core's own subsystems (reference/srd/gm-core/1124 to 1170) or the time limit its Victory
 * Points describe, so each works in SF2E as written, and no more than five so they stay easy to remember:
 *
 *   progress      Victory Points (and Research): points toward a goal, with thresholds that each give something
 *   influence     Influence: one person's goodwill in points, with thresholds
 *   chase         Chases: a run of obstacles, each needing Chase Points; the other side moves on at its own pace
 *   infiltration  Infiltration: the other side's Awareness rising through thresholds, and the group's Edge Points
 *   countdown     a time limit: rounds or minutes until something happens
 *
 * A check moves points by its degree, GM Core's rule for Victory Points: critical success +2, success +1, failure 0,
 * critical failure -1. Everything here makes a new object; nothing is edited in place. The state is one world setting the
 * GM writes and every client reads (foundry/trackers.mjs), so nothing secret goes in it: a tracker is what the table sees.
 */

export const TRACKER_KINDS = Object.freeze({
  progress: { label: "Progress", icon: "fa-bars-progress", from: "GM Core: Victory Points, Research", hint: "The group working toward a goal: points to the goal, and what each threshold gives." },
  influence: { label: "Influence", icon: "fa-handshake", from: "GM Core: Influence", hint: "One person's goodwill: points, and what each threshold wins from them." },
  chase: { label: "Chase", icon: "fa-person-running", from: "GM Core: Chases", hint: "A run of obstacles: the group earns Chase Points to clear each; the other side moves on one obstacle a round." },
  infiltration: { label: "Infiltration", icon: "fa-user-secret", from: "GM Core: Infiltration", hint: "How aware the other side is, rising through thresholds, and the Edge the group has banked." },
  countdown: { label: "Countdown", icon: "fa-hourglass-half", from: "GM Core: Victory Points' time limit", hint: "Rounds or minutes until something happens." }
});

/** GM Core's Victory Points: how a check's degree moves the points. */
export const DEGREE_POINTS = Object.freeze({ crit: 2, success: 1, fail: 0, critfail: -1 });

/** GM Core's own guide to how many points a goal needs (Victory Points, "Thresholds"). */
export const SIZES = Object.freeze({
  quick: { label: "A quick scene", goal: 4, thresholds: [] },
  long: { label: "A long scene", goal: 8, thresholds: [4] },
  session: { label: "Most of a session", goal: 20, thresholds: [5, 10, 15] }
});

export const emptyTrackers = () => ({ version: 1, list: [] });

const int = (n, fallback = 0) => (Number.isFinite(Number(n)) ? Math.round(Number(n)) : fallback);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const words = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const thresholdsOf = (list) => (list ?? []).map((t) => (typeof t === "number" ? { at: t, text: "" } : { at: int(t.at), text: words(t.text) })).filter((t) => t.at > 0).sort((a, b) => a.at - b.at);

/**
 * A new tracker. `opts`: name (what it is about), and per kind:
 *   progress / influence   goal, thresholds [{ at, text }] (or numbers), size (a SIZES key, for the defaults)
 *   chase                  obstacles [{ name, need }] or count + need (default 5 obstacles needing 3 each), lead (how far
 *                          ahead the other side starts; negative = behind the group)
 *   infiltration           max (default 20), thresholds (default 5, 10, 15 and the end)
 *   countdown              length, unit ("rounds" | "minutes" | ""), then (what happens when it fills)
 */
export function makeTracker(kind, opts = {}, { id, at = null } = {}) {
  if (!TRACKER_KINDS[kind]) throw new Error(`"${kind}" is not a kind of tracker (${Object.keys(TRACKER_KINDS).join(", ")})`);
  if (!id) throw new Error("a tracker needs an id");
  const name = words(opts.name) || TRACKER_KINDS[kind].label;
  const base = { id, kind, name, made: at, ended: false };
  if (kind === "progress" || kind === "influence") {
    const size = SIZES[opts.size] ?? (kind === "influence" ? { goal: 6, thresholds: [2, 4] } : SIZES.quick);
    const goal = Math.max(1, int(opts.goal, size.goal));
    const thresholds = thresholdsOf(opts.thresholds ?? size.thresholds).filter((t) => t.at < goal);
    return { ...base, points: 0, goal, thresholds, ...(kind === "influence" ? { person: words(opts.person) || null } : {}) };
  }
  if (kind === "chase") {
    const obstacles = Array.isArray(opts.obstacles) && opts.obstacles.length
      ? opts.obstacles.map((o, i) => ({ name: words(o.name) || `Obstacle ${i + 1}`, need: Math.max(1, int(o.need, 3)), have: 0 }))
      : Array.from({ length: clamp(int(opts.count, 5), 2, 12) }, (_, i) => ({ name: `Obstacle ${i + 1}`, need: Math.max(1, int(opts.need, 3)), have: 0 }));
    return { ...base, obstacles, at: 0, other: clamp(int(opts.lead, 1), -obstacles.length, obstacles.length) };
  }
  if (kind === "infiltration") {
    const max = Math.max(4, int(opts.max, 20));
    const thresholds = thresholdsOf(opts.thresholds ?? [
      { at: Math.round(max / 4), text: "They are on guard" },
      { at: Math.round(max / 2), text: "They are searching" },
      { at: Math.round((3 * max) / 4), text: "The alarm is up" }
    ]).filter((t) => t.at < max);
    return { ...base, awareness: 0, max, thresholds, edge: 0, end: words(opts.end) || "Found out: the infiltration fails" };
  }
  const length = clamp(int(opts.length, 6), 1, 60);
  return { ...base, filled: 0, length, unit: ["rounds", "minutes"].includes(opts.unit) ? opts.unit : "", then: words(opts.then) || null };
}

/**
 * Move a tracker. `field`: what moves (points | awareness | edge | filled | other | have), `delta` how far. Clamped to the
 * tracker's own range; a chase's `have` carries over into the next obstacle when one is cleared.
 */
export function nudge(t, field, delta) {
  const d = int(delta);
  if (!d) return t;
  if (t.kind === "progress" || t.kind === "influence") {
    if (field !== "points") return t;
    return { ...t, points: clamp(t.points + d, 0, t.goal) };
  }
  if (t.kind === "infiltration") {
    if (field === "awareness") return { ...t, awareness: clamp(t.awareness + d, 0, t.max) };
    if (field === "edge") return { ...t, edge: clamp(t.edge + d, 0, 99) };
    return t;
  }
  if (t.kind === "countdown") return field === "filled" ? { ...t, filled: clamp(t.filled + d, 0, t.length) } : t;
  if (t.kind === "chase") {
    if (field === "other") return { ...t, other: clamp(t.other + d, -t.obstacles.length, t.obstacles.length) };
    if (field !== "have") return t;
    const obstacles = t.obstacles.map((o) => ({ ...o }));
    let at = t.at;
    if (d > 0) {
      let left = d;
      while (left > 0 && at < obstacles.length) {
        const room = obstacles[at].need - obstacles[at].have;
        const step = Math.min(room, left);
        obstacles[at].have += step;
        left -= step;
        if (obstacles[at].have >= obstacles[at].need) at += 1;
      }
    } else if (at < obstacles.length) {
      // a lost point comes off the obstacle in hand; an obstacle already cleared stays cleared
      obstacles[at].have = Math.max(0, obstacles[at].have + d);
    }
    return { ...t, obstacles, at };
  }
  return t;
}

/** A check's degree, applied as GM Core's Victory Points move points: the field that degree moves for this kind. */
export function applyDegree(t, degree) {
  const d = DEGREE_POINTS[degree];
  if (d === undefined) throw new Error(`"${degree}" is not a degree (${Object.keys(DEGREE_POINTS).join(", ")})`);
  const field = t.kind === "chase" ? "have" : t.kind === "infiltration" ? "edge" : t.kind === "countdown" ? "filled" : "points";
  if (t.kind === "infiltration") {
    // Infiltration: success earns no Awareness; a failure raises it (GM Core: AP rise as the group is noticed).
    return degree === "critfail" ? nudge(t, "awareness", 2) : degree === "fail" ? nudge(t, "awareness", 1) : t;
  }
  return nudge(t, field, d);
}

export const endTracker = (t, ended = true) => ({ ...t, ended: Boolean(ended) });

/** What a tracker shows: one line, a fraction filled, the threshold just passed and the next, and whether it is done. */
export function trackerView(t) {
  const k = TRACKER_KINDS[t.kind];
  const base = { id: t.id, kind: t.kind, label: k.label, icon: k.icon, name: t.name, ended: t.ended };
  if (t.kind === "progress" || t.kind === "influence") {
    const passed = t.thresholds.filter((x) => x.at <= t.points);
    const next = t.thresholds.find((x) => x.at > t.points) ?? null;
    return { ...base, value: t.points, max: t.goal, fill: t.points / t.goal, done: t.points >= t.goal, ticks: t.thresholds.map((x) => ({ at: x.at / t.goal, text: x.text, passed: x.at <= t.points })),
      line: `${t.points} of ${t.goal}${next ? ` · next at ${next.at}${next.text ? `: ${next.text}` : ""}` : t.points >= t.goal ? " · done" : ""}`, last: passed.length ? passed[passed.length - 1].text : null, person: t.person ?? null };
  }
  if (t.kind === "infiltration") {
    const passed = t.thresholds.filter((x) => x.at <= t.awareness);
    const found = t.awareness >= t.max;
    return { ...base, value: t.awareness, max: t.max, fill: t.awareness / t.max, done: found, edge: t.edge, ticks: t.thresholds.map((x) => ({ at: x.at / t.max, text: x.text, passed: x.at <= t.awareness })),
      line: `Awareness ${t.awareness} of ${t.max}${found ? ` · ${t.end}` : passed.length ? ` · ${passed[passed.length - 1].text}` : ""} · Edge ${t.edge}`, last: found ? t.end : passed.length ? passed[passed.length - 1].text : null };
  }
  if (t.kind === "countdown") {
    const left = t.length - t.filled;
    return { ...base, value: t.filled, max: t.length, fill: t.filled / t.length, done: left === 0, segments: Array.from({ length: t.length }, (_, i) => i < t.filled),
      line: left === 0 ? `Time's up${t.then ? `: ${t.then}` : ""}` : `${left} ${t.unit || (left === 1 ? "step" : "steps")} left${t.then ? ` · then ${t.then}` : ""}`, last: left === 0 ? t.then : null };
  }
  const n = t.obstacles.length;
  const escaped = t.at >= n;
  const current = escaped ? null : t.obstacles[t.at];
  const otherAt = clamp(t.at + t.other, 0, n);
  return { ...base, value: t.at, max: n, fill: t.at / n, done: escaped, obstacles: t.obstacles.map((o, i) => ({ name: o.name, need: o.need, have: o.have, cleared: i < t.at, current: i === t.at })), otherAt,
    line: escaped ? "Through every obstacle" : `${current.name}: ${current.have} of ${current.need} · the other side is ${t.other === 0 ? "level with them" : t.other > 0 ? `${t.other} ahead` : `${-t.other} behind`}` };
}

/* ---------------------------------------------------------------- the list */

export const addTracker = (state, t) => ({ ...state, list: [...(state?.list ?? []), t] });
export const updateTracker = (state, id, step) => ({ ...state, list: (state?.list ?? []).map((t) => (t.id === id ? step(t) : t)) });
export const removeTracker = (state, id) => ({ ...state, list: (state?.list ?? []).filter((t) => t.id !== id) });
export function normalizeTrackers(raw) {
  const list = Array.isArray(raw?.list) ? raw.list.filter((t) => t && TRACKER_KINDS[t.kind] && typeof t.id === "string") : [];
  return { version: 1, list };
}
