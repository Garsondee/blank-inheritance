/**
 * The floor plan, drawn (design/stagecraft/rooms.md §7). Pure: plan, state and the box the screen leaves in; out come the
 * plan as SVG markup, where every token and pick stands, and a report of how it all fitted. The Foundry half puts the
 * markup on the page, the tokens over it, and plays the motion; nothing here touches a page.
 *
 * Everything drawn comes from `viewFor` for the seat, so a player's drawing holds nothing the table has not found, and
 * knows a way only by its number.
 *
 * Words never go under 14 px (Ingram, 2026-11-21). Nothing leaves its own sheet. A stair's Up and Down stand inside its
 * landing when they fit, else just past it or beside it, on another room only when nothing clear is left, and as the
 * arrow alone when only that fits; they step outside a landing that has people on it if that lets more of them be seen,
 * or as many larger.
 * A room's label is fitted inside the room, at its top first: one line, then two, then with tighter letter-spacing,
 * clear of every chip. A label that still does not fit gives way to a small numbered key, read in a legend just below
 * the sheets. Tokens keep clear of labels, keys and chips, and shrink in a small room before anybody is hidden; on open
 * ground outside, people stand round their place, inside its sheet and off every room (the sheets grow a strip at their
 * foot when there is no room round it). Whoever still cannot be shown is counted, "+n", never silently dropped.
 */

import { viewFor, layoutSheets, labelPoint, tokenSpots, parseLanding, indexPlan } from "./rooms.mjs";
import { pointInPolygon, distanceToPolygon } from "./zones.mjs";

export const MIN_TEXT = 14;
export const DRAW = Object.freeze({ token: 44, minToken: 22, gap: 6, key: 22, chipH: 20, legendLine: 24, title: 28, pad: 16, sheetGap: 24, font: 14, inset: 4, footRows: 3 });

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const r1 = (n) => Math.round(n * 10) / 10;
const pts = (list) => list.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ");

/**
 * A text's width in pixels, as near as can be told without a page: the small capitals of a panel-legend face, a little
 * under two-thirds of the size for most letters. The Foundry half passes a real measure (a canvas's own) instead.
 */
export function estimateWidth(text, px, spacing = 0) {
  let w = 0;
  for (const ch of String(text)) {
    if (ch === " ") w += px * 0.3;
    else if ("IJ1il.,:;|!'".includes(ch)) w += px * 0.34;
    else if ("MWmw".includes(ch)) w += px * 0.9;
    else w += px * 0.66;
  }
  return w + spacing * Math.max(0, [...String(text)].length - 1);
}

/** The ways of breaking a label into lines: whole, and in two at its best space. */
function lineForms(text) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const forms = [[words.join(" ")]];
  if (words.length > 1) {
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(" ");
      const b = words.slice(i).join(" ");
      const worst = Math.max(a.length, b.length);
      if (!best || worst < best.worst) best = { worst, lines: [a, b] };
    }
    forms.push(best.lines);
  }
  return forms;
}

/** Points inside a shape, the most open first: where a label might sit. */
function openPoints(shape, count = 30) {
  const xs = shape.map((p) => p[0]);
  const ys = shape.map((p) => p[1]);
  const out = [];
  const N = 10;
  for (let i = 1; i < N; i++) {
    for (let j = 1; j < N; j++) {
      const x = Math.min(...xs) + ((Math.max(...xs) - Math.min(...xs)) * i) / N;
      const y = Math.min(...ys) + ((Math.max(...ys) - Math.min(...ys)) * j) / N;
      if (pointInPolygon(shape, x, y)) out.push({ x, y, d: distanceToPolygon(shape, x, y) });
    }
  }
  return out.sort((a, b) => b.d - a.d).slice(0, count);
}

const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const circleBox = (x, y, size) => ({ x: x - size / 2, y: y - size / 2, w: size, h: size });
const grow = (b, by) => ({ x: b.x - by, y: b.y - by, w: b.w + 2 * by, h: b.h + 2 * by });
const within = (outer, b) => b.x >= outer.x - 0.01 && b.y >= outer.y - 0.01 && b.x + b.w <= outer.x + outer.w + 0.01 && b.y + b.h <= outer.y + outer.h + 0.01;
const clampInto = (outer, b) => ({ ...b, x: Math.min(Math.max(b.x, outer.x), outer.x + outer.w - b.w), y: Math.min(Math.max(b.y, outer.y), outer.y + outer.h - b.h) });
function boundsOf(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}
/** The part of a sheet anything may be drawn in: inside its edge, below its title. */
const usableOf = (s) => ({ x: s.x + DRAW.inset, y: s.y + DRAW.title, w: s.w - 2 * DRAW.inset, h: s.h - DRAW.title - DRAW.inset });

