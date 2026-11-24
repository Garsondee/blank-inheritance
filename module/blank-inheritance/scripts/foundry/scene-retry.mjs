/**
 * Retry a scene switch this client dropped while its canvas was still loading (core/scene-retry.mjs has the why; QA Q1,
 * 2026-11-24). Every client, the GM's included: an activation and a pull are both noted as they arrive, and the next
 * canvasReady on another scene views the one asked for. Nothing else ever moves a client's view.
 */
import { noteRequest, retryOnReady, retryState } from "../core/scene-retry.mjs";

const state = retryState();
let retries = 0;
/** How long a retry waits for the canvas to finish loading: up to RETRY_TRIES x RETRY_EVERY_MS (a minute). */
const RETRY_EVERY_MS = 250;
const RETRY_TRIES = 240;

export function registerSceneRetry() {
  // an activation: Foundry calls Scene#_onActivate -> view() on every client as the update arrives
  Hooks.on("updateScene", (scene, changes) => {
    if (changes?.active === true) noteRequest(state, scene.id, canvas?.loading === true);
  });
  // a pull (the GM Book's splits, "Pull to scene"): the same view(), from the socket
  Hooks.once("ready", () => {
    game.socket?.on?.("pullToScene", (sceneId) => noteRequest(state, sceneId, canvas?.loading === true));
  });
  Hooks.on("canvasReady", (c) => {
    const id = retryOnReady(state, c?.scene?.id ?? null);
    if (!id) return;
    const scene = game.scenes.get(id);
    if (!scene) return;
    console.log(`Blank Inheritance | a switch to "${scene.name}" was dropped while this screen was still loading; viewing it now`);
    // Foundry calls canvasReady before it clears canvas.loading (client/canvas/board.mjs, #draw), so a view() from inside this
    // hook would be dropped by the same guard: wait until loading is over, unless a newer switch has been asked for meanwhile
    const asked = ++retries;
    const attempt = (left) => {
      if (asked !== retries || state.pending) return;
      if (canvas?.loading === true && left > 0) return setTimeout(() => attempt(left - 1), RETRY_EVERY_MS);
      if (canvas?.scene?.id !== id) scene.view();
    };
    setTimeout(() => attempt(RETRY_TRIES), 0);
  });
}
