# Dice on the stage

*Drafted 2026-11-21 from Ingram's message of the same day (ledger Y1, bd `bi-4nv`). Part of
[Stagecraft: Puppet Show](README.md). **Her seven answers came the same day and are written in (§14 keeps them, her
words quoted); nothing is built yet.** Next: the bench prototype with pictures, then the build.*

> I would like you to add dice rolling into Stage Craft. The dice roll into the 3D zone we decide, it bounces off the cards of players and NPCs, it comes to rest on the ground floor, then rises up and reveals it's number to the players by turning the upper face to show them. We are not random number generating ourselves, we're taking Foundry VTT's numbers and displaying them as thrown dice. I'd like the dice to have an elegant appearance with an easy to read attractive font. It will need to be able to be high performance when lots of dice are being rolled at the same time.

---

## 0. In one page

- **Foundry rolls; the stage only shows it.** Every roll already becomes a chat message carrying Foundry's own results.
  Each screen reads that message as it arrives and throws the dice it names. Stagecraft never picks a number (§1).
- **The trick that makes the right face come up.** The throw is a real little physics simulation, worked out the same
  on every screen. Whatever face happens to land up, the die is drawn *turned by one of its own symmetries*, so that the
  face carrying Foundry's number is the one on top. The shape is unchanged by such a turn, so every bounce stays true,
  and no die is ever steered or faked mid-air (§4).
- **Where they land.** On the stage's own floor, among the cards: no zone to stage. What matters is that they "look like
  they are in the scene" (her answer, §2).
- **Who sees what.** A hidden roll of the GM's is not thrown for the players at all. A roll a player sends to the GM is
  thrown on every screen as **ethereal** dice, pale and glassy, so everyone sees it went to the GM; only those Foundry
  lets read it see the number (§3).
- **The cards notice.** Cards near the throw turn to look at the dice; when a check's result is known, the roller's card
  reacts, delighted on a critical success, a little pleased on a success, annoyed or upset on a failure (§7.1). A natural
  20 gets a glint; bigger effects for the degrees of success come later (§7.2).
- **The same throw everywhere:** the seed is the message's id, the start is on the clock every screen already shares,
  and the GM's screen sends one small message saying where the cards stand (§5).
- **Off the cards, onto the floor, up and round.** Dice knock off the cards' standees (the card jolts, as it does in a
  bang, and never leaves its place), roll to rest on the floor, then lift, grow a little and turn the face up towards
  *each* viewer's own camera (§6, §7).
- **Elegant, not neon.** Black lacquer with brass numerals for everyone, a player's colour only as a thin band along the
  edges; the numerals in **Shippori Mincho** bold, a Japanese mincho face (§8).
- **Settings done properly** (§12.1): a player's own look, quality and motion on their own screen; the GM's choices for
  the table kept with the world.
- **Many at once.** One draw call per kind of die, one physics step for all of them, worked out in advance; a cap of 40
  thrown dice per roll and 80 on the stage, the rest counted on a plate (§9).
- **The plain stage and calm mode** each have their own quieter version (§10, §11).

---

## 1. Which rolls, and how Foundry's numbers reach the stage

**What Foundry gives us** (read in the local v14 tree, `client/documents/chat-message.mjs` and `client/dice/`):
every roll that is shown at the table is a `ChatMessage` with `rolls`, an array of `Roll`s. `Roll#dice` lists every die
term, and each `DiceTerm` has `faces` and `results`: `{ result, active, discarded?, rerolled?, exploded? }`. The
`createChatMessage` hook fires on **every** client when a message is made, with the full message, rolls included. SF2E's
checks (`CheckRoll`) and damage (`DamageRoll`, with nested pools) are ordinary `Roll`s underneath, so `roll.dice` reaches
their dice the same way. A hero-point reroll (`rerollFromMessage`) makes a new roll and a new message: it is thrown like
any other.

**How it reaches the stage.** Stagecraft's Foundry layer listens to `createChatMessage`. For each message it asks the
adventure (through a chooser the bridge registers, §12) whether to throw it; if so it reads the dice out of the message
into a plain list, `[{ faces, result, kept }]`, and hands that to the pure dice engine. No result is ever drawn from
`Math.random`; a test greps the dice code to hold that (§13).

