/**
 * The dice as solids, and the turns that carry each one onto itself. Pure (dice.md §4).
 *
 * A die is its corners (`verts`, on a sphere of radius 1), its faces (lists of corner indices, wound so that their
 * normal points out) and its **features**: what is read when it lands. For every die but the d4 a feature is a face, read
 * when it is on top; a d4 is read by the number at its top corner, so its features are its corners. `labels[i]` is what
 * feature i carries (the canonical numbering, opposite faces of a d6 summing to 7 and so on).
 *
 * `symmetries` are every rotation that maps the solid onto itself (24 for the cube and the octahedron, 60 for the
 * dodecahedron and the icosahedron, 12 for the tetrahedron, 10 for the d10's trapezohedron). They are what lets the stage
 * show Foundry's number without steering a die: whatever feature lands up, the die is drawn turned by the one symmetry that
 * puts the feature carrying the result in its place (`relabel`), and since that turn maps the solid onto itself, every
 * bounce it made is still exactly right.
 *
 * Everything here is worked out with addition, multiplication, division and square roots only, so every browser gets the
 * same numbers to the last digit.
 */

const PHI = (1 + Math.sqrt(5)) / 2;

/* ------------------------------------------------------------------ small vector helpers (arrays of three) */

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const length = (a) => Math.sqrt(dot(a, a));
export const unit = (a) => scale(a, 1 / length(a));
const near = (a, b, eps = 1e-6) => Math.abs(a[0] - b[0]) < eps && Math.abs(a[1] - b[1]) < eps && Math.abs(a[2] - b[2]) < eps;

/** A 3x3 matrix as a flat row-major array of nine, applied to a vector. */
export const apply = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

/** The rotation whose columns are an orthonormal frame (x, y, z), times the inverse of another (a, b, c): maps a->x, b->y, c->z. */
function frameToFrame([a, b, c], [x, y, z]) {
  // M = [x y z] * [a b c]^T
  const m = new Array(9).fill(0);
  for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) m[r * 3 + col] = x[r] * a[col] + y[r] * b[col] + z[r] * c[col];
  return m;
}

const frameOf = (p, q) => { const x = unit(p); const z = unit(cross(p, q)); return [x, cross(z, x), z]; };

/* ------------------------------------------------------------------ building a solid */

/** Faces of a convex solid from its corners: every plane through three corners with all the others on one side. */
function hullFaces(verts) {
  const faces = [];
  const seen = new Set();
  const n = verts.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const nrm = cross(sub(verts[j], verts[i]), sub(verts[k], verts[i]));
    if (length(nrm) < 1e-9) continue;
    const u = unit(nrm);
    const d = dot(u, verts[i]);
    let above = 0;
    let below = 0;
    for (const v of verts) { const s = dot(u, v) - d; if (s > 1e-6) above++; else if (s < -1e-6) below++; }
    if (above && below) continue;
    const out = above ? scale(u, -1) : u;            // the normal points away from the solid
    const on = verts.map((v, idx) => idx).filter((idx) => Math.abs(dot(out, verts[idx]) - dot(out, verts[i])) < 1e-6);
    const key = on.join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    // wind the corners round the face's centre, anticlockwise seen from outside
    const c = scale(on.reduce((s, idx) => [s[0] + verts[idx][0], s[1] + verts[idx][1], s[2] + verts[idx][2]], [0, 0, 0]), 1 / on.length);
    const e1 = unit(sub(verts[on[0]], c));
    const e2 = cross(out, e1);
    // order by angle without trigonometry: by the quadrant, then by the slope within it
    const keyOf = (idx) => {
      const p = sub(verts[idx], c);
      const x = dot(p, e1);
      const y = dot(p, e2);
      const r = Math.abs(x) + Math.abs(y);
      const t = y >= 0 ? 1 - x / r : 3 + x / r;      // a monotone stand-in for the angle, 0..4
      return t;
    };
    on.sort((a, b) => keyOf(a) - keyOf(b));
    faces.push({ corners: on, normal: out, centre: c });
  }
  return faces;
}

/** Every rotation mapping the corner set onto itself. */
function symmetriesOf(verts) {
  const p = verts[0];
  const q = verts.find((v) => length(cross(p, v)) > 1e-3 && Math.abs(dot(p, v)) < 0.999);
  const angle = dot(unit(p), unit(q));
  const from = frameOf(p, q);
  const out = [];
  for (const a of verts) for (const b of verts) {
    if (a === b || Math.abs(length(a) - length(p)) > 1e-6 || Math.abs(length(b) - length(q)) > 1e-6) continue;
    if (Math.abs(dot(unit(a), unit(b)) - angle) > 1e-6) continue;
    const m = frameToFrame(from, frameOf(a, b));
    if (!verts.every((v) => verts.some((w) => near(apply(m, v), w)))) continue;
    if (!out.some((o) => o.every((x, i) => Math.abs(x - m[i]) < 1e-6))) out.push(m);
  }
  return out;
}

