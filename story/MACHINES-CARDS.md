# The machines in Foundry: the cards

Drafted by the Paizo Rules and Mechanics Agent on 24 November 2026, at Ingram's "Yes, write them", for the Boss to
file under bi-a67.36. The design is `FRAME-SCALE.md` (D151, D158, D175 to D180); the rules for building it are
`design/foundry-module-design.md` and `design/testing-strategy.md` (pure logic in `scripts/core/`, a thin Foundry
layer, contract tests against the local sf2e and Foundry trees). The Paizo Rules and Mechanics Agent builds them, as
well as ruling on them: Ingram's word of 26 November, "Give it to the Rules Agent" (bi-a67.36.19).

Each card names what it does, the places it touches sf2e or Foundry, the test that holds it, and what it waits on.
**Every sf2e touch point is on one list** (card 1 starts it, in the module's README), and each has a Tier 3 contract
test, so that an sf2e update that moves one fails a test by name (D158: "won't break when we update the gamesystem").

The order is the order to build in. Cards 1 to 7 are the machine itself; 8 to 11 the fight; 12 to 14 what the table
sees and chooses; 15 to 17 the content and the proof.

---

## The epic (bi-a67.36, retitled)

**The machines in Foundry (D151, D158, D175 to D180), before Episode Two's Hangar Two.** Each player's Frame or
vehicle is a full second sheet, an sf2e creature filled in from its pilot, that they climb into and out of during
play; Frame-scale fights run on vanilla SF2E with a few carved-out exceptions and a fun layer bolted on (the boiler,
tools, tricks, weak points, the brave fool, the city count), shown at Frame scale over sf2e's real numbers (D180).
Done when First Contact (card 17) plays through in the playtest rig with six machines, and the touch-point list is
all under contract tests. Blocks bi-a67.49 (Hangar Two).

---

## 1 · The machine's data: one file per machine, and the touch-point list

- **Does:** `data/machines/<id>.json` with a `$schema`, one per Frame and vehicle: kind, name, quirk, last crew, fault,
  tools (each with its role action), weapon, trick, big moment, Speed in SF2E feet (D180), carries, crew chief (a
  person id), logbook. `null` where not decided. Starts the module README's list of sf2e touch points.
- **Touches:** nothing in sf2e.
- **Test:** Tier 2: every file validates; ids are unique; every crew chief and tool id resolves; every Speed is a
  whole multiple of 5 feet.
- **Waits on:** the catalogue (card 15) for the contents; the schema can come first.

## 2 · The recipe: a machine's numbers from its pilot (D158)

- **Does:** a pure function in `scripts/core/machines/recipe.mjs`: pilot statistics + machine file → the sf2e npc
  data to write, by FRAME-SCALE.md step 6's table (level, HP three times the pilot's or equal, AC +2 or +4, saves
  shifted, Perception, skills with Piloting for Athletics, Strikes at the pilot's attack bonus, Speed). It keeps the
  damage already taken, so a dent survives climbing out and in (carve-out 1).
- **Touches (sf2e):** the npc data model's paths for HP, AC, saves, Perception, skills, Strikes, speeds and IWR.
- **Test:** Tier 1: every row of step 6's table, at levels 1 to 6, a damaged machine refitted keeps its damage, the
  helicopter's half HP. Tier 3: each path exists in the local sf2e npc template, and a recipe's output passes sf2e's
  own data validation.

## 3 · The machine actor, owned by its player

- **Does:** creates or refreshes one sf2e npc-type actor per machine in use, owned by its player, flagged as a
  machine; writes the recipe's numbers through the Document API at boarding and at every milestone (Safety section
  of the module design). Hardness as resistance 5 to all damage (carve-out 3).
