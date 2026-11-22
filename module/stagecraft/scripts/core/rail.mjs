/**
 * Where the GM's controls go when nothing else gives them a home, and what their keys say together. Pure.
 *
 * Ingram, 2026-11-21: "when I said it should be attached to the scene runner I meant it should be a button inside that Scene
 * Runner perhaps at the top to open it." Another module gives the controls a home of its own (foundry/rail.mjs,
 * `api.controls.setHome`): the adventure's GM Book has a Stage key on its top row and the panel stands in a drawer of the Book,
 * off the stage. With no home given (Stagecraft on its own), one small Stage key stands on the stage, clear of the interface
 * round the window's top left, and the panel opens under it. The cards the GM has chosen get a small toolbar of their own,
 * above them.
 */

export const RAIL = Object.freeze({
  gap: 10,            // between the interface's edge and the Stage key
  minLeft: 16,        // the key's least distance from the window's left
  minTop: 96,         // below Foundry's scene navigation, top left
  keyHeight: 40,      // the Stage key
  panelGap: 8,        // between the key and the panel under it
  panelWidth: 340,
  bottom: 16          // what a panel leaves free at the foot of the window
});

/** Where the Stage key stands on the page: past whatever the interface keeps down the left (`margins.left`), below the top. */
export function keyPlace(margins = {}, limits = RAIL) {
  const edge = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
  return {
    left: Math.round(Math.max(limits.minLeft, edge(margins?.left) + limits.gap)),
    top: Math.round(Math.max(limits.minTop, edge(margins?.top) + limits.gap))
  };
}

/** The open panel's place: under the Stage key, never off the right of the window; as tall as the window allows. */
export function panelPlace(key, viewportW, viewportH, limits = RAIL) {
  const left = Math.max(0, Math.min(key.left, viewportW - limits.panelWidth - 8));
  const top = key.top + limits.keyHeight + limits.panelGap;
  return { left: Math.round(left), top: Math.round(top), maxHeight: Math.max(160, Math.round(viewportH - top - limits.bottom)) };
}

/**
 * What the keys' marks say together, for the one key that opens them all (the Stage key, or a home's own): the most urgent
 * level any key shows ("bad" before "warn" before "on"), else null. A count alone (people waiting in the wings) is news on its
 * own key, not a call for the GM's eye.
 */
export function attentionOf(badges) {
  const levels = new Set([...(badges?.values?.() ?? [])].map((b) => b?.level));
  for (const level of ["bad", "warn", "on"]) if (levels.has(level)) return level;
  return null;
}

/**
 * Where the chosen cards' toolbar goes: centred over the box that holds all of them (`boxes`, each { left, top, right, bottom }
 * in window pixels), `margin` above it; below them if there is no room above; always wholly on screen. Null when there is
 * nothing chosen to stand over.
 */
export function seltoolPlace(boxes, toolW, toolH, viewW, viewH, margin = 14) {
  const list = (boxes ?? []).filter((b) => b && [b.left, b.top, b.right, b.bottom].every(Number.isFinite));
  if (!list.length) return null;
  const left = Math.min(...list.map((b) => b.left));
  const right = Math.max(...list.map((b) => b.right));
  const top = Math.min(...list.map((b) => b.top));
  const bottom = Math.max(...list.map((b) => b.bottom));
  const x = Math.min(Math.max(8, (left + right) / 2 - toolW / 2), Math.max(8, viewW - toolW - 8));
  let y = top - margin - toolH;
  if (y < 8) y = Math.min(bottom + margin, viewH - toolH - 8);
  return { x: Math.round(x), y: Math.round(Math.max(8, y)) };
}

/** The keys of the panel, in order, and what each shows. */
export const RAIL_KEYS = Object.freeze(["scene", "cast", "light", "chalk", "table", "more"]);