/**
 * Number the features so that a die reads as a real one: opposite faces sum to (n + 1) where the solid has opposites.
 * The order otherwise follows the features as found; it only has to be fixed, not traditional.
 */
function numberOpposites(dirs, n) {
  const labels = new Array(dirs.length).fill(0);
  let next = 1;
  for (let i = 0; i < dirs.length; i++) {
    if (labels[i]) continue;
    labels[i] = next;
    const opp = dirs.findIndex((d, j) => j !== i && !labels[j] && near(d, scale(dirs[i], -1), 1e-5));
    if (opp >= 0) labels[opp] = n + 1 - next;
    next++;
    while (labels.includes(next)) next++;
  }
  return labels;
}

/* ------------------------------------------------------------------ the corners of each die */

const normed = (vs) => vs.map((v) => unit(v));

function corners(kind) {
  if (kind === "d4") return normed([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]);
  if (kind === "d6") {
    const v = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z]);
    return normed(v);
  }
  if (kind === "d8") return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  if (kind === "d12") {
    const v = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) v.push([0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [b * PHI, 0, a / PHI]);
    return normed(v);
  }
  if (kind === "d20") {
    const v = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) v.push([0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]);
    return normed(v);
  }
  if (kind === "d10") return trapezohedron();
  throw new Error(`no such die: ${kind}`);
}

/**
 * The d10: two points on the axis and a ring of ten corners, alternately a little above and below. The points' height is
 * the one that makes each kite flat. The ring's corners are placed by the rotation through a tenth of a turn, built from
 * cos 36° = PHI / 2 and sin 36° = sqrt(1 - cos²), so no trigonometric function is called.
 */
function trapezohedron() {
  const c = PHI / 2;
  const s = Math.sqrt(1 - c * c);
  const ring = [];
  let x = 1;
  let z = 0;
  const off = 0.105;                                  // how far the ring's corners step up and down
  for (let k = 0; k < 10; k++) {
    ring.push([x, k % 2 ? -off : off, z]);
    [x, z] = [x * c - z * s, x * s + z * c];
  }
  // the kite (top, ring0, ring1, ring2) is flat when the top lies in the plane of ring0, ring1, ring2
  const nrm = cross(sub(ring[1], ring[0]), sub(ring[2], ring[0]));
  const h = dot(nrm, ring[0]) / nrm[1];               // the plane meets the axis (x = z = 0) at y = h
  const top = [0, Math.abs(h), 0];
  const verts = [top, [0, -Math.abs(h), 0], ...ring];
  const r = Math.max(...verts.map(length));
  return verts.map((v) => scale(v, 1 / r));
}

/* ------------------------------------------------------------------ the dice */

/** The die shapes, by the number of faces Foundry gives. */
export const SHAPES = Object.freeze(["d4", "d6", "d8", "d10", "d12", "d20"]);

/** What a shape is: corners, faces, features, labels and symmetries. Made once and kept. */
const made = new Map();
export function solid(kind) {
  if (made.has(kind)) return made.get(kind);
  const verts = corners(kind);
  const faces = hullFaces(verts);
  const byCorner = kind === "d4";
  const dirs = byCorner ? verts.map((v) => unit(v)) : faces.map((f) => f.normal);
  const n = dirs.length;
  const labels = byCorner ? [1, 2, 3, 4] : numberOpposites(dirs, n);
  const symmetries = symmetriesOf(verts);
  const s = Object.freeze({ kind, verts, faces, byCorner, dirs, labels, symmetries, faces_n: faces.length });
  made.set(kind, s);
  return s;
}

/** Which feature of a solid points most nearly along a direction given in the die's own frame (up, seen from the die). */
export function featureToward(s, dirInBody) {
  let best = 0;
  let bestDot = -Infinity;
  for (let i = 0; i < s.dirs.length; i++) {
    const d = dot(s.dirs[i], dirInBody);
    if (d > bestDot) { bestDot = d; best = i; }
  }
  return best;
}

/** The feature carrying a label. */
export const featureOf = (s, label) => s.labels.indexOf(label);

/**
 * The symmetry that carries the feature bearing `label` to where feature `landed` is (dice.md §4): drawn turned by it,
 * the die shows `label` where it showed `landed`. Returns a 3x3 matrix (row-major), or null for a label the die has not got.
 */
export function relabel(s, landed, label) {
  const want = featureOf(s, label);
  if (want < 0) return null;
  const target = s.dirs[landed];
  return s.symmetries.find((m) => near(apply(m, s.dirs[want]), target, 1e-5)) ?? null;
}
