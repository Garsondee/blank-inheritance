/**
 * What an enemy can sense (pure): each creature acts only on what it perceives, never on what the GM knows.
 *
 * Ingram, 28 November 2026: "How will you deal with baddies which cannot currently see players to attack or move
 * towards?" Precise and imprecise senses (Player Core pg. 424); tremorsense feels only what moves along the surface
 * it shares (Player Core pg. 425; the Paizo Rules and Mechanics Agent's ruling for the Drillworm, 28 November).
 *
 * Vision here is line of sight only: Foundry's sight walls decide `sightBlocked` (a limited wall, a tree line, lets
 * sight through once and blocks the second). Light and darkness are not judged here: the GM's notes say when a scene is
 * dark and who lacks darkvision.
 */

const RANK = { precise: 2, imprecise: 1 };
const VISION = new Set(["vision", "sight", "darkvision", "greater-darkvision", "low-light-vision", "see-invisibility", "see-the-unseen"]);

/**
 * How `observer` perceives `subject`. Returns {level: "precise" | "imprecise" | null, by: string | null}.
 * observer: {senses: [{type, acuity, range}], noVision?, blinded?, burrowed?, flying?}
 * subject:  {distance (ft), sightBlocked, invisible?, hidden?, undetected?, onGround?, moved?}
 *   hidden / undetected: the subject's own conditions against this observer (Player Core pg. 424).
 */
export function perceive(observer, subject) {
  const results = [];
  const canSee = !observer.noVision && !observer.blinded && !observer.burrowed;
  if (canSee && !subject.sightBlocked && !subject.invisible && !subject.undetected) {
    results.push({ level: subject.hidden ? "imprecise" : "precise", by: subject.hidden ? "sight, but hidden" : "sight" });
  }
  for (const s of observer.senses ?? []) {
    if (VISION.has(s.type)) continue;
    const inRange = !(Number.isFinite(s.range) && subject.distance > s.range);
    if (!inRange) continue;
    if (s.type === "tremorsense") {
      // Only what moves along (or burrows through) the surface the observer is on, and never one in the air.
      if (observer.flying || !subject.onGround || !subject.moved) continue;
    }
    if (subject.undetected && s.acuity !== "precise") continue;
    results.push({ level: s.acuity === "precise" ? "precise" : "imprecise", by: s.type });
  }
  if (!results.length) return { level: null, by: null };
  results.sort((a, b) => RANK[b.level] - RANK[a.level]);
  return results[0];
}

/**
 * What each enemy remembers: where it last sensed each PC, and when. Returns a new memory (never mutates).
 * memory: {[enemyId]: {[pcId]: {square: {i, j}, round, level}}}
 */
export function remember(memory, enemyId, pcId, { square, round, level }) {
  const mine = { ...(memory?.[enemyId] ?? {}) };
  mine[pcId] = { square: { ...square }, round, level };
  return { ...(memory ?? {}), [enemyId]: mine };
}

/**
 * Where an enemy goes for a PC it can't sense now: the last place it sensed them, if it ever did; else nothing (it
 * Seeks, holds, or follows the noise of the fight, by its nature: the fight notes say which).
 */
export function lastKnown(memory, enemyId, pcId) {
  return memory?.[enemyId]?.[pcId] ?? null;
}
