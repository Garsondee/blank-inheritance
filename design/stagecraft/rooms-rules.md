# Rooms: the rules under rooms mode

*The Paizo Rules and Mechanics Agent's answers to `rooms.md` (at 18c2c30a), card bi-yeu.21, 28 November 2026. It
answers §14's fourteen questions, settles the Place piece's syntax (§8.2) as that syntax's owner, and gives the rules
side of §9's cellar. Every point was looked up, never recalled. Nothing in `SCENE-MECHANICS.md`, `card.mjs` or the
modules changes until the Plot Agent agrees through the Boss. Marks: ◇ is my own call where the rules leave it to the
GM.*

## Where it was read

- **GM Core**, from the SRD mirror (`reference/srd/gm-core/`):
  - Running Exploration, pg. 34 to 43 (`646-running-exploration.json`);
  - Difficulty Classes, pg. 52 to 54 (`702-difficulty-classes.json`), which has the Creature Identification table;
  - Hazards, pg. 102 (`961-hazards.json`), and Building Hazards, pg. 113 (`979-building-hazards.json`);
  - Victory Points, pg. 206, Research, pg. 212, Chases, pg. 214 to 217, and Infiltration, pg. 218.
- **Player Core**, from the mirror: Exploration Mode, pg. 430 (`489-exploration-mode.json`), and Checks, pg. 392
  (`326-checks.json`).
- **The actions themselves**, from sf2e 1.4.1's packs (`gamesystems/sf2e/packs/actions`, read with
  `tools/pack-extractor`), all marked Starfinder Player Core. The packs give no page numbers, so an action is cited by
  its name:
  - Search, Seek, Investigate, Recall Knowledge, Detect Magic and Analyze Environment;
  - Avoid Notice, Sneak, Hide, Scout, Follow the Expert, Hustle, Defend and Conceal an Object.
- **The rest of sf2e's packs:**
  - the spell Detect Magic (`packs/spells`);
  - the two effects (`packs/other-effects`, with their rule elements);
  - every feat whose text lets an exploration activity run beside another (`packs/feats`).
- **The scene:** `story/DEPTH.md`, Book One, Episode Six, Scene 2, The Counting House. And the Plot Agent's keyed
  rooms, `story/proposals/C144-chapters-3-and-4.md`.

## In short

- **Two kinds of round.** An exploration round lasts ten minutes, unless the scene says otherwise. A danger round is
  the danger's own step, about a minute ◇. Neither is an encounter round: initiative is rolled only when a fight
  starts, or when a complex hazard calls for it.
- **The activities run in exploration rounds.** In a danger round they stop, and each character has one move and one
  task. A Seek, rolled in secret, is the task that replaces Search.
- **Search: one secret check per Searcher,** their first round in a room, against every hidden thing there. A second
  chance needs another way. **A hazard with no minimum proficiency is different:** everybody who enters gets a
  check, whether Searching or not (GM Core pg. 102). That is one more thing that triggers by itself.
- **Two corrections to `rooms.md`:**
  - Detect Magic tells only that magic is there, with no list of auras. Its rank 3 and rank 4 tell more.
  - Analyze Environment does not see smoke as a danger through armour.
  - (A small slip too: Effect: Scout is in `packs/other-effects`, not `feat-effects`.)
- **One activity at a time, unless a feat says two.** Five feats in sf2e's packs say so.
- **The Place piece holds the mechanics only. The rooms table holds the story only.** A room's line in the Place
  piece is its label, then up to five labelled parts: Hidden, Investigate, Magic, Environment and Notice. Its first
  line says what a round is. R1 holds the two layers equal, but R1 is a new check, so it needs Ingram's word (below).
- **The cellar is found by going down the stair. Only its coal door is hidden.** The rules give no reason to make it a
  secret floor, and a good reason not to: the press is one of the scene's three choices.

## 1. The fourteen questions

### 1. How long is an exploration round?

**Ten minutes, unless the scene says otherwise.**
- GM Core says exploration time can usually be counted in ten-minute steps (pg. 34).
- Its infiltration subsystem says a round may be ten minutes, an hour, or something else, as the story needs (pg.
  218). So the scene may set its own.
