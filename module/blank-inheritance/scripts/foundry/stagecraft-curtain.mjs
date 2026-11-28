/**
 * The black curtain's one question of Stagecraft (foundry/scene-curtain.mjs; C158, bi-92s.4): is the new scene's stage
 * drawn yet? Building a stage is the heaviest work a scene change does, and a fade begun before it is done stutters, so
 * the curtain starts to lift only once Stagecraft says the stage is drawing. Part of the adventure's one bridge to
 * Stagecraft (the files named stagecraft-*.mjs; test/stagecraft-boundary.test.mjs, rule 3).
 */

const NS = "stagecraft";

/**
 * Resolves once this screen's stage for `sceneId` is drawing (`stagecraft.stageReady`), at once when that scene is not a
 * stage or Stagecraft is not here, or after `mostMs` whatever happens. Listening starts when called.
 */
export function stageDrawnFor(sceneId, mostMs = 15000) {
  const api = game.modules.get(NS)?.active ? game.modules.get(NS)?.api : null;
  const scene = game.scenes.get(sceneId);
  if (!api || !scene || !api.scenes?.isStage?.(scene)) return Promise.resolve(false);
  // the curtain asks before the scene changes, so the stage built for it is announced after this call
  return new Promise((resolve) => {
    let hook = null;
    const done = (drawn) => {
      clearTimeout(timer);
      if (hook !== null) Hooks.off(`${NS}.stageReady`, hook);
      hook = null;
      resolve(drawn);
    };
    const timer = setTimeout(() => done(false), mostMs);
    hook = Hooks.on(`${NS}.stageReady`, (h) => {
      if (h?.scene?.id === sceneId) done(true);
    });
  });
}
