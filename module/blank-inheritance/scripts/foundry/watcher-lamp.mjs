/**
 * The Watcher's lamp — the Foundry half (core/watcher-lamp.mjs decides; this sends, listens and draws).
 *
 * In every GM's browser, the WATCHER face of the deck's left shoulder (templates/console/deck/deck-watcher.hbs; Ingram,
 * 2026-11-28: "replace 'Cast' in the bottom UI with this panel with 'Watcher' as the title"): a lamp, lit while the
 * live-play agent is connected, active and recently heard from, and one or two lines of what it is thinking and doing.
 * The Director's bar, which only a GM's browser ever builds, is the only thing that draws it. Players never see it, and their browsers never hold the
 * lines: the agent's User flag carries only { active, at }, and the lines come by the module socket to the connected
 * GMs alone (`recipients`). A GM who joins later asks the agent once; it answers that GM alone.
 *
 * The agent publishes through the module's API, never by writing its flag itself:
 *   game.modules.get("blank-inheritance").api.watcherSay({ active: true, lines: ["...", "..."] })
 */

import {
  WATCHER_ASK, WATCHER_LINES, WATCHER_PLAN, cleanLines, findWatcherUser, gmRecipients, lampView, linesMessage, mergePlans,
  planMessage, planView, watcherStatusFlag
} from "../core/watcher-lamp.mjs";

const MODULE_ID = "blank-inheritance";
const SOCKET = `module.${MODULE_ID}`;
const TICK_MS = 30 * 1000; // re-read the age, so a silent agent's lamp goes stale on its own

/** Foundry's synced server clock: the same on every screen, whatever each machine's own clock says. */
const serverNow = () => game.time?.serverTime ?? Date.now();

const STATE_LABEL = {
  ready: "Active",
  stale: "Not heard from lately",
  idle: "Standing by",
  offline: "Not connected"
};

/** In a GM's browser: the lines last heard. In the agent's own browser: what it last said, to answer a late GM. */
let heard = [];
let said = null;
/** In a GM's browser: the plan log (latest per creature). In the agent's own: its latest plan per creature, to answer a late GM. */
let plans = [];
const myPlans = new Map();

/**
 * The agent's plan for a creature (the GM-only plan log, Ingram 2026-11-28: "what your plan is for that creature, even
 * across multiple turns"). Like the lines, it goes by the module socket to the connected GMs alone, never a player.
 *   watcherPlan({ creature, round, now, next, since })
 */
export function watcherPlan(plan) {
  const message = planMessage(plan, serverNow());
  myPlans.set(message.creature, message);
  const recipients = gmRecipients(game.users?.contents ?? [], game.user.id);
  if (recipients.length) game.socket.emit(SOCKET, message, { recipients });
  return { recipients: recipients.length, creature: message.creature };
}

/**
 * The agent says what it is doing. Its flag gets { active, at } (and loses any lines an older version left there);
 * its lines go to the connected GMs only.
 */
export async function watcherSay({ active = true, lines = [] } = {}) {
  // The server's clock, synced on every screen: the GM's deck measures the age by it too (core CLOCK_GRACE_MS).
  const now = serverNow();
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

/**
 * What the Watcher face shows on this GM's deck: the lamp's state, its label and the lines last heard. Null outside a
 * GM's browser, and in the agent's own.
 */
export function deckWatcherFor() {
  if (!game.user?.isGM) return null;
  const user = findWatcherUser(game.users?.contents ?? []);
  if (user?.id === game.user.id) return null;
  const view = user ? lampView({ online: Boolean(user.active), flag: user.getFlag(MODULE_ID, "watcher"), lines: heard, now: serverNow() })
    : { state: "offline", lit: false, lines: [] };
  return { ...view, label: STATE_LABEL[view.state], plans: view.state === "offline" ? [] : plans.map(planView) };
}

/** Repaint the shoulder that carries the Watcher face (only a GM's deck has one). */
function repaint() {
  if (!game.user?.isGM) return;
  import("./command-bar.mjs").then((m) => m.refreshCommandBar(["left"])).catch(() => {});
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
      repaint();
    } catch (err) {
      console.warn("Blank Inheritance | the Watcher's lamp could not be drawn", err);
    }
  };
  // Only the agent's own user matters: any other user's update would repaint the shoulder for nothing.
  Hooks.on("updateUser", (user) => { if (user?.id === findWatcherUser(game.users?.contents ?? [])?.id) redraw(); });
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
      } else if (message?.type === WATCHER_PLAN) {
        if (!game.user?.isGM) return; // never kept outside a GM's browser
        plans = mergePlans(plans, message);
        redraw();
      } else if (message?.type === WATCHER_ASK) {
        const asker = game.users?.get(senderId);
        if (!asker?.isGM) return;
        if (said) game.socket.emit(SOCKET, said, { recipients: [asker.id] });
        for (const plan of myPlans.values()) game.socket.emit(SOCKET, plan, { recipients: [asker.id] });
      }
    });
    askForLines();
    redraw();
    setInterval(redraw, TICK_MS);
  });
}
