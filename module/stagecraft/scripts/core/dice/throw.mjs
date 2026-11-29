/**
 * A throw of dice, worked out in full the moment a roll arrives. Pure (dice.md §5, §6, §9).
 *
 * `planThrow` takes the dice Foundry rolled (each with its result: never one of ours), the stage's floor and cards, and a
 * seed every screen derives from the same chat message, and simulates the whole throw at once: the dice fly in from the
 * front, knock off the cards, tumble to rest on the floor. What comes back is a path per die (a place and a turn at every
 * 1/120 s) plus, per die, the symmetry that makes the feature carrying Foundry's number the one that landed up
 * (`solids.mjs#relabel`), and the moments it struck a card.
 *
 * The physics uses addition, multiplication, division and square roots only inside a step, so the same seed gives the same
 * path to the bit on every screen. A die is a rigid body with a sphere's inertia (at this size no one can tell); its corners
 * meet the floor and the fence; it meets cards and other dice as a sphere.
 */

import { solid, featureToward, relabel } from "./solids.mjs";

export const DICE = Object.freeze({
  hz: 120,              // path samples a second (the puppets' own rate, feel.md §3)
  sub: 2,               // physics steps per sample
  gravity: 2600,        // px/s²: a card is 468 px tall, about a person
  size: 56,             // a die across, at scale 1 (a fifth of a card's width)
  restitution: 0.32,    // off the floor
  offCard: 0.45,        // off a card
  friction: 0.5,
  most: 4.0,            // seconds a throw may take before it is thrown again
  tries: 6,             // throws tried before the last is kept whatever it did
  lead: 0.25            // seconds between the message and the dice appearing (dice.md §5)
});

/* ------------------------------------------------------------------ seeds */

/** FNV-1a, 32 bits, of a string: the seed of a throw from its message id. */
export function hashString(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

/** Mulberry32: integer arithmetic only, so every engine agrees. Returns () => [0, 1). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ quaternions [x, y, z, w] */

const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
];
const qnorm = (q) => { const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
/** Rotate a vector by a unit quaternion. */
export function qrot(q, v) {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}
const qconj = (q) => [-q[0], -q[1], -q[2], q[3]];

/** A rotation matrix (row-major nine) as a unit quaternion. */
export function matToQuat(m) {
  const [m00, m01, m02, m10, m11, m12, m20, m21, m22] = m;
  const tr = m00 + m11 + m22;
  let q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, 0.25 * s]; }
  else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]; }
  else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s]; }
  return qnorm(q);
}
export { qmul, qnorm, qconj };

/* ------------------------------------------------------------------ the world a throw happens in */

/**
 * A card as something to bounce off: a thin upright slab at its place, turned to its yaw (a card lying down is a low slab
 * stretched back along the floor). The yaw's sine and cosine are worked out once here, outside the steps.
 */
export function slabOf(card, size) {
  const yaw = ((card.yaw ?? 0) * Math.PI) / 180;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const w = (card.w ?? 280) * (card.scale ?? 1);
  const h = (card.h ?? 468) * (card.scale ?? 1);
  const down = card.down ? 1 : 0;
  return {
    id: card.id, X: card.X, Z: card.Z,
    ax: [c, 0, -s], az: [s, 0, c],
    hx: w / 2, hy: down ? size * 0.4 : h / 2, hz: down ? h / 2 : 6,
    cy: down ? size * 0.4 : h / 2, cz: down ? -h / 2 : 0,
    reach: Math.max(w, h) / 2 + size
  };
}

/**
 * The floor dice may rest on (dice.md §2, §6): the stage's own limits, brought in to the painted floor, so a die never
 * comes to rest in front of the picture or beyond its sides. `rig` is core/rigspace.mjs#makeRig's (the stage's `rig`).
 */
export function floorOf(rig, limits, size = DICE.size) {
  const front = rig?.standing?.([0.5, 0.955]);
  const left = rig?.standing?.([0.06, 0.955]);
  const right = rig?.standing?.([0.94, 0.955]);
  const z1 = front ? Math.min(limits.z[1], front.Z - size) : limits.z[1];
  const x0 = left ? Math.max(limits.x[0], left.X + size) : limits.x[0];
  const x1 = right ? Math.min(limits.x[1], right.X - size) : limits.x[1];
  return { x: [x0, x1], z: [limits.z[0], z1] };
}

