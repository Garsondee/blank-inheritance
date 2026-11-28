/**
 * The reaction window and the reaction flash — the Foundry half (core/reaction-window.mjs decides; this sends, listens
 * and shows). Ingram, 28 November 2026: a flash "to show that you ARE taking a reaction", and "a popup dialogue which
 * would alert both the GM and the player involved that there is a chance to use a reaction ... BEFORE you continue the
 * turn".
 *
 * The live-play agent calls, through the module's API:
 *   watcherFlash({kind, text})                 every connected screen raises the house banner (sting.mjs#showNotice)
 *   watcherOffer({tokenId, reaction, enemyName, what})  -> Promise<{answer: "react"|"pass", by} | null>
 *       a React or Pass dialog for that PC's connected owners and the GMs only; the first answer wins, the others'
 *       dialogs close, and a React flashes for everyone.
 * Nothing here writes a document: the dialogs and banners are each client's own, so no acting-GM guard is needed.
 */

import {
  WATCHER_ANSWER, WATCHER_FLASH, WATCHER_OFFER, WATCHER_OFFER_CLOSE, answerMessage, everyoneRecipients, flashMessage,
  offerMessage, offerRecipients, offerText, parseAnswer, reactionFlashText
} from "../core/reaction-window.mjs";
import { showNotice } from "./sting.mjs";

const MODULE_ID = "blank-inheritance";
const SOCKET = `module.${MODULE_ID}`;

/** In the agent's browser: offers waiting for an answer, by id. */
const waiting = new Map();
/** In a recipient's browser: the dialogs open, by offer id. */
const open = new Map();
let counter = 0;

const escapeText = (text) => { const el = document.createElement("span"); el.textContent = String(text ?? ""); return el.innerHTML; };

/** Raise the flash on every connected screen, this one included. */
export function watcherFlash({ kind = "alert", text } = {}) {
  const message = flashMessage({ kind, text });
  const recipients = everyoneRecipients(game.users?.contents ?? [], game.user.id);
  if (recipients.length) game.socket.emit(SOCKET, message, { recipients });
  showNotice(message.kind, message.text);
  return { recipients: recipients.length, text: message.text };
}

/**
 * Offer a PC its reaction. Resolves with the first answer, or null when nobody connected can be asked (then the agent
 * decides as before). `timeoutMs` 0 waits for as long as it takes.
 */
export function watcherOffer({ tokenId, reaction, enemyName, what, timeoutMs = 0 } = {}) {
  const token = canvas.tokens?.get(tokenId);
  const actor = token?.actor;
  if (!actor) return Promise.resolve(null);
  const ownerIds = (game.users?.contents ?? []).filter((u) => !u.isGM && actor.testUserPermission(u, "OWNER")).map((u) => u.id);
  const recipients = offerRecipients(game.users?.contents ?? [], ownerIds, game.user.id);
  if (!recipients.length) return Promise.resolve(null);
  const id = `${game.user.id}-${Date.now()}-${++counter}`;
  const offer = offerMessage({ id, tokenId, pcName: token.name, reaction, enemyName, what });
  return new Promise((resolve) => {
    const finish = (result) => {
      if (!waiting.has(id)) return;
      waiting.delete(id);
      game.socket.emit(SOCKET, { type: WATCHER_OFFER_CLOSE, id }, { recipients });
      if (result?.answer === "react") watcherFlash({ kind: "alert", text: reactionFlashText(token.name, reaction) });
      resolve(result);
    };
    waiting.set(id, finish);
    game.socket.emit(SOCKET, offer, { recipients });
    if (timeoutMs > 0) setTimeout(() => finish(null), timeoutMs);
  });
}

/** In a recipient's browser: the React or Pass dialog. Only a GM or the PC's owner ever shows it. */
async function showOffer(offer, senderId) {
  const actor = canvas.tokens?.get(offer.tokenId)?.actor;
  if (!game.user.isGM && !actor?.testUserPermission(game.user, "OWNER")) return;
  const { DialogV2 } = foundry.applications.api;
  const answer = (choice) => {
    const reply = answerMessage({ id: offer.id, answer: choice });
    if (reply) game.socket.emit(SOCKET, reply, { recipients: [senderId] });
  };
  const dialog = new DialogV2({
    window: { title: `Reaction: ${offer.pcName}`, icon: "fa-solid fa-bolt" },
    classes: ["bi-reaction-window"],
    content: `<p class="bi-reaction-window__text">${escapeText(offerText(offer))}</p>`
      + `<p class="bi-reaction-window__hint">${escapeText(game.user.isGM ? "Answer for the player if they can't." : "Take it now, or let it pass.")}</p>`,
    buttons: [
      { action: "react", label: "React", icon: "fa-solid fa-bolt", default: true, callback: () => answer("react") },
      { action: "pass", label: "Pass", icon: "fa-solid fa-forward", callback: () => answer("pass") }
    ],
    rejectClose: false
  });
  open.set(offer.id, dialog);
  dialog.addEventListener?.("close", () => open.delete(offer.id));
  await dialog.render({ force: true });
}

export function registerReactionWindow() {
  Hooks.once("ready", () => {
    game.socket.on(SOCKET, (message, senderId) => {
      try {
        if (message?.type === WATCHER_FLASH) {
          showNotice(message.kind, message.text);
        } else if (message?.type === WATCHER_OFFER) {
          showOffer(message, senderId);
        } else if (message?.type === WATCHER_ANSWER) {
          const reply = parseAnswer(message);
          const finish = reply && waiting.get(reply.id);
          if (finish) finish({ answer: reply.answer, by: game.users?.get(senderId)?.name ?? senderId });
        } else if (message?.type === WATCHER_OFFER_CLOSE) {
          const dialog = open.get(message.id);
          open.delete(message.id);
          dialog?.close?.();
        }
      } catch (err) {
        console.warn("Blank Inheritance | the reaction window could not handle a message", err);
      }
    });
  });
}
