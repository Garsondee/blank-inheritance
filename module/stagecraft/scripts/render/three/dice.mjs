/**
 * Dice drawn on the three.js stage (design/stagecraft/dice.md §7 to §9). The throw itself is worked out by
 * core/dice/throw.mjs; this only draws it: one instanced mesh per kind of die and look, so a throw of thirty d6s is one
 * draw call, a soft contact shadow under each die, the rise and the turn towards this screen's own camera, the roll's
 * result card round its risen dice (render/dice-results.mjs, HTML over the picture, placed here every frame), and the fade
 * as it goes.
 *
 * The faces are a texture drawn once per kind of die: black lacquer with brass numerals in the dice font, cut into the face
 * and the face's edges rounded over (a normal map, `drawRelief`), a thin band along the edges in the owner's colour
 * (painted per die through the instance colour, so it costs nothing), or, for a roll sent to the GM, pale glass (dice.md
 * §3), with or without its numbers.
 */

import * as THREE from "three";
import { solid, cross, dot, sub, unit, scale, SHAPES } from "../../core/dice/solids.mjs";
import { poseAt, placeResult } from "../../core/dice/throw.mjs";
import { riseAt } from "../../core/dice/reckoning.mjs";

export const DICE_FONT = "Stagecraft Dice";
const CELL = 256;
const CAP = 80;
/** Risen dice in a row stand this many dice apart, centre to centre: a d20's outline is up to 1.24 across, and they need room between. */
const ROW = 1.32;

/**
 * How long each part of the reveal takes, in seconds (dice.md §7). `queue`: no roll rises sooner than this after the last
 * roll still showing rose, so results are read one at a time. `away`: the fade as a roll goes (Ingram, 2026-11-29: "Instead
 * of the dice shrinking at the end let's make them fade out"). `read`: when a roll is waiting for room, the result that has
 * been up longest makes way once it has been up this long; `wait`: a roll that has waited this long takes the best place
 * there is, smaller.
 */
export const REVEAL = Object.freeze({ beat: 0.25, rise: 0.45, hold: 2.2, holdD20: 2.8, dropAfter: 0.6, away: 0.6, queue: 1.2, read: 1.6, wait: 6 });

/** The finishes a player can choose for their own screen (dice.md §12.1). The house set first. */
export const FINISHES = Object.freeze({
  house: { body: "#1a130e", sheen: "#4a3828", ink: ["#ffe9ae", "#d9a94f", "#9a6c28"], edge: "rgba(236, 200, 130, 0.5)" },
  red: { body: "#5a1210", sheen: "#8d2a20", ink: ["#fff0b8", "#e0b860", "#9a7228"], edge: "rgba(255, 210, 150, 0.25)" },
  ivory: { body: "#e9dfca", sheen: "#fff8e8", ink: ["#2a201a", "#1a1410", "#0c0907"], edge: "rgba(120, 95, 60, 0.35)", inkIsMetal: false },
  glass: { body: "#2a3034", sheen: "#56646c", ink: ["#f2f6f8", "#c5d0d6", "#8d9aa2"], edge: "rgba(220, 235, 245, 0.3)" }
});

/** The text a feature carries, by the style of the die: a plain die, a percentile's tens die, its units die. */
export function faceText(style, label) {
  if (style === "tens") return label === 1 ? "00" : `${label - 1}0`;
  if (style === "units") return String(label - 1);
  return String(label);
}

/* ------------------------------------------------------------------ the shape of each face, flattened */

/**
 * Each face of a solid laid flat in its own square of the atlas: its corners in the square (0..1, y down) and the face's
 * own right and up in the die's frame, so a number drawn upright in the square is upright on the face.
 */
function layoutOf(s) {
  const cols = Math.ceil(Math.sqrt(s.faces.length));
  const rows = Math.ceil(s.faces.length / cols);
  const apexOf = (f) => f.corners.reduce((best, k) => (Math.abs(s.verts[k][1]) > Math.abs(s.verts[best][1]) ? k : best), f.corners[0]);
  const faces = s.faces.map((f, i) => {
    const n = f.normal;
    let toward;
    if (f.corners.length === 4 && s.kind === "d6") toward = scale([...s.verts[f.corners[0]]].map((x, k) => x + s.verts[f.corners[1]][k]), 0.5);
    else if (s.kind === "d10") toward = s.verts[apexOf(f)];
    else toward = s.verts[f.corners[0]];
    let up = sub(toward, f.centre);
    up = unit(sub(up, scale(n, dot(up, n))));
    const right = cross(up, n);
    const pts = f.corners.map((k) => { const p = sub(s.verts[k], f.centre); return [dot(p, right), dot(p, up)]; });
    const r = Math.max(...pts.map(([x, y]) => Math.hypot(x, y)));
    const col = i % cols;
    const row = Math.floor(i / cols);
    const inCell = pts.map(([x, y]) => [0.5 + (x / r) * 0.46, 0.5 - (y / r) * 0.46]);
    // the inscribed circle, in the square's units: how big a number may be
    let inr = Infinity;
    for (let a = 0; a < inCell.length; a++) {
      const [x0, y0] = inCell[a];
      const [x1, y1] = inCell[(a + 1) % inCell.length];
      const len = Math.hypot(x1 - x0, y1 - y0);
      inr = Math.min(inr, Math.abs((x1 - x0) * (y0 - 0.5) - (x0 - 0.5) * (y1 - y0)) / len);
    }
    return { i, corners: f.corners, normal: n, right, up, inCell, col, row, inr, scale: r };
  });
  return { cols, rows, faces };
}

