/**
 * History (Ingram, 2026-10-31, D107): the lore that happened before Episode 0, on one line.
 *
 * Her words: "a single line for tracking chronology and have notes which appear above and below the line, above for public
 * knowledge, below for secret/hidden events ... the History tab should ONLY show events from before Episode 0." What is here
 * informs the plot and cannot be changed by the players; the Timeline view holds Episode 0 onwards, which they can.
 *
 * Every dated fact that happens before Scene 0 is an event on the line (a year such as 4920 AR runs up to Day 1, and counts). Public means the world knows it (known: some or
 * everyone); everything else is secret. The line is drawn on a log scale of years before Episode 0, so two centuries and last
 * spring both have room, and an empty stretch shows plainly as a gap. Pure: the page and a Foundry window can share it.
 */
import { buildTimeline, SCENE_ZERO_AT } from "./timeline-model.mjs";
import { UNIT_DAYS, PRESENT_YEAR, MONTHS, parseWhen } from "./timeline-when.mjs";
import { horizonOf, chapterOfPlace } from "./timeline-health.mjs";

/** History ends where Episode 0 begins: Scene 0, at the start of Day 0. */
export const HISTORY_ENDS_AT = SCENE_ZERO_AT;

/** Longer than this, a date is a region of time rather than a moment (a single year, or less, is a moment). */
export const REGION_DAYS = UNIT_DAYS.year * 1.5;

/** Public is what the world knows; the rest is hidden. */
export const isPublicKnowledge = (known) => known === "some" || known === "everyone";

/** Years before Episode 0 of a date in days. */
export const yearsBefore = (days) => Math.max(0, (HISTORY_ENDS_AT - days) / UNIT_DAYS.year);

// A note shows the fact itself, clipped: a first sentence alone can say nothing ("Ingredients were expensive.").
const clipText = (text, n = 230) => {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};

/** The month and year in AR of a date in days: "Sarenith 4721 AR". */
export const monthWords = (days) => {
  const y = days / UNIT_DAYS.year + 1e-9;
  return `${MONTHS[Math.min(11, Math.floor((y - Math.floor(y)) * 12))]} ${yearAt(days)} AR`;
};

/**
 * A date as a note shows it. A date counted from another event ("3 days after baldwin-manor.the-siege") reads as its month
 * and year, with how long after what: { when: "Sarenith 4721 AR", after: "3 days after Baldwin Manor" }.
 */
export function whenWords(words, at, titleOf) {
  if (!words) return { when: null, after: null };
  let p;
  try { p = parseWhen(words); } catch { return { when: words, after: null }; }
  if (p.type !== "anchored") return { when: words, after: null };
  return { when: monthWords(at), after: `${p.n} ${p.unit}${p.n === 1 ? "" : "s"} ${p.dir > 0 ? "after" : "before"} ${titleOf(p.anchor)}` };
}

/**
 * Every event before Episode 0, oldest first: { id, ref, entity, entityTitle, title, text, when, status, by, ink, known, side,
 * at, from, to, years, approx }. `id` is the timeline's own item id ("event:<fact>"), so selecting and highlighting work as
 * they do everywhere else on the page.
 */
export function historyEvents(snap, tl = buildTimeline(snap)) {
  const facts = new Map((snap.facts || []).map((f) => [f.id, f]));
  const titles = new Map((snap.entities || []).map((e) => [e.id, e.title]));
  return tl.items
    .filter((i) => i.kind === "event" && i.position?.scale === "days" && i.position.at < HISTORY_ENDS_AT)
    .map((i) => {
      const f = facts.get(i.ref) || {};
      const p = i.position;
      const { when, after } = whenWords(f.when, p.at, (id) => titles.get(facts.get(id)?.entity) || titles.get(id.split(".")[0]) || id);
      return {
        id: i.id, ref: i.ref, entity: i.entity, entityTitle: titles.get(i.entity) || i.entity,
        title: clipText(f.text || i.title), text: f.text || i.title, when, after,
        status: i.status, by: i.by, ink: i.ink, known: i.known || null,
        side: isPublicKnowledge(i.known) ? "public" : "secret",
        at: p.at, from: p.from, to: p.to, years: yearsBefore(p.at), approx: Boolean(p.approx),
        // A region of time (a span of more than a year and a half) is drawn as a bracket and anchored where it begins; a moment, as a dot.
        region: p.to - p.from > REGION_DAYS, anchor: p.to - p.from > REGION_DAYS ? p.from : p.at,
      };
    })
    .sort((a, b) => a.at - b.at || a.ref.localeCompare(b.ref));
}

