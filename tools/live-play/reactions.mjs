/**
 * Which enemy reactions a PC's action triggers (pure). The page sees each PC move and chat card as it happens, asks
 * this, and when a reaction is triggered pauses the game and wakes the agent to decide.
 *
 * Ingram, 28 November 2026: "Do you have a good plan for using Pause and Unpause so that you can interrupt a player
 * turn ... I'm thinking about reactions", and "Monsters/Bad Guys ... should just be allowed to choose when to react
 * depending on the situation, which I don't mind allowing that built in pause to give you time to consider".
 *
 * Reactions are read from each enemy's own text. Two shapes are recognised and watched; every other reaction is
 * "manual": the agent decides it when it reads the turn.
 *   reactive-strike : "a creature within (its) reach uses a manipulate action or a move action, makes a ranged attack,
 *                     or leaves a square during a move action" (Reactive Strike, Nimbus Surge ...)
 *   targeted        : "a creature targets (it) with an attack" (Warpwave ...)
 * A Step doesn't trigger reactions (Player Core pg. 410): a move of one square may have been a Step, so it is flagged
 * to ask, not taken as read. One reaction a round per creature (Player Core: "up to one reaction during a round").
 *
 * Both ways (Ingram, 28 November: the pause is for when an enemy gets a reaction "OR when a player could get a
 * reaction"): the same shapes are read from the PCs' own reaction feats (Nimbus Surge is Reactive Strike's shape), and
 * the agent's page checks them BEFORE each enemy action, so a player can react before the enemy goes on.
 */

export function classifyReaction(text) {
  const t = String(text ?? "").replace(/\s+/g, " ");
  if (/within (?:the monster's|its|your|their) reach uses a manipulate action or a move action/i.test(t)) return "reactive-strike";
  if (/targets (?:the [\w\s-]+?|it|you|them) with an attack/i.test(t)) return "targeted";
  return "manual";
}

/**
 * Where a Stride along `squares` (the start first) first leaves a square in someone's reach: the index k of the step
 * that leaves squares[k - 1], or -1. Entering reach provokes nothing; leaving a square inside it does (Reactive Strike's
 * "leaves a square during a move action"). The mover stops on squares[k - 1] while the reaction is offered.
 * @param {Array<{i:number, j:number}>} squares
 * @param {(square) => boolean} inReach  whether a square is inside the reacting creature's reach
 */
export function firstSquareLeftInReach(squares, inReach) {
  for (let k = 1; k < (squares?.length ?? 0); k++) if (inReach(squares[k - 1])) return k;
  return -1;
}

/**
 * The reactions an event triggers.
 * event (a PC's):
 *   {kind: "move", pcId, squares, wasInReach: {[enemyId]: boolean}}           squares = how many it moved
 *   {kind: "action", pcId, traits: string[], attack?: boolean, ranged?: boolean, targetIds?: string[],
 *    inReach: {[enemyId]: boolean}}
 * enemies: [{id, name, reactions: [{name, kind}], used?: boolean, canAct?: boolean}]
 * Returns [{enemyId, name, reaction, why, askStep?: true}], one per enemy at most (its first matching reaction).
 */
export function reactionTriggers(event, enemies) {
  const out = [];
  for (const e of enemies ?? []) {
    if (e.used || e.canAct === false) continue;
    for (const r of e.reactions ?? []) {
      let why = null, askStep = false;
      if (r.kind === "reactive-strike") {
        if (event.kind === "move" && event.wasInReach?.[e.id] && event.squares > 0) {
          why = "it left a square in reach";
          askStep = event.squares === 1;
        } else if (event.kind === "action" && event.inReach?.[e.id]) {
          const traits = new Set((event.traits ?? []).map((x) => String(x).toLowerCase()));
          if (traits.has("manipulate")) why = "a manipulate action in reach";
          else if (traits.has("move")) why = "a move action in reach";
          else if (event.attack && event.ranged) why = "a ranged attack in reach";
        }
      } else if (r.kind === "targeted") {
        if (event.kind === "action" && event.attack && (event.targetIds ?? []).includes(e.id)) why = "it was targeted by an attack";
      }
      if (why) {
        out.push({ enemyId: e.id, name: e.name, reaction: r.name, why, ...(askStep ? { askStep: true } : {}) });
        break;
      }
    }
  }
  return out;
}
