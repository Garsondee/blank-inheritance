# How a scene's mechanics are written, and shown in the reader

*Plot 2.0 · the plan · D139, from C58, taken as recommended (D143, from C60), with D145 · the check's part built on
22 November (`tools/card.mjs`), the reader's part by the Plot Agent · `DEPTH.md` changes only when the mechanics
pass comes (D133)*

---

## What it is for

You want `DEPTH.md`, once it is brought up to a Paizo standard of completeness, to hold everything a scene needs to
be run, in a form that the reader can show you: "so that I can see the full version of scenes with nothing left out,
the DEPTH.md is going to be our master plan for how the adventure will work" (C58).

Today a scene in `DEPTH.md` has its story, its brackets for the GM, and one card, To run it, with its levers, its
landings, what it keeps back (where it has something to), and a time. What it does not have is what Paizo prints,
and what the studies keep finding missing: each check with its skills, its DC and its four results; each person's
attitude, what moves it, and what each step gives; each fight with its foes, its ground and its threat for six;
each chase or other subsystem with its numbers; the clues, and the roads to them; the handouts; and what the scene
pays. This document sets out how to write all of that into `DEPTH.md`, in a small syntax of our own, so that the
reader can draw it as cards, and the check can test it against GM Core's numbers and against the checklist (D134).

## Eight rules

1. **Plain words in the file.** Everything is ordinary Markdown: a lead-in in bold, then a short list, as To run it
   is written now. It reads in any editor and any viewer, with nothing hidden and no code in it.
2. **Two layers in one place.** Each scene keeps its story and its To run it card, and gains a second card after
   them, **The mechanics.** The narrative pass reads the story, and the mechanics pass reads the card (D133). The
   reader can show you the story, the mechanics, or both.
