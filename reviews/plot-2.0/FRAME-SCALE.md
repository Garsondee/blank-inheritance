# Frame-scale combat: the machines, a system of our own

*Plot 2.0 · a study and a design, from your brief of 22 November (C66, D151) · worked one step at a time, each step
ending in what it found and a report to you · nothing in `DEPTH.md` changes until you decide*

---

## Your brief

You want "our own hybrid system", one that works for SF2E and for Foundry, in its interface and in its data. SF2E's
own vehicle rules are "better for doing car chases than city scale combat": nobody works out acceleration, nobody
bounces into walls, and "the scale is completely different too". The goal is "SF2E battles on the city map", with
the Frames giving the player characters abilities that let them act at that scale.

The six fall into two groups.

- **Vehicles** are quick and less powerful. They get their pilots to where they can help in a fight, they scout,
  and they "massively outpace both threats and also the Frames of allies". They offer "a nice selection of special
  abilities and special ways they can modify and help the player characters", and "players can change vehicles if
  they need to".
- **Frames** are much bigger, heavier and tougher, and they are needed to "stand toe to toe with the bigger threats
  to the city".

One way you could see it working: vehicles carry weapons, but the Frame-scale foes have "high physical damage
resistance or toughness", so that they are very hard to hurt "without a bigger weapon which the Frames provide".
The first Frames on offer are "clunky utility frames and not combat models", the vehicles come "from a wide
spectrum", and as the six level they improve both their own equipment and their machines. You asked me to research
it, plan it, "and even test as raw numbers".

## What it has to do

1. **Fight on the city map in SF2E's own terms:** three actions a turn, the multiple attack penalty, degrees of
   success, conditions. A fight at Frame scale should feel like an SF2E fight, only bigger.
2. **Use none of SF2E's vehicle movement:** no acceleration, no heading, no collisions, no reckless piloting.
3. **Work through the pilot.** A player character acts at Frame scale through their machine, with their own skills
   and proficiency. That was the heart of your ruling of 20 September, and D151 keeps it.
4. **Give the two groups different jobs.** Vehicles are fast, see far, arrive first and help the others. Frames are
   slow, tough and hit hard. Neither group should feel like a lesser seat at the table.
5. **Make the big foes a Frame's job,** without making a vehicle useless against them.
6. **Offer a catalogue:** several utility Frames to choose from at the start, and vehicles across a wide range.
7. **Grow with the six:** refits and new machines with the levels, beside their own gear (promotion, D149).
8. **Live in Foundry:** sheets that are quick to read, the pilot and the machine linked, and tokens on the city map.
9. **Be tested in raw numbers** before anything is written into `DEPTH.md`.
10. **Fit the story:** the three rules for when a machine may walk, and Book One's theme that the first blow is
    usually a mistake.

---

## Step 1 · What we start from (22 November)

### In SF2E's rules

| Rule | What it gives us | Where it falls short |
| --- | --- | --- |
| Vehicles (GM Core pg. 234) | A vehicle is an object: object immunities, hardness, a Broken Threshold, a size with set dimensions, a capacity | It cannot act, and its encounter rules are the movement you have ruled out |
| Cinematic starship scenes (GM Core pg. 226) | Each player takes a role aboard, which sets their initiative skill and gives them role actions; the threats act on routines, as complex hazards do; the scene is won by its victory conditions | Built for one ship and its crew, not for six machines each with a pilot |
| Hazards, and building hazards (GM Core pg. 104 and after) | A complex hazard acts on a routine each round and has a track to disable it: GM-CORE.md's model for the things from the sea | A hazard alone does not fight back the way a creature does |
| Immunities, weaknesses and resistances | Resistance cuts each hit of a damage type by a set amount: the rules' own way to make a foe hard to hurt with small weapons | Set too high, it makes a foe immune and the fight dull |
| Size, and items and sizes | What Huge and Gargantuan mean for space, reach and weapons: the rules' own handle on "bigger" | It stops at Gargantuan |
| Armour, and armour upgrades | How SF2E improves protective gear over levels: a pattern for refits | Made for a person, not a machine |