**What is shown of a roll.**

| In the roll | On the stage |
|---|---|
| d4, d6, d8, d10, d12, d20 | That die |
| d100 | Two d10s, a tens die (00 to 90) and a units die, as at a real table |
| A die kept and one dropped (fortune, misfortune: "roll twice, take the higher") | Both thrown; the dropped one rises, shows its number, and sinks back dimmed |
| An exploding or rerolled die | Each result thrown in turn, the later ones a beat after |
| Flat modifiers (+7, the DC) | Not thrown; each stands beside the risen dice on the result card, with the total and the DC (§7) |
| Fate dice, coins, a die with odd faces (d3, d7) | Not thrown in the first build: a plate with Foundry's numbers instead |

**Recommendation.** Throw every roll made while a stage scene is up, of the people on that scene, except the ones the
bridge turns away (§12). Read the dice from the message, never from the Roll before it is posted, so the numbers are
exactly the ones the chat log keeps.

## 2. Where they land

Her answer: *"They just need to fall to a universal floor or where the cards are standing. They just need to look like
they are in the scene, that's the important bit."* So there is no zone to stage and nothing for the GM to pick.

- **Onto the stage's own floor, among the cards.** A throw aims at the middle of where the cards on the stage are
  standing (the spread of their places on the floor), and lands on the floor round them; a stage with nobody on it aims
  at the middle of the floor, a little in from the front.
- **Thrown as a group from above, from a point of its own** (her word, 2026-11-29: *"thrown as a group from a random
  point into the scene from above"*). Every roll used to come in from the same place at the front. Now each roll's dice
  start together, a die's width or so apart, high above the floor and behind its front edge, at a point across the
  stage drawn from the message's seed: different for each roll, and the same on every screen (`core/dice/throw.mjs`,
  `entryOf`). The roller's side no longer picks the point.
- **Clear of the dice still lying** (her word, the same day: a second roll *"completely overlap[ped]"* the first). The
  throw aims at the clearest of nine spots across the stage, the one farthest from the dice of rolls still showing
  (`aimClear`), so a roll thrown straight after another comes to rest beside it, not on it.
- **It stays on the floor.** The fence of §6 is the floor's own limits, the same limits a card is kept within. A die
  that would come to rest off them is thrown again in the simulation, with the next seed, until it rests on them (§5);
  nobody ever sees the misses.
- **It looks like it is in the scene**: lit by the scene's lights, standing on its floor in its perspective, smaller at
  the back (§8).

## 3. Who sees what: hidden, private and blind rolls

Her answer: *"if a roll is hidden then players don't see it. If the GM rolls publicly they do. If a player rolls a hidden
roll to the GM ... make the dice look ethereal so that the players can visibly see that a dice roll wasn't public and was
sent to the GM instead, they still see a dice rolling but not the result."*

Foundry decides who may read a roll, and the stage asks it the same question its chat log asks:
`message.isContentVisible` on each screen (v14, `chat-message.mjs:70`). Who the roll was sent to (`whisper`, `blind`,
the author) decides how the dice look.

| The roll | The roller | The GM | The other players |
|---|---|---|---|
| Anyone's public roll | Solid, number shown | Solid, number shown | Solid, number shown |
| The GM's hidden roll (to the GM, blind, or to self) | (the GM) solid, number shown | | **Nothing** |
| A player's roll to the GM (Foundry's "Private GM Roll") | **Ethereal**, number shown (Foundry lets them read it) | Ethereal, number shown | **Ethereal, no number** |
| A player's blind roll (to the GM; SF2E's `secret` checks) | **Ethereal, no number** | Ethereal, number shown | Ethereal, no number |
| A player's roll to themself only | Solid, number shown | Nothing | Nothing |

**Ethereal** dice are the same dice, thrown the same way, drawn as pale glass with a faint inner light, half see-through,
casting only a ghost of a shadow. Where a number would be, a face nobody may read is plain: no number, no seal. Everyone
can see at a glance that a roll happened and went to the GM.

The numbers of a whispered roll do reach every browser inside Foundry's own message today (`visible` is true for a
whispered roll, line 103); that is Foundry's own behaviour, the stage adds no new leak, and Ingram has said a table of
friends needs no defence against someone reading their browser's memory (`module.md` §18). A face nobody may read is
never given its number on that screen at all, so it cannot be seen even by zooming in.

