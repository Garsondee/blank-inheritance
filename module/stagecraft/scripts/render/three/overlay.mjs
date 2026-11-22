/**
 * The subtle things: zone outlines drawn on the painting, and the marks and ghost shown while a card is in a hand
 * (stage.md §8.8, §8.10). Everything here is quiet by design: outlines are hairlines at rest, marks do not exist until a
 * card is picked up, and nothing is ever drawn that is not worth looking at.
 */

import * as THREE from "three";
import { zoneKey, drawZoneOutlines, zoneBox, zoneDashBox, drawZoneDashes, markCanvas, labelCanvas, boardLabelCanvas, boardLabelPoint } from "../canvas-art.mjs";
import { canvasTexture, paintingPlane } from "./support.mjs";
import { depthGrow } from "../../core/rigspace.mjs";
import { outlineStrength } from "../../core/zones.mjs";

/** A canvas picture that is shown at about its own size and redrawn often: no mipmaps to make again at every upload. */
const flatTexture = (canvas) => {
  const tex = canvasTexture(canvas, { anisotropy: 1 });
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
};

/**
 * Every zone's dashed outline and name, each on a small canvas of its own laid just in front of the painting over just that
 * zone; and, when the fight board is up, the board (its positions' washes and outlines, the range bands between them) on one
 * painting-sized canvas, with a lit position's marching dashes on a small canvas of their own over it.
 *
 * Until the 2026-11-21 audit all of it was one painting-sized canvas (1920 x 960 for most scenes), drawn afresh and sent to
 * the graphics card, about 7 MB a time with its mipmaps made again, twenty times a second while a card was over a zone and
 * at every zone a dragged card came near or left. Now a zone that changes redraws only itself, a few tens of KB, and the big
 * canvas exists only on a scene with a fight board and changes only when the board does.
 */
