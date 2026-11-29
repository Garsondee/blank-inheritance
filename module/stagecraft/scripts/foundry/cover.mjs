/**
 * Something covers the whole screen (the Luck Throw's wheel, foundry/luck.mjs): the stage beneath draws once, to settle, and
 * then rests until it is uncovered, as it does under a floor plan (host.mjs). Found 2026-11-29: under the wheel the 3D stage
 * went on drawing at full effort, unseen, and the wheel's own pictures came slow and jerky for it. Foundry's own canvas
 * rests too, its ticker stopped and started again.
 */
let covers = 0;
let stoppedTicker = false;

export function covered() { return covers > 0; }

/** Cover the screen; returns the function that uncovers it (call it once). */
export function cover() {
  covers++;
  const ticker = globalThis.canvas?.app?.ticker;
  if (covers === 1 && ticker?.started) { try { ticker.stop(); stoppedTicker = true; } catch { /* Foundry draws on */ } }
  let done = false;
  return () => {
    if (done) return;
    done = true;
    covers = Math.max(0, covers - 1);
    if (covers === 0 && stoppedTicker) { stoppedTicker = false; try { globalThis.canvas?.app?.ticker?.start(); } catch { /* nothing to restart */ } }
  };
}
