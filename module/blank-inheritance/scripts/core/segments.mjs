/**
 * Segment digits and letters, drawn as SVG polygons (the deck's 1980s displays, Ingram 2026-11-30: "Casio 1980s
 * coloured segmented polygon display", round two of design/ui/lcd-gallery chosen the same day).
 *
 * Seven segments for numbers, fourteen for letters. Every segment of a cell is drawn: the lit ones carry `is-on`,
 * the rest stay as the faint ghost a real liquid crystal shows. Low-poly on purpose: each segment is one hexagon (or
 * one quadrilateral for the diagonals). A plus sign needs its vertical bar, so it always takes a fourteen-segment
 * cell. Pure: returns markup as a string, so the deck's Handlebars helper (foundry/deck.mjs, biSeg) and any test can
 * use it without Foundry.
 */

/** A cell is 10 x 18 units, drawn 12 apart. */
const T = 1.6;
const H = (x1, y1, x2, y2) => {
  const t = T / 2;
  if (y1 === y2) return `${x1},${y1} ${x1 + t},${y1 - t} ${x2 - t},${y1 - t} ${x2},${y1} ${x2 - t},${y1 + t} ${x1 + t},${y1 + t}`;
  return `${x1},${y1} ${x1 + t},${y1 + t} ${x1 + t},${y2 - t} ${x2},${y2} ${x1 - t},${y2 - t} ${x1 - t},${y1 + t}`;
};
const D = (x1, y1, x2, y2) => {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  const nx = (-dy / len) * T * 0.45, ny = (dx / len) * T * 0.45, ix = (dx / len) * 0.9, iy = (dy / len) * 0.9;
  const f = (n) => Number(n.toFixed(2));
  return `${f(x1 + ix + nx)},${f(y1 + iy + ny)} ${f(x2 - ix + nx)},${f(y2 - iy + ny)} ${f(x2 - ix - nx)},${f(y2 - iy - ny)} ${f(x1 + ix - nx)},${f(y1 + iy - ny)}`;
};
const L = 1.2, R = 8.8, TOP = 1.2, MID = 9, BOT = 16.8, CX = 5;

/** Each segment's polygon. a-g are the seven; h-m (and g split in two) make the fourteen. */
export const SEGMENT_POINTS = Object.freeze({
  a: H(L + 0.4, TOP, R - 0.4, TOP), b: H(R, TOP + 0.4, R, MID - 0.4), c: H(R, MID + 0.4, R, BOT - 0.4),
  d: H(L + 0.4, BOT, R - 0.4, BOT), e: H(L, MID + 0.4, L, BOT - 0.4), f: H(L, TOP + 0.4, L, MID - 0.4),
  g1: H(L + 0.4, MID, CX - 0.2, MID), g2: H(CX + 0.2, MID, R - 0.4, MID),
  h: D(L, TOP, CX, MID), i: H(CX, TOP + 0.4, CX, MID - 0.4), j: D(R, TOP, CX, MID),
  k: D(L, BOT, CX, MID), l: H(CX, MID + 0.4, CX, BOT - 0.4), m: D(R, BOT, CX, MID)
});
const SEVEN = Object.freeze(["a", "b", "c", "d", "e", "f", "g1", "g2"]);
const FOURTEEN = Object.freeze(Object.keys(SEGMENT_POINTS));

/** Which segments each character lights. A character not here draws as an empty cell. */
const MAP = Object.freeze({
  "0": "abcdef", "1": "bc", "2": "abde g1g2", "3": "abcd g1g2", "4": "bcf g1g2", "5": "acdf g1g2", "6": "acdef g1g2",
  "7": "abc", "8": "abcdef g1g2", "9": "abcdf g1g2", "-": "g1g2", "+": "g1g2 il", " ": "", "/": "jk", "?": "ab g2 l",
  A: "abcef g1g2", B: "abcd g2 il", C: "adef", D: "abcd il", E: "adef g1", F: "aef g1", G: "acdef g2", H: "bcef g1g2",
  I: "ad il", J: "bcde", K: "ef g1 jm", L: "def", M: "bcef hj", N: "bcef hm", O: "abcdef", P: "abef g1g2", Q: "abcdef m",
  R: "abef g1g2 m", S: "acdf g1g2", T: "a il", U: "bcdef", V: "ef kj", W: "bcef km", X: "hjkm", Y: "hj l", Z: "ad jk"
});

/**
 * A number laid out for a display built for two digits and its sign (Ingram, 2026-11-30: "PF2E and SF2E quickly get to
 * things like +10 ... let's create displays that store two digits and the + / -"): a sign cell, then the digits right
 * aligned, an unlit cell where a digit is not needed, as on a real segment display. "+5" is "+ 5", "+12" stays, a total
 * "22" is " 22". Anything that is not a signed whole number (ASK, --) is left as it is.
 */
export function fixedNumber(text, digits = 2) {
  const m = String(text ?? "").trim().match(/^([+\-\u2212\u2013]?)(\d+)$/);
  if (!m) return String(text ?? "");
  const sign = m[1] ? (m[1] === "+" ? "+" : "-") : " ";
  return sign + m[2].padStart(digits, " ");
}

/** The minus and dash signs a modifier may arrive with all draw as the middle bar. */
const normalise = (text) => String(text ?? "").toUpperCase().replace(/[−–—]/g, "-");

/** The segments a character lights, as a Set. */
export function litSegments(char) {
  const lit = new Set();
  for (const token of (MAP[char] ?? "").split(/\s+/)) {
    let rest = token;
    for (const two of ["g1", "g2"]) if (rest.includes(two)) { lit.add(two); rest = rest.replaceAll(two, ""); }
    for (const ch of rest) lit.add(ch);
  }
  return lit;
}

/** The cells a text draws: one per character, a "." riding on the cell before it. */
export function segmentCells(text, { kind = "seven" } = {}) {
  const chars = [...normalise(text)];
  const cells = [];
  chars.forEach((char, n) => {
    if (char === ".") return;
    const keys = kind === "fourteen" || char === "+" ? FOURTEEN : SEVEN;
    const lit = litSegments(char);
    cells.push({ char, segments: keys.map((key) => ({ key, on: lit.has(key) })), dot: chars[n + 1] === "." });
  });
  return cells;
}

const escapeAttr = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * An SVG of `text` in segments. kind: "seven" | "fourteen". The SVG scales to its box's height (the deck's CSS sets
 * it); its aria-label is the text as written, so a screen reader hears "+7", not polygons.
 */
export function segmentSvg(text, { kind = "seven", label = text } = {}) {
  const cells = segmentCells(text, { kind });
  const width = Math.max(1, cells.length) * 12;
  const body = cells.map((cell, n) => {
    const polys = cell.segments.map((s) => `<polygon class="bi-seg__s${s.on ? " is-on" : ""}" points="${SEGMENT_POINTS[s.key]}"/>`).join("");
    const dot = `<circle class="bi-seg__s${cell.dot ? " is-on" : ""}" cx="10.6" cy="16.8" r="0.9"/>`;
    return `<g transform="translate(${n * 12} 0) skewX(-6)">${polys}${dot}</g>`;
  }).join("");
  return `<svg class="bi-seg" viewBox="-1 -0.5 ${width + 1} 19" role="img" aria-label="${escapeAttr(label ?? "")}">${body}</svg>`;
}
