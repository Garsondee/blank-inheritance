/**
 * What the interface takes along each edge of the window, so a screen's home look (core/look.mjs) fits the whole stage into
 * what is left. Asked afresh every time a home look is worked out, and watched by the host so the stage refits the moment
 * any of it moves (a drawer dragged wider, Foundry's sidebar folded away), never kept.
 *
 * Two kinds of furniture are counted. Foundry's own, which this module knows (`foundryMargins`): the scene controls down
 * the left, the sidebar down the right and the hotbar along the bottom (Ingram, 2026-11-21: "if I pull the Scene Runner from
 * one side and the Foundry UI from the other side in the camera needs to automatically frame itself"). And another module's,
 * which only it knows: it says so through `api.view.setMargins` (the adventure's GM Book, its rail and its deck).
 */

import { NS } from "./scene-data.mjs";

const providers = new Set();

/** provider() -> { left?, right?, top?, bottom? } in window pixels, as things are now. Returns a function that takes it away. */
export function registerMargins(provider) {
  if (typeof provider !== "function") throw new TypeError("a margins provider must be a function");
  providers.add(provider);
  return () => providers.delete(provider);
}

/** An element's box if it is on the screen now (drawn, with some size, not hidden), else null. */
function shown(doc, selector) {
  const el = doc?.querySelector?.(selector);
  if (!el || el.hidden) return null;
  const r = el.getBoundingClientRect?.();
  if (!r || !(r.width > 0) || !(r.height > 0)) return null;
  const style = doc.defaultView?.getComputedStyle?.(el);
  if (style && (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0)) return null;
  return r;
}

/**
 * Foundry's own interface along the edges, as it stands now: the scene controls down the left (whatever pushes Foundry's
 * left column along, a drawer, is counted with them), the sidebar down the right (open, or folded to its tabs) and the
 * hotbar along the bottom when it is shown. What stands in a corner (the scene navigation, the players' list) is not counted
 * along a whole edge. Nothing at all off Foundry (the bench).
 */
export function foundryMargins(doc = globalThis.document) {
  const vw = doc?.defaultView?.innerWidth ?? 0;
  const vh = doc?.defaultView?.innerHeight ?? 0;
  const out = {};
  if (!(vw > 0) || !(vh > 0)) return out;
  const controls = shown(doc, "#scene-controls");
  if (controls && controls.left < vw / 2 && controls.height > vh / 4) out.left = controls.right;
  const sidebar = shown(doc, "#sidebar");
  if (sidebar && sidebar.right > vw / 2 && sidebar.height > vh / 4) out.right = vw - sidebar.left;
  const hotbar = shown(doc, "#hotbar");
  if (hotbar && hotbar.top > vh / 2) out.bottom = vh - hotbar.top;
  return out;
}

/**
 * What of Foundry's own stands over the open middle without covering an edge whole, as boxes in window pixels: the chat
 * input it floats in the lower right beside a folded sidebar (`#chat-notifications .chat-input`). Counted whatever its
 * fade, since it takes a press wherever it stands. Nothing off Foundry (the bench gives its own stand-in).
 */
export function foundryObstacles(doc = globalThis.document) {
  const out = [];
  for (const el of doc?.querySelectorAll?.("#chat-notifications .chat-input") ?? []) {
    if (el.hidden || el.closest?.("#sidebar")) continue;
    const r = el.getBoundingClientRect?.();
    const style = doc.defaultView?.getComputedStyle?.(el);
    if (!r || !(r.width > 0) || !(r.height > 0) || style?.display === "none" || style?.visibility === "hidden") continue;
    out.push({ x: r.left, y: r.top, w: r.width, h: r.height });
  }
  return out;
}

const obstacleProviders = new Set();

/**
 * provider() -> [{ x, y, w, h }] in window pixels: what another module keeps over the open middle while a floor plan is up
 * (the adventure's round prompt and the GM's rooms desk). Returns a function that takes it away.
 */
export function registerObstacles(provider) {
  if (typeof provider !== "function") throw new TypeError("an obstacles provider must be a function");
  obstacleProviders.add(provider);
  return () => obstacleProviders.delete(provider);
}

/** Everything over the open middle now: Foundry's own (foundryObstacles) and every provider's; a provider that throws gives none. */
export function obstaclesNow(doc = globalThis.document) {
  const out = [...foundryObstacles(doc)];
  for (const provider of obstacleProviders) {
    try {
      for (const o of provider() ?? []) if ([o?.x, o?.y, o?.w, o?.h].every(Number.isFinite) && o.w > 0 && o.h > 0) out.push({ x: o.x, y: o.y, w: o.w, h: o.h });
    } catch (err) {
      console.warn(`${NS} | an obstacles provider failed`, err);
    }
  }
  return out;
}

/** The margins Foundry's interface and every provider ask for, the widest along each edge; a provider that throws asks for nothing. */
export function marginsNow({ except = null } = {}) {
  const out = { left: 0, right: 0, top: 0, bottom: 0 };
  for (const provider of [foundryMargins, ...providers]) {
    if (provider === except) continue;          // a provider asking what everyone else covers (the party's deck)
    try {
      const m = provider();
      for (const edge of Object.keys(out)) if (Number.isFinite(m?.[edge]) && m[edge] > out[edge]) out[edge] = m[edge];
    } catch (err) {
      console.warn(`${NS} | a margins provider failed`, err);
    }
  }
  return out;
}
