/**
 * Every roll reaches the deck — the Foundry half (core/roll-echo.mjs decides; this only listens and writes).
 *
 * A check rolled anywhere (the sf2e sheet, a chat card, an inline link) and carrying sf2e's degree goes into the
 * session log as one line, written once, by the acting GM's browser only (Foundry gives shared work to the connected
 * GM with the higher role, so with the Watcher in her world it stays in hers: boss-agent.md). A check the check
 * console asked for is left to the console, which logs its own. The matching deck key lighting up is done by
 * foundry/deck.mjs#noteRoll, which already reads each roll for the deck's own subject.
 */

import { checkContext, rollLogLine } from "../core/roll-echo.mjs";
import { consoleTagFrom } from "../core/check-console.mjs";
import { recordLogEntry } from "./session-log.mjs";

const isActingGM = () => Boolean(game.user?.isGM && game.users?.activeGM?.isSelf);

export function logRoll(message) {
  if (!isActingGM()) return null;
  const context = checkContext(message?.flags);
  if (!context || consoleTagFrom(context.options)) return null;
  const roll = message.rolls?.[0];
  const actor = message.speaker?.actor ? game.actors?.get(message.speaker.actor) : null;
  const rawDc = context.dc;
  const text = rollLogLine({
    who: actor?.name ?? message.speaker?.alias ?? null,
    title: context.title,
    total: roll?.total,
    outcome: context.outcome,
    dc: typeof rawDc === "number" ? rawDc : rawDc?.value ?? null,
    dcVisible: !(rawDc && typeof rawDc === "object" && rawDc.visible === false)
  });
  if (!text) return null;
  recordLogEntry({
    text,
    nowIso: new Date().toISOString(),
    scene: canvas?.scene?.name ?? null,
    subject: actor ? `actor:${actor.id}` : null
  }).catch((err) => console.warn("Blank Inheritance | a roll could not be logged", err));
  return text;
}

export function registerRollEcho() {
  Hooks.on("createChatMessage", (message) => {
    try {
      logRoll(message);
    } catch (err) {
      console.warn("Blank Inheritance | a roll could not be read for the log", err);
    }
  });
}
