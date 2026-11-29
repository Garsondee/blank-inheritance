/**
 * Your sound levels: the first thing a player sees, before the Induction panel, and any time after (Ingram, 2026-11-29:
 * "before that we should show them a different dialogue that lets them adjust on a per player basis their volume levels
 * and ideally this dialogue would allow them to hear what it would be like with both a relatively quiet and relatively
 * loud music track so that they can adjust the music and other effects to be just audible enough so that they can still
 * think clearly. Audio level personal calibration dialogue please.").
 *
 * Its first button turns the sound on: a browser plays nothing on a page until a click there, and a screen that had none
 * yet was where a Luck Throw's hush went missing the same day. Then three sliders, one for each channel the game plays on
 * (core/sound-levels.mjs#SOUND_CHANNELS), each Foundry's own per-browser volume, set as it moves; and previews from the
 * game's own library, played exactly as the game plays them, so what a player sets is what they will hear. Done remembers
 * it on this browser (a client setting) and goes on to the Induction panel for a player with no character yet.
 *
 * Reopened from the module's settings (Configure Settings, "Set my sound levels"), and the GM can send it to every player
 * again (the palette's "Ask everyone to set their sound levels", foundry/director-palette.mjs).
 */
import { SOUND_CHANNELS, calibrationPicks, inputToVolume, opensByItself, volumeToInput } from "../core/sound-levels.mjs";
import { assetFor, loadAudio, srcFor } from "./audio-store.mjs";
import { broadcastAudio, onAudioMessage } from "./audio-engine.mjs";

const MODULE_ID = "blank-inheritance";
const SETTING_DONE = "soundLevelsDone";
const TEMPLATE = `modules/${MODULE_ID}/templates/sound-levels/sound-levels.hbs`;
// the dialogue's words, by their key under SoundLevels (test/sound-levels.test.mjs holds every one of them to lang/en.json)
const WORDS = ["BLANKINHERITANCE", "SoundLevels"].join(".");
const say = (key, data) => (data ? game.i18n.format(`${WORDS}.${key}`, data) : game.i18n.localize(`${WORDS}.${key}`));

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** The client setting that says this browser's player has set their levels, and the menu that reopens the dialogue. */
export function registerSoundLevels() {
  game.settings.register(MODULE_ID, SETTING_DONE, { scope: "client", config: false, type: Boolean, default: false });
  game.settings.registerMenu(MODULE_ID, "soundLevelsMenu", {
    name: "BLANKINHERITANCE.SoundLevels.MenuName",
    label: "BLANKINHERITANCE.SoundLevels.MenuLabel",
    hint: "BLANKINHERITANCE.SoundLevels.MenuHint",
    icon: "fa-solid fa-sliders",
    type: SoundLevels,
    restricted: false
  });
  // the GM's "ask everyone again": every player's screen opens it
  onAudioMessage("audio.soundLevels", () => { if (!game.user?.isGM) openSoundLevels(); });
}

/** Has this browser's player set their levels? */
export const soundLevelsDone = () => { try { return game.settings.get(MODULE_ID, SETTING_DONE) === true; } catch { return false; } };

/**
 * As a player comes in: the dialogue first if they have not set their levels on this browser, then `next` (the Induction
 * panel, for a player with no character). Returns whether it opened.
 */
export function arriveAtSoundLevels(next = null) {
  if (!opensByItself({ isGM: !!game.user?.isGM, done: soundLevelsDone() })) return false;
  openSoundLevels({ next });
  return true;
}

let active = null;

/** Open the dialogue (or bring it forward); `next` runs once the player is done. */
export function openSoundLevels({ next = null } = {}) {
  if (!active) active = new SoundLevels();
  active.next = next ?? active.next ?? null;
  active.render({ force: true });
  return active;
}

/** The GM asks every player to set their levels again. */
export function askEveryoneForSoundLevels() {
  if (!game.user?.isGM) return false;
  broadcastAudio({ type: "audio.soundLevels" });
  ui.notifications?.info(game.i18n.localize("BLANKINHERITANCE.SoundLevels.Asked"));
  return true;
}

