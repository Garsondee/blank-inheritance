/**
 * Perception and the three saves as liquid-crystal windows on the deck's spine, in the four round keys' places
 * (Ingram, 2026-11-30, round two of the LCD design, design/ui/lcd-gallery/round-2.html: "the windows replace the round
 * keys"). Each window shows its short name, its modifier large, and its DC beneath; pressed, it rolls as the round key
 * did. A roll made with it shows its total and degree for a few seconds, then the window goes back to its modifier.
 *
 * Pure: what each window says. The numbers are sf2e's own (foundry/sheet-data.mjs reads the statistic's trace data,
 * `dc` included), never worked out here (design/ux-doctrine.md Law 1).
 */

import { fixedNumber } from "./segments.mjs";

/** The short names, in fourteen segments. */
export const DEFENCE_SHORT = Object.freeze({ perception: "PER", fortitude: "FORT", reflex: "REF", will: "WILL" });

/** A roll's degree in five segments or fewer, for the window's lower line. */
export const OUTCOME_SHORT = Object.freeze({ criticalSuccess: "CRIT+", success: "SUCC", failure: "FAIL", criticalFailure: "CRIT-" });

/** How long a window shows a roll before it goes back to its modifier. */
export const SAVE_ROLL_HOLD_MS = 8000;

/**
 * Where the four windows stand on the spine (Ingram, 2026-11-30, F1 and her sketch: "the LCD displays have no space
 * around them to breath and they don't really conform to the rest of the physical object and they overlap screws"; she
 * chose the spine 72px wider, "B"). In the spine plate's own pixels: the collar is `collar` across, centred, its top
 * `crown` above the plate. Each window's inner edge follows the collar's curve `gap` from it, so the upper windows are
 * narrow and the lower ones reach in under the curve, as she drew them; each stands `margin` in from the plate's edge,
 * the upper row below the top screws; the two rows are the same height, so the windows' lines align.
 */
export const SAVE_WINDOW_LAYOUT = Object.freeze({
  spine: 510, collar: 310, crown: 120, gap: 7, margin: 9, chamfer: 6,
  // 50 high: the crystal's two lines at round two's sizes (name 11, DC 10, modifier 22), 8 apart, the lower ending 15
  // above the keys' band
  rows: Object.freeze([Object.freeze([27, 77]), Object.freeze([85, 135])])
});

/**
 * The four windows' boxes and outlines: { left: [upper, lower], right: [upper, lower] }, each { left, top, width,
 * height } in the plate's pixels and `clip`, the clip-path of the window (s0) and of its blue line, its black glass and
 * its crystal (s1, s2, s4: inset 1, 2 and 4, each in its own box), every corner cut and the inner edge on the curve.
 */
export function saveWindowShapes(layout = SAVE_WINDOW_LAYOUT) {
  const { spine: W, collar, crown, gap, margin, chamfer, rows } = layout;
  const R = collar / 2, cx = W / 2, cy = R - crown;
  const round = (n) => Math.round(n * 100) / 100;
  // a left window's outline at inset d, in the plate's pixels: its outer edges in by d, its inner edge on the circle of
  // radius R + gap + d, a cut at each corner
  const outline = (y0, y1, d) => {
    const L = margin + d, T = y0 + d, B = y1 - d, r = R + gap + d, k = Math.max(1.6, chamfer - 0.6 * d);
    const inner = (y) => cx - Math.sqrt(r * r - (y - cy) ** 2);
    const points = [[L, T + k], [L + k, T], [inner(T) - k, T]];
    for (let i = 0; i <= 12; i++) {
      const y = T + k + (B - k - (T + k)) * (i / 12);
      points.push([inner(y), y]);
    }
    points.push([inner(B) - k, B], [L + k, B], [L, B - k]);
    return points;
  };
  const shapes = { left: [], right: [] };
  const list = (points) => points.map(([x, y]) => `${round(x)}px ${round(y)}px`).join(", ");
  for (const [y0, y1] of rows) {
    const maxX = Math.max(...outline(y0, y1, 0).map(([x]) => x));
    for (const side of ["left", "right"]) {
      // an outline's points in a layer's own box (inset `box` from the window's; negative is outside it), mirrored for
      // the right-hand windows
      const local = (points, box) => points.map(([x, y]) => [side === "left" ? x - (margin + box) : maxX - x - box, y - (y0 + box)]);
      const clip = {};
      for (const d of [0, 1, 2, 4]) clip[`s${d}`] = `polygon(${list(local(outline(y0, y1, d), d))})`;
      shapes[side].push(Object.freeze({ left: side === "left" ? margin : round(W - maxX), top: y0, width: round(maxX - margin), height: y1 - y0, clip: Object.freeze(clip) }));
    }
  }
  return Object.freeze({ left: Object.freeze(shapes.left), right: Object.freeze(shapes.right) });
}

/**
 * A defence entry (sheet-data's enriched entry, or askTheTable's) shaped for its window. `big` and `low` are what the
 * two lines draw, with the segment kind each uses; a missing defence stays null (the window keeps its place, blank).
 * Each is a fixed field, as on a real liquid crystal (round three, 30 Nov: "Watch the alignment of elements in the LCD
 * displays around the round one"): the modifier three cells (core/segments.mjs#fixedNumber), the DC four ("DC 9" keeps
 * an unlit cell), so every window's fields end on the same column.
 */
export function saveWindow(entry) {
  if (!entry) return null;
  const short = DEFENCE_SHORT[entry.slug] ?? String(entry.label ?? "").slice(0, 4).toUpperCase();
  if (entry.ask) return { ...entry, short, big: "ASK", bigKind: "fourteen", low: "", lowKind: "fourteen" };
  const dc = Number.isFinite(entry.dc) ? entry.dc : null;
  return { ...entry, short, big: fixedNumber(entry.modLabel ?? ""), bigKind: "seven", low: dc == null ? "" : `DC${String(dc).padStart(2, " ")}`, lowKind: "fourteen" };
}

/**
 * What a window shows for a roll just made with it: the total, and the degree when sf2e knew the DC. `tone` is
 * "crit" or "fumble" for the two criticals (the crit walks a marching line round the window), else "rolled".
 */
export function saveRollReadout(roll) {
  if (!roll || !Number.isFinite(roll.total)) return null;
  const outcome = Object.hasOwn(OUTCOME_SHORT, roll.outcome ?? "") ? roll.outcome : null;
  return {
    big: fixedNumber(String(Math.trunc(roll.total))),
    low: outcome ? OUTCOME_SHORT[outcome] : "",
    tone: outcome === "criticalSuccess" ? "crit" : outcome === "criticalFailure" ? "fumble" : "rolled"
  };
}
