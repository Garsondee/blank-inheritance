/**
 * How wide the GM Book is drawn and how big its words are: the two things kept per browser, both on show (the width is the
 * Book's own edge, with a grip on it; the size is the number between A- and A+). Pure.
 *
 * Ingram, 2026-11-21: "The Scene Runner needs a way to shrink it's width and it would be nice to include a + / - set of
 * buttons to change font size." The three widths on the header before then (Narrow, Comfortable, Wide) were all wide: on her
 * 2560-wide window the narrowest was 760 pixels, a third of the screen beside the stage.
 */

/** The width when nobody has drawn the Book another (what "Comfortable" was), and how narrow and wide it may be drawn. */
export const BOOK_WIDTH = Object.freeze({
  usual: "clamp(620px, 38vw, 1040px)",
  least: 360,          // pixels: narrower and its header and cards no longer fit, even at the smallest words
  mostShare: 0.6,      // of the window: wider and the stage beside it is a strip
  step: 24             // an arrow key on the grip
});

/**
 * The size the Book is drawn at when its words are at 100%: what was 90% until 28 November 2026. Ingram: "I find the text at
 * 90% scale to be perfectly readable and not too small, let's make that the new default 100%" (C158).
 */
export const BOOK_BASE_ZOOM = 0.9;

/** The sizes A- and A+ step through, as a share of the Book's 100%; 1 is the new 100%. */
export const TEXT_SIZES = Object.freeze([0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.35]);

/** A width drawn by hand, kept between the least and the most for this window; anything not a width is the usual one (0). */
export function clampBookWidth(px, viewport) {
  if (!Number.isFinite(px) || px <= 0) return 0;
  const most = Math.max(BOOK_WIDTH.least, Math.floor((Number.isFinite(viewport) && viewport > 0 ? viewport : 1920) * BOOK_WIDTH.mostShare));
  return Math.round(Math.min(most, Math.max(BOOK_WIDTH.least, px)));
}

/** The CSS width to draw the Book at: a kept width in pixels, or the usual one. */
export function bookWidthCss(px, viewport) {
  const w = clampBookWidth(px, viewport);
  return w > 0 ? `${w}px` : BOOK_WIDTH.usual;
}

/** The nearest of the text sizes to a kept one (a hand-edited setting still lands on a step). */
export function textSizeOf(value) {
  const v = Number.isFinite(value) && value > 0 ? value : 1;
  return TEXT_SIZES.reduce((best, s) => (Math.abs(s - v) < Math.abs(best - v) ? s : best), 1);
}

/** The zoom the Book is drawn at for a kept size: the size's step, on the 100% baseline. */
export const bookZoomOf = (value) => Math.round(textSizeOf(value) * BOOK_BASE_ZOOM * 1000) / 1000;

/** One step smaller (-1) or bigger (+1), never past either end. */
export function stepTextSize(value, step) {
  const i = TEXT_SIZES.indexOf(textSizeOf(value));
  return TEXT_SIZES[Math.min(TEXT_SIZES.length - 1, Math.max(0, i + Math.sign(step)))];
}

/** What the header shows between A- and A+, and whether either can still be pressed. */
export function textSizeView(value) {
  const s = textSizeOf(value);
  return { value: s, label: `${Math.round(s * 100)}%`, canDown: s > TEXT_SIZES[0], canUp: s < TEXT_SIZES[TEXT_SIZES.length - 1] };
}
