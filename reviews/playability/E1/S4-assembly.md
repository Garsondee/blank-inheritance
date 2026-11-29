# Assembly (B1.C1.E1.S4): the playability pass

*By the Paizo Rules and Mechanics Agent, 29 November 2026. Level 1, six players; GM Core's DCs by level (pg. 52).
◇ marks something invented for play.*

## Where it stands

**Already the most playable scene of the first morning.** Thirty minutes of speeches, broken five times, each break a
check with four results and a landing: the crests (Society, Religion or Perception), Mitsu's dare (Performance,
Deception or Thievery), the radio check (Society or Diplomacy), Brack's catch (Reflex), and the read of the room (Sense
Motive). Each player also chooses a face to watch. Little is missing, so this pass only tightens it and opens the two
doors it leaves shut.

## The checks it has, checked against the rules

- **B2, Mitsu's dare, is right as written.** Vetch is "watching the rows with his little book", which is Seeking,
  and his sheet gives +15 to Sense Motive, Seek or Search (`data/npcs/vetch.json`): a Perception DC of 25. The dare's
  critical success, the one result that Vetch does not see, is 25 against its DC 15. So the card's wording already
  holds the rule exactly. Keep it.
- **B4, Brack's catch:** Reflex against standard 15 is right for a thing thrown without warning: GM Core's rule for
  a check with no action of its own is the most appropriate statistic, at the DC for the party's level (pg. 15). Add
  the way it can go, already in the prose, as a roll: **throwing it back** is Athletics, standard (15), and a success
  lands it in her hand. Brack grins: that recruit is a name to her, as the critical success is.
- **B5, the read of the room:** Sense Motive against standard 15 is a fair simple DC, since the two officers are not
  trying to deceive anybody: they are only failing to hide a feeling (GM Core pg. 53, simple DCs for a task with no
  level).

## The two doors it leaves shut

### 1. The face each player watches pays a fact, by Recall Knowledge

Each player chooses a face, and the landing is that the person knows them from today. **Add one Recall Knowledge on
that face**, so the choice gives the player something to hold at once. Each fact is already the gallery entry's own
*Known by*, so nothing is new and nothing secret leaks.
- **The doctor:** Medicine or Society, easy (13): head of Medical, plain-spoken, does everything left-handed.
- **Brack:** Crafting or Society, easy (13): the machine shop, Whale Night's nineteen burst guns, the plate.
- **Wren:** Society, easy (13): the voice on the net, who calls herself Wren.
- **Vetch:** Society, easy (13): a section officer of long standing, who knows every form on the island.
- **The fitter:** Crafting or Society, easy (13): the Certifying Fitter, whose plate is on every machine.
- **The elf** ◇: Society, hard (17): the island's administrator, who keeps its books and never speaks at assemblies.
  Nothing more: who he is (a founder, S-founders) stays kept, and a critical failure gives the false lead that he is
  the Council's auditor from Absalom.
- **Book line:** `check: Society DC 13` (each face's own ways), rolled once, by whoever watches that face.
- **Landing:** the face's landing as it is, and the fact the player now has.

### 2. A recruit speaks to the fitter or the elf

The prose lets a recruit walk over to the fitter's crate or speak to the elf, and both go into Vetch's book. **Give
the walk a roll that can keep a recruit out of the book**: Stealth to Sneak along the wall while the hall watches the
lectern, against Vetch's Perception DC (22; 25 while he Seeks, as above) (Player Core pg. 207). A success, and the
recruit reaches the crate unwritten. Her answer is the same either way (*Back to your row. Your left boot is laced for a
parade*), so the roll only decides the book. It is Mitsu's dare in another form, and Mitsu sees it either way. The
roll is hard on purpose: Vetch is the one person in the hall whose job is to see it, and a 25 is a natural
twenty's or a sneak's.
- **Book line:** `check: Stealth DC 25, blind`.

## Aid, Follow the Expert, and Hero Points

- **The radio check takes Aid** (Player Core pg. 408): the recruit beside the handset whispers the net's words. The
  helper rolls Society against 15 first; a success gives the speaker +1 (a critical success +2).
- **Hero Point swap, by negotiation:** a player may spend one to have **their face look back at them** ◇: the person
  they chose to watch catches their eye across the hall, and nods. That person's first word to them, whenever it
  comes, is one step warmer. It is something added to the scene that aids them.

## Against Paizo

*Measured against `story/references/KINGMAKER.md` and `story/references/SF2E-ADVENTURE-COMPARISON.md`, at her word of 29 November: "if you want to know what it SHOULD look like be sure to look at the Kingmaker and Murder in Metal City reference documents."*

- **The pattern:** *Getting on the Case* (`story/references/SF2E-ADVENTURE-COMPARISON.md` scene 5), the hinge with the authorities: the players' likely questions answered in character, each pointing onward, and an official's refusal as a door. Takamine's one question is that exactly, and B5 reads the refusal.
- **Where it now matches:** eight written checks (the five breaks, the face, the sneak, the throw back), more than any scene of Murder in Metal City's first chapter; every player gets a moment, as its opening asks.
- **Density:** Assembly was already at Paizo's density. The pass only makes the choice of face pay at once, the study's "does the scene give the players a means that a later scene asks for".

## What was invented (◇)

- The elf's cover fact: "the island's administrator, who keeps its books"; the false lead that he is the Council's
  auditor.
- Sneaking to the fitter's crate as a roll against Vetch.
- The face that looks back, as a Hero Point swap.

## Sources

Player Core pg. 193 (Athletics), 206 to 207 (Stealth, Sneak), 405 (Hero Points), 408 (Aid), 409 (Sense Motive); GM Core pg. 15,
52, 53; the gallery entries of Doctor Mordant, Hulda Brack, Wren, Section Officer Vetch and Evangeline Bright; the
profile of Rupiah (the elf at the end of the platform); `data/npcs/vetch.json`.
