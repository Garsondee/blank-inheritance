/**
 * The glow round a chosen card, drawn by a shader on a plane just behind the card's face (core/halo.mjs has its numbers and
 * says why). Added light, so it shines on a dark scene and only warms a bright one; its rim, brightest where the gleam
 * passes, is bright enough for the stage's own bloom to catch, and no brighter.
 */
import * as THREE from "three";
import { HALO } from "../../core/halo.mjs";

/** A number as GLSL wants it: always with a point (an interpolated 1 is an int, and smoothstep takes no ints). */
const f = (n) => Number(n).toFixed(4);

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAGMENT = /* glsl */ `
uniform vec2 uSize;
uniform float uPad;
uniform float uRadius;
uniform float uTime;
uniform vec3 uColour;
uniform float uStrength;
varying vec2 vUv;

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 full = uSize + 2.0 * uPad;
  vec2 p = (vUv - 0.5) * full;
  float d = roundBox(p, uSize * 0.5, uRadius);
  if (d < 0.0) discard;
  float rim = smoothstep(${f(HALO.gap - 0.5)}, ${f(HALO.gap + 0.5)}, d) * (1.0 - smoothstep(${f(HALO.gap + HALO.rim - 0.5)}, ${f(HALO.gap + HALO.rim + 0.5)}, d));
  float glow = exp(-d / ${f(HALO.soft)}) * (1.0 - smoothstep(uPad * ${f(HALO.fade[0])}, uPad * ${f(HALO.fade[1])}, d));
  float a = atan(p.y / (uSize.y * 0.5), p.x / (uSize.x * 0.5)) / 6.2831853;
  float s = fract(a - uTime / ${f(HALO.period)});
  float gleam = exp(-pow((s - 0.5) / ${f(HALO.gleam)}, 2.0));
  float breathe = 1.0 - ${f(HALO.breathe)} * (0.5 + 0.5 * sin(uTime * 1.3));
  vec3 rimLight = uColour * rim * (0.85 + 0.75 * gleam);
  vec3 glowLight = mix(uColour, vec3(1.0, 0.78, 0.42), 0.35) * glow * (0.5 + 0.45 * gleam) * breathe;
  gl_FragColor = vec4((rimLight + glowLight) * uStrength, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** The glow's material for a card `w` x `h` units with corners of `radius`, in `colour`. */
export function haloMaterial({ w, h, radius, colour = 0xe9cf8f, strength = 1, pad = HALO.pad }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSize: { value: new THREE.Vector2(w, h) },
      uPad: { value: pad },
      uRadius: { value: radius },
      uTime: { value: 0 },
      uColour: { value: new THREE.Color(colour) },
      uStrength: { value: strength }
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}
