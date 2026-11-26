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
| Hazards, and building hazards (GM Core pg. 104 and after) | A complex hazard acts on a routine each round and has a track to disable it: references/GM-CORE.md's model for the things from the sea | A hazard alone does not fight back the way a creature does |
| Immunities, weaknesses and resistances | Resistance cuts each hit of a damage type by a set amount: the rules' own way to make a foe hard to hurt with small weapons | Set too high, it makes a foe immune and the fight dull |
| Size, and items and sizes | What Huge and Gargantuan mean for space, reach and weapons: the rules' own handle on "bigger" | It stops at Gargantuan |
| Armour, and armour upgrades | How SF2E improves protective gear over levels: a pattern for refits | Made for a person, not a machine |

### In Foundry

- The sf2e system (version 1.4.1) has eight kinds of actor: character, NPC, hazard, loot, party, familiar, army and
  vehicle. The vehicle actor is meant for GM Core's vehicles, which by the rules are objects that cannot act, and the
  army actor for PF2E's warfare rules. Read in the code on 23 November: the vehicle actor holds only gear and
  actions, never a Strike, so it cannot be a machine a pilot fights in. Step 6 has what can.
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
- **The Frame-scale foes** are the things from the sea, which have no statistics yet (`references/GM-CORE.md`, issue 3), and at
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

## Step 2 · part 3: the other way, the foes' blows (22 November)