/* ------------------------------------------------------------------ the atlas */

function drawAtlas(s, layout, { style, finish, blank, font }) {
  const W = layout.cols * CELL;
  const H = layout.rows * CELL;
  const make = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  const colour = make();
  const glow = make();
  const metal = make();
  const band = make();
  const cx = colour.getContext("2d");
  const mx = metal.getContext("2d");
  const bx = band.getContext("2d");
  const gx = glow.getContext("2d");
  gx.fillStyle = "#000"; gx.fillRect(0, 0, W, H);
  mx.fillStyle = "#000"; mx.fillRect(0, 0, W, H);
  bx.fillStyle = "#000"; bx.fillRect(0, 0, W, H);
  cx.fillStyle = finish.body; cx.fillRect(0, 0, W, H);
  const inkMetal = finish.inkIsMetal !== false;
  const glyphs = [];

  for (const f of layout.faces) {
    const ox = f.col * CELL;
    const oy = f.row * CELL;
    const path = () => { const p = new Path2D(); f.inCell.forEach(([x, y], k) => (k ? p.lineTo(ox + x * CELL, oy + y * CELL) : p.moveTo(ox + x * CELL, oy + y * CELL))); p.closePath(); return p; };
    const poly = path();
    // the lacquer: a soft sheen across the face, and a fine bright line just inside the edge, like a rounded arris
    const g = cx.createRadialGradient(ox + CELL * 0.38, oy + CELL * 0.32, 0, ox + CELL * 0.5, oy + CELL * 0.5, CELL * 0.62);
    g.addColorStop(0, finish.sheen); g.addColorStop(1, finish.body);
    cx.fillStyle = g; cx.fill(poly);
    cx.strokeStyle = finish.edge; cx.lineWidth = CELL * 0.014; cx.stroke(poly);
    // the owner's band: a thin line along the edges, painted in their colour by the instance colour
    bx.save(); bx.clip(poly); bx.strokeStyle = "#fff"; bx.lineWidth = CELL * 0.06; bx.stroke(poly); bx.restore();
    if (blank) continue;
    const labels = s.byCorner ? f.corners.map((k) => ({ k, label: s.labels[k] })) : [{ k: null, label: s.labels[f.i] }];
    for (const { k, label } of labels) {
      const text = faceText(style, label);
      let x = ox + CELL / 2;
      let y = oy + CELL / 2;
      let rot = 0;
      let size = f.inr * CELL * (text.length > 1 ? 1.05 : 1.3);
      if (k !== null) {
        // a d4: each number near its corner, its top towards the corner
        const at = f.inCell[f.corners.indexOf(k)];
        const dx = at[0] - 0.5;
        const dy = at[1] - 0.5;
        x = ox + (0.5 + dx * 0.56) * CELL;
        y = oy + (0.5 + dy * 0.56) * CELL;
        rot = Math.atan2(dx, -dy);
        size = f.inr * CELL * 0.62;
      }
      const glyph = { text, x, y, rot, size, most: f.inr * CELL * 1.6 };
      glyphs.push(glyph);
      // the brass graded down the number's own ink, top to bottom; the cut it lies in is the relief's (drawRelief)
      const brass = (ctx, top, bottom) => {
        const ink = ctx.createLinearGradient(0, top, 0, bottom);
        ink.addColorStop(0, finish.ink[0]); ink.addColorStop(0.55, finish.ink[1]); ink.addColorStop(1, finish.ink[2]);
        return ink;
      };
      for (const [ctx, fill] of [[cx, brass], [mx, "#fff"], [gx, finish.ink[1]]]) {
        if (ctx === mx && !inkMetal) continue;
        drawNumber(ctx, glyph, font, fill);
      }
    }
  }
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return { colour: tex(colour, true), glow: tex(glow, true), metal: tex(metal, false), band: tex(band, false), relief: tex(drawRelief(layout, blank ? [] : glyphs, font), false), canvas: colour };
}

/**
 * A number on its face, centred by its own ink rather than by the font's em box (a digit sits off the em box's middle), and a
 * 6 or a 9 with a short, fine bar under it, the two balanced together about the face's middle. Ingram, 2026-11-29: "The 9 and
 * 6 are underlined but it's an ugly position on the dice ... balancing the number so it's in the middle whilst having a more
 * subtle underline". The bar was a long, heavy rule hung well below a centred digit.
 * `fill` is a colour, or (ctx, inkTop, inkBottom) => a fill.
 */
