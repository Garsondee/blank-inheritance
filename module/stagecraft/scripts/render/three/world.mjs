/**
 * The room: the painting, the counter and other cut-outs standing at their own depths, the floor and the back wall that
 * take shadows, the lights, the pools of light, the footlights, and the dust. Built once from a scene description and
 * flickered each frame from the clock.
 *
 * The lighting desk's resolved look (core/looks.mjs, `setLook`) rides on top of all of this as a set of multipliers and
 * overrides: `lanterns.level`/`flicker` scale every lantern's own authored numbers, `lanterns.colour` (or its absence)
 * recolours or restores them, `cards.ambient`/`ambientColour` do the same for the room's ambient wash, `cards.footlights`
 * overrides the scene's own authored default when it has an opinion, and `haze.dust` scales the dust's own opacity. None
 * of it touches the scene's AUTHORED numbers (`this.description`) — a look is always relative to the painting as painted.
 */

import * as THREE from "three";
import { noise1 } from "../../core/diorama.mjs";
import { identityLook } from "../../core/looks.mjs";
import { cutoutFade, CUTOUT_FADE, CUTOUT_FADE_MOST } from "../../core/visibility.mjs";
import { atDepth, pointScale, BACKDROP_DEPTH } from "./support.mjs";
import { moteAt, shaftMoteAt, shaftPoint, moteCount } from "../../core/air.mjs";
const SPOT = 3.2e6;          // candela per unit of a light's authored intensity, tuned for pixel-sized worlds (renderer.md §8.4)
const AMBIENT_COLOUR = 0xffd2a0;    // the room's own authored ambient colour, restored whenever a look has no opinion
const DUST_OPACITY = 0.45;          // the dust's own opacity, soft and faint (Ingram, 2026-11-23: "much less opaque"); a look's haze.dust scales it
const DUST_SIZE = 5.6;              // its base point size, 30% under the old 8 ("about 30% smaller"); each mote varies round it (core/air.mjs)
const SHAFT_OPACITY = 0.34;         // a shaft of light's band at full strength: a glow over the painting, never a solid beam
const SHAFT_MOTES = 0.6;            // a scene with shafts draws this share of its budget, all in the light

/**
 * Shadows, made quieter by the 2026-11-21 audit (L1 to L5). Ingram: "I would rather that shadows were subtle than obviously
 * wrong looking." A lamp's shadow now darkens at most this share of what it did (three's per-light shadow intensity: the floor
 * and wall darken by opacity x intensity where a lamp is wholly blocked), its edge is spread over a wider radius (in shadow-map
 * texels; soft-shadows.mjs takes sixteen samples across it), and its view reaches well past the back wall, so no shadow is cut
 * off in a straight line where the view used to end (2800 and 3000 units, nearer than the wall in some rooms).
 */
export const SHADOWS = Object.freeze({
  lamp: Object.freeze({ intensity: 0.55, radius: 9, far: 7000 }),
  foot: Object.freeze({ intensity: 0.35, radius: 12, far: 7000 }),
  footHeight: 210,           // the footlights stand this high: at 26 they lay every card's shadow along the floor as a long spike
  footAim: 360              // and aim at this height on the back of the stage
});

export class World {
  constructor({ scene, rig, tracker, softDot, mote = null, shaft = null, settings }) {
    this.description = scene;
    this.rig = rig;
    this.T = tracker;
    this.softDot = softDot;
    this.moteTex = mote ?? softDot;
    this.shaftTex = shaft;
    this.shafts = [];          // each shaft of light: its band mesh, and how to place a point in it
    this.settings = settings;
    this.group = new THREE.Group();
    this.lights = [];          // the lanterns
    this.lanterns = [];        // their places, for lighting the dust
    this.foot = [];
    this.dust = null;
    this.look = identityLook();
    this.footlightsOn = false;
  }