/**
 * Where a throw aims (dice.md §2): the open floor just in front of the nearest cards, across the middle of the cast, where the
 * whole table can see it (aiming at the middle of the cast sent dice deep into a room, small and behind the faces: found
 * on the bench, 2026-11-21); else the middle of the floor a little in from the front.
 */
export function aimOf(cards, limits) {
  const standing = cards.filter((c) => Number.isFinite(c.X) && Number.isFinite(c.Z));
  const clampX = (x) => Math.min(limits.x[1] - 200, Math.max(limits.x[0] + 200, x));
  const clampZ = (z) => Math.min(limits.z[1] - 220, Math.max(limits.z[0] + 300, z));
  if (!standing.length) return { X: 0, Z: clampZ(limits.z[1] - 380) };
  let X = 0;
  let front = -Infinity;
  for (const c of standing) { X += c.X; front = Math.max(front, c.Z); }
  return { X: clampX(X / standing.length), Z: clampZ(Math.min(front + 160, limits.z[1] - 220)) };
}

/**
 * Where a roll's dice come from (Ingram, 2026-11-29: "it would be better if they were thrown as a group from a random point
 * into the scene from above"): one point, picked from the roll's own seed so every screen picks the same, anywhere across
 * the floor's width a little in from its sides, high above the floor, just in front of it. Was the thrower's card or a
 * fixed spot, low, so every roll came from the same place.
 */
export function entryOf(limits, rand, aim = null) {
  const w = limits.x[1] - limits.x[0];
  // within reach of where it lands (a throw across the whole stage slammed its dice into the cards), else anywhere across
  const X = aim ? aim.X + (rand() - 0.5) * w * 0.7 : limits.x[0] + w * (0.12 + rand() * 0.76);
  return { X: Math.min(limits.x[1] - w * 0.08, Math.max(limits.x[0] + w * 0.08, X)), Y: 420 + rand() * 160, Z: limits.z[1] + 300 + rand() * 140 };
}

/**
 * Where a roll's dice aim to land, clear of the dice still lying from the rolls before it (`avoid`, their resting places):
 * of a row of spots across the open floor in front of the cast (`base`, aimOf's), the one farthest from all of them, with
 * a little of the seed's own jitter. With nothing lying, the base spot, moved a little by the seed. Ingram, 2026-11-29: "if
 * I throw one dice and then another dice immediately afterwards they completely overlap each other".
 */
export function aimClear(base, limits, avoid = [], rand, size = DICE.size) {
  const x0 = limits.x[0] + 300;
  const x1 = limits.x[1] - 300;
  const jitter = (rand() - 0.5) * size * 2;
  if (!avoid.length || !(x1 > x0)) return { X: Math.min(x1, Math.max(x0, base.X + jitter * 2)), Z: base.Z };
  let best = null;
  for (let i = 0; i <= 8; i++) {
    const X = x0 + ((x1 - x0) * i) / 8;
    const clear = Math.min(...avoid.map((a) => Math.hypot(a.X - X, (a.Z - base.Z) * 0.6)));
    // the farthest from what lies there, and, between two as clear, the nearer the cast's middle
    const score = clear - Math.abs(X - base.X) * 0.05;
    if (!best || score > best.score) best = { X, score };
  }
  return { X: Math.min(x1, Math.max(x0, best.X + jitter)), Z: base.Z };
}

/**
 * Where a roll's risen row (its dice and its plate) stands across the view, clear of the rows still showing. Every roll used
 * to rise into the same place at the middle of the screen, so a second roll's numbers lay on the first's (Ingram, 2026-11-29:
 * "they completely overlap each other in the dice and the result space"). Chosen once, as the roll rises, and kept until it
 * is gone, so nothing jumps when another roll comes or goes.
 *
 * One axis: the view's width at the rows' depth. `w` is how wide the new row is (the wider of its dice and its plate);
 * `taken` are the rows still showing, each `{ x, w }`; `mid` is the view's middle; `span` is the stretch every row keeps
 * inside (clear of the party's rack), or null; `gap` is the space left between two rows.
 * Returns `{ x, k }`: the new row's middle, and the scale (1, or less) it must shrink by to fit anywhere. The free place
 * nearest the middle wins, the right-hand one when two are as near; a row that fits nowhere even at half its size takes the
 * place where it lies least on the others. With `shrink: false` it is full size or nothing: null when no place is free.
 */
