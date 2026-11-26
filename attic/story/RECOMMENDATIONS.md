# Recommendations: what no single scene carries

*Plot 2.0 · the Paizo pass's last document (D134, from C54; PROTOCOL section 15, done once before the first scene) ·
written 22 November 2026, on your "Write it now", with your four decisions folded in the same day (D148 to D151) ·
from the register of `GM-CORE.md`, the yardstick and findings of `KINGMAKER.md`, the lessons of
`SF2E-ADVENTURE-COMPARISON.md`, and the checklist's Across a level, and across the Book
(`PAIZO-CONTENT-COMPLETE.md`) · nothing in `DEPTH.md` changes here*

---

## The short version

Book One is already about the right length. In its people who come back, its record of every choice, and its world
that answers, it is richer than Paizo's own first five levels (`KINGMAKER.md`, section 17). What it lacks is the
layer a GM needs to run it cold: numbers for its fights and checks, ground keyed to fight on, and a handful of
things that belong to the whole Book rather than to any one scene. Those things are the seven recommendations here.
Each says what Paizo does, what Book One has now, what I recommend (◇), what you decided, and how it is carried out.

1. **The gallery** (mechanics). One section near the head of Book One holds every person, group, foe, hazard,
   machine, shared rule and handout that a scene's card names, written once. It grows scene by scene: nobody gets
   an entry before a card names them.
2. **Handouts** (both). Book One marks none, though at least six papers pass into the six's hands in the story.
   Each becomes a gallery entry with its words, given in its scene.
3. **Each level's counts** (mechanics, then reading). Levels 3 and 5 are one or two fights short of the target, and
   no level yet has a keyed place, a check with a number, or a small want written as one.
4. **The page before the Induction** (both). One page for the players, read at Session 0: the schedule, what the
   game contains, how deadly it is, absence, the house rules, the backgrounds and Lore that are this adventure's own
   (D150), and each player's ambition and fear for their recruit.
5. **The pace** (mechanics). Nothing to change: The shape already levels the six by milestone (D147), fast at first
   and then about ten evenings a level, as GM Core allows. Say so on the players' page.
6. **The machines** (mechanics). A hybrid system of our own, for SF2E and for Foundry, never SF2E's vehicle rules
   (D151): vehicles fast and helpful, Frames big and tough. It is the next study, `FRAME-SCALE.md`.
7. **The cast** (narrative). About a hundred named people is twice Paizo's count for these levels. Add no new name
   without a want and a place to be met.

The four things that were yours to decide, you decided the same day (the last section): no death without the
player's choice, with the other endings planned (D148); gear as promotion, with the quartermaster's commissions
(D149); backgrounds and Lore of the adventure's own, chosen at the Induction (D150); and the machines as a system of
our own (D151).

---

## 1. The gallery

**What Paizo does.** A scene says who is there and what they do in it. The person's full entry is elsewhere, in a
gallery of people near the back: their numbers, what they want, what they know and say, and how they can be won.
The scene points at it, and the GM turns to it. *Murder in Metal City* splits each person across the scene, the
gallery and the gazetteer, so that nobody is written twice.

**What Book One has.** The people of Book One (about a hundred named, sixty-nine in its table, each with what they
are and what they want), Standing (eight groups, each with what wins them and what loses them, already a sheet for
a whole group), and Faces in the crowd. There are no numbers and no statblocks, and nothing yet says how each
person's attitude moves.

**◇ What I recommend.**

- **Where.** One section, **The gallery**, in Book One's front matter, after Faces in the crowd and before How a
  scene is written here, so that every scene comes after it (`SCENE-MECHANICS.md`, rule 3).
- **In what order.** Groups first, Standing's eight; then people, in the order of The people of Book One; then foes,
  hazards, the six's machines, shared rules and handouts.
- **Grown, not dumped.** An entry is written when a scene's card first names somebody, in the mechanics pass of
  that scene. So the gallery grows with the scenes, in play order, and never holds a person no scene uses.
- **What each entry holds.** A person has Wins, Loses, How often, Each step, Known by, Knows, Wants, Tell, a Card
  line where their name is not on their card, and a Statblock line (D145). A foe or a hazard has its level and its
  Statblock line. A group is Standing's row, with Each step written out. A shared rule is a rule used in many
  scenes: the rumours, a haunt's trouble, the three rules for when a machine may walk, standing's steps.
