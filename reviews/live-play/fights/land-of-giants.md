# Land of Giants
Updated: 28 November 2026, by the Watcher Live Play Agent (the planning pass, C10, on Opus).
Source: the scene, actors and PCs in her world, read as The Watcher, read-only, 28 November (scene not viewed: read
from `game.scenes.getName("Land of Giants")`). Rules cited by page; nothing recalled.
Cross-checked against the local sf2e compendium (gamesystems/sf2e/packs, starfinder-society-bestiary: Drillworm
46JDWaJs5nhrQHuO, Nodocite Gunner ZsuOvgpjK3QnY076, Reality-Warped Khefak wTNA31V4cZNUu78t): level, HP, AC, saves and
Perception all match her world; no elite or weak adjustment. Read the compendium first next time (the Boss's rule).

## The map
- 2520 x 3780 px, 140 px squares of 5 ft, padding 0.25: the playable squares are **c5-c22, r7-r33** (canvas
  coordinates, as `W.sq` and `W.board` print them). Map art czepeku-03-land-of-giants: a dirt trail through a giant's
  footprint, grass, trees on both sides, a broken cart to the east.
- **Walls.** Only the map's border blocks movement (4 walls). The other 77 are *limited* sight walls (sight 10, move 0):
  the tree lines. Anyone may walk into the trees; sight passes one limited wall but not two, so a creature just inside a
  tree line is still seen from the trail, and one deeper, behind two lines, is not. No doors. Tree lines: the west one
  zigzags down c5-c8 from r7 to r34; the east one runs from c14r7 diagonally to c23r23; another closes the south-east
  corner from c17r34 to c23r25.
- **Start.** Khefak c15r15, Gunner c17r16, Drillworm c11r17; Dae c14r24, Chk Chk c16r25, Iseph c18r24. About 40-50 ft
  between the groups, open trail between.
- All six tokens were disposition Hostile and all actors alliance "opposition" in the first test: tell sides by actor
  type, and judge flanking by hand (sf2e's own reads alliance).

## The enemies
- **Nodocite Gunner** (lvl 3, construct robot tech, Medium): HP 40, AC 19, F+9 R+11 W+7, Perception +9, darkvision.
  Land 25, fly 20. Acrobatics +9, Athletics +7, Computers +6.
  Immune bleed, death effects, disease, doomed, drained, fatigued, healing, **nonlethal attacks**, paralyzed, poison,
  sickened, spirit, unconscious, vitality, void. Weak electricity 5.
  - Clamp +10 melee, 1d6+4 bludgeoning.
  - Reality Ripper +12, range increment 40, 1d8+2 acid, deadly d10, reload 1, magical; modular (acid and razing, or void
    and concussive: keep acid).
  - Assess Target (1 action): a target within 200 ft; until the end of its turn, +1d8 damage with the ripper against it
    and range increment 80 ft.
  - Reality Cage (2 actions, concentrate, manipulate; once per hour): one Medium or smaller creature within 60 ft, DC 20
    Reflex. Crit success: nothing. Success: off-guard 1 round. Failure: caged 1d4 rounds. Crit failure: caged 1 minute.
    Caged: immobilized (Escape DC 20); the cage has AC 10, Hardness 5, HP 10 (BT 5), and gives lesser cover.
  - Warpwave (reaction, once per 10 minutes): when targeted by an attack, +2 AC against it.
  - Networked Nodocite (passive): talks to other nodocites within 200 ft.
- **Reality-Warped Khefak** (lvl 2, Medium): HP 28, AC 16, F+11 R+7 W+5, Perception +9, darkvision, tremorsense
  (imprecise) 30. Land 25, burrow 10, climb 20. Athletics +8, Stealth +7, Survival +7. Resist acid 5, poison 5.
  - Giant Claw +11 melee, 1d8+5 slashing, **Grab**. Mandibles +11 melee, 1d6+5 piercing.
  - Grab (1 action, from the glossary): after a successful Strike that lists Grab, it attempts to Grapple with that
    limb; the attempt neither applies nor counts toward the MAP. Or it extends a grab it already holds to the end of
    its next turn.
  - Tail Blast (2 actions, acid, primal): 3d6 acid, 60-ft line, DC 18 basic Reflex; then not again for 1d4 rounds.
  - Gnaw Scrap (exploration): eats scrap. A sign of its nature, not a combat action.
- **Drillworm** (lvl -1, animal, Medium): HP 9, AC 14, F+8 R+4 W+2, Perception +4, **tremorsense (precise) 90**,
  immune visual (it has no eyes: it can't be fooled by sight, nor see a flier). Land 25, burrow 40. Athletics +5,
  Stealth +4.
  - Mouth +6 melee, 1d4+2 piercing. Spitting Teeth +6, range 40, agile (MAP -4/-8), 1d4 piercing.
  - Burrow (1 action): 40 ft through the ground.
  - Bursting Rubble (2 actions): burrows up to its **land Speed, 25 ft** (ruling 2 below), and surfaces; every creature
    adjacent when it ends makes a DC 13 Reflex save or is knocked prone. So in one turn: Burrow 40 ft, then Bursting
    Rubble 25 ft more (65 ft in all). The first test's 35 ft Bursting Rubble was 10 ft too far.

## The PCs (hers to play; what the enemies must reckon with)
- **Dae** (lvl 3 Pahtra Solarian): HP 41, AC 19, F+8 R+9 W+7, Speed 30. Unarmed +9 (agile, finesse, nonlethal), Solar
  Flare +7, range 15. Stellar Rush (2), Shattering Impact (2), Attune (1). **Nimbus Surge** (reaction): a creature in
  Dae's reach that uses a move or manipulate action, makes a ranged attack, or leaves a square during a move action
  takes a melee Strike, outside the MAP. Competitive Spirit (reaction, skills). 4 medpatches.
- **Chk Chk** (lvl 1 Shirren Mystic): HP 18, AC 17, F+5 R+5 W+9, Speed 25. Unarmed +5. Spells: Heal, Grim Tendrils,
  Shadow Snap, Motivating Ringtone; cantrips Eldritch Lance, Void Warp, Guidance, Detect Magic, Figment. Transfer
  Vitality, Rebellious Defiance. The party's healer.
- **Iseph** (lvl 1 Android Operative): HP 18, AC 18, F+5 R+9 W+7, Speed 25. Semi-auto pistol +9, range 60. Aim,
  Mobile Aim. One medpatch.

## The rules this fight turns on
- **Step** (Player Core pg. 410): 5 ft; doesn't trigger reactions such as Nimbus Surge. Any enemy next to Dae that wants
  to leave **Steps** first, or accepts the Strike.
- **Nimbus Surge** triggers on ranged attacks and manipulate actions in Dae's reach: the Gunner never fires, reloads or
  casts Reality Cage while adjacent to Dae; the Drillworm never spits while adjacent to Dae.
- **Nonlethal against a construct** (Player Core pg. 400): the Gunner takes no damage from a nonlethal attack; a PC can
  take a penalty to remove the trait from a fist (its size: look it up in
  reference/srd/player-core/349-damage-rolls.json if it comes up). Say it plainly when it happens: "the blow rings off its plating, no damage."
- **Prone** (Bursting Rubble): off-guard, and standing costs an action. **Grabbed**: off-guard and immobilized.

## Their minds
- **Nodocite Gunner.** A machine soldier, patient and exact. It wants range: 40-60 ft from whoever is nearest. It
  marks whoever hurt it last, or else whoever is shooting (Iseph), and never wastes Assess Target on a target it can't
  shoot this turn. It fears Dae's melee. It does not flee; at 10 HP or less it falls back toward the north edge, firing.
  No speech: chirps, the whine of the ripper charging, a flat synthetic "TARGET ACQUIRED" is the most it says.
- **Reality-Warped Khefak.** A scrap-eating beast warped by stray magic, hungry and territorial. It wants the closest
  soft thing, and it likes to hold its prey (Grab). It fears fire and being outnumbered when hurt: below 8 HP it climbs
  into the east trees and away. Clicks, hisses, the crackle of its tail.
- **Drillworm.** An animal ambusher that hunts by tremor. It goes for whoever **moved** on the ground (it senses
  nothing else: ruling 1), best where others moved near them too (more creatures to knock down). It flees (burrows
  away) at 3 HP or less. Grinding, the rumble of earth.

## The opening plan (round 1)
- **Drillworm:** it senses only PCs who moved (ruling 1), so in round 1, before anyone has moved, it may sense nobody:
  then it Burrows 40 ft toward the noise of the fight (the trail between the groups) and waits under the ground.
  Once PCs move: Burrow 40 ft, then Bursting Rubble 25 ft (65 ft in all), surfacing where it touches two PCs who moved
  (Dae and Chk Chk stand two squares apart: c15r24 or c15r25 touches both), else beside the one who moved. With only
  two actions left it can't reach them from the start (c11r17 is 35-50 ft away): it Burrows closer instead.
- **Gunner:** Assess Target on Iseph (the shooter), fire, Reload. If Iseph is out of sight, the same on Chk Chk.
- **Khefak:** Tail Blast along a line that hits two PCs and none of its allies if there is one; otherwise at the PC
  furthest from Dae. Then Stride to close, ending out of Dae's reach.

## Plans B
- **Dae charges the Gunner.** The Gunner Steps away (no Nimbus Surge), then Reality Cage on Dae from beyond Dae's reach
  (DC 20 Reflex against Dae's +9), then Reload or Step. If Dae is already adjacent and it has two actions: Step, Step, Strike.
- **Dae reaches the Khefak.** It claws Dae, Grabs on a hit, and mandibles the grabbed Dae (off-guard). If it must leave,
  it Steps.
- **A PC goes into the trees.** One tree line between: the enemies still see them. Two: the Gunner and Khefak go to
  where they last saw them; the Drillworm feels them only if they moved on the ground (ruling 1), wherever the trees.
- **The PCs stand still.** The Drillworm can't sense a still PC at all: it guesses a square, or Seeks (Perception +4,
  and nothing reaches the surface while it is burrowed). A PC who stood still since its last turn is unnoticed by it.
- **A PC is dying.** No enemy attacks a dying PC while another PC stands. The Khefak may drag a grabbed, unconscious PC
  one square, as an animal would, if no one is near it; it does not maul.
- **Tail Blast is recharging** (see the recharge whisper): the Khefak fights with claw, Grab, mandibles.
- **Two enemies are down.** The last one flees by its nature: the Gunner falls back firing, the Khefak climbs away, the
  Drillworm burrows.

## Never
- Three enemies on the lowest-HP PC while the others stand.
- Tail Blast through the Drillworm or the Gunner.
- The Gunner firing or reloading, or the Drillworm spitting, inside Dae's reach.
- Acting on what a creature can't sense: the Drillworm by sight, the others on a PC behind two tree lines.

## Rulings (Paizo Rules and Mechanics Agent, 28 November; ◇ marks its call where the text is silent)
1. **Tremorsense** (Player Core pg. 425, in reference/srd/player-core/449-perception-and-detection.json): it feels
   vibrations of movement through a solid surface, and works only if the subject is on the same surface and moving
   along (or burrowing through) it. The Drillworm's is **precise, 90 ft** (its statblock; a creature's own entry beats
   Player Core's "usually imprecise"): a moving creature within 90 ft is observed, attacked with no flat check (Player
   Core pg. 424). **Only what moves**: a still creature isn't sensed; a flying or hovering one never is (Hover, Player
   Core pg. 412). Climbing: sensed only on a surface that is one with the ground ◇ (rock, a wall, a rooted tree; not a
   rope or a free-standing structure). On a vehicle: it senses the vehicle's squares, not who rides it ◇. Not through
   water, air or a break between surfaces ◇. Stepping lightly to avoid it is Sneak against its Perception DC (pg. 425).
2. **Bursting Rubble's Speed is its land Speed, 25 ft** (Player Core pg. 412: a Speed with no type named is the land
   Speed). The burrow Speed, 40 ft, is for its plain Burrow action.

## For my helper (not yet in it)
- A `W.step(token, square)`: one square, land Speed only, no reactions (pg. 410).
- A Grab after a successful claw: sf2e's Grapple via `game.pf2e.actions` or the action macro, against the target's
  Fortitude DC, outside the MAP.
- Bursting Rubble's save request goes to every adjacent PC at once.

## During the fight
(Kept up to date: where each creature last sensed each PC; Warpwave used?; Tail Blast ready from round N; Reality
Cage used?)

## After (the first test, round 1 only)
The PCs had no player owners; save requests as inline checks worked; Warpwave is taken on the first attack, without
knowing the roll; Assess Target's extra 1d8 and basic-save halves were applied as plain numbers (no IWR).
