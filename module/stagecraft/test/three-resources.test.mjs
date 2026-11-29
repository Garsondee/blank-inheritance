// What the lit stage keeps on the graphics card, and how much it asks of it (found in the 2026-10-05 performance audit):
// a card that leaves frees what it made, what every card has the same of is made once, the shadow maps are drawn again only
// when something that casts a shadow has moved, and a window is drawn within a pixel budget. Built without a graphics card.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { Tracker } from "../scripts/render/three/support.mjs";
import { CardView, BAND_GLOW, CONTROL_GOLD } from "../scripts/render/three/cards.mjs";
import { STICK } from "../scripts/render/stick.mjs";
import { ShadowWatch, STEPS } from "../scripts/render/three/shadows.mjs";
import { pixelRatioFor, tierSettings } from "../scripts/render/contract.mjs";
import { Post, gradeSource, GRAIN, grainHash, grainSeed } from "../scripts/render/three/post.mjs";

/* ---------------------------------------------------------------- one full-size buffer, not two (audit 2026-11-21, P1) */

test("the post-processing chain draws every frame into one buffer, so the composer's other full-size one is never allocated", () => {
  // A stand-in renderer that records every buffer bound. A WebGL buffer is only allocated the first time it is bound, so a buffer
  // never bound costs nothing; left to the default, the last pass swapped the two and frames took turns between them.
  const bound = [];
  let current = null;
  const renderer = {
    autoClear: true, autoClearColor: true, autoClearDepth: true, autoClearStencil: true,
    getPixelRatio: () => 1, getRenderTarget: () => current, setRenderTarget: (t) => { current = t; bound.push(t); },
    getClearColor: (c) => c, setClearColor() {}, getClearAlpha: () => 1, clear() {}, clearDepth() {}, render() {},
    state: { buffers: { stencil: { setTest() {} } } }
  };
  const post = new Post(renderer, new THREE.Scene(), new THREE.PerspectiveCamera(), { width: 64, height: 32, samples: 4 });
  for (let f = 0; f < 5; f++) post.render(f * 0.05);
  const { renderTarget1, renderTarget2 } = post.composer;
  const used = post.drawTarget;
  const other = used === renderTarget1 ? renderTarget2 : renderTarget1;
  assert.equal(post.grain.needsSwap, false, "the last pass draws to the screen and hands nothing on");
  assert.ok(bound.includes(used), "the stage is drawn into the buffer drawTarget names");
  assert.equal(bound.filter((t) => t === other).length, 0, "the other full-size buffer is never bound, over five frames");
  assert.equal(bound.filter((t) => t === null).length >= 5, true, "every frame ends on the screen");
});

/* ---------------------------------------------------------------- scoped tracking */

/** A thing that counts how often it is freed, as a geometry, material or texture does. */
const thing = (extra = {}) => { const t = { disposed: 0, dispose() { this.disposed++; }, ...extra }; return t; };

test("a scope frees only what it made, and takes it out of the parent's list", () => {
  const root = new Tracker();
  const shared = root.add(thing());
  const scope = root.scoped();
  const mine = scope.add(thing());
  assert.equal(root.size, 2, "what a scope makes is the parent's too, so the scene's end frees it if the card never left");
  scope.disposeScope();
  assert.equal(mine.disposed, 1, "its own is freed");
  assert.equal(shared.disposed, 0, "what the parent held is not");
  assert.equal(root.size, 1, "and it is no longer in the parent's list");
  root.disposeAll();
  assert.equal(mine.disposed, 1, "the scene's end does not free it a second time");
  assert.equal(shared.disposed, 1);
});

test("a mesh in a scope leaves what the parent already holds to the parent", () => {
  const root = new Tracker();
  const sharedGeometry = root.add(new THREE.BoxGeometry(1, 1, 1));
  const map = root.add(new THREE.Texture());
  const scope = root.scoped();
  const own = new THREE.MeshBasicMaterial({ map });
  scope.mesh(new THREE.Mesh(sharedGeometry, own));
  let freed = { geometry: 0, material: 0, texture: 0 };
  sharedGeometry.addEventListener("dispose", () => freed.geometry++);
  own.addEventListener("dispose", () => freed.material++);
  map.addEventListener("dispose", () => freed.texture++);
  scope.disposeScope();
  assert.deepEqual(freed, { geometry: 0, material: 1, texture: 0 }, "the material was this scope's; the shape and the picture were shared");
});

