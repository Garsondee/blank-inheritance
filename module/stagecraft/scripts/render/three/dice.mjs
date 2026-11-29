/**
 * Dice drawn on the three.js stage (design/stagecraft/dice.md §7 to §9). The throw itself is worked out by
 * core/dice/throw.mjs; this only draws it: one instanced mesh per kind of die and look, so a throw of thirty d6s is one
 * draw call, a soft contact shadow under each die, the rise and the turn towards this screen's own camera, and a plate
 * with Foundry's total.
 *
 * The faces are a texture drawn once per kind of die: black lacquer with brass numerals in the dice font, a thin band along
 * the edges in the owner's colour (painted per die through the instance colour, so it costs nothing), or, for a roll sent
 * to the GM, pale glass (dice.md §3), with or without its numbers.
 */

import * as THREE from "three";
import { solid, cross, dot, sub, unit, scale, SHAPES } from "../../core/dice/solids.mjs";
import { poseAt, placeRow } from "../../core/dice/throw.mjs";
import { plateRows } from "../../core/dice/read.mjs";

export const DICE_FONT = "Stagecraft Dice";
const CELL = 256;
const CAP = 80;

/** How long each part of the reveal takes, in seconds (dice.md §7). */
export const REVEAL = Object.freeze({ beat: 0.25, rise: 0.45, hold: 2.2, holdD20: 2.8, dropAfter: 0.6, away: 0.4 });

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
      for (const [ctx, fill] of [[cx, null], [mx, "#fff"], [gx, finish.ink[1]]]) {
        if (ctx === mx && !inkMetal) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.font = `700 ${Math.round(size)}px "${font}", "Shippori Mincho", serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const wide = ctx.measureText(text).width;
        const most = f.inr * CELL * 1.6;
        if (wide > most) { ctx.font = `700 ${Math.round((size * most) / wide)}px "${font}", "Shippori Mincho", serif`; }
        const dy = size * 0.04;
        if (fill) ctx.fillStyle = fill;
        else {
          // cut into the lacquer: a dark shadow, then the brass graded top to bottom
          ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillText(text, 1.5, dy + 2);
          const ink = ctx.createLinearGradient(0, -size / 2, 0, size / 2);
          ink.addColorStop(0, finish.ink[0]); ink.addColorStop(0.55, finish.ink[1]); ink.addColorStop(1, finish.ink[2]);
          ctx.fillStyle = ink;
        }
        ctx.fillText(text, 0, dy);
        if (text === "6" || text === "9") {
          const w = ctx.measureText(text).width;
          ctx.fillRect(-w * 0.42, size * 0.42, w * 0.84, Math.max(2, size * 0.07));
        }
        ctx.restore();
      }
    }
  }
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return { colour: tex(colour, true), glow: tex(glow, true), metal: tex(metal, false), band: tex(band, false), canvas: colour };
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

/** The owner's band mixes into the lacquer through the instance colour, only where the band texture says so. */
function withBand(material, band) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.bandMap = { value: band };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D bandMap;")
      .replace("#include <color_fragment>", "#ifdef USE_COLOR\n  diffuseColor.rgb = mix( diffuseColor.rgb, vColor.rgb, texture2D( bandMap, vMapUv ).r );\n#endif");
  };
  material.customProgramCacheKey = () => "stagecraft-dice-band";
  return material;
}

function shadowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(0.5, "rgba(0,0,0,0.25)"); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** The colour each degree of success is written in: critical success gold, success green, failure amber, critical failure red. */
const DEGREE_INK = Object.freeze({ "Critical Success": "#ffd76a", Success: "#a6e886", Failure: "#efa864", "Critical Failure": "#ff7a6b" });

/**
 * The total's plate: the total large, and under it how it was reached (`lines.sum`) and what it was against, with its degree
 * of success in that degree's colour (`lines.against`). Ingram, 2026-11-29: "the more information about how we reached the
 * end result of the roll the better".
 */
function plateTexture(text, lines = null) {
  // the lines first, to know how tall the plate is: broken onto more lines rather than shrunk under the floor (read.mjs)
  const probe = document.createElement("canvas").getContext("2d");
  const rows = plateRows(lines ?? {}, (str, px, weight) => { probe.font = `${weight} ${px}px "Signika", sans-serif`; return probe.measureText(str).width; });
  const heights = rows.map((row) => Math.round(row.px * 1.42));
  const c = document.createElement("canvas"); c.width = 320; c.height = 128 + heights.reduce((a, b) => a + b, 0);
  const x = c.getContext("2d");
  const r = 22;
  x.beginPath(); x.roundRect(6, 10, 308, c.height - 20, r);
  const g = x.createLinearGradient(0, 10, 0, 118); g.addColorStop(0, "#1d1610"); g.addColorStop(1, "#0d0906");
  x.fillStyle = g; x.fill();
  x.lineWidth = 4; x.strokeStyle = "#c99a45"; x.stroke();
  x.font = `700 76px "${DICE_FONT}", serif`; x.textAlign = "center"; x.textBaseline = "middle";
  const ink = x.createLinearGradient(0, 30, 0, 100); ink.addColorStop(0, "#fbe3a0"); ink.addColorStop(1, "#b8862f");
  x.fillStyle = ink; x.fillText(text, 160, 68);
  // each row centred, its parts side by side: the degree of success in its own colour
  x.textAlign = "left";
  let top = 128;
  rows.forEach((row, i) => {
    x.font = `${row.weight} ${row.px}px "Signika", sans-serif`;
    let left = 160 - row.parts.reduce((n, p) => n + x.measureText(p.text).width, 0) / 2;
    for (const p of row.parts) {
      x.fillStyle = p.ink === "plain" ? "#e9dcc0" : DEGREE_INK[p.ink] ?? "#e9dcc0";
      x.fillText(p.text, left, top + heights[i] / 2 - 14);
      left += x.measureText(p.text).width;
    }
    top += heights[i];
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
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
const basisB = new THREE.Matrix4();
const basisW = new THREE.Matrix4();

export class DiceLayer {
  /**
   * @param o.scene, o.camera  the stage's own
   * @param o.size             a die across, px (dice.md §6)
   * @param o.finish           a key of FINISHES
   * @param o.font             the numerals' font family
   * @param o.onEvent          ({ type: "hit" | "look" | "up" | "gone", roll, ... }) => void
   */
  constructor({ scene, camera, size = 56, finish = "house", font = DICE_FONT, onEvent = () => {} }) {
    Object.assign(this, { scene, camera, size, finish, font, onEvent });
    this.group = new THREE.Group();
    this.group.name = "stagecraft-dice";
    scene.add(this.group);
    this.meshes = new Map();          // key -> { mesh, s, layout }
    this.rolls = [];
    this.shadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }), CAP);
    // transparent things are drawn in renderOrder after the world's painted floor and backdrop (2 and 3, world.mjs): before
    // that, the painting was laid over them and they never showed (found on the bench, 2026-11-21)
    this.shadow.renderOrder = 4;
    this.shadow.frustumCulled = false;
    this.shadow.count = 0;
    this.group.add(this.shadow);
  }

  #mesh(shape, style, look, read) {
    const key = `${shape}|${style}|${look}|${read ? "n" : "b"}|${this.finish}`;
    let m = this.meshes.get(key);
    if (m) return m;
    const s = solid(shape);
    const layout = layoutOf(s);
    const geometry = geometryOf(s, layout, this.size);
    let material;
    if (look === "ethereal") {
      material = new THREE.MeshStandardMaterial({
        color: "#e6f2ff", emissive: "#d8ecff", emissiveMap: drawGlow(s, layout, { style, blank: !read, font: this.font }), emissiveIntensity: 1.1,
        roughness: 0.06, metalness: 0, transparent: true, opacity: 0.62, depthWrite: false
      });
    } else {
      const atlas = drawAtlas(s, layout, { style, finish: FINISHES[this.finish] ?? FINISHES.house, blank: !read, font: this.font });
      material = withBand(new THREE.MeshPhysicalMaterial({
        map: atlas.colour, metalnessMap: atlas.metal, metalness: 0.7, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12,
        emissive: "#ffffff", emissiveMap: atlas.glow, emissiveIntensity: 1.0
      }), atlas.band);
    }
    const mesh = new THREE.InstancedMesh(geometry, material, CAP);
    mesh.setColorAt(0, new THREE.Color("#14100c"));                // makes the instance colour exist before the first compile
    mesh.count = 0;
    mesh.renderOrder = look === "ethereal" ? 10 : 0;
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    this.group.add(mesh);
    m = { mesh, s, layout, n: 0 };
    this.meshes.set(key, m);
    return m;
  }

  /**
   * Build the dice a table throws most (every shape, read, in the solid and the GM's ethereal look) before any is thrown, so
   * their shaders can be compiled while the stage is idle. Built at the first throw instead, they were compiled in the very
   * frame the dice appeared, and on a graphics card the cards flickered for a few frames (Ingram, 2026-11-29: "as soon as
   * the dice appear and are only a few frames"). Returns the group to compile.
   */
  warm() {
    for (const shape of SHAPES) for (const look of ["solid", "ethereal"]) this.#mesh(shape, "plain", look, true);
    return this.group;
  }

  /**
   * A roll to show. `plan` is core/dice/throw.mjs#planThrow's; `t0` the shared clock's seconds when the throw starts;
   * `dice[i]` says, for plan.dice[i]: `{ style, look: "solid" | "ethereal", read, kept, band: "#rrggbb" | null }`.
   */
  add({ id, plan, t0, dice, total = null, lines = null, front = null, spanX = null }) {
    this.rolls = this.rolls.filter((r) => r.id !== id);
    const hasD20 = plan.dice.some((d) => d.shape === "d20");
    const rise = plan.settle + REVEAL.beat;
    const roll = {
      id, plan, t0, dice, total, lines, front, spanX,
      rise, upAt: rise + REVEAL.rise, awayAt: rise + REVEAL.rise + (hasD20 ? REVEAL.holdD20 : REVEAL.hold),
      hitsDone: plan.dice.map(() => 0), told: new Set(), plate: null
    };
    roll.end = roll.awayAt + REVEAL.away;
    if (total !== null && (plan.dice.length > 1 || dice.some((d) => d.modifier))) {
      roll.plate = new THREE.Sprite(new THREE.SpriteMaterial({ map: plateTexture(String(total), lines), transparent: true, depthWrite: false }));
      roll.plateAspect = roll.plate.material.map.image.height / roll.plate.material.map.image.width;
      roll.plate.visible = false;
      roll.plate.renderOrder = 46;
      this.group.add(roll.plate);
    }
    this.rolls.push(roll);
    // too many dice on the stage: the oldest go early
    let live = this.rolls.reduce((n, r) => n + r.plan.dice.length, 0);
    for (const r of this.rolls) { if (live <= CAP) break; if (r !== roll) { live -= r.plan.dice.length; r.end = -1; } }
    this.onEvent({ type: "look", roll: id, at: aimOfPlan(plan) });
    return roll;
  }

  /** Is anything moving? (The stage draws at full speed while it is: core/pace.mjs.) */
  get busy() { return this.rolls.length > 0; }

  /** Draw the dice as they are at `now` (seconds on the shared clock). */
  update(now) {
    for (const m of this.meshes.values()) m.n = 0;
    let shadows = 0;
    const cam = this.camera;
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    this.rolls = this.rolls.filter((r) => {
      const keep = r.end >= 0 && now - r.t0 < r.end;
      if (!keep) { if (r.plate) { this.group.remove(r.plate); r.plate.material.map.dispose(); r.plate.material.dispose(); } this.onEvent({ type: "gone", roll: r.id }); }
      return keep;
    });
    for (const r of this.rolls) {
      const t = now - r.t0;
      if (t < 0) continue;
      const P = r.plan;
      const S = P.size / this.size;
      // the risen row: centred over the kept dice, across this screen's view
      const kept = P.dice.map((d, i) => [d, i]).filter(([, i]) => r.dice[i]?.kept !== false);
      const restOf = (d) => { const o = d.rest * 7; return [d.path[o], d.path[o + 1], d.path[o + 2]]; };
      const centre = kept.reduce((c, [d]) => { const p = restOf(d); return [c[0] + p[0] / kept.length, 0, c[2] + p[2] / kept.length]; }, [0, 0, 0]);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion).setY(0).normalize();
      // a few dice rise large in one row; many rise smaller, in rows of ten stacked upwards (dice.md §7, §9)
      const n = kept.length;
      const perRow = Math.min(n, 10);
      const rows = Math.ceil(n / perRow);
      // the numbers are read at the front of the stage, whatever depth the dice came to rest at (dice.md §7)
      // in front of the cast, and never at the very edge of the stage
      // (and since 2026-11-21, a little in front of the floor's edge, so nobody standing at the front covers them; the party's
      // rack, nearer still, stands at the sides, which spanX keeps them clear of)
      if (Number.isFinite(r.front)) centre[2] = Math.max(centre[2], r.front + this.size * 4);
      // risen, a die is a share of the screen's height whatever the scene's camera (found in Foundry, 2026-11-21: a deep room's
      // far camera drew a die risen to a fixed size about 80 pixels high, too small to read): a few large, many smaller
      const perUnit = Math.abs(tmpA.set(centre[0], this.size * 3 + 100, centre[2]).project(cam).y - tmpB.set(centre[0], this.size * 3, centre[2]).project(cam).y) / 200;
      const want = n <= 6 ? 0.12 : n <= 12 ? 0.085 : 0.055;
      const spanW = Number.isFinite(r.spanX?.[0]) ? r.spanX[1] - r.spanX[0] : Infinity;
      const fitted = Math.max(1.35, Math.min(perUnit > 0 ? want / (perUnit * this.size) : 2.1, 7, spanW / (perRow * this.size * 1.12)));
      // across the middle of this screen's own view, which the party's rack at the sides leaves clear (found in Foundry,
      // 2026-11-21: risen over where they had come to rest, on a player's wide view they stood behind the rack's cards)
      const rowY0 = Math.max(this.size * 3.2, this.size * fitted * 0.75 + this.size);
      const n0 = tmpA.set(0, rowY0, centre[2]).project(cam).x;
      const n1 = tmpB.set(100, rowY0, centre[2]).project(cam).x;
      const mid = Math.abs(n1 - n0) > 1e-6 ? (-n0 * 100) / (n1 - n0) : centre[0];
      // a row is as wide as the wider of its dice and its plate (for one or two dice, the plate)
      const widthAt = (g) => Math.max(perRow * this.size * 1.12 * g, r.plate ? this.size * 2.6 * Math.max(1, g / 2.1) : 0);
      const span = Number.isFinite(r.spanX?.[0]) ? r.spanX : null;
      // each roll's row has a place of its own across the view, clear of the rows still showing, so two rolls' dice and numbers
      // never lie on each other (Ingram, 2026-11-29: "they completely overlap each other in the dice and the result space"):
      // chosen as its dice rise and kept as a step from the view's middle, so it moves with the view but never onto another
      // (a row stacked above ran off the top of the view; one pushed aside by a lane's width was pulled back onto the first by
      // the rack's margin, both found in the rig)
      if (!r.place && t > r.rise) {
        const taken = this.rolls
          .filter((x) => x !== r && x.place && now - x.t0 < x.awayAt + REVEAL.away)
          .map((x) => ({ x: mid + x.place.dx, w: x.place.w }));
        const at = placeRow(widthAt(fitted), taken, mid, span, this.size * fitted * 0.25);
        r.place = { dx: at.x - mid, k: at.k, w: widthAt(Math.max(1.35, fitted * at.k)) };
      }
      const grow = Math.max(1.35, fitted * (r.place?.k ?? 1));
      const gap = this.size * 1.12 * grow;
      const rowY = Math.max(this.size * 3.2, this.size * grow * 0.75 + this.size);
      centre[0] = mid + (r.place?.dx ?? 0);
      if (span) { const hw = widthAt(grow) / 2; centre[0] = Math.min(span[1] - hw, Math.max(span[0] + hw, centre[0])); }
      let slot = 0;
      for (let i = 0; i < P.dice.length; i++) {
        const d = P.dice[i];
        const info = r.dice[i] ?? {};
        const m = this.#mesh(d.shape, info.style ?? "plain", info.look ?? "solid", info.read !== false);
        if (m.n >= CAP) continue;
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
            ? new THREE.Vector3(centre[0], rowY + Math.floor(mySlot / perRow) * gap, centre[2]).addScaledVector(right, ((mySlot % perRow) - (Math.min(perRow, n - Math.floor(mySlot / perRow) * perRow) - 1) / 2) * gap)
            : new THREE.Vector3(flight.p[0], rowY * 0.7, flight.p[2]);
          let u = ease((t - r.rise) / REVEAL.rise);
          if (!isKept) u *= 1 - ease((t - r.upAt - REVEAL.dropAfter) / REVEAL.rise);
          if (t > r.awayAt) u *= 1 - ease((t - r.awayAt) / REVEAL.away);
          const face = this.#facing(m, d, tmpP.clone().lerp(target, u), cam, camUp);
          tmpQ2.copy(tmpQ).slerp(face, u);
          tmpQ.copy(tmpQ2);
          tmpP.lerp(target, u);
          k = 1 + (grow - 1) * u * (isKept ? 1 : 0.4);
          lift = tmpP.y;
          if (t > r.awayAt) k *= 1 - 0.85 * ease((t - r.awayAt) / REVEAL.away);
        }
        tmpS.setScalar(k * S);
        tmpM.compose(tmpP, tmpQ, tmpS);
        m.mesh.setMatrixAt(m.n, tmpM);
        // the lacquer takes the owner's band through it; the glass of an ethereal die must stay white, or it is multiplied to black
        m.mesh.setColorAt(m.n, new THREE.Color(info.look === "ethereal" ? "#ffffff" : info.band ?? FINISHES[this.finish]?.body ?? "#14100c"));
        m.n++;
        if (shadows < CAP) {
          const h = Math.max(0, (lift || flight.p[1]) - this.size * 0.3);
          const w = this.size * 1.5 * (1 + h / 260) * k;
          tmpM.compose(tmpS.set(flight.p[0], 0.8, flight.p[2]), tmpQ2.identity(), new THREE.Vector3(w, 1, w));
          if (t > r.rise) tmpM.setPosition(tmpP.x, 0.8, tmpP.z);
          this.shadow.setMatrixAt(shadows++, tmpM);
        }
      }
      if (r.plate) {
        const shown = t > r.upAt && t < r.awayAt + REVEAL.away;
        r.plate.visible = shown;
        if (shown) {
          const fade = t > r.awayAt ? 1 - ease((t - r.awayAt) / REVEAL.away) : ease((t - r.upAt) / 0.3);
          const pk = Math.max(1, grow / 2.1);
          // its foot where the old plate's was, so its added lines rise above the dice rather than hang over them
          const extra = (this.size * 2.6 * pk * (r.plateAspect ?? 0.4) - this.size * 1.04 * pk) / 2;
          r.plate.position.set(centre[0], rowY + (rows - 1) * gap + this.size * grow * 0.6 + this.size * 0.6 * pk + extra, centre[2]);
          // as wide as before; taller by the lines under the total (how it was reached, the DC and the degree)
          r.plate.scale.set(this.size * 2.6 * pk, this.size * 2.6 * pk * (r.plateAspect ?? 0.4), 1);
          r.plate.material.opacity = fade;
        }
      }
      if (t > r.upAt && !r.told.has("up")) { r.told.add("up"); this.onEvent({ type: "up", roll: r.id }); }
    }
    for (const m of this.meshes.values()) {
      m.mesh.count = m.n;
      m.mesh.instanceMatrix.needsUpdate = true;
      if (m.mesh.instanceColor) m.mesh.instanceColor.needsUpdate = true;
    }
    this.shadow.count = shadows;
    this.shadow.instanceMatrix.needsUpdate = true;
    return this.busy;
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
    for (const m of this.meshes.values()) { m.mesh.geometry.dispose(); m.mesh.material.map?.dispose(); m.mesh.material.metalnessMap?.dispose(); m.mesh.material.emissiveMap?.dispose(); m.mesh.material.dispose(); }
    this.shadow.geometry.dispose(); this.shadow.material.map.dispose(); this.shadow.material.dispose();
    for (const r of this.rolls) if (r.plate) { r.plate.material.map.dispose(); r.plate.material.dispose(); }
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