The same big foe, four levels above the six, with GM Core's high attack and high damage for its level, makes two
Strikes a round (the second at −5), all on one target. A recruit's AC and Hit Points are my assumptions (◇: AC 18 at
level 1, and Hit Points 8 plus 12 a level) until step 4 reads the classes; armour adds +1 AC from level 5 (Player
Core's grades). The machines are my proposals (◇).

**E. How many rounds each lasts:**

| Level | The foe hits | A recruit on foot | A vehicle | A Frame, twice its pilot's HP | ◇ A Frame, three times, hardness 5 |
| ---: | --- | ---: | ---: | ---: | ---: |
| 1 | +15, 2d8+7 | 0.6 | 0.7 | 1.5 | 2.9 |
| 2 | +17, 2d8+9 | 0.8 | 0.9 | 1.9 | 3.6 |
| 3 | +18, 2d10+9 | 1.0 | 1.2 | 2.3 | 4.3 |
| 4 | +20, 2d10+11 | 1.0 | 1.2 | 2.4 | 4.4 |
| 5 | +21, 2d10+13 | 1.2 | 1.5 | 3.0 | 5.3 |
| 6 | +23, 2d12+13 | 1.3 | 1.5 | 2.9 | 5.1 |

**F. Which Frame lasts the fight:** the same foe and the same blows, each Frame with AC 2 higher than its pilot's
unless the column says otherwise.

| Level | Twice the HP | Three times | Three times, hardness 5 | Twice, hardness 10 | Three times, AC 4 higher | Four times |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1.5 | 2.2 | 2.9 | 2.9 | 2.7 | 2.9 |
| 2 | 1.9 | 2.8 | 3.6 | 3.2 | 3.4 | 3.7 |
| 3 | 2.3 | 3.5 | 4.3 | 3.7 | 4.3 | 4.6 |
| 4 | 2.4 | 3.6 | 4.4 | 3.6 | 4.5 | 4.8 |
| 5 | 3.0 | 4.5 | 5.3 | 4.4 | 5.5 | 6.0 |
| 6 | 2.9 | 4.4 | 5.1 | 4.1 | 5.4 | 5.9 |

What it shows, in plain words:

1. **Anybody on foot within a big foe's reach goes down in about one round.** A Frame-scale fight is no place for a
   recruit on foot. By your rule (D148) a recruit who falls is dying, not dead: out of the fight, and pulled clear.
2. **A vehicle that a big foe catches lasts about a round.** That is the price of its speed, and it fits your brief:
   a vehicle wins by never being where the foe can reach it, and it needs an ability to slip away or to screen the
   others. When one is wrecked, its pilot is thrown clear, hurt and in a worse place, but alive (D148). In your
   September notes even the smallest vehicle carried up to three people, so a vehicle is also how the six pull out
   anybody who falls.
3. **A Frame with twice its pilot's Hit Points falls in two or three rounds** when the big foe picks on it. That is
   not enough to "stand toe to toe" through a fight of three to five rounds.
4. ◇ **My proposal: three times its pilot's Hit Points, AC 2 higher, and hardness 5,** taken off every hit, even a
   Frame-scale one. Then a Frame the big foe picks on lasts three and a half to five rounds from level 2, about the
   length of the fight. Four times the Hit Points does a little better; hardness 10 alone does worse, because the
   foe's hits are large.
5. **Level 1 is brutal whatever the Frame,** at under three rounds, because a foe four levels above a level 1 party
   is SF2E's extreme matchup. So the first Frame-scale fights should be built from smaller foes: two foes two levels
   above the six, say, rather than one four above.

**What step 2 found, in short.** Toughness, not physical resistance, separates the two scales, and at Frame scale
SF2E's own numbers do the rest (◇ the mirror). A vehicle's worth is its help, and its safety is its speed. A Frame
needs about three times its pilot's Hit Points and some hardness to stand toe to toe. And anybody on foot stays out
of reach.

---

## Step 3 · The scale and the map (22 November)

**The painting** is 12.4 km square at one metre a pixel (`data/map/campaign-map.json` gives it as 12,400 pixels, in
four quarters). Its own grid, of 200 m squares, is for travel.

**Your ruling of 24 November (D180): a reskin, not a rethink.** Foundry and SF2E keep "the real numbers that SF2E
would normally accept": a square is 5 feet, a thrown weapon's range is 15 feet, a Speed is 25 feet, and sf2e measures
and judges every range, reach, flank and area exactly as it always does. Only what the players and you see is scaled
up, "superficially", so that the fight reads as Frame scale, while SF2E's own combat stays whole. The little things
that make it feel different (the boiler, the tools, the tricks) are bolted on, never a new combat. Measured on 24
November and settled by me (◇):

- **The shown scale: one SF2E foot reads as two metres.** A 5-foot square is shown as 10 m, the footprint of one Frame,
  a machine "the height of a house". So a Frame is a one-square creature to sf2e, as a person is at personnel scale,
  and reach, flanking and areas need nothing new. A thrown weapon's 15 feet reads as 30 m, a rifle's 60-foot range
  increment as 120 m, and a 20-foot burst as a 40 m blast.
- **The shown round: about half a minute.** To sf2e a round is a round, and nothing in it changes. Only the told time
  changes, so that the speeds below are true to a machine the height of a house (at six seconds, a Frame would stride
  at a hundred kilometres an hour). A recruit on foot and a Frame still share one initiative and act in the same
  round.
- **Speeds,** in SF2E's feet underneath, and as shown:

| Who | Speed in SF2E | Shown for one Stride | A round of three Strides, as told |
| --- | ---: | ---: | --- |
| A Frame | 30 feet (pushed: one more Stride, by the boiler) | 60 m | about 20 km/h: a walk, for a machine that size |
| Somebody on foot | their own, 10 feet less (most often 15) | 30 m | a run through rubble and crowds: slow, never stuck |
| A truck, scout car, searchlight truck or amphibious jeep | 50 feet (the jeep 25 feet swimming) | 100 m | about 35 km/h in city streets |
| A jeep or a field ambulance | 60 feet | 120 m | about 45 km/h |
| The dispatch rider's motorcycle | 70 feet | 140 m | about 50 km/h, and the narrowest lanes |
| The helicopter | 120 feet, flying | 240 m | about 85 km/h: nothing else on the field comes close |

- **On foot, slow but never stuck.** Your brief: "players outside vehicles/frames should be slow but not so slow that
  they become completely compromised". ◇ So on a Frame-scale scene, anybody out of a machine takes a 10-foot status
  penalty to all their Speeds (to no less than 5 feet), which is SF2E's own penalty, applied by the module as an
  effect. That leaves half a Frame's pace: enough to run for cover, climb a foe (D178), reach a downed friend or a
  vehicle, and commandeer one (step 7). Everything else about them is untouched.
- **Where it is fought.** A Frame-scale fight is a scene of its own: a crop of the city map cut by the Atlas from the
  painting of record, the size of an ordinary SF2E battle map, 25 to 40 squares across (250 to 400 m shown), because
  SF2E's speeds and ranges were built for a map that size. The crop is scaled up ten times, so that one painted
  metre is ten scene pixels and a square is 100 pixels, and every twentieth grid line falls on the painting's own
  200 m grid, which is the "line up perfectly" you asked for. A Frame crosses it in two or three rounds, a vehicle in
  one, and the helicopter in a Stride or two. The painting's own streets, roofs and water are the ground. The Combat /
  Encounter Map Agent builds and keys it, and I rule on its terrain. ◇ Two things to watch there: the painting is one
  metre a pixel, so a crop scaled up ten times is soft, and may want a pass of its own; and fights are never on The
  City itself, where a square is 50 pixels of a painting at a metre a pixel, so 50 m (Foundry labels it 5 feet; read from the live server by the Boss on 24 November) and a Frame would be a fifth of one.
- **The ground, read from the painting:**
  - a street is open, and a narrow or stepped lane is closed to a Frame (the door);
  - a low building, of one or two storeys, is difficult terrain, and every roof a Frame wades through is counted;
  - a tall building blocks, and gives cover to whatever is behind it;
  - a tram wire is a hazard to a Frame walking under it (◇ a Reflex save, or snagged and shocked);
  - shallow water is difficult for a Frame and open to a boat;
  - a crowd is an objective, not ground: no Frame steps where people stand, and clearing them (a loudhailer, a
    whistle, a vehicle's siren) opens the street.
- **The three rules still decide where a Frame may fight at all:** the plate, the mile and the door.

---

## Step 4 · The turns, built to be fun (22 November)

Your test is whether it feels "interesting, fun or different to SF2E combat". SF2E already gives a good fight, so
these are the things bolted on. Every one is mine (◇), for our talk.

1. **Your machine is a second character,** with a full sheet of its own (your ruling of 23 November, D158; step 6
   has how). Each machine has a name painted on it, a quirk (the kettle whistles when it is happy; the crane leans
   left), a temper that its boiler sets (steady, strained, redlined), and a crew chief: somebody who runs beside it,
   with a want of their own. The GM gives the machine a moment in most fights. Between fights it has needs (parts,
   repairs, its crew chief's want), so it is a character in the city as well as a tool.
   **The crew chief is yours (D175, 24 November).** Each machine's crew chief is one of your people, played by you;
   the six already exist in Book One's cast, dealt one to each pilot at Hangar Two by Kit Issue's landing (Chief
   Marrow always to the pilot the fitter made wait). In the rules (◇, mine):
   - *In a fight,* a Frame's crew chief runs beside it, on the net, never in its way; a vehicle's rides aboard, as
     the light truck's does. Once a
     fight, they shout a warning or a fix down the net: SF2E's Aid, already prepared, which succeeds without a roll
     (+1 circumstance to one check or save of their pilot's).
   - *Between fights,* they do the Repair (step 8), and a night in the hangar with them mends the machine fully. The regulars' boon *Tuned* is as `DEPTH.md` gives it: once, roll twice and keep the better on a check made
     with the machine (a fortune effect, so it does not stack with another).
   - *What they want* is a Want on SF2E's own terms, written where the Plot Agent places them, and done or broken by
     how their machine comes home: a wrecked machine is their grief, and the stakes of a fight without a death
     (D148).
   - *They cannot be ordered into danger,* and they are never one of the fight's foes or targets unless a scene says
     so.

2. **The pilot drives, and the machine acts.** In a Frame, the pilot spends three actions a turn on the machine: a
   Stride, a Strike (with the pilot's own attack bonus), a tool, or a push of the boiler. The pilot's own skills still
   count: Piloting for tight ground, Crafting for a field repair, Perception for a weak point, Diplomacy or
   Intimidation through the loudhailer. A spellcaster's magic goes through the Frame and reaches across the city: a
   spell cast through it works at Frame scale, at a cost in heat.
3. **The boiler: push it, at a risk.** Kept, by your choice of 24 November (D176). Every Frame has a heat track from
   cold to redline, 0 to 6. Pushing the boiler gives an extra action, a longer Stride or a bigger hit, for 2 heat.
   ◇ Tuned so that a push is a choice, not a habit: the Frame sheds 1 heat at the end of a turn in which it did not
   push, or 3 if its pilot blows the whistle (an action). So three pushes in a row reach redline, and a push every
   other turn climbs slowly enough to last a fight of four or five rounds. At redline the boiler must vent: the Frame
   is slowed until it does, or its pilot holds it with a Crafting check, and on a critical failure the boiler blows
   and the Frame is wrecked, its pilot thrown clear (D148). The heat is a counter on the Frame's sheet and token, as
   SF2E's own effects carry one, so nobody tracks it by hand (D158). Vehicles have no boiler. It is push-your-luck,
   and it gives each Frame a sound and a mood. ◇ Still to do: re-run step 2's numbers with pushes counted.
4. **Tools do more than guns.** Each tool is a role action, as GM Core's starship scenes have them: two actions, a
   check, and four results.
   - The grab: hold a foe, lift a tram as a shield, catch something falling, steady a ferry.
   - The winch: drag a foe or a friend two squares, or anchor against a tide or a fall.
   - The spoil chute: a cloud of spoil, for concealment in a burst.
   - The whistle: shed heat, and frighten things that hate a sound.
   - The work lamps: dazzle, show what hides, and hold the eye of things that run from a hard light.
   - The loudhailer: clear a crowd, or rally the city's people.

   Book One already says it: in every machine fight there is "a job for a tool that is not the gun".
5. **Vehicles play the support game.** Each has a weapon that still counts, and a signature trick that the numbers
   say matters more (in step 2, a spotted foe made the split party's fight a quarter shorter):
   - Spotter: mark a weak point, and the foe is off-guard to everybody until your next turn.
   - Runner: carry up to three people out of reach, the downed first.
   - Screen: draw the foe's attention (it must strike you or take a penalty), then slip away on your speed.
   - Relay: the Frames hear only the net, so give a Frame's pilot your reaction.
   - Tow: a cable to haul a Frame clear, or to trip a foe.
   - Supply: a run with spares, which sheds a Frame's heat or patches its plate.
   - Eyes, the helicopter's own: it sees the whole field, so it finds a weak point from anywhere, and no cover hides a
     foe from it.

   A player changes vehicle between fights to change their game.

   **Every vehicle's big moment** (D177, my ruling of 24 November, when you left it to me). Support stays a
   vehicle's heart, because step 2 shows its help wins fights. But a player in a jeep should get a moment the table
   remembers, so once a fight each vehicle may do one of two things:
   - *A big hit:* one Strike with its mounted weapon that ignores the foe's toughness entirely, as a Frame's does
     (best at a weak point that somebody has found).
   - *Its trick, doubled:* the Spotter's mark lasts two rounds; the Runner carries six; the Screen holds the foe's
     eye for two turns; the Relay lends two reactions; the Tow drags a Frame clear across the ground; the Supply
     patches two machines; the helicopter's Eyes show every weak point on the field.

   ◇ One a fight keeps the Frames the ones who stand toe to toe, and gives each vehicle's player a choice of their own
   to save for the right moment.

   **One player controls one machine** (your table preference of 24 November: several players controlling one
   vehicle "doesn't tend to work very well"). Checked against the whole design: every Frame and every vehicle has
   one pilot, who alone spends its actions and owns its sheet (D158). A recruit carried aboard (the helicopter's
   passenger, the truck's crew, three pulled out by a Runner) acts with their own three actions from it: they shoot,
   spot or cast, and never steer it. No machine here needs two players to work it.
6. **Weak points turn teamwork into damage.** Every Frame-scale foe has one or two, hidden. A vehicle or anybody on
   foot finds them (Perception, or Recall Knowledge, against the foe's DC). A found weak point leaves the foe
   off-guard, and a critical hit on it adds an effect of its own: staggered, slowed, a tool torn away.
7. **The brave fool on foot.** Kept, by your choice of 24 November (D178). On foot you cannot fight a big foe, but you can do one daring thing a fight: climb it
   (Athletics against its Reflex DC; while you cling, its blows cannot reach you, but it can try to shake you off),
   plant a charge on a weak point, carry a child out of a building, or reach the controls of a wrecked machine. A
   recruit who falls on foot is out of the fight, never dead (D148).
8. **The city is fragile, and it is watching.** Kept, by your choice of 24 November (D179); ◇ the count sits on the
   Frame-scale panel, and moves one group's standing by one step at most. Every roof broken and every tram thrown is counted, and the count
   moves standing at the end of the fight. A fight won with the city standing is worth more than one won through it:
   Book One's theme, that the first blow is usually a mistake, in numbers.
9. **The big foes are puzzles as well as fights.** The things from the sea are creatures and complex hazards at once
   (`references/GM-CORE.md`, issue 3). Each has a habit (it comes at warmth, at sound, at whatever runs) and a routine with a
   clock, and a fight can be won without a blow, by leading, holding or starving it, as the fish market is.

---

## Step 5 · A first catalogue (22 November)

All of it is mine (◇): names, tools and numbers to argue over. A machine's Hit Points and AC come from its pilot's:
for a Frame, three times the Hit Points, AC 2 higher and hardness 5; for a vehicle, the pilot's Hit Points and AC 2
higher (step 2).

**Frames: clunky utility machines, no combat models.**

| Frame | What it is for | Its tools | A quirk, for the player to make their own |
| --- | --- | --- | --- |
| The digger (Section Nine's model) | the all-rounder | grab, winch, spoil chute | its boiler sings when it works hard |
| The crane | reach | a hook that grabs three squares away; a counterweight that cannot be shoved | it leans |
| The hauler | lifting | carries a tram, or a crowd's worth of people; a shove like a landslide | it will not reverse |
| The kettle | heat and steam | a cone of scalding steam; the loudest whistle; a longer heat track | it whistles when happy |
| ◇ The pump | water | a water cannon that knocks back, puts out fires and holds back a tide | it leaks |
| ◇ The pile-driver | one great blow | the biggest single hit, and the slowest Stride | the ground shakes as it walks |

**Vehicles: old, outdated 1950s military ones,** because Section 9 comes last for gear (your ruling of 23 November,
D156): simple scout and recon vehicles, jeeps, and one very early helicopter. The Frames walk (D70); of the vehicles,
only the helicopter flies.

| Vehicle | Speed (SF2E feet; shown m a Stride) | Its trick | Carries |
| --- | ---: | --- | ---: |
| A jeep, with a mounted machine gun | 60 (120 m) | Spotter: from its open seat, it marks a weak point | 3 |
| A dispatch rider's motorcycle with a sidecar | 70 (140 m) | Relay: the net's runner, lending a pilot its reaction | 1 |
| A light armoured scout car, with a small turret | 50 (100 m) | Screen: armour enough to draw the foe and take one blow more | 2 |
| An amphibious jeep, for a harbour city | 50, or 25 swimming (100 m, 50 m) | Runner: carries three out, over land or water | 3 |
| A canvas-backed light truck | 50 (100 m) | Supply and Tow: spares, cables, and a crew chief aboard | 6 |
| An anti-aircraft searchlight truck | 50 (100 m) | Spotter, by light: it dazzles and reveals | 2 |
| A field ambulance | 60 (120 m) | Runner, with a medic for the downed | 3 |
| A very early helicopter, with a bubble canopy | 120, flying (240 m) | Eyes, and a platform: one passenger spots, shoots or casts from it | 1 |

**The helicopter** is your "super fast but incredibly fragile" one. ◇ Half its pilot's Hit Points and AC 4 higher,
so that it is hard to hit and cannot take a hit. One good hit and it must come down, autorotating: pilot and
passenger land hurt, never killed (D148), and the helicopter is out of the fight.

**Next, from the Plot Agent (23 November):** because Section 9 is last for gear (D156), the six choose last at Hangar
Two, from what the rest of the island left. So the catalogue becomes the leftovers: old, odd machines, each with a
name, a fault and a last crew, with drawbacks that are risks and quirks, never fewer things a machine can do. Eight to
ten are on offer across Frames and vehicles, so that the last to choose still has a choice. Section Four walks
diggers, so what is left for Nine are the odd ones (the crane, the kettle, the pile-driver, the amphibious jeep the
Plot Agent calls the duck, the searchlight truck); Section Eight chose before Nine and has the good jeeps; and the
helicopter is the one nobody will sign for. In the wording, the helicopter flies, and a Frame never does. Since every
machine's numbers come from its pilot (step 6), a leftover is never weaker, only odder: its history shows in its
quirk. The plot's side, Hangar Two as a choice, is the Plot Agent's to write.

---

## Step 6 · Foundry: the machine's full sheet (22 and 23 November; design only)

**Your ruling of 23 November (D158):** the machine is "a full statblock" that a player can "move into and out of"
during play, "seamless" with SF2E, so that a Frame-scale fight runs on "mostly vanilla SF2E rules". It has "an SF2E
themed button" on the character sheet and the macro bar, an easy menu for changing vehicle, and a GM macro for
simple tasks, with "exceptions which we will carefully carve out" so that it "won't break when we update the
gamesystem". Read against the code of sf2e 1.4.1 and Foundry 14 the same day, this is how it could be built (◇,
mine).

**The machine is an SF2E creature.** Each machine is an actor of sf2e's own creature type (the NPC sheet), the kind
that summoned allies already use. Its player owns it, rolls from it and moves its token, and every roll on it is
vanilla SF2E: Strikes, saves, skills, the multiple attack penalty, conditions. The vehicle actor cannot do this (it
holds only gear and actions, never a Strike), and an actor type of our own would lose sf2e's rolls.

**Its numbers come from its pilot.** The module writes them in each time a pilot climbs in, from a recipe tested in
the module's own pure logic, so a new level, a new suit of armour or a better gun shows the next time they board.

| On the sheet | A Frame | A vehicle | Where it comes from |
| --- | --- | --- | --- |
| Level | its pilot's | its pilot's | the pilot, at each milestone |
| Hit Points | three times its pilot's | its pilot's; the helicopter half | step 2, part 3 |
| AC | its pilot's, plus 2 | its pilot's, plus 2; the helicopter plus 4 | step 2, part 3 |
| Hardness | 5, written as resistance 5 to all damage | none | the creature sheet has no hardness of its own |
| Saves | its pilot's; Fortitude 2 higher, Reflex 2 lower | its pilot's; Reflex 2 higher, Fortitude 2 lower | ◇ new: big and slow, or quick and thin |
| Perception | its pilot's | its pilot's, and the helicopter's Eyes | the pilot looks out through it |
| Skills | its pilot's, with Piloting in place of Athletics | its pilot's | ◇ new: the grab's Grapple and the hauler's Shove are worked from the controls |
| Strikes | its weapon and tools, at its pilot's attack bonus; they ignore toughness | its weapon, at its pilot's attack bonus; it takes half the toughness | step 2, part 2 |
| Speed | 30 feet | 50 to 70 feet; the helicopter 120, flying | step 3 (D180): SF2E's feet, shown at two metres a foot |
| Actions | its tools, its quirk, the boiler | its trick | steps 4 and 5 |

**For the players:**

- **Climbing in and out.** Climbing in takes the pilot's token off the map and puts the machine's in its place, and
  in the pilot's place in the turn order; climbing out puts the pilot back beside it. A wrecked machine throws its
  pilot clear, hurt, never dead (D148).
- **The Frame-scale panel** (your note of 24 November: "nice big ones that appear during frame scale fights and are
  part of the lower screen main UI"). ◇ During a Frame-scale fight, a large panel docks in the lower part of
  Foundry's main screen for each player, showing their own machine:
  - for a Frame, its heat gauge, 0 to 6, with redline plain to see; the Push and Whistle buttons; and its tools as
    big buttons, each with its role action;
  - for a vehicle, its trick and its big moment, with whether the big moment is spent;
  - for both, the crew chief's Aid (once a fight, spent or ready) and the machine's Hit Points;
  - on the foe, once found, its weak points and its toughness.

  The panel is our own window, never a change to sf2e's sheets, so it adds no touch point beyond the six above. It
  appears only while a Frame-scale fight runs, and goes when it ends.
- **The button and the macro.** A button in SF2E's own style in the title bar of the pilot's character sheet, and a
  macro the module puts on the player's bar, both open the machine's sheet, beside its card: its name, its quirk, its
  crew chief and its logbook.
- **The motor pool.** A small window in SF2E's look lists the machines the Directorate will issue now, each with its
  numbers for this pilot, and a button to take one. Changing is between fights (step 4).

**For you, one GM macro:** put anybody in or out, refit every machine to its pilot, repair or wreck one, and hand
one out or take it back.

**The exceptions, carved out and kept few:**

1. **The numbers,** written in by the module from the pilot (above). The module keeps the damage a machine has taken
   when it writes them, so a dent survives climbing out and in (step 8).
2. **Toughness** on the big foes is sf2e's own resistance rule, with an exception that its rules already allow:
   resistance to all damage except from Frame-scale and vehicle weapons, and half of it against vehicle weapons. The
   module adds only two weapon traits, to mark those weapons.
3. **Hardness,** as resistance to all damage. It is the same as hardness in nearly every hit, and differs only when
   one hit mixes two kinds of damage.
4. **Wrecked, not dying:** at 0 Hit Points a machine is wrecked, and its pilot is thrown clear (D148).
5. **The scale, shown and not changed** (D180, replacing my 30-foot square of 22 November). A Frame-scale scene keeps
   sf2e's own 5 feet a square, since sf2e reads the scene's grid distance as feet: two tokens are adjacent when their
   distance equals it, so a scene set to "10 m" would break reach and range. Every number sf2e uses is its own; only
   what is shown changes, at two metres a foot, in four places: Foundry's ruler and the distance shown when a token is
   dragged; the Frame-scale panel; the machine's sheet, whose distances a render hook on machine actors relabels (the
   one new touch point here, held by a contract test); and the words we write ourselves, for the machines' tools,
   tricks, feats and munitions. The pilots' own sheets keep feet. Machines are Medium, one square each, and a person
   on foot is Medium too, holding a square of street, as a crowd does (step 3). The on-foot penalty is an effect of
   sf2e's own. To be proved in the playtest rig.
6. **The button** hooks into sf2e's character sheet. sf2e still builds its sheets on Foundry's older window framework,
   which Foundry means to remove in version 16; when sf2e moves to the new one, the button must move with it.

**So that an update cannot break it unseen:** every place where the module touches sf2e is on one list, and each is
held by a contract test against the local sf2e code (`design/testing-strategy.md`). The day an sf2e update moves one,
the tests fail and name it. That is as close to "won't break" as a module built on someone else's system can come.

Who builds it is the Boss Agent's to settle. A Frame-scale fight's scene is still a crop of the city map, cut by the
Atlas (step 3).

---

## Step 7 · Growth to level 6 (22 November)

- **A refit at every level mark:** one new tool, or a tool improved (a new role action), from the machine's own list.
  Chapter 3 is called Retrofit, so the story is already set up for it.
- **The weapon keeps pace** with its pilot's grade (commercial, then tactical at 2, advanced at 4). A machine's
  Strike is its pilot's own weapon, bought with promotion as the core step and fitted by the shop overnight.
  Promotion pays for nothing else on a machine: the machine keeps pace at the Directorate's cost (Rule · Promotion,
  and `references/GM-CORE.md`, direction 13, as ruled).
- **The quartermaster** can make a tool of a player's own design (D149).
- **Vehicles** take the refit like every machine. They are swapped at a level mark, as a Frame is changed (below),
  and the vehicles are many, so one is nearly always free. (Corrected 25 November: this line said that vehicles were
  improved with promotion, freely, which the money ruling has since replaced.)
- **A Frame can be changed too, at a level mark** (ruled 25 November, bi-a67.36.18). It goes through Brack and the
  fitter's plate, as a vehicle does, and only to a Frame that is free: one still on the row, one a wreck has freed,
  or one two recruits trade because both want it. Section Nine stays last, so nobody gets a Frame that another
  section holds.
  - **It costs nothing in power or money.** A machine's numbers come from its pilot (steps 5 and 6), so the module
    writes the new Frame's numbers in when they climb in. A machine is one of the story's assets, which cost no
    credits (GM Core pg. 59). The price is Brack's time, as a wreck's is.
  - **The refits move as a count, not as tools.** A pilot who has had a certain number of refits takes the same
    number from the new Frame's own list, each at the level it was earned. This is Player Core's retraining (pg.
    433): a choice can be made again only as it could have been made then. A part made to their own request moves
    with them if it fits the new Frame. If it doesn't, it is remade as its nearest version at the same mark.
  - **It takes the days of the refit,** as retraining takes about a week with a teacher (Player Core pg. 433). It is
    done at the mark, never in the middle of a level, unless a Frame is wrecked beyond the shop's mending.
  - **Between a Frame and a vehicle,** either way, the Frame's terms apply.
  - **A made recruit's machine is their seat for the whole of Book One** (Rule · A made recruit). That stands.
  - Nothing here waits on her taste: it lets the table follow what the players lean into.
- **Gen Two machines** come with the story, later.

**What only this adventure has** (your note of 24 November, D180). Unique feats, unique equipment, and unique
munitions that play like spells; and the parts for Frames and vehicles, which are not in the official compendium.
How they are made, so that they stay inside SF2E's rules (◇, mine):

- **Feats** are sf2e's own feat items, uncommon, open only to this adventure's characters, chosen at the levels SF2E
  already gives feats, from a short list that grows with the story. The first is the one you named: *Commandeer*, a
  skill feat for Diplomacy or Intimidation ("I need to commandeer this tram for official state business"). ◇ Two
  actions, at a civilian vehicle in sight and its driver: a check against the driver's Will DC. On a critical success
  the driver stays and helps; on a success the vehicle is yours for the fight, with its own Speed and no trick (a tram
  keeps to its rails); on a failure they refuse; on a critical failure they refuse, and the city's count marks it
  against you (D179).
- **Equipment** is sf2e's own items, reskinned or made new by me at the quartermaster's (D149), "balanced and fair".
- **Munitions** play like spells but are never spells, because a spell needs a tradition and slots that sf2e would
  have to be bent to give a machine. ◇ They are consumables, as SF2E's grenades already are: a few loaded into a
  Frame's tool or a vehicle's mount before a fight, each with its actions, its area, its save and its damage, and a
  stronger version at higher levels, restocked at the hangar.
- **Machine parts, asked for at level-up.** Your process: a player describes what they would like, and "when they
  level up they'll get it or some version of it that feels like a gameplay safe fun compromise". ◇ Since a player
  cannot write to me themselves, a button in the motor pool window, *Ask for a part*, files their request as a note
  for you, and I turn each into a tool, a refit or a munition at their next level mark, with its numbers tested
  against step 2's. A request I cannot give as asked comes back as its nearest safe version, with the reason.

---

## Step 8 · A worked fight: First Contact (22 November)

Episode Two's first machine scene. Three things stand up out of the water, each heading somewhere: Mackerel comes up
the range beach at its crews, Bream closes on the ferry full of passengers, and Eel crosses the channel for the
crowded waterfront. The six are at level 2, and the nearest real fighting machine is forty minutes away.

The live-fire exercise just before it, The Range, is the first time the six pick a vehicle or a Frame (your ruling of
23 November, D156), so First Contact is their first real fight in what they chose, and their chance to save the day.
Where the Duty Lance is then is already covered in `DEPTH.md`: its readiness follows the count, the count reads
nought, so it stands down, though one of its pilots stands his machine at the range anyway. The Plot Agent confirmed
it on 23 November, in three places (the Canteen's note, First Contact, and the world's answer, where the whole city
asks where the Lance was), and prefers it to an exercise in the mountains, because its cause is the story's own
secret: the bells cannot sense what the makers made, so the first blind day is the Lance's day off. Your second
standby team is already there: Section Four, on the range in machines with empty guns, since second-years draw no
rounds for a demonstration. For the Canteen's and First Contact's own passes, the Plot Agent will strengthen three
small things, to go in C70's closing line: (a) why a nought means a day off (since the Council's review after the
nineteen bells, the budget is cut, and the Lance keeps its readiness only when the count asks for it); (b) what the
forty minutes are (the recall goes out by telephone and wireless, and the slowest pilot is forty minutes coming back
over the causeway; the Young One is the one Lance pilot already on the island, at the range on foot, his machine in
the Lance's hangar); (c) why forty minutes, when a count of three means an hour's notice (the pilots ran).

**Your idea of 23 November: the mad pilot at the Range (D169).** On the third morning the six take the machines they
chose in Hangar Two out for the first time, at the Range, and First Contact follows within the hour. The Test Pilot
tears past at a dead run, and you saw in it "a skill test to see if they get damage on their new vehicles / frame on
their very first outing": "It's not their fault if a mad pilot does it but people might still point and laugh", and
the six go into their first Frame-scale fight a little damaged. Weighed here in the rules (◇, mine), with what the
Plot Agent says the story needs; the Range's own mechanics pass sets it in its card:

- **The near miss is a Piloting check** for every recruit in a machine, standard for level 2 (16). Nobody on foot
  rolls. A machine's quirk counts where it touches the move (a crane that leans, a hauler that will not reverse), as
  a risk, never as a thing the machine cannot do. The recruit whose machine the fitter held back is still in the
  hangar when he passes, and makes no check: a small reward for her care.
  - *Critical success:* clean, and it looks deliberate.
  - *Success:* clean, with sand in everything.
  - *Failure:* a dent. The machine loses a tenth of its maximum Hit Points if it is a Frame, or a fifth if it is a
    vehicle, rounded down. It is a scrape, not a blow, so hardness does not apply. The watchers point and laugh.
  - *Critical failure:* twice that, and the laughing is louder.

  It can never wreck a machine, the helicopter included, and every machine is left fit to fight. Nor is it a machine
  failing on the range, which the scene's own guard forbids. The laughing is a step against them with whoever is
  watching (the crews' bets, and Section Four's wager, the scene's own landing), and it goes no further: no group in
  the city thinks less of them, because it was not their fault. Whatever the result, Chief Marrow, the crew chief who
  swears, takes their side.
- **The dents carry into First Contact.** It follows straight on, with no ten minutes for SF2E's Repair (below), so
  the six begin their first Frame-scale fight with whatever the near miss cost them, as you meant. The numbers can bear
  it: a tenth off a Frame costs it about one of the twelve rounds it lasts against a thing's blows, and a fifth off a
  vehicle about half a round of its two or three.
- **Repair between fights, for every scene.** A machine regains Hit Points as an SF2E item does, by Repair (Crafting,
  Player Core pg. 196 and 197): ten minutes with a repair toolkit, which at Frame scale is the crew chief's kit or the
  machine shop's. A success restores 5 Hit Points and a critical success 10, more for a pilot who is better than
  trained, and a critical failure does 2d6 damage. At three times its pilot's Hit Points, a Frame mends slowly that
  way. So ◇ a night in the hangar with its crew chief restores all of a machine's Hit Points, as a night's rest
  restores a recruit's, and Repair in the field is for patching between fights on the same day. Quick Repair, a skill
  feat, makes it a minute. A vehicle's Supply trick (step 4) is the patch in the middle of a fight.

**Built as the GM Core study proposed** (three things one level below the party), a Frame and a vehicle kill a thing
in about one round, and a thing's blows can barely scratch a Frame: it would take fifty-six rounds to wreck one. That
is no fight at all.

**◇ Built one level above the party** (three things of level 3, 180 XP of foes: severe for six), with GM Core's
moderate Hit Points:

- a Frame and a vehicle take about four rounds to kill one (three with a spotter), and two recruits on foot ten;
- a thing's blows wreck a vehicle in two or three rounds and a recruit on foot in two, but a Frame lasts twelve.

So if the six split, two to a thing, nobody can kill their thing before it reaches the ferry or the crowd. The fight
is won by the tools and the speed: a vehicle reaches the ferry first, and a Frame's grab steadies it; the lamps and
the whistle lead Eel away from the waterfront; a Runner takes the range crews off the beach. Or it is won by
restraint, if the six see that the things are going somewhere and not coming at them. That is the scene Book One
already writes, now with numbers under it.

---

## For our talk

What I would most like your feel on, in the order I think matters:

1. **The second character.** Answered on 23 November (D158): a full second sheet, a statblock its pilot moves into
   and out of (step 6). And on 24 November (D175): the crew chiefs are your people, not the players' (step 4).
2. **The boiler.** Answered on 24 November (D176): kept, tuned so that three pushes in a row reach redline (step 4).
3. **Vehicles as support.** Decided on 24 November (D177, left to me): support stays the heart, and each vehicle
   gets one big moment a fight (step 4).
4. **The brave fool on foot.** Answered on 24 November (D178): kept (step 4).
5. **The city watching.** Answered on 24 November (D179): counted, one step at most (step 4).
6. **The scale.** Answered on 24 November (D180): a reskin. SF2E's real numbers stay underneath, shown at two metres
   a foot and about half a minute a round; somebody on foot moves at half a Frame's pace; and the adventure has its
   own feats, gear, munitions and parts (steps 3, 6 and 7).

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

*All eight are drafted (22 November). The last part of this document, For our talk, lists what I most want your feel
on, because a draft is only worth having if it is fun.*

1. **What we start from.** Done, above.
2. **The damage model, in raw numbers** (done on 22 November, in three parts: the six on foot, the vehicles' and
   Frames' weapons, and the foes against the machines). A script works out SF2E's own damage by level (the six's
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
