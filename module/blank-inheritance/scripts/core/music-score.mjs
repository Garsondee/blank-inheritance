/**
 * The dynamic-music target mix (design/dynamic-music.md): given a set, which mood and step the GM has chosen, and who
 * is on the stage, which stems should be audible and at what level — plus what changed since the last time, so a
 * client knows what to actually schedule. Pure: no Web Audio, no Foundry. Leitmotif ownership (which card brings which
 * stem in) is a later step's own wiring (design build-order step 8); this file only needs the already-resolved
 * mapping handed to it, as `ownership`.
 */

import { dbToGain } from "./audio-mix.mjs";
import { MUSIC_STEPS } from "./music-transport.mjs";

/** A card held (picked up) brings its own voice forward; everyone else present eases back a little, so the hand on the stage always reads as the loudest thing in the mix. */
export const HELD_BOOST_DB = 4;
export const OTHERS_DUCK_DB = -1.5;

const HELD_BOOST = dbToGain(HELD_BOOST_DB);
const OTHERS_DUCK = dbToGain(OTHERS_DUCK_DB);

/** Which stems of a mood's ladder are "in the mix" at `step`: every stem assigned to that step or any quieter step before it — a louder step keeps building on what the quieter ones already brought in, never swaps them out. */
export function stemsForStep(ladder, step) {
  const idx = MUSIC_STEPS.indexOf(step);
  if (idx < 0) return new Set();
  const out = new Set();
  for (let i = 0; i <= idx; i++) for (const fileName of ladder?.[MUSIC_STEPS[i]] ?? []) out.add(fileName);
  return out;
}

/**
 * The target level (linear gain, 0..1 before the set's own shared gain and the GM's slider) for every stem in a set.
 *
 * - A stem whose ladder step is above the current step is silent.
 * - A stem owned by a card (`ownership`: fileName -> cardId) is silent unless that card is actually present on the
 *   stage — nobody off stage is heard either, the same Law 11 the stage itself already enforces for sight.
 * - The card currently held (`held`, a card id or null) has its own stem(s) boosted; every OTHER audible, owned stem
 *   is ducked a little while something is being held, so picking a card up always reads as a deliberate spotlight.
 * - A stem nobody owns (an unowned pad, say) is unaffected by who is held.
 */
export function targetMix(setDef, { mood, step } = {}, { present = new Set(), held = null, ownership = {} } = {}) {
  const ladder = setDef?.moods?.[mood] ?? setDef?.moods?.default ?? {};
  const inStep = stemsForStep(ladder, step);
  const mix = {};
  for (const stem of setDef?.stems ?? []) {
    const owner = ownership[stem.fileName] ?? null;
    const onStage = !owner || present.has(owner);
    let level = inStep.has(stem.fileName) && onStage ? 1 : 0;
    if (level > 0 && owner) {
      if (owner === held) level *= HELD_BOOST;
      else if (held) level *= OTHERS_DUCK;
    }
    mix[stem.fileName] = level;
  }
  return mix;
}

/**
 * What changed between two target mixes, as actions a client schedules: `enter`/`leave` for a stem whose level moved
 * from/to exactly zero (a layer joining or leaving the mix — this lands on the next bar, never mid-loop, so it is the
 * caller's job to hold an `enter`/`leave` action until `music-transport.mjs#nextChangeBoundary` says it may fire), and
 * `level` for one that stayed audible but changed loudness (a grab boost or a duck — these ride the fader in place,
 * immediately, never re-triggering the stem, since restarting a layer just to turn it up would be heard as a stutter).
 */
export function diffMix(before, after) {
  const actions = [];
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  for (const stem of keys) {
    const b = before?.[stem] ?? 0;
    const a = after?.[stem] ?? 0;
    if (b === a) continue;
    if (b === 0 && a > 0) actions.push({ stem, kind: "enter", level: a });
    else if (b > 0 && a === 0) actions.push({ stem, kind: "leave" });
    else actions.push({ stem, kind: "level", level: a });
  }
  return actions;
}