export function placeRow(w, taken = [], mid = 0, span = null, gap = 0, { shrink = true } = {}) {
  const lo = span ? span[0] : -Infinity;
  const hi = span ? span[1] : Infinity;
  const over = (x, ww) => taken.reduce((n, t) => n + Math.max(0, (ww + t.w) / 2 + gap - Math.abs(x - t.x)), 0);
  const inside = (x, ww) => x - ww / 2 >= lo - 1e-6 && x + ww / 2 <= hi + 1e-6;
  const spots = (ww) => {
    const raw = [mid, lo + ww / 2, hi - ww / 2, ...taken.flatMap((t) => [t.x + (t.w + ww) / 2 + gap, t.x - (t.w + ww) / 2 - gap])];
    return raw.filter(Number.isFinite).map((x) => (lo + ww / 2 <= hi - ww / 2 ? Math.min(hi - ww / 2, Math.max(lo + ww / 2, x)) : (lo + hi) / 2));
  };
  const nearest = (a, b) => Math.abs(a - mid) - Math.abs(b - mid) || b - a;
  for (const k of shrink ? [1, 0.85, 0.7, 0.55] : [1]) {
    const ww = w * k;
    const free = spots(ww).filter((x) => inside(x, ww) && over(x, ww) < 1e-6).sort(nearest);
    if (free.length) return { x: free[0], k };
  }
  if (!shrink) return null;
  const ww = w * 0.55;
  const [x] = spots(ww).sort((a, b) => over(a, ww) - over(b, ww) || nearest(a, b));
  return { x, k: 0.55 };
}

/* ------------------------------------------------------------------ one simulation */