## 4. The face that comes up is Foundry's number

The rule is simple: **the dice really are thrown, and the number is never forced.** How:

1. Every screen simulates the throw from the same seed (§5) and the die comes to rest with *some* face up, say face 7 of
   its canonical numbering.
2. Foundry's result is 15. Every regular die can be turned by a rotation of its own shape that carries face 15 to where
   face 7 was (the rotations of a cube, octahedron, dodecahedron, icosahedron and tetrahedron reach every face from
   every other; the d10's pentagonal trapezohedron has ten rotations that reach all ten faces).
3. The die is drawn turned by that rotation *for the whole throw*. Because the rotation maps the solid onto itself, every
   corner, edge and bounce is in exactly the same place; only the numbers painted on it have been dealt differently. It
   lands showing 15.

Nothing is steered, nothing snaps at the end, and one shared texture per kind of die serves every die (the turn is part
of each die's orientation, not a new picture), which is what lets hundreds share one draw call (§9). A d4 is read by
the number at its top point, as a real one is: the same method, with points instead of faces.

## 5. The same throw on every screen

- **The seed** is a hash of the message's id (and the die's place in the roll). Every screen has the message, so every
  screen has the seed.
- **The start** is the message's own timestamp plus a short lead (250 ms), on the clock every screen already shares for
  held cards (`game.time.serverTime`, `core/sync.mjs`). A screen that hears the message late joins the throw where it
  has got to; one that hears it more than six seconds late (a reload, someone arriving) does not throw it at all.
- **The physics** steps at a fixed 120 times a second, like the puppets (`feel.md` §3), using only addition,
  multiplication, division and square roots, which every browser computes identically; no `sin`, `cos` or `exp` inside a
  step (those may differ in the last digit between browsers). So the paths agree to the bit.
- **What it collides with** is fixed at the start: the floor, its fence (§6) and the cards, each where it stands or,
  walking, where it is going, to the pixel; a card in a hand or in the party's rack is left out (they differ from seat to
  seat). **The acting GM's screen says where the cards are**, in one small message per roll on the module's socket, and
  every other screen throws from that. Found on the bench (2026-11-21): people going about their routines are not in
  lockstep between two screens (one tab had Tama walking somewhere else entirely), so places read on each screen gave two
  different throws. A screen that has not heard the GM's places within 0.4 s (inside the throw's own lead) uses its own;
  **the number is still right on every screen** then (§4 is worked out per screen), and only a bounce can differ.

## 6. Off the cards, onto the floor

- **The floor** is the stage's own (`Y = 0`), with a little friction and a soft bounce: dice skitter and settle within
  about 1.6 seconds, never roll on for ages.
- **The cards** are thin standing slabs at their places, as wide as the card and as tall as its face, turned to its
  `yaw`. A die that strikes one bounces off it, and the card **jolts** as it does in a bang (`feel.md` §4): a knock and a
  spin, never a change of place. The jolt is worked out on each screen from the shared path, the way remote bangs are.
  A card lying down (`setDown`) is a low slab on the floor.
- **The fence**: invisible low walls at the floor's own limits, so a die bounces back rather than rolling off the stage.
  With §2's re-throw, every die rests on the floor.
- **Each other**: dice knock off each other as spheres the size of the die (cheap, and at this size no one can tell).
- **Sizes.** A die is about a fifth of a card's width (56 px on the 2560-wide reference page): big enough to read once
  risen, small enough to look like a die in a person's hand. A player can make them bigger or smaller (§12.1).

## 7. The rise and the turn

Once all the dice of a roll are at rest (the last one stops):

1. **A beat** (0.25 s): they lie there, the number on top, as a real die does.
2. **The rise** (0.45 s): each lifts to about knee height of the nearest card, grows to 1.6 times its size, and turns so
   that its top face looks straight at *this screen's camera*, the number upright. Each screen's view is its own (they
   pan and zoom freely, `API.md`), so the turn is each screen's own; it is the only part of the throw that is not shared.
