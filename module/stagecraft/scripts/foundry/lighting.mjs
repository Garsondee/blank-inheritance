/**
 * The lighting desk, in a Foundry scene (design/stagecraft/lighting.md): playing a look is a write to the scene's own
 * flags, which Foundry sends to every screen; each screen then crossfades from the same two looks over the same
 * shared clock (core/light-cue.mjs), so the whole table sees the same stage at the same moment.
 *
 *   flags.stagecraft.live.light          the live cue: { from, to, t0, fade, rev } (core/light-cue.mjs's own shape)
 *   flags.stagecraft.stage.lighting.looks  the scene's own named looks, same bucket editStage already writes into —
 *                                         "where the scene's author would have put it" (blocking.mjs's own words)
 *
 * Only a GM plays a look or records one.
 */

import { NS, readStage } from "./scene-data.mjs";
import { serially, sharedNow } from "./blocking.mjs";
import { cueToPlay } from "../core/light-cue.mjs";
import { identityLook, withLook } from "../core/looks.mjs";

/** The live cue, or null if nothing has ever been played: the stage is simply "as painted". */
export const lightCueOf = (scene) => scene?.flags?.[NS]?.live?.light ?? null;

/** A scene's own named looks, over the built-in library — the same list core/light-cue.mjs's `authoredLooks` wants. */
export function authoredLooksOf(scene) {
  const { scene: description } = readStage(scene);
  return description?.lighting?.looks ?? [];
}

/**
 * Play a look: GO, in theatre terms. Crossfades from exactly what is showing right now (never from wherever an
 * interrupted fade started — core/light-cue.mjs#cueToPlay), over `fade` seconds (0 is a snap; 30 to 120s is a sneak
 * nobody notices happening). Returns whether it was written. (GM only.)
 */
export function playLook(scene, toId, { fade = 0 } = {}) {
  if (!game.user?.isGM || typeof toId !== "string" || !toId) return Promise.resolve(false);
  return serially(async () => {
    const previous = lightCueOf(scene);
    const authored = authoredLooksOf(scene);
    const cue = cueToPlay(previous, authored, toId, sharedNow(), { fade, rev: (previous?.rev ?? 0) + 1 });
    await scene.update({ [`flags.${NS}.live.light`]: cue });
    Hooks.callAll("stagecraft.light", { scene: scene.id, to: toId, fade, rev: cue.rev });
    return true;
  });
}

/** Blackout: every light out, instantly unless told otherwise. */
export const blackout = (scene, opts = {}) => playLook(scene, "blackout", opts);

/** Restore: back to the painting as painted. */
export const restore = (scene, opts = {}) => playLook(scene, "as-painted", opts);

/**
 * Record: the look showing right now, kept under a name of its own, written into the scene's description (where the
 * scene's author would have put it) so it survives a reload and comes home the same way a kept place does
 * (`stagecraft.keepLook`). A name already used is overwritten, in place, so a GM can tune a look and re-record it under
 * the same name without piling up duplicates. Returns whether it was written. (GM only.)
 */
export function recordLook(scene, id, label, look) {
  if (!game.user?.isGM || typeof id !== "string" || !id) return Promise.resolve(false);
  return serially(async () => {
    const raw = scene?.flags?.[NS]?.stage ?? {};
    const existing = Array.isArray(raw.lighting?.looks) ? raw.lighting.looks : [];
    const entry = { id, label: typeof label === "string" && label ? label : id, look: withLook(identityLook(), look ?? {}) };
    const next = existing.some((l) => l.id === id) ? existing.map((l) => (l.id === id ? entry : l)) : [...existing, entry];
    await scene.update({ [`flags.${NS}.stage.lighting.looks`]: next });
    Hooks.callAll("stagecraft.keepLook", { scene: scene.id, looks: next });
    return true;
  });
}
