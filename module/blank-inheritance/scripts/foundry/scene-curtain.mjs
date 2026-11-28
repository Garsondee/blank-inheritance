/**
 * The black curtain every screen passes through when the scene changes (C158, bi-92s.4; core/scene-fade.mjs is the
 * rule). The GM's screen begins it: it tells every other screen on the module's socket, fades its own curtain down,
 * changes the scene under it with no transition of the scene's own, and each screen lifts its curtain once it has drawn
 * the new scene, so nobody sees a scene still loading. The session's first scene comes up from black over ten seconds;
 * any other change is a fade to black and back over five.
 */

import { sceneFade, curtainMessage, decideCurtain, CURTAIN_HOLD_MOST_MS } from "../core/scene-fade.mjs";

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

/** Fade the curtain to an opacity over `ms`; resolves when it has got there. */
async function fadeTo(opacity, ms) {
  const el = curtain();
  el.style.transition = `opacity ${Math.max(0, ms)}ms ease-in-out`;
  void el.offsetWidth; // the transition starts from where the curtain is now
  el.style.opacity = String(opacity);
  el.style.pointerEvents = opacity > 0 ? "auto" : "none";
  await wait(ms);
  if (opacity === 0) el.remove();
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

/** One screen's pass through the curtain: down, hold until the scene is drawn here, up. */
async function play({ sceneId, downMs, upMs }) {
  const drawn = sceneDrawn(sceneId, downMs + CURTAIN_HOLD_MOST_MS);
  await fadeTo(1, downMs);
  await drawn;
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
