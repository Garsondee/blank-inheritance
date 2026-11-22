/**
 * Where a hand may carry a card across the floor, and the place on the floor under the hand. Pure.
 *
 * Ingram, 2026-11-21, in a test bed painted from low down (an atrium of columns, its eye lower than a card is tall): "When I
 * drag a card towards the back of the 'the atrium' scene instead of going towards the back it ends up moving right." Three
 * things did it, and all three are mended here:
 *
 *   - the hand was where the pointer's ray met a level plane at the height the card was taken by; seen from low down, that
 *     plane stood near or above the eye, and pushing the hand up the screen brought the card forward or flung it. Now the
 *     foot of the card is kept under the hand on the screen, wherever on the card it was taken (the host's drag), and the
 *     floor under that point is the place (`floorUnder`);
 *   - every stage stopped the hand at the same depth (z -2300), which in that atrium is barely past the front columns, short
 *     of the scene's own mark at the foot of the stair. Now the floor's back is as deep as the scene itself puts anyone (its
 *     marks) or hides anyone (the foot of its cut-outs), with room to stand behind the last of them (`floorReach`);
 *   - past that depth the hand still went up the screen, and the floor under it, held at the depth, ran away from the
 *     vanishing point (left of the middle there, so to the right). Now a hand pushed past the back or the front stops there
 *     along the screen's own line (a line of the floor at one depth is level across the picture), still under the hand, and
 *     across it is kept on the painting at that depth, not by a fixed width that pinched it to a narrow cone far back.
 *
 * And a party card may be carried down to its rack wherever the rack stands: in a low painting it stands well in front of
 * the stage, and a card that could never be brought within reach of its slot could never be put away by hand.
 */

import { DEEPEST } from "./rigspace.mjs";

/** How much deeper than the deepest place the scene uses the hand may still go: room to stand behind its last pillar. */
export const PAST_DEEPEST = 0.18;

/**
 * The depths a hand may carry a card between, in one scene: `back` (the most negative), `front` for anyone, and `rack`, the
 * front for a party card. Never shallower at the back than the stage's usual limit (`limits.z`), so a small room is as it was.
 */
export function floorReach(rig, scene, { limits, rackSlots = [] }) {
  const depths = [];
  for (const m of scene?.marks ?? []) { const p = rig.place(m.at); if (p) depths.push(p.Z); }
  for (const o of scene?.occluders ?? []) { const p = rig.standing([o.x, o.base]); if (p) depths.push(p.Z); }
  for (const z of scene?.zones ?? []) for (const pt of z.floor ?? []) { const p = rig.standing(pt); if (p) depths.push(p.Z); }
  const deepest = depths.length ? Math.min(...depths) : 0;
  const back = Math.max(DEEPEST, Math.min(limits.z[0], deepest * (1 + PAST_DEEPEST)));
  const front = limits.z[1];
  const rack = Math.max(front, ...rackSlots.map((s) => s.Z).filter(Number.isFinite));
  return { back, front, rack };
}

/** The painting's width at depth Z, as floor X (measured from the vanishing point): a card's foot stays on the painting. */
export function acrossAt(rig, Z) {
  const { cam, map, size } = rig;
  const k = cam.f / (cam.f - Z);
  const left = map.ox;
  const right = map.ox + size[0] * map.s;
  return [(left - cam.cx) / k, (right - cam.cx) / k];
}

/** Where on the reference page the floor at depth Z runs across (one level line in this camera). */
export function floorLineAt(rig, Z) {
  const { cam } = rig;
  return cam.cy + (cam.floorY - cam.cy) * (cam.f / (cam.f - Z));
}

/**
 * The place on the floor under a point of the reference page (px, py): the floor there, kept between `back` and `front`
 * along the screen's own line, so a hand pushed past either leaves its card there under it rather than sending it sideways,
 * and kept on the painting across. Always a place, even for a point above the horizon.
 */
export function floorUnder(rig, px, py, back, front) {
  const { cam } = rig;
  const y = Math.min(floorLineAt(rig, front), Math.max(floorLineAt(rig, back), py));
  const k = (y - cam.cy) / (cam.floorY - cam.cy);
  const Z = cam.f - cam.f / k;
  const [x0, x1] = acrossAt(rig, Z);
  return { x: Math.min(x1, Math.max(x0, (px - cam.cx) / k)), z: Z };
}
