/**
 * The dynamic-music strip (design/dynamic-music.md): the GM's own mood dropdown and six-position intensity ladder,
 * docked into Stagecraft's lighting desk through its strip slot (api.desk.addStrip). This file knows nothing of
 * Stagecraft itself — stagecraft-bridge.mjs is the one file in the adventure allowed to mention it
 * (test/stagecraft-boundary.test.mjs's own rule 3) — it only builds a plain HTMLElement and talks to
 * music-director.mjs/music-engine.mjs.
 */

import { HOOK, currentMusicState, setMoodStep, stopScore } from "./music-director.mjs";
import { currentScoreMoods } from "./music-engine.mjs";
import { MUSIC_STEPS } from "../core/music-transport.mjs";

const t = (key) => game.i18n.localize(key);

// Literal, never built from `step`: tier0-architecture.test.mjs's own lang-key guard matches a dotted
// BLANKINHERITANCE.* substring wherever it sits in the source, so each value below is still checked even though the
// code below reads it out of this map rather than writing out the template call directly.
const STEP_KEY = Object.freeze({
  hush: "BLANKINHERITANCE.Audio.Score.Step.hush",
  hint: "BLANKINHERITANCE.Audio.Score.Step.hint",
  undercurrent: "BLANKINHERITANCE.Audio.Score.Step.undercurrent",
  tension: "BLANKINHERITANCE.Audio.Score.Step.tension",
  drive: "BLANKINHERITANCE.Audio.Score.Step.drive",
  full: "BLANKINHERITANCE.Audio.Score.Step.full"
});

/** A fresh strip element, live-updating on every musicState change until it leaves the document (the desk rebuilds
 * its whole strip slot on every open, per registerDeskStrip's own contract — there is no explicit teardown hook, so
 * the listener checks its own element is still connected before redrawing, and unsubscribes itself once it is not). */
export function buildMusicStrip() {
  const el = document.createElement("div");
  el.className = "bi-music-strip";
  render(el);

  const onChange = () => {
    if (!el.isConnected) {
      Hooks.off(HOOK, onChange);
      return;
    }
    render(el);
  };
  Hooks.on(HOOK, onChange);
  return el;
}

function render(el) {
  const state = currentMusicState();
  const moods = currentScoreMoods();

  el.innerHTML = state.score
    ? `
      <div class="bi-music-strip-head">
        <span class="bi-music-strip-score">${foundry.utils.escapeHTML(state.score)}</span>
        <button type="button" class="bi-music-strip-stop">${t("BLANKINHERITANCE.Audio.Score.Stop")}</button>
      </div>
      <select class="bi-music-strip-mood" aria-label="${t("BLANKINHERITANCE.Audio.Score.Mood")}">
        ${moods.map((m) => `<option value="${foundry.utils.escapeHTML(m)}" ${m === state.mood ? "selected" : ""}>${foundry.utils.escapeHTML(m)}</option>`).join("")}
      </select>
      <div class="bi-music-strip-steps" role="group" aria-label="${t("BLANKINHERITANCE.Audio.Score.Mood")}">
        ${MUSIC_STEPS.map((s) => `<button type="button" data-step="${s}" aria-pressed="${s === state.step}">${t(STEP_KEY[s])}</button>`).join("")}
      </div>
    `
    : `<div class="bi-music-strip-head"><span class="bi-music-strip-score bi-music-strip-score--empty">${t("BLANKINHERITANCE.Audio.Score.NoScore")}</span></div>`;

  el.querySelector(".bi-music-strip-stop")?.addEventListener("click", () => stopScore());
  el.querySelector(".bi-music-strip-mood")?.addEventListener("change", (e) => setMoodStep({ mood: e.target.value }));
  for (const b of el.querySelectorAll("[data-step]")) b.addEventListener("click", () => setMoodStep({ step: b.dataset.step }));
}
