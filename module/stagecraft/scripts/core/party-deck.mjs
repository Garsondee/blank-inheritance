/**
 * The party's deck (stage.md §4.2): where the party's own cards wait while their players are not using them, OFF the
 * picture, so a waiting card never covers a scene's people. Ingram, 2026-11-23, of the rack that stood in the painting's
 * bottom corners: "I feel like we need a 'deck' for the players to be in so they are held together, only a player pulling a
 * card from the deck removes their card allowing them to place it into the scene. That means we can have a dedicated area
 * for them which is out of the way." Found needed by QA the next day (Intake Medicals: the rack hid two people's nameplates,
 * and the hall's middle held only three cards beside it).
 *
 * The rack itself is unchanged (core/rack.mjs): a waiting card is still `racked`, in its slot, with its published place, so a
 * reload, the sync and every saved stage behave as before. Only where it is drawn changes: not on the stage (the renderer
 * leaves it out, and nothing picks it there) but as a tile in the deck, laid out here (pure) and drawn by
 * foundry/party-deck.mjs. Who may take a card out: its own player, or the GM (`mayPull`). Named `partyDeck` in code and "the party's deck" on screen: the adventure's own bottom panel is
 * also called its deck, and the two are never mixed.
 *
 * Where it goes, in the space the interface leaves round the stage's frame at home (core/look.mjs#homeLook), as two groups
 * of three in seat order, as the rack's two sides:
 *   - the band BELOW the picture, when it is tall enough for a tile: the left three under its left end, the right three under
 *     its right end (Ingram asks for no row "with very little on it", so the deck uses the band that is already there);
 *   - else the bands BESIDE the picture, three down each side from its bottom, when they are wide enough;
 *   - else a thin strip of its own along the bottom, as a margin the frame is fitted above (`reserve`).
 */

import { REF } from "./rigspace.mjs";
import { homeLook, cleanMargins } from "./look.mjs";
import { RACK_SIDES, RACK_PER_SIDE } from "./rack.mjs";

/**
 * The switch: off until pulling a card out of the deck and putting it back both work, so that the
 * auto-deploy never ships a deck the players cannot take their cards from. While off, the rack is drawn in the painting as
 * before and nothing of the deck shows.
 */
export const PARTY_DECK = true;

/** A tile's shape and sizes, in window pixels: as tall as a card is to its width, never smaller than a face can be read. */
export const DECK = Object.freeze({ aspect: 2 / 3, least: 64, most: 150, gap: 8, pad: 8 });

/** Where the page stands in the window at a look (core/look.mjs pageFrame, without needing a view). */
function frameOf(look, vw, vh, ref = REF) {
  const left = vw / 2 - look.cx * look.s, top = vh / 2 - look.cy * look.s;
  return { left, top, right: left + ref.W * look.s, bottom: top + ref.H * look.s };
}

/**
 * The deck's tiles for a window `vw` x `vh` whose interface covers `others` along its edges (everyone's margins but the
 * deck's own). Returns `{ where: "below" | "beside" | "reserve", reserve, tiles: [{ side, seat, x, y, w, h }] }`: `reserve`
 * is the bottom margin the deck asks for (0 unless it has nowhere else), tiles in window pixels, seat order within each side
 * as the rack's (the left side's from its outer end, the right side's from its outer end).
 */
export function deckLayout(vw, vh, others = null, { lift = 0 } = {}, ref = REF) {
  const m = cleanMargins(others, vw, vh);
  const look = homeLook(vw, vh, m, ref);
  const f = frameOf(look, vw, vh, ref);
  const { aspect, least, most, gap, pad } = DECK;
  const tiles = [];
  // below: the painting is lifted `lift` page pixels to clear the adventure's panel (core/diorama.mjs#coverMap), and the plain
  // strip it leaves at the page's bottom, down to the interface's edge, is the band the deck stands in
  const paintingBottom = f.top + (ref.H - Math.max(0, lift)) * look.s;
  const below = vh - m.bottom - paintingBottom;
  if (below - 2 * pad >= least) {
    const h = Math.min(most, below - 2 * pad), w = h * aspect;
    const y = paintingBottom + (below - h) / 2;
    for (let seat = 0; seat < RACK_PER_SIDE; seat++) {
      tiles.push({ side: "left", seat, x: f.left + seat * (w + gap), y, w, h });
      tiles.push({ side: "right", seat, x: f.right - w - seat * (w + gap), y, w, h });
    }
    return { where: "below", reserve: 0, tiles: order(tiles) };
  }
  // beside: the bands either side of the frame, a column of three from the frame's bottom up
  const beside = Math.min(f.left - m.left, vw - m.right - f.right);
  const tall = (paintingBottom - f.top - 2 * gap) / RACK_PER_SIDE;
  if (beside - 2 * pad >= least * aspect && tall >= least) {
    const h = Math.min(most, (beside - 2 * pad) / aspect, tall), w = h * aspect;
    for (let seat = 0; seat < RACK_PER_SIDE; seat++) {
      const y = paintingBottom - h - seat * (h + gap);
      tiles.push({ side: "left", seat, x: f.left - pad - w, y, w, h });
      tiles.push({ side: "right", seat, x: f.right + pad, y, w, h });
    }
    return { where: "beside", reserve: 0, tiles: order(tiles) };
  }
  // neither: a strip of its own along the bottom, which the frame is fitted above
  const reserve = Math.max(0, least + 2 * pad - Math.max(0, below));
  const look2 = homeLook(vw, vh, { ...m, bottom: m.bottom + reserve }, ref);
  const g = frameOf(look2, vw, vh, ref);
  const y = g.top + (ref.H - Math.max(0, lift)) * look2.s + pad, h = least, w = h * aspect;
  for (let seat = 0; seat < RACK_PER_SIDE; seat++) {
    tiles.push({ side: "left", seat, x: g.left + seat * (w + gap), y, w, h });
    tiles.push({ side: "right", seat, x: g.right - w - seat * (w + gap), y, w, h });
  }
  return { where: "reserve", reserve, tiles: order(tiles) };
}