export class ZoneOutlines {
  constructor({ scene, rig, zones, tracker }) {
    this.zones = zones;
    this.rig = rig;
    this.scene = scene;
    this.T = tracker;
    const [iw, ih] = rig.size;
    this.cw = Math.min(2048, iw);
    this.ch = Math.round((this.cw * ih) / iw);
    this.geometry = tracker.add(new THREE.PlaneGeometry(1, 1));
    const scratch = document.createElement("canvas").getContext("2d");
    const measure = (text, font) => { if (!scratch?.measureText) return text.length * 18; scratch.font = font; return scratch.measureText(text)?.width ?? text.length * 18; };
    this.layers = new Map(zones.map((z) => [z.id, this.#layer(zoneBox(z, this.cw, this.ch, measure), 20)]));
    this.board = zones.some((z) => z.kind === "area") ? this.#layer({ x: 0, y: 0, w: this.cw, h: this.ch }, 19) : null;
    if (this.board) this.board.mesh.visible = false;
    this.lives = new Map();            // a lit board position's marching dashes: zone id -> layer
  }

  /** A canvas over `box` of the painting-sized one, and a plane laid over just that part of the painting, `inFront` of it. */
  #layer(box, inFront) {
    const canvas = document.createElement("canvas");
    canvas.width = box.w;
    canvas.height = box.h;
    const tex = this.T.add(flatTexture(canvas));
    const material = this.T.add(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    const part = { x0: box.x / this.cw, y0: box.y / this.ch, x1: (box.x + box.w) / this.cw, y1: (box.y + box.h) / this.ch };
    const mesh = paintingPlane(this.rig, material, inFront, part, this.geometry);
    mesh.renderOrder = 3;
    mesh.visible = false;
    this.scene.add(mesh);
    return { box, canvas, ctx: canvas.getContext("2d"), tex, material, mesh, key: null };
  }

  /** Redraw only what changed: a zone whose state changed redraws itself; a lit one marches twenty times a second; the board when it changes. */
  update(states, setting, t, board = null) {
    if (!this.zones.length) return;
    const tick = Math.floor(t * 20);
    const onBoard = !!board && !!this.board;
    for (const z of this.zones) {
      const layer = this.layers.get(z.id);
      const st = states[z.id] ?? "rest";
      const a = outlineStrength(z, st, setting);
      // a position on the fight board is drawn by the board
      const show = a > 0.01 && !(onBoard && z.kind === "area");
      if (layer.mesh.visible !== show) layer.mesh.visible = show;
      if (!show) { layer.key = null; continue; }
      const key = `${st}:${a.toFixed(2)}:${st === "target" ? tick : ""}`;
      if (key === layer.key) continue;
      layer.key = key;
      // drawn as on the whole canvas, moved so its own rectangle lands on its own small canvas
      layer.ctx.save();
      layer.ctx.translate(-layer.box.x, -layer.box.y);
      drawZoneOutlines(layer.ctx, this.cw, this.ch, [z], states, setting, t);
      layer.ctx.restore();
      layer.tex.needsUpdate = true;
    }
    if (this.board) this.#board(onBoard ? board : null, states, setting, t, tick);
  }

  /** The fight board: its painting-sized canvas when it changes, and the marching dashes of a lit position over it. */
  #board(board, states, setting, t, tick) {
    const layer = this.board;
    if (layer.mesh.visible !== !!board) layer.mesh.visible = !!board;
    const lit = board ? this.zones.filter((z) => z.kind === "area" && (states[z.id] ?? "rest") === "target") : [];
    const live = new Set(lit.map((z) => z.id));
    if (board) {
      const areas = this.zones.filter((z) => z.kind === "area");
      const key = zoneKey(areas, states, setting, t, board, { timed: false });
      if (key !== layer.key) {
        layer.key = key;
        // only the board, without its labels (they stand up in front of the cards: BoardLabels), and without a lit position's dashes
        drawZoneOutlines(layer.ctx, this.cw, this.ch, areas, states, setting, t, board, { boardLabels: false, skipDashes: live });
        layer.tex.needsUpdate = true;
      }
    } else {
      layer.key = null;
    }
    for (const [id, dash] of this.lives) if (!live.has(id)) { this.#drop(dash); this.lives.delete(id); }
    for (const z of lit) {
      let dash = this.lives.get(z.id);
      if (!dash) {
        dash = this.#layer(zoneDashBox(z, this.cw, this.ch, board), 21);
        dash.mesh.visible = true;
        this.lives.set(z.id, dash);
      }
      if (dash.key === tick) continue;
      dash.key = tick;
      drawZoneDashes(dash.ctx, z, this.zones, { cw: this.cw, ch: this.ch, box: dash.box, t, board, setting });
      dash.tex.needsUpdate = true;
    }
  }

  #drop(layer) {
    layer.mesh.parent?.remove(layer.mesh);
    this.T.release(layer.material);
    this.T.release(layer.tex);
  }

  /** How many board positions have marching dashes of their own now (for the tests and the bench). */
  get liveCount() { return this.lives.size; }
}

/**
 * The fight board's labels (stage.md §8.6): one for each position, standing on its floor, drawn over the cards so a
 * position's name, rules and headcount can always be read. A label is redrawn only when its headcount changes.
 */
export class BoardLabels {
  constructor({ scene, rig, zones, tracker, cardHeight = 300 }) {
    this.T = tracker;
    this.scene = scene;
    this.rig = rig;
    this.cardHeight = cardHeight;          // a label hangs just above head height, like a sign, so it never covers a face
    this.areas = zones.filter((z) => z.kind === "area");
    this.labels = new Map();
  }

  update(board) {
    for (const z of this.areas) {
      let label = this.labels.get(z.id);
      if (!board) { if (label) label.sprite.visible = false; continue; }
      const n = board.counts?.[z.id] ?? 0;
      const d = board.downs?.[z.id] ?? 0;
      if (!label || label.n !== n || label.d !== d) label = this.#draw(z, n, d, label);
      label.sprite.visible = !!label.at;
    }
  }

  #draw(z, n, d, label) {
    const { canvas, w, h } = boardLabelCanvas(z, n, d);
    const tex = this.T.add(canvasTexture(canvas, { anisotropy: 4 }));
    if (!label) {
      const sprite = new THREE.Sprite(this.T.add(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })));
      sprite.renderOrder = 45;
      this.scene.add(sprite);
      label = { sprite, at: this.rig.standing(boardLabelPoint(z)) };
      this.labels.set(z.id, label);
    } else {
      this.T.release(label.sprite.material.map);          // the old picture goes from video memory and from the tracker's list
      label.sprite.material.map = tex;
      label.sprite.material.needsUpdate = true;
    }
    label.n = n;
    label.d = d;
    if (label.at) {
      // further back is smaller, as everything is, but not as much smaller: a label at the back of a room must still be read
      const { f } = this.rig.cam;
      const k = f / (f - label.at.Z);
      const s = 1.45 / Math.sqrt(Math.max(0.15, k));
      label.sprite.scale.set(w * s, h * s, 1);
      label.sprite.position.set(label.at.X, this.cardHeight * depthGrow(this.rig.cam, label.at.Z) * 1.08 + (h * s) / 2, label.at.Z);
    }
    return label;
  }
}