- **Who makes the statblocks.** The NPC Agent. People are neutral by default, so that somebody who only talks never
  counts in Foundry's encounter XP, and foes and hazards are GM-only.

**Decided already.** The shape was settled with the card's syntax (D139, D143).

**How it is carried out.** Scene by scene, in the mechanics pass. The check already refuses a card whose names have
no entry, and an entry with no Statblock line (`tools/card.mjs`).

---

## 2. Handouts

**What Paizo does.** A paper put into the players' hands is marked as a handout, printed for the table, and does
one of three jobs: it opens a door (a key), says how something works (a manual), or is a puzzle to read (a mystery).
The GM's text says when it is given and to whom.

**What Book One has.** Not one paper is marked as a handout. But the story already puts at least six into the six's
hands (◇ each to be confirmed in its scene's pass):

| Where | The paper | Its job |
| --- | --- | --- |
| The Induction (E0) | the letter, its reporting date ruled through, BROUGHT FORWARD stamped in red | a mystery, and one for each player |
| Kit Issue (Episode One, Scene 6) | Nobu's docket: a compound levelling bubble, quantity one | a key: it sends them into the city |
| As Discussed (Episode Two, Scene 1) | the notice from the freelances' hiring hall, pinned outside the office | a manual: who the freelances are |
| Chapter 2 | the notice on the board with the official line on the third | a mystery: what is not being said |
| The world answers (Chapter 2) | the wire, face up on a desk when the report is handed in | a mystery |
| The Blue Pigeon (Chapter 3) | Kiri's card | a key: it opens her door |

And the history's pictures, which `ART.md` already marks to serve twice, as handouts and as flashbacks.

**◇ What I recommend.** Each paper becomes a **Handout** entry in the gallery, with its words exactly as the
players read them, and its scene's card names it in a Handout piece: when, to whom, and its job. The letter is
personal, one for each recruit with their own name on it. In Foundry a handout is shown to the players and kept
for them to read again (the module already does this), and staging it is the Stagecraft and Scene Agent's job.

**How it is carried out.** Scene by scene. The check already holds that every handout a card names is in the
gallery. That every handout in the gallery is given somewhere is still to build, and is only worth checking once
Book One's cards are done.

---

## 3. Each level's counts

**What Paizo does.** Kingmaker gives each level about ten fights on the main line and five more in the wilds,
three errands, six new people, two or three mapped sites keyed room by room, and about thirty checks with a DC, all
in three or four sessions (`KINGMAKER.md`, section 10). GM Core's lightest styles of adventure hold about eight
fights a level.

**What Book One has, in GM Core's numbers for six** (`GM-CORE.md`, under What a level asks):

| Level | Evenings, by The shape | Fights in Book One's own table | ◇ Target | Standard DC | Currency for six, across the level |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3 | 2 | 2 | 15 | 600 credits |
| 2 | 3 | 3 | 2 or 3 | 16 | 1,060 credits |
| 3 | 12 | 4 | 5 or 6 | 18 | 1,800 credits |
| 4 | 10 | 5 | 5 or 6 | 19 | 3,000 credits |
| 5 | 11 | 3 | 5 or 6 | 20 | 4,800 credits |

Seven of those seventeen fights are sure to happen; the rest may. Across the Book there are twenty-six contests that
are not fights (ten hard talks, eight investigations, eight crises), which is far more than Paizo's. But there are
no places keyed room by room, no checks with a number, and no small wants written as errands.

**◇ What I recommend.** The targets are mine, from both studies, and they follow your ruling of fewer fights than
Paizo's, each more plot-critical or interesting and a lot harder (D129). Against them:

- **Fights.** Levels 3 and 5 are one or two short. Make the table's fights that only *may* happen at those levels
  sure to happen, before adding any new scene. Each level should hold one fight on foot, one in the machines from
  level 2, and one decided by something other than blows. Most should be moderate or severe for six, and each
  chapter's great fight extreme, with its way out written. None ends in a death unless a player chooses it (D148).
- **Ground.** Key the six places Kingmaker's study named (the storm drain, the market hall, the Works Yard, the
  scrapyard, the booking office, Bell Street), six to twelve areas each, in Paizo's order. Since your ruling that
  fights are played on Foundry's top-down grid (D146), a keyed place *is* its battle map's key: the Combat /
  Encounter Map Agent builds it, I rule on its terrain, and the place may bend to fit the maps on your list.