- The Place piece's first line says which (§2 below). The cells' "ten minutes a cell" is the default, written down.
- Ten minutes is plenty to search a room thoroughly. Search guarantees full coverage at 300 feet a minute (Search,
  in the packs). So a room is the right unit for one round: a pick is where a character spends the round, not how far
  they can get.

### 2. A danger that runs "a round at a time"

**A danger round, not an encounter round.**
- **What it is.** The Counting House's fire is a hazard with a clock (`DEPTH.md`: "a hazard with a clock, a round at a
  time"). Its round is a subsystem's round. GM Core's chases have the GM set how long a round lasts, so the table
  knows how much it can do in one (pg. 214). Victory Points may run against a clock (pg. 206).
- **How long.** About a minute ◇.
  - An encounter round is six seconds. At that speed the fire would take a floor's stair every six seconds, and the
    house would be gone in half a minute.
  - Three actions each for six people, a round at a time, would also turn her one question per room ("what do you
    do there?") into a turn-by-turn fight.
- **Exploration activities stop.** Each one assumes slow, careful going, and GM Core warns that a thorough search in
  a dangerous place draws trouble (pg. 42). In a danger round each character has:
  - **one move:** their pick (question 13);
  - **one task:** a check, a Seek, carrying something, a door, a word with Abacus. Something else is always there.
- **Seek is the task that replaces Search.**
  - It is one secret Perception check against every hidden thing in an area of about 30 feet, which is one room
    (Seek, in the packs).
  - The module rolls the same check that Search would. The difference is that the player spends their task on it,
    and the GM presses **Seek** for that token.
- **What still counts from before the danger.** The activity a character had when the danger began still counts if
  a fight breaks out: Scout's bonus, Avoid Notice's Stealth initiative, Defend's raised shield (Player Core; the
  activities' own texts). It is the last thing they were doing before they ran.
- **When it becomes an encounter round.** When a fight starts, or when a complex hazard's routine has it roll
  initiative (GM Core pg. 102 and pg. 38). Then rooms mode gives way to the fight, as §6 of `rooms.md` already has
  it.
- ◇ **A slip in the mirror.** GM Core pg. 35, as the mirror holds it, says a complex hazard "move[s] to exploration
  mode". Starting Encounters on pg. 38 calls for initiative when a trap triggers, so the line must mean encounter
  mode. The mirror's text is worth fixing at card bi-6hd.1.

### 3. Search, once per room?

**Yes: one secret check for each Searcher, the first round they spend in a room, against every hidden thing there.**
- **The rule.**
  - Search: the GM rolls a free secret Seek when a Searcher comes across a hidden thing (the packs).
  - One Perception result is compared against each hidden DC in the area. A success shows that something is there,
    and roughly where, but not everything about it (GM Core pg. 42).
- **A second chance needs another way** (GM Core pg. 42): new tools, a new method, a thought-out approach. Saying
  "again" is not enough. So **search again, another way** stays the GM's press, as `rooms.md` proposes.
- **When there is time and no danger,** GM Core says the GM may let a thorough search simply succeed, or roll only to
  see how long it takes (pg. 42).
  - So a Searcher's second round in a calm room may be granted by the GM's press, **Found, in time**, with no new
    roll.
  - It is never automatic: it is the GM's call.
- **Only by a thorough search.** GM Core rolls only for secrets in places that stand out, and not for one in an
  inconspicuous place unless the search is slow and meticulous (pg. 42).
  - A hidden thing that the Place piece marks *only by a thorough search* gets no check on the first round.
  - It gets one on a second round of Searching there, or on a Seek task.
- **Hazards are different, and the design should add it** (GM Core pg. 102):
  - **A hazard with no minimum proficiency.** Everybody who first enters its area gets a secret Perception check
    against its Stealth DC, Searching or not.
  - **A hazard with a minimum proficiency.** Only somebody Searching (or Seeking) who has that rank gets a check.
  - So §4.4 of `rooms.md` gains one row: *a token enters a room with a hazard that needs no minimum proficiency: a
    secret Perception check for each, against its Stealth DC; shown to the GM.*
- **Somebody not Searching** gets no check for a hidden thing that isn't a hazard. They can still find it by saying
  what they do: a Seek task, or a lever the room has.

### 4. The DC of a hidden thing

**It depends on what the thing is:**
- **A thing hidden by the place itself** (a secret door, a coal door, a cache): the level-based DC for the scene's
  level, written in the syntax's words (`Perception, hard (20)`), which `card.mjs` already works out.
  - GM Core prefers level-based DCs where the stakes are real, and keeps simple DCs for tasks set on the fly with no
    level (pg. 52 and 53).
- **A hazard:** its own Stealth DC from its statblock, with its minimum proficiency if it has one (GM Core pg. 102).
  The card never writes the number (rule 8). It names the Hazard.
- **A thing somebody hid** (Conceal an Object, in the packs): the DC is the hider's Stealth DC, from their statblock.
  So a person's hiding place is as good as that person.
- **A creature hiding:** its Stealth DC, from its statblock (Seek, in the packs).

### 5. Several Searchers in one room

**Yes: a secret check each, and each is compared with every hidden DC there.**
- Search and Seek are each a character's own check (the packs), and GM Core rolls hazard detection for each PC
  (pg. 102).
- What any of them finds is found. It is not Aid, and the checks do not combine.
- Their checks count once each: two Searchers in one room on their first round there are two checks, and not
  four on the next.

### 6. Investigate in a room

**Yes, with one change.**
- **The rule.** Investigate is a secret Recall Knowledge, in any skill that has one, if the GM finds it relevant
  (Investigate, in the packs). GM Core says its first result gives a lead that rewards a closer look, rarely
  everything (pg. 42).
- **The module may roll it once per Investigator, their first round in a room,** with the character's best skill
  among those the room lists.
- ◇ **The change: the player's own choice wins.** Recall Knowledge has the player suggest the skill (the packs). So
  the token's badge may carry a chosen skill, and "best" is only the default when none is chosen.
- **A critical failure gives a false clue.** Investigate is Recall Knowledge, whose critical failure answers falsely,
  or gives nothing, as the GM chooses (the packs). GM Core gives this very example: an Investigator who critically
  fails leads the party the wrong way (pg. 38).
  - So a room's Investigate check must be written with all four degrees, and its critical failure is a false lead in
    that room's own story.
- **The DC.**
  - A simple DC for most topics. A level-based DC where the clue is about something with a level, such as a person,
    a hazard or a machine (GM Core pg. 53).
  - Written in the syntax's words, like any check.

### 7. Detect Magic in a room

**No. It does not list every aura: it tells whether magic is there.**
- **The spell, at rank 1.** It gives only the presence or absence of magic, and nothing more. The caster may ignore
  magic they already know about, such as their allies' (the spell, in `packs/spells`).
  - At **rank 3**, it also gives the rank of the strongest magic.
  - At **rank 4**, it pinpoints that strongest source, to within about a 5-foot cube.
- **What it never finds** (GM Core pg. 41 and 102):
  - an illusion of equal or higher rank;
  - a magical hazard with a minimum proficiency.
- **The activity** (Detect Magic, in the packs). Nobody overlooks an aura while moving at up to 300 feet a minute,
  which any round in a room is. So:
  - **no roll;**
  - **the GM is shown "magic here", or nothing,** plus the rank of the strongest, or its source, if the caster's
    spell is heightened that far.
- GM Core then has the table choose: stop and look into it, or go on (pg. 41). That is the GM's ask, on the page.
- ◇ **A question for the Plot Agent:** does Detect Magic work in Kurose at all, or does anything there drink it, as
  the Rock drinks luck on the causeway? It changes nothing in the rules above, only whether there is anything to
  show.

### 8. Avoid Notice on entering a room with people

**Yes, rolled in secret. And yes, set initiative to Stealth while the activity is chosen.**
- **The check on entering.**
  - When a recruit Avoiding Notice first enters a room in a round, and somebody there might notice them, the module
    rolls their Stealth.
  - The result is compared with each person's Perception DC, from that person's statblock, as Sneak does.
  - Avoid Notice says the comparison is Sneak's (the packs). Sneak and Hide carry the secret trait, and the GM rolls
    them, so this roll is secret too: the player should not know whether they were seen.
- **Initiative.** Avoid Notice says that a character Avoiding Notice when an encounter starts usually rolls Stealth
  for initiative, which also says whether the enemy notices them (the packs). "Usually" leaves the call to the GM.
  - So the module sets the initiative statistic to Stealth while the activity is chosen, and the token says so, as
    `rooms.md` §3.2 proposes.
  - The GM may put it back at the start of a fight.
- **Blend In** (Player Core, level 1). In a crowd of at least ten, a character with this feat rolls Society in place
  of Stealth for Avoid Notice.
  - The Blue Pigeon's floor, with its forty tables, is that crowd.
  - So a room's Notice part says when it is a crowd (§2 below), and the module rolls Society for whoever has the
    feat.

### 9. Scout, when the party is split

**Only to those the Scout is watching over: the party members in the Scout's own room.** ◇
- **The rule.** Scout gives every creature in the party +1 to initiative at the start of the next encounter. It does
  so because the Scout goes ahead of and behind the group they travel with (Scout, in the packs).
- **Rooms mode splits the group,** which the rule does not foresee. A Scout on the top floor watches nobody in the
  cellar.
- **So the bonus goes to whoever shares the Scout's room** when the fight starts, or has ended the round there with
  them, the Scout included.
  - If the Scout is not in the fight, nobody gets it.
- **sf2e's Effect: Scout** (`packs/other-effects`) is a +1 circumstance bonus to one actor's initiative, removed after
  the roll. So the module puts one copy on each person it covers.

### 10. Follow the Expert

**Yes, the follower must spend the round in their expert's room. And yes, sf2e's effect is the whole of the bonus.**
- **The follower stays with the expert.**
  - The activity has the auditory and visual traits, and the follower matches their expert's tactic (the packs).
  - GM Core says a follower usually does no other activity, and follows only one person (pg. 41).
  - So a follower's pick goes with the expert's, as `rooms.md` proposes. A pick anywhere else ends the following
    for that round.
- **The bonus** (Effect: Follow The Expert, in `packs/other-effects`, whose rule elements are the whole of the
  activity's bonus):
  - the follower's level as a proficiency bonus to the chosen skill, even if they are untrained;
  - a circumstance bonus of +2, +3 or +4 for the expert's rank.
- **The module only applies the effect.** The effect asks for the skill and the rank when it is created, so the
  module fills both in from the expert's sheet and nobody sees a prompt.

### 11. One activity at a time

**One. A feat may allow a second.**
- **The rule.** Activities say what a character concentrates on, so that nobody does everything at once (GM Core pg.
  38).
- **A one-off task** (Treat Wounds, Repair and the like) can always be done by dropping out of the activity for a
  moment (pg. 38). That is the round's task, not a second activity.
- **The feats in sf2e's packs that allow two at once.** The plan allows the second only when the sheet has the feat.

| Feat | Level | Source | What runs together |
| --- | ---: | --- | --- |
| Reflexive Hypotheses | 5 | Galaxy Guide | Investigate at full speed, and beside any other activity, with one chosen skill |
| Always on Alert | 6 | Player Core | Scout with Avoid Notice, Investigate or Search; and Scout's bonus becomes +2 |
| Cautious Trespasser | 9 | Galaxy Guide | Investigate with Search |
| Arcane Adept | 13 | Guilt of the Grave World | Search also gives Detect Magic |
| Legendary Sneak | 15 | Player Core | Avoid Notice with any other activity |

- **For Book One** (levels 1 to 5), only Reflexive Hypotheses is in reach, at level 5.
- **Two feats change an activity without adding one:**
  - Expeditious Search (level 7) halves the time Search takes;
  - Blend In (question 8).

### 12. Analyze Environment and smoke

**No, not through armour. The smoke is seen anyway, and the gauges read the heat and the air.**
- **Through armour.** Analyze Environment detects by itself the environmental hazards the character's armour protects
  against (the packs). Armour's environmental protections do not protect against smoke (GM Core pg. 43). So it does
  not flag the smoke as a danger.
- **The smoke is not hidden.** Everybody sees smoke on the stair. No activity is needed to know it is there.
- **What the gauges do give.** The activity reports how severe a condition is: the temperature, and whether there is
  air (the packs).
  - ◇ So a recruit who reads their gauges learns which floor is hottest and whose air is going. In the fire, that
    is the clock's next step, one round early.
  - In a danger round that is a task, not an activity (question 2): "I check my gauges". No roll is needed.
- **Its requirement holds:** armour with environmental protection, or a field scientist's kit in hand.
- **For the mechanics pass,** not here: armour does not keep out the smoke, so the fire's smoke is a hazard to
  everyone inside.

### 13. How far a pick can go

- **In an exploration round:** any found room the token can reach through found ways, however far.
  - Ten minutes walks a building end to end many times. The round is where they spend it.
  - It can also be **one way into the unknown**: a found door or a stair into blank space, which reaches one new room
    or one new floor, as §5 of `rooms.md` has it. Nobody passes through a room nobody has found.
- **In a danger round:** one move.
  - That is the next room through a found way, or one floor up or down by the stair.
  - It is the danger round's version of a chase's "one obstacle a round" (GM Core pg. 215) ◇.
- **Hustle:**
  - **Exploration round:** no change, because distance is not what a round limits.
  - **Danger round:** a character who Hustles takes two moves and no task. GM Core gives Hustle as the model for a
    strenuous effort of twice the usual actions (pg. 42). Hustle's own limit is ten minutes for each point of
    Constitution modifier, at least ten (the packs), which a fire will not outlast.
  - Carrying a person or a deed box may slow them (Bulk and encumbered). That is the mechanics pass's question.

### 14. The Place piece's syntax

Settled in §2 below.

## 2. The Place piece, and the rooms table

### Who writes what

| | The rooms table (the scene's story) | The Place piece (the scene's mechanics card) |
| --- | --- | --- |
| **By** | the Plot Agent | the Rules Agent, at the scene's mechanics pass |
| **Holds** | every room: its label, floor, what is there, who is there, what happens, where it leads, what there is to find, and how it starts, in the story's words | the same rooms, in the same order, and only their mechanics: what finds each hidden thing, Investigate's check, the magic, the environment, who could notice |
| **Never holds** | a skill, a DC, a degree of success | the story's words, beyond a room's label and the names of things and people |

So each fact is written once. "Hidden: a Tug-Yard Hand knows the coal door" in the table's Starts column is the
story. *Knows · The coal door* in the card is its mechanics.

### The rooms table

The columns are `rooms.md` §8.2's: **Room**, **Floor**, **What is there**, **Who is there**, **What happens**, **Leads
to**, **To find**, **Starts**. I agree with them, with three points for the Plot Agent:

- **Starts: hidden** says what finds it, in the story's words ("a Tug-Yard Hand knows it"; "behind the press"). The
  card turns those words into a Knows, a Check or a DC.
- **To find** names each thing by the name the card will use, so that the two can be matched ("the coal door", "the
  slip").
- **A hidden way** (*(hidden)* after a way in Leads to) is a hidden thing of the room it leaves from, and the card
  keys it there. The coal door is the cellar's.

### The Place piece

```md
- **Place · The Counting House.** Four floors and seven rooms; a round is the fire's, about a minute.
  - **The paper stall.** Nothing to find.
  - **The street door.** Nothing to find.
  - **The stair.**
    - **Notice.** Mr. Nezu.
  - **The ledgers' floor.**
    - **Investigate.** Check · The ledgers.
  - **The wager room.**
    - **Notice.** Abacus.
  - **The cellar.**
    - **Hidden.** The coal door: Perception, standard (18), found by searching; or Knows · The coal door.
    - **Investigate.** Check · The press.
    - **Environment.** Hazard · The fire, last of all.
  - **The outside wall.**
    - **Hidden.** The climb: Knows · A mitflit's way up.
```

*(The numbers are an example of the form, not the scene's: that is its mechanics pass.)*

- **The first line:**
  - the place;
  - how many floors and rooms (`card.mjs` already counts the rooms);
  - what a round is: *a round is ten minutes*, or *a round is \<the danger's\>, about a minute*, naming the Hazard or
    the Clock that drives it.
- **One line for each room, in the rooms table's order,** led by its label exactly as the table writes it. A room
  with nothing writes *Nothing to find.*, so the count holds.
- **Under a room, up to five parts.** A part left out means none of that kind.
  - **Hidden.** Each hidden thing in the room, and each hidden way out of it, separated by semicolons. Each gives its
    name as To find or Leads to has it, then what finds it:
    - a DC in the syntax's words (`Perception, hard (20)`);
    - *its Stealth DC*, naming a Hazard;
    - *the hider's Stealth DC*, naming a Person;
    - or *Knows · …*.
    - Add *only by a thorough search* where the thing is in an inconspicuous place (question 3).
  - **Investigate.** *Check · \<name\>*: a Check piece in the same card, rolled in secret. Its skills are those
    Investigate may use there, its DC is in the syntax's words, and it has all four degrees, the critical failure a
    false lead (question 6).
  - **Magic.** What Detect Magic shows: *magic here*, with the rank and the source of the strongest. *Hidden from
    detect magic* covers an illusion or a hazard that it misses (question 7).
  - **Environment.** What Analyze Environment reads: heat, air, radiation, or a Hazard by name (question 12).
  - **Notice.** Who there might notice an intruder, by name: a Person or Foe in the card or its gallery, whose
    statblock holds the Perception DC. Add *a crowd* where ten or more people stand there (Blend In, question 8).
    The DC is never written here (rule 8).
- **What it reuses.**
  - Every DC is read by `readDcs` as it is today.
  - Every Check, Knows, Person and Hazard named is a piece or gallery entry that the card already judges.
  - Nothing in the Place piece needs a new kind of piece.

### What R1 would test

All of these sit in `card.mjs`, and all warn, never fail, like the count (D78 as changed).

1. **The same rooms.** The Place piece's rooms are the rooms table's, with the same labels in the same order. The
   first line's count of rooms (and floors) matches.
2. **Every hidden thing has what finds it.** Each room that starts *hidden* (or *hidden, its door seen*), and each
   way marked *(hidden)*, has a Hidden entry naming it in its room's line. That entry gives a DC that can be read, a
   Hazard, a Person or a Knows.
3. **Every DC is in range.** Each Hidden DC is GM Core's for its word at the card's level, and lies within GM Core's
   range for that level, as every Check's DC already is.
4. **Investigate is whole.** Each Investigate names a Check in the same card, rolled in secret, with all four
   degrees.
5. **Notice names somebody real.** Each name under Notice is a Person or Foe with a Statblock line, which the
   statblock check already holds.
6. **A round is said.** The first line says what a round is, and a danger round names a Hazard or a Clock that the
   card has.
7. **No numbers in the story.** The rooms table holds no skill with a DC. A DC there is a warning: it belongs in the
   card.

**R1 needs her word.** It is a new check, and D78 as changed says a new check or required field is added only with
Ingram's yes. Her C145 asks for one consistent form from `DEPTH.md` to the stage, and that may count as her yes for
the tests that hold the form together. That is the Boss's to judge, or to ask her. Until then, the syntax can be
written and read by hand.

**What changes in `SCENE-MECHANICS.md`, once the Plot Agent agrees.** The Place row's "lines under it" today ask for
what is there and who is there, in the card. Those move to the rooms table. The row becomes:

> the place, its floors and rooms, and what a round is | one line for each room, in the rooms table's order, led by
> its label: Hidden, Investigate, Magic, Environment and Notice, each only where there is one

## 3. The cellar

**The rules side: the cellar is found by going down the stair, like any floor. What is hidden is its coal door to
the quay.** I recommend the Plot Agent read their table that way.

- **Nothing in the rules makes a cellar secret.** A stair that goes down, in a waterfront building, is in plain sight
  of anybody on it. The table already gives the stair *Every floor; the cellar* in Leads to.
  - A secret floor would need the stair's way down hidden as well, behind a hidden door with its own DC. That is a
    different building from the one `DEPTH.md` describes.
- **A secret floor would hide one of the three choices.** The scene is three things that cannot all be saved: Abacus,
  the ledgers and the press (`DEPTH.md`).
  - GM Core advises leading an investigation with a definite clue, and not asking for a check whose failure stalls
    it (pg. 35). The press, with the Directorate's crest, is the night's strongest lead.
  - Behind a Perception check, many tables would never know there was a third choice to give up. The scene's point,
    that every pair of hands on a stair is a pair not carrying something else, needs the cellar on the plan.
- **The coal door is the right thing to hide.**
  - It is a secret door of the place (question 4): Perception at the scene's level, found by a Searcher's first round
    in the cellar, or a Seek task.
  - A Tug-Yard Hand knows it with no roll, as a Knows.
  - Finding it changes the scene. "The hardest to leave" gets a second way out, to the quay, the moment somebody
    finds it. That is the flourish §5.3 of `rooms.md` describes.
  - It could also be found from the quay side, by somebody outside ◇ (the Plot Agent's to say).
- **Secret floors stay possible elsewhere,** rarely and only where `DEPTH.md` says so (C147). The rules ask only that
  something finds the floor: a hidden way down with a DC, or a Knows. R1's second test holds that.

## 4. What this changes in `rooms.md`, for the Stagecraft and Scene Agent

- **§2.3, Detect Magic.** It tells "magic here" or nothing, with the rank (spell rank 3) and source (rank 4) of the
  strongest. It never lists the auras. §4.4's row says the same.
- **§2.3, Analyze Environment.** Through armour it does not flag smoke. The gauges give the heat and the air.
- **§3.1.** Effect: Scout is in `packs/other-effects`, beside Effect: Follow The Expert. Both are per actor:
  - the Scout effect is removed after one initiative roll, so the module puts it on each person it covers;
  - the Follow the Expert effect asks for a skill and a rank when it is made, so the module fills both in.
- **§4.4, one row more:** a hazard that needs no minimum proficiency gets a secret Perception check for everybody who
  enters its room. A hazard that needs one is checked only for a Searcher of that rank.
- **§4.4, Search:** one check per Searcher per room, plus *only by a thorough search* on a second round. **Found, in
  time** is a GM press for a calm room.
- **§4.4, Investigate:** the player's chosen skill wins, and the best listed skill is only the default.
- **§4.4, Avoid Notice:** secret, against each person under Notice. Society for a character with Blend In, in a
  crowd.
- **§4.7, a danger round:** about a minute; one move and one task; no activities; Seek pressed by the GM; Hustle
  gives two moves and no task.
- **§3.2, one activity,** and a second only for the five feats in question 11.

## 5. One look, one roll (`rooms.md` §4.4), confirmed (28 November, bi-lh3)

**Confirmed, with three points made exact.** The rule is GM Core's own. Its example for Search (pg. 42) is an area
with a secret door of DC 30 and a trap of DC 25, and a Searching character whose one Perception result of 28 finds
the trap and not the door. One result is compared against every hidden thing in the area, hazards among them, and
the door needs another Search for another chance. Hazards (pg. 102) are rolled for each PC on first entering the
area when they need no minimum proficiency, and only for somebody Searching, of the rank they need, when they do.
So a character's one look in a room is one roll, compared against everything they are entitled to notice there.

- **The look is a Searcher's first round Searching in that room,** not their first round in it. Somebody who came in
  doing something else, and Searches there later, gets their look then.
- **The second round, for *only by a thorough search*, is a new look at those things only.** It is not a second
  chance at what the first roll missed: that needs another way (pg. 42), which is the GM's press, *search again,
  another way*.
- **A non-Searcher's look is once a hazard,** on first entering its room, against the hazards that need no minimum
  proficiency, whatever round it is. Coming back into the room is not a new look.

A Seek in a danger round is an action, and a new roll, as the packs have it.
