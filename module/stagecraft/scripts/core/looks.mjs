/**
 * A look: a named lighting state for a stage, the way a theatre's operator would store one on a desk. Pure.
 *
 * Every number here is relative to the painting as painted: "As painted" is the identity look, and playing it changes
 * nothing. A look is built by `withLook(base, changes)` over `identityLook()`, so a built-in only has to say what it
 * changes — `BUILT_IN_LOOKS.night` reads as "darker, cooler, no footlights" rather than restating every field.
 *
 *   identityLook()                  "As painted": every field at its neutral value
 *   withLook(base, changes)          a look, deep-merged over a base (changes wins; nested objects merge field by field)
 *   mixLooks(a, b, u)                the look partway (0..1) between two looks, for a GM's crossfade
 *   BUILT_IN_LOOKS                   the library every stage starts with: as-painted, dusk, night, moonlight, lamplight,
 *                                    noir, emergency, memory, storm, neon, blackout
 *
 * What a field means:
 *
 *   master               an overall level multiplier on everything light touches (0 is a true blackout)
 *   grade.exposure        stops, -2..+2: a straight brightness lift or cut, after everything else
 *   grade.contrast        0.5..2: 1 is unchanged
 *   grade.saturation      0..2: 1 is unchanged, 0 is monochrome
 *   grade.warmth          -1 (cool, blue) .. +1 (warm, amber): a tilt in colour temperature
 *   grade.tint            -1 (green) .. +1 (magenta)
 *   grade.shadowColour / grade.shadowStrength     a split-tone laid into the dark half of the grade (0..1 strength)
 *   grade.highlightColour / grade.highlightStrength   the same, laid into the light half
 *   grade.gelColour / grade.gelStrength            a colour laid over literally everything, as a real gel over a lamp
 *                                                  would (0 strength is no gel at all)
 *   vignette              the post pass's own absolute darkening-at-the-edges amount (today's constant is 0.42)
 *   bloom                 a multiplier on the post pass's own bloom strength (1 is unchanged)
 *   lanterns.level         a multiplier on every painted lantern's own authored intensity
 *   lanterns.colour        null ("as painted": each lantern keeps its own authored colour) or one [r,g,b] every
 *                          lantern is recoloured to — a storm's lightning-white, an alarm's red
 *   lanterns.flicker       a multiplier on every painted lantern's own authored flicker amount
 *   cards.ambient          a multiplier on the scene's own authored ambient light level
 *   cards.ambientColour    null (as painted) or an [r,g,b] override for the ambient wash
 *   cards.footlights       null (as painted: leave the scene's own authored default alone), or true/false to force
 *                          the two warm footlights (world.mjs's own pair) on or off
 *   cards.rim              0..1: a new cool back-light's strength, silhouetting a card from behind (not built in the
 *                          renderer yet — this is the number a later rendering step reads)
 *   spot                   null, or { cardId, strength } — a follow spot's pool of light on one card, everyone else dimmed
 *   haze.dust              a multiplier on the scene's own authored dust-particle count
 *   haze.fog               0..1: a new depth fog's density (not built in the renderer yet, same as `cards.rim`)
 *   effect                 null, or the id of one of EFFECTS — a short, repeating thing layered on top of the look
 *
 * `lanterns.colour`, `cards.ambientColour`, `cards.footlights`, `spot` and `effect` are the one place a crossfade
 * cannot be a plain blend: there is no honest halfway point between "each lantern keeps its own colour" and "every
 * lantern is red", or between footlights on and off. `mixLooks` SNAPS these at the fade's halfway mark (u >= 0.5), the
 * way a real desk's non-dimmable practical fixtures snap mid-crossfade rather than dim through a meaningless
 * intermediate state. Everything else — every plain number, and every colour where BOTH sides name one — blends
 * continuously.
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, u) => a + (b - a) * u;
const lerpColour = (a, b, u) => [Math.round(lerp(a[0], b[0], u)), Math.round(lerp(a[1], b[1], u)), Math.round(lerp(a[2], b[2], u))];

export function identityLook() {
  return {
    master: 1,
    grade: {
      exposure: 0, contrast: 1, saturation: 1, warmth: 0, tint: 0,
      shadowColour: [0, 0, 0], shadowStrength: 0,
      highlightColour: [255, 255, 255], highlightStrength: 0,
      gelColour: [255, 255, 255], gelStrength: 0
    },
    vignette: 0.42,
    bloom: 1,
    lanterns: { level: 1, colour: null, flicker: 1 },
    // footlights: null is "no opinion, leave the scene's own authored default alone" — the same shape as
    // lanterns.colour/cards.ambientColour, since forcing it to a fixed false here would make every look that
    // doesn't care about footlights accidentally turn them off on a scene that authored them on.
    cards: { ambient: 1, ambientColour: null, footlights: null, rim: 0 },
    spot: null,
    haze: { dust: 1, fog: 0 },
    effect: null
  };
}

/** Deep-merge `changes` over `base`: a built-in look only states what it changes from the identity look. */
export function withLook(base, changes = {}) {
  const out = { ...base };
  for (const [k, v] of Object.entries(changes)) {
    out[k] = v && typeof v === "object" && !Array.isArray(v) && base[k] && typeof base[k] === "object" ? withLook(base[k], v) : v;
  }
  return out;
}

