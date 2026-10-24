/**
 * Reading a live lighting cue against the shared clock. Pure (design/stagecraft/lighting.md).
 *
 * A played cue is `{ from, to, t0, fade, rev }`: `from` and `to` are each either a look id (a string, resolved against
 * the built-in library or a scene's own authored ones) or an inline look object — a snapshot of exactly what was
 * showing a moment ago, so pressing GO again before a fade has finished crossfades onward from there rather than
 * jumping back to wherever the interrupted fade started. `t0` is when the fade began on the shared clock (seconds);
 * `fade` is how long it takes (0 is a snap, 30 to 120s is a sneak nobody notices happening). `rev` is a plain counter
 * the GM's own screen bumps on every GO, so a screen can tell "a newer cue arrived" from "the same one sent again"
 * without comparing the rest of the record.
 */

import { effectStrength, identityLook, lookById, mixLooks } from "./looks.mjs";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** A cue's `from`/`to`: a library id resolved against the built-ins and a scene's own looks, or an inline look object used as-is. */
function resolveLook(ref, authoredLooks) {
  if (ref && typeof ref === "object") return ref;
  return lookById(ref, authoredLooks)?.look ?? identityLook();
}

/** How far into a cue's own fade `t` is, 0..1. A cue with no fade at all is instantly at 1 the moment it starts. */
export function cueProgress(cue, t) {
  if (!cue || !Number.isFinite(cue.t0)) return 1;
  const fade = Math.max(0, Number(cue.fade) || 0);
  if (fade <= 0) return t >= cue.t0 ? 1 : 0;
  return clamp((t - cue.t0) / fade, 0, 1);
}

/** The look a stage is actually showing right now: the crossfade between a cue's `from` and `to`. */
export function liveLook(cue, authoredLooks, t) {
  if (!cue) return identityLook();
  const from = resolveLook(cue.from, authoredLooks);
  const to = resolveLook(cue.to, authoredLooks);
  return mixLooks(from, to, cueProgress(cue, t));
}

/**
 * `liveLook`, plus the live strength (0..1) of whatever effect it names at this instant — 0 and "no effect" read the
 * same to a caller that just multiplies by it. `calm` (a player's own Stagecraft setting) always reads 0: nothing here
 * decides whether an effect is ALLOWED, it only ever reports what is actually playing right now.
 */
export function liveLookWithEffect(cue, authoredLooks, t, { calm = false } = {}) {
  const look = liveLook(cue, authoredLooks, t);
  return { look, effectStrength: !calm && look.effect ? effectStrength(look.effect, t) : 0 };
}

/** Has this cue finished fading (true), or is it still moving towards its `to` look? */
export function cueSettled(cue, t) {
  return cueProgress(cue, t) >= 1;
}

/**
 * The record to write for GO (api.lights.play): a crossfade starting now, from exactly what is showing — baked to an
 * inline snapshot rather than left as the previous cue's own `from` id, so a GO pressed mid-fade carries on smoothly
 * instead of snapping back to where the interrupted fade began.
 */
export function cueToPlay(previousCue, authoredLooks, toId, t, { fade = 0, rev = 0 } = {}) {
  const from = previousCue ? liveLook(previousCue, authoredLooks, t) : identityLook();
  return { from, to: toId, t0: t, fade: Math.max(0, Number(fade) || 0), rev };
}
