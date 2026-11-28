/**
 * How a change of scene fades, for every screen at the table (C158, card bi-92s.4). Pure: no Foundry, no DOM, no clock.
 *
 * Ingram, after testing the GM Book live at the cold open: "We need a much much longer fade from black transition into
 * the first scene. The first fade in should be 10 seconds long, really slow. Fade to black between other scenes should
 * be about 5 seconds."
 *
 * Foundry's own scene transitions cannot give that: its "fade" cross-fades a picture of the old scene into the new one
 * (never through black), and on a stage scene Stagecraft covers Foundry's canvas, so nothing of it shows at all. So a
 * black curtain over the whole screen goes down, the scene changes under it, and it lifts on each screen once that
 * screen has drawn the new scene (foundry/scene-curtain.mjs).
 *
 *   - The session's first scene, reached from the landing scene (or from no scene): a short dip to black, then the slow
 *     fade up from black, FIRST_FADE_IN_MS.
 *   - Any later change of scene: a fade to black and back, BETWEEN_SCENES_MS in all, half down and half up.
 */

/** The first fade in, from black into the session's first scene. */
export const FIRST_FADE_IN_MS = 10000;
/** A fade to black and back between any other two scenes, in all. */
export const BETWEEN_SCENES_MS = 5000;
/** Into black before the first scene: short, since what is left is only the landing scene. */
export const FIRST_FADE_DOWN_MS = 1500;
/** The longest a screen holds black for its scene to draw, before it lifts anyway (a scene that never loads). */
export const CURTAIN_HOLD_MOST_MS = 30000;

/**
 * The fade for a change from the scene on screen now to another: `{ first, downMs, upMs }`. `fromKind` is the scene-set
 * kind of the scene being left (its `kind` flag: landing, beat, sub, hub, place), or null when no scene is on screen.
 */
export function sceneFade({ fromKind = null } = {}) {
  if (!fromKind || fromKind === "landing") return { first: true, downMs: FIRST_FADE_DOWN_MS, upMs: FIRST_FADE_IN_MS };
  return { first: false, downMs: BETWEEN_SCENES_MS / 2, upMs: BETWEEN_SCENES_MS / 2 };
}

/** The curtain's message on the module's socket. */
export const CURTAIN_MESSAGE = "curtain.change";

/** The message the GM's screen sends every other screen as a scene change begins. */
export function curtainMessage({ id, sceneId, fade }) {
  return { type: CURTAIN_MESSAGE, id, sceneId, downMs: fade.downMs, upMs: fade.upMs };
}

/**
 * Whether a screen acts on a curtain message: `{ act: true, sceneId, downMs, upMs }`, or `{ act: false, reason }`. Only a
 * GM may send one (`senderIsGM`, from the id Foundry relays, never from the message), each is acted on once (`handled`),
 * and its lengths are held to what a fade can sensibly be.
 */
export function decideCurtain({ payload, senderIsGM = false, handled = [] } = {}) {
  if (payload?.type !== CURTAIN_MESSAGE) return { act: false, reason: "not-mine" };
  if (!senderIsGM) return { act: false, reason: "not-gm" };
  if (typeof payload.id !== "string" || !payload.id) return { act: false, reason: "no-id" };
  if (handled.includes(payload.id)) return { act: false, reason: "duplicate" };
  if (typeof payload.sceneId !== "string" || !payload.sceneId) return { act: false, reason: "no-scene" };
  const ms = (v) => (Number.isFinite(v) ? Math.min(60000, Math.max(0, v)) : null);
  const downMs = ms(payload.downMs);
  const upMs = ms(payload.upMs);
  if (downMs === null || upMs === null) return { act: false, reason: "bad-length" };
  return { act: true, sceneId: payload.sceneId, downMs, upMs };
}