export class SoundLevels extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "bi-sound-levels",
    tag: "div",
    classes: ["bi-induction-host", "bi-sound-host"],
    window: { frame: false, positioned: false },
    actions: {
      unlock: SoundLevels.#onUnlock,
      preview: SoundLevels.#onPreview,
      done: SoundLevels.#onDone
    }
  };

  static PARTS = { main: { template: TEMPLATE } };

  /** The preview playing now: { id, sound } */
  #playing = null;
  #picks = null;

  async _prepareContext() {
    if (!this.#picks) {
      try {
        const audio = await loadAudio();
        this.#picks = calibrationPicks(audio?.library?.assets ?? []);
      } catch { this.#picks = {}; }
    }
    const locked = !!game.audio?.locked;
    const channels = SOUND_CHANNELS.map((c) => {
      const volume = Number(game.settings.get("core", c.setting)) || 0;
      const input = volumeToInput(volume);
      return { ...c, label: say(`Channel.${c.id}`), hint: say(`ChannelHint.${c.id}`), input: input.toFixed(2), percent: Math.round(input * 100) };
    });
    const preview = (id, channel, label, ok) => ({ id, channel, label, ok, on: this.#playing?.id === id });
    const p = this.#picks ?? {};
    const luckSrc = await luckCue();
    return {
      locked,
      userName: game.user?.name ?? "",
      channels,
      previews: {
        music: [preview("quiet", "music", say("Preview.quiet"), !!p.quiet), preview("loud", "music", say("Preview.loud"), !!p.loud)],
        ambience: [preview("ambience", "ambience", say("Preview.ambience"), !!p.ambience)],
        effects: [preview("dice", "effects", say("Preview.dice"), !!CONFIG.sounds?.dice), preview("effect", "effects", say("Preview.effect"), !!p.effect), preview("luck", "effects", say("Preview.luck"), !!luckSrc)]
      }
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    // each slider writes its channel's own volume as it moves, so a playing preview changes at once
    for (const input of this.element.querySelectorAll("input[data-setting]")) {
      input.addEventListener("input", () => {
        const value = Number(input.value);
        game.settings.set("core", input.dataset.setting, inputToVolume(value));
        const out = this.element.querySelector(`[data-percent-for="${input.dataset.setting}"]`);
        if (out) out.textContent = `${Math.round(value * 100)}%`;
        if (game.audio) game.audio.globalMute = false;
      });
    }
  }

  async _preClose(options) {
    this.#stop();
    return super._preClose?.(options);
  }

  /** The first click on this page: the browser may play sound from now on. */
  static async #onUnlock() {
    // the press itself is the gesture Foundry waits for (its listener hears it first); never hang on it, though
    try { await Promise.race([game.audio?.unlock, new Promise((r) => setTimeout(r, 1500))]); } catch { /* plays nothing until it can */ }
    await new Promise((r) => setTimeout(r, 50));
    this.render();
  }

  /** Play a preview, or stop it if it is the one playing. One at a time. */
  static async #onPreview(event, target) {
    const id = target.dataset.preview;
    const was = this.#playing?.id;
    this.#stop();
    if (was === id) return this.render();
    const spec = await this.#previewSpec(id);
    if (!spec?.src) return;
    try {
      const sound = await foundry.audio.AudioHelper.play({ src: spec.src, volume: spec.volume, loop: spec.loop, channel: spec.channel }, false);
      this.#playing = { id, sound };
      if (!spec.loop) sound?.addEventListener?.("end", () => { if (this.#playing?.sound === sound) { this.#playing = null; this.render(); } }, { once: true });
    } catch (err) {
      console.warn("Blank Inheritance | A sound-level preview could not play:", err);
    }
    this.render();
  }

  /**
   * What each preview plays, and how: as the game itself plays it. Music at the full volume a playlist gives it, on the
   * music channel; an ambience bed at a soundscape's usual layer level (-6 dB), on the environment channel; the effects
   * on the interface channel, as the dice and the Luck Throw play theirs.
   */
  async #previewSpec(id) {
    const p = this.#picks ?? {};
    const lib = (assetId) => { const a = assetId ? assetFor(assetId) : null; return a ? srcFor(a) : null; };
    switch (id) {
      case "quiet": return { src: lib(p.quiet), volume: 1, loop: true, channel: "music" };
      case "loud": return { src: lib(p.loud), volume: 1, loop: true, channel: "music" };
      case "ambience": return { src: lib(p.ambience), volume: 0.5, loop: true, channel: "environment" };
      case "dice": return { src: CONFIG.sounds?.dice ?? null, volume: 1, loop: false, channel: "interface" };
      case "effect": return { src: lib(p.effect), volume: 1, loop: false, channel: "interface" };
      case "luck": return { src: await luckCue(), volume: 0.8, loop: false, channel: "interface" };
      default: return null;
    }
  }

  #stop() {
    const s = this.#playing?.sound;
    this.#playing = null;
    try { s?.stop?.(); } catch { /* already stopped */ }
  }

  /** Done: remembered on this browser, and the Induction panel next for a player with no character yet. */
  static async #onDone() {
    this.#stop();
    await game.settings.set(MODULE_ID, SETTING_DONE, true);
    const next = this.next;
    this.next = null;
    await this.close();
    if (active === this) active = null;
    try { next?.(); } catch (err) { console.error("Blank Inheritance | After the sound levels:", err); }
  }
}

/** A Luck Throw's jackpot cue, when Stagecraft is there to have one (through the bridge: the adventure never names it itself). */
async function luckCue() {
  try { return (await import("./stagecraft-bridge.mjs")).luckCueSrc?.() ?? null; } catch { return null; }
}
