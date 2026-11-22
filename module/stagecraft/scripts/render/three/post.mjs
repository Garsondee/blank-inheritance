/**
 * Post-processing: bloom for the lanterns, then a colour grade, a vignette, a little grain and the output transform in
 * one pass. Skipped altogether on the low tier. The composer owns two render targets, which are the largest thing in
 * video memory.
 *
 * Made cheaper 2026-10-04 (chalk.md §11.4; measured in the real Foundry, 3840 x 1906, 7.2 ms of graphics card a frame): the grain
 * was a full-screen pass of its own (1.3 ms) and so was the output transform; they are one pass now. The bloom (2.1 ms) is
 * worked out at half the size in each direction: it is a soft glow round the lanterns, which looks the same from a quarter
 * of the pixels.
 *
 * The lighting desk's grade (design/stagecraft/lighting.md; core/looks.mjs) is folded into this SAME pass rather than a
 * pass of its own, for the same reason the grain and the output transform already are: every extra pass is a full-screen
 * read and write, and a plain grade (exposure, contrast, saturation, a warmth/tint push, a split-tone, a gel) is a few
 * cheap ALU ops once the pixel is already in a register. `setGrade` writes the uniforms every time a look changes; it
 * never touches the shader source, so nothing here is ever recompiled.
 */

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

/**
 * The film's grain (Ingram, 2026-11-21: "The grain is currently very wrong, it's more like a scrolling texture than evolving
 * grain"). It was `fract(sin(dot(p, k) + time) * 43758)`: adding the time inside the sine is the same as moving every pixel
 * along one direction, so each new frame of grain was the last one slid over. Now each frame of grain is drawn afresh from a
 * hash of the pixel AND a seed that jumps every frame of film (`grainSeed`), so no two frames are related: it boils, as film
 * grain does. It is added after the output transform, in the light the eye sees, strongest in the middle tones and faint in
 * the shadows and highlights (added in linear light, as before, it speckled the shadows), and never on the black round the
 * stage, which stays clean.
 */
export const GRAIN = Object.freeze({ rate: 24, amount: 0.017, cycle: 4093 });

/** The grain's seed at time `t` (seconds): one for each frame of film, jumping, never in step with the last. */
export const grainSeed = (t) => ((Math.floor(Math.max(0, t) * GRAIN.rate) % GRAIN.cycle) * 7.31) % 1000 + 1;

/**
 * "Hash without Sine" (Dave Hoskins, MIT): the shader's hash13, in JavaScript for the tests, rounded to single precision at
 * every step as a graphics card computes it (the old sine hash went wrong there: at a pixel a thousand across, the sine's
 * argument is only kept to a hundredth or so, and the pattern that left moved with the time).
 */
export function grainHash(x, y, z) {
  const f = Math.fround;
  const fract = (v) => f(v - Math.floor(v));
  let px = fract(f(x * 0.1031)), py = fract(f(y * 0.1031)), pz = fract(f(z * 0.1031));
  const d = f(f(f(px * f(pz + 31.32)) + f(py * f(py + 31.32))) + f(pz * f(px + 31.32)));
  px = f(px + d); py = f(py + d); pz = f(pz + d);
  return fract(f(f(px + py) * pz));
}

