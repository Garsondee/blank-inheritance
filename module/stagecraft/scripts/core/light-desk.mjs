/**
 * The lighting desk's own small logic: which looks are there to summon, and a representative colour for each one's own
 * swatch. Pure (design/stagecraft/lighting.md). foundry/light-desk.mjs is the DOM: the lamp key, its type-to-summon
 * menu, and the fuller desk it opens into.
 */

import { BUILT_IN_LOOKS } from "./looks.mjs";

/** Every look a stage can summon: the built-ins, then a scene's own — a scene's own id wins over a built-in of the same name (core/looks.mjs#lookById does the same), in built-in order first so the library reads the same on every stage. */
export function allLooks(authoredLooks = []) {
  const own = new Map((authoredLooks ?? []).filter((l) => l?.id).map((l) => [l.id, l]));
  const out = [];
  for (const [id, entry] of Object.entries(BUILT_IN_LOOKS)) out.push(own.get(id) ?? entry);
  for (const l of authoredLooks ?? []) if (l?.id && !BUILT_IN_LOOKS[l.id]) out.push(l);
  return out;
}

/** Looks whose label or id contains every word of `query` (case-insensitive) — the lamp key's type-to-summon. An empty query matches everything, in the same order allLooks gave them. */
export function matchLooks(looks, query) {
  const words = String(query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...(looks ?? [])];
  return (looks ?? []).filter((l) => {
    const hay = `${l?.label ?? ""} ${l?.id ?? ""}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/**
 * A representative colour for a look's own swatch, [r, g, b]: its gel if it has one strong enough to see, else a
 * lantern or ambient recolour, else a neutral grey tinted by warmth and darkened towards master — so Blackout reads
 * black, Noir reads a cool grey, Emergency reads red, without a renderer in the loop.
 */
export function swatchColour(look) {
  if (!look) return [140, 140, 140];
  if (look.grade.gelStrength > 0.05) return look.grade.gelColour;
  if (look.lanterns.colour) return look.lanterns.colour;
  if (look.cards.ambientColour) return look.cards.ambientColour;
  const warm = Math.max(0, Math.min(1, (look.grade.warmth + 1) / 2));
  const base = Math.round(40 + 140 * Math.max(0, Math.min(1.5, look.master)));
  return [Math.round(base * (0.85 + 0.25 * warm)), Math.round(base * 0.88), Math.round(base * (1.1 - 0.2 * warm))].map((c) => Math.max(0, Math.min(255, c)));
}

/** "#rrggbb" from an [r, g, b] triple, for a CSS style attribute. */
export const cssColour = ([r, g, b]) => `#${[r, g, b].map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0")).join("")}`;
