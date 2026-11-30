# The Watcher: live play (design)

The Watcher Live Play Agent plays the enemies' turns in Ingram's live Foundry world while she and the players play the
PCs. First live test: 28 November 2026 ([test log](../reviews/live-play/2026-11-28-watcher-test-log.md),
[plan](../reviews/live-play/2026-11-28-watcher-test-plan.md)). This page holds what she asked for after it, and how
each is to be done. Status of each: **built**, **planned**, or **open** (needs her answer).

## 1. Fight notes, read before every fight (planned; folder started)

Her ask: "a place to store your notes for every fight so that before a fight you can refer to your notes", planned
with Opus, "pre-reading all the statblocks and abilities and generally working out how you want to run it".

- One file per fight: `reviews/live-play/fights/<scene-slug>.md`, from the template in that folder's README: the
  enemies (every Strike, ability, reaction, save, IWR, in a line each, read from the actors, never recalled), the map
  (walls, doors, cover, chokepoints, squares by column and row), each creature's mind (what it wants, what it fears,
  when it flees, what it says), the opening plan, the plans B, and what not to do (cruelty, folly).
- Read automatically: the doorbell's ring names the scene, and my role note (in every session's memory index) says to
  open `fights/<scene-slug>.md` before the first enemy turn. A fight with no notes: I write them at once, before acting.
- Notes grow during the fight (what each creature knows, where it last saw a PC) and after it (what to do better).

**Models.** My recommendation: Opus plans (the notes, by a pass before the session); Sonnet plays the turns from them,
since a planned turn is mostly reading the board and calling the helper; Opus again when something unplanned happens
(a door, a PC out of sight, a reaction choice that matters, an absent player's PC). The Boss sets model and effort per
piece of work, so this is the Boss's call to make and to adjust after a Sonnet-run fight.

## 2. The cursor (built, A1, 28 November)

Her report: "still isn't visibly moving around, it needs life and a bit more randomness." Found: the idle drift was
never switched on in the live page. Now:
- The motion is a pure module, `tools/live-play/cursor.mjs` (tested in `test/tier1-watcher-cursor.test.mjs`): curved
  paths bent to one side, a quick start and soft landing (minimum jerk), longer moves taking longer but not
  proportionally, about a third of long moves overshooting and correcting, a tremor that fades on landing, fidgets of a
  few pixels, and an idle choice among rest, fidget, wander, glance at whoever acts, look ahead to who acts next,
  follow whoever last moved or rolled, and browse a token; mostly 1.2-5 s between, now and then a still 6-14 s.
- The page imports it from the doorbell (`/lib/cursor.mjs`), times it with a worker clock (a hidden page's timers can
  be slowed to once a minute; a worker's are not), and starts the idle hand whenever the helper loads.
- Proved from a player's seat (a headless player in the local world, 45 s): 9 separate motions, 118 positions, drawn
  in every sample. Each player's Foundry eases the cursor a tenth of the way to each new point per frame, which softens
  the curves a little and keeps every motion smooth.

## 3. The camera (built, A2, 28 November)

Her ask: use Foundry's pull-everyone's-view ping during my turns, "so that the cameras of all the players are
positioned to see the action". Built:
- The policy is a pure module, `tools/live-play/camera.mjs` (tested in `test/tier1-watcher-camera.test.mjs`): a pull
  at the start of each enemy turn (`W.beginTurn`), before an attack (framed between attacker and target when both
  fit, else on the target), and before a move of more than three squares (framing its start and end). Never two
  pulls within 2.5 s (except a new turn), never to where everyone already looks.
- The hand glides to the spot first, then `canvas.ping(point, {pull: true})` pans every screen, hers included.
  Foundry pulls everyone to the zoom the ping names, so it names a steady table zoom (the scene's opening zoom, kept
  between 0.5 and 1.25, else 0.85), never the agent's own.
- Proved from a player's seat in the local world (a headless player, 50 s): its view, parked at (200, 200) at zoom
  0.4, was pulled to the far token (3570, 2310) at zoom 0.85, then to the exact midpoint of a framed attack (770, 630);
  a third pull 2 s later was held back as too soon.

## 4. Walls, rooms, doors, and enemies who can't see anyone (built, A5, 28 November)

- **Doors.** `W.path` goes through a closed, unlocked door (square-on, never diagonally), costed an action's worth extra
  so an open route wins when there is one. `W.go(enemy, target)` spends up to three actions as Strides and Interacts:
  Stride to the door, Interact to open it (1 action, manipulate: Player Core pg. 408), Stride through. `W.open` puts the
  hand on the door first. A locked door, or a secret one the creature doesn't know (`knowsSecrets`), is a wall: Force
  Open or Pick a Lock is the GM's call, by the fight notes. Pure parts: `tools/live-play/doors.mjs`. Which walls a
  step crosses comes from Foundry's own collision test (in Foundry 14 a wall edge's `object` is the WallDocument).
- **Senses.** `W.senses(enemy)` says, for each PC, whether the enemy senses them precisely, imprecisely or not at all,
  and how: sight along Foundry's sight walls (a limited wall, a tree line, lets sight through once and blocks the
  second), minus invisible, hidden (imprecise only) and undetected; tremorsense only of a PC on the ground who moved
  since this enemy's turn began (the Rules Agent's ruling); other senses by range and acuity. A burrowed enemy
  (`W.burrowed`) has no sight. Light and darkness are not judged: the fight notes say when a scene is dark. Pure parts:
  `tools/live-play/senses.mjs`.