/**
 * How far each lore event reaches into play (D114: "We should focus on history and content up to Episode 2 only,
 * everything after Episode 2 is Ethereal"). An event is leaned on when the table is told it inside the horizon (the
 * chapter the table is in: Chapter 1 is Episodes One and Two), or when play material inside it (a scene, an objective,
 * a Book page) names it. Map(event id → { reach, why }):
 *   thin   leaned on, and still pencil or open: a thin spot, the lore to firm up first
 *   firm   leaned on, and ink
 *   later  nothing up to the horizon leans on it: ethereal, left loose on purpose
 */
export function historyReach(snap, events) {
  const horizon = horizonOf(snap);
  const facts = new Map((snap.facts || []).map((f) => [f.id, f]));
  const sceneChapter = new Map((snap.scenes || []).map((r) => [r.id, r.chapter || 1]));
  const chapterOfFile = (file) => {
    let m = /^canon\/scenes\/(.+)\.json$/.exec(file);
    if (m) return sceneChapter.get(m[1]) ?? (/^(rest|discovery)--/.test(m[1]) ? 1 : Infinity);
    m = /^canon\/(?:objectives|book)\/c(\d+)e\d/.exec(file);
    if (m) return Number(m[1]);
    if (/^canon\/book\/haunts\//.test(file)) return 1;
    return Infinity;
  };
  // Who and where is on stage up to the horizon: the cast and place of every Book page there (a haunt is a night's rest
  // of Episodes One and Two). Their lore stands behind the scene even when no line of it is said.
  const pageChapter = (p) => (p.episode === "haunts" ? 1 : Number((/^c(\d+)e\d/.exec(p.episode || "") || [])[1] ?? Infinity));
  const onStage = new Map();
  for (const p of snap.pages || []) {
    if (pageChapter(p) > horizon) continue;
    for (const id of [...(p.castEntities || []), p.place].filter(Boolean)) if (!onStage.has(id)) onStage.set(id, p.title);
  }
  const out = new Map();
  for (const e of events) {
    const f = facts.get(e.ref) || {};
    const toldIn = chapterOfPlace(snap, f.told);
    const uses = [...new Set((snap.citations?.[e.ref] || []).filter((w) => chapterOfFile(w.file) <= horizon).map((w) => w.file.replace(/^canon\//, "").replace(/\.(json|md)$/, "")))];
    const told = toldIn <= horizon || uses.length > 0;
    const behind = !told && onStage.has(e.entity);
    const why = told
      ? [toldIn <= horizon ? `told ${f.told === "start" ? "from the start" : `in ${f.told.slice(3)}`}` : "", uses.length ? `named by ${uses.slice(0, 3).join(", ")}${uses.length > 3 ? ` and ${uses.length - 3} more` : ""}` : ""].filter(Boolean).join("; ")
      : behind ? `${e.entityTitle} is on stage in ${onStage.get(e.entity)}, so this stands behind the scene`
      : "nothing up to the end of Episode Two leans on it";
    out.set(e.id, { reach: !(told || behind) ? "later" : e.ink ? "firm" : "thin", how: told ? "told" : behind ? "behind" : null, why });
  }
  return out;
}

/**
 * Where a date sits on the line, 0 (the oldest event) to 1 (Episode 0), on a log scale of years before Episode 0.
 * `span` is the oldest event's years, so the whole line is used.
 */
export function historyX(days, span) {
  const top = Math.log10(1 + Math.max(span, 1));
  return 1 - Math.log10(1 + yearsBefore(days)) / top;
}

/** The span to draw: the oldest event's years before Episode 0 (at least a century). */
export const historySpan = (events) => Math.max(100, ...events.map((e) => yearsBefore(e.from)));

/** Labelled ticks along the line, in years before Episode 0, with the year in AR. */
export function historyTicks(span) {
  const marks = [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 40, 30, 20, 10, 5, 2, 1, 0.25];
  return marks.filter((y) => y <= span * 1.02).map((y) => ({
    years: y,
    label: y >= 1 ? `${y.toLocaleString("en-GB")} ${y === 1 ? "year" : "years"} ago` : "3 months ago",
    year: `${Math.round(PRESENT_YEAR - y)} AR`,
    days: HISTORY_ENDS_AT - y * UNIT_DAYS.year,
  }));
}

/**
 * The gaps: a stretch with nothing on the line that is long for its place in time (at least three years, and at least
 * a third of the way back to the older event). The page shades them so it is plain where history has no events yet.
 */
export function historyGaps(events) {
  const ys = [...new Set(events.map((e) => Math.round(e.years * 10) / 10))].sort((a, b) => b - a);
  const gaps = [];
  for (let i = 0; i + 1 < ys.length; i++) {
    const older = ys[i], newer = ys[i + 1];
    if (older - newer >= 3 && older - newer >= older / 3) gaps.push({ older, newer, years: Math.round(older - newer) });
  }
  return gaps;
}

/**
 * Rows for the notes, one side at a time: each note sits at its x and takes the first row whose last note has ended, so
 * notes never overlap. `width` is the line's width in pixels; returns rows (a Map id -> row) and how many rows each side needs.
 */
export function layoutHistory(events, { width, noteWidth = 230, gap = 10, lead = 12, heightOf = () => 100, span = historySpan(events), xOf = (d) => historyX(d, span) }) {
  // Each note hangs from a straight line down (or up) to its place, entering the note `lead` pixels in from its left edge, and is as
  // tall as its words need (`heightOf`). Notes are placed from the right, each at the smallest distance from the line where it
  // overlaps no note, its own line crosses no nearer note, and it covers no farther note's line: a note to the left climbs above the
  // notes to its right, so every line runs clear from its note to its place. Should nowhere be clear (two lines at one place), it
  // takes the nearest place it overlaps nothing at. `d` is the distance from the line to the note's near edge, `extent` how far
  // each side reaches.
  const rows = new Map();
  const extent = { public: 0, secret: 0 };
  for (const side of ["public", "secret"]) {
    const placed = [];
    const mine = events.filter((x) => x.side === side).map((e) => ({ e, x: xOf(e.anchor ?? e.at) * width })).sort((a, b) => b.x - a.x);
    for (const { e, x } of mine) {
      const h = heightOf(e);
      const left = x - lead, right = left + noteWidth;
      const across = (p) => p.left < right + gap && left < p.right + gap;
      const free = (d) => !placed.some((p) => across(p) && d < p.d + p.h + gap && p.d < d + h + gap);
      const clear = (d) => free(d) && !placed.some((p) =>
        (p.left - 3 <= x && x <= p.right + 3 && p.d < d)
        || (left - 3 <= p.x && p.x <= right + 3 && d < p.d));
      const tries = [...new Set([0, ...placed.flatMap((p) => [p.d + p.h + gap, p.d - h - gap])].filter((d) => d >= 0))].sort((a, b) => a - b);
      const d = tries.find(clear) ?? tries.find(free) ?? Math.max(0, ...placed.map((p) => p.d + p.h + gap));
      placed.push({ d, h, x, left, right });
      rows.set(e.id, { d, h, x });
      extent[side] = Math.max(extent[side], d + h);
    }
  }
  return { rows, extent };
}

/**
 * Place the line and its notes together, left to right (Ingram, 2026-10-31: "the distance between events can whatever we need
 * it to be"). The places keep their order; each stands `step` past the last, or further where a note in the way needs it. A
 * note hangs from its place `lead` px in from its left edge and climbs as high as its side's room allows while its line runs
 * clear: it sits below every note whose span covers its place, so notes step down to the right in staircases. Where no room is
 * left under the notes covering a place, the place moves right until enough of them are passed, and a new staircase begins.
 * Many years between two places become a labelled break. Returns { px, width, knots, breaks, rows, extent }, rows keyed by
 * item id as { d, h, x } (`d` the distance from the line to the note's near edge).
 */
export function placeHistory(items, { room = { public: 300, secret: 300 }, noteWidth = 230, gap = 10, lead = 12, heightOf = () => 100, step = 24, breakPx = 56 } = {}) {
  const anchorOf = (it) => it.anchor ?? it.at;
  const days = [...new Set(items.flatMap((it) => (it.region ? [anchorOf(it), it.to] : [anchorOf(it)])))].sort((a, b) => a - b);
  const at = new Map();
  for (const it of items) { const k = anchorOf(it); if (!at.has(k)) at.set(k, []); at.get(k).push(it); }
  const placed = { public: [], secret: [] };
  const rows = new Map();
  const extent = { public: 0, secret: 0 };
  const knots = [], breaks = [];
  // Where a note of height h could hang at x on a side (its highest clear place), or the x to try next if nowhere is clear.
  const fit = (side, x, h, extra = []) => {
    const cover = placed[side].concat(extra).filter((p) => p.left - 3 <= x && x <= p.right + lead + gap);
    const top = Math.max(0, room[side] - h);
    const under = cover.length ? Math.min(...cover.map((p) => p.d)) - gap - h : top;
    if (under >= 0) return { d: Math.min(top, under) };
    return { next: Math.min(...cover.filter((p) => p.d < h + gap).map((p) => p.right + lead + gap + 1)) };
  };
  let x = 0;
  days.forEach((d, i) => {
    if (i > 0) {
      const older = yearsBefore(days[i - 1]), newer = yearsBefore(d);
      const long = older - newer >= 3 && older - newer >= older / 3;
      if (long) { breaks.push({ x1: x + 6, x2: x + breakPx + step - 6, years: Math.round(older - newer), from: yearAt(days[i - 1]), to: yearAt(d) }); x += breakPx; }
      x += step;
    }
    // The notes hanging here (at most one a side: a shared moment is a bundle) settle one place that suits them all: the
    // place moves right until each has a clear spot, and a break before it stretches to the new place.
    const here = at.get(d) || [];
    const before = x;
    let spots = [];
    for (let guard = 0; guard < 500; guard++) {
      spots = [];
      for (const it of here) {
        const h = heightOf(it);
        const mine = spots.filter((s) => s.it.side === it.side && s.d !== undefined).map((s) => ({ d: s.d, h: s.h, left: x - lead, right: x - lead + noteWidth }));
        spots.push({ it, h, ...fit(it.side, x, h, mine) });
      }
      const blocked = spots.filter((s) => s.d === undefined);
      if (!blocked.length) break;
      x = Math.max(x + 1, ...blocked.map((s) => s.next));
    }
    if (x > before && breaks.length && breaks.at(-1).x2 === before - 6) breaks.at(-1).x2 = x - 6;
    for (const { it, h, d: dist } of spots) {
      const row = { d: dist ?? 0, h, x, left: x - lead, right: x - lead + noteWidth };
      placed[it.side].push(row);
      rows.set(it.id, row);
      extent[it.side] = Math.max(extent[it.side], row.d + h);
    }
    knots.push({ days: d, x, year: yearAt(d) });
  });
  const px = (d) => {
    if (!knots.length) return 0;
    if (d <= knots[0].days) return knots[0].x;
    for (let i = 1; i < knots.length; i++) {
      if (d <= knots[i].days) { const a = knots[i - 1], b = knots[i]; return a.x + ((d - a.days) / (b.days - a.days)) * (b.x - a.x); }
    }
    return knots[knots.length - 1].x;
  };
  return { px, width: Math.max(1, x), knots, breaks, rows, extent };
}

/** How far back a span runs: "39 to 1 years ago". */
export const spanWords = (from, to) => `${PRESENT_YEAR - yearAt(from)} to ${PRESENT_YEAR - yearAt(to - 1)} years ago`;

/** Words for how far back an event is: "about 42 years ago", "about 3 months ago". */
export function yearsWords(years) {
  if (years >= 1.5) return `about ${Math.round(years)} years ago`;
  if (years >= 0.9) return "about a year ago";
  const months = Math.max(1, Math.round(years * 12));
  return `about ${months} ${months === 1 ? "month" : "months"} ago`;
}

/** What the history says, oldest first, as plain lines: the same events the History line draws (`story history` prints it). */
export function historyText(snap, { tl } = {}) {
  const events = historyEvents(snap, tl);
  const lines = [];
  for (const e of events) {
    const mark = e.ink ? "" : e.status === "open" ? " (open)" : " (pencil)";
    lines.push(`${(e.when ? (e.after ? `${e.when}, ${e.after}` : e.when) : yearsWords(e.years)).padEnd(26)} ${e.side === "public" ? "public" : "SECRET"}  ${e.entityTitle}: ${e.text}${mark} [${e.ref}]`);
  }
  return { events, lines };
}

/**
 * Crowded moments fold into one note: where more than `max` events of one side sit within `bucketPx` of each other on the
 * line (the founders' adventures, all dated 200 years ago), they become a bundle that names who is in it, and opening it
 * (its id in `open`) puts its events back on the line one by one. Keeps the line readable and its gaps visible.
 */
export function bundleHistory(events, { width, span = historySpan(events), xOf = (d) => historyX(d, span), bucketPx = 48, max = 3, sameMomentPx = 20, open = new Set() }) {
  const out = [];
  for (const side of ["public", "secret"]) {
    // In the order of their places on the line (a region's place is where it begins).
    const mine = events.filter((e) => e.side === side).sort((p, q) => (p.anchor ?? p.at) - (q.anchor ?? q.at));
    let group = [];
    const flush = () => {
      if (!group.length) return;
      const id = `bundle:${side}:${group[0].ref}`;
      // Two events at one place can't both have a clear line: a moment shared by several events always folds.
      const xs = group.map((g) => xOf(g.anchor ?? g.at) * width).sort((p, q) => p - q);
      const shared = xs.some((v, i) => i > 0 && v - xs[i - 1] < sameMomentPx);
      if ((group.length <= max && !shared) || open.has(id)) out.push(...group);
      else {
        const who = new Map();
        for (const e of group) who.set(e.entityTitle, (who.get(e.entityTitle) || 0) + 1);
        out.push({
          id, kind: "bundle", side, members: group.map((e) => e.id),
          at: group[0].at, anchor: group[0].anchor ?? group[0].at, region: false, from: Math.min(...group.map((e) => e.from)), to: Math.max(...group.map((e) => e.to)),
          years: group[0].years, when: group[0].when || yearsWords(group[0].years), after: group[0].after || null,
          // A folded note says what happened, entry by entry, not only whom it is about (Ingram, 2026-10-31: "The text needs to
          // be the entry").
          entries: group.map((e) => ({ id: e.id, ref: e.ref, who: e.entityTitle, text: e.text, ink: e.ink, status: e.status })),
          who: [...who].map(([t, n]) => (n > 1 ? `${t} (${n})` : t)).join(", "),
          title: group.map((e) => `${e.entityTitle}: ${e.text}`).join(" · "),
          ink: group.every((e) => e.ink), status: "bundle",
        });
      }
      group = [];
    };
    for (const e of mine) {
      const x = xOf(e.anchor ?? e.at) * width;
      const prev = group.length ? xOf(group.at(-1).anchor ?? group.at(-1).at) * width : null;
      // A group ends past its bucket, unless the next event is at the same moment as the last (they must fold together).
      if (group.length && x - xOf(group[0].anchor ?? group[0].at) * width > bucketPx && x - prev >= sameMomentPx) flush();
      group.push(e);
    }
    flush();
  }
  return out.sort((a, b) => a.at - b.at);
}

/** The exact year in AR of a date in days (year X runs from (X - present) years before Day 1). */
export const yearAt = (days) => PRESENT_YEAR + Math.floor(days / UNIT_DAYS.year + 1e-9);

/** A year's start in days. */
export const daysOfYear = (year) => (year - PRESENT_YEAR) * UNIT_DAYS.year;

/**
 * The sections of history (D108: "divide the timeline up into sections and then zooming in only allows scrolling around within
 * that section"). Each is a span of years in AR; zoomed into one, the line is drawn to a straight scale of its own years and
 * nothing outside it is on the canvas. The cuts follow the story's own turns.
 */
export const HISTORY_SECTIONS = Object.freeze([
  { id: "the-ships", label: "The ships", from: -Infinity, to: 4700 },
  { id: "first-impact", label: "The old campaign and First Impact", from: 4700, to: 4730 },
  { id: "the-directorate", label: "The Directorate's century", from: 4730, to: 4875 },
  { id: "manakos-fall", label: "Manako's fall", from: 4875, to: 4890 },
  { id: "the-quiet-years", label: "The quiet years", from: 4890, to: 4916 },
  { id: "aoi-and-the-envoy", label: "Aoi, the Envoy and Cicada", from: 4916, to: PRESENT_YEAR },
]);

/** The section an event belongs to, by when it happens. */
export function sectionOf(event) {
  const y = PRESENT_YEAR + event.at / UNIT_DAYS.year;
  return HISTORY_SECTIONS.find((s) => y >= s.from && y < s.to) || HISTORY_SECTIONS[HISTORY_SECTIONS.length - 1];
}

/** The events a section shows: those it holds, and a span that runs through it (drawn clipped to the section). */
export function sectionEvents(events, section) {
  const lo = daysOfYear(section.from), hi = section.to >= PRESENT_YEAR ? HISTORY_ENDS_AT : daysOfYear(section.to);
  return events.filter((e) => sectionOf(e) === section || (e.from < hi && e.to > lo && e.to - e.from > UNIT_DAYS.year));
}

/** A section's span in days, made finite: the open-ended oldest section runs from a little before its first event. */
export function sectionBounds(section, events) {
  const hi = section.to >= PRESENT_YEAR ? HISTORY_ENDS_AT : daysOfYear(section.to);
  let lo = daysOfYear(section.from);
  if (!Number.isFinite(lo)) {
    const first = Math.min(...events.filter((e) => sectionOf(e) === section).map((e) => e.from), hi - 100 * UNIT_DAYS.year);
    lo = first - (hi - first) * 0.05;
  }
  return { lo, hi };
}

/** Where a date sits within a section, 0 to 1, on a straight scale of its years (clipped to the section). */
export function sectionX(days, { lo, hi }) {
  return Math.min(1, Math.max(0, (days - lo) / (hi - lo)));
}

/** Ticks for a section: years at a step that gives about a dozen across it. */
export function sectionTicks({ lo, hi }) {
  const years = (hi - lo) / UNIT_DAYS.year;
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((n) => years / n <= 14) || 10000;
  const first = Math.ceil((PRESENT_YEAR + lo / UNIT_DAYS.year) / step) * step;
  const out = [];
  for (let y = first; daysOfYear(y) <= hi + 1; y += step) out.push({ year: y, label: `${y} AR`, days: daysOfYear(y) });
  return out;
}

/**
 * The line keeps order, not scale (Ingram, 2026-10-31: "It doesn't need to be to an accurate scale ... it's just used to keep the
 * events in order and the distance between events can be whatever we need it to be"). Every place something happens or a span
 * ends is a knot, and the knots stand `step` pixels apart in order; where many years pass between two knots, the line breaks
 * (`breakPx` wide, labelled with how long) instead of stretching. A date between two knots sits between them in proportion.
 * Returns { px(days), width, knots: [{ days, x, year }], breaks: [{ x1, x2, years, from, to }] }.
 */
export function orderScale(events, { step = 48, breakPx = 56, ends = true } = {}) {
  const days = [...new Set(events.flatMap((e) => (ends && e.region ? [e.anchor ?? e.at, e.to] : [e.anchor ?? e.at])))].sort((a, b) => a - b);
  const knots = [];
  const breaks = [];
  let x = 0;
  days.forEach((d, i) => {
    if (i > 0) {
      const older = yearsBefore(days[i - 1]), newer = yearsBefore(d);
      const long = older - newer >= 3 && older - newer >= older / 3;
      if (long) { breaks.push({ x1: x + 6, x2: x + breakPx + step - 6, years: Math.round(older - newer), from: yearAt(days[i - 1]), to: yearAt(d) }); x += breakPx; }
      x += step;
    }
    knots.push({ days: d, x, year: yearAt(d) });
  });
  const px = (d) => {
    if (!knots.length) return 0;
    if (d <= knots[0].days) return knots[0].x;
    for (let i = 1; i < knots.length; i++) {
      if (d <= knots[i].days) { const a = knots[i - 1], b = knots[i]; return a.x + ((d - a.days) / (b.days - a.days)) * (b.x - a.x); }
    }
    return knots[knots.length - 1].x;
  };
  return { px, width: Math.max(1, x), knots, breaks };
}