/** The marks offered to a held card, and a ghost of the pose it would take. A fixed handful of meshes, reused. */
export class MarkDecals {
  constructor({ scene, tracker, softDot }) {
    this.T = tracker;
    this.scene = scene;
    this.pool = [];
    const tick = tracker.add(markTexture());
    for (let i = 0; i < 6; i++) {
      const m = tracker.mesh(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tick, transparent: true, opacity: 0, depthWrite: false })));
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 4;
      m.visible = false;
      scene.add(m);
      this.pool.push(m);
    }
    this.ghost = tracker.mesh(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide })));
    this.ghost.visible = false;
    this.ghost.renderOrder = 5;
    scene.add(this.ghost);
    this.label = null;
    this.softDot = softDot;
    this.labelText = "";
  }

  /** `marks` from the snapshot; `views` maps a card id to its CardView (for the ghost's face and size). */
  update(marks, views, t) {
    this.pool.forEach((m) => { m.visible = false; });
    this.ghost.visible = false;
    if (this.label) this.label.visible = false;
    marks.slice(0, this.pool.length).forEach((mk, i) => {
      const m = this.pool[i];
      const pulse = mk.target ? 1 + 0.06 * Math.sin(t * 7) : 1;
      m.visible = true;
      m.position.set(mk.X, 1.2, mk.Z);
      m.scale.set((mk.target ? 190 : 150) * pulse, (mk.target ? 120 : 96) * pulse, 1);
      m.material.opacity = Math.min(1, mk.alpha) * (mk.target ? 1 : 0.8);
      if (mk.target) this.#ghost(mk, views, t);
    });
  }

  #ghost(mk, views, t) {
    const view = views.get(mk.for);
    if (!view) return;
    const g = this.ghost;
    if (g.material.map !== view.ghostTexture) { g.material.map = view.ghostTexture; g.material.needsUpdate = true; }
    const p = mk.pose;
    g.visible = true;
    g.material.opacity = 0.32 + 0.06 * Math.sin(t * 6);
    g.scale.set(view.w * view.s, view.h * view.s, 1);
    g.position.set(mk.X, p.lift + (view.h * view.s) / 2, mk.Z + 4);
    g.rotation.set(0, 0, 0);
    g.rotateY(p.yaw * Math.PI / 180);
    g.rotateX(p.pitch * Math.PI / 180);
    g.rotateZ(-p.lean * Math.PI / 180);
    if (mk.label) this.#setLabel(mk.label, mk.X, p.lift + view.h * view.s + 40, mk.Z + 10);
  }

  #setLabel(text, x, y, z) {
    if (!this.label || this.labelText !== text) {
      if (this.label) {
        this.label.parent?.remove(this.label);
        this.T.release(this.label.material.map);
        this.T.release(this.label.material);
      }
      const mat = this.T.add(new THREE.SpriteMaterial({ map: this.T.add(canvasTexture(labelCanvas(text))), depthTest: false, transparent: true }));
      this.label = new THREE.Sprite(mat);
      this.label.renderOrder = 55;
      this.label.scale.set(260, 49, 1);
      this.scene.add(this.label);
      this.labelText = text;
    }
    this.label.visible = true;
    this.label.position.set(x, y, z);
  }
}

const markTexture = () => canvasTexture(markCanvas(), { anisotropy: 4 });