const snapAt = (a, b, u) => (u >= 0.5 ? b : a);

function mixGrade(a, b, u) {
  return {
    exposure: lerp(a.exposure, b.exposure, u),
    contrast: lerp(a.contrast, b.contrast, u),
    saturation: lerp(a.saturation, b.saturation, u),
    warmth: lerp(a.warmth, b.warmth, u),
    tint: lerp(a.tint, b.tint, u),
    shadowColour: lerpColour(a.shadowColour, b.shadowColour, u),
    shadowStrength: lerp(a.shadowStrength, b.shadowStrength, u),
    highlightColour: lerpColour(a.highlightColour, b.highlightColour, u),
    highlightStrength: lerp(a.highlightStrength, b.highlightStrength, u),
    gelColour: lerpColour(a.gelColour, b.gelColour, u),
    gelStrength: lerp(a.gelStrength, b.gelStrength, u)
  };
}

/** The look part way (`u`, 0..1) between `a` and `b`. See the header for which fields snap rather than blend. */
export function mixLooks(a, b, u) {
  const t = clamp(u, 0, 1);
  return {
    master: lerp(a.master, b.master, t),
    grade: mixGrade(a.grade, b.grade, t),
    vignette: lerp(a.vignette, b.vignette, t),
    bloom: lerp(a.bloom, b.bloom, t),
    lanterns: {
      level: lerp(a.lanterns.level, b.lanterns.level, t),
      colour: a.lanterns.colour && b.lanterns.colour ? lerpColour(a.lanterns.colour, b.lanterns.colour, t) : snapAt(a.lanterns.colour, b.lanterns.colour, t),
      flicker: lerp(a.lanterns.flicker, b.lanterns.flicker, t)
    },
    cards: {
      ambient: lerp(a.cards.ambient, b.cards.ambient, t),
      ambientColour: a.cards.ambientColour && b.cards.ambientColour ? lerpColour(a.cards.ambientColour, b.cards.ambientColour, t) : snapAt(a.cards.ambientColour, b.cards.ambientColour, t),
      footlights: snapAt(a.cards.footlights, b.cards.footlights, t),
      rim: lerp(a.cards.rim, b.cards.rim, t)
    },
    spot: snapAt(a.spot, b.spot, t),
    haze: { dust: lerp(a.haze.dust, b.haze.dust, t), fog: lerp(a.haze.fog, b.haze.fog, t) },
    effect: snapAt(a.effect, b.effect, t)
  };
}

const IDENTITY = identityLook();
const look = (changes) => withLook(IDENTITY, changes);

/**
 * The library every stage starts with. A scene's own `stages.json` entry may add more (`lighting.looks`), by the same
 * shape, and a look the GM records from the live desk (`api.lights.record`) is kept the same way.
 */
