// The Watcher's reset turn (tools/live-play/turn-snapshot.mjs): Ingram, 2026-11-28, "a sort of 'reset turn' function".
// A turn's moves, damage, conditions, spent uses and the tracker go back; nothing else is touched.

import { test } from "node:test";
import assert from "node:assert/strict";
import { describeRestore, planRestore } from "../tools/live-play/turn-snapshot.mjs";

const clone = (o) => JSON.parse(JSON.stringify(o));
const snapshot = {
  at: 1,
  combat: { id: "C1", round: 2, turn: 1 },
  tokens: {
    khefak: { name: "Khefak", x: 700, y: 560, elevation: 0, hidden: false, hp: { value: 28, temp: 0 },
      items: { claw: { _id: "claw", type: "melee", system: { bonus: { value: 11 } } },
        blast: { _id: "blast", type: "action", system: { frequency: { max: 1, per: "round", value: 1 } } } } },
    chk: { name: "Chk Chk", x: 2240, y: 3500, elevation: 0, hidden: false, hp: { value: 12, temp: 3 },
      items: { patch: { _id: "patch", type: "consumable", system: { quantity: 2, uses: { value: 1, max: 1 } } },
        pistol: { _id: "pistol", type: "weapon", system: { equipped: { carryType: "worn", handsHeld: 0 } } },
        frightened: { _id: "frightened", type: "condition", system: { value: { value: 1 } } } } }
  }
};

test("an untouched board needs nothing", () => {
  assert.deepEqual(planRestore(snapshot, clone(snapshot)), []);
  assert.equal(describeRestore([]), "nothing to undo");
});

test("a whole turn is undone: the move, the damage, the new condition, the spent use, the tracker", () => {
  const now = clone(snapshot);
  now.combat.turn = 2;
  Object.assign(now.tokens.khefak, { x: 1260, y: 840 });
  now.tokens.khefak.items.blast.system.frequency.value = 0;
  now.tokens.chk.hp = { value: 0, temp: 0 };
  now.tokens.chk.items.grabbed = { _id: "grabbed", type: "condition", system: {} };
  now.tokens.chk.items.frightened.system.value.value = 2;
  now.tokens.chk.items.patch.system.quantity = 1;
  now.tokens.chk.items.pistol.system.equipped = { carryType: "held", handsHeld: 1 };
  const ops = planRestore(snapshot, now);
  const find = (kind, tokenId) => ops.find((o) => o.kind === kind && (!tokenId || o.tokenId === tokenId));
  assert.deepEqual(find("token", "khefak").update, { x: 700, y: 560 });
  assert.deepEqual(find("updateItems", "khefak").updates, [{ _id: "blast", "system.frequency": { max: 1, per: "round", value: 1 } }]);
  assert.deepEqual(find("hp", "chk").update, { "system.attributes.hp.value": 12, "system.attributes.hp.temp": 3 });
  assert.deepEqual(find("deleteItems", "chk").ids, ["grabbed"]);
  const chkItems = find("updateItems", "chk").updates;
  assert.deepEqual(chkItems.find((u) => u._id === "patch"), { _id: "patch", "system.quantity": 2 });
  assert.deepEqual(chkItems.find((u) => u._id === "pistol"), { _id: "pistol", "system.equipped": { carryType: "worn", handsHeld: 0 } });
  assert.deepEqual(chkItems.find((u) => u._id === "frightened"), { _id: "frightened", "system.value": { value: 1 } });
  assert.deepEqual(find("combat").update, { round: 2, turn: 1 });
  assert.match(describeRestore(ops, { khefak: "Khefak", chk: "Chk Chk" }), /Khefak back to its square; .*Chk Chk HP put back/);
});

test("what the turn used up or removed comes back as it was, under its own id", () => {
  const now = clone(snapshot);
  delete now.tokens.chk.items.patch;
  delete now.tokens.chk.items.frightened;
  const op = planRestore(snapshot, now).find((o) => o.kind === "createItems");
  assert.deepEqual(op.items.map((i) => i._id).sort(), ["frightened", "patch"]);
  assert.equal(op.items.find((i) => i._id === "patch").system.quantity, 2);
});

test("a token that is gone is reported, never recreated; a different combat is left alone", () => {
  const now = clone(snapshot);
  delete now.tokens.khefak;
  now.combat = { id: "C2", round: 9, turn: 0 };
  const ops = planRestore(snapshot, now);
  assert.deepEqual(ops.find((o) => o.kind === "missing"), { kind: "missing", tokenId: "khefak", name: "Khefak" });
  assert.equal(ops.some((o) => o.kind === "combat"), false);
  assert.throws(() => planRestore(null, now), /no snapshot/);
});

test("fields a turn doesn't change are never touched, even if they differ", () => {
  const now = clone(snapshot);
  now.tokens.khefak.items.claw.system.bonus.value = 99;
  assert.deepEqual(planRestore(snapshot, now), []);
});