/* ---------------------------------------------------------------- a card leaving */

const skin = {
  size: { w: 280, h: 468 }, thickness: 9, stick: { length: 134 },
  materials: { body: { color: 0xe7dfcd }, face: {}, back: {} },
  async face() { return { width: 560, height: 936 }; },
  async back() { return { width: 560, height: 936 }; }
};

function crowd() {
  const root = new Tracker();
  const pool = new Map();
  const softDot = root.add(new THREE.Texture());
  const ctx = {
    tracker: root, softDot, images: { loadImage: async () => null }, titleBlock: null, scene: new THREE.Scene(),
    emoteTexture: async () => null, lightAt: () => null,
    shared: (key, make) => { let v = pool.get(key); if (!v) { v = root.add(make()); pool.set(key, v); } return v; }
  };
  // the ring of a controlled card and the arrows of an aimed-at one are pictures every card shares
  ctx.ringTexture = () => ctx.shared("ring", () => new THREE.Texture());
  ctx.reticleTexture = (colours, aspect) => ctx.shared(`reticle:${colours.join("|")}:${aspect}`, () => new THREE.Texture());
  const make = async (id, colour = "#d44") => { const v = new CardView({ id, name: id, colour }, skin, ctx, 1); await v.build(); return v; };
  return { root, pool, softDot, make };
}

test("a card that leaves frees its own pictures, shapes and materials, and none of what the others stand on", async () => {
  const { root, softDot, make } = crowd();
  const a = await make("a");
  const afterOne = root.size;
  const b = await make("b", "#4ad");
  assert.ok(root.size > afterOne, "a second card brings its own face, back, blob and enamel");
  assert.ok(root.size - afterOne < afterOne, "but not a second set of everything: the brass, the lacquer and the shapes are shared");
  const sharedBody = [...root.items].find((x) => x.isBufferGeometry && x.type === "RoundedBoxGeometry");
  const faceA = a.faceTex;
  let freed = { face: 0, body: 0, blob: 0, softDot: 0 };
  faceA.addEventListener("dispose", () => freed.face++);
  sharedBody.addEventListener("dispose", () => freed.body++);
  a.blob.material.addEventListener("dispose", () => freed.blob++);
  softDot.addEventListener("dispose", () => freed.softDot++);
  a.dispose();
  assert.deepEqual(freed, { face: 1, body: 0, blob: 1, softDot: 0 }, "a's own are freed; the shared body and the shared dot are not");
  assert.equal(root.size, afterOne, "the tracker holds a's things no longer: only the first card's share was ever extra");
  assert.equal(b.faceTex.image.width, 560, "b is untouched");
  b.dispose();
  const bare = root.size;
  const c = await make("c");
  c.dispose();
  assert.equal(root.size, bare, "a card that comes and goes leaves nothing behind, however often");
});

test("a lighting look grades the stage and leaves the black round it black: every colour push waits on light", () => {
  // seen 2026-11-21: Dusk turned the black under the painting into a red slab, Night into a navy one
  const src = gradeSource();
  const pushes = src.split("\n").filter((l) => /c\.rgb \+=/.test(l) && !/hash\(/.test(l));
  assert.ok(pushes.length >= 3, "warmth and tint, the shadow colour and the highlight colour");
  assert.ok(pushes.every((l) => /\blit \*/.test(l)), `every push is scaled by lit:\n${pushes.join("\n")}`);
  assert.match(src, /float lit = smoothstep\(0\.0, 0\.004, max\(max\(c\.r, c\.g\), c\.b\)\);/, "lit is 0 only where nothing was drawn");
  assert.match(src, /mix\(c\.rgb, \(c\.rgb - 0\.5\) \* uContrast \+ 0\.5, lit\)/, "a contrast below 1 does not lift that black to grey either");
});

/* ---------------------------------------------------------------- the grain boils, it does not scroll (2026-11-21) */

/** The grain field the shader draws for one seed, over a patch of pixels (the JavaScript twin of its hash13). */
const grainField = (seed, w = 48, h = 48, at = [0, 0]) => {
  const out = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = at[0] + x, py = at[1] + y;
    out[y * w + x] = grainHash(px, py, seed) + grainHash(px + 17, py + 17, seed + 3.1) - 1;
  }
  return out;
};

