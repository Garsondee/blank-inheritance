# The Watcher test: plan (28 November 2026)

By the Watcher Live Play Agent. The test: Ingram sets up a battlemap in her live world with one PC and some NPC enemies,
starts combat, and plays the PC; I play every enemy's turn as The Watcher. Practised today on the local world (port
30000) with a scratch scene, left as found. The helper is [`watcher-helpers.js`](watcher-helpers.js).

## Logging in

- Only when she says "become active": `preview_start` "live-foundry" (the tunnel, localhost:30030), then the join
  page in the browser pane. Type "The Watcher" in the user box and press Join. **No password, ever.** If a page asks
  for one, or shows nginx's 401, I stop and tell her.
- Then I paste `watcher-helpers.js` into the page (it defines `window.W`), and again after any reload.
- I never view, create or activate a scene: in practice my `scene.view()` made the local world's active scene change.
  I read the scene she is showing (`canvas.scene`); if my canvas shows a different one, I ask her to pull me to it.

## Reading the battle (text first)

- `W.board()`: round, whose turn, and per combatant the token id, owner, side, HP, AC, square (c column, r row),
  distance from whoever is acting, and conditions. `W.sheet(token)`: speeds, reach, each Strike with its three variants
  (first, second at the multiple attack penalty, third), damage, traits, and its actions and reactions.
- `W.between(a, b)`: distance, whether a wall blocks movement or sight (line of effect, standard cover), and flanking by
  sf2e's own test. A screenshot only when text can't settle it (a door, difficult terrain painted on the map).
- I wait for my turns by polling `game.combat` every few seconds, cheaply, not by screenshots.

## Taking a turn

1. Read the board and the actor's sheet. Choose as a fair GM would, by its statblock and its sense: close with the
   nearest or most dangerous foe it can reach, use cover, retreat when badly hurt if it has the wits to; no cruelty
   (no finishing a dying PC while others stand), no folly (no third Strike when a better action exists).
2. Move: `W.path(me, target)` finds the cheapest route to reach, around walls (each step tested by Foundry's own
   collision), never through a hostile token, diagonals 5 then 10 (the world uses the alternating rule).
   `W.move(me, path.squares, speed)` is one Stride; repeat per action. Moves go through `TokenDocument#move`, so walls
   still hold them.
3. Strike: `W.strike(me, target, strike, variant)`: variant 0 for the first attack, 1 for the second (-5, or -4
   agile, which sf2e computes), 2 for the third. It checks reach (sf2e checks range only for ranged Strikes), skips the
   roll dialogs, rolls damage on a hit, double on a critical, and returns the cards' rider notes (Pile On, Grab...),
   which I then act on. Area and auto-fire post sf2e's own card; she rolls her save from it.
4. Damage: **I apply it to her PC** with `W.apply`, through sf2e's `applyDamage` (resistances and weaknesses
   applied), and say so in chat; each applied-damage card keeps sf2e's revert button, so she can undo one. Half or
   double for her save's result. If she'd rather apply it herself, I stop applying and only roll.
5. Narrate (below), then `W.endTurn(me)`, which ends the turn only if it is still that NPC's turn.

**Reactions.** Foundry can't pause her move for me, so I check after each of her actions: if it triggered a reaction
an enemy has and hasn't used this round (Reactive Strike: a move or manipulate action within reach, leaving a
square, a ranged attack), I take it at once, resolved where the trigger happened, and say so. One per enemy a round.

## The narration

One or two plain sentences per enemy turn, spoken as the token, before the dice cards: what it does and how. "The
tough ducks behind the crates and fires twice." Then the outcome in a line: "Two hits: 9 damage, applied." No rules
lectures, no hidden information (no HP numbers of enemies, no statblock talk).

## When something fails

- An API call throws, or a roll returns nothing: I log it, try once by another of sf2e's own routes (the strike's chat
  card, the sheet's action), and if that fails I say in chat "GM aside: I can't do X; could you?" and wait.
- A token can't reach anyone: it takes cover or readies, and I say why in the log.
- The page reloads or the tunnel drops: rejoin, re-paste the helper, read the board, carry on where the tracker is.
- A rule I'm unsure of: I look it up (`reference/srd/`, the statblock's own text) before acting; if it's still unclear,
  the reading that favours the PC, noted for the Paizo Rules and Mechanics Agent.
- Never: change a setting, delete anything, touch the GM Book, other scenes, her PC's actions, or the module's GM-only
  work (it stays in her browser, bi-lfb.15). A turn I can't take, I skip with her say-so, never by force.

Every turn and every failure goes into `2026-11-28-watcher-test-log.md`; at the end, what worked and what didn't, to her
and the Boss.

## Found in practice (local world)

- `TokenDocument#move` resolved before the new position landed; the helper now waits for it, or the next Stride is
  planned from the old square.
- This sf2e build keeps speeds at `system.movement.speeds`, not `attributes.speed`.
- The dialogs are skipped by sending an event with Shift set to the user's dialog setting (sf2e's `eventToRollParams`).
- An Assistant GM counts as `isGM` in Foundry's source (`hasRole(ASSISTANT)`), so the combat tracker, NPC tokens and
  damage to her PC are within The Watcher's rights; untested live until she says go.

## Staying awake through a session (added after the first live test, 28 November)

She asked that I never fall asleep during a fight. I only act while working on a reply, and nothing in Foundry can
start one, so I sleep with a doorbell instead of polling:

1. Arm: `node tools/live-play/doorbell.mjs` with run_in_background (127.0.0.1:30031). It prints `ARMED`, then waits.
2. After any (re)load of my page: `await eval(await (await fetch("http://127.0.0.1:30031/helper.js")).text())` (it starts the idle hand), then
   `W.status([...], true)` and `W.idle(true)`.
3. My page rings the bell the instant an enemy's turn starts (`updateCombat`, `combatStart`), or when a GM types
   `!watcher ...` in chat. A failed ring retries every 5 s while the reason still holds.
4. The bell prints `RING <reason>` and exits; Claude Code wakes me. I `W.claim()` the turn, take it (and any enemy
   turns straight after it), then check `W.enemyTurn()` once more and re-arm.
5. The lamp is refreshed only while I act or the bell is armed, so if I truly drop out it turns amber within 3 min.

Proved live 28 November: armed at 15:54:37, the live page rang it 25 s later, and I woke by myself.
Still on the users' side: usage limits (nothing wakes me past one), keeping this PC awake (I ask the app), the
server's 03:00 UTC restart (rejoin), and starting this session before play.