### In Foundry

- The sf2e system (version 1.4.1) has eight kinds of actor: character, NPC, hazard, loot, party, familiar, army and
  vehicle. The vehicle actor is meant for GM Core's vehicles, which by the rules are objects that cannot act, and the
  army actor for PF2E's warfare rules; neither has been read in the code yet. Neither is yet a machine a pilot fights
  in. Whether one of them can be bent to it, or the
  pilot's own sheet carries the machine, is step 6's question.
- The NPC Agent already makes foes and hazards as GM-only actors, and people as neutral ones.

### In Book One

- **The machines are diggers:** riveted plate the height of a house, with a grab, a winch, a spoil chute welded
  shut, a boiler whistle, work lamps and a loudhailer. They are hot, deafening and slow to turn, the pilot hears
  only the net, and a crew chief runs beside each one. Every machine fight has "a job for a tool that is not the
  gun" (Machines, and when they may walk).
- **Three rules say when a machine may walk:** the plate (the Certifying Fitter's signature), the mile (the
  garrison's leave, and the standing leave for the harbour mile), and the door (a digger fits into no market hall,
  up no stepped lane of the Slope, and under no tram wire).
- **Each level from the second has three kinds of fight:** one only a machine can win, one no machine can enter,
  and one decided by something else.
- **Six Frames have pictures** in `ART.md`: Section Nine's digger, the test pilot's machine, a crane, a hauler, the
  Duty Lance (the film stars' machine), and the kettle.
- **No vehicle of the six's own appears yet.** The city's vehicles are its trams, tugs, ferries, boats, lorries and
  vans. The vehicle track is new design.
- **The Frame-scale foes** are the things from the sea, which have no statistics yet (`GM-CORE.md`, issue 3), and at
  the end of the story Baldwin's own Frame (D86).

### What is left of the old design

The project's earlier frame-scale simulator, and its model of level-1 recruits beside level-12 machines, were
removed in September as unapproved, and are not used here. One idea from them, a grid at ten times the usual scale,
is only one candidate among several in step 3.

---

## Step 2 · The damage model, part 1: the six on foot against a Frame-scale foe (22 November)

The script is `tools/frame-scale.mjs`, with its tests in `tools/frame-scale.test.mjs`. It works out a Strike's damage
exactly, degree by degree, and doubles a critical hit before anything is taken off it, as SF2E's rules have it. Its
numbers are looked up: the weapon grades (Player Core pg. 253), GM Core's creature AC and Hit Points by level, and the
damage types of sf2e's 177 weapons. Two numbers are mine (◇) until step 4 reads the classes: a recruit's key
attribute (+4), and the level at which they become expert with weapons (5).

**Most of SF2E's guns are not physical.** Of sf2e's 177 weapons, 72 deal physical damage (piercing, slashing or
bludgeoning). The rest deal sonic, fire, electricity, acid, cold, void, poison or mental damage. So a resistance to
physical damage would leave most of the six's lasers, arc guns and sonic guns untouched.

**A. One recruit's Strike** at their own level, against a moderate foe of the same level (expected damage, ◇):

| Level | Weapon grade | Bonus to hit | A gun (d10) | A melee weapon (d8, with the attribute) |
| ---: | --- | ---: | ---: | ---: |
| 1 | commercial | +7 | 4.4 | 6.8 |
| 2 | tactical | +9 | 4.4 | 6.8 |
| 3 | tactical | +10 | 4.4 | 6.8 |
| 4 | advanced | +11 | 7.7 | 9.1 |
| 5 | advanced | +14 | 9.9 | 11.7 |
| 6 | advanced | +15 | 8.8 | 10.4 |

**B. Six recruits on foot against a Frame-scale foe two levels above them** (GM Core's moderate AC and high Hit
Points), two Strikes each a turn, the second at −5: how many rounds the foe lasts.

| Level | The foe's Hit Points | Nothing | Physical resistance 5 | Physical resistance 10 | Toughness 5 | Toughness 10 | Toughness 15 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 56 | 2.0 | 2.7 | 3.2 | 5.8 | 31.1 | 103.7 |
| 2 | 75 | 2.7 | 3.6 | 4.3 | 7.7 | 41.7 | 138.9 |
| 3 | 94 | 3.4 | 4.6 | 5.4 | 9.7 | 52.2 | 174.1 |
| 4 | 119 | 2.4 | 2.9 | 3.4 | 3.9 | 8.2 | 20.2 |
| 5 | 144 | 2.3 | 2.7 | 3.3 | 3.8 | 8.4 | 22.8 |
| 6 | 169 | 3.0 | 3.6 | 4.3 | 5.0 | 10.6 | 27.7 |

What it shows, in plain words:

1. **With nothing special, six recruits on foot beat a big foe in two or three rounds.** GM Core's numbers alone do
   not make a Frame-scale foe feel big.
2. **Physical resistance barely helps.** At 10, the fight lasts only one or two rounds longer, because most of the
   six's guns deal energy.
3. **Your toughness works.** Taken off every hit from a personnel-scale source, it turns the six's own weapons into a
   long grind: at 5, six to ten rounds at levels 1 to 3; at 10, eight to eleven rounds at levels 4 to 6. On foot the
   six cannot finish such a fight before it finishes them, and they need the Frames.
4. **It has to grow with the six.** A fixed 10 makes levels 1 to 3 almost immune (thirty rounds or more, because a
   single die rarely beats 10 except on a critical hit), and a fixed 5 makes levels 4 to 6 too easy once guns gain a
   second die. ◇ My first proposal: toughness 5 for foes up to level 5, and 10 from level 6, so that it steps up two
   levels after the six's guns do.
5. **A critical hit still gets through,** because it is doubled before the toughness comes off. A lucky shot always
   matters, which keeps a recruit on foot in the fight.

## Step 2 · part 2: the vehicles' and the Frames' weapons (22 November)

**The mirror** (◇). At Frame scale a fight runs on SF2E's own numbers. A Frame's Strike is its pilot's own weapon and
bonus at the bigger scale, and a Frame-scale foe is a GM Core creature of its level. So GM Core's encounter budget
still holds, with the six's machines as the party, and toughness is the one new rule: the line between the two
scales. A Frame's weapon is the "bigger weapon" of your brief because it ignores toughness. A vehicle's mounted
weapon loses half of it (◇), and a recruit's own weapon all of it. The toughness here is my proposal from part 1,
tied to the six's own weapons: 5 for each damage die their grade gives them (5 at levels 1 to 3, 10 at 4 to 6).

**C. A severe fight for six:** one foe four levels above them (160 XP of foes, severe for six), with GM Core's
moderate AC and high Hit Points. How many rounds it lasts:

| Level | The foe | Six on foot | Six vehicles | Three Frames, three vehicles | Four Frames, two vehicles | Six Frames |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | level 5, AC 21, 94 HP | 13.4 | 7.3 | 5.2 | 4.8 | 4.1 |
| 2 | level 6, AC 23, 119 HP | 17.0 | 9.2 | 6.6 | 6.0 | 5.2 |
| 3 | level 7, AC 24, 144 HP | 20.6 | 11.1 | 8.0 | 7.3 | 6.2 |
| 4 | level 8, AC 26, 169 HP | 15.9 | 8.7 | 6.5 | 6.0 | 5.2 |
| 5 | level 9, AC 27, 194 HP | 14.6 | 7.3 | 5.3 | 4.8 | 4.1 |
| 6 | level 10, AC 29, 219 HP | 18.3 | 9.5 | 7.0 | 6.4 | 5.5 |

**D. Three Frames and three vehicles** against the same foe: what the vehicles' help, and the foe's Hit Points,
change.

| Level | The vehicles only shoot | ◇ A vehicle leaves the foe off-guard (−2 AC) | The foe has moderate Hit Points | Both |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 5.2 | 3.9 | 4.2 | 3.1 |
| 2 | 6.6 | 4.9 | 5.3 | 3.9 |
| 3 | 8.0 | 5.9 | 6.4 | 4.7 |
| 4 | 6.5 | 4.6 | 5.2 | 3.7 |
| 5 | 5.3 | 4.1 | 4.2 | 3.3 |
| 6 | 7.0 | 5.2 | 5.6 | 4.2 |

What it shows, in plain words:

1. **The scales separate cleanly.** On foot the six cannot beat a big foe (thirteen rounds and more). In vehicles
   alone they grind it down slowly (seven to eleven). In Frames it is an ordinary hard fight (four to six). Those are
   your two groups, in numbers.
2. **With the table split, three Frames and three vehicles, the fight drags** (five to eight rounds) if the vehicles
   only shoot.
3. **A vehicle's help matters more than its gun.** One ability that leaves the foe off-guard for everybody, such as
   spotting its weak point (◇), cuts that fight by about a quarter. That is your "special ways they can modify and
   help the player characters", and it should be the heart of every vehicle.
4. **Frame-scale foes should take GM Core's moderate Hit Points, not high.** With that and the vehicles' help, the
   split party's severe fight lasts three to five rounds, like an ordinary SF2E fight.
5. ◇ **So, for step 4:** a vehicle's turn is mostly its abilities (scout, spot, carry, screen), with a weapon that
   still counts; a Frame's turn is the fight.

**Next, part 3:** the other direction. What the big foes' blows do to the six's Frames, to their vehicles, and to
anybody on foot, with no death unless a player chooses it (D148).

---

## What has to be decided

1. **The damage model.** How hard the Frame-scale foes are to hurt (resistance, hardness, or a toughness of our own),
   what a vehicle's weapons do to them, what a Frame's weapons do, how tough the machines are, and what happens when
   one is broken: a penalty, a trip to the shop, a pilot thrown clear, and never a death unless the player chooses it
   (D148).
2. **The scale.** How big a square is on the city map at Frame scale, how long a round lasts, and how somebody on
   foot takes part: in a vehicle, through a Frame's abilities, or not at all.
3. **The two groups' turns.** What a pilot does with three actions in a Frame, and in a vehicle; which actions are
   the machine's (moving, a weapon, a tool) and which are still the pilot's own (a skill, a spell that a Frame
   carries across the city); and what the vehicles' special abilities do for the others.
4. **The catalogue.** The first utility Frames and the range of vehicles: what each is for, what it gives its
   pilot, and how a player chooses or changes.
5. **Growth.** Refits by level, promotion credits (D149) and the quartermaster's commissions, and the Gen Two
   machines later in the story.
6. **Foundry.** The data, the sheets, the link between pilot and machine, and the tokens on the Campaign Map.

## The steps

1. **What we start from.** Done, above.
2. **The damage model, in raw numbers** (parts 1 and 2 done: the six on foot, and the vehicles' and Frames'
   weapons; part 3, the foes against the machines, next). A script works out SF2E's own damage by level (the six's
   weapons and spells, from levels 1 to 6) against resistance and hardness, for a vehicle's weapons and a Frame's, so
   that a foe being very hard to hurt without a Frame's weapon becomes a number. With its tests, and the numbers shown
   to you.
3. **The scale and the map.** The square, the round, and how a fight uses the painted city map, worked out with the
   Combat / Encounter Map Agent.
4. **The two groups' turns.** The actions, the role actions for each tool, and the vehicles' special abilities.
5. **The catalogue, a first draft.** Four to six utility Frames and six to eight vehicles at levels 1 and 2, each
   with its numbers and its abilities; statblocks for the foes from the NPC Agent where they help.
6. **Foundry.** The data and the interface, worked out against the sf2e system's own vehicle and army actors and the
   character sheet. Design only: who builds it is the Boss Agent's to settle.
7. **Growth to level 6.** Refits, promotion and commissions.
8. **A worked fight:** First Contact, Episode Two's first machine scene, run in raw numbers and on paper, for your
   review.

Each step ends with what it found, in plain words, and waits for your word before the next.