/** How alike two fields are with the second moved by (dx, dy): Pearson's r over the pixels both cover. */
function likeness(a, b, dx, dy, w = 48, h = 48) {
  const xs = [], ys = [];
  for (let y = 8; y < h - 8; y++) for (let x = 8; x < w - 8; x++) { xs.push(a[y * w + x]); ys.push(b[(y + dy) * w + (x + dx)]); }
  const mean = (v) => v.reduce((s, n) => s + n, 0) / v.length;
  const mx = mean(xs), my = mean(ys);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < xs.length; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
  return sxy / Math.sqrt(sxx * syy);
}

test("each frame of grain is drawn afresh, not the last frame slid over (Ingram: 'more like a scrolling texture than evolving grain')", () => {
  const frame = 1 / GRAIN.rate;
  // the top left of the window, and a patch far across a big one, where single precision bites hardest
  for (const at of [[0, 0], [3700, 1800]]) {
    const a = grainField(grainSeed(10 * frame + 0.001), 48, 48, at);
    const b = grainField(grainSeed(11 * frame + 0.001), 48, 48, at);
    let worst = 0;
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) worst = Math.max(worst, Math.abs(likeness(a, b, dx, dy)));
    assert.ok(worst < 0.12, `at ${at}: the next frame's grain matches no shift of this one (worst r ${worst.toFixed(3)})`);
    assert.ok(Math.abs(likeness(a, a, 1, 0)) < 0.12 && Math.abs(likeness(a, a, 0, 1)) < 0.12, `at ${at}: a grain is not like its neighbour`);
    assert.ok(likeness(a, a, 0, 0) > 0.999, "(the measure itself: a field is like itself)");
    const spread = Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
    assert.ok(spread > 0.3 && spread < 0.5, `at ${at}: two hashes make a soft triangle of spread about 0.41 (${spread.toFixed(3)})`);
  }
});