- **Touches (sf2e):** the npc actor type; IWR resistances.
- **Test:** Tier 4 against a mocked adapter: create, refresh, never touch an actor that is not ours. Tier 5 in the
  rig: the sheet looks right (the NPC Agent's lesson: a passing check once hid an immunities line that read `undefined`).

## 4 · Wrecked, not dying (D148)

- **Does:** at 0 HP a machine is wrecked: it takes no dying or dead state, its pilot is thrown clear beside it, hurt
  (the amount in step 4), and the machine is out of the fight until repaired. The GM may undo it.
- **Touches (sf2e and Foundry):** how sf2e and Foundry mark an npc at 0 HP (defeated status, the combat tracker); to
  be read in the source before building, and the finding written into `design/foundry-technical-reference.md`.
- **Test:** Tier 1 for the rule; Tier 3 for the status ids it relies on; Tier 4 for the pilot's placement.

## 5 · Toughness and the two weapon traits

- **Does:** registers two weapon traits of our own (Frame-scale, vehicle-scale) and writes the big foes' toughness as
  sf2e resistance to all damage, with exceptions: none against Frame-scale weapons, half against vehicle-scale
  (carve-out 2). The toughness by level is step 2's (5 a damage die of the six's grade).
- **Touches (sf2e):** `CONFIG.PF2E.weaponTraits` (and the npc attack traits), the IWR exception field
  (`{definition, label}`).
- **Test:** Tier 1: step 2's numbers through `tools/frame-scale.mjs`. Tier 3: the trait tables and the exception
  field exist with those shapes; a resistance with our exception applies as expected in sf2e's own damage code.
- **Waits on:** the NPC Agent, for the foes' statblocks that carry it.

## 6 · Climbing in and out, and the turn order

- **Does:** climbing in takes the pilot's token off the map and puts the machine's in its square, and in the pilot's
  place in the combat tracker (same initiative); climbing out puts the pilot back beside it. Between fights only for
  changing machines (step 4); in a fight, climbing out is an action.
- **Touches (Foundry, not sf2e):** Token and Combatant documents.
- **Test:** Tier 1 for where the pilot lands; Tier 4 for the token and combatant swap, both ways, and with a wreck.

## 7 · The Frame-scale display layer (D180)

- **Does:** on a scene flagged Frame-scale, shows SF2E's feet as metres at two metres a foot, and nowhere changes
  the numbers: Foundry's ruler and the distance shown while dragging a token; the machine's sheet, whose distances a
  render hook relabels on machine actors only; the panel (card 12). Applies the on-foot effect: a 10-foot status
  penalty to all Speeds (to no less than 5) on every creature that is not in a machine, removed when they board.
  The scene's grid stays 5 feet a square, because sf2e reads the grid distance as feet (adjacency is
  `distanceTo == canvas.grid.distance`).
- **Touches:** Foundry's ruler label; sf2e's npc sheet markup (render hook, the one new sf2e touch point); sf2e's
  `all-speeds` selector for the penalty.
- **Test:** Tier 1: the conversion, rounding, "5 feet" to "10 m". Tier 3: the sheet still writes distances in the
  form the hook rewrites; the selector name exists. Tier 2: every Frame-scale scene has a 5-foot grid. Tier 5: a
  thrown weapon at 10 feet still takes no range penalty, and shows 20 m.

## 8 · The boiler (D176)

- **Does:** an sf2e effect on each Frame with a counter badge, 0 to 6 heat; Push (an extra action, a longer Stride or
  a bigger hit) adds 2; a turn without a push sheds 1; the Whistle (an action) sheds 3; at redline the Frame is
  slowed until it vents, or its pilot holds it with a Crafting check, and a critical failure wrecks it (card 4).
  Vehicles have none.
- **Touches (sf2e):** effect items with counter badges; the slowed condition; turn-end hooks in the encounter.
- **Test:** Tier 1: the heat rules, three pushes in a row reach redline, a push every other turn lasts five rounds.
  Tier 3: the counter badge shape. Tier 4: heat changes at turn end.

## 9 · Tools, tricks and the big moment (D177)