- **Memory.** Each enemy remembers where it last sensed each PC and when (kept in the browser's storage, so a reload
  keeps it); a PC it can't sense now shows its last known square, where it goes looking, or it Seeks or holds, by its
  nature in the fight notes. No GM knowledge leaks into a creature's choices.
- **Exploration** outside combat is not The Watcher's job unless she asks.
- Proved in the local world on a scratch map: through a closed room's door in three actions (Stride 20 ft, opened,
  Stride 15 ft, in reach); the Tough could not see the PC in the room, nor one behind two tree lines, and saw one behind
  one; after the door opened it saw the PC inside; the burrowed Drillworm sensed no one while all stood still, then the
  one who moved, by tremorsense, and still not the one who kept still; after a helper reload, a PC moved out of sight
  showed its last known square.

## 5. Three chat channels (built, A3; the plan log built in B, 28 November)

Her ask, in her words: a "private out of character chatlog for me to understand what that token is doing and what your
plan is for that creature, even across multiple turns"; the "In-Character noises or actions of the creature" visible
to the players, which she will "read out or vamp around", and speech for creatures that can speak; and a channel for
"things to the chat which the players must do something in response to ... stated clearly and concisely".

| Channel | Who sees it | Looks like |
|---|---|---|
| Plan (OOC) | GMs only (whisper) | "Watcher plan · Khefak: Tail Blast is recharging (round 4); closing on Chk Chk, who hurt it. Next turn: claws." |
| In character | everyone | the creature's noises, moves and words, as an emote or speech from its token |
| Action needed | everyone | "ACTION NEEDED · Dae: Reflex save DC 13 (Bursting Rubble). Roll: [button]" |

Built: the messages are made by a pure module, `tools/live-play/chat.mjs` (tested in
`test/tier1-watcher-chat.test.mjs`), and sent by the helper: `W.plan(token, now, next)` (kept per creature; a plan
carried into a later round says "the plan since round N"), `W.ic(token, text, "emote" | "say")` (Foundry's EMOTE and
IC styles, spoken as the token), `W.need({who, what, why, check}, token)` (sf2e's own roll button). Every message
carries `flags.blank-inheritance.watcherChannel`. Free text is escaped, and a written "@Check[...]" or "[[/...]]" is
broken so it never becomes a button (Foundry enriches the text after parsing, so an HTML entity would not stop it).
Dice cards stay GM-only, except a result a player must see to act on. sf2e's button shows its DC to GMs only.

Proved from both seats in the local world: the GM saw all six test messages. The player saw the emote, the speech and
the action request (one roll button), and the written "@Check" as plain text.

**Decided (the Boss, 28 November, by her rule for the lamp: "the players should not be allowed to see this, only
GMs"):** plans go truly GM-only. Found: a whispered plan is invisible on a player's screen but **is in the player's
browser data** (it reached the player's `game.messages`, `visible: false`): Foundry sends every GM whisper to every
client, GM-only dice included. A player with the browser's developer tools could read the plans. So the plan channel moves to
the Watcher panel's GM-only socket (the lamp's `watcherSay`, which never reaches a player), as a plan log in the panel,
built with B (card bi-9wm.2) in the panel's own styles; the whisper stays only as the fallback when the module's call
isn't there.

## 6. Reading the players' turns (built, A6, 28 November)

Yes: my page records every PC move and every PC chat card as it happens (moves from their movement record: in
`updateToken` a token's own x/y still read where it started, so where it went is the movement's destination;
attacks with target and outcome, saves, spells, actions). `W.pcTurns()` gives a line per PC for the round and a guess at
what it is after: "Hero: moved c6r4 to c6r5, toward Tough." with focus Tough (the enemy it attacked or approached most)
and whom it healed. When I wake for an enemy turn I read them, and write the round's lines and each PC's focus into the
fight notes' "During the fight", so each creature answers what the PCs did (the one who shot it, the one guarding the
wounded). Pure parts: `tools/live-play/pc-reading.mjs`.

## 7. Reactions, both ways, with a pause (built: A6 in the helper, B in the module, 28 November)

Her word, 28 November: the pause is for "when an enemy gets a reaction" OR "when a player could get a reaction".

- **Enemy reactions to a PC's action (built, A6).** On each PC move and card during a PC's turn, my page asks
  `tools/live-play/reactions.mjs` which enemy reactions it triggers. Each reaction is read from its own text: the
  Reactive Strike shape (a move or manipulate action, a ranged attack, or leaving a square, in reach) or the targeted
  shape (Warpwave); any other is decided by me when I read the turn. One reaction a round per enemy; none from an enemy
  at 0 HP, unconscious, paralyzed or stunned. A one-square move may have been a Step (no reactions, Player Core
  pg. 410), so it asks. On a trigger the page pauses the game at once, posts "ACTION NEEDED · Hero, wait: Tough may
  react: Reactive Strike, because it left a square in reach" and rings the doorbell. I wake, decide, resolve (a
  Reactive Strike after the fact: `W.strike(..., {reaction: true})`), mark it (`W.useReaction`), and `W.resume()`
  (which also stops a ring still retrying). Proved locally: leaving reach, a used reaction not triggering again, an
  attack on the Gunner (Warpwave), and the Step question; each paused the game, and the first woke me by the bell.
