// Dates and durations, in the plain words the panel uses. Pure.
export const DAY_MS = 86_400_000;

/**
 * Now, written with the machine's own UTC offset ("2026-10-20T00:33:15+01:00"), so the first ten characters are her
 * day, not Greenwich's: in British Summer Time the UTC date is still yesterday for the first hour after midnight.
 */
export function localIsoNow(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const east = -date.getTimezoneOffset();
  const abs = Math.abs(east);
  const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  return `${stamp}${east < 0 ? "-" : "+"}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

/** "2026-10-19T22:16:02Z" -> "2026-10-19"; anything unparseable -> "". */
export const dayOf = (iso) => {
  const s = String(iso || "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
};

/** Whole days from one date to another (negative when `to` is earlier). */
export const daysBetween = (from, to) => Math.round((Date.parse(dayOf(to)) - Date.parse(dayOf(from))) / DAY_MS);

/** `iso` plus `n` days, as a date. */
export const addDays = (iso, n) => new Date(Date.parse(dayOf(iso)) + n * DAY_MS).toISOString().slice(0, 10);

/** The days she can plausibly work between two dates, at `perWeek` days a week (an estimate, not a calendar). */
export const workdaysBetween = (from, to, perWeek = 5) => Math.max(0, Math.round((daysBetween(from, to) * perWeek) / 7));

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2027-01-08" -> "Fri 8 Jan". */
export function dateText(iso) {
  const day = dayOf(iso);
  if (!day) return "";
  const d = new Date(Date.parse(day));
  return `${WEEKDAYS[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** 0 -> "under a minute", 45 -> "45 min", 65 -> "1 h 5 min", 600 -> "10 h". */
export function minutesText(m) {
  const n = Math.round(Number(m) || 0);
  if (n < 1) return "under a minute";
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const r = n % 60;
  if (h >= 20) return `${Math.round(n / 60)} h`;
  return r ? `${h} h ${r} min` : `${h} h`;
}

/** A short span of time: "12 s", "5 min", "1 h 12 min". */
export function spanText(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s} s`;
  return minutesText(Math.round(s / 60));
}

/** How long ago a date was, in the words a person would say. */
export function ageText(fromIso, todayIso) {
  const n = daysBetween(fromIso, todayIso);
  if (!Number.isFinite(n)) return "";
  if (n <= 0) return "today";
  if (n === 1) return "yesterday";
  if (n < 14) return `${n} days ago`;
  if (n < 60) return `${Math.round(n / 7)} weeks ago`;
  return `${Math.round(n / 30)} months ago`;
}

/** "81 days", "1 day", "today", "3 days ago". */
export function countdownText(days) {
  if (days === 0) return "today";
  if (days < 0) return `${-days} day${days === -1 ? "" : "s"} ago`;
  return `${days} day${days === 1 ? "" : "s"}`;
}
