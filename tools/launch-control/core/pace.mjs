// How much of her time is left to spend, and whether the days left cover it. Honest arithmetic, said plainly. Pure.
import { daysBetween, minutesText, workdaysBetween, dateText } from "./time.mjs";

export const DEFAULT_CONFIG = Object.freeze({
  minutesPerDay: 60,
  daysPerWeek: 5,
  scenesPerSession: 7,
  bufferTargetSessions: 3,
  readMinutesPerLaterScene: 12,
  required: null,
});

/**
 * Her minutes against each gate. Gates are listed in date order and the work is cumulative: Session 1 also needs everything
 * Session 0 needs. `queue` is the scored queue; `laterMinutes` is the reading still to come as unwritten scenes get written.
 * `gates`: [{ name, date, days }].
 */
export function paceFor({ queue, gates, today, config = DEFAULT_CONFIG, laterMinutes = 0, hidden = { minutes: 0, count: 0 } }) {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const ordered = [...gates].sort((a, b) => a.days - b.days);
  const out = [];
  let running = 0;
  ordered.forEach((gate, i) => {
    const mine = queue.filter((q) => q.gate === gate.name);
    const minutes = mine.reduce((n, q) => n + q.minutes, 0);
    running += minutes;
    const last = i === ordered.length - 1;
    const later = last ? laterMinutes : 0;
    const unlisted = last ? hidden.minutes : 0;
    const total = running + later + unlisted;
    const workdays = workdaysBetween(today, gate.date, cfg.daysPerWeek);
    const capacity = workdays * cfg.minutesPerDay;
    const needDays = Math.ceil(total / cfg.minutesPerDay);
    const slackDays = workdays - needDays;
    const ratio = capacity > 0 ? total / capacity : total > 0 ? Infinity : 0;
    out.push({
      gate: gate.name,
      date: gate.date,
      days: gate.days,
      items: mine.length,
      minutes,
      cumulativeMinutes: running,
      laterMinutes: later,
      unlistedMinutes: unlisted,
      unlistedCount: last ? hidden.count : 0,
      totalMinutes: total,
      workdays,
      needDays,
      slackDays,
      ratio: Number.isFinite(ratio) ? Math.round(ratio * 100) / 100 : 99,
      fits: total <= capacity,
      line: paceLine(gate, total, later, unlisted, last ? hidden.count : 0, workdays, needDays, cfg),
    });
  });
  return out;
}

function paceLine(gate, total, later, unlisted, unlistedCount, workdays, needDays, cfg) {
  const parts = [];
  if (later) parts.push(`${minutesText(later)} of reading still to come`);
  if (unlisted) parts.push(`${minutesText(unlisted)} of reading for ${unlistedCount} scene${unlistedCount === 1 ? " that has" : "s that have"} no card`);
  const base = `Your part of ${gate.name} is about ${minutesText(total)}${parts.length ? ` (${parts.join(", ")})` : ""}.`;
  if (total === 0) return `Nothing of yours is waiting for ${gate.name}.`;
  return `${base} At ${cfg.minutesPerDay} min a day that is ${needDays} working day${needDays === 1 ? "" : "s"} of the ${workdays} you have before ${dateText(gate.date)}.`;
}

/** Sessions of finished content ahead of the table, against the target she set. */
export function bufferFor({ readyScenes, config = DEFAULT_CONFIG }) {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const sessions = Math.round((readyScenes / cfg.scenesPerSession) * 10) / 10;
  return {
    readyScenes,
    sessions,
    target: cfg.bufferTargetSessions,
    scenesPerSession: cfg.scenesPerSession,
    met: sessions >= cfg.bufferTargetSessions,
    line: `${readyScenes} scene${readyScenes === 1 ? "" : "s"} ready to run: about ${sessions} session${sessions === 1 ? "" : "s"} of content (the target is ${cfg.bufferTargetSessions}).`,
  };
}

/** How many days to each gate, from milestone cards `{ id, title, due_at }`. */
export function gatesFrom(milestones, today) {
  return milestones
    .filter((m) => m.due_at)
    .map((m) => {
      const [name, what = ""] = String(m.title).split(":");
      return { id: m.id, name: name.trim(), what: what.trim(), date: String(m.due_at).slice(0, 10), days: daysBetween(today, m.due_at) };
    })
    .sort((a, b) => a.days - b.days);
}
