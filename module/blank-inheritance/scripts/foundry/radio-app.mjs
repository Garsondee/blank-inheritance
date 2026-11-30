/**
 * SETUP, the comms device's settings app: this person's own loudness controls (the Radio, moved in at Ingram's word
 * of 30 Nov 2026, "Into SETUP"; design/audio-system.md §7.2), drawn as the round-two gallery's liquid-crystal rows
 * (design/ui/lcd-gallery/round-2.js#setupScreen): a name, twelve cells, and the level in segments.
 *
 * The three rows write FOUNDRY'S OWN client settings (core.globalPlaylistVolume / globalAmbientVolume /
 * globalInterfaceVolume), not a private copy: the same numbers the native Playlists sidebar sliders use, so the two can
 * never disagree, and a player who has already set their levels there finds SETUP already agreeing with them.
 *
 * The GM's faders sit ABOVE these in the chain (foundry/audio-engine.mjs), so both exist at once: the GM balances music
 * against ambience for the table, each player sets how loud the whole thing is for them.
 *
 * OUT, the fourth row, is this person's own output level (what the Radio's needle showed), so "is anything playing?"
 * has an answer. Deliberately no track titles: the comms device is not the place to announce that a theme just started
 * (doctrine Law 11); a level is all a volume control needs.
 */
import { foundrySliderToVolume, volumeToFoundrySlider, vuStep } from "../core/audio-mix.mjs";
import { segmentSvg } from "../core/segments.mjs";
import { readMeters } from "./audio-engine.mjs";

const CHANNELS = [
  { id: "music", setting: "globalPlaylistVolume", labelKey: "BLANKINHERITANCE.Audio.Bus.Music" },
  { id: "ambience", setting: "globalAmbientVolume", labelKey: "BLANKINHERITANCE.Audio.Bus.Ambience" },
  { id: "interface", setting: "globalInterfaceVolume", labelKey: "BLANKINHERITANCE.Audio.Bus.Interface" }
];

/** A row's twelve cells: the gallery's bar graph, coarse enough that a shaky hand cannot silence someone by accident. */
export const SETUP_CELLS = 12;

/** Foundry stores a gain; a row shows the slider position that produces it. */
function sliderPosition(setting) {
  return volumeToFoundrySlider(game.settings.get("core", setting) ?? 0.5);
}

const clamp01 = (n) => Math.min(1, Math.max(0, n));
const litCells = (position) => Math.round(clamp01(position) * SETUP_CELLS);
const percent = (position) => Math.round(clamp01(position) * 100);
/** The level in segments: three cells, the unlit ones faint (the deck's number displays). */
const levelSvg = (position) => segmentSvg(String(percent(position)).padStart(3, " "));
const cellsMarkup = (lit) => Array.from({ length: SETUP_CELLS }, (_, i) => `<i${i < lit ? ' class="is-on"' : ""}></i>`).join("");

function rowMarkup(channel) {
  const position = sliderPosition(channel.setting);
  const name = game.i18n.localize(channel.labelKey);
  return `
    <div class="bi-setup__row" data-channel="${channel.id}">
      <span class="bi-setup__name">${name}</span>
      <span class="bi-setup__bar" role="slider" tabindex="0" data-setting="${channel.setting}" aria-label="${name}"
        aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent(position)}">${cellsMarkup(litCells(position))}</span>
      <span class="bi-setup__val" data-value-for="${channel.setting}">${levelSvg(position)}</span>
    </div>`;
}

