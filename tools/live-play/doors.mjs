/**
 * Doors on an enemy's way (pure): which walls a step crosses can be opened, and how a turn's three actions are spent
 * moving through them.
 *
 * Ingram, 28 November 2026: "Do you have a plan for how you would deal with walls, rooms and doors? Opening a door
 * costs an action I believe." It does: Interact (1 action, manipulate) opens a door (Player Core pg. 408). A locked
 * door needs Force Open or Pick a Lock instead; a secret door is a wall to a creature that doesn't know it.
 *
 * Foundry: a wall's `door` is 0 none, 1 door, 2 secret; its `ds` (door state) 0 closed, 1 open, 2 locked
 * (CONST.WALL_DOOR_TYPES, CONST.WALL_DOOR_STATES).
 */

export const DOOR = { NONE: 0, DOOR: 1, SECRET: 2 };
export const STATE = { CLOSED: 0, OPEN: 1, LOCKED: 2 };

/**
 * What the walls a step crosses mean for a creature: "clear" (none), {kind: "door", ids} (closed doors it can open
 * with an Interact each), or {kind: "blocked", why}. `knowsSecrets`: the creature knows this place's secret doors.
 * @param {Array<{id: string, door: number, ds: number}>} walls  the movement-blocking walls the step crosses
 */
export function classifyCrossing(walls, { knowsSecrets = false } = {}) {
  if (!walls?.length) return { kind: "clear" };
  const ids = [];
  for (const w of walls) {
    const isDoor = w.door === DOOR.DOOR || (w.door === DOOR.SECRET && knowsSecrets);
    if (!isDoor) return { kind: "blocked", why: w.door === DOOR.SECRET ? "a secret door it doesn't know" : "a wall" };
    if (w.ds === STATE.LOCKED) return { kind: "blocked", why: "a locked door" };
    if (w.ds === STATE.OPEN) continue;
    ids.push(w.id);
  }
  return ids.length ? { kind: "door", ids: [...new Set(ids)] } : { kind: "clear" };
}

/**
 * How a turn spends its actions along a path. `steps` are the squares after the start, each {i, j, doorIds?} where
 * doorIds are the closed doors crossed to enter it. A Stride covers up to `speed` feet (diagonals 5 then 10, counted
 * afresh in each Stride); a door is opened by an Interact from the square before it, which ends the Stride.
 * @returns {{actions: Array<{type: "stride", squares: object[], feet: number} | {type: "interact", doorIds: string[]}>,
 *   reached: number, actionsUsed: number}}  reached: how many steps were completed (0 = none).
 */
export function planTurn(steps, { speed, actions = 3, feetPerSquare = 5, from = null } = {}) {
  const out = [];
  let k = 0, used = 0, prev = from;
  while (k < steps.length && used < actions) {
    const next = steps[k];
    if (next.doorIds?.length) {
      out.push({ type: "interact", doorIds: [...next.doorIds] });
      used++;
      // The door is open now; the step itself is taken by the next Stride.
      steps = steps.map((s, n) => (n === k ? { ...s, doorIds: [] } : s));
      continue;
    }
    const squares = [];
    let feet = 0, diagonals = 0;
    while (k < steps.length) {
      const s = steps[k];
      if (s.doorIds?.length) break;
      const diagonal = prev ? prev.i !== s.i && prev.j !== s.j : false;
      const cost = diagonal ? (diagonals % 2 === 1 ? 2 : 1) * feetPerSquare : feetPerSquare;
      if (feet + cost > speed) break;
      feet += cost;
      if (diagonal) diagonals++;
      squares.push({ i: s.i, j: s.j });
      prev = s;
      k++;
    }
    if (!squares.length) break; // can't move at all (speed below one square)
    out.push({ type: "stride", squares, feet });
    used++;
  }
  return { actions: out, reached: k, actionsUsed: used };
}
