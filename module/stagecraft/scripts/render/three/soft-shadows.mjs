/**
 * Softer, quieter shadows (the 2026-11-21 audit, L1 to L5). Ingram, the same day: "I would rather that shadows were subtle
 * than obviously wrong looking."
 *
 * three.js r186's PCF filter takes five samples on a disc of a fixed radius, turned for each pixel by a noise pattern: the edge
 * of a shadow is a narrow stippled band rather than a soft fall-off, and where a shadow reaches the side of a lamp's view it
 * is cut off in a straight line with no filtering at all. This patches three's shadow shader once, at load:
 *
 *   - **sixteen samples** instead of five, on the same turning disc, so a wider radius gives a smooth edge instead of a grainy one;
 *   - **a fade at the sides of a lamp's view**: a shadow fades out over the last part of what the lamp's shadow map covers
 *     instead of stopping in a straight line. (The far end of a lamp's view is not faded here: a shadow map's depth is not
 *     linear, so a fade near it would also fade a real shadow on the back wall. Its cut is avoided by reaching the far plane
 *     well past the wall, world.mjs.)
 *
 * Only three's PCF variant (the one the stage uses) is changed. It throws when the shader no longer reads as expected, after a
 * three.js upgrade, so the change is noticed (soft-shadows.test.mjs) rather than silently lost.
 */

/** Samples taken for each pixel's shadow, from each lamp. */
export const SHADOW_TAPS = 16;

/** How much of a lamp's shadow map, from each side, a shadow fades out over (a fraction of the map). */
export const SHADOW_EDGE = 0.06;

const MARK = "STAGECRAFT_SOFT_SHADOWS";
const START = "float getShadow( sampler2DShadow shadowMap";
const END = "#elif defined( SHADOWMAP_TYPE_VSM )";
const FIVE_TAPS = /shadow = \(\s*(?:texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( \d, 5, phi \) \* radius, shadowCoord\.z \) \)\s*\+?\s*){5}\) \* 0\.2;/;

const SOFT = `shadow = 0.0;
				for ( int i = 0; i < STAGECRAFT_SHADOW_TAPS; i ++ ) {
					shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, STAGECRAFT_SHADOW_TAPS, phi ) * radius, shadowCoord.z ) );
				}
				shadow /= float( STAGECRAFT_SHADOW_TAPS );
				// fade out towards the sides of the lamp's view instead of stopping in a straight line there
				vec2 stagecraftEdge = min( shadowCoord.xy, 1.0 - shadowCoord.xy );
				shadow = mix( 1.0, shadow, smoothstep( 0.0, STAGECRAFT_SHADOW_EDGE, min( stagecraftEdge.x, stagecraftEdge.y ) ) );`;

/**
 * Patch a ShaderChunk table (three's `THREE.ShaderChunk`) in place. Returns true when it was patched now, false when it already
 * was. Throws when three's PCF shadow function is not where, or not what, it is expected to be.
 */
export function softenShadows(ShaderChunk) {
  const src = ShaderChunk?.shadowmap_pars_fragment;
  if (typeof src !== "string") throw new Error("stagecraft | three.js has no shadowmap_pars_fragment shader chunk: the soft-shadow patch cannot be applied");
  if (src.includes(MARK)) return false;
  const start = src.indexOf(START);
  const end = start < 0 ? -1 : src.indexOf(END, start);
  if (start < 0 || end < 0) throw new Error("stagecraft | three.js's PCF shadow function has moved: the soft-shadow patch no longer fits (render/three/soft-shadows.mjs)");
  const fn = src.slice(start, end);
  if (!FIVE_TAPS.test(fn)) throw new Error("stagecraft | three.js's PCF shadow filter has changed: the soft-shadow patch no longer fits (render/three/soft-shadows.mjs)");
  const defines = `#define ${MARK}\n#define STAGECRAFT_SHADOW_TAPS ${SHADOW_TAPS}\n#define STAGECRAFT_SHADOW_EDGE ${SHADOW_EDGE.toFixed(3)}\n`;
  ShaderChunk.shadowmap_pars_fragment = defines + src.slice(0, start) + fn.replace(FIVE_TAPS, SOFT) + src.slice(end);
  return true;
}
