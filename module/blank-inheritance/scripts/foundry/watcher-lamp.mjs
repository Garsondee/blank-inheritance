/**
 * The Watcher's lamp — the Foundry half (core/watcher-lamp.mjs decides; this only draws).
 *
 * In every GM's browser, a small plate near the top of the screen: a lamp, lit while the live-play agent is connected,
 * active and recently heard from, and one or two lines of what it is thinking and doing. The agent writes them onto
 * its own User (`flags.blank-inheritance.watcher`), which Foundry already sends to every client, so a new line reaches
 * her screen as fast as any user update. Hidden while the agent is not connected. Players never see it.
 */

import { findWatcherUser, lampView } from "../core/watcher-lamp.mjs";

const ID = "bi-watcher-lamp";
const TICK_MS = 30 * 1000; // re-read the age, so a silent agent's lamp goes stale on its own

const STATE_LABEL = {
  ready: "The Watcher: active",
  stale: "The Watcher: not heard from lately",
  idle: "The Watcher: standing by"
};

function escapeText(text) {
  const el = document.createElement("span");
  el.textContent = text;
  return el.innerHTML;
}

export function renderWatcherLamp() {
  if (!game.user?.isGM) return;
  const user = findWatcherUser(game.users?.contents ?? []);
  let plate = document.getElementById(ID);
  const view = user ? lampView({ online: Boolean(user.active), flag: user.getFlag("blank-inheritance", "watcher"), now: Date.now() })
    : { state: "offline", lit: false, lines: [] };
  if (view.state === "offline") {
    plate?.remove();
    return;
  }
  if (!plate) {
    plate = document.createElement("aside");
    plate.id = ID;
    plate.setAttribute("role", "status");
    plate.setAttribute("aria-live", "polite");
    document.body.appendChild(plate);
  }
  plate.dataset.state = view.state;
  plate.title = STATE_LABEL[view.state];
  plate.innerHTML = `<span class="bi-watcher-lamp__light" aria-hidden="true"></span>`
    + `<span class="bi-watcher-lamp__body"><span class="bi-watcher-lamp__name">${escapeText(STATE_LABEL[view.state])}</span>`
    + view.lines.map((line) => `<span class="bi-watcher-lamp__line">${escapeText(line)}</span>`).join("")
    + `</span>`;
}

export function registerWatcherLamp() {
  const redraw = () => {
    try {
      renderWatcherLamp();
    } catch (err) {
      console.warn("Blank Inheritance | the Watcher's lamp could not be drawn", err);
    }
  };
  Hooks.on("updateUser", redraw);
  Hooks.on("userConnected", redraw);
  Hooks.once("ready", () => {
    redraw();
    setInterval(redraw, TICK_MS);
  });
}