const film = {
  uniforms: {
    tDiffuse: { value: null }, uSeed: { value: 1 }, uAmount: { value: GRAIN.amount }, uVig: { value: 0.42 }, uRes: { value: new THREE.Vector2(2560, 1440) },
    uMaster: { value: 1 }, uExposure: { value: 0 }, uContrast: { value: 1 }, uSaturation: { value: 1 }, uWarmth: { value: 0 }, uTint: { value: 0 },
    uShadowBias: { value: new THREE.Vector3(0, 0, 0) }, uShadowStrength: { value: 0 },
    uHighlightBias: { value: new THREE.Vector3(0, 0, 0) }, uHighlightStrength: { value: 0 },
    uGelColour: { value: new THREE.Vector3(1, 1, 1) }, uGelStrength: { value: 0 },
    uFrame: { value: new THREE.Vector4(0, 0, 1, 1) }, uFeather: { value: new THREE.Vector2(0, 0) }
  },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uSeed; uniform float uAmount; uniform float uVig; uniform vec2 uRes; varying vec2 vUv;
    uniform float uMaster, uExposure, uContrast, uSaturation, uWarmth, uTint, uShadowStrength, uHighlightStrength, uGelStrength;
    uniform vec3 uShadowBias, uHighlightBias, uGelColour;
    // the page on the window (core/look.mjs pageFrame), in this pass's own coordinates (0 at the bottom), and how far its edges fade
    uniform vec4 uFrame; uniform vec2 uFeather;
    float edgeIn(float v, float lo, float hi, float f) {
      float a = lo <= 0.0 ? 1.0 : smoothstep(lo, lo + f, v);
      float b = hi >= 1.0 ? 1.0 : 1.0 - smoothstep(hi - f, hi, v);
      return a * b;
    }
    // a fresh value for every pixel and every seed, unrelated to its neighbours or to the last seed (GRAIN, above)
    float hash13(vec3 p3){ p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      // Where nothing was drawn (the black round the stage, when a window is wider or taller than the painting, and the
      // band the players' deck stands on) stays black under every look: the grade's colour pushes are offsets, and an
      // offset turned that black into a red slab at dusk and a navy one at night (seen 2026-11-21). Exactly black is
      // nothing drawn; the darkest paint still carries some light, so the painting is graded as before.
      float lit = smoothstep(0.0, 0.004, max(max(c.r, c.g), c.b));
      // The lighting desk's grade, in linear light, cheapest terms first.
      c.rgb *= pow(2.0, uExposure);
      c.rgb = mix(c.rgb, (c.rgb - 0.5) * uContrast + 0.5, lit);
      float luma = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(luma), c.rgb, uSaturation);
      c.rgb += lit * vec3(uWarmth * 0.1, uTint * 0.05, -uWarmth * 0.1 - uTint * 0.03);
      c.rgb += lit * uShadowBias * uShadowStrength * (1.0 - smoothstep(0.0, 0.6, luma)) * 0.4;
      c.rgb += lit * uHighlightBias * uHighlightStrength * smoothstep(0.4, 1.0, luma) * 0.4;
      c.rgb = mix(c.rgb, c.rgb * uGelColour, uGelStrength);
      c.rgb *= uMaster;
      // the vignette darkens towards the picture's own edges, wherever the picture stands on the window
      vec2 d = (vUv - (uFrame.xy + uFrame.zw) * 0.5) / max(uFrame.zw - uFrame.xy, vec2(1e-3)); float v = smoothstep(0.95, 0.35, length(d * vec2(1.05, 1.0)));
      c.rgb *= mix(1.0 - uVig, 1.0, v);
      // and only the page is drawn: the margin round it is black, so the scene's own edges show (2026-11-21)
      float framed = edgeIn(vUv.x, uFrame.x, uFrame.z, uFeather.x) * edgeIn(vUv.y, uFrame.y, uFrame.w, uFeather.y);
      c.rgb *= framed;
      lit *= framed;
      // the output transform (what three's OutputPass did in a pass of its own, a full-screen read and write): linear to sRGB
      vec3 lo = c.rgb * 12.92;
      vec3 hi = 1.055 * pow(max(c.rgb, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
      c.rgb = mix(lo, hi, step(vec3(0.0031308), c.rgb));
      // the grain, in the light the eye sees: two hashes make it fall off softly (a triangle, not a flat spread), and it is
      // strongest in the middle tones, as film's is
      vec2 px = floor(vUv * uRes);
      float g = hash13(vec3(px, uSeed)) + hash13(vec3(px + 17.0, uSeed + 3.1)) - 1.0;
      float tone = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb += lit * g * uAmount * (0.35 + 2.6 * tone * (1.0 - tone));
      gl_FragColor = c;
    }`
};

const BLOOM_SCALE = 2;               // the bloom is worked out at this fraction of the size, each way
// how strong the glow round bright things is (Ingram, 2026-10-04: loved, but too strong: it was 0.32 strength, 0.55 radius, threshold 0.82)
export const BLOOM = Object.freeze({ strength: 0.17, radius: 0.45, threshold: 0.9 });

/** The grade's own shader source, for the tests (test/three-resources.test.mjs): what it does to black is a rule. */
export const gradeSource = () => film.fragmentShader;

export class Post {
  constructor(renderer, scene, camera, { width, height, samples }) {
    this.target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples });
    this.composer = new EffectComposer(renderer, this.target);
    this.composer.setPixelRatio(1);
    this.composer.setSize(width, height);
    this.composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(Math.ceil(width / BLOOM_SCALE), Math.ceil(height / BLOOM_SCALE)), BLOOM.strength, BLOOM.radius, BLOOM.threshold);
    const bloomSize = this.bloom.setSize.bind(this.bloom);
    this.bloom.setSize = (w, h) => bloomSize(Math.ceil(w / BLOOM_SCALE), Math.ceil(h / BLOOM_SCALE));      // the composer sets the pass to the full size
    this.composer.addPass(this.bloom);
    this.grain = new ShaderPass(film);
    this.grain.uniforms.uRes.value.set(width, height);
    // The last pass draws to the screen, so it has nothing to hand on. Left to the default, the composer swaps its two full-size
    // buffers after it and the frames take turns between them, so both are allocated (each 4x multisampled half-float colour,
    // multisampled depth and a resolve texture: 56 bytes a pixel, about 410 MB at 3840 x 1907) where one does (audit 2026-11-21,
    // P1). Without the swap every frame draws into the same one and the other is never allocated.
    this.grain.needsSwap = false;
    this.composer.addPass(this.grain);
  }

  /** The buffer the stage is drawn into, the only one the chain ever binds: shaders are built for it (backend.mjs `#compileFor`). */
  get drawTarget() {
    return this.composer.readBuffer;
  }

  setSize(width, height) {
    this.composer.setSize(width, height);
    this.bloom.resolution.set(Math.ceil(width / BLOOM_SCALE), Math.ceil(height / BLOOM_SCALE));
    this.grain.uniforms.uRes.value.set(width, height);
  }

  /**
   * Where the page stands on the window (`frame`, window pixels: core/look.mjs pageFrame) in a window `vw` x `vh`: only it
   * is drawn, its edges fading over `feather` pixels, and the vignette is measured from its edges.
   */
  setFrame(frame, vw, vh, feather = 6) {
    if (!frame || !(vw > 0) || !(vh > 0)) return;
    this.grain.uniforms.uFrame.value.set(frame.left / vw, 1 - frame.bottom / vh, frame.right / vw, 1 - frame.top / vh);
    this.grain.uniforms.uFeather.value.set(feather / vw, feather / vh);
  }

  /** Calm mode: no grain shimmer and a steadier bloom. */
  setCalm(calm) {
    this.grain.uniforms.uAmount.value = calm ? 0 : GRAIN.amount;
  }

  /** The lighting desk's resolved look (core/looks.mjs), written into the grade pass's uniforms. Never recompiles a shader. */
  setGrade(look) {
    const u = this.grain.uniforms;
    const bias = (c) => [((c[0] ?? 128) / 255 - 0.5) * 2, ((c[1] ?? 128) / 255 - 0.5) * 2, ((c[2] ?? 128) / 255 - 0.5) * 2];
    u.uMaster.value = look.master;
    u.uVig.value = look.vignette;
    u.uExposure.value = look.grade.exposure;
    u.uContrast.value = look.grade.contrast;
    u.uSaturation.value = look.grade.saturation;
    u.uWarmth.value = look.grade.warmth;
    u.uTint.value = look.grade.tint;
    u.uShadowBias.value.set(...bias(look.grade.shadowColour));
    u.uShadowStrength.value = look.grade.shadowStrength;
    u.uHighlightBias.value.set(...bias(look.grade.highlightColour));
    u.uHighlightStrength.value = look.grade.highlightStrength;
    const gel = look.grade.gelColour;
    u.uGelColour.value.set((gel[0] ?? 255) / 255, (gel[1] ?? 255) / 255, (gel[2] ?? 255) / 255);
    u.uGelStrength.value = look.grade.gelStrength;
    this.bloom.strength = BLOOM.strength * look.bloom;
  }

  render(t) {
    this.grain.uniforms.uSeed.value = grainSeed(t);
    this.composer.render();
  }

  dispose() {
    this.composer.dispose?.();
    this.target.dispose();
    for (const pass of this.composer.passes) pass.dispose?.();
  }
}
