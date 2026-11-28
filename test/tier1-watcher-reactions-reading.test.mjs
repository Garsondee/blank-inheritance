// The Watcher's reaction spotter and turn reader (tools/live-play/reactions.mjs, pc-reading.mjs): Ingram,
// 2026-11-28, pause for reactions ("I don't mind allowing that built in pause"), and "Are you reading my character
// turns also so that you can work out what I'm doing?"

import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyReaction, firstSquareLeftInReach, reactionTriggers } from "../tools/live-play/reactions.mjs";

test("a Stride stops where it first leaves a square in a PC's reach: entering reach provokes nothing", () => {
  const row = (js) => js.map((j) => ({ i: 0, j }));
  const reachOf = (j0) => (s) => Math.abs(s.j - j0) <= 1; // a PC at column j0, 5 ft reach
  assert.equal(firstSquareLeftInReach(row([0, 1, 2, 3, 4]), reachOf(3)), 3, "it leaves c2 (in reach) on step 3");
  assert.equal(firstSquareLeftInReach(row([3, 4, 5, 6]), reachOf(3)), 1, "starting in reach: the first step provokes");
  assert.equal(firstSquareLeftInReach(row([0, 1]), reachOf(9)), -1, "never in reach");
  assert.equal(firstSquareLeftInReach(row([0, 1, 2]), reachOf(3)), -1, "ending on arrival in reach provokes nothing");
  assert.equal(firstSquareLeftInReach(row([0, 1, 2]), reachOf(2)), 2, "passing through reach provokes on the way out");
  assert.equal(firstSquareLeftInReach([], reachOf(0)), -1);
});

test("a PC's reaction reads like an enemy's: Nimbus Surge is Reactive Strike's shape", () => {
  const dae = { id: "dae", name: "Dae", reactions: [{ name: "Nimbus Surge", kind: classifyReaction("Trigger A creature within your reach uses a manipulate action or a move action, makes a ranged attack, or leaves a square during a move action it's using.") }] };
  assert.equal(reactionTriggers({ kind: "action", traits: [], attack: true, ranged: true, inReach: { dae: true } }, [dae])[0].reaction, "Nimbus Surge");
  assert.equal(reactionTriggers({ kind: "action", traits: ["manipulate"], inReach: { dae: true } }, [dae])[0].why, "a manipulate action in reach");
});
import { readIntent, summarizeTurn } from "../tools/live-play/pc-reading.mjs";

const REACTIVE = "Trigger A creature within the monster's reach uses a manipulate action or a move action, makes a ranged attack, or leaves a square during a move action it's using. Effect The monster attempts a melee Strike";
const NIMBUS = "Trigger A creature within your reach uses a manipulate action or a move action, makes a ranged attack, or leaves a square during a move action it's using.";
const WARPWAVE = "Frequency once every 10 minutes Trigger A creature targets the nodocite gunner with an attack Effect The nodocite gunner warps reality";

test("reactions are read from their own text: Reactive Strike's shape, being targeted, or manual", () => {
  assert.equal(classifyReaction(REACTIVE), "reactive-strike");
  assert.equal(classifyReaction(NIMBUS), "reactive-strike");
  assert.equal(classifyReaction(WARPWAVE), "targeted");
  assert.equal(classifyReaction("Trigger An ally attempts a skill check"), "manual");
});

const tough = { id: "t", name: "Tough", reactions: [{ name: "Reactive Strike", kind: "reactive-strike" }] };
const gunner = { id: "g", name: "Gunner", reactions: [{ name: "Warpwave", kind: "targeted" }] };

test("leaving a square in reach triggers Reactive Strike; one square might be a Step, so it asks", () => {
  assert.deepEqual(reactionTriggers({ kind: "move", pcId: "p", squares: 3, wasInReach: { t: true } }, [tough]),
    [{ enemyId: "t", name: "Tough", reaction: "Reactive Strike", why: "it left a square in reach" }]);
  assert.equal(reactionTriggers({ kind: "move", pcId: "p", squares: 1, wasInReach: { t: true } }, [tough])[0].askStep, true);
  assert.deepEqual(reactionTriggers({ kind: "move", pcId: "p", squares: 3, wasInReach: { t: false } }, [tough]), []);
});

test("a manipulate action or a ranged attack in reach triggers it; a melee attack doesn't", () => {
  const inReach = { t: true };
  assert.equal(reactionTriggers({ kind: "action", traits: ["Manipulate"], inReach }, [tough])[0].why, "a manipulate action in reach");
  assert.equal(reactionTriggers({ kind: "action", traits: [], attack: true, ranged: true, inReach }, [tough])[0].why, "a ranged attack in reach");
  assert.deepEqual(reactionTriggers({ kind: "action", traits: [], attack: true, ranged: false, inReach }, [tough]), []);
  assert.deepEqual(reactionTriggers({ kind: "action", traits: ["manipulate"], inReach: { t: false } }, [tough]), []);
});

test("being targeted triggers Warpwave; a used reaction or a creature that can't act never triggers", () => {
  assert.equal(reactionTriggers({ kind: "action", attack: true, targetIds: ["g"], inReach: {} }, [gunner])[0].reaction, "Warpwave");
  assert.deepEqual(reactionTriggers({ kind: "action", attack: true, targetIds: ["x"], inReach: {} }, [gunner]), []);
  assert.deepEqual(reactionTriggers({ kind: "action", attack: true, targetIds: ["g"] }, [{ ...gunner, used: true }]), []);
  assert.deepEqual(reactionTriggers({ kind: "move", squares: 4, wasInReach: { t: true } }, [{ ...tough, canAct: false }]), []);
  const both = reactionTriggers({ kind: "action", traits: [], attack: true, ranged: true, targetIds: ["g"], inReach: { t: true } }, [tough, gunner]);
  assert.deepEqual(both.map((x) => x.name), ["Tough", "Gunner"], "each enemy answers for itself");
});

test("a PC's turn reads as one line, and its focus is the enemy it went for most", () => {
  const events = [
    { kind: "move", from: { i: 24, j: 18 }, to: { i: 23, j: 18 } },
    { kind: "move", from: { i: 23, j: 18 }, to: { i: 22, j: 17 }, toward: "the Gunner" },
    { kind: "action", name: "Aim" },
    { kind: "attack", item: "Semi-Auto Pistol", target: "the Gunner", outcome: "success" }
  ];
  assert.equal(summarizeTurn("Iseph", events), "Iseph: moved c18r24 to c17r22, toward the Gunner; Aim; attacked the Gunner with Semi-Auto Pistol (hit).");
  assert.deepEqual(readIntent(events), { focus: "the Gunner", protecting: null });
  assert.equal(summarizeTurn("Dae", []), "Dae: no action seen.");
  assert.equal(summarizeTurn("Dae", [{ kind: "save", save: "Reflex", dc: 13, why: "Bursting Rubble", outcome: "success" }]), "Dae: Reflex DC 13 against Bursting Rubble: success.");
  assert.deepEqual(readIntent([{ kind: "heal", target: "Iseph", amount: 6 }, { kind: "spell", name: "Heal", target: "Iseph" }]), { focus: "Iseph", protecting: "Iseph" });
});