- **The flash.** Her ask: "something flash on screen to show that you ARE taking a reaction". A short banner on
  every screen: "REACTION · Nodocite Gunner: Warpwave". Module work (a socket broadcast to all clients).
- **PC reactions to an enemy's action (built in the helper, A6).** The PCs' reaction feats are read the same way
  (Nimbus Surge is Reactive Strike's shape). Before each enemy action my page checks them: a Stride stops on the last
  square before it would leave a square in a PC's reach (entering reach provokes nothing); a ranged Strike from inside
  a PC's reach, and a manipulate action there (opening a door), wait before they happen. The game pauses, the player gets
  "ACTION NEEDED · Dae: Tough is about to move out of your reach. You may react: Nimbus Surge. React or pass, then
  unpause the game.", and the enemy goes on only once she unpauses. A card from that PC during the pause marks its
  reaction used for the round. `W.step` moves one square and provokes nothing (Player Core pg. 410). Proved locally with
  the iconic Dae (a temporary import): the Tough paused on c7r4 still beside her, she struck (a hit), and after the
  unpause it went on to c10r4; walking into reach and a Step paused nothing; a manipulate action beside her would be
  offered. The B dialog will replace the chat prompt with React and Pass buttons for that player and the GMs.
- **Pausing.** `game.togglePause(true, {broadcast: true})` from my page; the reason in the Action-needed channel;
  unpause when resolved.

## B, the module part (built 28 November; module files: core and foundry `watcher-lamp.mjs`, core and foundry
`reaction-window.mjs`, `deck-watcher.hbs`, `bi-components.css`, one registration in `blank-inheritance.mjs`)

- **The plan log** (`api.watcherPlan({creature, round, now, next, since})`): by the module socket to the connected GMs
  only; each GM's deck keeps the latest plan per creature (three at most, newest first) and shows it under the lamp's
  lines on the Watcher face; a GM who joins late is sent them. `W.plan` uses it; the whisper is only the fallback.
- **The reaction flash** (`api.watcherFlash({kind, text})`): every connected screen raises the house banner
  (`sting.mjs#showNotice`, the one banner system): "Reaction · Tough: Reactive Strike". `W.useReaction` raises it
  when an enemy takes its reaction; a PC's React raises it too.
- **The React or Pass window** (`api.watcherOffer({tokenId, reaction, enemyName, what})`): Foundry's dialog, only for
  that PC's connected owners and the GMs (a GM can answer for a player). The first answer goes back to the agent;
  everyone else's dialog closes. On Pass the enemy goes on at once; on React the page waits for that PC's roll, then
  unpauses by itself. Nobody connected to ask: the chat prompt and the GM's unpause, as before.
- No world document is written by any of it, so no acting-GM guard is needed. An Assistant GM may pause (Foundry's
  server allows any `isGM` user, `hasRole(ASSISTANT)`).
- **Proved** in the local world with a temporary Assistant GM as the agent, and headless seats for the GM, Dae's owner
  and another player: the GM's deck showed the lamp, its line and the plan; both flashes reached all three; the dialog
  reached the GM and Dae's owner only; the owner pressed React and rolled; the agent's page unpaused by itself and the
  Tough went on (8 s); the other player's browser never received a plan, a line or an offer.

