/**
 * The black curtain every screen passes through when the scene changes (C158, bi-92s.4; core/scene-fade.mjs is the
 * rule). The GM's screen begins it: it tells every other screen on the module's socket, fades its own curtain down,
 * changes the scene under it with no transition of the scene's own, and each screen lifts its curtain once it has drawn
 * the new scene, so nobody sees a scene still loading. The session's first scene comes up from black over ten seconds;
 * any other change is a fade to black and back over five.
 */

import { sceneFade, curtainMessage, decideCurtain, CURTAIN_HOLD_MOST_MS } from "../core/scene-fade.mjs";
import { stageDrawnFor } from "./stagecraft-curtain.mjs";

const MODULE_ID = "blank-inheritance";
const SOCKET = `module.${MODULE_ID}`;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Ids this screen has already played, newest last: a copy that arrives twice plays once. */
const handled = [];
const remember = (id) => {
  handled.push(id);
  if (handled.length > 32) handled.splice(0, handled.length - 32);
};

let curtainEl = null;

/** The curtain: a black sheet over everything on the screen, Foundry's windows and the stage alike. */
function curtain() {
  if (curtainEl?.isConnected) return curtainEl;
  curtainEl = document.createElement("div");
  curtainEl.id = "bi-scene-curtain";
  Object.assign(curtainEl.style, { position: "fixed", inset: "0", background: "#000", opacity: "0", pointerEvents: "none", zIndex: "100000" });
  document.body.append(curtainEl);
  return curtainEl;
}

/** Ease in and out: slow off the mark, slow into the end. */
const easeInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

/**
 * Fade the curtain to an opacity over `ms`, from wherever it is now; resolves when it has got there. Driven by the wall
 * clock, each frame setting the opacity for this moment, so a frame the page could not draw in time is caught up by the
 * next, and the fade always ends on time. Not a CSS transition or a keyframe animation: those run on the page's own
 * animation clock, which in the rig stalled while a stage was built (running at 4% of the wall's), so a transition back
 * to clear never began and the curtain held black, then vanished at once (2026-11-28). A tick every 50 ms keeps it
 * moving where the page sends no frames at all.
 */
function fadeTo(opacity, ms) {
  const el = curtain();
  const from = Number(el.style.opacity) || 0;
  el.style.transition = "none";
  el.style.pointerEvents = opacity > 0 ? "auto" : "none";
  el.dataset.to = String(opacity);
  el.dataset.fadeMs = String(Math.max(0, ms));
  const t0 = performance.now();
  return new Promise((resolve) => {
    let ended = false;
    let timer = null;
    const update = () => {
      if (ended) return;
      const k = ms > 0 ? Math.min(1, (performance.now() - t0) / ms) : 1;
      el.style.opacity = String(from + (opacity - from) * easeInOut(k));
      if (k < 1) return;
      ended = true;
      clearInterval(timer);
      if (opacity === 0) el.remove();
      resolve();
    };
    const frame = () => {
      update();
      if (!ended) requestAnimationFrame(frame);
    };
    timer = setInterval(update, 50);
    frame();
  });
}

/**
 * Resolves once this screen shows `sceneId` drawn (its canvas ready on that scene, and a moment for the stage over it),
 * or after `mostMs` whatever happens. Listening starts at once, so a scene drawn while the curtain is still going down is
 * not missed.
 */
function sceneDrawn(sceneId, mostMs) {
  return new Promise((resolve) => {
    let hook = null;
    let timer = null;
    const done = () => {
      clearTimeout(timer);
      if (hook !== null) Hooks.off("canvasReady", hook);
      hook = null;
      setTimeout(resolve, 400);
    };
    timer = setTimeout(done, mostMs);
    hook = Hooks.on("canvasReady", (c) => {
      if (c?.scene?.id === sceneId) done();
    });
    if (canvas?.ready && !canvas.loading && canvas.scene?.id === sceneId) done();
  });
}

/** Two frames drawn (the new stage on screen under the curtain), or a second, whichever comes first. */
const twoFrames = () => Promise.race([
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  wait(1000)
]);

/**
 * One screen's pass through the curtain: down, hold until the scene is drawn here (Foundry's canvas, and the stage over
 * it when the scene is a stage), up. The lift waits for the stage because building it is the heaviest work a change
 * does: begun under it, the ten-second fade stutters (found in the rig, 2026-11-28: the page drew no frames while the
 * stage was built).
 */
async function play({ sceneId, downMs, upMs }) {
  const most = downMs + CURTAIN_HOLD_MOST_MS;
  const drawn = sceneDrawn(sceneId, most);
  const staged = stageDrawnFor(sceneId, most);
  await fadeTo(1, downMs);
  await drawn;
  await staged;
  await twoFrames();
  await fadeTo(0, upMs);
}

/** Every screen: act on the GM's curtain messages. */
export function registerSceneCurtain() {
  game.socket.on(SOCKET, (payload, senderId) => {
    const decision = decideCurtain({ payload, senderIsGM: game.users?.get(senderId)?.isGM === true, handled });
    if (!decision.act) return;
    remember(payload.id);
    play(decision).catch((err) => {
      console.warn("Blank Inheritance | The scene curtain failed; lifting it:", err);
      fadeTo(0, 0);
    });
  });
}

/**
 * GM only. Change the scene for the whole table through the curtain: the session's first scene up from black over ten
 * seconds, any other a fade to black and back over five. Resolves when the GM's own curtain has lifted, with the fade
 * used, or null when this screen may not change the scene.
 */
export async function changeSceneThroughBlack(sceneId, { pullUsers = false } = {}) {
  if (!game.user?.isGM || !game.scenes.get(sceneId)) return null;
  const active = game.scenes.active;
  const fade = sceneFade({ fromKind: active ? active.getFlag(MODULE_ID, "kind") ?? "beat" : null });
  const payload = curtainMessage({ id: foundry.utils.randomID(), sceneId, fade });
  remember(payload.id);
  game.socket.emit(SOCKET, payload);
  const mine = play(payload);
  await wait(fade.downMs);
  const { cueScene } = await import("./director-panel.mjs");
  // no transition of the scene's own: the curtain is the transition
  await cueScene(sceneId, { transition: { type: null }, pullUsers });
  await mine;
  return fade;
}
