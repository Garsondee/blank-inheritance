/**
 * Each player's own sound levels, set before anything else (Ingram, 2026-11-29: "before that we should show them a
 * different dialogue that lets them adjust on a per player basis their volume levels and ideally this dialogue would allow
 * them to hear what it would be like with both a relatively quiet and relatively loud music track so that they can adjust
 * the music and other effects to be just audible enough so that they can still think clearly. Audio level personal
 * calibration dialogue please."). Pure: the channels, and which sounds of the game's own library to play as previews.
 * The window is foundry/sound-levels.mjs.
 */

/**
 * The three channels the game plays on, each Foundry's own per-browser volume (client settings), so it is per player and
 * per computer. Everything follows them: Foundry's playlists and sounds by their channel's master gain, the adventure's
 * mixer after it (audio-engine.mjs: its music stems connect to the music channel's own gain since 2026-11-29, and its
 * stings copy that gain), and Stagecraft's Luck Throw on the interface channel.
 */
export const SOUND_CHANNELS = Object.freeze([
  Object.freeze({ id: "music", setting: "globalPlaylistVolume", context: "music" }),
  Object.freeze({ id: "ambience", setting: "globalAmbientVolume", context: "environment" }),
  Object.freeze({ id: "effects", setting: "globalInterfaceVolume", context: "interface" })
]);

/** Does this screen open the dialogue by itself as it comes in? A player's, until they have set their levels once. */
export function opensByItself({ isGM = false, done = false } = {}) {
  return !isGM && !done;
}

const QUIET_CATEGORIES = Object.freeze(["relaxed", "thoughtful", "sad"]);
const LOUD_CATEGORIES = Object.freeze(["battle", "extreme-dramatic", "final-battle", "disaster"]);
const AMBIENCE_CATEGORIES = Object.freeze(["crowd", "city"]);

/** How loud a track's loudest stretch plays, as encoded: its loudest three seconds plus the gain the encoder gave it. */
export const peakOf = (a) => (Number(a?.analysis?.maxShortTermLufs) || -99) + (Number(a?.encode?.gainDb) || 0);

const playable = (a) => !!a?.encode?.path && a.status !== "rejected";

/**
 * The previews, from the game's own library (what will really play at the table): the quietest calm track and the loudest
 * battle track by their loudest stretch (every music file is brought to the same overall loudness, so the peaks are what
 * differ), an ambience bed of voices (a crowd or a city), and an interface sound. Ids, or null where none is there.
 */
export function calibrationPicks(assets = []) {
  const list = assets.filter(playable);
  const kind = (k) => list.filter((a) => a.proposal?.kind === k);
  const music = kind("music");
  const byPeak = (xs) => [...xs].sort((a, b) => peakOf(a) - peakOf(b) || String(a.id).localeCompare(String(b.id)));
  const quiet = byPeak(music.filter((a) => QUIET_CATEGORIES.includes(a.proposal?.category)))[0] ?? null;
  const loud = byPeak(music.filter((a) => LOUD_CATEGORIES.includes(a.proposal?.category))).at(-1) ?? null;
  // an ambience bed in the middle of its kind's loudness: a fair sample of what plays under a scene
  const beds = byPeak(kind("ambience").filter((a) => AMBIENCE_CATEGORIES.includes(a.proposal?.category)));
  const ambience = beds.length ? beds[Math.floor(beds.length / 2)] : null;
  const effect = [...kind("interface")].sort((a, b) => String(a.id).localeCompare(String(b.id)))[0] ?? null;
  return { quiet: quiet?.id ?? null, loud: loud?.id ?? null, ambience: ambience?.id ?? null, effect: effect?.id ?? null };
}

/** A slider's position for a volume, and back: Foundry's own curve (AudioHelper.volumeToInput / inputToVolume, order 1.5). */
export const volumeToInput = (v) => Math.pow(Math.max(0, Math.min(1, Number(v) || 0)), 1 / 1.5);
export const inputToVolume = (x) => Math.pow(Math.max(0, Math.min(1, Number(x) || 0)), 1.5);