export function simulate(dice, { limits, slabs, aim, from, seed, size }) {
  const R = size * 0.62;                          // corner radius: the die is `size` across
  const Rs = size * 0.55;                         // as a sphere, against cards and other dice
  const I = 0.4 * R * R * 0.85;                   // inertia of a sphere of radius R, mass 1, a little less for the corners
  const G = DICE.gravity;
  const dt = 1 / (DICE.hz * DICE.sub);
  const rand = rng(seed);
  const N = dice.length;
  const bodies = dice.map((d, i) => {
    const s = solid(d.shape);
    // the dice leave together, a loose handful from one point above the floor (entryOf), and fall into the scene
    const spread = (i - (N - 1) / 2) * size * 1.25;
    const p = [from.X + spread + (rand() - 0.5) * size, (from.Y ?? 330) + rand() * 90, (from.Z ?? limits.z[1] + 440) + (rand() - 0.5) * size];
    const T = 0.62 + rand() * 0.12;
    const tx = aim.X + spread * 0.6 + (rand() - 0.5) * 260;
    const tz = aim.Z + (rand() - 0.5) * 220;
    const v = [((tx - p[0]) / T) * 0.85, (G * T * T * 0.5 - p[1]) / T, ((tz - p[2]) / T) * 0.85];
    const q = qnorm([rand() - 0.5, rand() - 0.5, rand() - 0.5, rand() - 0.5]);
    const w = [(rand() - 0.5) * 34, (rand() - 0.5) * 34, (rand() - 0.5) * 34];
    return { s, corners: s.verts.map((c) => [c[0] * R, c[1] * R, c[2] * R]), rc: new Array(s.verts.length), p, v, q, w, rest: -1, calm: 0, hits: [], lastHit: new Map(), path: [] };
  });

  const steps = Math.ceil(DICE.most * DICE.hz);
  const record = (b) => b.path.push(b.p[0], b.p[1], b.p[2], b.q[0], b.q[1], b.q[2], b.q[3]);
  for (const b of bodies) record(b);

  const impulseAt = (b, r, n, vn, e) => {
    const rn = [r[1] * n[2] - r[2] * n[1], r[2] * n[0] - r[0] * n[2], r[0] * n[1] - r[1] * n[0]];
    const k = 1 + (rn[0] * rn[0] + rn[1] * rn[1] + rn[2] * rn[2]) / I;
    const j = (-(1 + e) * vn) / k;
    b.v[0] += j * n[0]; b.v[1] += j * n[1]; b.v[2] += j * n[2];
    b.w[0] += (j * rn[0]) / I; b.w[1] += (j * rn[1]) / I; b.w[2] += (j * rn[2]) / I;
    return j;
  };
  const frictionAt = (b, r, n, jn) => {
    const u = [b.v[0] + b.w[1] * r[2] - b.w[2] * r[1], b.v[1] + b.w[2] * r[0] - b.w[0] * r[2], b.v[2] + b.w[0] * r[1] - b.w[1] * r[0]];
    const un = u[0] * n[0] + u[1] * n[1] + u[2] * n[2];
    const t = [u[0] - un * n[0], u[1] - un * n[1], u[2] - un * n[2]];
    const tl = Math.sqrt(t[0] * t[0] + t[1] * t[1] + t[2] * t[2]);
    if (tl < 1e-6) return;
    t[0] /= tl; t[1] /= tl; t[2] /= tl;
    const rt = [r[1] * t[2] - r[2] * t[1], r[2] * t[0] - r[0] * t[2], r[0] * t[1] - r[1] * t[0]];
    const k = 1 + (rt[0] * rt[0] + rt[1] * rt[1] + rt[2] * rt[2]) / I;
    const jt = Math.min(DICE.friction * Math.abs(jn), tl / k);
    b.v[0] -= jt * t[0]; b.v[1] -= jt * t[1]; b.v[2] -= jt * t[2];
    b.w[0] -= (jt * rt[0]) / I; b.w[1] -= (jt * rt[1]) / I; b.w[2] -= (jt * rt[2]) / I;
  };

  // the planes a die may not pass: the floor, and the fence at the floor's limits (the front one only once it is inside)
  const planes = [
    { n: [0, 1, 0], d: 0, floor: true },
    { n: [1, 0, 0], d: limits.x[0] }, { n: [-1, 0, 0], d: -limits.x[1] },
    { n: [0, 0, 1], d: limits.z[0] }, { n: [0, 0, -1], d: -limits.z[1], front: true }
  ];

  for (let step = 1; step <= steps; step++) {
    for (let sub = 0; sub < DICE.sub; sub++) {
      for (const b of bodies) {
        if (b.rest >= 0) continue;
        b.v[1] -= G * dt;
        b.p[0] += b.v[0] * dt; b.p[1] += b.v[1] * dt; b.p[2] += b.v[2] * dt;
        const dq = qmul([b.w[0], b.w[1], b.w[2], 0], b.q);
        b.q = qnorm([b.q[0] + 0.5 * dt * dq[0], b.q[1] + 0.5 * dt * dq[1], b.q[2] + 0.5 * dt * dq[2], b.q[3] + 0.5 * dt * dq[3]]);
        b.inside = b.inside || b.p[2] < limits.z[1];
        let grounded = false;
        // the corners where they are now, once per step (not once per plane)
        const rc = b.rc;
        for (let k = 0; k < b.corners.length; k++) rc[k] = qrot(b.q, b.corners[k]);
        for (const pl of planes) {
          if (pl.front && !b.inside) continue;
          // a plane further than the die's reach cannot be touched
          if (pl.d - (pl.n[0] * b.p[0] + pl.n[1] * b.p[1] + pl.n[2] * b.p[2]) < -R) continue;
          let deepest = 0;
          for (let k = 0; k < rc.length; k++) {
            const r = rc[k];
            const pen = pl.d - (pl.n[0] * (b.p[0] + r[0]) + pl.n[1] * (b.p[1] + r[1]) + pl.n[2] * (b.p[2] + r[2]));
            if (pen <= 0) continue;
            if (pl.floor) grounded = true;
            if (pen > deepest) deepest = pen;
            const ux = b.v[0] + b.w[1] * r[2] - b.w[2] * r[1];
            const uy = b.v[1] + b.w[2] * r[0] - b.w[0] * r[2];
            const uz = b.v[2] + b.w[0] * r[1] - b.w[1] * r[0];
            const vn = ux * pl.n[0] + uy * pl.n[1] + uz * pl.n[2];
            if (vn >= 0) continue;
            const e = vn < -90 ? DICE.restitution : 0;
            const j = impulseAt(b, r, pl.n, vn, e);
            frictionAt(b, r, pl.n, j);
          }
          if (deepest > 0) { b.p[0] += pl.n[0] * deepest; b.p[1] += pl.n[1] * deepest; b.p[2] += pl.n[2] * deepest; }
        }
        // the cards: a sphere against a slab; the card never moves (its jolt is drawn, feel.md §4)
        // (a die still coming in over the front edge passes the cards: it is in the air above the table, not on the stage)
        if (b.inside) for (const sl of slabs) {
          if (Math.abs(b.p[0] - sl.X) > sl.reach || Math.abs(b.p[2] - sl.Z - sl.cz) > sl.reach) continue;
          const rx = b.p[0] - sl.X;
          const ry = b.p[1] - sl.cy;
          const rz = b.p[2] - (sl.Z + sl.cz);
          const lx = rx * sl.ax[0] + rz * sl.ax[2];
          const lz = rx * sl.az[0] + rz * sl.az[2];
          const cx = Math.max(-sl.hx, Math.min(sl.hx, lx));
          const cy = Math.max(-sl.hy, Math.min(sl.hy, ry));
          const cz = Math.max(-sl.hz, Math.min(sl.hz, lz));
          const dx = lx - cx;
          const dy = ry - cy;
          const dz = lz - cz;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= Rs * Rs) continue;
          const d = Math.sqrt(d2);
          let n;
          if (d > 1e-6) {
            const wx = (dx * sl.ax[0] + dz * sl.az[0]) / d;
            const wz = (dx * sl.ax[2] + dz * sl.az[2]) / d;
            n = [wx, dy / d, wz];
          } else n = lz >= 0 ? sl.az.slice() : [-sl.az[0], 0, -sl.az[2]];
          const pen = Rs - d;
          b.p[0] += n[0] * pen; b.p[1] += n[1] * pen; b.p[2] += n[2] * pen;
          const vn = b.v[0] * n[0] + b.v[1] * n[1] + b.v[2] * n[2];
          if (vn < 0) {
            b.v[0] -= (1 + DICE.offCard) * vn * n[0]; b.v[1] -= (1 + DICE.offCard) * vn * n[1]; b.v[2] -= (1 + DICE.offCard) * vn * n[2];
            b.w[0] += n[2] * vn * 0.02; b.w[2] -= n[0] * vn * 0.02;
            const t = step + sub / DICE.sub;
            if (-vn > 80 && t - (b.lastHit.get(sl.id) ?? -1e9) > 0.15 * DICE.hz) {
              b.hits.push({ step, card: sl.id, speed: Math.round(-vn), dir: [Math.round(-n[0] * 1000) / 1000, Math.round(-n[2] * 1000) / 1000] });
              b.lastHit.set(sl.id, t);
            }
          }
        }
        // a little air, and the floor's drag on a die rolling over it
        // on the floor, a die rolling loses way (felt, a rug, a floorboard), and loses it faster the longer the throw has
        // run, so nothing rolls on for ages (dice.md §6: settled in about a second and a half)
        const age = step / DICE.hz;
        const firm = age < 0.8 ? 1 : 1 + (age - 0.8) * 3;
        const air = grounded ? 1 - 1.6 * firm * dt : 1 - 0.12 * dt;
        b.v[0] *= air; b.v[2] *= air; b.v[1] *= 1 - 0.12 * dt;
        const spin = grounded ? 1 - 2.6 * firm * dt : 1 - 0.2 * dt;
        b.w[0] *= spin; b.w[1] *= spin; b.w[2] *= spin;
        b.grounded = grounded;
      }
      // dice against each other, as spheres
      for (let i = 0; i < N; i++) for (let k = i + 1; k < N; k++) {
        const a = bodies[i];
        const c = bodies[k];
        if (a.rest >= 0 && c.rest >= 0) continue;
        const dx = c.p[0] - a.p[0];
        const dy = c.p[1] - a.p[1];
        const dz = c.p[2] - a.p[2];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= 4 * Rs * Rs || d2 < 1e-9) continue;
        const d = Math.sqrt(d2);
        const n = [dx / d, dy / d, dz / d];
        const pen = 2 * Rs - d;
        const ma = a.rest >= 0 ? 0 : 1;
        const mc = c.rest >= 0 ? 0 : 1;
        const share = ma + mc;
        for (let j = 0; j < 3; j++) { a.p[j] -= (n[j] * pen * ma) / share; c.p[j] += (n[j] * pen * mc) / share; }
        const vn = (c.v[0] - a.v[0]) * n[0] + (c.v[1] - a.v[1]) * n[1] + (c.v[2] - a.v[2]) * n[2];
        if (vn >= 0) continue;
        const j = (-(1 + 0.4) * vn) / share;
        for (let m = 0; m < 3; m++) { a.v[m] -= j * n[m] * ma; c.v[m] += j * n[m] * mc; }
      }
    }
    // coming to rest: slow, on the floor, and lying on a face (a die balanced on an edge tips over as gravity would make it)
    for (const b of bodies) {
      if (b.rest >= 0) { record(b); continue; }
      const sp = Math.sqrt(b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2]);
      const sw = Math.sqrt(b.w[0] * b.w[0] + b.w[1] * b.w[1] + b.w[2] * b.w[2]);
      // nearly still for half a second, however it lies: it is wedged (against a card at the very front, on another die)
      b.still = sp < 55 && sw < 3.5 ? (b.still ?? 0) + 1 : 0;
      if (b.still > DICE.hz * 0.5) { b.rest = step; b.v = [0, 0, 0]; b.w = [0, 0, 0]; record(b); continue; }
      if (b.grounded && sp < 55 && sw < 3.5) {
        const upBody = qrot(qconj(b.q), [0, 1, 0]);
        const f = featureToward(b.s, upBody);
        const fw = qrot(b.q, b.s.dirs[f]);
        const align = fw[1];
        const flat = b.s.byCorner ? 0.95 : 0.995;
        if (align < flat) {
          // tip towards lying flat: a torque about the axis that turns the nearest feature up
          const ax = [-fw[2], 0, fw[0]];                  // cross(fw, up): turning about it brings fw up
          b.w[0] += ax[0] * 0.9; b.w[2] += ax[2] * 0.9;
          b.calm = 0;
        } else if (++b.calm > DICE.hz * 0.12) {
          b.rest = step;
          b.v = [0, 0, 0]; b.w = [0, 0, 0];
        }
      } else b.calm = 0;
      record(b);
    }
    if (bodies.every((b) => b.rest >= 0)) {
      const ended = step;
      // every die inside the floor, and none left tilted, propped on another die or wedged against a card (about one throw
      // in six hundred): thrown again, as one outside the floor is, so every die always rests with its number up
      const tilted = (b) => qrot(b.q, b.s.dirs[featureToward(b.s, qrot(qconj(b.q), [0, 1, 0]))])[1] < (b.s.byCorner ? 0.92 : 0.97);
      const outside = !bodies.every((b) => inside(b.p, limits));
      const propped = bodies.some(tilted);
      const ok = !outside && !propped;
      return { bodies, steps: ended + 1, ok, why: ok ? null : outside ? "outside" : "propped" };
    }
  }
  return { bodies, steps: steps + 1, ok: false, why: "slow" };
}

