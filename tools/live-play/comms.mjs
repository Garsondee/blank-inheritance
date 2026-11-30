/**
 * The Watcher and the comms device (pure): which messages want its answer, how its doorbell is rung for them, and when
 * a retry is pointless. Agreed with the CSS / Style Agent, 30 November 2026 (design/watcher-live-play.md §10): players
 * message characters in the world; the Watcher answers in character while a session runs; a GM typing always wins.
 *
 * The module's hook `blank-inheritance.commsMessage` brings {message, thread}. A message wants an answer when its thread
 * is a world thread and a player wrote it: not the GM, not a character's reply (those carry `by`: gm | watcher).
 */

/** Does this message want the Watcher's answer? */
export function wantsAnswer(message, thread) {
  return thread?.kind === "world" && !message?.by && message?.from?.as !== "gm";
}

/** The doorbell's reason and key: "message: <thread> <contact>", one key per message so it never wakes twice. */
export function commsRing(message, thread) {
  return {
    reason: `message: ${thread?.id ?? message?.thread ?? "?"} ${thread?.contact?.name ?? "?"}`,
    key: `comms:${message?.id ?? "?"}`
  };
}

/** Is the thread still waiting for an answer (and not taken by a GM)? A retry rings only while it is. */
export function stillWaiting(queue, threadId) {
  const entry = (queue ?? []).find((q) => (q?.thread?.id ?? q?.thread) === threadId);
  return !!entry && entry.state === "waiting";
}

/** The typing mark lasts 90 s of server time: renew it this often while drafting. */
export const TYPING_RENEW_MS = 45 * 1000;
