/**
 * The party's rack (stage.md §4.2, diorama.md §11.3): two small holding areas either side of the deck, each with up
 * to three slots, where a party card stands at half size with its handle out until its player picks it up.
 *
 * The rack belongs to the screen, not the painting: its slots are fixed points of the 2560 x 1440 reference page,
 * turned into floor positions once per scene through the same unprojection the floor itself already uses
 * (diorama.mjs#unprojectFloor), so the existing stage engine can place, grab and release a racked card exactly like
 * any other — no separate rendering path, no separate hit-testing. A card in the rack is a real card
 * (core/stage.mjs's own `Stage#cards`): it has a floor X/Z (the slot's own), stands at half scale
 * (puppets.mjs#FEEL.parked), shows its handle (grip held out, not sprung down to nothing), and is exempt from bumps
 * (puppets.mjs#collide already skips a puppet whose `home` is `"wings"` — built for exactly this, never wired to
 * anything until now) and from magnets and zone checks (core/stage.mjs). Picking one up is an ordinary grab;
 * letting go near a slot snaps it back in, the same way letting go near a mark settles onto it
 * (core/marks.mjs#nearestFree is the model `nearestFreeSlot` below follows).
 */

import { unprojectFloor } from "./diorama.mjs";

export const RACK_SIDES = Object.freeze(["left", "right"]);
export const RACK_PER_SIDE = 3;

/** How close a drop must land to a slot to snap into it, in world units — the same kind of number a mark's own reach is. */
export const RACK_REACH = 170;

/**
 * The six slots' fixed points of the 2560 x 1440 reference page, seat order left to right within each side, the
 * left rack first. First-draft numbers: a band low in each bottom corner, clear of the centre where the deck's own
 * controls sit. Meant to be checked against a real screen and adjusted; nothing else here cares what they are.
 */
export const RACK_PIXELS = Object.freeze({
  left: Object.freeze([[100, 1250], [260, 1250], [420, 1250]]),
  right: Object.freeze([[2460, 1250], [2300, 1250], [2140, 1250]])
});

/** The row of the page the rack stands on (RACK_PIXELS' own). */
export const RACK_Y = 1250;

/**
 * The six slots' points of the page for party cards `cardW` page pixels wide where the rack stands: the outermost card a
 * margin and its own half width in from the edge, so no card of the party is cut off by the window; each card overlapping
 * the next by at most `overlap` of its width, so every face still shows; and the innermost card's middle no further in
 * than `inner` of the page, so the middle stays open for the scene's own people (when three will not fit that way, they
 * close up, never past the edge). Found 2026-11-21 on a real-scale scene: RACK_PIXELS, drawn up for smaller cards, cut
 * the outer card a quarter off the screen and left the middle one's face as a sliver.
 */
export function rackLayout(cardW, { pageW = 2560, y = RACK_Y, margin = 24, overlap = 0.42, inner = 0.3 } = {}) {
  const half = Math.max(0, Number(cardW) || 0) / 2;
  const first = margin + half;
  const innermost = pageW * inner;
  let step = Math.max(half * 2 * (1 - overlap), 120);
  if (first + 2 * step > innermost) step = Math.max(40, (innermost - first) / 2);
  const xs = [first, first + step, first + 2 * step].map((x) => Math.round(x));
  return { left: xs.map((x) => [x, y]), right: xs.map((x) => [pageW - x, y]) };
}

/** How wide a card `cardW` world units wide (before its depth's growth) is drawn on the page where the rack stands. */
export function rackCardWidth(rig, cardW, grow = null) {
  const p = unprojectFloor(rig.cam, rig.ref.W / 2, RACK_Y);
  if (!p) return cardW;
  const w = cardW * (typeof grow === "function" ? grow(p.z) : 1);
  const X = p.x - rig.cam.cx;
  return Math.abs(rig.screenOf(X + w / 2, 0, p.z).x - rig.screenOf(X - w / 2, 0, p.z).x);
}

/**
 * The rack's slots as floor positions, for one scene's own rig: `[{ id, side, seat, X, Z }]`, in seat order (the
 * left rack's own left-to-right, then the right rack's). A slot whose pixel would fall above the horizon — an
 * unusually flat rig — is left out rather than given a nonsense position; a scene need not have six. Given the scene's
 * card width (`cardW`, world units at its card scale, and `grow` for its depth), the slots are laid out for cards that
 * size (rackLayout); without it, the first-draft RACK_PIXELS.
 */
export function rackSlots(rig, { cardW = null, grow = null } = {}) {
  const pixels = Number.isFinite(cardW) && cardW > 0 ? rackLayout(rackCardWidth(rig, cardW, grow), { pageW: rig.ref.W }) : RACK_PIXELS;
  const out = [];
  for (const side of RACK_SIDES) {
    pixels[side].forEach(([sx, sy], seat) => {
      const p = unprojectFloor(rig.cam, sx, sy);
      if (!p) return;
      out.push({ id: `rack-${side}-${seat}`, side, seat, X: p.x - rig.cam.cx, Z: p.z });
    });
  }
  return out;
}

/** The n-th party member's own default slot (seat order across both racks, left rack first), or null past the last one. */
export function slotForSeat(slots, n) {
  return Number.isInteger(n) && n >= 0 && n < slots.length ? slots[n] : null;
}

/**
 * The nearest free slot to a floor point, within `reach`, or null — `taken` is the set of slot ids some OTHER card
 * already occupies (a card being released is not, at this moment, in any slot itself, so there is nothing of its
 * own to exclude).
 */
export function nearestFreeSlot(slots, taken, x, z, reach = RACK_REACH) {
  let best = null;
  let bestD = Infinity;
  for (const s of slots) {
    if (taken.has(s.id)) continue;
    const d = Math.hypot(s.X - x, s.Z - z);
    if (d < bestD && d <= reach) { best = s; bestD = d; }
  }
  return best;
}

/** The slot ids currently occupied, from the cards' own `rackSlot` field. */
export function slotsTaken(cards) {
  const out = new Set();
  for (const c of cards) if (c.rackSlot) out.add(c.rackSlot);
  return out;
}