/** Tiles in the rack's own order: the left side's seats, then the right side's (core/rack.mjs#rackSlots). */
const order = (tiles) => tiles.sort((a, b) => RACK_SIDES.indexOf(a.side) - RACK_SIDES.indexOf(b.side) || a.seat - b.seat);

/** The tile for a rack slot id (`rack-left-0` ...), or null. */
export function tileForSlot(layout, slotId) {
  const m = /^rack-(left|right)-(\d)$/.exec(String(slotId ?? ""));
  return m ? layout.tiles.find((t) => t.side === m[1] && t.seat === Number(m[2])) ?? null : null;
}

/**
 * Whether a window point is over the deck: on a seat, empty or not, or (with the deck below the picture) anywhere along the
 * strip between its outer seats, so a card let go in the gap between the two groups is put away too.
 */
export function overDeck(layout, x, y, slack = DECK.pad) {
  const on = (t) => x >= t.x - slack && x <= t.x + t.w + slack && y >= t.y - slack && y <= t.y + t.h + slack;
  if (layout.where === "below" && layout.tiles.length) {
    const left = Math.min(...layout.tiles.map((t) => t.x)), right = Math.max(...layout.tiles.map((t) => t.x + t.w));
    const top = Math.min(...layout.tiles.map((t) => t.y)), bottom = Math.max(...layout.tiles.map((t) => t.y + t.h));
    return on({ x: left, y: top, w: right - left, h: bottom - top });
  }
  return layout.tiles.some(on);
}

/**
 * What the stage draws of a snapshot (core/stage.mjs#snapshot): every card but a party card waiting in the deck, which is
 * drawn as a tile off the picture instead. With the deck off (`on` false) the snapshot is drawn as it is.
 */
export function onStage(snapshot, on = PARTY_DECK) {
  if (!on || !snapshot?.cards?.some((c) => c.racked)) return snapshot;
  return { ...snapshot, cards: snapshot.cards.filter((c) => !c.racked) };
}

/** The cards waiting in the deck, by their rack slot: [{ id, slot, name, portrait?, colour? }] from a stage's cards. */
export function deckCards(cards) {
  const out = [];
  for (const c of cards?.values?.() ?? cards ?? []) {
    if (!c?.racked || !c.rackSlot) continue;
    out.push({ id: c.id, slot: c.rackSlot, name: c.person?.name ?? c.id, portrait: c.person?.portrait ?? null, colour: c.person?.colour ?? null });
  }
  return out;
}

/**
 * Who may take a card out of the deck: the player who owns it, or the GM (for an absent player). Stricter than holding a card
 * on the stage (foundry/scene-data.mjs#canHold lets anyone hold a card nobody owns): Ingram, "only a player pulling a card
 * from the deck removes their card". `person` is a stage card's person ({ pc, owners }), `user` { id, isGM }.
 */
export function mayPull(person, user, { handsOff = false } = {}) {
  if (!person?.pc) return false;
  if (user?.isGM === true) return true;
  if (handsOff) return false;
  return Array.isArray(person.owners) && person.owners.includes(user?.id);
}

/**
 * Keep the deck clear of what stands in a corner of the window, which the margins do not count along a whole edge (Foundry's
 * floating chat box, found over the right group's outer seat in the playtest rig, 2026-11-25): a group with a tile that
 * `blocked(tile)` says is covered steps inward a seat at a time, up to `steps`, and stays where it was if it never clears.
 */
export function nudgeClear(layout, blocked, steps = 3) {
  const tiles = layout.tiles.map((t) => ({ ...t }));
  for (const side of ["left", "right"]) {
    const group = tiles.filter((t) => t.side === side);
    if (!group.length) continue;
    const pitch = group.length > 1 ? Math.abs(group[1].x - group[0].x) || group[0].w + DECK.gap : group[0].w + DECK.gap;
    const dir = side === "left" ? 1 : -1;
    for (let k = 0; k <= steps; k++) {
      const moved = group.map((t) => ({ ...t, x: t.x + dir * k * pitch }));
      if (moved.every((t) => !blocked(t))) { moved.forEach((m, i) => Object.assign(group[i], m)); break; }
    }
  }
  return { ...layout, tiles };
}
