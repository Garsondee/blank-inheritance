/**
 * The Watcher's cursor: how its hand moves on the other players' screens (pure; no Foundry, no DOM).
 *
 * Ingram, 28 November 2026: "Can you fake moving the 'mouse' around a bit ... it should feel organic", then, after
 * the first live test: "The mouse cursor still isn't visibly moving around, it needs life and a bit more randomness."
 *
 * A person's hand: a quick start and a soft landing (the minimum-jerk curve), a path that bends to one side, longer
 * moves taking longer but not proportionally (Fitts), now and then an overshoot and a small correction, a faint
 * tremor, and, at rest, fidgets, glances at whoever is acting, and drifts. Every choice draws from an injected random
 * source, so a seed replays a move exactly (the tests do).
 *
 * The page (reviews/live-play/watcher-helpers.js) imports this from the doorbell (/lib/cursor.mjs) and broadcasts
 * each point with Foundry's User#broadcastActivity({cursor}).
 */

/** A small seeded random source (mulberry32): the same seed gives the same hand. */
export function seeded(seed = Date.now()) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (rng, lo, hi) => lo + (hi - lo) * rng();
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
/** Minimum-jerk easing: how a hand's position runs in time from 0 to 1. */
export const minimumJerk = (t) => t * t * t * (10 - 15 * t + 6 * t * t);

/** How long a move of `distance` canvas pixels takes, in ms: Fitts-like, with a person's day-to-day variation. */
export function gestureDuration(distance, rng) {
  const base = 260 + 170 * Math.log2(1 + Math.max(0, distance) / 50);
  return Math.round(clamp(base * between(rng, 0.75, 1.35), 160, 2800));
}

function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
  };
}

function segment(from, to, rng, stepMs, startT, { tremor = 1.6 } = {}) {
  const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy);
  const ms = gestureDuration(d, rng);
  // Bend to one side: both control points on the same side of the chord, at different depths.
  const nx = d ? -dy / d : 0, ny = d ? dx / d : 0;
  const side = rng() < 0.5 ? -1 : 1, depth = Math.min(d * between(rng, 0.08, 0.3), 220);
  const c1 = { x: from.x + dx * between(rng, 0.2, 0.4) + nx * side * depth, y: from.y + dy * between(rng, 0.2, 0.4) + ny * side * depth };
  const c2 = { x: from.x + dx * between(rng, 0.6, 0.85) + nx * side * depth * between(rng, 0.3, 0.9), y: from.y + dy * between(rng, 0.6, 0.85) + ny * side * depth * between(rng, 0.3, 0.9) };
  const steps = Math.max(3, Math.round(ms / stepMs));
  const out = [];
  for (let s = 1; s <= steps; s++) {
    const p = bezier(from, c1, c2, to, minimumJerk(s / steps));
    // The tremor fades as the hand lands, so the last point is where it meant to go.
    const shake = s === steps ? 0 : tremor * (1 - s / steps);
    out.push({ x: p.x + (rng() - 0.5) * 2 * shake, y: p.y + (rng() - 0.5) * 2 * shake, t: Math.round(startT + (s / steps) * ms) });
  }
  return out;
}

/**
 * The points of one move from `from` to `to`, each {x, y, t} with t in ms from the start. Longer moves sometimes
 * overshoot a little and come back. `jitter` lands near the target rather than on it (a token, not a pixel).
 * @param {{x:number,y:number}} from
 * @param {{x:number,y:number}} to
 * @param {{rng?: () => number, stepMs?: number, jitter?: number, bounds?: {width:number,height:number}}} [opts]
 */
export function gesturePath(from, to, { rng = Math.random, stepMs = 33, jitter = 0, bounds = null } = {}) {
  const fit = (p) => (bounds ? { ...p, x: clamp(p.x, 0, bounds.width), y: clamp(p.y, 0, bounds.height) } : p);
  const goal = fit({ x: to.x + (rng() - 0.5) * 2 * jitter, y: to.y + (rng() - 0.5) * 2 * jitter });
  const d = Math.hypot(goal.x - from.x, goal.y - from.y);
  if (d < 1) return [{ x: goal.x, y: goal.y, t: 0 }];
  let points;
  if (d > 150 && rng() < 0.35) {
    const over = between(rng, 0.03, 0.08);
    const past = fit({ x: goal.x + (goal.x - from.x) * over, y: goal.y + (goal.y - from.y) * over });
    const first = segment(from, past, rng, stepMs, 0);
    const pause = Math.round(between(rng, 40, 140));
    points = [...first, ...segment(past, goal, rng, stepMs, first.at(-1).t + pause, { tremor: 0.6 })];
  } else {
    points = segment(from, goal, rng, stepMs, 0);
  }
  return points.map(fit);
}

/** A fidget: a few tiny moves around where the hand rests, as a person's does while they think. */
export function fidgetPath(at, { rng = Math.random, bounds = null } = {}) {
  const out = [];
  let t = 0, p = { ...at };
  const n = 2 + Math.floor(rng() * 5);
  for (let k = 0; k < n; k++) {
    const r = between(rng, 3, 14), a = rng() * Math.PI * 2;
    const next = { x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r };
    const leg = gesturePath(p, next, { rng, stepMs: 40, bounds }).map((q) => ({ ...q, t: q.t + t }));
    out.push(...leg);
    t = leg.at(-1).t + Math.round(between(rng, 60, 380));
    p = next;
  }
  return out;
}

/**
 * What the idle hand does next. `ctx` names what is on the board: `current` (the token acting), `next` (the token
 * acting next), `recent` (whoever last moved or rolled), `tokens` (any visible token), each {x, y} or null.
 * Returns {kind, target, waitMs}: rest (stay still), fidget, wander (a short drift), glance (to `current`),
 * ahead (to `next`), follow (to `recent`), browse (to some token). waitMs is how long to hold afterwards: mostly a few
 * seconds, now and then a long stillness.
 */
export function chooseIdle(ctx = {}, rng = Math.random) {
  const options = [
    ["rest", 0.18, null],
    ["fidget", 0.24, null],
    ["wander", 0.2, null],
    ["glance", ctx.current ? 0.16 : 0, ctx.current],
    ["ahead", ctx.next ? 0.07 : 0, ctx.next],
    ["follow", ctx.recent ? 0.09 : 0, ctx.recent],
    ["browse", ctx.tokens?.length ? 0.06 : 0, ctx.tokens?.length ? ctx.tokens[Math.floor(rng() * ctx.tokens.length)] : null]
  ];
  const total = options.reduce((s, o) => s + o[1], 0);
  let pick = rng() * total, chosen = options[0];
  for (const o of options) { if ((pick -= o[1]) <= 0 && o[1] > 0) { chosen = o; break; } }
  // Mostly 1.2-5 s; one time in eight a long still spell, as a person reading the board.
  const waitMs = Math.round(rng() < 0.125 ? between(rng, 6000, 14000) : between(rng, 1200, 5000));
  return { kind: chosen[0], target: chosen[2] ?? null, waitMs };
}

/** A short wander from `at`: 40-260 px in a random direction, kept on the canvas. */
export function wanderTarget(at, { rng = Math.random, bounds = null } = {}) {
  const r = between(rng, 40, 260), a = rng() * Math.PI * 2;
  const p = { x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r };
  return bounds ? { x: clamp(p.x, 0, bounds.width), y: clamp(p.y, 0, bounds.height) } : p;
}