3. **Written once, shown everywhere.** A person's attitude and what moves it, a group's standing, a foe, a rule used
   in many places (the rumours, a haunt's trouble) and a handout are each written once, in a gallery near the head
   of Book One, beside The people of Book One and Standing. A scene names them, and the reader opens the full entry
   wherever they are named. This is Paizo's own split, the scene and the gallery of people, with the one thing a
   printed book cannot do: a scene that never forgets to point to the entry.
4. **Numbers from the rules.** A DC is written as a word (easy, standard, hard, very hard) or as a number. The reader
   and the check turn the word into the number for the scene's level (15 at level 1, 16 at 2, 18 at 3, and so on),
   and test any number written by hand against GM Core's table. A fight's threat is never written by hand: the check
   adds up its foes' XP for six players and names the threat. A chase's points come from the table's size.
5. **Every result, or say why not.** A check gives what each of its four degrees does, or says which degrees change
   nothing, so that no result is left to chance and none is written as filler. (The study found that Paizo writes
   critical results only where they change something; you took this rule as recommended, D143.)
6. **The checklist runs on it.** The questions of the checklist (`PAIZO-CONTENT-COMPLETE.md`) that a machine can
   answer (does every check have its ways, a DC and its results; does everybody the scene names have an entry; is the
   threat counted for six; does each clue have two roads; is every handout listed) become checks in
   `tools/plot.mjs`, and the reader shows, for each scene, what is still missing. The questions that need judgement
   stay with the reading.
7. **Your marks, and your reading, keep working.** The reader finds a mark by its words, so a new card moves none of
   your marks, and you can mark a check or an attitude like any other line. And a change made only to a scene's
   mechanics is shown as a change to its mechanics, so that a story you have read is not flagged as rewritten
   because its numbers came in.
8. **What the ledger keeps is not written twice** (added 22 November, C61). A gallery entry holds what the table
   needs in play, and points at the rest by its id: who a person is, with their names and dates, stays on their card
   (`ledger/cards.md`); what a power wants, fears and would never do, in its voice (`ledger/voices.md`); what is true
   and who holds it, in `ledger/secrets.md`; where a place stands on the map, in `ledger/places.md`. So the check can
   hold the two together (a person whose Knows names a secret must be one of its holders, or learn it by then; every
   name on a card has an entry or a reason), and the narrative pass reads a person's wants in a scene against their
   voice. The same holds for a scene's Foundry content (D145): its picture stays in `ART.md` and its place in
   `ledger/places.md`, both found by the scene's id, and each statblock is the NPC Agent's, so the gallery says only
   where it is.

## The card, piece by piece

The card opens with one line: what kind of scene it is (an arrival, a talk, a search, a chase, a fight, a rest, a
hinge between leads), its level, and the table's size. Then each piece is one item in its list. It opens with a
lead-in in bold that says what kind of piece it is and gives it a name, such as **Check · The old panel.**, and has a
few lines under it, each with a lead-in of its own.

| Lead-in | What it holds | Its first line | The lines under it |
| --- | --- | --- | --- |
| **Check** | one thing the players may try | the skills that may be used, the DC (a word or a number), who may try, and whether it is rolled in the open or in secret | Critical success, Success, Failure, Critical failure; a retry, or a helper, if there is one |
| **Knows** | what a character knows without a roll, because of something chosen earlier | who knows it, and why | |
| **Person** | somebody in this scene | what they want tonight | Opens (each thing the players can do, in order, and what it gives); Tell; Asked (likely questions, answered in their own voice); Force (what a threat, a lie or a theft does) |
| **Fight** | a fight | its foes and hazards, by name, number and level (an elite or weak foe at the level Foundry shows it), and the face among them | Ground; Clock (what changes each round); Lever (the actions, the check, what it does); Wins (what ends it in the players' favour, including any way that is not a blow); Tactics; Breaks (who runs, who gives up, and why); Talk (how it can be talked down, with its numbers); Net (if it goes wrong: who steps in, when, at what cost); Leaves (what is found after, and what prisoners know, in their voice) |
| **Machines** | a scene in the six's machines, run as GM Core's cinematic scene | the machines, and the threats on their routines | Seats (each tool's role action); each machine's sheet, by a pointer to the gallery (the adventure's own system, D151); Wins; Net |
| **Chase**, and GM Core's other subsystems (**Influence**, **Research**, **Infiltration**, **Victory points**) | a subsystem | its points for the table's size, and how it ends | one line for each obstacle or stage, with its ways past |
| **Clue** | something the players can learn | what it is | Roads (each way to it); Points to (where it leads) |
| **Handout** | something put into the players' hands | when, and to whom | What it does (a key, a manual, a mystery) |
| **Want** | a small want somebody has, written as a quest | who asks | Done (what done looks like); Gives (a boon on SF2E's own terms, or a warmer attitude) |
| **Place** | the mechanics of a place keyed room by room; its story is the scene's rooms table (`design/stagecraft/rooms.md` §8.2) | the place, its floors and rooms, and what a round is: *a round is ten minutes*, or *a round is the fire's, about a minute*, naming the Hazard or the Clock that drives it | one line for each room, in the rooms table's order, led by its label (*Nothing to find.* for a room with nothing): Hidden (each hidden thing and hidden way, with what finds it: a DC, a Hazard's or a hider's Stealth DC, or a Knows; *only by a thorough search* where it applies), Investigate (a secret Check of this card), Magic, Environment and Notice (who could notice an intruder, by name; *a crowd* where ten or more stand), each only where there is one |
| **Item** | something the six can take: a find, a gift, a beaten foe's kit, winnings | what it is, how many, its level and its price, as `Two medpatches (commercial), level 1, 30 credits each`; `counted at half` for archaic gear or a lower-level item given as currency | Why here; Found (in plain sight, or a check with its DC and its four results); Taken (by whom, and how: a Give card, a crate, a beaten foe); Later (a scene where it could be useful, if used creatively) |
| **Pays** | what the scene gives that is not already a landing | a level at its milestone, treasure, a boon, a hero point: never XP, since the six level by milestone only (D147) | |

**The gallery** uses the same lead-ins. **Person** there is the whole person: who they are, in a line; Wins and
Loses (what moves their attitude: deeds and words always, since a good speech passes without a roll everywhere in
Book One, and a check as well, with its skill and DC, where a person has one, for a player who would rather roll;
D143); How often; Each step (what friendly and helpful give, and what unfriendly and hostile cost); Known by (the
skills that learn about them); Knows (what they say freely, what they say when pressed, and, where there is
something, what they keep to themselves, written Keeps to himself or Keeps to herself: D183); Wants (one small
want, written as a Want); their Tell; and, where it matters, a level for a fight and a level for talk, as GM Core
gives a boss both. **Group** is a standing, as Book One's Standing table already holds it. **Foe** is a creature,
with its level; a boss has a face, a look and a move nobody else has. **Hazard** is a hazard, simple or complex,
with its level, how it is noticed and how it is disabled. **Machine** is one of the six's machines: its own sheet
in the adventure's own system for Frames and vehicles (D151, `FRAME-SCALE.md`), never SF2E's vehicle rules.
**Rule** is a rule used in many scenes. **Handout** carries its words. **Item** is an item that comes more than
once, with its price (`Level 1, 30 credits, a consumable`) and a **Statblock** line: SF2E's compendium, by its
name, in Kurose's words, or *Wanted* (the Quartermaster's plan, `QUARTERMASTER.md`, 3.5).

A **Person**, a **Foe** and a **Hazard** each have a **Statblock** line (D145): where the statblock is (SF2E's
compendium, by its name, or the NPC Agent's), or *Wanted* while the NPC Agent makes it. Its numbers are never
written out here (rule 8). A Person may also have a **Card** line, the id of their card in `ledger/cards.md`, when
the entry's name is not one of the card's names.

This card carries the four blocks that `references/KINGMAKER.md` (section 18) proposed for our cards, the fight, the hard talk,
the want and the place, with D143's ruling for talk: nobody needs to roll, and a check is there for whoever would
rather.

## What it looks like

As an example only, here is the storm drain (Episode One, Scene 11) with its mechanics card written out. `DEPTH.md`
does not change. The numbers marked ◇ are mine, from `references/GM-CORE.md` (step 5); the rest is what the scene already says.

**The mechanics.** A fight with a clock, and two groups who would rather talk · level 1 · six players

- **Knows · Natural history.** Whoever sat in natural history this afternoon knows, with no roll, that the
  centipedes come at warmth and run from a hard light.
- **Knows · The range.** Whoever was on the range knows what a shot does in a brick pipe.
- **Fight · The nest.** Six giant centipedes, level −1 (SF2E's compendium); the tide, a complex hazard of level 2
  ◇. The check works out its threat for six, and the reader shows it: 180 XP, severe ◇.
  - **Ground.** The water is at the knee and rising, a step a round ◇; a brick pipe sends a shot back.
  - **Lever.** The old panel. Whoever was in the machine shop can work it: Crafting, hard for level 2 (18) ◇.
    Three successes open the sluice, each one costing the tide an action ◇, while somebody keeps the centipedes
    off.
  - **Tactics.** The centipedes come at warmth.
  - **Breaks.** A hard light sends them back.
  - **Leaves.** The crates, with the lorry's stamp.
- **Person · Whistle Sanza and Nib, of the Salt Dogs.** They want to sit on the load until the tide goes out, and
  not to fight six uniforms.
  - **Opens.** They offer a share to forget it. Refused, they try for the outfall. They run the moment they are
    losing.
- **Person · The knight from the tram stop.** She comes up the outfall with the freelances, paid to find out what
  the three is for, and takes the six for smugglers.
  - **Opens.** If the six made a friend of her this afternoon, one sentence lowers the swords. If they pulled rank on
    her, she wants their papers at sword's point. Her group is the Day Board, and the reader shows its standing
    here.
- **Clue · The bell was for this.** The crates carry the lorry's stamp.
  - **Roads.** One: whoever heard the Banker at the checkpoint this morning. The check would count it.
  - **Points to.** The first bell that anybody at the table solves.
- **Pays.** The six reach level 2.

And three entries from the gallery:

**Group · The Day Board: the freelances.** Starts indifferent. Its face is Dame Ottoline Marsh; its hard voice is
Lucky Drago, of the Red Sashes.

- **Wins.** Treating them as people who came to help.
- **Loses.** Pulling rank.
- **Moves.** One step at a time, and only for a deed the group would remember. The deed is written down, for the
  face to say back.
- **Each step.** Friendly or better: at Bell Street, one sentence from the six holds the freelances. Indifferent:
  holding them is one player's whole job. Unfriendly or worse: theirs is the likeliest first shot.

**Foe · Giant centipede.** Level −1, with 8 Hit Points and AC 15. **Statblock.** SF2E's compendium: giant centipede.

**Hazard · The tide.** A complex hazard of level 2 ◇: the water rises a step a round, and three successes at the old
panel stop it. **Statblock.** Wanted: asked of the NPC Agent.

## What you would see in the reader

- A switch at the top of the page: the story, the story and its mechanics, or the mechanics alone.
- Under each scene's To run it card, its mechanics card, drawn piece by piece. A check shows its skills as small
  tags, its DC as the word and the number for the level, and its four results in four rows, the critical ones
  stronger. A fight shows its foes, the threat for six worked out, its ground and its lever. A person's name opens
  their gallery entry in place. A handout looks like paper. A clue shows its roads, counted.
- Under the card, a short line saying what the checklist still finds missing in the scene, if anything.
- Your marks on all of it, as on everything else.

## What the check tests

Built on 22 November (C62): `tools/card.mjs` reads the card, `node tools/plot.mjs check` runs it over every scene,
`node tools/plot.mjs card <section>` shows one scene, and `tools/card.test.mjs` proves each test below that is built.
GM Core's numbers are copied into `tools/card.mjs` with their pages, and its tests compare them with the SRD mirror's
tables wherever `reference/` is present.

- That every scene of Book One has a mechanics card, once the mechanics pass has begun. (Not built yet: until then
  the check counts the scenes that have one, as *carded*.)
- That every check has at least one skill and a DC, that a DC written as a number sits within GM Core's range for the
  scene's level, and that its results are given as the checklist asks.
- That every fight names its foes with their levels, and that its threat for six is worked out, not typed.
- That every chase has its points for six.
- That everybody named in a card has a gallery entry, and that every person's entry says what moves them and what
  each step gives.
- That every handout named in a scene is in the gallery, and every handout in the gallery is given somewhere. (The
  second half is not built yet.)
- That every clue has its roads, and how many.
- That a gallery entry points at the ledger and does not repeat it (rule 8): a person's entry names their card, a
  Knows that names a secret belongs to one of its holders or to someone who learns it by then, and a Place names its
  record in `ledger/places.md`. (Only the first is built: a person's card is found by their name or a Card line.)
- That the scene has what it needs in Foundry (D145): its place in `ledger/places.md`, its picture in `ART.md`, and a
  statblock for everybody and everything in it. Each one still wanted is an open task for the Map Agent, the
  Midjourney Agent or the NPC Agent, and `plot.mjs validate` will not stamp the scene while one is open.
- That no card pays XP: the six level by milestone only (D147), so a scene pays a level at its milestone, treasure, a
  boon, standing or a hero point.
- That every Item has a price that can be read.
- That a scene's rooms table and its Place piece agree (R1, built 28 November; warn-only, by her yes, C149): the same
  rooms with the same labels in the same order, and the counts the first line gives; every room that starts hidden,
  and every way marked *(hidden)*, with a Hidden entry that says what finds it; every Investigate a secret Check of the
  card with its four results; every name under Notice a Person or Foe with a Statblock line; a round said, a danger's
  naming a Hazard or a subsystem the card has; and no skill with a DC in the rooms table. Each DC in the Place piece is
  judged against GM Core as every other is. It judges the form, never the story (C155). The rules behind it are
  `design/stagecraft/rooms-rules.md`.

**Across a level** (built 25 November, bi-a67.68; cut to the gear on 28 November, C155). `node tools/plot.mjs level
<n|all>` sums the six's gear at each level by its three roads, as ruled (`references/GM-CORE.md`, direction 13):
promotion, the allowance, and the Items placed in the level's cards, against GM Core's treasure for six. It comes out as
ok, thin or over, and it warns and never fails. Everything else a level holds (`PAIZO-CONTENT-COMPLETE.md`, Across a
level) is read, not counted.

## How it is built, and when

1. **Now.** This plan: D139, which records the direction, and D143, your yes to it as recommended. Nothing is built,
   and `DEPTH.md` does not change.
2. **The checklist** (`PAIZO-CONTENT-COMPLETE.md`, written). Each of its questions is marked as one that the check
   can answer from this syntax, or one for reading, and each kind of scene has the questions that fit it.
3. **Before the mechanics pass** (built 22 November). The card is read in one place, `tools/card.mjs`, with its tests
   in `tools/card.test.mjs`: the check runs it over every scene, `plot.mjs card` shows one, and `plot.mjs validate`
   will not stamp a scene that is not complete (D145). The reader calls the same functions and draws the card in
   `tools/reader/model.mjs`, `tools/reader/render.mjs` and `tools/reader/public/`: that part is the Plot Agent's,
   built with its own tests.
4. **In the mechanics pass** (D133). Book One's scenes gain their cards, Episode One first, and the gallery is
   written. From then on, the reader and the check show what each scene still lacks.

## What you decided

You were "happy to go with your recommendations so far" (C60), so the plan stands as recommended (D143):

1. **The shape.** A second card, called The mechanics, after To run it.
2. **Where a person's numbers live.** In a gallery inside `DEPTH.md`, so that the master plan holds everything.
3. **The two rulings the study had set aside for the checklist,** taken as this plan's own rules put them. Every
   check gives what each of its four results does, or says which of them change nothing (rule 5). And a person's
   attitude moves by deeds and words, as a good speech passes without a roll everywhere in Book One, with a check
   written as well where a person has one, for a player who would rather roll. (Paizo does it person by person:
   Ghellon is won with checks, and the eccentric who lives in the charging tower by deeds alone.)
