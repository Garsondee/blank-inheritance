/**
 * The dust in the air: where each mote is, and how it looks, at any moment. Pure, and the same on every screen for a given
 * clock, so two people see the same air.
 *
 * Ingram, 2026-11-23: the dust should be "soft, much less opaque, less circular and regular in shape and varied in size",
 * "fade in and out at the start and end of their life, no sudden removal", "used sparingly" and "about 30% smaller"; and a
 * scene where it looks wrong (her example: the old man at the window, at night) has none. So:
 *
 * - each mote lives a few seconds (LIFE), and its opacity rises and falls smoothly over that life, from nothing to nothing;
 * - each new life starts somewhere new, chosen while the mote is invisible, so nothing ever pops in or out of view;
 * - each mote has its own size (SIZE, a spread round the base), its own turn and spin (the picture is irregular, so a turn
 *   shows a different shape), and drifts slowly up and sideways;
 * - a scene says how much dust its air holds (`dust` in its description, 0 for none; scene.mjs), and the screen's tier says
 *   how many motes it can afford (render/contract.mjs).
 */

export const LIFE = Object.freeze([5, 11]);          // seconds a mote lives, from first glimmer to gone
export const SIZE = Object.freeze([0.45, 1.25]);     // a mote's size against the base point size
export const PEAK = Object.freeze([0.35, 1]);        // how bright a mote gets at the height of its life, against the layer's opacity
export const BOX = Object.freeze({ x: 2600, y: [40, 860], z: [-520, 240] }); // where motes may be born (stage units)

/** A small, stable hash to [0, 1) from integers: every mote and every life of it gets its own numbers. */
export function hash01(a, b = 0, c = 0) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(c + 0x165667b1, 0x27d4eb2f);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** How visible a mote is at `u` (0 to 1) through its life: smoothly from 0 up and back to 0, never a jump. */
export function lifeFade(u) {
  if (!(u > 0 && u < 1)) return 0;
  const s = Math.sin(Math.PI * u);
  return s * s;
}

/**
 * Mote `i` at time `t` (seconds): `{ x, y, z, alpha, size, rot }`. `alpha` is 0 to 1, to be multiplied by the layer's
 * opacity; `size` multiplies the base point size; `rot` is the picture's turn in radians.
 */
export function moteAt(i, t) {
  const life = LIFE[0] + hash01(i, 1) * (LIFE[1] - LIFE[0]);
  const shifted = t + hash01(i, 2) * life;               // motes start part-way through their lives, so they do not all bloom at once
  const k = Math.floor(shifted / life);                   // which life this is
  const age = shifted - k * life;
  const u = age / life;
  const bx = (hash01(i, k, 3) - 0.5) * BOX.x;
  const by = BOX.y[0] + hash01(i, k, 4) * (BOX.y[1] - BOX.y[0]);
  const bz = BOX.z[0] + hash01(i, k, 5) * (BOX.z[1] - BOX.z[0]);
  const rise = 2 + hash01(i, 6) * 6;                     // slow, each at its own pace
  const sway = 10 + hash01(i, 7) * 18;
  return {
    x: bx + Math.sin(age * 0.35 + i) * sway,
    y: by + rise * age,
    z: bz,
    alpha: lifeFade(u) * (PEAK[0] + hash01(i, k, 8) * (PEAK[1] - PEAK[0])),
    size: SIZE[0] + hash01(i, k, 9) * (SIZE[1] - SIZE[0]),
    rot: hash01(i, k, 10) * Math.PI * 2 + age * (hash01(i, 11) - 0.5) * 0.6
  };
}

/**
 * Shafts of light (Ingram, 2026-11-23: "identify the direction of shafts of light in the scene and then create a gradient
 * band that hits that spot", read from the windows and the pools of light on the floor). A shaft runs from where the light
 * comes in (`from`, a window or a gap in the roof) to the pool it makes on the floor (`to`), both fractions of the painting,
 * `width` its breadth at each end as a fraction of the painting's width. Dust is seen only in the light, so when a scene has
 * shafts its motes live inside them.
 */
export function cleanShafts(raw) {
  if (!Array.isArray(raw)) return [];
  const pt = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(v)) ? [p[0], p[1]] : null;
  const out = [];
  raw.forEach((s, i) => {
    const from = pt(s?.from), to = pt(s?.to);
    if (!from || !to) return;
    const w = Array.isArray(s.width) ? s.width : [s.width, s.width];
    const width = [Math.max(0.005, Math.min(0.6, Number.isFinite(w[0]) ? w[0] : 0.08)), Math.max(0.005, Math.min(0.6, Number.isFinite(w[1]) ? w[1] : 0.14))];
    const colour = Array.isArray(s.colour) && s.colour.length === 3 ? s.colour.map((c) => Math.max(0, Math.min(255, Number(c) || 0))) : [255, 236, 200];
    out.push({ id: typeof s.id === "string" && s.id ? s.id : `shaft-${i + 1}`, from, to, width, colour, strength: Math.max(0, Math.min(1, Number.isFinite(s.strength) ? s.strength : 0.6)) });
  });
  return out;
}

/** A point in shaft `s` at `along` (0 at the light's source, 1 at its pool) and `across` (-1 to 1), in painting fractions. */
export function shaftPoint(s, along, across) {
  const fx = s.from[0] + (s.to[0] - s.from[0]) * along;
  const fy = s.from[1] + (s.to[1] - s.from[1]) * along;
  const half = (s.width[0] + (s.width[1] - s.width[0]) * along) / 2;
  const dx = s.to[0] - s.from[0], dy = s.to[1] - s.from[1];
  const len = Math.hypot(dx, dy) || 1;
  return [fx + (-dy / len) * half * across, fy + (dx / len) * half * across];
}

/**
 * Mote `i` of a scene with `n` shafts, at time `t`: `{ shaft, along, across, alpha, size, rot }`. It lives in one shaft,
 * drifts slowly along it and across it, and fades in and out over its life like any mote; it keeps clear of the band's
 * soft edges (`across` within about 0.8), where the light thins out.
 */
export function shaftMoteAt(i, t, n) {
  const m = moteAt(i, t);
  const life = LIFE[0] + hash01(i, 1) * (LIFE[1] - LIFE[0]);
  const shifted = t + hash01(i, 2) * life;
  const k = Math.floor(shifted / life);
  const age = shifted - k * life;
  const along = Math.min(0.95, Math.max(0.05, 0.08 + hash01(i, k, 12) * 0.84 + (hash01(i, 13) - 0.5) * 0.02 * age));
  const across = Math.max(-0.8, Math.min(0.8, (hash01(i, k, 14) * 2 - 1) * 0.75 + Math.sin(age * 0.4 + i) * 0.06));
  return { shaft: n > 0 ? i % n : -1, along, across, alpha: m.alpha, size: m.size, rot: m.rot };
}

/** How many motes a screen draws: the tier's budget times the scene's own amount (0 for none), never fewer than none. */
export const moteCount = (budget, amount) => Math.max(0, Math.round((budget ?? 0) * Math.max(0, amount ?? 1)));
