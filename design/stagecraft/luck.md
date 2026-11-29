# Luck Throws: the prize wheel

*Built 2026-11-29 from Ingram's message of the same day (rants archive). Stagecraft 0.26.0: `api.luck`, the hook
`stagecraft.luckThrow`; 0.27.0 (the same day): its music, and the hook `stagecraft.luckHush`. Code: `scripts/core/luck.mjs` (pure), `scripts/render/luck-wheel.mjs` (on screen),
`scripts/foundry/luck.mjs` (Foundry). Tests: `test/luck.test.mjs`; in Foundry, `tools/stagecraft/luck-rig-check.mjs`.*

> I love the idea of 'Luck Throws' where a player asks to do something outside the rules and we roll dice to decide if
> they are lucky or not. Instead of rolling dice let's build one of those big wheels that you spin and which comes to rest
> on a section of a wheel to reveal what you've 'won'.

And, when she gave the word to build it: *"make it really fun. This is meant to be a gag for the players, it's meant to
liven the mood up."*

## 1. What happens at the table

1. **The GM presses the macro** "Luck Throw" (made once, on the acting GM's screen, in the world's macros; drag it to the
   hotbar). A small dialog asks who is pushing their luck (the players who are here, by their character's name) and,
   optionally, what they are asking for.
2. **Every screen drops to black, the interface too**, holds a beat, and the wheel comes up out of the dark (0.8 s down,
   0.7 s held, 1 s up). Her word: *"The UI and screen would fade to black for everyone including the GM and we'd pause
   for a moment then fade in from black a wheel taking up the entire right side of the screen."*
3. **The wheel fills the right half**: a big brass-rimmed wheel of 24 coloured wedges, bulbs round its rim, a brass
   flapper at the middle of the screen pointing into it, its shaft under its own pivot knob (her word of 29 November), pins at every wedge's edge. The left
   half says *運試し · LUCK THROW*, who is at the wheel, what they asked, and a colour key.
4. **The chosen player's hand is on every screen** (her word: *"the only one with a visible mouse cursor"*, changed after
   her live try of 29 November: the GM keeps their own pointer, and the player's shows as *"the hand with a little shadow
   on it cast on the wheel"*). The thrower's pointer becomes a brass-lit glove, open or gripping, its cuff in their
   colour, casting a soft shadow on the wheel; every screen sees it move, sent twenty times a second and eased between.
   Other players have no pointer. Their screen says *"Grab the wheel, give it a fling, and let go!"*; every other says
   *"Only … can spin it."* While they hold it, the others watch it turn under the hand.
5. **They grab it, turn it, and fling it**, any way at all (her word: *"we'll be forgiving about direction"*): a flick round
   the wheel spins it that way; a flick any other way still spins it as hard as it was fast; even a tap spins it twice
   round. The throw's own chance varies it a little, so nobody can learn a winning flick.
6. **It spins and slows**, the pins ticking the flapper (it flicks and springs back), the bulbs chasing as fast as it turns;
   as it stops, the flapper catches the last pin and the wheel rocks back a hair.
7. **It lands**: the winning wedge lights, the rest dim, the bulbs flash together, and the left half says what was won: the
   rating in its colour, the outcome, and how it plays at the table. A jackpot throws confetti; a yes, a little; a
   disaster shakes the screen. The acting GM's screen keeps it in the chat.
8. **The GM has the last word** (her word, 29 November: *"an option for the GM to allow a respin or to move the wheel to
   modify the result after a spin and a button to accept and record it into the log"*). Once it has landed, the GM's
   screen has **Spin again** (it rests where it stopped, and the chosen player may throw it once more), **a wedge back**
   and **a wedge on** (it turns to the neighbouring wedge on every screen and lands there instead, `core/luck.mjs#nudgeOf`),
   and **Accept and record**. Only Accept records it: the hook `stagecraft.luckThrow`, the chat line, and so the
   adventure's log and live page. Accept then reads ✓ Recorded and the wheel can no longer change.
9. **The GM puts it away** (Close, or Escape), and the curtain lifts the same way it fell; closed without accepting,
   nothing is recorded. A GM can also *Spin for them*,
   for a player who cannot.

## 2. The outcomes

Twenty-four, on a scale of seven colours from best to worst: **jackpot** gold, **yes** green, **yes, but** teal, **wild
card** violet, **no, but** amber, **no** rust, **disaster** crimson. The wild cards are the gags, played straight: sing it,
mime it, say it in an accent, the table cheers, the player on your left decides, a haiku, spin again. Two are hers word
for word: *"You can have it if you can sing it."* and *"Yes but it has to backfire on the group in a different way."*
Round the wheel no two neighbours share a colour, and each colour is spread evenly, as on a game-show wheel.

Each has a **label** for its wedge (a word or two: a whole sentence did not fit a wedge at a readable size on a player's
screen), its **text** for the result, and a **detail**, how it plays.

## 3. One spin, the same on every screen

- **A spin is numbers**: the thrower's screen works out, from its fling, where the wheel starts, how far it goes and how
  long it takes, and sends those; every screen plays them from the same moment on the server's clock
  (`game.time.serverTime`; memory note clocks-differ-across-screens), with an ease that is plain arithmetic, so every
  screen lands on the same wedge. It never stops near a wedge's edge: never a "was it that one?".
- **Who may do what is decided on every screen**, by who sent the message as Foundry's server vouches for it
  (`core/luck.mjs#mayAct`): only a GM brings it out or puts it away; only the chosen player holds or throws it, or a GM
  throwing for them. Another player's screen never takes the pointer, and a spin it sent anyway is refused everywhere
  (proved in the rig).
- **Writes come from the acting GM alone** (`game.users.activeGM`): the chat line, and the macro.
- **It moves by the shared clock each time the browser paints**, never by CSS timers (the playtest rig's software
  drawing stalls those; memory note rig-animation-clock-stalls). The flapper's spring is stepped finely, however long a
  slow screen takes over a picture. The shared clock is smoothed (its offset from the browser's own clock drifts 2% a
  picture toward each new reading, and jumps only past a quarter second), or each re-sync of the server's time showed as
  a jerk in the spin.
- **It is cheap to draw** (her live try of 29 November: *"laggy and jerky"*). Under the full black the stage and Foundry's
  canvas rest (`foundry/cover.mjs`: the stage draws once, Foundry's ticker stops) and are hidden; the rim is painted once
  and the bulbs again only when one changes, each on one canvas; no blur, no per-picture style variable. In the rig, on
  the CPU, a spinning picture went from 312 ms to 69 ms; on a graphics card the gain is the same work not done.

## 4. Sounds

Cues, played on each screen in time with its own wheel, from `module/stagecraft/assets/luck/` once there is a file for
them in `sounds.json` (`"<cue>": "<file>"`); silent until then. The list went to the Boss for the Audio Technician:
`luck-curtain`, `luck-reveal`, `luck-tick-1` to `-4`, `luck-grab`, `luck-throw`, `luck-rattle`, `luck-stop`,
`luck-jackpot`, `luck-yes`, `luck-wild`, `luck-no`, `luck-disaster`, `luck-close`.

**The music** (her word after trying it with its sounds, 29 November: *"fade down the music playing in the scene during the
Fade to black and slowly fade in quietly the music I've downloaded"*; the track, Kevin MacLeod's "Winner Winner", is credited in
CREDITS.md). On each screen, as the curtain falls, Foundry's music and ambience channels fade to silence by their own
master gains, and the hook `stagecraft.luckHush` (`{ hushed, seconds }`) asks a module with sound of its own to do the
same (the adventure's mixer answers it, foundry/stagecraft-bridge.mjs). Once the wheel shows, the music, **luck-music** in `sounds.json` (not one of the cut cues above), fades
in over four seconds on the interface channel, looping, at the effects' own setting, the track itself mixed 6 to 8 dB under
them (`core/luck.mjs#MUSIC`; raised 29 November: "the music is too quiet currently"); a screen whose sound is still locked
when the curtain falls (no click since it loaded) is hushed the moment it unlocks, or the player's grab started the
ambience at full mid-spin ("The background ambience was actually louder during the wheel spin");
on close it fades out, and as the curtain lifts the scene comes back to each player's own volume
(`foundry/luck-music.mjs`).

**Letting go** (her word, 29 November: *"the moment it starts to spin it spends time frozen first"*): a spin starts at
the moment of letting go. It used to start a quarter second later, so that every screen heard of it first, and the
thrower's own wheel stood still for that long. A screen that hears of it late, or showed the held wheel a little behind,
eases onto the spin's own path over 0.35 s, and lands where every other screen does.

## 5. Open

- The macro is made in the world, not put on a hotbar: her hotbar is hers to arrange.
- The outcome list is ours until she reads it; any of it can change, and the GM may of course overrule the wheel.

## 6. Wiring it in

The wheel was built and proven in the rig wired in (2026-11-29: 12 of 12 with a GM and two players), then **unwired** at
the Boss's rule, so that deploys of other work never carried it half-announced, and **wired in again** at the Boss's go the
same night, to ship on its own (the rig again 12 of 12, its macro now made only on a full Gamemaster's screen). The steps,
as they were done:

1. `git apply reviews/stagecraft/luck-2026-11-29/wiring.patch`: the entry's `installLuck({ landed })` (which raises
   `stagecraft.luckThrow`), `api.luck`, the stage's socket leaving `"wheel"` messages to the wheel, and Stagecraft
   0.26.0 in the code, the schema, the manifest, the package, `API.md` and the changelog.
2. Add `assets` to the deploy's Stagecraft files (`tools/module-sync/deploy.mjs`, `stagecraftSources`), with a test: today
   it ships only the manifest, the licence, the bundle, the words and the styles, so the sounds would never reach the
   server (the Boss, 2026-11-29).
3. `npm run build:stagecraft`, both suites green, `node tools/stagecraft/luck-rig-check.mjs --push` 12 of 12, and, after
   the deploy, the probe sees `assets/luck/sounds.json` (and a sound, once there is one) on the server.
