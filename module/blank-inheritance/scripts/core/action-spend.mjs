/**
 * Action pips that spend themselves — the pure half (Ingram, 2026-11-26, "link the SF2E system and the bottom UI
 * panel"; link 2 of interface-agent/DECK-AND-SF2E.md).
 *
 * The orb's bezel carries three actions and a reaction (core/orb-geometry.mjs), toggled by hand and all returned when
 * the creature's turn begins (foundry/deck.mjs). sf2e says what a card cost: a strike is an attack roll (one action),
 * and an action, feat or spell carries `actionCost` ({ type: "action" | "reaction" | "free", value }). A card posted
 * on the creature's own turn now spends that many pips; a reaction spends the reaction pip, on any turn. Free and
 * passive things spend nothing. The hand toggle stays, for whatever the table did that no card recorded.
 */

/** What a chat card cost, or null when it cost nothing the bezel counts. */
export function actionCostOf({ contextType = null, itemCost = null } = {}) {
  if (contextType === "attack-roll") return { actions: 1 };
  if (!itemCost || typeof itemCost !== "object") return null;
  if (itemCost.type === "reaction") return { reaction: true };
  const n = Number(itemCost.value);
  if (itemCost.type === "action" && [1, 2, 3].includes(n)) return { actions: n };
  return null;
}

/**
 * The bezel after a cost is spent: pips 0 to 2 are the actions, pip 3 the reaction; `true` means spent. Actions spend
 * the first unspent pips in order and never more than are left; a pip already spent by hand is never spent twice.
 */
export function spendPips(pips = [false, false, false, false], cost = null) {
  const next = [0, 1, 2, 3].map((i) => Boolean(pips?.[i]));
  if (!cost) return next;
  if (cost.reaction) {
    next[3] = true;
    return next;
  }
  let left = Math.max(0, Math.min(3, Number(cost.actions) || 0));
  for (let i = 0; i < 3 && left > 0; i++) {
    if (!next[i]) {
      next[i] = true;
      left -= 1;
    }
  }
  return next;
}

/** Whether a card spends from this creature's pips now: actions only on its own turn, a reaction on any turn. */
export function spendsNow(cost, { started = false, isTheirTurn = false } = {}) {
  if (!cost || !started) return false;
  return cost.reaction ? true : isTheirTurn;
}