function drawNumber(ctx, { text, x, y, rot, size, most }, font, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  let px = Math.round(size);
  ctx.font = `700 ${px}px "${font}", "Shippori Mincho", serif`;
  const wide = ctx.measureText(text).width;
  if (wide > most) { px = Math.round((size * most) / wide); ctx.font = `700 ${px}px "${font}", "Shippori Mincho", serif`; }
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const m = ctx.measureText(text);
  const asc = m.actualBoundingBoxAscent;
  const desc = m.actualBoundingBoxDescent;
  const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const mark = text === "6" || text === "9";
  const bar = mark ? { h: Math.max(1.5, px * 0.05), gap: px * 0.08, w: inkW * 0.46 } : null;
  const tall = asc + desc + (bar ? bar.gap + bar.h : 0);
  const base = asc - tall / 2;
  ctx.fillStyle = typeof fill === "function" ? fill(ctx, base - asc, base + desc + (bar ? bar.gap + bar.h : 0)) : fill;
  ctx.fillText(text, -(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, base);
  if (bar) {
    ctx.beginPath();
    ctx.roundRect(-bar.w / 2, base + desc + bar.gap, bar.w, bar.h, bar.h / 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The faces' relief, as a normal map (Ingram, 2026-11-29: "just to make them look a little bit more 3D, normal mapping
 * perhaps on the fonts to dimple them inwards"): every number cut into its face, with soft walls, and every face's edges
 * rounded over, so the stage's lights catch a die's edges as they catch a real one's. Drawn at half the atlas's size, which is
 * plenty for a die on screen, from a height worked out for each texel and turned into a slope.
 */
export const RELIEF = Object.freeze({ scale: 0.5, bevel: 0.038, lift: 0.62, depth: 2.4, blur: 1.2, strength: 1.3 });

function drawRelief(layout, glyphs, font) {
  const k = RELIEF.scale;
  const cellPx = CELL * k;
  const W = Math.round(layout.cols * cellPx);
  const H = Math.round(layout.rows * cellPx);
  const make = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  // the numbers' cut: their shapes, blurred a little so the cut has sloping walls, not cliffs
  const mask = make();
  const mctx = mask.getContext("2d");
  mctx.scale(k, k);
  for (const g of glyphs) drawNumber(mctx, g, font, "#fff");
  const soft = make();
  const sctx = soft.getContext("2d", { willReadFrequently: true });
  sctx.filter = `blur(${RELIEF.blur}px)`;
  sctx.drawImage(mask, 0, 0);
  const cut = sctx.getImageData(0, 0, W, H).data;
  // each texel's height: the face, rounded over within `bevel` of its edges, less its numbers' cut; nothing off the faces
  const h = new Float32Array(W * H);
  const inside = new Uint8Array(W * H);
  const bevel = RELIEF.bevel * cellPx;
  const top = bevel * RELIEF.lift;
  for (const f of layout.faces) {
    const ox = f.col * cellPx;
    const oy = f.row * cellPx;
    const poly = f.inCell.map(([x, y]) => [ox + x * cellPx, oy + y * cellPx]);
    let area = 0;
    for (let a = 0; a < poly.length; a++) { const p = poly[a]; const q = poly[(a + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; }
    const turn = Math.sign(area) || 1;
    const edges = poly.map((p, a) => {
      const q = poly[(a + 1) % poly.length];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return { x: p[0], y: p[1], dx: (q[0] - p[0]) / len, dy: (q[1] - p[1]) / len };
    });
    for (let y = Math.max(0, Math.floor(oy)); y < Math.min(H, Math.ceil(oy + cellPx)); y++) {
      for (let x = Math.max(0, Math.floor(ox)); x < Math.min(W, Math.ceil(ox + cellPx)); x++) {
        let d = Infinity;
        for (const e of edges) d = Math.min(d, turn * (e.dx * (y + 0.5 - e.y) - e.dy * (x + 0.5 - e.x)));
        if (d <= 0) continue;
        const i = y * W + x;
        inside[i] = 1;
        const u = Math.min(1, d / bevel);
        h[i] = top * Math.sqrt(1 - (1 - u) * (1 - u)) - (cut[i * 4 + 3] / 255) * RELIEF.depth;
      }
    }
  }
  // the slope of that height, as a tangent-space normal (x along the face's right, y along its up: up the canvas)
  const out = make();
  const octx = out.getContext("2d");
  const img = octx.createImageData(W, H);
  const px = img.data;
  const at = (x, y) => h[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let nx = 0;
      let ny = 0;
      let nz = 1;
      if (inside[i]) {
        const gx = (at(x + 1, y) - at(x - 1, y)) / 2;
        const gy = (at(x, y + 1) - at(x, y - 1)) / 2;
        nx = -gx * RELIEF.strength;
        ny = gy * RELIEF.strength;
        const len = Math.hypot(nx, ny, 1);
        nx /= len; ny /= len; nz = 1 / len;
      }
      px[i * 4] = Math.round((nx * 0.5 + 0.5) * 255);
      px[i * 4 + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      px[i * 4 + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      px[i * 4 + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  return out;
}

/** The ethereal look's light: the numbers glowing faintly where they may be read, the glass a little lit everywhere. */
function drawGlow(s, layout, { style, blank, font }) {
  const W = layout.cols * CELL;
  const H = layout.rows * CELL;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#3a4450"; x.fillRect(0, 0, W, H);
  for (const f of layout.faces) {
    const ox = f.col * CELL;
    const oy = f.row * CELL;
    x.strokeStyle = "#9fb4c8"; x.lineWidth = CELL * 0.02;
    x.beginPath(); f.inCell.forEach(([px, py], k) => (k ? x.lineTo(ox + px * CELL, oy + py * CELL) : x.moveTo(ox + px * CELL, oy + py * CELL))); x.closePath(); x.stroke();
    if (blank || s.byCorner) continue;
    const text = faceText(style, s.labels[f.i]);
    x.font = `700 ${Math.round(f.inr * CELL * (text.length > 1 ? 1.05 : 1.3))}px "${font}", serif`;
    x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#ffffff";
    x.fillText(text, ox + CELL / 2, oy + CELL / 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------------ the geometry */

function geometryOf(s, layout, size) {
  const R = size * 0.62;
  const pos = [];
  const nrm = [];
  const uv = [];
  const W = layout.cols;
  const H = layout.rows;
  for (const f of layout.faces) {
    const vs = f.corners.map((k) => scale(s.verts[k], R));
    const uvs = f.inCell.map(([x, y]) => [(f.col + x) / W, 1 - (f.row + y) / H]);
    for (let k = 1; k < vs.length - 1; k++) {
      for (const idx of [0, k, k + 1]) {
        pos.push(...vs[idx]); nrm.push(...f.normal); uv.push(...uvs[idx]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeBoundingSphere();
  return g;
}

/**
 * A die's material, taught two things three.js does not do by itself: the owner's band, mixed into the lacquer through the
 * instance colour where the band texture says so; and, for the dice going away, each die's own opacity, from an instance
 * attribute (one mesh holds the dice of many rolls, each fading at its own time).
 */
function patched(material, { band = null, fading = false } = {}) {
  material.onBeforeCompile = (sh) => {
    if (band) {
      sh.uniforms.bandMap = { value: band };
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D bandMap;")
        .replace("#include <color_fragment>", "#ifdef USE_COLOR\n  diffuseColor.rgb = mix( diffuseColor.rgb, vColor.rgb, texture2D( bandMap, vMapUv ).r );\n#endif");
    }
    if (fading) {
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float instanceOpacity;\nvarying float vInstanceOpacity;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvInstanceOpacity = instanceOpacity;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vInstanceOpacity;")
        .replace("#include <alphatest_fragment>", "diffuseColor.a *= vInstanceOpacity;\n#include <alphatest_fragment>");
    }
  };
  material.customProgramCacheKey = () => `stagecraft-dice${band ? "-band" : ""}${fading ? "-fading" : ""}`;
  return material;
}

/** A soft round shade, dark in the middle and gone at its edge: the pool a risen result stands in. */
function shadeTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.55, "rgba(0,0,0,0.92)"); g.addColorStop(0.8, "rgba(0,0,0,0.42)"); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function shadowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(0.5, "rgba(0,0,0,0.25)"); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ------------------------------------------------------------------ the layer */

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpQ2 = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpV = new THREE.Vector3();
const basisB = new THREE.Matrix4();
const basisW = new THREE.Matrix4();

export class DiceLayer {
  /**
   * @param o.scene, o.camera  the stage's own
   * @param o.size             a die across, px (dice.md §6)
   * @param o.finish           a key of FINISHES
   * @param o.font             the numerals' font family
   * @param o.results          the result cards' layer over the picture (render/dice-results.mjs), or null for none
   * @param o.onEvent          ({ type: "hit" | "look" | "up" | "gone", roll, ... }) => void
   */
  constructor({ scene, camera, size = 56, finish = "house", font = DICE_FONT, results = null, onEvent = () => {} }) {
    Object.assign(this, { scene, camera, size, finish, font, results, onEvent });
    this.group = new THREE.Group();
    this.group.name = "stagecraft-dice";
    scene.add(this.group);
    this.meshes = new Map();          // key -> { mesh, s, layout, n, fading }: fading, the same dice see-through, for the dice going
    this.rolls = [];
    this.shadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }), CAP);
    // transparent things are drawn in renderOrder after the world's painted floor and backdrop (2 and 3, world.mjs): before
    // that, the painting was laid over them and they never showed (found on the bench, 2026-11-21)
    this.shadow.renderOrder = 4;
    this.shadow.frustumCulled = false;
    this.shadow.count = 0;
    this.group.add(this.shadow);
    // the shade a risen result stands in, one for each (made as they come)
    this.shadeMap = shadeTexture();
  }

  #mesh(shape, style, look, read) {
    const key = `${shape}|${style}|${look}|${read ? "n" : "b"}|${this.finish}`;
    let m = this.meshes.get(key);
    if (m) return m;
    const s = solid(shape);
    const layout = layoutOf(s);
    const geometry = geometryOf(s, layout, this.size);
    const ethereal = look === "ethereal";
    const atlas = ethereal ? null : drawAtlas(s, layout, { style, finish: FINISHES[this.finish] ?? FINISHES.house, blank: !read, font: this.font });
    const glow = ethereal ? drawGlow(s, layout, { style, blank: !read, font: this.font }) : null;
    const material = (fading) => ethereal
      ? patched(new THREE.MeshStandardMaterial({
        color: "#e6f2ff", emissive: "#d8ecff", emissiveMap: glow, emissiveIntensity: 1.1,
        roughness: 0.06, metalness: 0, transparent: true, opacity: 0.62, depthWrite: false
      }), { fading })
      : patched(new THREE.MeshPhysicalMaterial({
        map: atlas.colour, metalnessMap: atlas.metal, metalness: 0.7, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12,
        // the relief: numbers cut in, edges rounded over, under the lacquer and in it
        normalMap: atlas.relief, clearcoatNormalMap: atlas.relief,
        emissive: "#ffffff", emissiveMap: atlas.glow, emissiveIntensity: 1.0,
        transparent: fading
      }), { band: atlas.band, fading });
    const instanced = (geo, mat) => {
      const mesh = new THREE.InstancedMesh(geo, mat, CAP);
      mesh.setColorAt(0, new THREE.Color("#14100c"));              // makes the instance colour exist before the first compile
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      this.group.add(mesh);
      return mesh;
    };
    const mesh = instanced(geometry, material(false));
    mesh.renderOrder = ethereal ? 10 : 0;
    // the same dice going away, each by its own opacity: drawn after the stage's other see-through things, as they are in front
    // of them all, risen at the front (the solid dice above stay opaque, as they always were)
    const fadeGeometry = geometry.clone();
    const opacity = new THREE.InstancedBufferAttribute(new Float32Array(CAP).fill(1), 1);
    opacity.setUsage(THREE.DynamicDrawUsage);
    fadeGeometry.setAttribute("instanceOpacity", opacity);
    const fadeMesh = instanced(fadeGeometry, material(true));
    fadeMesh.renderOrder = 44;
    m = { mesh, s, layout, n: 0, fading: { mesh: fadeMesh, opacity, n: 0 } };
    this.meshes.set(key, m);
    return m;
  }

  /**
   * Build the dice a table throws most (every shape, read, in the solid and the GM's ethereal look, and their fading twins)
   * before any is thrown, so their shaders can be compiled while the stage is idle. Built at the first throw instead, they were
   * compiled in the very frame the dice appeared, and on a graphics card the cards flickered for a few frames (Ingram,
   * 2026-11-29: "as soon as the dice appear and are only a few frames"). Returns the group to compile.
   */
  warm() {
    for (const shape of SHAPES) for (const look of ["solid", "ethereal"]) this.#mesh(shape, "plain", look, true);
    return this.group;
  }

  /**
   * A roll to show. `plan` is core/dice/throw.mjs#planThrow's; `t0` the shared clock's seconds when the throw starts;
   * `dice[i]` says, for plan.dice[i]: `{ style, look: "solid" | "ethereal", read, kept, band: "#rrggbb" | null }`; `card`
   * is its result card's reckoning (core/dice/reckoning.mjs#reckoningOf), or null for none.
   */
  add({ id, plan, t0, dice, total = null, card = null, front = null, spanX = null }) {
    this.rolls = this.rolls.filter((r) => r.id !== id);
    const hasD20 = plan.dice.some((d) => d.shape === "d20");
    // results come one at a time: a roll rises once its dice have settled and lain a beat, and not until the last roll still
    // showing has been up a moment (Ingram, 2026-11-29: "a system for revealing results in a queue")
    const showing = this.rolls.filter((r) => r.end >= 0).map((r) => r.t0 + r.rise);
    const rise = riseAt(t0 + plan.settle + REVEAL.beat, showing, REVEAL.queue) - t0;
    const hold = hasD20 ? REVEAL.holdD20 : REVEAL.hold;
    const roll = {
      id, plan, t0, dice, total, card, front, spanX, hold,
      rise, upAt: rise + REVEAL.rise, awayAt: rise + REVEAL.rise + hold,
      hitsDone: plan.dice.map(() => 0), told: new Set()
    };
    roll.end = roll.awayAt + REVEAL.away;
    if (card && this.results) {
      this.results.add(id, card);
      // a pool of shade behind the risen result, so it stands clear of the cast behind it (Ingram, 2026-11-29: "Check for
      // breathing space around things"): just behind the dice, so the dice stay bright and the stage behind them dims
      roll.shade = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.shadeMap, color: 0x000000, transparent: true, depthWrite: false, opacity: 0 }));
      roll.shade.renderOrder = 6;
      roll.shade.visible = false;
      this.group.add(roll.shade);
    }
    this.rolls.push(roll);
    this.#schedule(roll);
    // too many dice on the stage: the oldest go early
    let live = this.rolls.reduce((n, r) => n + r.plan.dice.length, 0);
    for (const r of this.rolls) { if (live <= CAP) break; if (r !== roll) { live -= r.plan.dice.length; r.end = -1; } }
    this.onEvent({ type: "look", roll: id, at: aimOfPlan(plan) });
    return roll;
  }

  /**
   * How a roll's result is sized on this screen's view, and where its middle is: worked out when the roll is scheduled, and
   * again as it is drawn (the view may move).
   */
  #measure(r) {
    const cam = this.camera;
    const P = r.plan;
    // the risen row: centred over the kept dice, across this screen's view
    const kept = P.dice.filter((d, i) => r.dice[i]?.kept !== false);
    const restOf = (d) => { const o = d.rest * 7; return [d.path[o], d.path[o + 1], d.path[o + 2]]; };
    const centre = kept.reduce((c, d) => { const p = restOf(d); return [c[0] + p[0] / kept.length, 0, c[2] + p[2] / kept.length]; }, [0, 0, 0]);
    // a few dice rise large in one row; many rise smaller, in rows of ten stacked upwards (dice.md §7, §9)
    const n = kept.length;
    const perRow = Math.max(1, Math.min(n, 10));
    const rows = Math.max(1, Math.ceil(n / perRow));
    // the numbers are read at the front of the stage, whatever depth the dice came to rest at (dice.md §7)
    // in front of the cast, and never at the very edge of the stage
    // (and since 2026-11-21, a little in front of the floor's edge, so nobody standing at the front covers them; the party's
    // rack, nearer still, stands at the sides, which spanX keeps them clear of)
    if (Number.isFinite(r.front)) centre[2] = Math.max(centre[2], r.front + this.size * 4);
    // risen, a die is a share of the screen's height whatever the scene's camera (found in Foundry, 2026-11-21: a deep room's
    // far camera drew a die risen to a fixed size about 80 pixels high, too small to read): a few large, many smaller
    // (a little smaller since 2026-11-29: each risen roll now has its card round it, a sum several dice wide)
    const perUnit = Math.abs(tmpA.set(centre[0], this.size * 3 + 100, centre[2]).project(cam).y - tmpB.set(centre[0], this.size * 3, centre[2]).project(cam).y) / 200;
    const want = n <= 6 ? 0.105 : n <= 12 ? 0.08 : 0.055;
    const spanW = Number.isFinite(r.spanX?.[0]) ? r.spanX[1] - r.spanX[0] : Infinity;
    const fitted = Math.max(1.35, Math.min(perUnit > 0 ? want / (perUnit * this.size) : 2.1, 7, spanW / (perRow * this.size * ROW)));
    // the result card's room, in risen dice: beside them (the modifiers and the total) and under them (the verdict and the name)
    const room = r.card && this.results ? this.results.room(r.id) : null;
    const dieAt = (g) => this.size * g * 1.2;                                         // a risen d20's outline, end to end
    const rowAt = (g) => (perRow - 1) * this.size * ROW * g + dieAt(g);              // its row of dice, end to end
    const cardAt = (g) => dieAt(g) * 0.9;                                             // the card's own scale
    const sumAt = (g) => rowAt(g) + (room ? (0.16 + room.beside) * cardAt(g) : 0);    // the dice and the rest of the sum
    const widthAt = (g) => Math.max(sumAt(g), room ? room.under * cardAt(g) : 0);
    // high enough that the card's verdict and name fit under the dice, above the front of the stage
    const baseOf = (g) => Math.max(this.size * 3.2, this.size * g * 0.75 + this.size, room ? dieAt(g) * 2 : 0);
    // a tier: one result's dice, its card under them, and room to breathe before the next tier up
    const tierOf = (g) => dieAt(g) * (room ? 2.9 : 1.5) + (rows - 1) * this.size * ROW * g;
    // across the middle of this screen's own view, which the party's rack at the sides leaves clear (found in Foundry,
    // 2026-11-21: risen over where they had come to rest, on a player's wide view they stood behind the rack's cards)
    const rowY0 = baseOf(fitted);
    const n0 = tmpA.set(0, rowY0, centre[2]).project(cam).x;
    const n1 = tmpB.set(100, rowY0, centre[2]).project(cam).x;
    const mid = Math.abs(n1 - n0) > 1e-6 ? (-n0 * 100) / (n1 - n0) : centre[0];
    const span = Number.isFinite(r.spanX?.[0]) ? r.spanX : null;
    return { n, perRow, rows, centre, perUnit, fitted, room, dieAt, rowAt, cardAt, sumAt, widthAt, baseOf, tierOf, mid, span };
  }

  /**
   * When a roll's result rises and where it stands, decided once, as it comes (Ingram, 2026-11-29: "they completely overlap
   * each other in the dice and the result space"; "a system for revealing results in a queue"). It stands beside the results
   * still showing, or a tier above them while the view has room (core/dice/throw.mjs#placeResult), always at full size. When
   * there is no room, the result that has been up longest goes once it has been read, and this one rises as it fades: its
   * dice wait on the floor meanwhile. Worked out from the shared clock, never frame by frame, so it is the same at any speed
   * (found in the rig, 2026-11-29: decided as frames came, a slow screen squeezed a roll in small); only a roll kept waiting
   * longer than REVEAL.wait takes the best place there is, smaller.
   */
  #schedule(r) {
    const m = this.#measure(r);
    const w = m.widthAt(m.fitted);
    const gapW = m.dieAt(m.fitted) * 0.45;
    const top = m.baseOf(m.fitted) + (m.rows - 1) * this.size * ROW * m.fitted + m.dieAt(m.fitted) / 2;
    const above = m.perUnit > 0 ? (0.9 - tmpA.set(m.mid, top, m.centre[2]).project(this.camera).y) / (2 * m.perUnit) : 0;
    const tiers = Math.min(3, 1 + Math.max(0, Math.floor(above / m.tierOf(m.fitted))));
    const others = this.rolls.filter((x) => x !== r && x.place && x.end >= 0);
    const ready = r.t0 + r.rise;
    let at = r.t0 + r.rise;
    const takenAt = (T) => others.filter((x) => x.t0 + x.end > T).map((x) => ({ x: m.mid + x.place.dx, w: x.place.w, tier: x.place.tier }));
    let spot = null;
    for (let tries = 0; tries < 12 && !spot; tries++) {
      spot = placeResult(w, takenAt(at), m.mid, m.span, gapW, tiers, { shrink: false });
      if (spot) break;
      const still = others.filter((x) => x.t0 + x.end > at);
      if (!still.length || at - ready > REVEAL.wait) break;
      // the result up longest makes way, once read; this one rises as it goes
      const oldest = still.reduce((a, b) => (a.t0 + a.upAt <= b.t0 + b.upAt ? a : b));
      const away = Math.max(oldest.t0 + oldest.upAt + REVEAL.read, at);
      if (away < oldest.t0 + oldest.awayAt) { oldest.awayAt = away - oldest.t0; oldest.end = oldest.awayAt + REVEAL.away; }
      at = Math.max(at, oldest.t0 + oldest.end);
    }
    spot ??= placeResult(w, takenAt(at), m.mid, m.span, gapW, tiers);
    r.rise = at - r.t0;
    r.upAt = r.rise + REVEAL.rise;
    r.awayAt = r.upAt + r.hold;
    r.end = r.awayAt + REVEAL.away;
    r.place = { dx: spot.x - m.mid, k: spot.k, tier: spot.tier, lift: spot.tier * m.tierOf(m.fitted), w: m.widthAt(Math.max(1.35, m.fitted * spot.k)) };
  }

  /** Is anything moving? (The stage draws at full speed while it is: core/pace.mjs.) */
  get busy() { return this.rolls.length > 0; }

  /** Draw the dice as they are at `now` (seconds on the shared clock), and place each roll's result card round them. */
  update(now) {
    for (const m of this.meshes.values()) { m.n = 0; m.fading.n = 0; }
    let shadows = 0;
    const cam = this.camera;
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion).setY(0).normalize();
    this.results?.begin();
    this.rolls = this.rolls.filter((r) => {
      const keep = r.end >= 0 && now - r.t0 < r.end;
      if (!keep) { this.results?.remove(r.id); this.#dropShade(r); this.onEvent({ type: "gone", roll: r.id }); }
      return keep;
    });
    for (const r of this.rolls) {
      const t = now - r.t0;
      if (t < 0) continue;
      const P = r.plan;
      const S = P.size / this.size;
      const M = this.#measure(r);
      const { n, perRow, rows, centre } = M;
      const grow = Math.max(1.35, M.fitted * (r.place?.k ?? 1));
      const gap = this.size * ROW * grow;
      const die = M.dieAt(grow);
      const rowY = M.baseOf(grow) + (r.place?.lift ?? 0);
      centre[0] = M.mid + (r.place?.dx ?? 0);
      if (M.span) { const hw = M.widthAt(grow) / 2; centre[0] = Math.min(M.span[1] - hw, Math.max(M.span[0] + hw, centre[0])); }
      // the place's middle is the whole sum's middle: the dice stand at its left, the rest of the sum beside them
      const rowX = centre[0] - M.sumAt(grow) / 2 + M.rowAt(grow) / 2;
      // going: the dice fade where they stand, drifting up a little (Ingram, 2026-11-29: "Instead of the dice shrinking at the
      // end let's make them fade out"), and the card with them
      const fade = t > r.awayAt ? 1 - ease((t - r.awayAt) / REVEAL.away) : 1;
      const drift = (1 - fade) * die * 0.14;
      const outline = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      let slot = 0;
      for (let i = 0; i < P.dice.length; i++) {
        const d = P.dice[i];
        const info = r.dice[i] ?? {};
        const m = this.#mesh(d.shape, info.style ?? "plain", info.look ?? "solid", info.read !== false);
        const into = fade < 1 ? m.fading : m;
        if (into.n >= CAP) continue;
        // strikes on the cards, told once each as the throw passes them
        while (r.hitsDone[i] < d.hits.length && d.hits[r.hitsDone[i]].step / P.hz <= t) {
          const h = d.hits[r.hitsDone[i]++];
          this.onEvent({ type: "hit", roll: r.id, card: h.card, speed: h.speed, dir: h.dir });
        }
        const flight = poseAt(d, P.hz, Math.min(t, d.rest / P.hz));
        tmpP.set(flight.p[0], flight.p[1], flight.p[2]);
        tmpQ.set(flight.q[0], flight.q[1], flight.q[2], flight.q[3]);
        let k = 1;
        let lift = 0;
        if (t > r.rise) {
          const isKept = info.kept !== false;
          const mySlot = isKept ? slot++ : null;
          const target = isKept
            ? new THREE.Vector3(rowX, rowY + Math.floor(mySlot / perRow) * gap + drift, centre[2]).addScaledVector(right, ((mySlot % perRow) - (Math.min(perRow, n - Math.floor(mySlot / perRow) * perRow) - 1) / 2) * gap)
            : new THREE.Vector3(flight.p[0], rowY * 0.7, flight.p[2]);
          let u = ease((t - r.rise) / REVEAL.rise);
          if (!isKept) u *= 1 - ease((t - r.upAt - REVEAL.dropAfter) / REVEAL.rise);
          const face = this.#facing(m, d, tmpP.clone().lerp(target, u), cam, camUp);
          tmpQ2.copy(tmpQ).slerp(face, u);
          tmpQ.copy(tmpQ2);
          tmpP.lerp(target, u);
          k = 1 + (grow - 1) * u * (isKept ? 1 : 0.4);
          lift = tmpP.y;
          // where this die's corners fall on screen, for the card round the risen row
          if (isKept) {
            const R = this.size * 0.62 * k * S;
            for (const v of m.s.verts) {
              tmpV.set(v[0] * R, v[1] * R, v[2] * R).applyQuaternion(tmpQ).add(tmpP).project(cam);
              outline.x0 = Math.min(outline.x0, tmpV.x); outline.x1 = Math.max(outline.x1, tmpV.x);
              outline.y0 = Math.min(outline.y0, tmpV.y); outline.y1 = Math.max(outline.y1, tmpV.y);
            }
          }
        }
        tmpS.setScalar(k * S);
        tmpM.compose(tmpP, tmpQ, tmpS);
        into.mesh.setMatrixAt(into.n, tmpM);
        // the lacquer takes the owner's band through it; the glass of an ethereal die must stay white, or it is multiplied to black
        into.mesh.setColorAt(into.n, new THREE.Color(info.look === "ethereal" ? "#ffffff" : info.band ?? FINISHES[this.finish]?.body ?? "#14100c"));
        if (into !== m) into.opacity.setX(into.n, fade);
        into.n++;
        if (shadows < CAP) {
          const h = Math.max(0, (lift || flight.p[1]) - this.size * 0.3);
          const w = this.size * 1.5 * (1 + h / 260) * k * fade;
          tmpM.compose(tmpS.set(flight.p[0], 0.8, flight.p[2]), tmpQ2.identity(), new THREE.Vector3(w, 1, w));
          if (t > r.rise) tmpM.setPosition(tmpP.x, 0.8, tmpP.z);
          this.shadow.setMatrixAt(shadows++, tmpM);
        }
      }
      // the card round the risen dice: fitted to where their corners truly fall on screen (a die's size guessed from the
      // dice's spec sat a d20's lowest point on its own ribbon), its type sized by a d20's outline, whatever dice rose
      if (r.shade) {
        const shown = t > r.rise;
        r.shade.visible = shown;
        if (shown) {
          // over the dice and their card, and a margin round them: as wide as the result and half again, as tall as its dice
          // and the verdict and name under them
          const tall = die * 2.6 + (rows - 1) * gap;
          r.shade.position.set(centre[0], rowY + (rows - 1) * gap / 2 - die * 0.55 + drift, centre[2] - this.size * 2);
          r.shade.scale.set(M.widthAt(grow) * 1.45, tall * 1.35, 1);
          r.shade.material.opacity = 0.6 * ease((t - r.rise) / REVEAL.rise) * fade;
        }
      }
      if (M.room && t > r.rise && Number.isFinite(outline.x0)) {
        const card = M.cardAt(grow);
        const dieNdc = Math.abs(tmpB.set(rowX, rowY + card / 2, centre[2]).project(cam).y - tmpA.set(rowX, rowY - card / 2, centre[2]).project(cam).y);
        this.results.place(r.id, { ...outline, die: dieNdc, up: t > r.upAt, fade });
      }
      if (t > r.upAt && !r.told.has("up")) { r.told.add("up"); this.onEvent({ type: "up", roll: r.id }); }
    }
    for (const m of this.meshes.values()) {
      for (const x of [m, m.fading]) {
        x.mesh.count = x.n;
        x.mesh.instanceMatrix.needsUpdate = true;
        if (x.mesh.instanceColor) x.mesh.instanceColor.needsUpdate = true;
      }
      if (m.fading.n) m.fading.opacity.needsUpdate = true;
    }
    this.shadow.count = shadows;
    this.shadow.instanceMatrix.needsUpdate = true;
    return this.busy;
  }

  #dropShade(r) {
    if (!r.shade) return;
    this.group.remove(r.shade);
    r.shade.material.dispose();
    r.shade = null;
  }

  /** The turn that shows the die's number to this screen's camera, the number upright (dice.md §7). */
  #facing(m, d, at, cam, camUp) {
    const s = m.s;
    const want = s.labels.indexOf(d.label);
    let show;
    let up;
    if (s.byCorner) {
      const f = m.layout.faces.find((x) => x.corners.includes(want));
      show = f.normal;
      up = unit(sub(sub(s.verts[want], scale(f.normal, dot(s.verts[want], f.normal))), [0, 0, 0]));
    } else {
      const f = m.layout.faces[want];
      show = f.normal;
      up = f.up;
    }
    const c = new THREE.Vector3().subVectors(cam.position, at).normalize();
    const u = camUp.clone().addScaledVector(c, -camUp.dot(c)).normalize();
    const b1 = new THREE.Vector3(...show);
    const b2 = new THREE.Vector3(...up);
    basisB.makeBasis(b1, b2, new THREE.Vector3().crossVectors(b1, b2));
    basisW.makeBasis(c, u, new THREE.Vector3().crossVectors(c, u));
    const qb = new THREE.Quaternion().setFromRotationMatrix(basisB);
    const qw = new THREE.Quaternion().setFromRotationMatrix(basisW);
    return qw.multiply(qb.invert());
  }

  /** The atlas of a kind of die, for the bench's pictures. */
  atlasOf(shape, style = "plain") { return this.#mesh(shape, style, "solid", true).mesh.material.map?.image ?? null; }

  dispose() {
    for (const m of this.meshes.values()) {
      const mat = m.mesh.material;
      for (const tex of [mat.map, mat.metalnessMap, mat.emissiveMap, mat.normalMap]) tex?.dispose();
      for (const x of [m.mesh, m.fading.mesh]) { x.geometry.dispose(); x.material.dispose(); }
    }
    this.shadow.geometry.dispose(); this.shadow.material.map.dispose(); this.shadow.material.dispose();
    for (const r of this.rolls) { this.results?.remove(r.id); this.#dropShade(r); }
    this.shadeMap.dispose();
    this.scene.remove(this.group);
    this.meshes.clear();
    this.rolls = [];
  }
}

function aimOfPlan(plan) {
  let X = 0;
  let Z = 0;
  for (const d of plan.dice) { const o = d.rest * 7; X += d.path[o] / plan.dice.length; Z += d.path[o + 2] / plan.dice.length; }
  return { X, Z };
}