test("the grain changes once a frame of film and holds between, and the shader seeds it per pixel, never through a sine of the time", () => {
  const frame = 1 / GRAIN.rate;
  assert.equal(grainSeed(3 * frame + 0.002), grainSeed(3 * frame + 0.03), "one frame of film, one seed");
  assert.notEqual(grainSeed(3 * frame + 0.002), grainSeed(4 * frame + 0.002), "the next frame, another");
  const src = gradeSource();
  assert.doesNotMatch(src, /sin\(/, "no sine-of-time hash, which moves the whole pattern when the time changes");
  assert.match(src, /hash13\(vec3\(px, uSeed\)\)/, "the seed is a third coordinate of the hash");
  assert.match(src, /c\.rgb \+= lit \* g \* uAmount/, "and the grain is kept off the black round the stage");
  assert.ok(src.indexOf("c.rgb = mix(lo, hi") < src.indexOf("float g = hash13"), "it is added after the output transform, in the light the eye sees");
});

test("the ring round a card its player controls is brass drawn over the picture; the outline round the card itself is a brass glow", async () => {
  // 2026-11-21: added to the light, under bloom, the ring on the floor read as another of the "neon donuts"
  const { make } = crowd();
  const card = await make("held", "#44aadd");
  assert.equal(card.ring.material.blending, THREE.NormalBlending, "the ring is drawn over the picture");
  assert.equal(card.ring.material.color.getHex(), CONTROL_GOLD, "the ring is brass");
  assert.ok(card.ring.material.opacity < 0.9, "the ring is not at full strength");
  // 2026-11-29, of the outline: "The glow still isn't very bright or attractive ... Maybe we can use a little shader magic to
  // make it feel more impressive without being distractingly bright": light added, in the same brass, at no more than full
  // strength (how bright it may get is held in halo.test.mjs)
  assert.equal(card.halo.material.blending, THREE.AdditiveBlending, "the outline is light added round the card");
  assert.equal(card.halo.material.uniforms.uColour.value.getHex(), CONTROL_GOLD, "in brass");
  assert.ok(card.halo.material.uniforms.uStrength.value <= 1);
});

test("an owner's card is marked by a band of lacquer round its stick in their colour, not by a glowing ring", async () => {
  // Ingram, 2026-11-21: "the neon donuts aren't a great fit for the visuals"
  const { make } = crowd();
  const card = await make("owned", "#44aadd");
  assert.ok(card.band, "an owner's card has the band");
  assert.ok(card.band.parent === card.rod, "on the stick, so it shows only while the stick is out");
  const colour = new THREE.Color("#44aadd");
  assert.equal(card.band.material.color.getHex(), colour.getHex(), "in the owner's own colour");
  const glow = card.band.material.emissive;
  assert.ok(glow.r <= colour.r * BAND_GLOW + 1e-6 && glow.g <= colour.g * BAND_GLOW + 1e-6 && glow.b <= colour.b * BAND_GLOW + 1e-6 && card.band.material.emissiveIntensity <= 1, "painted on: it gives off a little of its colour, never a glow");
  const p = card.band.geometry.parameters;
  assert.ok(p.radiusTop <= STICK.top + 1 && p.radiusBottom <= STICK.top + 1, "and it hugs the stick rather than standing out round it");
  const meshes = [];
  card.rod.traverse((o) => { if (o.isMesh) meshes.push(o); });
  assert.ok(meshes.every((m) => (m.material.emissiveIntensity ?? 0) <= 1), "nothing on the stick glows");
  const nobody = await make("npc", null);
  assert.equal(nobody.band, null, "a card nobody owns carries no band");
});

test("an emote that is replaced frees its material; a card that goes with an emote up frees it too", async () => {
  const { root, make } = crowd();
  const card = await make("a");
  const tex = root.add(new THREE.Texture());
  card.ctx.emoteTexture = async () => tex;
  const before = root.size;
  await card.setEmote("shrug");
  assert.equal(root.size, before + 1, "one sprite material");
  await card.setEmote(null);
  assert.equal(root.size, before, "put away, it is freed");
  await card.setEmote("shrug");
  card.dispose();
  assert.ok(![...root.items].some((x) => x.isSpriteMaterial), "and with the card, whatever it was showing");
});

/* ---------------------------------------------------------------- the shadows */

const card = (over = {}) => ({ id: "a", x: 100, z: -200, lift: 0, lean: 0, yaw: 0, pitch: 0, grip: 0, breathe: 1, squash: 1, down: 0, ...over });

test("a still stage's shadows are not asked for again: a frame with the same cards says nothing is new", () => {
  const w = new ShadowWatch();
  const cards = [card(), card({ id: "b", x: -300 })];
  assert.equal(w.update(cards), true, "the first look is always news");
  for (let i = 0; i < 100; i++) assert.equal(w.update(cards.map((c) => ({ ...c }))), false);
});

test("a card that moves by a step, or leans, or is lifted, or a card that comes or goes, is news", () => {
  const w = new ShadowWatch();
  w.update([card(), card({ id: "b" })]);
  assert.equal(w.update([card({ x: 100 + STEPS.place * 1.2 }), card({ id: "b" })]), true, "a step sideways");
  assert.equal(w.update([card({ x: 100 + STEPS.place * 1.2, grip: 0.2 }), card({ id: "b" })]), true, "a stick coming out");
  assert.equal(w.update([card({ x: 100 + STEPS.place * 1.2, grip: 0.2, lean: 3 }), card({ id: "b" })]), true, "a lean");
  assert.equal(w.update([card({ x: 100 + STEPS.place * 1.2, grip: 0.2, lean: 3, down: 0.5 }), card({ id: "b" })]), true, "a fall");
  const same = [card({ x: 100 + STEPS.place * 1.2, grip: 0.2, lean: 3, down: 0.5 }), card({ id: "b" })];
  assert.equal(w.update(same), false);
  assert.equal(w.update([same[0]]), true, "someone left");
  assert.equal(w.update([same[0], card({ id: "c" })]), true, "someone came");
  assert.equal(w.update([card({ id: "d" }), card({ id: "c" })].map((c, i) => (i ? c : { ...same[0], id: "d" }))), true, "a different person in the same place");
});

test("a card held or walking moves by many steps a frame, so its shadow is drawn at every frame", () => {
  const w = new ShadowWatch();
  w.update([card()]);
  for (let i = 1; i <= 20; i++) assert.equal(w.update([card({ x: 100 + i * 3 })]), true, `a walking card, frame ${i}`);
});

test("the ambient life of a card at rest (its breathing and sway, under a degree) does not ask for new shadows; a hop or a lean of a few degrees does", () => {
  const w = new ShadowWatch();
  w.update([card()]);
  let news = 0;
  // a calm card: breathes 0.6 per cent over about four seconds and sways half a degree, 60 frames a second
  for (let i = 0; i < 600; i++) {
    const t = i / 60;
    if (w.update([card({ breathe: 1 + 0.006 * Math.sin(t * 1.4), lean: 0.5 * Math.sin(t * 2.2) })])) news++;
  }
  assert.ok(news <= 12, `${news} of 600 frames`);
  // a hop (a bouncy card, 6 units up and a lean of 2.5 degrees) is plainly news
  w.update([card()]);
  assert.equal(w.update([card({ lift: 6, lean: 2.5 })]), true);
});

/* ---------------------------------------------------------------- the pixel budget */

test("a window is drawn at the display's own scale, up to the cap and the pixel budget, and never under one to one", () => {
  const high = tierSettings("high");
  const px = (w, h, r) => w * h * r * r;
  assert.equal(pixelRatioFor(1280, 720, 1, high), 1);
  const hers = pixelRatioFor(2560, 1271, 1.5, high);
  assert.ok(hers > 1.3 && hers < 1.32, `Ingram's window (7.3 million pixels at 1.5) is drawn at about 1.31, within the 5.6 million budget: ${hers}`);
  assert.ok(px(2560, 1271, hers) <= high.maxPixels + 1);
  assert.equal(pixelRatioFor(1920, 1080, 1.25, high), 1.25, "full HD at 1.25 is 3.2 million: untouched");
  assert.equal(pixelRatioFor(2560, 1440, 1, high), 1, "a 1440p window at its own scale is untouched");
  const crowded = pixelRatioFor(2560, 1440, 2, high);
  assert.ok(crowded < 2 && crowded > 1.2, `a 1440p window on a display scaled to 2 comes down to ${crowded.toFixed(2)}`);
  assert.ok(px(2560, 1440, crowded) <= high.maxPixels + 1, "and lands within the budget");
  assert.equal(pixelRatioFor(2560, 1440, 3, high), crowded, "the cap of 2 applies before the budget");
  assert.equal(pixelRatioFor(5120, 2880, 1, high), 1, "a window already over the budget is not drawn at less than one to one");
  assert.equal(pixelRatioFor(1280, 720, 0.75, high), 0.75, "a display that asks for less gets less");
  assert.equal(pixelRatioFor(1280, 720, undefined, high), 1, "and one that says nothing gets one to one");
  const low = tierSettings("low");
  assert.equal(pixelRatioFor(2560, 1440, 2, low), 1, "the light stage never draws above one to one");
});

test("only the page is drawn: the last pass blacks out the margin round it, softly, with no grain there, and the vignette is the picture's own", () => {
  // Ingram, 2026-11-21: "show as much of the scene as possible with a margin around the edge to give a little breathing room"
  const src = gradeSource();
  assert.match(src, /c\.rgb \*= framed;/, "outside the page, nothing");
  assert.match(src, /lit \*= framed;/, "and no grain on the margin");
  assert.match(src, /vec2 d = \(vUv - \(uFrame\.xy \+ uFrame\.zw\) \* 0\.5\) \/ max\(uFrame\.zw - uFrame\.xy/, "the vignette darkens towards the picture's own edges");
  assert.match(src, /float a = lo <= 0\.0 \? 1\.0 : smoothstep\(lo, lo \+ f, v\);/, "an edge at or past the window's is not faded");
  const renderer = {
    autoClear: true, autoClearColor: true, autoClearDepth: true, autoClearStencil: true,
    getPixelRatio: () => 1, getRenderTarget: () => null, setRenderTarget() {}, getClearColor: (c) => c, setClearColor() {},
    getClearAlpha: () => 1, clear() {}, clearDepth() {}, render() {}, state: { buffers: { stencil: { setTest() {} } } }
  };
  const post = new Post(renderer, new THREE.Scene(), new THREE.PerspectiveCamera(), { width: 64, height: 32, samples: 0 });
  post.setFrame({ left: 300, top: 40, right: 1900, bottom: 940 }, 2000, 1000, 6);
  const f = post.grain.uniforms.uFrame.value;
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  assert.ok(near(f.x, 0.15) && near(f.y, 0.06) && near(f.z, 0.95) && near(f.w, 0.96), `the page in the pass's own coordinates, 0 at the bottom: ${f.toArray()}`);
  const e = post.grain.uniforms.uFeather.value;
  assert.ok(near(e.x, 0.003) && near(e.y, 0.006), "the soft edge, six pixels each way");
});