const inside = (p, L) => p[0] >= L.x[0] && p[0] <= L.x[1] && p[2] >= L.z[0] && p[2] <= L.z[1] + 1;

/* ------------------------------------------------------------------ the plan */

/**
 * The whole throw (dice.md §5).
 *
 * @param dice     [{ shape, label }]: the shape (`d4` ... `d20`) and the label that must come up (solids.mjs numbering;
 *                 `read.mjs#diceOf` turns Foundry's results into these)
 * @param world    { limits: { x: [a, b], z: [a, b] }, cards: [{ id, X, Z, yaw?, w?, h?, scale?, down? }], fromX?, size? }
 * @param seed     an integer (`hashString(message.id)`)
 * @returns        { hz, steps, settle, dice: [{ shape, label, landed, symmetry, path, rest, hits }] }
 *                 `path` holds seven numbers per sample (x, y, z and the turn as a quaternion), `symmetry` the 3x3 turn to
 *                 draw it by (right-multiplied: drawn = turn(t) * symmetry), `rest` the sample it came to rest at.
 */
/** How far behind the aim the back fence stands. */
export const FENCE_BEHIND = 700;

export function planThrow(dice, world, seed) {
  const size = world.size ?? DICE.size;
  const slabs = (world.cards ?? []).filter((c) => Number.isFinite(c.X) && Number.isFinite(c.Z)).map((c) => slabOf(c, size));
  // the roll's own choices, from its seed, so every screen makes the same ones: where it lands, clear of the dice still
  // lying from earlier rolls (world.avoid), and the point above it comes from
  const pick = rng((seed ^ 0x5bd1e995) >>> 0);
  const aim = aimClear(aimOf(world.cards ?? [], world.limits), world.limits, world.avoid ?? [], pick, size);
  // a back fence a little behind the aim: the dice play out on the open floor in front of the cast, where they are seen, and
  // never roll on behind a counter or a bar the painting draws in front of them (found in Foundry, 2026-11-21: with nobody
  // standing on the floor, a throw went to the middle of a long room, behind The Paper Lantern's counter)
  const limits = { x: world.limits.x, z: [Math.max(world.limits.z[0], aim.Z - FENCE_BEHIND), world.limits.z[1]] };
  const from = entryOf(limits, pick, aim);
  let run = null;
  let tries = 0;
  const whys = [];
  for (let k = 0; k < DICE.tries; k++) {
    tries++;
    run = simulate(dice, { limits, slabs, aim, from, seed: (seed + k * 0x9e3779b9) >>> 0, size });
    if (run.ok) break;
    whys.push(run.why);
  }
  const out = run.bodies.map((b, i) => {
    const restAt = b.rest >= 0 ? b.rest : run.steps - 1;
    const o = restAt * 7;
    const q = [b.path[o + 3], b.path[o + 4], b.path[o + 5], b.path[o + 6]];
    const landed = featureToward(b.s, qrot(qconj(q), [0, 1, 0]));
    const symmetry = relabel(b.s, landed, dice[i].label);
    return { shape: dice[i].shape, label: dice[i].label, landed, symmetry, path: Float32Array.from(b.path), rest: restAt, hits: b.hits };
  });
  return { hz: DICE.hz, steps: run.steps, settle: Math.max(...out.map((d) => d.rest)) / DICE.hz, size, tries, why: whys.join(",") || null, dice: out };
}

