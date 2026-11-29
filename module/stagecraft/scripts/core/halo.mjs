/**
 * The glow round a chosen card, as numbers (render/three/halo.mjs draws it with these, on the card's own plane). Pure, so the
 * tests can hold what the shader does without a graphics card.
 *
 * Ingram, 2026-11-29: "The glow still isn't very bright or attractive. Notice the gap between the two different radii on the
 * edges. Maybe we can use a little shader magic to make it feel more impressive without being distractingly bright." The
 * old glow was a canvas: a rounded rectangle of a fixed radius (10) round a card whose own corners were 13, blurred, so its
 * corners stood off the card's. This one is worked out from the distance to the card's own edge, with the card's own corner
 * (measured from its face: `cornerOf`), so its rim runs the same distance outside the card all the way round, corners and
 * all; and a gleam travels slowly round it.
 */

export const HALO = Object.freeze({
  pad: 40,          // the plane's room round the card, each side (units); the glow is gone well inside it
  gap: 1.5,         // between the card's edge and the rim
  rim: 2.6,         // the rim's width
  soft: 7.5,        // the glow's fall-off: down to 1/e every `soft` units
  fade: [0.55, 0.9],// and past these shares of `pad` it fades to nothing, never a hard cut at the plane's edge
  period: 5.5,      // seconds for the gleam to go round
  gleam: 0.075,     // the gleam's half-width, a share of the way round
  breathe: 0.1      // how much it breathes (a share of its brightness), slowly
});

/** The signed distance from the edge of a rounded rectangle centred on the origin: negative inside. */
export function roundBox(x, y, halfW, halfH, r) {
  const qx = Math.abs(x) - halfW + r;
  const qy = Math.abs(y) - halfH + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * The glow at (x, y) units from the card's centre, at `t` seconds: { rim, glow, gleam }, each 0 to 1. The shader is this,
 * written again in GLSL (render/three/halo.mjs).
 */
export function haloAt(x, y, { w, h, radius, t = 0, pad = HALO.pad } = {}) {
  const d = roundBox(x, y, w / 2, h / 2, radius);
  if (d < 0) return { d, rim: 0, glow: 0, gleam: 0 };
  const rim = smooth(HALO.gap - 0.5, HALO.gap + 0.5, d) * (1 - smooth(HALO.gap + HALO.rim - 0.5, HALO.gap + HALO.rim + 0.5, d));
  const glow = Math.exp(-d / HALO.soft) * (1 - smooth(pad * HALO.fade[0], pad * HALO.fade[1], d));
  const a = Math.atan2(y / (h / 2), x / (w / 2)) / (Math.PI * 2);
  const s = (((a - t / HALO.period) % 1) + 1) % 1;
  const gleam = Math.exp(-(((s - 0.5) / HALO.gleam) ** 2));
  return { d, rim, glow, gleam };
}

/**
 * A card's corner radius, read off its face's own picture: along the diagonal in from each corner, where the picture turns
 * solid, a rounded corner of radius r turns solid at r(1 - 1/√2) in along each side. `alphaAt(x, y)` is the picture's alpha
 * (0 to 255); the answer is in the picture's pixels, the smallest of the four corners, or `fallback` if no corner is round.
 */
export function cornerOf(alphaAt, width, height, fallback = 0) {
  const k = 1 - Math.SQRT1_2;
  const most = Math.min(width, height) / 2;
  const corners = [[0, 0, 1, 1], [width - 1, 0, -1, 1], [0, height - 1, 1, -1], [width - 1, height - 1, -1, -1]];
  const found = [];
  for (const [x0, y0, sx, sy] of corners) {
    let prev = alphaAt(x0, y0);
    if (prev >= 128) continue;                // a square corner
    for (let s = 1; s < most; s++) {
      const a = alphaAt(x0 + sx * s, y0 + sy * s);
      if (a >= 128) {
        const at = s - 1 + (128 - prev) / Math.max(1, a - prev);    // where it crossed half, between the two
        found.push((at + 0.5) / k);
        break;
      }
      prev = a;
    }
  }
  return found.length ? Math.min(...found) : fallback;
}
