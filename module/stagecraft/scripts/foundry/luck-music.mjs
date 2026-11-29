/**
 * The Luck Throw's music, and the hush under it (design/stagecraft/luck.md section 4). Her word, 2026-11-29: "fade down
 * the music playing in the scene during the Fade to black and slowly fade in quietly the music I've downloaded."
 *
 * On each screen, as the curtain falls, whatever plays fades down: Foundry's music and ambience channels, by their own
 * master gains (every playlist and ambient sound goes through them), and anything another module plays its own way, by
 * the hook `stagecraft.luckHush` ({ hushed, seconds }), raised for it to answer. Once the wheel is shown, the wheel's
 * own loop fades in slowly, quiet, on the interface channel (which is not hushed), under the effects. On close it fades
 * out, and as the curtain lifts the scene comes back, each channel to the player's own volume setting as it stands then.
 * The numbers are core/luck.mjs#MUSIC.
 */
import { CUE_LEVEL, MUSIC } from "../core/luck.mjs";

const HUSHED = [["music", "globalPlaylistVolume"], ["environment", "globalAmbientVolume"]];
let hushed = false;
let loop = null;           // the wheel's music, playing
let starting = null;       // its load, under way

/** Fade the scene's sound down (true) or back up (false), over `seconds`. */
export function hush(on, seconds) {
  on = !!on;
  if (on === hushed) return;
  hushed = on;
  fadeChannels(on, seconds);
  // a screen whose sound is still locked (no click or key since it loaded) has no channels yet: the hush waits for them,
  // or the first gesture there (a player's grab of the wheel) starts the scene's ambience at full, mid-spin (her word,
  // 2026-11-29: "The background ambience was actually louder during the wheel spin")
  if (on && globalThis.game?.audio?.locked) {
    Promise.resolve(game.audio.unlock).then(() => { if (hushed) fadeChannels(true, 0.05); }).catch(() => {});
  }
  try { Hooks.callAll("stagecraft.luckHush", { hushed: on, seconds }); } catch { /* nobody listening */ }
}

/** Foundry's music and ambience channels, faded to silence or back to the player's own volume. */
function fadeChannels(on, seconds) {
  for (const [name, setting] of HUSHED) {
    const ctx = globalThis.game?.audio?.[name];
    const gain = ctx?.gainNode?.gain;
    if (!gain) continue;
    let to = 0;
    if (!on) { try { to = Math.min(1, Math.max(0, Number(game.settings.get("core", setting)) || 0)); } catch { to = 0.5; } }
    try {
      const t = ctx.currentTime;
      gain.cancelScheduledValues(t);
      gain.setValueAtTime(gain.value, t);
      gain.linearRampToValueAtTime(to, t + Math.max(0.05, seconds));
    } catch { /* a channel that will not fade is left as it is */ }
  }
}

/** Start the wheel's loop, faded in slowly from silence. `src` is its file; none, no music. */
export async function musicIn(src, interfaceVolume) {
  if (!src || loop || starting) return;
  const level = MUSIC.level * CUE_LEVEL * interfaceVolume;
  starting = (async () => {
    try {
      const sound = await foundry.audio.AudioHelper.play({ src, volume: 0, loop: true, channel: "interface" }, false);
      if (!starting) { sound?.stop?.(); return; }   // put away before it had loaded
      loop = sound;
      sound?.fade?.(level, { duration: MUSIC.fadeIn * 1000, from: 0 });
    } catch { /* music that cannot play is simply not heard */ } finally { starting = null; }
  })();
  await starting;
}

/** Fade the wheel's loop out and stop it. */
export function musicOut() {
  starting = null;
  const sound = loop;
  loop = null;
  if (!sound) return;
  try {
    sound.fade?.(0, { duration: MUSIC.fadeOut * 1000 });
    setTimeout(() => { try { sound.stop?.(); } catch { /* already stopped */ } }, MUSIC.fadeOut * 1000 + 100);
  } catch { try { sound.stop?.(); } catch { /* already stopped */ } }
}

/** For checks: is the scene hushed, and is the wheel's music playing? */
export const musicState = () => ({ hushed, playing: !!loop });
