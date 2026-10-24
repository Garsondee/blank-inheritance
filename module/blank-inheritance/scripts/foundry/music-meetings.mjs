/**
 * "Two themes meet" (design/dynamic-music.md): the `meet` cue step's own decision between the two cases the
 * design describes. If `tools/audio-pipeline/conform-music.mjs` has already conformed the visiting set onto the
 * host's own grid, the visitor is LAYERED in (setMeeting — every client reads `musicState.meeting` the same way
 * mood/step already work, foundry/music-engine.mjs is what actually schedules it). Otherwise the host HANDS OFF
 * to the visitor's own theme at the next phrase of the host's own grid, rather than cutting it off mid-bar.
 *
 * The handoff is a deferred, perfectly ordinary score change (core/music-director.mjs#requestChange's own
 * already-correct instant-swap path) — not a second, parallel transition state of its own. The wait itself IS
 * the quantising: nothing needs to know a handoff is pending until the moment it actually happens, the same way
 * nothing needs to know in advance that a sting is about to duck the beds. The one real cost is that this timer
 * lives only on the acting GM's own client: if that page closes or reloads mid-wait, the handoff silently does
 * not happen (the host keeps playing, exactly as if `meet` had never been called) rather than firing late or out
 * of order — graceful, not silent-and-wrong, and the cue can simply be run again.
 */

import { fetchModuleJson } from "./io.mjs";
import { nextChangeBoundary } from "../core/music-transport.mjs";
import { MOOD_PHRASE_BARS } from "../core/music-director.mjs";
import { currentMusicState, playScore, setMeeting } from "./music-director.mjs";

const MUSIC_DIR = "data/campaign/audio/music";
const sharedNow = () => (globalThis.game?.time?.serverTime ?? Date.now()) / 1000;

async function fetchOptional(path, fallback) {
  try {
    return await fetchModuleJson(path);
  } catch {
    return fallback;
  }
}

/** Does a conformed copy of `visitorSlug` exist already retimed onto `hostSlug`'s own grid? */
async function conformedPairExists(visitorSlug, hostSlug) {
  if (!hostSlug) return false;
  const conformed = await fetchOptional(`${MUSIC_DIR}/conformed.json`, { pairs: {} });
  return Boolean(conformed.pairs?.[`${visitorSlug}>>:${hostSlug}`]);
}

/**
 * GM only. `visitorSlug`'s own theme wants to meet whatever is playing now. Resolves to `{ layered: true }` once
 * the layer is live, or `{ handoff: true, at }` once the deferred score change is scheduled — or `null` if there
 * is nothing playing to meet at all (a plain `score` cue is what starts the first one).
 */
export async function meet(visitorSlug, { mood = "default", step = "hush" } = {}) {
  if (!game.user?.isGM) return null;
  const host = currentMusicState();
  if (!host.score) return null; // nothing playing yet: meet() is for a SECOND theme, not the first

  if (await conformedPairExists(visitorSlug, host.score)) {
    await setMeeting(visitorSlug, { mood, step });
    return { layered: true };
  }

  const analysis = await fetchModuleJson(`${MUSIC_DIR}/analysis.json`);
  const visitor = analysis.sets?.find((s) => s.slug === visitorSlug);
  if (!visitor) { console.warn(`Blank Inheritance | meet: no set "${visitorSlug}" in analysis.json`); return null; }

  const now = sharedNow();
  const at = Number.isFinite(host.epoch) && Number.isFinite(host.bpm) ? nextChangeBoundary(host.epoch, host.bpm, MOOD_PHRASE_BARS, now, 0.5) : now;
  setTimeout(() => { playScore(visitorSlug, visitor.bpm, { mood, step }); }, Math.max(0, (at - now) * 1000));
  return { handoff: true, at };
}

/** GM only. Stop layering a meeting; does nothing to a pending handoff (there is nothing stateful to stop — see the file header). */
export const stopMeeting = () => setMeeting(null);
