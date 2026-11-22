// Where a hand may carry a card, and the place under the hand (core/hand.mjs). Ingram, 2026-11-21, in a test bed painted
// from low down: "When I drag a card towards the back of the 'the atrium' scene instead of going towards the back it ends up
// moving right." The fixture below is that kind of painting: a hall of columns, the eye lower than a card is tall, the
// floor only the bottom fifth of the picture, the vanishing point left of the middle.

import { test } from "node:test";
import assert from "node:assert/strict";
import { Stage, STEP } from "../scripts/core/stage.mjs";
import { describeScene } from "../scripts/core/scene.mjs";
import { STAGE } from "../scripts/core/stage.mjs";
import { DEEPEST } from "../scripts/core/rigspace.mjs";
import { floorReach, floorUnder, floorLineAt, acrossAt, PAST_DEEPEST } from "../scripts/core/hand.mjs";

const LOW = {
  painting: { src: "paintings/hall.png", size: [1920, 960] },
  rig: { horizon: 0.8, floorFront: 0.94, depth: 1.1, vanish: 0.397, lift: 250 },
  cardScale: 0.53,
  occluders: [
    { id: "front-column", poly: [[0, 0.05], [0.125, 0.05], [0.125, 0.88], [0, 0.88]], base: 0.88, x: 0.062 },
    { id: "middle-column", poly: [[0.375, 0.05], [0.44, 0.05], [0.44, 0.83], [0.375, 0.83]], base: 0.83, x: 0.407 }
  ],
  marks: [
    { id: "foot-of-the-stair", at: [0.68, 0.835], label: "at the foot of the stair" },
    { id: "in-the-light", at: [0.58, 0.885], label: "in the light" }
  ]
};
const { scene } = describeScene(LOW);
const people = [
  { id: "host", name: "Host", at: [0.58, 0.885] },
  { id: "pc", name: "Player", pc: true }
];
const fresh = () => new Stage(scene, people);
const run = (s, seconds) => { for (let i = 0; i < Math.round(seconds / STEP); i++) s.step(STEP); };
const near = (a, b, tol, what = "") => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} is not within ${tol} of ${b}`);

test("seen from low down, the floor's back is as deep as the scene's own marks and the foot of its last column, with room behind", () => {
  const s = fresh();
  const stair = s.rig.place([0.68, 0.835]);
  const column = s.rig.standing([0.407, 0.83]);
  assert.ok(stair.Z < STAGE.limits.z[0], `the stair's mark (${Math.round(stair.Z)}) is deeper than the old fixed limit (${STAGE.limits.z[0]})`);
  assert.ok(s.floorReach.back < column.Z, "a card can stand behind the deepest column, to be hidden by it");
  assert.ok(s.floorReach.back >= DEEPEST, "never behind the painting's backdrop");
  s.hold("host", "gm");
  s.setHand("host", { x: stair.X, z: stair.Z });
  near(s.cards.get("host").hand.z, stair.Z, 1e-9, "the hand reaches the stair's mark");
});

test("a small room keeps the stage's usual back limit: only a scene that puts people deeper reaches further", () => {
  const shallow = describeScene({ ...LOW, rig: { horizon: 0.56, floorFront: 0.935, depth: 1.1, vanish: 0.52, lift: 70 }, occluders: [], marks: [{ id: "near", at: [0.5, 0.9] }] }).scene;
  const s = new Stage(shallow, []);
  assert.equal(s.floorReach.back, STAGE.limits.z[0]);
  const deep = floorReach(s.rig, { marks: [{ at: [0.5, 0.6] }] }, { limits: STAGE.limits });
  near(deep.back, Math.max(DEEPEST, s.rig.place([0.5, 0.6]).Z * (1 + PAST_DEEPEST)), 1e-9, "a deep mark takes the back with it");
});

test("a hand pushed straight up the screen carries the card back into the room, and past the back it stops there under the hand", () => {
  const s = fresh();
  const R = s.floorReach;
  const px = 1700;                                   // well right of the vanishing point (983 on the page)
  let lastZ = Infinity;
  for (let py = floorLineAt(s.rig, R.front) + 40; py > s.rig.cam.cy - 200; py -= 7) {
    const at = floorUnder(s.rig, px, py, R.back, R.front);
    assert.ok(at.z <= lastZ + 1e-9, `up the screen never comes forward (py ${py})`);
    lastZ = at.z;
    const seen = s.rig.screenOf(at.x, 0, at.z);
    near(seen.x, px, 1e-6, `the card stays under the hand across, wherever the hand is up the screen (py ${py}):`);
  }
  near(lastZ, R.back, 1e-6, "pushed past the back, it is at the back");
});

test("across, a card's foot is kept on the painting at its depth, not pinched to a fixed width far back", () => {
  const s = fresh();
  const R = s.floorReach;
  const [x0, x1] = acrossAt(s.rig, R.back);
  const left = s.rig.screenOf(x0, 0, R.back).x;
  const right = s.rig.screenOf(x1, 0, R.back).x;
  near(left, s.rig.map.ox, 1e-6, "the painting's left edge");
  near(right, s.rig.map.ox + 1920 * s.rig.map.s, 1e-6, "its right edge");
  assert.ok(x1 > STAGE.limits.x[1] * 2, "far back, the floor reaches well past the old fixed width");
  s.hold("host", "gm");
  s.setHand("host", { x: 1e6, z: R.back });
  near(s.cards.get("host").hand.x, x1, 1e-9);
});

test("the card is carried by its foot, wherever on it the hand took it: the floor under the foot's screen point is where the hand puts it", () => {
  const s = fresh();
  const c = s.cards.get("host");
  const foot = s.rig.screenOf(c.puppet.x, 0, c.Z);
  // taken by the head, well above the eye line (in this painting a card is taller than the eye is high)
  const head = s.rig.screenOf(c.puppet.x, 468 * 0.53, c.Z);
  assert.ok(head.y < s.rig.cam.cy, "the head is above the horizon: a level plane through it would never meet the floor in front");
  const off = { x: foot.x - head.x, y: foot.y - head.y };
  // the hand moves 60 page pixels straight up the screen: the foot goes 60 up, and the card goes deeper, not sideways
  const at = s.floorUnderHand("host", head.x + off.x, head.y - 60 + off.y);
  assert.ok(at.z < c.Z, "deeper");
  const seen = s.rig.screenOf(at.x, 0, at.z);
  near(seen.x, foot.x, 1e-6, "not sideways:");
  near(seen.y, foot.y - 60, 1e-6, "and exactly as far up as the hand went:");
});

test("a party card can be carried down to its rack and put away, even where the rack stands well in front of the stage", () => {
  const s = fresh();
  const pc = s.cards.get("pc");
  assert.equal(pc.racked, true, "a party card nobody has placed starts in the rack");
  const slot = s.rackSlots.find((r) => r.id === pc.rackSlot);
  assert.ok(slot.Z > s.floorReach.front + 170, `here the rack (${Math.round(slot.Z)}) is out of a hand's reach of the old front (${s.floorReach.front})`);
  s.hold("pc", "p1");
  s.setHand("pc", { x: slot.X, z: -900 });
  run(s, 1);
  s.setHand("pc", { x: slot.X, z: slot.Z });
  run(s, 1);
  const drop = s.release("pc");
  assert.equal(drop.rack, slot.id, "back in its slot");
  s.hold("host", "gm");
  s.setHand("host", { x: slot.X, z: slot.Z });
  assert.equal(s.cards.get("host").hand.z, s.floorReach.front, "anyone else stops at the stage's front");
});
