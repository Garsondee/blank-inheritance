/**
 * The Watcher's three chat channels (pure: builds the messages; the page sends them).
 *
 * Ingram, 28 November 2026: "We need three channels in chat I think. One is a private out of character chatlog for me
 * to understand what that token is doing and what your plan is for that creature, even across multiple turns. Another
 * channel is the 'In-Character' noises or actions of the creature to enhance RP in the log, this will be visible to the
 * players AND I'll read it out or vamp around the idea and you can also use this channel to have characters say things
 * if they are the sort of creature that would be able to speak. Finally we have the channel which is where you post
 * things to the chat which the players must do something in response to your actions which is an non-RP request for
 * the players to do something stated clearly and concisely."
 *
 *   plan   : GMs only (whisper). What a creature is doing and means to do, kept per creature across turns.
 *   ic     : everyone. An emote (Foundry's EMOTE style) or speech (IC style), spoken as the creature's token.
 *   action : everyone. "ACTION NEEDED · Dae: Reflex save DC 13 (Bursting Rubble)", with sf2e's roll button.
 *
 * Every message carries flags["blank-inheritance"].watcherChannel, so the module can style or filter them later.
 * Free text is escaped: a creature's words never become markup. Only the roll button is built here, from checked
 * parts, as sf2e's own @Check enricher.
 */

export const CHANNELS = ["plan", "ic", "action"];
/** Foundry's CONST.CHAT_MESSAGE_STYLES, copied so this stays pure: OTHER 0, OOC 1, IC 2, EMOTE 3. */
export const STYLES = { OTHER: 0, OOC: 1, IC: 2, EMOTE: 3 };

/**
 * Free text made safe: HTML escaped, and every "@Word[" or "[[/" broken by a zero-width joiner. Foundry enriches the
 * text of a message after it is parsed, so an entity would decode back into "@" and still become a button.
 */
export function escapeHtml(text) {
  return String(text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/@(?=[A-Za-z]+\[)/g, "@\u{200D}").replace(/\[\[/g, "[\u{200D}[");
}
const flagged = (channel, extra = {}) => ({ "blank-inheritance": { watcherChannel: channel, ...extra } });

/**
 * A creature's plan, for the GMs. `now` is this turn, `next` what it means to do after; `since` the round the plan was
 * made, so a plan carried across turns says so. Returns {content, whisperToGMs: true, style, flags}.
 */
export function planMessage({ creature, round = null, now, next = null, since = null }) {
  if (!creature || !now) throw new Error("a plan needs the creature and what it is doing now");
  const header = `Watcher plan · ${escapeHtml(creature)}${round != null ? ` · round ${round}` : ""}`;
  const carried = since != null && round != null && since < round ? ` <em>(the plan since round ${since})</em>` : "";
  const content = `<div class="bi-watcher-chat" data-channel="plan"><strong>${header}</strong>`
    + `<p>${escapeHtml(now)}${carried}</p>`
    + (next ? `<p><em>Next:</em> ${escapeHtml(next)}</p>` : "")
    + `</div>`;
  return { content, whisperToGMs: true, style: STYLES.OTHER, flags: flagged("plan", { creature, round }) };
}

/**
 * In character: `kind` "emote" (a noise or an action, in the third person: "hisses and lunges") or "say" (words the
 * creature speaks, if it can). Returns {content, whisperToGMs: false, style, flags}.
 */
export function icMessage({ kind = "emote", text }) {
  if (!text) throw new Error("an in-character line needs its text");
  if (!["emote", "say"].includes(kind)) throw new Error(`unknown kind: ${kind}`);
  return {
    content: escapeHtml(String(text).trim()),
    whisperToGMs: false,
    style: kind === "say" ? STYLES.IC : STYLES.EMOTE,
    flags: flagged("ic", { kind })
  };
}

const CHECK_TYPES = new Set(["fortitude", "reflex", "will", "perception", "acrobatics", "athletics", "flat"]);

/** sf2e's roll button: @Check[reflex|dc:13|basic:true]. Only known types, whole DCs. */
export function checkButton({ type, dc, basic = false }) {
  if (!CHECK_TYPES.has(type)) throw new Error(`unknown check type: ${type}`);
  if (!Number.isInteger(dc) || dc < 1 || dc > 60) throw new Error(`a DC must be a whole number 1-60: ${dc}`);
  return `@Check[${type}|dc:${dc}${basic ? "|basic:true" : ""}]`;
}

/**
 * What a player must do, said plainly: who, what, why, and the button. Returns {content, whisperToGMs: false, style,
 * flags}. `what` is one short sentence ("Reflex save, or be knocked prone"); `why` names the cause ("Bursting Rubble").
 */
export function actionMessage({ who, what, why = null, check = null }) {
  if (!who || !what) throw new Error("an action request needs who and what");
  const content = `<div class="bi-watcher-chat" data-channel="action"><strong>ACTION NEEDED · ${escapeHtml(who)}</strong>`
    + `<p>${escapeHtml(what)}${why ? ` (${escapeHtml(why)})` : ""}</p>`
    + (check ? `<p>${checkButton(check)}</p>` : "")
    + `</div>`;
  return { content, whisperToGMs: false, style: STYLES.OTHER, flags: flagged("action", { who }) };
}