export function renderRadio(mount) {
  const muted = game.audio.globalMute === true;
  mount.innerHTML = `
    <div class="bi-setup">
      ${CHANNELS.map(rowMarkup).join("")}
      <div class="bi-setup__row bi-setup__row--out">
        <span class="bi-setup__name">${game.i18n.localize("BLANKINHERITANCE.Phone.Out")}</span>
        <span class="bi-setup__bar is-meter" data-setup-meter aria-hidden="true">${cellsMarkup(0)}</span>
        <span class="bi-setup__val"></span>
      </div>
      <div class="bi-setup__foot">
        <button type="button" class="bi-setup__mute" data-radio-mute aria-pressed="${muted}">
          <i class="bi-setup__lamp" aria-hidden="true"></i>
          <span data-radio-mute-label>${game.i18n.localize(muted ? "BLANKINHERITANCE.Audio.Unmute" : "BLANKINHERITANCE.Audio.MuteAll")}</span>
        </button>
        <p class="bi-setup__note">${game.i18n.localize("BLANKINHERITANCE.Audio.RadioNote")}</p>
      </div>
    </div>`;

  const cleanups = [];
  const on = (el, type, fn, opts) => {
    el.addEventListener(type, fn, opts);
    cleanups.push(() => el.removeEventListener(type, fn, opts));
  };

  for (const bar of mount.querySelectorAll(".bi-setup__bar[data-setting]")) {
    const setting = bar.dataset.setting;
    const readout = mount.querySelector(`[data-value-for="${setting}"]`);
    let current = sliderPosition(setting);
    const show = (position) => {
      current = clamp01(position);
      const lit = litCells(current);
      bar.querySelectorAll("i").forEach((cell, i) => cell.classList.toggle("is-on", i < lit));
      bar.setAttribute("aria-valuenow", String(percent(current)));
      if (readout) readout.innerHTML = levelSvg(current);
    };
    const save = () => game.settings.set("core", setting, foundrySliderToVolume(current));
    /** Where a hand is along the bar, to the cell: the far left is silence, each cell a twelfth. */
    const at = (clientX) => {
      const r = bar.getBoundingClientRect();
      return r.width ? Math.ceil(clamp01((clientX - r.left) / r.width) * SETUP_CELLS) / SETUP_CELLS : current;
    };
    on(bar, "pointerdown", (event) => {
      event.preventDefault();
      bar.focus();
      bar.setPointerCapture?.(event.pointerId);
      show(at(event.clientX));
      const move = (ev) => show(at(ev.clientX));
      const up = () => {
        bar.removeEventListener("pointermove", move);
        bar.removeEventListener("pointerup", up);
        save();
      };
      bar.addEventListener("pointermove", move);
      bar.addEventListener("pointerup", up);
    });
    on(bar, "wheel", (event) => {
      event.preventDefault();
      show(current + (event.deltaY < 0 ? 1 : -1) / SETUP_CELLS);
      save();
    }, { passive: false });
    on(bar, "keydown", (event) => {
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (step) show(current + step / SETUP_CELLS);
      else if (event.key === "Home") show(0);
      else if (event.key === "End") show(1);
      else return;
      event.preventDefault();
      save();
    });
  }

  const muteButton = mount.querySelector("[data-radio-mute]");
  if (muteButton) {
    on(muteButton, "click", () => {
      game.audio.globalMute = !game.audio.globalMute;
      muteButton.setAttribute("aria-pressed", String(game.audio.globalMute));
      const label = muteButton.querySelector("[data-radio-mute-label]");
      if (label) label.textContent = game.i18n.localize(game.audio.globalMute ? "BLANKINHERITANCE.Audio.Unmute" : "BLANKINHERITANCE.Audio.MuteAll");
    });
  }

  // OUT: this person's own output level, so "is anything playing?" is answered; smoothed as the Sound Desk's meters
  // are (core/audio-mix.mjs#vuStep), and drawn only when a cell changes.
  const meter = mount.querySelector("[data-setup-meter]");
  let smoothed = -Infinity;
  let last = performance.now();
  let shown = -1;
  let raf = null;
  const tick = (now) => {
    if (!meter?.isConnected) {
      raf = null;
      return;
    }
    const levels = readMeters();
    const loudest = Math.max(levels.music?.rmsDb ?? -Infinity, levels.ambience?.rmsDb ?? -Infinity, levels.stings?.rmsDb ?? -Infinity);
    smoothed = vuStep(smoothed, loudest, now - last);
    last = now;
    // the VU scale's own reading (dB + 18, as the Radio's needle took it): -20 VU is silence, +3 VU every cell lit
    const lit = Number.isFinite(smoothed) ? litCells((smoothed + 18 + 20) / 23) : 0;
    if (lit !== shown) {
      shown = lit;
      meter.querySelectorAll("i").forEach((cell, i) => cell.classList.toggle("is-on", i < lit));
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  cleanups.push(() => {
    if (raf) cancelAnimationFrame(raf);
  });

  return () => {
    for (const fn of cleanups) fn();
  };
}

/** Exported for tests and diagnostics: the settings this app is allowed to write. */
export const RADIO_CHANNELS = CHANNELS;