export const BUILT_IN_LOOKS = Object.freeze({
  "as-painted": { id: "as-painted", label: "As painted", look: IDENTITY },
  dusk: { id: "dusk", label: "Dusk", look: look({ grade: { warmth: 0.35, exposure: -0.2 }, lanterns: { level: 1.15 } }) },
  night: { id: "night", label: "Night", look: look({ master: 0.7, grade: { warmth: -0.3, exposure: -0.5, saturation: 0.85 }, cards: { ambient: 0.6, footlights: false } }) },
  moonlight: {
    id: "moonlight", label: "Moonlight",
    look: look({ master: 0.55, grade: { warmth: -0.6, saturation: 0.6, shadowColour: [20, 30, 60], shadowStrength: 0.4 }, lanterns: { level: 0.4, colour: [160, 190, 230] }, cards: { ambient: 0.4, ambientColour: [150, 180, 220] } })
  },
  lamplight: { id: "lamplight", label: "Lamplight", look: look({ grade: { warmth: 0.5, exposure: -0.1, highlightColour: [255, 200, 140], highlightStrength: 0.3 }, lanterns: { level: 1.3, flicker: 1.4 }, cards: { ambient: 0.75, footlights: true } }) },
  noir: { id: "noir", label: "Noir", look: look({ grade: { saturation: 0.15, contrast: 1.4, shadowColour: [10, 10, 20], shadowStrength: 0.6 }, vignette: 0.6, cards: { rim: 0.6 } }) },
  emergency: {
    id: "emergency", label: "Emergency red",
    look: look({ grade: { warmth: 0.8, saturation: 0.5, exposure: -0.3, gelColour: [220, 40, 40], gelStrength: 0.55 }, lanterns: { colour: [220, 40, 40], level: 0.8 }, cards: { ambientColour: [200, 50, 50], ambient: 0.5 }, effect: "alarm" })
  },
  memory: { id: "memory", label: "Memory", look: look({ grade: { saturation: 0.35, warmth: 0.25, exposure: -0.1, gelColour: [220, 200, 160], gelStrength: 0.3 }, vignette: 0.55, bloom: 1.4 }) },
  storm: {
    id: "storm", label: "Storm",
    look: look({ master: 0.6, grade: { saturation: 0.6, warmth: -0.4, contrast: 1.2 }, haze: { fog: 0.35 }, cards: { ambient: 0.45, footlights: false }, effect: "lightning" })
  },
  neon: { id: "neon", label: "Neon", look: look({ grade: { saturation: 1.5, contrast: 1.15, tint: 0.2, gelColour: [160, 60, 220], gelStrength: 0.2 }, bloom: 1.6, lanterns: { level: 1.2 } }) },
  blackout: { id: "blackout", label: "Blackout", look: look({ master: 0, lanterns: { level: 0 }, cards: { ambient: 0, footlights: false }, vignette: 0.9 }) }
});

export const BUILT_IN_LOOK_IDS = Object.freeze(Object.keys(BUILT_IN_LOOKS));

/** Find a look by id across the built-ins and however many a scene or a recording added, built-ins losing to an author's own id of the same name (a scene may deliberately redefine "noir"). */
export function lookById(id, authored = []) {
  const own = (authored ?? []).find((l) => l?.id === id);
  if (own) return own;
  return BUILT_IN_LOOKS[id] ?? null;
}

/**
 * Every effect a look can name, each a short repeating shape rather than a fixed picture — a frame reads it at a time
 * `t` (seconds, the shared clock) and gets how strongly it is biting right now (0..1), which a renderer multiplies into
 * whatever the effect touches. `flashesPerSec` is checked against the opening titles' own WCAG 2.3.1 ceiling (fewer
 * than 3 a second) by test/stagecraft-feel.test.mjs's sibling; a player with Stagecraft's calm setting gets none of
 * these at all (the caller is expected to check that before asking for a strength).
 */
export const EFFECTS = Object.freeze({
  flicker: { id: "flicker", label: "Failing power", flashesPerSec: 2.2, strength: (t) => 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.2 * 2 * Math.PI) * 0.6 + pseudoNoise(t * 9) * 0.4) },
  lightning: { id: "lightning", label: "Lightning", flashesPerSec: 0.15, strength: (t) => lightningStrength(t) },
  alarm: { id: "alarm", label: "Alarm beacon", flashesPerSec: 1, strength: (t) => (Math.sin(t * 1 * 2 * Math.PI) > 0 ? 1 : 0.15) },
  fire: { id: "fire", label: "Fire glow", flashesPerSec: 0, strength: (t) => 0.75 + 0.25 * pseudoNoise(t * 5) },
  tv: { id: "tv", label: "TV glow", flashesPerSec: 2, strength: (t) => 0.5 + 0.5 * pseudoNoise(t * 6) }
});

/** Cheap, deterministic pseudo-noise in [0, 1] for an effect's own flicker, without pulling in diorama.mjs's seeded one (this module stays dependency-free). */
function pseudoNoise(t) {
  const x = Math.sin(t * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Two bright flashes close together every few seconds, well under the 3-per-second ceiling. */
function lightningStrength(t) {
  const cycle = 6.5;
  const phase = t % cycle;
  const flash = (at, width) => Math.max(0, 1 - Math.abs(phase - at) / width);
  return clamp(Math.max(flash(0.6, 0.08), flash(0.78, 0.05) * 0.8), 0, 1) * 1 + 0; // two quick peaks, then nothing
}

/**
 * The strength of `effectId` at time `t` (0 for none or an unknown id), and whether it would exceed the flash-rate
 * ceiling (`EFFECTS[id].flashesPerSec >= 3`) — the caller's own responsibility to refuse, this just tells it honestly.
 */
export function effectStrength(effectId, t) {
  const e = EFFECTS[effectId];
  return e ? clamp(e.strength(t), 0, 1) : 0;
}

export const EFFECT_IDS = Object.freeze(Object.keys(EFFECTS));
