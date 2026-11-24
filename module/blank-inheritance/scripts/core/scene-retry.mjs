/**
 * A scene switch a client dropped, and the one retry it gets (pure).
 *
 * Found 2026-11-24 by the QA Agent in the playtest rig (Intake Medicals, Q1): the GM pressed Go live about six seconds after
 * the previous scene went up, while a slow (CPU-only) player was still drawing it, and that player stayed on the old scene for
 * two and a half minutes, until a reload. The GM's screen and `game.scenes.active` both said the new scene. Foundry's own
 * Scene#view() returns early, with only a warning, while `canvas.loading` is true (client/documents/scene.mjs, "You cannot
 * switch Scenes until resources finish loading for your current view."), and nothing asks again: an activation reaches a
 * client through Scene#_onActivate -> view(), a pull through the "pullToScene" socket -> view(), and either is lost.
 *
 * So the client remembers the last switch it was asked for while it was still loading, and when its canvas is next ready on
 * some other scene, views that one. Only a request that came in while loading is retried, and only once: the client never
 * follows the active scene of its own accord, so the GM Book's splits (players pulled to different scenes) stay as they are.
 */

/** A fresh state: nothing waiting. */
export const retryState = () => ({ pending: null });

/**
 * A switch was asked for (an activation or a pull): remember it if the canvas was still loading, so it may have been dropped;
 * a later request replaces an earlier one, and a request that arrives while the canvas is idle clears any wait.
 */
export function noteRequest(state, sceneId, loading) {
  state.pending = loading && sceneId ? sceneId : null;
  return state;
}

/**
 * The canvas is ready on `showingId`: the scene to view now, or null. The wait is cleared either way, so a request is retried
 * at most once.
 */
export function retryOnReady(state, showingId) {
  const want = state.pending;
  state.pending = null;
  return want && want !== showingId ? want : null;
}
