/**
 * The Watcher's lamp — the Foundry half (core/watcher-lamp.mjs decides; this sends, listens and draws).
 *
 * In every GM's browser, a small plate: a lamp, lit while the live-play agent is connected, active and recently heard
 * from, and one or two lines of what it is thinking and doing. Players never see it, and their browsers never hold the
 * lines: the agent's User flag carries only { active, at }, and the lines come by the module socket to the connected
 * GMs alone (`recipients`). A GM who joins later asks the agent once; it answers that GM alone.
 *
 * The agent publishes through the module's API, never by writing its flag itself:
 *   game.modules.get("blank-inheritance").api.watcherSay({ active: true, lines: ["...", "..."] })
 */

import {
  WATCHER_ASK, WATCHER_LINES, cleanLines, findWatcherUser, gmRecipients, lampView, linesMessage, watcherStatusFlag
} from "../core/watcher-lamp.mjs";

const MODULE_ID = "blank-inheritance";
const SOCKET = `module.${MODULE_ID}`;
const ID = "bi-watcher-lamp";
const TICK_MS = 30 * 1000; // re-read the age, so a silent agent's lamp goes stale on its own

const STATE_LABEL = {
  ready: "The Watcher: active",
  stale: "The Watcher: not heard from lately",
  idle: "The Watcher: standing by"
};

/** In a GM's browser: the lines last heard. In the agent's own browser: what it last said, to answer a late GM. */
let heard = [];
let said = null;

function escapeText(text) {
  const el = document.createElement("span");
  el.textContent = text;
  return el.innerHTML;
}

/**
 * The agent says what it is doing. Its flag gets { active, at } (and loses any lines an older version left there);
 * its lines go to the connected GMs only.
 */
export async function watcherSay({ active = true, lines = [] } = {}) {
  const now = Date.now();
  const { at } = watcherStatusFlag({ active }, now);
  await game.user.update({
    [`flags.${MODULE_ID}.watcher.active`]: Boolean(active),
    [`flags.${MODULE_ID}.watcher.at`]: at,
    [`flags.${MODULE_ID}.watcher.-=lines`]: null
  });
  said = linesMessage(lines, now);
  const recipients = gmRecipients(game.users?.contents ?? [], game.user.id);
  if (recipients.length) game.socket.emit(SOCKET, said, { recipients });
  return { recipients: recipients.length, lines: said.lines };
}

export function renderWatcherLamp() {
  if (!game.user?.isGM) return;
  const user = findWatcherUser(game.users?.contents ?? []);
  if (user?.id === game.user.id) return; // the agent's own browser draws nothing
  let plate = document.getElementById(ID);
  const view = user ? lampView({ online: Boolean(user.active), flag: user.getFlag(MODULE_ID, "watcher"), lines: heard, now: Date.now() })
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

/** A GM asks the agent for its lines (on joining, or when the agent comes back online). */
function askForLines() {
  if (!game.user?.isGM) return;
  const agent = findWatcherUser(game.users?.contents ?? []);
  if (!agent?.active || agent.id === game.user.id) return;
  game.socket.emit(SOCKET, { type: WATCHER_ASK }, { recipients: [agent.id] });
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
  Hooks.on("userConnected", (user, connected) => {
    if (connected && user?.id === findWatcherUser(game.users?.contents ?? [])?.id) askForLines();
    redraw();
  });
  Hooks.once("ready", () => {
    game.socket.on(SOCKET, (message, senderId) => {
      if (message?.type === WATCHER_LINES) {
        if (!game.user?.isGM) return; // never kept outside a GM's browser
        heard = cleanLines(message.lines);
        redraw();
      } else if (message?.type === WATCHER_ASK) {
        const asker = game.users?.get(senderId);
        if (!said || !asker?.isGM) return;
        game.socket.emit(SOCKET, said, { recipients: [asker.id] });
      }
    });
    askForLines();
    redraw();
    setInterval(redraw, TICK_MS);
  });
}
