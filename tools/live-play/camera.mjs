/**
 * The Watcher's camera pulls: when it moves everyone's view to the action, where to, and how often (pure).
 *
 * Ingram, 28 November 2026: "Maybe The Watcher during it's turns should use the shift-left click thing which moves
 * everyone's cameras to look at a spot so that the cameras of all the players are positioned to see the action."
 * Foundry does that with canvas.ping(point, {pull: true}): every connected screen pans there (a GM may pull), at the
 * zoom the ping names. A camera that jerks about is worse than none, so a pull is kept for when it helps: the start of an
 * enemy's turn, and an attack whose two ends are not already in view. Never twice to the same place, never in a rush.
 */

/** No two pulls closer together than this, in ms: Foundry's pan takes 700 ms, and people need a moment to look. */
export const MIN_GAP_MS = 2500;
/** A pull to within this many canvas pixels of the last one is pointless: the camera is already there. */
export const SAME_PLACE_PX = 280;
/** Two points closer than this (canvas pixels at zoom 1) are framed together by aiming between them. */
export const FRAME_TOGETHER_PX = 900;
/** The zoom a pull asks for: a steady table zoom, not whatever the agent's hidden pane happens to be at. */
export const ZOOM_RANGE = [0.5, 1.25];

/** The zoom to pull at: the scene's own opening zoom if it has one, kept in a sensible range, else 0.85. */
export function pullZoom(sceneInitialScale) {
  const z = Number(sceneInitialScale);
  if (!Number.isFinite(z) || z <= 0) return 0.85;
  return Math.min(ZOOM_RANGE[1], Math.max(ZOOM_RANGE[0], z));
}

/** Where to aim to show an attack: between attacker and target when both fit, else on the target. */
export function framePoint(from, to) {
  if (!from) return { ...to };
  if (!to) return { ...from };
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  if (d <= FRAME_TOGETHER_PX) return { x: Math.round((from.x + to.x) / 2), y: Math.round((from.y + to.y) / 2) };
  return { ...to };
}

/**
 * Whether to pull now, given the last pull ({x, y, at} or null) and the request ({point, reason}).
 * Reasons: "turn" (an enemy's turn begins: always worth it unless the camera is already there), "attack" (framing an
 * attack), "move" (a long move's end). Returns {pull: boolean, why: string}.
 */
export function shouldPull(last, { point, reason }, now) {
  if (!point) return { pull: false, why: "no point" };
  if (last) {
    const near = Math.hypot(point.x - last.x, point.y - last.y) <= SAME_PLACE_PX;
    if (near) return { pull: false, why: "already looking there" };
    if (now - last.at < MIN_GAP_MS && reason !== "turn") return { pull: false, why: "too soon after the last pull" };
  }
  return { pull: true, why: reason };
}