- **Checks.** About thirty a level from level 3 on, and ten each at levels 1 and 2, most of them not talk. The
  mechanics pass writes them, with their DCs from GM Core's table.
- **Small wants.** Two or three a level: one for each regular of the ten haunts (Kingmaker's finding 14), written as
  a Want, and the people's own Wants in the gallery.
- **New people.** None needed. See section 7.

**Decided** (D149). Gear is promotion: a set number of credits at each level, and the quartermaster's commissions
for what nobody stocks. The number for each level is mine to propose, from the currency for six in the table above.

**How it is carried out.** Counted after each level's last scene, then read, because a count finds what is thin
and only reading finds what does not follow. The counting itself is still to build in the check.

---

## 4. The page before the Induction

**What Paizo does.** GM Core asks the group to settle a few things before play begins, at a session zero: how long
and how often the game runs, what it will and will not contain, how deadly it is, what happens to a player who
misses an evening, the house rules, which rare options are open to players, and which variant rules are in use.

**What Book One has.** The Induction (E0) makes the six and hands each a letter. Nothing is settled with the players
before it (`GM-CORE.md`, issue 12). "Before you pour" is your page as the GM, not theirs.

**◇ What I recommend.** One page for the players, read at the start of Session 0, in plain words:

1. **How long.** The whole adventure runs about four to five years; Book One, twenty to forty evenings; and when
   the evenings are.
2. **What it contains.** Characters' words as harsh as life ("Please don't censor me", C17), with the lines and
   veils the table agrees, and the safety tool it will use.
3. **How deadly.** The hard fights are hard (D129), and no recruit dies unless their player chooses it (D148): a
   fight that goes wrong ends in capture, rescue, surrender or retreat, planned before it is run.
4. **Absence.** A recruit whose player misses an evening is away for a reason in the story (on another duty, or in
   Medical) and is at no risk while away.
5. **The house rules.** Levelling by milestone only (D147); a good speech passes without a roll (C39); gear as
   promotion, and the quartermaster for what nobody stocks (D149); an hour a day of liberty, and its boons; the
   three rules for when a machine may walk; standing; and hero points, one each at the start of an evening and
   about one an hour more, for brave stands and plans that save the day.
6. **The recruits.** The backgrounds and Lore that are this adventure's own, each with what it means and its payoff
   in the plot, picked in the system at the Induction (D150); and a word that Piloting and Computers are SF2E's own
   skills, which the machines and the records lean on.
7. **Each player's ambition and fear** for their recruit, asked for at the Induction and recapped at each level
   mark (`GM-CORE.md`, issue 19).

And a note for you alone, for the Induction itself: once the six are made, read their classes against each other
(support that stacks, jobs two players both do, what a telepath does to an intrigue), so that no scene is broken by
one character (`GM-CORE.md`, issue 13).

**Decided** (D148, D150).

**How it is carried out.** A new section of `DEPTH.md` before the Induction, written in both passes, with a copy
for the players as a handout. The unique backgrounds and Lore are designed with their payoffs in the plot, the
mechanics with the story, and offered in the system at the Induction.

---

## 5. The pace

**What Paizo does.** GM Core offers story-based levelling, with no XP at all: the characters reach a level at the
right moment, usually every three or four sessions, just after the biggest event. Kingmaker's pace is three or four
sessions a level.

**What Book One has.** The shape already does this. The six level by milestone only (D147), at the bold lines of
`DEPTH.md`, each marked by something the world does. Levels 1 and 2 take three evenings each, as you wanted them
fast, and each level after takes about ten.

**◇ What I recommend.** Nothing in `DEPTH.md` changes. The shape is GM Core's story-based levelling, run slower
after level 2, which GM Core allows. Say it plainly on the players' page. Two cautions to carry into the passes:

- At ten evenings a level, a level must hold enough to do (section 3), or its middle sags.
- Six levels in five weeks of story is very fast, and the story already has somebody say so (Kage, in Chapter 4).

---

## 6. The machines

**What GM Core offers.** Two tools. A vehicle stat block, for a vehicle's numbers and its movement. And the
cinematic scene, built for starships: each crew member takes a role with its own two-action role action, the
threats act on routines as complex hazards do, and the scene is won by its own victory conditions.

**What you decided** (22 November, D151). A hybrid system of our own, for SF2E and for Foundry, in its interface and
its data. SF2E's vehicle rules suit car chases, not fights at the scale of a city, so nobody works out acceleration
or bounces into walls. The goal is SF2E battles on the city map, with the Frames letting the six act at that scale.
Vehicles are quick and less powerful, scout, arrive first, and help the others with special abilities, and a player
may change vehicle; Frames are big and tough, and stand toe to toe with the city's greatest threats. The first Frames
are clunky utility machines, the vehicles span a wide range, and both improve with the levels. It keeps the heart of
your ruling of 20 September: the machine works through its pilot, and SF2E's vehicle system is not used.

**What it means for the documents.** The card's Machine entry, the checklist's machine question and `GM-CORE.md`'s
direction 45 now point at D151 and the new study, and ask for no vehicle block.

**◇ What comes next.** The study `FRAME-SCALE.md`, one step at a time: first the damage model in raw numbers (how
hard the Frame-scale foes are to hurt without a Frame's weapon), then the scale on the city map, the two groups'
turns, a first catalogue, Foundry, growth, and a worked fight. GM Core's cinematic scene is one of the tools it
weighs, for the tools' role actions and the threats' routines.

**Who builds the sheets.** Nobody yet: the Boss Agent's to settle, once the study has a design.

**How it is carried out.** The Machines piece of each machine scene's card, and a Machine entry in the gallery that
points at its sheet, once the system exists.

---

## 7. The cast

**What Paizo does.** Kingmaker names about fifty prominent people across its first five levels, and almost none of
them come back. Its lesson is that a person costs the GM memory, unless they want something and have somewhere to be
met.

**What Book One has.** About a hundred named people, twice Paizo's count, and many of them come back: eight are in
ten scenes or more. That is a strength. But you have said that "60+ is a huge cast", and that new people should fill
real gaps: "don't explode with too many". And the first day meets a great many people in a row (`GM-CORE.md`,
issue 17).

**◇ What I recommend.**

- No new name without a want and a place to be met: the gallery holds the want, the place store the place.
- A face in the crowd stays a face until the table asks its name.
- On the first day, give each person one hook, so that a table meeting ten people in a row remembers each by one
  thing.

**How it is carried out.** In the narrative pass of each scene.

---

## 8. The flashback sheets (D164, D163)

**Your ruling** (23 November, C75). Every flashback character is made from scratch and handed over complete, "so
that players can have less to think about when the flashback happens unexpectedly": the two who came out, in the
classes their players choose, and the four founders in the same classes as at your old table. The two need only a
class and some basic details from their players, and nothing rests on who they are until you have asked.

**Who is in each flashback.** From the Proof on, the two travel with the four, so every flashback after it is played
by all six of your players. The four founders, from the old table's records: Hyuck Bonebox, a gnoll barbarian;
Shucks Mord, a skeleton rogue; Rupiah, the Star Singer, a whisper elf and an oracle of the Cosmos; and Anabala
Macthata, a mitflit, an Inscriber (your kineticist). The flashbacks use PF2E's rules.

**Their levels.** Only one is set: the four were about level eight at your old table (`FOUNDERS.md` section 11.6),
so everything in 4721 is at level 8. ◇ For the rest, the founders' level in that year, so that the same people in
the same year have the same sheets, rising towards the level at which the plan says that the six "are now the
equals of the founders", after the Ban. The Paizo Rules and Mechanics Agent decides the levels.

| Flashback | When | Who plays | Level |
| --- | --- | --- | --- |
| 1 · The Proof | 20 Sarenith 4721 | the two alone, then the four, then all six | 8 |
| 2 · Gauntlight | the last week of Sarenith 4721 | all six | 8 |
| 3 · The Charter | 4721 to 4726 | all six | 8 ◇ |
| 4 · First on the Rock | high summer 4771 | all six | 10 ◇ |
| 6 · The Long Way Down | 4771 | all six | 10 ◇ |
| 5 · Whale Night | 9 Rova 4797 | all six | 14 ◇ |
| 7 · The Ban | 4798 to 4808 | all six | 15 ◇ |
| 8 · The Last Portal | 20 and 21 Sarenith 4721 | the four on the cargo deck, then all six before the council | 8 |

**The sheets to make,** PF2E, complete:

- **Level 8:** the four founders and the two (six sheets), for Flashbacks 1, 2, 3 and 8. And, for Flashback 8's fight
  on the cargo deck, while the two are still inside the rift: two mitflits of the village at level 8 for your two
  new players, or the monster's own statblock for them to play, as the plan offers.
- **Level 10** ◇: the four and the two (six sheets), for Flashbacks 4 and 6.
- **Level 14** ◇: the four and the two (six sheets), for Flashback 5.
- **Level 15** ◇: the four and the two (six sheets), for Flashback 7.

So twenty-four sheets and the two stand-ins, if the levels hold. The two's sheets wait for their players' classes;
the founders' can be started now. Anabala needs a mitflit ancestry, which PF2E does not print, so hers is built by
hand. "Made from scratch" means the old table's own sheets are reference only.

**How it is carried out.** The Boss puts the sheets on the board for the Paizo Rules and Mechanics Agent (the
levels, the builds) and the NPC Agent (the Foundry sheets), each finished before the evening its flashback is
played.

---

## What else the registers hold, and where it goes

Most of what the studies found belongs to single scenes, and is already a question in the checklist, so it is
carried out scene by scene:

- **From `GM-CORE.md`'s register:** issues 1, 3, 4, 6 to 11, 14, 15, 17, 18, 20 and 21.
- **From `KINGMAKER.md`'s findings:** 11 to 17, each with its direction.

What belongs to the whole Book is in this document: issue 2 (how many fights) and issue 5 (gear) in section 3;
issues 12, 13, 14 and 19 in section 4; issue 16 in section 5; and Kingmaker's finding 18 in section 7.

The checklist's Across the Book also asks for things the narrative pass reads over the whole Book rather than in
one scene:

- the villain felt before he is met;
- a rival whose people the players can see in most chapters;
- a new way of playing every chapter or two;
- the long thread touched in most chapters;
- every planted thing paid by the end, which the record of Book One already tracks;
- and two places where the campaign could stop well, with a short last evening and an epilogue (`GM-CORE.md`,
  issue 22). For Book One, Bell Street and Out From Under are already one.

---

## Your decisions (22 November)

You answered all four the same day (C66). In your words, and what each now needs:

1. **When the party falls** (D148). "I don't kill player characters without it being a player choice", and it is
   "a good idea to have options already planned" for how a fight might end without a death, so that you can "adapt
   on the fly". So every severe or extreme fight's card names its net and its other endings: capture, rescue,
   surrender, retreat, a third party stepping in.
2. **How the six get their gear** (D149). A set number of credits each level for new equipment, "and we'll call it
   promotion". And a player can ask their quartermaster for unusual equipment "designed and built for them", a task
   for Claude: "a balanced and fair piece of new equipment", or an existing one reskinned or modified. The credits
   for each level are mine to propose, from GM Core's currency for six (section 3).
3. **The recruits' options** (D150). You will give the players "unique options for Lore and unique backgrounds with
   fun payoffs in the plot", picked in the system at the Induction, with what each background means explained and
   the adventure's own highlighted. Each needs designing, with its payoff found in the story, before Session 0.
4. **The machines** (D151). "our own hybrid system", worked out next in `FRAME-SCALE.md` (section 6).

---

## How this is carried out

- Nothing in `DEPTH.md` changes from this document directly.
- The gallery, the handouts and the machines go in scene by scene, in the mechanics pass of each scene's card, and
  the check holds what it can.
- The counts are made after each level's last scene.
- The players' page is written in both passes, with your decisions in it.
- The cast is read in each scene's narrative pass.
- Who does which is the Boss Agent's to settle, when it calls.