/** Is a box wholly inside a shape, with `pad` to spare, and no corner of the shape inside the box? */
function boxInside(shape, b, pad) {
  const x0 = b.x - pad, y0 = b.y - pad, x1 = b.x + b.w + pad, y1 = b.y + b.h + pad;
  const probes = [[x0, y0], [x1, y0], [x0, y1], [x1, y1], [(x0 + x1) / 2, y0], [(x0 + x1) / 2, y1], [x0, (y0 + y1) / 2], [x1, (y0 + y1) / 2]];
  if (!probes.every(([x, y]) => pointInPolygon(shape, x, y))) return false;
  return !shape.some(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1);
}

/** How many of `shapes` a box lies on some part of. */
function covers(b, shapes) {
  const probes = [];
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) probes.push([b.x + (b.w * i) / 4, b.y + (b.h * j) / 2]);
  return shapes.filter((poly) => probes.some(([x, y]) => pointInPolygon(poly, x, y)) || poly.some(([x, y]) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h)).length;
}

/**
 * Fit a label inside a room's shape (pixels): one line, then two, at the label's own letter-spacing and then tighter,
 * centred on the room's most open point or the next most open, clear of `avoid`. Returns `{ fit: "inside", lines, box,
 * spacing }`, or `{ fit: "key" }` when it cannot be done at `font` (never under 14 px).
 */
export function fitLabel(shape, text, { font = DRAW.font, spacings = [1.5, 0.5], measure = estimateWidth, avoid = [], pad = 4, leading = 1.3, extra = [] } = {}) {
  const size = Math.max(MIN_TEXT, font);
  const open = labelPoint(shape);
  const top = Math.min(...shape.map((p) => p[1]));
  for (const spacing of spacings) {
    for (const form of lineForms(text)) {
      // a condition's line (SMOKE, LOCKED) is part of the label, and fitted with it
      const lines = [...form, ...extra];
      const w = Math.max(...lines.map((l) => measure(l, size, spacing)));
      const h = lines.length * size * leading;
      // at the top of the room first, as a plan names its rooms, which leaves the room below for the people in it; then
      // at the room's most open point, then the next most open
      const centres = [{ x: open[0], y: top + pad + 6 + h / 2 }, { x: open[0], y: open[1] }, ...openPoints(shape)];
      for (const c of centres) {
        const box = { x: c.x - w / 2, y: c.y - h / 2, w, h };
        if (boxInside(shape, box, pad) && avoid.every((a) => !overlaps(box, a))) return { fit: "inside", lines: form, extra, box, spacing, font: size };
      }
    }
  }
  return { fit: "key" };
}

/**
 * Where a stair's Up or Down stands at one of its landings: inside the landing at that end (Up at its top, Down at its
 * foot); else just past that end, or beside the landing at that end; else the arrow alone, inside; past the other end
 * only when nothing else will do. Always on its own sheet (`bounds`) and never on another chip (`taken`); on another room
 * or over a way only when nothing clear is left, the fewest first. With `inside` false, only the places outside the
 * landing are tried (it has people on it to make room for).
 */
function placeChip(r, dir, { measure, words, blocked, bounds, rooms, ways, taken, inside = true }) {
  const b0 = boundsOf(r.px);
  const x0 = b0.x, x1 = b0.x + b0.w, y0 = b0.y, y1 = b0.y + b0.h;
  const mid = (x0 + x1) / 2;
  const h = DRAW.chipH;
  const sized = (word) => { const text = `${blocked ? "✕ " : ""}${word}`; return { text, w: measure(text, MIN_TEXT, 1) + 12 }; };
  const word = sized(dir === "up" ? words.up : words.down);
  const arrow = sized(dir === "up" ? "▲" : "▼");
  const atEnd = dir === "up" ? y0 + 3 : y1 - h - 3;
  const pastEnd = dir === "up" ? y0 - h - 4 : y1 + 4;
  const pastOther = dir === "up" ? y1 + 4 : y0 - h - 4;
  const tries = [
    ...(inside ? [{ ...word, x: mid - word.w / 2, y: atEnd, inside: true, cost: 0 }] : []),
    { ...word, x: mid - word.w / 2, y: pastEnd, cost: 0 },
    { ...word, x: x1 + 4, y: atEnd, cost: 0 },
    { ...word, x: x0 - 4 - word.w, y: atEnd, cost: 0 },
    ...(inside ? [{ ...arrow, x: mid - arrow.w / 2, y: atEnd, inside: true, cost: 0.5 }] : []),
    { ...word, x: mid - word.w / 2, y: pastOther, cost: 4 }
  ];
  let best = null;
  for (const c of tries) {
    const b = { x: c.x, y: c.y, w: c.w, h };
    if (c.inside ? !boxInside(r.px, b, 1) : overlaps(b, b0)) continue;
    if (!within(bounds, b) || taken.some((t) => overlaps(b, t))) continue;
    const cost = c.cost + (c.inside ? 0 : covers(b, rooms)) + 2 * ways.filter((w) => overlaps(b, w)).length;
    if (!best || cost < best.cost) best = { ...c, box: b, cost };
  }
  // nothing anywhere is free: at that end, kept on the sheet
  if (!best) best = { ...word, inside: false, box: clampInto(bounds, { x: mid - word.w / 2, y: atEnd, w: word.w, h }) };
  return { dir, box: best.box, word: best.text, inside: !!best.inside };
}