## 8. Reset turn (built, A4, 28 November)

Her ask: "a sort of 'reset turn' function". Built:
- `W.beginTurn` snapshots every combatant (PCs too: square, elevation, hidden, HP and temp HP, every item in full) and
  the tracker, in the page and in that browser's own storage, so a reload doesn't lose it. `W.snap()` takes one by hand.
- `W.previewReset()` says what a reset would undo; `W.resetTurn()` does it, when she asks: tokens back, HP back, items
  the turn made deleted (a condition, an effect), items it used up or removed recreated under their own ids, and on
  the rest only the fields a turn changes (quantity, uses, frequency, a condition's value, what is held, what is
  loaded); then the tracker. `W.resetTurn({chat: true})` also removes my own messages from that turn. A GM note says
  what was undone. The plan is a pure module, `tools/live-play/turn-snapshot.mjs` (tested in
  `test/tier1-watcher-turn-snapshot.test.mjs`). A token that is gone is reported, never recreated.
- Proved in the local world: a real enemy turn (two Strides, a Strike, 5 damage, frightened 2 on the target, a grenade
  spent, the turn ended) was undone in full: square, 24 HP, no condition, the grenade back, the tracker back on the
  enemy's turn, the turn's 5 messages removed; a second preview found nothing to undo; a move after a simulated reload
  was undone from the stored snapshot.

## 9. Absent players (open: a rule for the Book)

The players' guide says a missing player's recruit "is away on another duty, or kept in by the doctors, and comes to
no harm". She prefers "to keep the group together": when a player is missing, The Watcher plays that PC in the fights.
She tells me before the session (to the Boss, or to me: "!watcher Dae's player is away tonight"). I play the PC as its
player would by its sheet and what I've read of their play; I spend no consumables if I possibly can, and say so in the
Plan channel. The players' guide's line belongs to the Book and Plot Agents to change (sent to the Boss).

## 10. Comms: answering players' messages in character (agreed 30 November; not built yet)

With the CSS / Style Agent (its proposal and the agreement: shared notes, `interface-agent/casio/PHASE-3-COMMS.md`).
Players message characters in the world from the deck's comms device; the GM or The Watcher answers as that character.
- **Her answers:** players may send any time (held until a GM is online); The Watcher answers only while a session
  runs, or when she says; messages stay in the device and the session log, never the chat; Radio moves into SETUP;
  contacts are chosen with her: nobody is contactable until she says (first proposed: Nobu the quartermaster and the
  machine shop's crew chiefs, for gear and Frame requests).
- **The keeper** is the active GM's client (`game.users.activeGM?.isSelf`): The Watcher keeps the store only when it is
  the only GM in, and never writes it while she keeps it.
- **Waking:** ring the doorbell from the module hook `blank-inheritance.commsMessage` ({message, thread}), never the raw
  socket, with a per-message key; before a retry, check the thread is still waiting in `api.commsQueue()`. Enemy turns
  come first.
- **Reading:** `api.commsQueue()` (my own copy, kept current by `blank-inheritance.commsQueue`); per thread the
  contact `{actorId, personId, name, img}` (personId for `plot.mjs brief`), members `{userId, name, characterId,
  characterName}`, and context (the world's day and time, the active scene, whether a session runs);
  `api.commsThread(id, {limit})` for a long history.
- **Answering:** `api.commsReply({thread, text, replyTo})` (refused on the keeper if a GM is replying or has answered);
  `api.commsTyping({thread, on})` (expires after about 90 s unless renewed); `api.commsDraft({thread, text})` to the
  GMs only. In voice, from that person's brief only, never the GM's notes; players see only the character's name.
- My side (the ring in `watcher-helpers.js`) waits for the API, which the Style Agent will announce with its hook payloads.
- **My side, built 30 November:** `tools/live-play/comms.mjs` (pure: which messages want an answer, the ring and its
  key, whether a thread still waits; `test/tier1-watcher-comms.test.mjs`), and in my page the hook, a keyed ring with
  its own retry (only while the thread still waits in `api.commsQueue()`), and `W.commsQueue`, `W.commsThread`,
  `W.startReply` (typing on, renewed every 45 s), `W.draft`, `W.reply` (a refusal means she has it: leave the thread)
  and `W.stopReply`. Proved in the local world against the real comms code, through the real hook, with a stand-in
  queue in my page only: a message not waiting, and her reply as the character, rang nothing; a player's message rang
  once and the bell woke me; the same message again rang nothing more.