- **Does:** each Frame tool is an sf2e action item with its role action (two actions, as GM Core's starship roles);
  each vehicle's trick is one; the big moment (once a fight: a hit that ignores toughness, or the trick doubled) is a
  once-a-fight action whose use resets when a combat starts.
- **Touches (sf2e):** action items, self-applied effects, roll options for "ignores toughness".
- **Test:** Tier 1: once a fight means once; the doubled tricks. Tier 3: action items with these fields load.

## 10 · Weak points, the crew chief's Aid, the brave fool (D175, D178)

- **Does:** a found weak point is an effect on the foe the whole side can see (off-guard to one attack, or the
  toughness off it). The crew chief's Aid is a once-a-fight +1 circumstance bonus to one check or save of their
  pilot's, with no roll. The brave fool is a once-a-fight daring act on foot (climb it, plant a charge, lure it), as
  step 4 has it.
- **Touches (sf2e):** effects and circumstance bonuses; the Aid reaction's own shape.
- **Test:** Tier 1 for each once-a-fight rule and the bonus; Tier 3 for the effect fields.

## 11 · The city count (D179)

- **Does:** counts, in the fight, every roof a Frame wades through, tram thrown and building brought down (the GM's
  button, or the panel's), and at the fight's end moves the named group's standing by at most one step. Which group
  is in the fight's card.
- **Touches:** our own standing records only.
- **Test:** Tier 1: the step is never more than one; Tier 4: the end of a fight writes it once.

## 12 · The Frame-scale panel (D177; already bi-a67.36.1)

- **Add to its card:** distances in metres (D180); the city count (card 11); the brave fool's once-a-fight; the
  boiler's Push and Whistle (card 8); the big moment (card 9); the crew chief's Aid (card 10); a found weak point.
  Our own window, so no sf2e touch point.

## 13 · The sheet button, the macro and the GM macro (D158)

- **Does:** an SF2E-styled button in the title bar of the pilot's character sheet, and a macro on the player's bar,
  that open the machine's sheet beside its card (name, quirk, crew chief, logbook). One GM macro: put anybody in or
  out, refit every machine, repair or wreck one, hand one out or take it back.
- **Touches (sf2e):** the character sheet's header-button hook (AppV1, `get<ClassName>HeaderButtons`; Foundry
  removes AppV1 in v16, so the contract test names the class); `User.assignHotbarMacro`.
- **Test:** Tier 3: the sheet class name and its AppV1 base; Tier 4: the macro's actions.

## 14 · The motor pool, and Ask for a part (D158, D180)

- **Does:** a small window in SF2E's look that lists the machines the Directorate will issue now, each with its
  numbers for this pilot (the recipe), and a button to take one, between fights. Its *Ask for a part* button files
  the player's request as a note for Ingram (and the Rules Agent), to be answered at their next level mark.
- **Touches:** our own window and notes only.
- **Test:** Tier 1: who may take what, and when; Tier 4: a request is filed once, with who and when.

## 15 · The catalogue, written as data (Rules Agent, with the Plot Agent)

- **Does:** the leftovers catalogue of step 5 (eight to ten machines on offer, each with a name, a fault, a last
  crew, a quirk, its tools or trick, and its Speed in feet), as card 1's files. The story side (who left which) is
  the Plot Agent's.
- **Test:** card 1's.

## 16 · The adventure's own feats, equipment and munitions (D180; Rules Agent)

- **Does:** a compendium of our own: uncommon feats open to this adventure's characters (the first, Commandeer),
  equipment, and munitions as consumables (actions, area, save, damage, a stronger version at higher levels), each
  in sf2e's own item shapes, so sf2e rolls and applies them.
- **Touches (sf2e):** the feat, equipment and consumable item models.
- **Test:** Tier 2: every item validates against sf2e's data model; Tier 3: the traits and fields they use exist.
- **And:** re-run step 2's numbers with boiler pushes counted, and with the munitions, before they go in
  (`story/tools/frame-scale.mjs` and its tests; the Rules Agent's).

## 17 · The proof: First Contact in the playtest rig (QA)

- **Does:** the worked fight of step 8, played in the rig on a Frame-scale crop (the Combat / Encounter Map Agent's,
  built by D180: 5 feet a square, 25 to 40 squares, the painting scaled ten times) with six machines: boarding, the
  boiler to redline, a wreck and its pilot thrown clear, a vehicle's big moment, a weak point found, the brave fool,
  the city count, and the panel on every player's screen.
- **Waits on:** cards 1 to 14, the crop, and the foes' statblocks (NPC Agent).
