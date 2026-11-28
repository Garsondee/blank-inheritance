/**
 * Reading the players' turns (pure): what each PC did, in a line, and what it seems to be after.
 *
 * Ingram, 28 November 2026: "Are you reading my character turns also so that you can work out what I'm doing?" The
 * page records each PC's moves and chat cards; this turns a turn's events into the line the agent writes into the
 * fight notes, so each creature can answer it (the one who shot it, the one guarding the wounded).
 *
 * Events: {kind: "move", from: {i, j}, to: {i, j}, toward?: name}
 *         {kind: "attack", item?, target?, outcome?}   outcome: criticalSuccess | success | failure | criticalFailure
 *         {kind: "save", save, dc?, outcome?, why?}
 *         {kind: "spell", name, target?}
 *         {kind: "action", name}
 *         {kind: "heal", target?, amount?}
 */

const OUTCOME = { criticalSuccess: "critical hit", success: "hit", failure: "miss", criticalFailure: "critical miss" };
const SAVE = { criticalSuccess: "critical success", success: "success", failure: "failure", criticalFailure: "critical failure" };
const sq = (s) => (s ? `c${s.j}r${s.i}` : "?");

/** One line for one PC's turn: "Iseph: moved c18r24 to c17r22, toward the Gunner; shot the Gunner (hit); Aim." */
export function summarizeTurn(pcName, events = []) {
  const parts = [];
  const moves = events.filter((e) => e.kind === "move");
  if (moves.length) {
    const toward = moves.map((m) => m.toward).filter(Boolean).at(-1);
    parts.push(`moved ${sq(moves[0].from)} to ${sq(moves.at(-1).to)}${toward ? `, toward ${toward}` : ""}`);
  }
  for (const e of events) {
    if (e.kind === "attack") parts.push(`attacked ${e.target ?? "?"}${e.item ? ` with ${e.item}` : ""}${e.outcome ? ` (${OUTCOME[e.outcome] ?? e.outcome})` : ""}`);
    else if (e.kind === "save") parts.push(`${e.save ?? "save"}${e.dc ? ` DC ${e.dc}` : ""}${e.why ? ` against ${e.why}` : ""}${e.outcome ? `: ${SAVE[e.outcome] ?? e.outcome}` : ""}`);
    else if (e.kind === "spell") parts.push(`cast ${e.name}${e.target ? ` on ${e.target}` : ""}`);
    else if (e.kind === "heal") parts.push(`healed ${e.target ?? "?"}${e.amount ? ` ${e.amount} HP` : ""}`);
    else if (e.kind === "action") parts.push(e.name);
  }
  return `${pcName}: ${parts.length ? parts.join("; ") : "no action seen"}.`;
}

/**
 * What a PC seems to be after, from a turn or more of events: the enemy it attacked or approached most, and whom it
 * healed. A guess for the creatures to answer, never a certainty: {focus: name|null, protecting: name|null}.
 */
export function readIntent(events = []) {
  const count = new Map();
  const add = (name, n) => { if (name) count.set(name, (count.get(name) ?? 0) + n); };
  for (const e of events) {
    if (e.kind === "attack") add(e.target, 2);
    if (e.kind === "spell") add(e.target, 1);
    if (e.kind === "move") add(e.toward, 1);
  }
  const focus = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const protecting = events.filter((e) => e.kind === "heal" && e.target).map((e) => e.target).at(-1) ?? null;
  return { focus, protecting };
}
