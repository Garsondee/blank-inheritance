// Softer, quieter shadows (render/three/soft-shadows.mjs, render/three/world.mjs; the 2026-11-21 audit, L1 to L5). Ingram:
// "I would rather that shadows were subtle than obviously wrong looking." These hold the patch to the three.js the module
// ships (so an upgrade that moves the shader is noticed here, not lost) and the shadow settings to their quieter values.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { softenShadows, SHADOW_TAPS, SHADOW_EDGE } from "../scripts/render/three/soft-shadows.mjs";
import { SHADOWS } from "../scripts/render/three/world.mjs";

const PRISTINE = THREE.ShaderChunk.shadowmap_pars_fragment;            // read before anything here loads the renderer
const fresh = () => ({ shadowmap_pars_fragment: PRISTINE });

test("the patch fits the shipped three.js: sixteen samples where there were five, and a fade at the sides of a lamp's view", () => {
  const chunks = fresh();
  assert.equal(softenShadows(chunks), true);
  const src = chunks.shadowmap_pars_fragment;
  assert.ok(src.includes(`#define STAGECRAFT_SHADOW_TAPS ${SHADOW_TAPS}`));
  assert.ok(src.includes("vogelDiskSample( i, STAGECRAFT_SHADOW_TAPS, phi )"), "the samples come from the same turning disc, sixteen of them");
  const start = src.indexOf("float getShadow( sampler2DShadow shadowMap");
  const pcf = src.slice(start, src.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )", start));
  assert.ok(!/vogelDiskSample\( \d, 5, phi \)/.test(pcf), "and the lamps' five-sample filter is gone (point lights, which the stage does not use, keep theirs)");
  assert.ok(src.includes("smoothstep( 0.0, STAGECRAFT_SHADOW_EDGE"), "a shadow fades out at the sides of the lamp's view");
  assert.ok(src.includes(`#define STAGECRAFT_SHADOW_EDGE ${SHADOW_EDGE.toFixed(3)}`));
  // only the PCF variant changed: the VSM and basic variants still read as three wrote them
  const vsm = src.slice(src.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )"));
  assert.ok(!vsm.slice(0, vsm.indexOf("#else")).includes("STAGECRAFT_SHADOW_TAPS"));
});

test("patching twice changes nothing the second time, and a shader that no longer fits is refused loudly", () => {
  const chunks = fresh();
  softenShadows(chunks);
  const once = chunks.shadowmap_pars_fragment;
  assert.equal(softenShadows(chunks), false);
  assert.equal(chunks.shadowmap_pars_fragment, once);
  assert.throws(() => softenShadows({ shadowmap_pars_fragment: "float getShadow( sampler2DShadow shadowMap ) { return 1.0; }\n#elif defined( SHADOWMAP_TYPE_VSM )" }), /no longer fits/);
  assert.throws(() => softenShadows({}), /no shadowmap_pars_fragment/);
});

test("the module patches three's own chunk when the stage's renderer is loaded", async () => {
  await import("../scripts/render/three/backend.mjs");
  assert.ok(THREE.ShaderChunk.shadowmap_pars_fragment.includes("STAGECRAFT_SOFT_SHADOWS"));
});

test("shadows are quieter: a lamp darkens about half as much, footlights a third, edges are wider, and no lamp's view ends before the wall", () => {
  assert.ok(SHADOWS.lamp.intensity > 0.3 && SHADOWS.lamp.intensity <= 0.6);
  assert.ok(SHADOWS.foot.intensity > 0.2 && SHADOWS.foot.intensity <= 0.4, "the footlights throw the longest shadows, so the faintest");
  assert.ok(SHADOWS.lamp.radius > 5 && SHADOWS.foot.radius > 4, "wider than the old radii of 5 and 4 texels");
  // the back wall stands at z -2300 and spans x -3500..3500, y 0..2600; a footlight at (640, h, 360) must see all of it within its far plane
  const corner = Math.hypot(3500 + 640, 2600 - SHADOWS.footHeight, 2300 + 360);
  assert.ok(SHADOWS.foot.far > corner, `the footlights' view reaches past the wall's far corner (${Math.round(corner)})`);
  assert.ok(SHADOWS.lamp.far >= 6000);
  assert.ok(SHADOWS.footHeight >= 150, "footlights above the floor's height of a card's foot, so no card lays a spike of shadow along the floor");
});