3. **The hold** (2.2 s, a d20 2.8 s; a player can lengthen it): the numbers face the table. A dropped die (§1) sinks back
   after 0.6 s, dimmed. Round the risen dice comes the roll's **result card** (her word, 2026-11-29: *"what would a sexy
   elegant UI look like instead?"*), built piece by piece, left to right, so the order the pieces arrive in tells how the
   total came together:
   - **The sum, with the dice in it.** The risen dice are its first terms. Beside them come the modifiers, each a brass
     lozenge with its value in the dice's own numerals and SF2E's own name for it beneath ("+ 7 ATHLETICS − 2
     FRIGHTENED", as its chat card lists them), then "=" and the total on a brass medallion. A roll that is not a check
     gives its numbers the same way (SF2E makes a chat `/roll 2d6 + 3` a damage roll, read through its nesting). A total
     is shown only when it says more than the die: a lone d20 with nothing added shows none.
   - **The verdict and whose roll it was**, under them all: a brass rule with the DC and the degree of success on a
     ribbon, and the roller's name beneath, in Foundry's Modesto Condensed (the cards' own nameplates), between two
     diamonds in their colour. The name is the throwing card's, as the table knows it (the adventure publishes only the
     revealed, under the name the table uses); else a player's character's; else the GM's own name; someone the table
     has not met is named only on the GM's screens (`core/dice/reckoning.mjs#whoOf`).
   - **Each degree its own look:** a critical success's medallion in gold with laurels, rays and glints, its ribbon gold;
     a success green; a failure rust; a critical failure's ring tarnished iron round an oxblood face with a slow ember
     under the total, landing heavily (the crack it had went, her word of 29 November: "The cracked result circle doesn't
     look great"). A roll against nothing has no ribbon: the rule meets at a stud.
   - **A natural 20 or 1 has a look of its own, on top of its degree's** (her word of 29 November: "NAT 1 and NAT 20 are
     special in addition to being crit success or fail"), so a natural 20 that only lifts a failure to a success still
     shows it. A natural 20: a gold burst blooms behind the medallion, a ring of light flies out once as it lands, the ring
     burns bright gold, more glints, and a gold plaque, NATURAL 20, drops in above it. A natural 1: chips break from the
     rim and fall, a puff of dust, the medallion sags askew, and a dark red plaque, NATURAL 1, swings and hangs crooked.
     The natural is the face of the roll's one kept d20 as Foundry's roll data says it (`core/dice/read.mjs#naturalOf`;
     `core/dice/reckoning.mjs#naturalOfDice` for dice handed in through the api); a screen that may not read the roll
     knows none.
   - **What a player is shown follows SF2E's own table settings**: the breakdown when the roll allows it (else one "?"
     term, so the dice and the total still agree), the DC when the table shows check DCs, the degree when it shows check
     outcomes. The GM sees everything (`core/dice/read.mjs#storyOf`, `core/dice/reckoning.mjs#reckoningOf`).
   - **It is HTML over the picture** (`render/dice-results.mjs`, styled in `styles/stagecraft.css`), not painted into it:
     its words stay sharp at any size and are never under 14 pixels, and it serves the 3D stage and the plain one alike.
     Every size follows a risen die's height on screen; the card is fitted to where the dice's corners truly fall, read
     from their geometry each time the picture is drawn.
   - **Breathing room and true centring** (her word, 2026-11-29: *"Check for breathing space around things. Check for the
     alignment of numbers to get them centered properly"*). Every piece keeps at least a seventh of a die from the next,
     the verdict hangs below whichever is lower, the dice or the medallion, and a critical success's laurels have room
     of their own. Numbers and capitals are centred by their own ink, measured, not by the font's box: the baseline where
     the page lays it, the ink where a canvas finds it, and each number moved by its own glyphs (`inkOffset`,
     `inkSideways`). A gallery of every look is measured for both (no overlap, every number within a pixel or so).
   - **One at a time** (her word, 2026-11-29: *"a system for revealing results in a queue"*): no roll rises sooner than
     1.2 s after the last (`core/dice/reckoning.mjs#riseAt`), and each result stands at full size, beside those still
     showing or a tier above them while the view has room (`core/dice/throw.mjs#placeResult`). When there is no room,
     the result up longest goes once it has been read (1.6 s), and the next rises as it fades; its dice wait on the floor
     meanwhile. All of it is worked out once, as a roll comes, from the shared clock, never from how fast a screen
     draws; only a roll kept waiting six seconds takes the best place there is, smaller. A risen result stands in a soft
     pool of shade, so the busy stage behind it falls back a little.
4. **Away** (0.6 s): the dice fade where they stand, drifting up a little, and the card with them (her word, 2026-11-29:
   *"Instead of the dice shrinking at the end let's make them fade out"*). Each die fades by its own opacity, in a
   see-through twin of its mesh drawn after the stage, so the dice of other rolls stay solid.

**The chat card waits for the dice** (her answer to §14, question 3): on a screen where a roll is thrown, its chat card is
held back until the dice are up, then appears, as Dice So Nice does it; never longer than five seconds, so a stalled
screen never swallows a roll. A screen that throws nothing shows the card at once. A player can turn the wait off.

### 7.1 The cards notice

Her idea: *"Wouldn't it be awesome if tokens actually turned to look at dice and that a Nat 20 or crit success made a
card visibly happy, a success a little happy and the failures make them look annoyed or upset."*

- **They look.** While dice are in the air and until they are up, every card near the throw that nobody is holding turns
  its head to the nearest die (the stage's own attention, as it turns cards to a speaker), then turns back. Cards lying
  down do not.
- **The roller reacts.** When a check's result is known, the roller's own card reacts a moment after the numbers face
  the table, with the stage's own emotes and a little movement:

  | Result (SF2E, `flags.sf2e.context.outcome`) | Mood | On the card |
  |---|---|---|
  | Critical success, or a natural 20 | Delighted | A hop, and `sparkle` then `laugh` |
  | Success | A little pleased | A small nod, `pleased` |
  | Failure | Annoyed | A shake of the head, `wince` |
  | Critical failure, or a natural 1 | Upset | A slump, `gloom` (or `anger`) |

  A critical either way also gets a smaller echo from the party's cards standing near. A roll with no known result (a
  damage roll, a check with no DC) gets no reaction.
- **Nothing is given away.** A screen that may not read the number (an ethereal face with no number) shows no reaction,
  since a smile would tell the result. Everything is timed from the shared throw, so every screen that shows it shows it
  together.
- **Generic in Stagecraft**: the stage knows four moods; the adventure's bridge turns SF2E's outcomes into them.

### 7.2 Natural 20 and natural 1

Her answer: *"Absolutely yes please."* In the first build: a **natural 20** on a d20 check sends a line of light running
once across its brass numerals as it turns to the table, with a soft warm bloom behind it; a **natural 1** comes up
heavily, sinks a little, and its brass goes dull. Subtle, both: no flashes (the reduced-motion rule, §11).

**Built since, on the result card** (29 November): the four degrees' looks, and a natural 20's and a natural 1's own look
on top of them (§7, the result card). **Still not built**: the line of light and the dull brass on the die itself
described above, and the world switch for them in §13's table. The build leaves room for them: a roll's mood and result reach the
renderer as named events, so an effect is a new picture for an existing event.

## 8. How they look

**The house set** (her answer: yes): dice of dark lacquer, deep ink-black with a warm undertone, the numerals inlaid in
brass, edges slightly rounded so the light catches them. A player's dice carry their owner's colour as a thin lacquer
band only along the edges, matching the band on the stick (`module.md` §41); the GM's are the plain house set. No glow, no
neon, no particles. A player may choose another finish for their own screen (§12.1).

**The font: Shippori Mincho, bold** (my choice; her answer: "Pick something that will look nice in our Japanese themed
adventure"). A mincho is the classic Japanese book face, with brush-born thick and thin strokes; Shippori Mincho is a
modern cut of it, and its numerals keep that stroke contrast while staying wide open and plain to read. Bold, drawn large
(about half the face), it reads as numbers cut into brass in a lacquer box. Each number is centred on its face by its own
ink, not by the font's box, and a 6 or a 9 has a short, fine bar under it, the two balanced together about the middle (her
word, 2026-11-29: *"The 9 and 6 are underlined but it's an ugly position on the dice ... balancing the number so it's in
the middle whilst having a more subtle underline"*; it had been a long, heavy rule hung below a centred digit). It is already in
this project (SIL Open Font Licence 1.1), and Stagecraft carries its own copy cut down to the ten digits, a few
kilobytes, with its licence, listed in `CREDITS.md`. The bench pictures show it, with Signika beside it for comparison.

**Relief** (her word, 2026-11-29: *"just to make them look a little bit more 3D, normal mapping perhaps on the fonts to
dimple them inwards"*). A normal map, worked out once per kind of die at half the atlas's size, cuts every numeral into
its face with soft walls and rounds every face's edges over in a narrow band, under the lacquer and in it (the clearcoat
takes the same map), so the stage's lights catch a die's edges as they catch a real one's (`drawRelief`, `RELIEF`). A
wide band made each face a pillow; it was narrowed to a fine arris on the bench.

**Light and shadow.** The dice are lit by the scene's own lights like the cards, and each casts a small soft contact
shadow (a blurred disc under it, drawn instanced) rather than going into the shadow map, which keeps a big throw cheap
and the shadows as soft as the rest of the stage since §41.

## 9. Many dice at once

- **Worked out in advance.** When a roll arrives, its whole throw is simulated at once (a few hundred steps for every die
  together) and kept as a path: a position and an orientation per die per step. Measured (2026-11-21, Node on this
  machine): about 27 ms for 40 dice once warm, 50 to 60 ms the first time, roughly in proportion to the number of dice;
  so in the build it is worked out in a worker, off the drawing, inside the quarter second the throw waits anyway (§5),
  and no picture ever waits for it. Every drawn picture after that only looks the path up.
- **The dice's materials are made ready before the first throw.** Her report (2026-11-29): cards *"flicker"*, for the
  briefest moment, *"as soon as the dice appear"*. The likeliest cause is the graphics card compiling the dice's shaders
  in the middle of the first throw. A second and a half after a 3D stage is up, every kind of die in both looks is built
  hidden and compiled ahead (`DiceLayer#warm`, then `compileAsync`). This is not proven: the playtest rig draws in
  software, which cannot show a stall that only a graphics card has.
- **One draw call per kind of die**: an `InstancedMesh` each for the d4, d6, d8, d10, d12 and d20, sized for the cap, one
  for the contact shadows, one for the plates. A throw of 30 d6s is one draw call. Ethereal dice are a second material on
  the same shapes.
- **Caps.** 40 dice thrown per roll by default (the GM can change it); any beyond that are not thrown, and the plate says
  "+N" with Foundry's total. 80 dice on the stage at once; a new roll past that hurries the oldest away.
- **Quality tiers** (§12.1): *full* (physics, jolts, contact shadows), *light* (12 dice a roll at most, no jolts, no
  contact shadows, plainer material), *plate* (no dice: the numbers on a plate where they would have landed). *Auto*
  follows the stage's own tier and the start-up speed test (`renderer.md` §9.1).
- **Pace.** While dice are moving the stage draws at full speed, as it does for a held card (`core/pace.mjs`); when the
  last has faded it eases off again.

## 10. The plain stage

The flat backend gets the same throw, drawn flat: each die a small polygon of its own shape (a triangle for a d4, a
square for a d6, a hexagon outline for a d20), tumbling across the painting along the projected path, bouncing off the
cards' rectangles, settling, and then the face's number shown upright, larger, with the plate beneath. Ethereal dice are
drawn pale and half see-through. The same simulation, the same numbers; only the drawing is simpler.

## 11. Calm mode

With calm on (the player's own setting, Foundry's photosensitive mode, or the system's reduced-motion preference,
`foundry/settings.mjs#isCalm`): no tumbling, no jolts, no hops and no glint. The dice fade in already at rest on the floor,
risen and facing the viewer, hold, and fade out; a card's reaction is its emote alone. The numbers and the timing of the
reveal are the same as everyone else's.

## 12. Where the work lives

**In Stagecraft, generic** (never naming the campaign):

| | |
|---|---|
| `scripts/core/dice/` | Pure: the solids and their symmetries, the seeded throw, the physics, the relabelling (§4), who sees what (§3, from plain facts about the message), the timing of the rise, the moods. Tested without a browser |
| `scripts/render/three/dice.mjs`, `scripts/render/flat/dice.mjs` | Drawing |
| `scripts/foundry/dice.mjs` | Reading a `ChatMessage` into the plain list; the `createChatMessage` listener; `isContentVisible`; holding the chat card (§7) |
| `scripts/foundry/dice-settings.mjs` | The settings of §12.1 and their window |
| `api.dice` | `api.dice.setChooser(fn)`: `fn(message)` returns `null` (do not throw) or `{ from?, mood? }` (`from`: the roller's card; `mood`: `delight`, `pleased`, `annoyed` or `upset`); the first chooser that answers decides, and with none registered **nothing is thrown** (the feature is inert until the bridge turns it on). `api.dice.throw(scene, { id, dice, total?, from?, mood?, look? })` for a module that wants to show dice of its own (still never invented numbers: the caller hands them in). `api.dice.kinds`, the kinds that can be thrown; `api.dice.moods`. The hook `stagecraft.diceRest` (`{ id, results, t }`) when a roll's dice are up |

**In the adventure's bridge** (`stagecraft-bridge.mjs`): the chooser. The rule: throw every roll message while a stage
scene is on screen, except rolls the GM Book makes by itself and any roll while the scene's dice are switched off; the
roller's card is the card of the message's speaker (its actor, or the user's character); the mood is from SF2E's
outcome (§7.1).

**Dice So Nice.** If that module is installed and on, both would throw. Stagecraft stays out of a roll Dice So Nice is
showing, and says so once in the GM's console.

### 12.1 Settings

Her answer: *"Stagecraft AND these dice will need config options to change how they look, to have performance tiers and
generally we just need to do a proper job of giving users ways they can change things in the Foundry VTT config system
stored per player in most cases or per world if it's more of a GM only thing."*

The dice get one **Dice** window (Foundry's own settings menu, `game.settings.registerMenu`), opened from Stagecraft's
section of Configure Settings, so a dozen choices do not flood the list. Each is a real Foundry setting, so Foundry stores
it: **client** scope is that player's own browser, **world** scope is the GM's, for the whole table.

| Setting | Scope | Choices (default first) |
|---|---|---|
| Show dice on the stage | player | on, off |
| Dice quality | player | auto, full, light, plate (§9) |
| Dice size | player | normal, small, large |
| Finish (on my screen) | player | house set (black lacquer and brass), red lacquer and gold, ivory and ink, smoked glass |
| How long the numbers stay | player | normal, short, long |
| Wait for the dice before showing a roll in chat | player | on, off |
| Cards look at the dice and react | player | on, off |
| Calm | player | Stagecraft's own existing setting (§11) |
| Dice on stage scenes | world (GM) | on, off: the table's master switch |
| Dice off for this scene | scene (GM) | a switch on the More section of the GM's controls, kept in the scene |
| Most dice thrown in one roll | world (GM) | 40 (from 10 to 60) |
| Numerals | world (GM) | Shippori Mincho, Signika |
| Natural 20 and natural 1 effects | world (GM) | on, off |
| Cards react to results | world (GM) | on, off (a player can still turn them off on their own screen) |

**Stagecraft as a whole** wants the same proper job: its existing settings (tier, zones, power, calm) gathered into
windows of their own beside the dice, and choices added for what a player or GM may want to change. That is its own
piece of work (ledger Y4, bd `bi-9tw`), done after the dice so that both share one pattern.

## 13. Tests and checks

- **Pure tests** (`module/stagecraft/test/`): every solid's symmetries reach every face; the relabelled die rests with
  Foundry's number up for every face of every kind, over thousands of seeds; the same seed gives the bit-identical path
  twice; every die rests within the floor's limits; caps; the timing; calm; a d100 splits correctly; a dropped die is
  marked; who sees what, for every row of §3; a mood only where the number may be read; no `Math.random` anywhere in the
  dice code.
- **Reading Foundry**: a contract test builds real v14 `Roll` JSON (a `CheckRoll` with fortune, a `DamageRoll` with a
  nested pool) and checks what is read from it; the settings are registered with the scopes of §12.1.
- **On the bench** (SwiftShader, below-normal priority, `bench/kit.mjs`): two screens fed the same message show the same
  dice at rest with the same numbers up, as pictures; a roll sent to the GM is ethereal on a player's screen with no
  number and readable on the GM's; a GM's hidden roll throws nothing on a player's; the cards turn to look; 40 dice at
  once stay inside the drawing budget.

## 14. Her answers (2026-11-21)

1. **Where they land**: *"They just need to fall to a universal floor or where the cards are standing. They just need to
   look like they are in the scene, that's the important bit."* No zone kind; the floor among the cards (§2).
2. **Hidden rolls**: a hidden roll of the GM's is not shown to players; a public one is; a player's roll to the GM is
   ethereal, *"they still see a dice rolling but not the result"* (§3).
3. **Hold the chat card until the dice are up**: *"Yes please."* (§7)
4. **The house set, a player's colour only as a band**: *"Yes please."* (§8)
5. **The font**: *"Your choice. Pick something that will look nice in our Japanese themed adventure."* Shippori Mincho
   bold (§8).
6. **Natural 20 and natural 1**: *"Absolutely yes please"*, with degree-of-success effects later and cards that react
   (§7.1, §7.2; later work in ledger Y3).
7. **Settings**: a proper job, per player mostly, per world for GM things, for the dice and for Stagecraft as a whole
   (§12.1; the Stagecraft-wide pass is ledger Y4).

## 15. What is built (2026-11-21, Stagecraft 0.20.0)

**Live in Foundry**, on every stage scene, after the adventure's bridge set its chooser (`diceChoiceOf` in
`module/blank-inheritance/scripts/core/stagecraft-bridge.mjs`: every roll while a stage is on screen, except a roll table's
draw, thrown by the roller's card, with SF2E's degree of success as the mood):

- `scripts/foundry/dice.mjs`: the `createChatMessage` listener on every screen; who sees what from `isContentVisible`,
  `whisper` and `blind` (§3); the GM's screen sends where the cards stand over the module socket, another screen waits at
  most 0.4 s (§5); the chat card hidden until the dice are up, five seconds at most (§7); cards look at the throw, are
  knocked by it, and the roller reacts by mood a moment after the numbers face the table (`Stage#react`, a reaction shown
  on that screen only, never written to the scene; none where the number may not be read); `stagecraft.diceRest`; a roll
  still out when the picture is rebuilt carries on in the new one; `freeze(id, t)` for checks.
- `scripts/core/dice/decide.mjs`: whether to throw (every switch, the chooser, age, Dice So Nice), the cap (kept dice
  first), when the total needs a plate, the reactions. Tested (`test/dice-decide.test.mjs`).
- `scripts/foundry/dice-settings.mjs`: the Dice window (Configure Settings, Stagecraft, **Dice**) with the settings of
  §12.1 that are built: show, size, finish, wait for the dice, cards look and react (each player's); dice on stage scenes,
  most dice, numerals, cards react (the table's).
- The numerals ride inside the bundle (`render/three/dice-font.mjs`), so the server needs no font file.
- `api.dice` (`setChooser`, `throw`, `kinds`, `moods`) and the hook, in API.md and api.schema.json.

**Found in the real Foundry and changed** (the playtest rig, `tools/stagecraft/dice-live-check.mjs`, 14 checks, a GM and a
player on SwiftShader):

- A risen die of a fixed world size was about 80 pixels high under a deep room's far camera: risen dice are now a share of
  the screen's height (12% for a few, less for many).
- With nobody standing on the floor (the whole party in its rack) the throw aimed mid-room and the dice rolled on behind
  The Paper Lantern's counter, which the painting draws in front of them: the aim is the front of the floor, and a back
  fence 700 behind the aim keeps the tumble where it is seen.
- Risen over where they came to rest, the dice stood behind the party's rack cards on a player's wide view: they rise
  across the middle of each screen's own view, in front of the floor's edge.
- The brass numerals glow more (they were dim on a night scene).

**Not built yet**: the dice on the plain (flat) stage, so a screen drawing the flat stage, including any screen left on
Automatic whose browser has no graphics card, throws nothing; calm mode's own version (calm today skips the tumble and
shows the dice already at rest, then rising); the natural 20 glint and natural 1 dulling (§7.2); the scene's own Dice off
switch in the GM's controls (the flag `flags.stagecraft.diceOff` is read, nothing sets it yet); dice quality tiers and
how long the numbers stay; the throw in a worker (40 dice cost tens of milliseconds on the GM's screen, once per roll).