/** A die's place and turn at a moment (seconds from the throw's start), as drawn: the turn already relabelled. */
export function poseAt(die, hz, t) {
  const n = die.path.length / 7;
  const f = Math.max(0, Math.min(n - 1, t * hz));
  const i = Math.floor(f);
  const j = Math.min(n - 1, i + 1);
  const u = f - i;
  const P = die.path;
  const a = i * 7;
  const b = j * 7;
  const p = [P[a] + (P[b] - P[a]) * u, P[a + 1] + (P[b + 1] - P[a + 1]) * u, P[a + 2] + (P[b + 2] - P[a + 2]) * u];
  let qb = [P[b + 3], P[b + 4], P[b + 5], P[b + 6]];
  const qa = [P[a + 3], P[a + 4], P[a + 5], P[a + 6]];
  if (qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] + qa[3] * qb[3] < 0) qb = qb.map((x) => -x);
  const q = qnorm(qa.map((x, k) => x + (qb[k] - x) * u));
  die.symQ ??= die.symmetry ? matToQuat(die.symmetry) : [0, 0, 0, 1];
  return { p, q: qmul(q, die.symQ) };
}

/**
 * Where a roll's whole result, its risen dice and its card, stands among the results still showing: side by side, in tiers
 * one above another. The lowest tier with a free place at full size takes it; when none has, the lowest tier's best place,
 * shrunk as placeRow shrinks it. Found in the rig, 2026-11-29: three rich results side by side did not fit a player's view,
 * and the last two lay on each other. `taken`: the results still showing, each `{ x, w, tier }`; `tiers`: how many tiers the
 * view has room for above the first. Returns `{ x, k, tier }`; with `shrink: false`, null when no tier has room at full
 * size (the roll then waits its turn: render/three/dice.mjs).
 */
export function placeResult(w, taken = [], mid = 0, span = null, gap = 0, tiers = 1, { shrink = true } = {}) {
  for (let tier = 0; tier < Math.max(1, tiers); tier++) {
    const at = placeRow(w, taken.filter((t) => (t.tier ?? 0) === tier), mid, span, gap, { shrink: false });
    if (at) return { ...at, tier };
  }
  if (!shrink) return null;
  return { ...placeRow(w, taken.filter((t) => !t.tier), mid, span, gap), tier: 0 };
}
