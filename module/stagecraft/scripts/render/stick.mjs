/**
 * The stick a held card rides on, as both pictures draw it (render/three/cards.mjs, render/flat/backend.mjs). Plain numbers in
 * card units, multiplied by the card's scale: the grip narrows from `top` to `foot`, and the owner's band is painted round it
 * from `band[0]` to `band[1]` above its foot, in the owner's colour. A glowing ring stood there until 2026-11-21 (Ingram: "the
 * neon donuts aren't a great fit for the visuals").
 */

export const STICK = Object.freeze({ foot: 6.4, top: 8.5, band: Object.freeze([7, 21]) });

/** The grip's radius at height `y` above its foot, for a grip `run` long, at scale `s`. */
export function gripRadius(y, run, s) {
  return (STICK.foot + (STICK.top - STICK.foot) * Math.min(1, Math.max(0, run > 0 ? y / run : 0))) * s;
}