/** Where a room's key (or its "+n") stands: at its most open point, or the next most open clear of `avoid`. */
function keySpot(r, avoid, size = DRAW.key) {
  const clear = ([x, y]) => avoid.every((a) => !overlaps(circleBox(x, y, size), a));
  if (clear(r.anchor)) return r.anchor;
  return openPoints(r.px).map((p) => [p.x, p.y]).find(clear) ?? r.anchor;
}

/** Where a way is drawn on a floor: its segment there (a hatch has one on each floor it joins), or null. */
function segmentOn(way, floor) {
  if (!way.at) return null;
  if (Array.isArray(way.at)) return way.at;
  return way.at[floor] ?? null;
}

function rotateToNearest(shell, [px, py]) {
  if (!shell?.length) return shell;
  let best = 0;
  let d = Infinity;
  shell.forEach(([x, y], i) => { const dd = Math.hypot(x - px, y - py); if (dd < d) { d = dd; best = i; } });
  return [...shell.slice(best), ...shell.slice(0, best)];
}

/**
 * Draw the plan. `box` is where it goes on the screen, in window pixels. `tokens` maps a token id to `{ name, colour,
 * img, badge }`; `picks` is `[{ token, target }]` (a target id from `targetsFor`). `words` are the drawing's few words,
 * already in the table's language.
 */