  async build(paintingImage) {
    const { rig, description: d, T } = this;
    const paintTex = T.add(new THREE.Texture(paintingImage));
    paintTex.colorSpace = THREE.SRGBColorSpace;
    paintTex.anisotropy = 8;
    paintTex.generateMipmaps = true;
    paintTex.minFilter = THREE.LinearMipmapLinearFilter;
    paintTex.needsUpdate = true;
    this.paintTex = paintTex;

    // The painting, far behind everything, sized so that it lands one to one on the reference page.
    const [iw, ih] = rig.size;
    const w = iw * rig.map.s;
    const h = ih * rig.map.s;
    const back = T.mesh(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: paintTex, color: 0xdcdcdc })));
    back.position.copy(atDepth(rig, rig.map.ox + w / 2, rig.map.oy + h / 2, -BACKDROP_DEPTH));
    back.scale.set((w * (rig.cam.f + BACKDROP_DEPTH)) / rig.cam.f, (h * (rig.cam.f + BACKDROP_DEPTH)) / rig.cam.f, 1);
    this.group.add(back);
    this.backdrop = back;

    // Cut-outs: the painting's own pixels, stood at the depth where they meet the floor, so cards can stand behind them.
    // Each fades in from its top edge (core/visibility.mjs `cutoutFade`), so a card behind it melts into the counter
    // instead of being sliced off, and is drawn after the cards so the ones behind it show through the fade.
    for (const o of d.occluders) {
      const base = rig.standing([o.x, o.base]);
      if (!base) continue;
      const xs = o.poly.map((p) => p[0]);
      const ys = o.poly.map((p) => p[1]);
      const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      const pos = [];
      const uv = [];
      const uv1 = [];
      for (const [fx, fy] of o.poly) {
        const v = atDepth(rig, rig.map.x(fx), rig.map.y(fy), base.Z);
        pos.push(v.x, v.y, v.z);
        uv.push(fx, 1 - fy);
        uv1.push((fx - box[0]) / (box[2] - box[0] || 1), 1 - (fy - box[1]) / (box[3] - box[1] || 1));
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute("uv1", new THREE.Float32BufferAttribute(uv1, 2));
      geo.setIndex(o.poly.length === 4 ? [0, 2, 1, 0, 3, 2] : fanIndices(o.poly.length));
      const fade = this.#fadeTexture(o.poly, box);
      const mesh = T.mesh(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: paintTex, color: 0xdcdcdc, side: THREE.DoubleSide, ...(fade ? { alphaMap: fade, transparent: true } : {}) })));
      mesh.renderOrder = 3;
      this.group.add(mesh);
    }

    // The floor takes shadows and nothing else. It must hide nothing either: it lies in front of the painting, and if it wrote
    // to the depth buffer the zone outlines and the fight board, which are drawn on the painting, would vanish everywhere
    // the floor is nearer than the painting is (found 2026-10-03: only zones at the very back of a room ever showed).
    const floor = T.mesh(new THREE.Mesh(new THREE.PlaneGeometry(24000, 24000), new THREE.ShadowMaterial({ opacity: 0.62, depthWrite: false })));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.renderOrder = 2;
    this.group.add(floor);
    this.floor = floor;

    // Light: ambient, a spot light at each lantern, and a pool of glow where it lands.
    this.ambient = new THREE.AmbientLight(0xffd2a0, d.ambient);
    this.group.add(this.ambient);
    d.lights.forEach((L, i) => this.#lantern(L, i));
    this.#footlights();

    this.#shafts();
    this.#dust();
    return this;
  }

  /**
   * A cut-out's fade as a texture over its bounding box (`box`, fractions of the painting), read through the mesh's second
   * set of texture coordinates: clear at its top edge, solid CUTOUT_FADE reference pixels below it.
   */
  #fadeTexture(poly, [fx0, fy0, fx1, fy1]) {
    const { rig, T } = this;
    const [iw, ih] = rig.size;
    const wPx = (fx1 - fx0) * iw * rig.map.s;
    const hPx = (fy1 - fy0) * ih * rig.map.s;
    if (!(wPx > 0 && hPx > 0)) return null;
    const W = 256;
    const H = Math.max(32, Math.min(512, Math.round((W * hPx) / wPx)));
    const fade = (Math.min(CUTOUT_FADE, hPx * CUTOUT_FADE_MOST) / hPx) * H;
    const alpha = cutoutFade(poly.map(([fx, fy]) => [((fx - fx0) / (fx1 - fx0)) * W, ((fy - fy0) / (fy1 - fy0)) * H]), W, H, fade);
    const data = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const a = alpha[y * W + x];
        const o = ((H - 1 - y) * W + x) * 4;             // a data texture's first row is its bottom
        data[o] = data[o + 1] = data[o + 2] = data[o + 3] = a;
      }
    }
    const tex = T.add(new THREE.DataTexture(data, W, H, THREE.RGBAFormat));
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.channel = 1;
    tex.needsUpdate = true;
    return tex;
  }

  #lantern(L, i) {
    const { rig, T } = this;
    const fp = rig.standing([L.at[0], L.below]);
    if (!fp) return;
    const { cx, cy, f, floorY } = rig.cam;
    const k = f / (f - fp.Z);
    const lx = cx + (rig.map.x(L.at[0]) - cx) / k;
    const ly = cy + (rig.map.y(L.at[1]) - cy) / k;
    const pos = new THREE.Vector3(lx - cx, floorY - ly, fp.Z);
    const col = new THREE.Color(L.colour[0] / 255, L.colour[1] / 255, L.colour[2] / 255);
    const spot = new THREE.SpotLight(col, 0, 0, 1.2, 0.9, 2);
    spot.position.copy(pos);
    spot.target.position.set(pos.x, 0, pos.z);
    spot.userData = { base: L.intensity * SPOT, flicker: L.flicker, hz: L.flickerHz, seed: i + 1, authoredColour: col.clone() };
    if (L.shadow && this.settings.shadows) {
      spot.castShadow = true;
      spot.shadow.mapSize.set(1024, 1024);
      spot.shadow.bias = -0.0004;
      spot.shadow.radius = SHADOWS.lamp.radius;
      spot.shadow.intensity = SHADOWS.lamp.intensity;
      spot.shadow.camera.near = 30;
      spot.shadow.camera.far = SHADOWS.lamp.far;
    }
    this.group.add(spot, spot.target);
    this.lights.push(spot);
    this.lanterns.push({ pos, colour: col });
    if (L.pool) {
      const pool = T.mesh(new THREE.Mesh(new THREE.CircleGeometry(L.pool * 0.62, 48), new THREE.MeshBasicMaterial({ map: this.softDot, color: col, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false })));
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(pos.x, 1, pos.z);
      pool.renderOrder = 1;
      this.group.add(pool);
    }
  }

  /**
   * Footlights: two warm lights low in front of the stage, throwing every card's shadow softly up the wall behind. They stood at
   * 26 units until the 2026-11-21 audit, which laid each card's shadow along the floor as a long spike and threw a giant one up
   * the wall, cut off where their view ended (L1, L2); now they stand a little higher and their shadows are faint and soft.
   */
  #footlights() {
    const { T } = this;
    for (const sx of [-1, 1]) {
      const spot = new THREE.SpotLight(0xffc27a, 0, 0, 0.66, 0.75, 2);
      spot.position.set(sx * 640, SHADOWS.footHeight, 360);
      spot.target.position.set(sx * 140, SHADOWS.footAim, -420);
      spot.userData = { base: 2.3e6 };
      spot.visible = false;
      if (this.settings.shadows) {
        spot.castShadow = true;
        spot.shadow.mapSize.set(1024, 1024);
        spot.shadow.bias = -0.0005;
        spot.shadow.radius = SHADOWS.foot.radius;
        spot.shadow.intensity = SHADOWS.foot.intensity;
        spot.shadow.camera.near = 40;
        spot.shadow.camera.far = SHADOWS.foot.far;
      }
      this.group.add(spot, spot.target);
      this.foot.push(spot);
    }
    this.wall = T.mesh(new THREE.Mesh(new THREE.PlaneGeometry(7000, 2600), new THREE.ShadowMaterial({ opacity: 0.72, depthWrite: false })));
    this.wall.position.set(0, 1300, -2300);
    this.wall.receiveShadow = true;
    this.wall.renderOrder = 2;
    this.wall.visible = false;
    this.group.add(this.wall);
  }

  setFootlights(on) {
    on = !!on && this.settings.footlights;
    for (const l of this.foot) { l.visible = on; l.intensity = on ? l.userData.base : 0; }
    this.wall.visible = on;
    this.footlightsOn = on;
    this.#applyAmbient();
  }

  /** The room's ambient wash: the scene's own authored level (dimmed a touch when the footlights are up, as before), times the look's own level and colour. */
  #applyAmbient() {
    const base = this.description.ambient * (this.footlightsOn ? 0.75 : 1);
    this.ambient.intensity = base * this.look.master * this.look.cards.ambient;
    const col = this.look.cards.ambientColour;
    if (col) this.ambient.color.setRGB(col[0] / 255, col[1] / 255, col[2] / 255);
    else this.ambient.color.setHex(AMBIENT_COLOUR);
  }

  /** The lighting desk's resolved look (core/looks.mjs). `cards.footlights` overrides the scene's own authored default only when it has an opinion (not null). */
  setLook(look) {
    this.look = look;
    const footlightsOn = look.cards.footlights === null ? this.description.footlights : look.cards.footlights;
    this.setFootlights(footlightsOn);
  }

  /**
   * Shafts of light (core/air.mjs): a soft band from where the light comes in to its pool on the floor, laid at the pool's
   * depth so it falls exactly on the painting's own light; a card nearer than that stands in front of it, one further back
   * walks through it.
   */
  #shafts() {
    const { rig, T } = this;
    for (const s of this.description.shafts ?? []) {
      const fp = rig.standing(s.to);
      const Z = fp ? fp.Z : 0;
      const at = (along, across) => { const [fx, fy] = shaftPoint(s, along, across); return atDepth(rig, rig.map.x(fx), rig.map.y(fy), Z); };
      const corners = [at(0, -1), at(0, 1), at(1, -1), at(1, 1)];
      const geo = T.add(new THREE.BufferGeometry());
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(corners.flatMap((v) => [v.x, v.y, v.z])), 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]), 2));
      geo.setIndex([0, 2, 1, 1, 2, 3]);
      const col = new THREE.Color(s.colour[0] / 255, s.colour[1] / 255, s.colour[2] / 255);
      const mesh = T.mesh(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.shaftTex, color: col, transparent: true, opacity: SHAFT_OPACITY * s.strength, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
      mesh.renderOrder = 3;
      this.group.add(mesh);
      this.shafts.push({ s, mesh, at, colour: col, base: SHAFT_OPACITY * s.strength });
    }
  }

  /**
   * The dust (core/air.mjs): few motes, soft and irregular, each its own size and turn, fading in and out over its life and
   * born again elsewhere while unseen. In a scene with shafts of light they live in the light; otherwise they drift through
   * the room, seen where a lamp falls. A scene's `dust` sets how much (0 for none).
   */
  #dust() {
    const shafted = this.shafts.length > 0;
    const n = moteCount(this.settings.dust * (shafted ? SHAFT_MOTES : 1), this.description.dust);
    if (!n) return;
    const geo = this.T.add(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
    geo.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(n), 1));
    geo.setAttribute("aRot", new THREE.BufferAttribute(new Float32Array(n), 1));
    const mat = this.T.add(new THREE.PointsMaterial({ size: DUST_SIZE * pointScale(this.rig), map: this.moteTex, vertexColors: true, transparent: true, opacity: DUST_OPACITY, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
    // each mote its own size, opacity and turn: three's point shader, given three attributes of its own
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("uniform float size;", "uniform float size;\nattribute float aSize;\nattribute float aAlpha;\nattribute float aRot;\nvarying float vAlpha;\nvarying float vRot;")
        .replace("gl_PointSize = size;", "gl_PointSize = size * aSize;\n\tvAlpha = aAlpha;\n\tvRot = aRot;");
      shader.fragmentShader = shader.fragmentShader
        .replace("uniform float opacity;", "uniform float opacity;\nvarying float vAlpha;\nvarying float vRot;")
        .replace("#include <map_particle_fragment>", [
          "#if defined( USE_MAP ) || defined( USE_ALPHAMAP )",
          "\tvec2 pc = gl_PointCoord - 0.5;",
          "\tfloat cr = cos( vRot ); float sr = sin( vRot );",
          "\tpc = vec2( cr * pc.x - sr * pc.y, sr * pc.x + cr * pc.y ) + 0.5;",
          "\tvec2 uv = ( uvTransform * vec3( pc.x, 1.0 - pc.y, 1 ) ).xy;",
          "#endif",
          "#ifdef USE_MAP",
          "\tdiffuseColor *= texture2D( map, uv );",
          "#endif",
          "diffuseColor.a *= vAlpha;"
        ].join("\n"));
    };
    mat.customProgramCacheKey = () => "stagecraft-dust-1";
    this.dust = new THREE.Points(geo, mat);
    this.dust.frustumCulled = false;
    this.group.add(this.dust);
    this.update(0);
  }

  /** Lanterns flicker, scaled and recoloured by the lighting desk's current look; the dust drifts, glimmers near them, and thins or thickens with the look's own haze. */
  update(t) {
    const lk = this.look;
    const level = lk.master * lk.lanterns.level;
    for (const L of this.lights) {
      const u = L.userData;
      L.intensity = u.base * level * (1 + u.flicker * lk.lanterns.flicker * noise1(t * u.hz, u.seed));
      if (lk.lanterns.colour) L.color.setRGB(lk.lanterns.colour[0] / 255, lk.lanterns.colour[1] / 255, lk.lanterns.colour[2] / 255);
      else L.color.copy(u.authoredColour);
    }
    for (const sh of this.shafts) sh.mesh.material.opacity = sh.base * level;
    if (this.dust) this.dust.material.opacity = DUST_OPACITY * Math.max(0, lk.haze.dust);
    if (!this.dust) return;
    const g = this.dust.geometry.attributes;
    const n = g.position.count;
    for (let i = 0; i < n; i++) {
      let x, y, z, alpha, size, rot, r = 0, gg = 0, b = 0;
      if (this.shafts.length) {
        const m = shaftMoteAt(i, t, this.shafts.length);
        const sh = this.shafts[m.shaft];
        const v = sh.at(m.along, m.across);
        x = v.x; y = v.y; z = v.z; alpha = m.alpha; size = m.size; rot = m.rot;
        r = sh.colour.r; gg = sh.colour.g; b = sh.colour.b;       // in the light, they take its colour
      } else {
        const m = moteAt(i, t);
        x = m.x; y = m.y; z = m.z; alpha = m.alpha; size = m.size; rot = m.rot;
        for (const l of this.lanterns) {                           // in a room, they are seen only where a lamp falls
          const d2 = (x - l.pos.x) ** 2 + (y - l.pos.y) ** 2 + (z - l.pos.z) ** 2;
          const w = Math.max(0, 1 - Math.sqrt(d2) / 900);
          r += l.colour.r * w * w; gg += l.colour.g * w * w; b += l.colour.b * w * w;
        }
      }
      g.position.array[i * 3] = x; g.position.array[i * 3 + 1] = y; g.position.array[i * 3 + 2] = z;
      g.color.array[i * 3] = Math.min(1, r); g.color.array[i * 3 + 1] = Math.min(1, gg); g.color.array[i * 3 + 2] = Math.min(1, b);
      g.aAlpha.array[i] = alpha; g.aSize.array[i] = size; g.aRot.array[i] = rot;
    }
    g.position.needsUpdate = true; g.color.needsUpdate = true; g.aAlpha.needsUpdate = true; g.aSize.needsUpdate = true; g.aRot.needsUpdate = true;
  }
}

function fanIndices(n) {
  const out = [];
  for (let i = 1; i < n - 1; i++) out.push(0, i + 1, i);
  return out;
}