export function drawPlan({ plan, state, seat = "player", box, measure = estimateWidth, tokens = {}, picks = [], targets = [], words = {}, tokenSize = DRAW.token } = {}) {
  const say = { notYet: "not yet reached", up: "UP", down: "DOWN", key: "KEY", ...words };
  const view = viewFor(plan, state, seat);
  const gm = seat === "gm";
  // where this screen’s player may go this round (their token’s targets): those rooms, and the chips and ways into the
  // unknown, light up (rooms.md §4.1)
  const aimAt = new Set((targets ?? []).filter((x) => x && (x.id === "stay" || String(x.id).startsWith("go:")) && x.to).map((x) => x.to));
  const aimWay = new Set((targets ?? []).filter((x) => x && String(x.id).startsWith("way:")).map((x) => x.id));
  // laid out until it settles: room kept below the sheets for a legend once a label gives way to a key, and a strip at the
  // foot of every sheet once people outside cannot all stand round their place (at most a few rows of them)
  const footMost = DRAW.footRows * (tokenSize + DRAW.gap);
  let band = 0;
  let foot = 0;
  let drawn = null;
  for (let pass = 0; pass < 6; pass++) {
    drawn = drawOnce({ plan, state, seat, view, box, band, foot, measure, say, tokens, tokenSize });
    const needBand = drawn.keys.length ? legendHeight(drawn.keys, legendSpan(drawn.layout, box).w, measure, say) : 0;
    const needFoot = Math.min(footMost, foot + drawn.footShort);
    if (needBand === band && needFoot === foot) break;
    band = needBand;
    foot = needFoot;
  }
  const { layout, rooms, labels, keys, chips, placed, crowds, notes } = drawn;
  const parts = [];

  for (const s of layout.sheets) {
    const unfolded = !!view.floors.find((f) => f.id === s.floor)?.unfolded;
    parts.push(`<g class="rooms-sheet" data-floor="${esc(s.floor)}" data-unfolded="${unfolded ? 1 : 0}">`);
    parts.push(`<rect class="rooms-paper" x="${r1(s.x)}" y="${r1(s.y)}" width="${r1(s.w)}" height="${r1(s.h)}" rx="6"/>`);
    parts.push(`<text class="rooms-title" x="${r1(s.title.x)}" y="${r1(s.title.y + 5)}" text-anchor="middle">${esc(String(s.label).toUpperCase())}</text>`);
    if (!unfolded && !gm) {
      parts.push(`<text class="rooms-waiting" x="${r1(s.x + s.w / 2)}" y="${r1(s.y + s.h / 2)}" text-anchor="middle">${esc(say.notYet)}</text></g>`);
      continue;
    }
    // the GM's note on a floor the players have not reached, at the foot of its sheet
    const note = notes.get(s.floor);
    if (note) parts.push(`<text class="rooms-waiting" x="${r1(note.x + note.w / 2)}" y="${r1(note.y + 16)}" text-anchor="middle">${esc(say.notYet)}</text>`);
    const floorView = view.floors.find((f) => f.id === s.floor);
    // the floor unfolds from where it was reached: its stair's landing, or the way in
    const entryLanding = view.rooms.find((r) => r.floor === s.floor && (r.kind === "stair" || r.kind === "climb")) ?? view.rooms.find((r) => r.floor === s.floor);
    const entry = entryLanding ? s.toPx(labelPoint(entryLanding.shape)) : [s.x + s.w / 2, s.y + s.h / 2];
    // the GM sees the whole building: a floor the players have not reached is drawn faintly, as folded
    parts.push(`<g class="rooms-floor${unfolded ? "" : " is-folded"}" data-floor="${esc(s.floor)}" style="--unfold-x:${r1(entry[0])}px;--unfold-y:${r1(entry[1])}px">`);
    if (floorView?.shell) {
      const shell = rotateToNearest(floorView.shell.map((p) => s.toPx(p)), entry);
      parts.push(`<polygon class="rooms-shell" pathLength="1" points="${pts(shell)}"/>`);
    }
    const far = Math.max(1, ...rooms.filter((r) => r.floor === s.floor).map((r) => Math.hypot(r.anchor[0] - entry[0], r.anchor[1] - entry[1])));
    for (const r of rooms.filter((x) => x.floor === s.floor)) {
      const unseen = gm && !r.drawn;   // the GM's mark for what the players have not found
      const cls = ["rooms-room", r.outside ? "is-outside" : "", r.kind === "stair" || r.kind === "climb" ? `is-${r.kind}` : "", unseen ? "is-unfound" : "", state.focus === r.landing ? "is-focus" : "", aimAt.has(r.landing) ? "is-target" : "", ...r.conditions.map((c) => `cond-${esc(c)}`)].filter(Boolean).join(" ");
      const delay = Math.round((Math.hypot(r.anchor[0] - entry[0], r.anchor[1] - entry[1]) / far) * 600);
      parts.push(`<polygon class="${cls}" data-landing="${esc(r.landing)}" style="--delay:${delay}ms" points="${pts(r.px)}"/>`);
      if (r.kind === "stair" || r.kind === "climb") {
        const xs = r.px.map((p) => p[0]), ys = r.px.map((p) => p[1]);
        for (let k = 1; k <= 5; k++) {
          const y = Math.min(...ys) + ((Math.max(...ys) - Math.min(...ys)) * k) / 6;
          parts.push(`<line class="rooms-tread" x1="${r1(Math.min(...xs) + 3)}" y1="${r1(y)}" x2="${r1(Math.max(...xs) - 3)}" y2="${r1(y)}"/>`);
        }
      }
    }
    // ways: a door, a window, an exit, a hatch, drawn where they stand on this floor
    for (const w of view.ways) {
      const ends = [w.a, w.b].filter(Boolean).map(parseLanding);
      if (!ends.some((e) => e.floor === s.floor)) continue;
      const seg = segmentOn(w, s.floor);
      if (!seg) continue;
      const [a, b] = seg.map((p) => s.toPx(p));
      const stateCls = (w.state && w.state !== "open" ? ` is-${esc(w.state)}` : "") + (gm && !w.drawn ? " is-unfound" : "") + (aimWay.has(w.id) ? " is-target" : "");
      if (w.kind === "hatch") {
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        parts.push(`<rect class="rooms-way rooms-hatch${stateCls}" data-way="${esc(w.id)}" x="${r1(mx - 6)}" y="${r1(my - 6)}" width="12" height="12"/>`);
      } else {
        parts.push(`<line class="rooms-way rooms-${esc(w.kind)}${stateCls}" data-way="${esc(w.id)}" x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`);
      }
    }
    for (const c of chips.filter((x) => x.floor === s.floor)) {
      const blocked = c.state === "blocked" || c.state === "locked";
      // a chip says its way and the landing it stands at, so a press on it is "this flight, from here"
      parts.push(`<g class="rooms-chip${blocked ? " is-blocked" : ""}${aimWay.has(c.way) ? " is-target" : ""}" data-way="${esc(c.way)}" data-landing="${esc(c.landing)}"><rect x="${r1(c.box.x)}" y="${r1(c.box.y)}" width="${r1(c.box.w)}" height="${r1(c.box.h)}" rx="3"/><text x="${r1(c.box.x + c.box.w / 2)}" y="${r1(c.box.y + c.box.h / 2 + 5)}" text-anchor="middle">${esc(c.word)}</text></g>`);
    }
    for (const l of labels.filter((x) => x.floor === s.floor)) {
      const lh = l.font * 1.3;
      const top = l.box.y + lh * 0.78;
      const spans = [...l.lines.map((line) => [line, ""]), ...l.extra.map((line) => [line, "rooms-condition"])]
        .map(([line, cls], i) => `<tspan${cls ? ` class="${cls}"` : ""} x="${r1(l.box.x + l.box.w / 2)}" y="${r1(top + i * lh)}">${esc(line)}</tspan>`).join("");
      parts.push(`<text class="rooms-label" data-landing="${esc(l.landing)}" text-anchor="middle" style="letter-spacing:${l.spacing}px">${spans}</text>`);
    }
    for (const k of keys.filter((x) => x.floor === s.floor)) {
      parts.push(`<g class="rooms-key" data-landing="${esc(k.landing)}"><circle cx="${r1(k.at[0])}" cy="${r1(k.at[1])}" r="${DRAW.key / 2}"/><text x="${r1(k.at[0])}" y="${r1(k.at[1] + 5)}" text-anchor="middle">${k.n}</text></g>`);
    }
    // a crowd too big to be seen whole: counted, on the last spot it had
    for (const c of crowds.filter((x) => x.floor === s.floor)) {
      parts.push(`<g class="rooms-crowd" data-landing="${esc(c.landing)}"><circle cx="${r1(c.x)}" cy="${r1(c.y)}" r="${r1(c.size / 2)}"/><text x="${r1(c.x)}" y="${r1(c.y + 5)}" text-anchor="middle">+${c.n}</text></g>`);
    }
    parts.push(`</g></g>`);
  }

  // the legend: a key's number and its room's name, just below the sheets
  let legendBox = null;
  if (keys.length) {
    const span = legendSpan(layout, box);
    const y0 = layout.bottom + 8;
    let x = span.x;
    let y = y0 + DRAW.legendLine / 2;
    parts.push(`<g class="rooms-legend"><text class="rooms-legend-head" x="${r1(x)}" y="${r1(y + 5)}">${esc(say.key)}</text>`);
    x += measure(say.key, MIN_TEXT, 1.5) + 14;
    for (const k of keys) {
      const w = legendItemWidth(k, measure);
      if (x + w > span.x + span.w && x > span.x) { x = span.x; y += DRAW.legendLine; }
      parts.push(`<g class="rooms-key"><circle cx="${r1(x + DRAW.key / 2)}" cy="${r1(y)}" r="${DRAW.key / 2}"/><text x="${r1(x + DRAW.key / 2)}" y="${r1(y + 5)}" text-anchor="middle">${k.n}</text></g><text class="rooms-legend-item" x="${r1(x + DRAW.key + 6)}" y="${r1(y + 5)}">${esc(k.label.toUpperCase())}</text>`);
      x += w;
    }
    parts.push(`</g>`);
    legendBox = { x: span.x, y: y0, w: span.w, h: y + DRAW.legendLine / 2 - y0 };
  }

  // picks: where each will go, marked before Go. A room picked is marked on the spot its picker will stand on, so that two
  // picks of one room stand apart; a way picked is marked on its chip (at the picker's end of a flight) or on the way,
  // each further pick of the same way one ring wider
  const pickMarks = [];
  const ringsAt = new Map();
  const standing = new Map();
  for (const p of picks) {
    const t = placed.find((x) => x.id === p.token);
    const target = String(p.target);
    let at = null;
    let size = t?.size ?? tokenSize;
    if (target.startsWith("go:")) {
      const landing = target.slice(3);
      const r = rooms.find((x) => x.landing === landing);
      if (r) {
        const here = placed.filter((x) => x.landing === landing && x.x !== null).map((x) => circleBox(x.x, x.y, x.size));
        const before = standing.get(landing) ?? [];
        const fit = drawn.spotsFor(r, here.length + before.length + 1);
        const spot = fit.spots.find(([x, y]) => [...here, ...before].every((b) => !overlaps(circleBox(x, y, fit.size - 1), b)));
        at = spot ?? r.anchor;
        size = spot ? fit.size : size;
        standing.set(landing, [...before, circleBox(at[0], at[1], size)]);
      }
    } else if (target === "stay") {
      if (t && t.x !== null) at = [t.x, t.y];
    } else {
      const w = view.ways.find((x) => x.id === target || `way:${x.n}` === target);
      if (w) {
        const mine = chips.filter((c) => c.way === w.id);
        const chip = mine.find((c) => c.landing === t?.landing) ?? mine.find((c) => c.floor === t?.floor) ?? mine[0];
        if (chip) at = [chip.box.x + chip.box.w / 2, chip.box.y + chip.box.h / 2];
        else {
          const end = [w.a, w.b].find((e) => e && parseLanding(e).floor === t?.floor) ?? [w.a, w.b].find(Boolean);
          const s = end && layout.sheets.find((x) => x.floor === parseLanding(end).floor);
          const seg = s && segmentOn(w, s.floor);
          if (seg) { const [a, b] = seg.map((q) => s.toPx(q)); at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
        }
      }
    }
    if (!at) continue;
    const shared = !target.startsWith("go:") && target !== "stay";
    const nth = shared ? ringsAt.get(target) ?? 0 : 0;
    if (shared) ringsAt.set(target, nth + 1);
    pickMarks.push({ token: p.token, target: p.target, x: at[0], y: at[1], size, ring: size + 8 + nth * 10, colour: tokens[p.token]?.colour ?? null });
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="rooms-svg">${parts.join("")}</svg>`;
  const sheetsBottom = layout.sheets.length ? Math.max(...layout.sheets.map((s) => s.y + s.h)) : box.y;
  return {
    svg,
    tokens: placed,
    picks: pickMarks,
    report: {
      k: layout.k,
      sheets: layout.sheets.length,
      sheetBoxes: layout.sheets.map((s) => ({ floor: s.floor, x: s.x, y: s.y, w: s.w, h: s.h })),
      // where the plan ends, bottom right (below the legend, when there is one): the GM's own keys stand just below it
      corner: layout.sheets.length ? { x: Math.max(...layout.sheets.map((s) => s.x + s.w)), y: Math.max(sheetsBottom, legendBox ? legendBox.y + legendBox.h : 0), top: Math.min(...layout.sheets.map((s) => s.y)) } : null,
      legend: band,
      legendBox,
      foot,
      labels: labels.map((l) => ({ landing: l.landing, floor: l.floor, fit: "inside", lines: l.lines, box: l.box })),
      keys: keys.map((k) => ({ n: k.n, landing: k.landing, floor: k.floor, label: k.label, at: k.at })),
      chips: chips.map((c) => ({ landing: c.landing, floor: c.floor, dir: c.dir, inside: c.inside, word: c.word, box: c.box })),
      rooms: rooms.map((r) => ({ landing: r.landing, floor: r.floor, px: r.px, outside: r.outside })),
      tokens: drawn.tokenReport,
      crowds: crowds.map((c) => ({ landing: c.landing, n: c.n, x: c.x, y: c.y, size: c.size }))
    }
  };
}

/** One layout of the plan in a box: the sheets, every drawn room in pixels, its chips, labels and keys, and its people. */
function drawOnce({ plan, state, seat, view, box, band, foot, measure, say, tokens, tokenSize }) {
  const gm = seat === "gm";
  const layout = layoutSheets(plan, state, box, { seat, gap: DRAW.sheetGap, title: DRAW.title, pad: DRAW.pad, foot, reserve: band });
  const sheetOf = new Map(layout.sheets.map((s) => [s.floor, s]));
  const rooms = [];
  for (const r of view.rooms) {
    const s = sheetOf.get(r.floor);
    if (!s) continue;
    const px = r.shape.map((p) => s.toPx(p));
    rooms.push({ ...r, px, anchor: labelPoint(px) });
  }
  const onFloor = (list, floor) => list.filter((x) => x.floor === floor);
  // what a chip, a key or a person keeps off on each floor: its ways (as drawn, half a stroke wide), the floor's outline,
  // and on the GM's sheet of a floor nobody has reached, its note
  const wayBoxes = new Map();
  for (const s of layout.sheets) {
    const list = [];
    for (const w of view.ways) {
      if (![w.a, w.b].filter(Boolean).some((e) => parseLanding(e).floor === s.floor)) continue;
      const seg = segmentOn(w, s.floor);
      if (!seg) continue;
      const [a, b] = seg.map((p) => s.toPx(p));
      list.push(w.kind === "hatch" ? circleBox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 12) : grow(boundsOf([a, b]), 2.5));
    }
    wayBoxes.set(s.floor, list);
  }
  const shellOf = new Map(view.floors.filter((f) => f.shell && sheetOf.has(f.id)).map((f) => [f.id, f.shell.map((p) => sheetOf.get(f.id).toPx(p))]));
  const notes = new Map();
  for (const f of view.floors) {
    const s = sheetOf.get(f.id);
    if (!gm || f.unfolded || !s) continue;
    const w = measure(say.notYet, MIN_TEXT, 0) * 1.08 + 10;
    notes.set(f.id, { x: s.x + s.w / 2 - w / 2, y: s.y + s.h - 26, w, h: 22 });
  }

  // a stair's Up and Down, from what the view says of its flights: a flight drawn at both ends has a chip at each (Up at
  // the lower landing, Down at the upper), a flight to a floor not yet reached one at its drawn end
  const flip = (dir) => (dir === "up" ? "down" : dir === "down" ? "up" : dir);
  const asks = new Map();
  for (const w of view.ways) {
    if (w.kind !== "stair" && w.kind !== "climb") continue;
    for (const end of [w.a, w.b].filter(Boolean)) {
      if (!asks.has(end)) asks.set(end, []);
      asks.get(end).push({ way: w.id, dir: end === w.from ? w.dir : flip(w.dir), state: w.state });
    }
  }
  const chips = [];
  for (const r of rooms) {
    const list = asks.get(r.landing);
    if (!list) continue;
    const s = sheetOf.get(r.floor);
    const others = rooms.filter((x) => x.floor === r.floor && x.landing !== r.landing).map((x) => x.px);
    const fixed = [...onFloor(chips, r.floor).map((c) => c.box), ...(notes.has(r.floor) ? [notes.get(r.floor)] : [])];
    const place = (inside) => {
      const out = [];
      for (const a of list) {
        const blocked = a.state === "blocked" || a.state === "locked";
        const c = placeChip(r, a.dir, { measure, words: say, blocked, bounds: usableOf(s), rooms: others, ways: wayBoxes.get(r.floor) ?? [], taken: [...fixed, ...out.map((x) => x.box)], inside });
        out.push({ ...c, way: a.way, landing: r.landing, floor: r.floor, state: a.state });
      }
      return out;
    };
    let mine = place(true);
    // a landing with people on it: its chips step outside it if that lets more of them be seen, or as many larger
    // (regression: alone on a laptop's cellar stair, a token was drawn at 22 px under an Up that could stand above it)
    const people = view.tokens.filter((t) => t.at === r.landing).length;
    if (people && mine.some((c) => c.inside)) {
      const fit = (cs) => tokenSpots(r.px, people, { size: tokenSize, minSize: DRAW.minToken, gap: DRAW.gap, avoid: cs.map((c) => c.box) });
      const outside = place(false);
      const a = fit(mine);
      const b = fit(outside);
      if (b.overflow < a.overflow || (b.overflow === a.overflow && b.size > a.size)) mine = outside;
    }
    chips.push(...mine);
  }

  const labels = [];
  const keys = [];
  let n = 0;
  for (const r of rooms) {
    if (r.kind === "stair" || r.kind === "climb") continue;
    // clear of every chip on the floor: a chip that would not fit in its landing stands beside it
    const avoid = onFloor(chips, r.floor).map((c) => c.box);
    const extra = r.conditions.length ? [r.conditions.join(" · ").toUpperCase()] : [];
    const fit = fitLabel(r.px, String(r.label).toUpperCase(), { measure, avoid, extra });
    if (fit.fit === "inside") labels.push({ landing: r.landing, floor: r.floor, lines: fit.lines, extra: fit.extra, box: fit.box, spacing: fit.spacing, font: fit.font, conditions: r.conditions });
    else keys.push({ n: ++n, landing: r.landing, floor: r.floor, label: r.label, at: keySpot(r, avoid) });
  }
  const keyBox = (k) => circleBox(k.at[0], k.at[1], DRAW.key);

  // the people: inside first, then those outside, who stand round their place clear of everything drawn on their sheet
  const placed = [];
  const spotsFor = (r, count) => {
    const s = sheetOf.get(r.floor);
    const avoid = [...onFloor(chips, r.floor).map((c) => c.box), ...keys.filter((k) => k.landing === r.landing).map(keyBox)];
    const label = labels.find((l) => l.landing === r.landing)?.box ?? null;
    const shell = shellOf.get(r.floor);
    const around = r.outside ? {
      bounds: usableOf(s),
      shapes: [...rooms.filter((x) => x.floor === r.floor && x.landing !== r.landing).map((x) => x.px), ...(shell && !pointInPolygon(shell, r.anchor[0], r.anchor[1]) ? [shell] : [])],
      boxes: [
        ...onFloor(labels, r.floor).map((l) => l.box), ...onFloor(keys, r.floor).map(keyBox), ...onFloor(chips, r.floor).map((c) => c.box),
        ...(notes.has(r.floor) ? [notes.get(r.floor)] : []),
        ...placed.filter((p) => p.floor === r.floor && p.landing !== r.landing && p.x !== null).map((p) => circleBox(p.x, p.y, p.size))
      ]
    } : null;
    return tokenSpots(r.px, count, { size: tokenSize, minSize: DRAW.minToken, gap: DRAW.gap, label, avoid, spill: r.outside, around });
  };
  const byLanding = new Map();
  for (const t of view.tokens) { if (!byLanding.has(t.at)) byLanding.set(t.at, []); byLanding.get(t.at).push(t); }
  const tokenReport = [];
  const crowds = [];
  let footShort = 0;
  for (const r of rooms.filter((x) => byLanding.has(x.landing)).sort((a, b) => Number(a.outside) - Number(b.outside))) {
    // the party first: if anybody must be counted rather than seen, it is the other people there
    const list = [...byLanding.get(r.landing)].sort((a, b) => Number(a.kind !== "pc") - Number(b.kind !== "pc"));
    const fit = spotsFor(r, list.length);
    let spots = fit.spots;
    let crowd = null;
    if (fit.overflow > 0) {
      if (r.outside) {
        // no room round the place: ask for rows at the sheets' foot
        const g = Math.max(2, Math.round((DRAW.gap * fit.size) / tokenSize));
        const perRow = Math.max(1, Math.floor((usableOf(sheetOf.get(r.floor)).w + g) / (fit.size + g)));
        footShort = Math.max(footShort, Math.ceil(fit.overflow / perRow) * (fit.size + g));
      }
      // whoever cannot be seen is counted on the last spot ("+n"); a room with no spot at all counts them at its most
      // open point, clear of its label, keys and chips
      const last = spots.length ? spots[spots.length - 1] : null;
      if (last) spots = spots.slice(0, -1);
      const label = labels.find((l) => l.landing === r.landing)?.box;
      const at = last ?? keySpot(r, [...onFloor(chips, r.floor).map((c) => c.box), ...keys.filter((k) => k.landing === r.landing).map(keyBox), ...(label ? [label] : [])], DRAW.key + 4);
      crowd = { landing: r.landing, floor: r.floor, x: at[0], y: at[1], size: last ? fit.size : DRAW.key + 4, n: fit.overflow + (last ? 1 : 0) };
      crowds.push(crowd);
    }
    tokenReport.push({ landing: r.landing, n: list.length, size: fit.size, overflow: fit.overflow, spilled: fit.spilled ?? 0, crowd: crowd?.n ?? 0 });
    list.forEach((t, i) => {
      const at = spots[i] ?? null;
      const info = tokens[t.id] ?? {};
      placed.push({ id: t.id, kind: t.kind, landing: r.landing, floor: r.floor, x: at?.[0] ?? null, y: at?.[1] ?? null, size: fit.size, hiddenInCrowd: !at, name: info.name ?? null, colour: info.colour ?? null, img: info.img ?? null, badge: info.badge ?? null, badgeTitle: info.badgeTitle ?? null });
    });
  }
  return { layout, rooms, labels, keys, chips, placed, tokenReport, crowds, footShort, notes, spotsFor };
}

/** Where the legend runs: from the sheets' left edge, as wide as their row (or a little wider), inside the box. */
function legendSpan(layout, box) {
  const w = Math.min(box.w, Math.max(layout.right - layout.left, 320));
  return { x: Math.max(box.x, Math.min(layout.left, box.x + box.w - w)), w };
}

const legendItemWidth = (k, measure) => DRAW.key + 6 + measure(String(k.label).toUpperCase(), MIN_TEXT, 1) + 18;

function legendHeight(keys, width, measure, say) {
  let x = measure(say.key, MIN_TEXT, 1.5) + 14;
  let rows = 1;
  for (const k of keys) {
    const w = legendItemWidth(k, measure);
    if (x + w > width && x > 0) { rows++; x = 0; }
    x += w;
  }
  return 8 + rows * DRAW.legendLine + 8;
}

/**
 * The boxes a plan may be laid out in, clear of what stands over the open middle without covering a whole edge: Foundry's
 * chat input beside a folded sidebar, in the lower right, and the windows another module keeps over the plan (the
 * adventure's round prompt and GM's desk, in the upper left). For a thing in the way, the box beside it on each of its
 * four sides (to its left, above it, to its right, below it), with `breath` to spare; a box still under something else is
 * split again the same way, so every box returned is clear of them all. Boxes too small to hold a plan (under `minW` x
 * `minH`) and boxes inside another are dropped. The caller draws each and keeps the one that gives the larger scale. With
 * nothing in the way, or no box that clears it, the box alone.
 */
export function boxesClearOf(box, obstacles = [], breath = 20, { minW = 200, minH = 160 } = {}) {
  const all = (obstacles ?? []).filter((o) => o && o.w > 0 && o.h > 0 && overlaps(box, o));
  if (!all.length) return [box];
  const beside = (b, o) => [
    { ...b, w: o.x - breath - b.x },
    { ...b, h: o.y - breath - b.y },
    { ...b, x: o.x + o.w + breath, w: b.x + b.w - (o.x + o.w + breath) },
    { ...b, y: o.y + o.h + breath, h: b.y + b.h - (o.y + o.h + breath) }
  ].filter((s) => s.w >= minW && s.h >= minH);
  let boxes = [box];
  for (let pass = 0; pass < all.length; pass++) {
    let split = false;
    boxes = boxes.flatMap((b) => {
      const o = all.find((x) => overlaps(b, x));
      if (!o) return [b];
      split = true;
      return beside(b, o);
    });
    if (!split) break;
  }
  const clear = boxes.filter((b) => !all.some((o) => overlaps(b, o)));
  const key = (b) => `${b.x}|${b.y}|${b.w}|${b.h}`;
  const unique = [...new Map(clear.map((b) => [key(b), b])).values()];
  const kept = unique.filter((b) => !unique.some((c) => c !== b && within(c, b)));
  return kept.length ? kept : [box];
}

/**
 * The letter a token without a picture shows: the first letter of the person's name, past a title (Mr. Seki is S, Doctor
 * Mordant is M, the porter is P), so two people are not both "M" for "Mr." and "Mrs.".
 */
export function tokenInitial(name) {
  const words = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  const TITLES = /^(mr|mrs|ms|miss|mx|dr|doctor|the|sir|madam|captain|capt)\.?$/i;
  const word = words.find((w) => !TITLES.test(w)) ?? words[0] ?? "?";
  return (word.match(/\p{L}|\p{N}/u)?.[0] ?? "?").toUpperCase();
}

/** What a player can click on: the landings and ways drawn (by the ids the drawing carries). */
export function clickables(drawn) {
  const landings = [...drawn.svg.matchAll(/data-landing="([^"]+)"/g)].map((m) => m[1]);
  const ways = [...drawn.svg.matchAll(/data-way="([^"]+)"/g)].map((m) => m[1]);
  return { landings: [...new Set(landings)], ways: [...new Set(ways)] };
}

/** Floors that are unfolded in `after` and were not in `before`: the ones to unfold with motion. */
export const newlyUnfolded = (before, after) => (after?.floors ?? []).filter((f) => !(before?.floors ?? []).includes(f));

/** Floor ids in their order, lowest first (for whoever lays sheets out by hand). */
export const floorOrder = (plan) => [...indexPlan(plan).floors.values()].sort((a, b) => a.index - b.index).map((f) => f.id);
