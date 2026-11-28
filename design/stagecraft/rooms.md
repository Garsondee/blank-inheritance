# Rooms: a floor plan over the scene, for investigation

*A design by the Stagecraft and Scene Agent (card bi-yeu.21; C144 to C147, C149). This is its fourth version, 28
November 2026.*
- *The first, a painted cutaway, was turned down (C145).*
- *The second, on her model, was committed as c9773b99, and her answers to its questions (C146) widened it.*
- *The third took those in, with the research she asked for into SF2E's exploration activities, in the rules and in
  the sf2e system's code (18c2c30a).*
- *This one takes in her answers to the third's four questions (C147), and the Paizo Rules and Mechanics Agent's answers
  to its fourteen (`design/stagecraft/rooms-rules.md`, 6cb78bdb), whose rulings it now follows.*

*The Boss approved the prototype on 28 November and paused the auto-sync. It is built in three stages, each committed
by the Boss (§13).*

## Her words

Ingram, 26 November 2026 (C144):

> Any scene where the objective is investigation needs this level of depth AND we need to add a way into the Foundry VTT
> module and Stagecraft to display simple interior maps so that players can understand that they are looking at
> different rooms and allow players to decide which room to investigate. This simple overlay map version of scenes
> should allow for a single scene graphic and Foundry scene to contain multiple rooms and allow for plot to unfold as an
> investigation or to add complexity to how we setup scenes for the players in the Theatre of the Mind. Lots of scenes
> won't need it, but any scene which has real investigative depth or which asks the players to resolve a complex
> problem would likely benefit from this thinking.

On the first design (C145):

> No. We're not using Midjourney to generate the house plans. We're using simply polygon shapes. We use, for example, the
> front of Manako's tea house as a graphic to show the players arriving at that scene, then we have a mode that slightly
> darkens this graphic and displays the polygon building floor plan ABOVE where the Stagecraft cards are normally. Then
> we allow players to click on rooms and move a small circular version of their token/character into rooms to say where
> they are. We use simple elegant labels to show what that room's purpose is. We allow for rooms to be discovered or be
> hidden. If we try and put too much pressure on Midjourney to produce the correct graphics it just won't work or look
> very good. Hopefully the above approach makes sense to you.

> See my previous answer. We might hide the Stagecraft cards during this moment. If we have a critical dialogue scene we
> might need to have a separate scene setup for it. This whole concept needs careful consideration and a lot of fleshing
> out of the idea, how it will work and how it will be represented in DEPTH.md to keep things consistent.

On the second design's four questions (C146):

> (Cards) A key or button on the GM panel. We don't want cards being distracting when in this mode because instead of
> moving their cards around we now expect players to click on the polygons to move their tokens around. If we are smart
> we would also link this directly into the SF2E exploration actions so that the Book and scene running mechanisms can
> automatically trigger based on what people are doing whilst exploring the building. This needs proper research.

> (Floors) All floors, side by side, labelled but we only reveal floors once the players use the stair to move up or
> down, think about how the unfolding/unlocking of the building plan would make for interesting discovery and
> exploration.

> (Moves) Players should indicate which room they'd like to spend their round doing things in by clicking on it. To
> make things fair between players a good way to do this is to ask all the players at the same time to pick a room and
> I'll ask them what they are doing in each. Some things like exploration activities would automatically trigger and
> might reveal information, otherwise I'll be looking in the Book to see what each room should reveal, why, when and
> how. Again. this needs some serious research and testing.

> (Other people) She pressed "Show them, hideable".

On the third design's four questions (C147, 28 November): she pressed the four recommended answers (§15).

On the Rules Agent's proposal for a check that holds a scene's rooms consistent (C149, 28 November): she pressed "Yes,
warn-only (Recommended)".

## 0. In one page

- **Rooms mode.** A scene with rooms opens on its own picture, the building from outside, with its cards. The GM
  throws one switch, and on every screen the picture darkens a little, the cards go, and Stagecraft draws the building's
  floor plan over it in plain polygons, each room labelled with what it is for. The cards stay hidden while the plan is
  up; a key on the GM's Stage panel shows them for a moment (C146).
- **All the floors, side by side, labelled; each revealed by the stair.** Every floor is a sheet with its name. Only
  the floor the six arrive on is drawn. The others are labelled, blank sheets until somebody takes the stair to them,
  and then they unfold from the stair's landing outwards (§5). The building is a map that fills in as the table
  explores it.
- **The round.** The GM opens a round, and every player picks, by clicking it on the plan, the room their character
  will spend the round in. Everybody picks at once, and everybody sees the others' picks as they come (C147). When the
  GM presses **Go**, all the tokens move together. Then she goes from room to room and asks each what they do (§4). It
  is her standing choice prompt, drawn on the plan: one GM button, a pick from every player, and "Something else"
  always there.
- **Two kinds of round** (the Rules Agent): an exploration round is ten minutes, and the activities run; a danger
  round, such as the fire's, is about a minute, with one move and one task for each character and no activities
  (§4.7).
- **SF2E's exploration activities do some of the work by themselves.** Each token shows its character's activity,
  chosen on the token and saved to their sheet, the sheet being the truth (C147). In an exploration round, as the
  tokens land, some activities trigger on their own:
  - a Searcher's secret Perception check against the room's hidden things;
  - an Investigator's secret Recall Knowledge;
  - "magic here" for whoever is Detecting Magic;
  - a secret Stealth check, and initiative by Stealth, for whoever is Avoiding Notice.
  In any round, everybody who walks into a hazard that needs no special skill to notice gets a secret Perception
  check. The results go to the GM's page alone, beside what each room should reveal, why, when and how. A find appears
  on the plan when she presses to reveal it, or by itself in a scene set that way (C147). Everything else she reads in
  the Book and asks (§2 to §4).
- **People are shown as tokens, and the GM can hide any** (C146).
- **A critical conversation can leave the plan** for a stage of its own, and come back with every token where it was.
- **One form, from `DEPTH.md` to the page to the stage.**
  - The rooms table, in the scene's story, holds the story (the Plot Agent's).
  - The Place piece of its mechanics card holds the mechanics, in a syntax the Rules Agent has settled.
  - The page carries both for the table.
  - The stage's plan holds only shapes.
  - A warn-only check holds the two layers of `DEPTH.md` together (her yes, C149), and tests hold the page and the
    plan to them (§8).
- **The prototype is approved** (28 November): the pure cores and their tests, then the bench, then the playtest rig
  as the GM and two players. Each stage is committed by the Boss, with screenshots, and none of it is on her live world
  (§13).

## 1. What her answers settled, and what they opened

| Her answer | What it settles | What it opens |
| --- | --- | --- |
| Cards: "A key or button on the GM panel" (C146) | The cards are hidden in rooms mode, always. A key on the GM's Stage panel (Stagecraft's controls, docked in the Book's Stage drawer) shows them for a moment and hides them again | The players' hands are on the plan, not on cards. Exploration activities should drive the Book and the stage: research, §2 and §3 |
| Floors: "All floors, side by side, labelled but we only reveal floors once the players use the stair" (C146) | Every floor is a labelled sheet from the start. A floor's contents are drawn only once somebody takes the stair to it | The building unfolding as a discovery, as play: §5 |
| Moves: "ask all the players at the same time to pick a room and I'll ask them what they are doing in each" (C146) | Movement is by rounds of simultaneous picks, not free clicks. The second design's switch of Free, Ask first and Hold is withdrawn | The round's shape, and what triggers by itself when a pick lands: §4 |
| Other people: "Show them, hideable" (C146) | The people in a found room show as round tokens; the GM can hide any | |
| Picks: seen as they come (C147) | Everybody sees the others' picks as they arrive. Nobody moves until the GM presses Go | |
| Finds: on her press (C147) | A find from a secret check is drawn on the plan only when she presses Reveal, after she has described it. A scene can be set so that its finds appear by themselves | |
| Secret floors: rarely (C147) | A floor may be secret, unlabelled until found, only where `DEPTH.md` says so | |
| Activities: on the plan (C147) | Each player chooses their activity on their token, and it is saved to their sheet, which stays the truth | |

## 2. The rules: SF2E's exploration activities, looked up

### 2.1 Where the rules were read

- **GM Core**, from the SRD mirror (`reference/srd/gm-core/646-running-exploration.json`, GM Core pg. 34 to 43, and
  `552-running-a-session.json`, pg. 13).
- **Player Core**, from the SRD mirror (`reference/srd/player-core/326-checks.json`, pg. 392;
  `489-exploration-mode.json`, pg. 430).
- **Player Core's own entries for each activity**, which the mirror does not hold (they are on the site's actions
  catalogue, which was not mirrored). They were read from the sf2e system's compendium, `gamesystems/sf2e/packs/
  actions`, extracted read-only: 228 actions, 37 of them with the exploration trait, all marked "Starfinder Player Core"
  but Research (GM Core) and Host Spirit (Guilt of the Grave World). The compendium gives no page numbers.

What follows is in my words, with the source of each point. The Rules Agent is the decider on every question in §14.

### 2.2 What exploration mode is

- Exploration is free-form, with no rounds. When it matters, its time can be counted in steps of about ten minutes
  (GM Core pg. 34).
- Each player says what their character is generally doing, and the GM finds the activity that matches (Player Core
  pg. 430). An activity says what a character is concentrating on, so that nobody does everything at once. A character
  can change activity whenever they like, and can stop it for a short, single task such as Treat Wounds (GM Core pg. 38).
- Exploration activities assume a character is using actions such as Seek or Interact along the way. A player who wants
  a particular action can ask for it, and the GM decides whether to switch to encounter mode for it (GM Core pg. 34).
- Since nobody acts in turn, the GM can call on each player, beginning with whoever is using the activity that matters
  most to what is in front of them (GM Core pg. 34). That is the order her round needs (§4.5).
- The players choose the party's order, front to back (GM Core pg. 43).

### 2.3 Each activity, and what it means in a room

The right-hand column is now the Rules Agent's ruling (`design/stagecraft/rooms-rules.md`), and ◇ marks that agent's
own calls where the rules leave a thing to the GM.

| Activity | What it does (Player Core, from sf2e's compendium; GM Core advice where noted) | In a room |
| --- | --- | --- |
| **Search** | You Seek carefully for hidden doors, hazards and things, at half speed. When you come across something hidden, the GM makes a free secret Seek for you. GM Core pg. 42: one Perception result is compared against every hidden thing's DC in the area. It shows that something is there, not everything about it. A second chance needs a different approach | Each Searcher's first round in a room: one secret check, rolled by itself, against everything hidden there. A thing in an inconspicuous place, marked *only by a thorough search*, is checked on a second round of Searching there, or on a Seek. A second chance at anything else needs another way: the GM's press **Search again, another way**. In a calm room she may press **Found, in time** instead, with no roll (GM Core pg. 42) |
| **Seek** (the action under Search) | The GM rolls one secret Perception check for you, against the Stealth DC of any hidden creature and the DC of each hidden thing in an area of about 30 feet. A success finds an object's place, or a clue to it | In a danger round, the task that replaces Search: the GM presses **Seek** for a token, and the same check is rolled |
| **A hazard** (GM Core pg. 102) | A hazard with no minimum proficiency is noticed by a secret Perception check for everybody who first enters its area, Searching or not. One with a minimum proficiency is noticed only by a Searcher or Seeker of that rank | Everybody who first enters a room with such a hazard, in any round: a secret check against its Stealth DC |
| **Investigate** | You look for clues at half speed, with Recall Knowledge as a secret check, in any skill that has one, if the GM finds it relevant. GM Core pg. 42: it gives a lead, rarely everything | Each Investigator's first round in a room: one secret Recall Knowledge, in the skill the player chose on their token, or else their best among those the room lists. A critical failure gives the room's false lead |
| **Recall Knowledge** | One question, a secret check, the GM sets the DC. A critical success answers it with more; a critical failure answers it falsely | (Investigate's check) |
| **Detect Magic** | The spell tells only whether magic is there. Heightened to rank 3 it adds the rank of the strongest, and at rank 4 it pinpoints that source. Nobody overlooks an aura at a room's pace. GM Core pg. 41: it never finds an illusion of equal or higher rank, nor a hazard with a minimum proficiency | Each Detector's first round in a room: "magic here", or nothing, with the rank or the source their spell allows. No roll, and never a list of auras |
| **Analyze Environment** | With environmental protection or a field scientist's kit, you check your gauges at half speed. You detect by yourself the environmental hazards your armour protects against, and read how severe they are: the heat, and whether there is air. Armour does not protect against smoke (GM Core pg. 43), so smoke is not flagged as a danger, though anybody can see it | The room's heat and air, read to the GM. In a danger round, "I check my gauges" is a task, with no roll ◇ |
| **Avoid Notice** | A Stealth check, at half speed. If you are Avoiding Notice when an encounter starts, you usually roll Stealth for initiative, which also says whether the enemy notices you. Blend In (Player Core, level 1): Society instead of Stealth in a crowd of ten or more | First entering a room with somebody who might notice: a secret Stealth check against each of their Perception DCs (Society, for a character with Blend In, in a crowd). While it is chosen, initiative is Stealth, and the token says so; the GM may put it back when a fight starts |
| **Scout** | You scout ahead and behind at half speed. At the start of the next encounter every creature in your party gets +1 to initiative (sf2e's "Effect: Scout", removed after the roll) | If a fight starts in the Scout's room, the effect goes on each person in that room, the Scout included, and on nobody elsewhere ◇ |
| **Follow the Expert** | You follow an ally who is at least expert in a recurring skill, and add your level to the check, plus +2, +3 or +4 for their rank (sf2e's "Effect: Follow The Expert", which asks for the skill and the rank when it is made). GM Core pg. 41: usually you can then do no other activity | The follower spends the round in their expert's room, and their pick goes with the expert's. A pick anywhere else ends the following for that round. The module makes the effect with the expert's skill and rank filled in, so nobody sees a prompt |
| **Defend** | Half speed, shield raised; at a fight's start you have Raised a Shield | Nothing in the room. It still counts if a fight starts |
| **Hustle** | Double speed, for Constitution × 10 minutes | An exploration round: no change, because distance is not what a round limits. A danger round: two moves and no task |
| **Repeat a Spell**, **Livestream**, **Recharge**, **Install Upgrade** | A spell kept up, footage recorded, a battery charged, an upgrade fitted | Nothing by itself. Shown on the token, for the GM to use |
| **Skill activities** (Hack, Access Infosphere, Decipher Writing, Repair, Treat Wounds, Gather Information and the rest) | Single tasks | Said by the player in the round, and asked for by the GM from the room's levers, as checks are today. In a danger round, a task |

**One activity at a time,** and a second only when the sheet has one of five feats that say so (§3.1).

### 2.4 Secret checks

A secret check is rolled by the GM, who does not say the result. She describes what it finds (Player Core pg. 392).
GM Core advises keeping each character's Perception, saves and Recall Knowledge skills at hand for exactly this (pg.
13). The module can do that part for her: it knows every recruit's numbers, rolls in secret, and puts the result on
her page.

## 3. The code: how sf2e keeps exploration activities, and what the module may touch

Read in `gamesystems/sf2e/` (sf2e 1.4.1, for Foundry 14; `sf2e.mjs` is one bundled file of 121,390 readable lines)
and `foundryvtt/`. The citation style is design/foundry-technical-reference.md's, as `file:line`.

### 3.1 What is there

| Finding | Where |
| --- | --- |
| A character's chosen activities are `system.exploration`, a list of the ids of the character's own action items that carry the exploration trait. A new character starts with an empty list | `gamesystems/sf2e/template.json:121` |
| The character sheet's Exploration tab lists only the actor's own items with the exploration trait, and marks those whose id is in `system.exploration` as active. **sf2e does not give a character the activities; they must be on the sheet as items** | `sf2e.mjs:24417-24441` |
| The sheet toggles one activity in or out with `actor.update({ "system.exploration": list })`, and clears them all with an empty list. The list can hold several at once | `sf2e.mjs:24753-24758` |
| The party actor's sheet shows each member's active activities, and has a button that clears every member's | `sf2e.mjs:119134`, `sf2e.mjs:119303-119304` |
| The party sheet's "prompt" button asks members for checks through the GM's check prompt, `game.pf2e.gm.checkPrompt({ actors })` | `sf2e.mjs:119310-119311` |
| `game.actors.party` is the active party actor (the `sf2e.activeParty` setting), or else the first party actor. The adventure already uses it (`foundry/party.mjs`, `core/party-overview.mjs`) | `sf2e.mjs:117120-117122` |
| **Nothing else in sf2e reads `system.exploration`**: six uses in the whole bundle, all of them the two sheets. The system records the choice and automates nothing from it | (searched across `sf2e.mjs`) |
| Initiative uses `system.initiative.statistic`, Perception by default. A combatant's initiative falls back to it. Nothing sets it to Stealth when Avoid Notice is chosen | `template.json:15-16`, `sf2e.mjs:26124-26128` |
| Avoid Notice exists as a system action: a Stealth check with the roll option `action:avoid-notice` | `sf2e.mjs:112065-112097` |
| A check is rolled through a statistic, as `actor.perception` or `actor.skills.<slug>`, with `roll({ dc, traits, action, extraRollOptions, skipDialog, createMessage, callback })` | `sf2e.mjs:14959` |
| A check's traits are added to its roll options as they stand | `sf2e.mjs:15047` |
| A check whose options include `secret`, rolled by a GM, goes to a GM-only message, unless the world's "secret checks" metagame setting is on | `sf2e.mjs:19208-19209` |
| That setting is off by default | `sf2e.mjs:114450-114458` |
| A check's roll reports its degree of success | `sf2e.mjs:19163` |
| "Effect: Scout" (`effect-scout`) and "Effect: Follow The Expert" (`effect-follow-the-expert`) are both in the `other-effects` pack. The first is a +1 to one actor's initiative, removed after the roll; the second asks for a skill and a rank when it is made (rooms-rules.md, questions 9 and 10) | `packs/other-effects` |
| The five feats that let a second activity run beside the first are in the `feats` pack: `reflexive-hypotheses` (level 5, Galaxy Guide), `always-on-alert` (6, Player Core), `cautious-trespasser` (9, Galaxy Guide), `arcane-adept` (13, Guilt of the Grave World) and `legendary-sneak` (15, Player Core). So is `blend-in` (1, Player Core), which changes Avoid Notice in a crowd | `packs/feats` |
| Foundry calls the `update<Document>` hook on every client after a change, so a changed `system.exploration` arrives as `updateActor` | `foundryvtt/.../client/data/client-backend.mjs:337` |

### 3.2 What the module may do, safely

Every change goes through Foundry's Document API, as `design/foundry-module-design.md`'s Safety section requires.

- **Read, always:** each party member's `system.exploration` and the slugs of those items (`search`, `investigate`,
  `avoid-notice` and so on); their feats' slugs; their Perception and skill modifiers and ranks; the people's
  Perception DCs from their actors. A change arrives as `updateActor` on every screen, so a token's activity badge is
  always current.
- **Write, on the player's word:** a player chooses their activity on their token on the plan (C147), which is an
  `actor.update({ "system.exploration": [id] })` on their own actor, exactly what their sheet's toggle does. The
  sheet stays the truth: a change made on the sheet shows on the token at once. The plan keeps one activity at a time
  (GM Core pg. 38), and a second only when the sheet has one of the five feats in §3.1, for the pairs that feat allows
  (rooms-rules.md, question 11).
- **Write, by the GM's screen, as the rules say:**
  - Avoid Notice sets the character's initiative statistic to Stealth, and choosing something else puts back what it
    was. The token says so ("initiative: Stealth"), so nothing is changed behind anybody's back.
  - When a fight starts in a Scout's room, sf2e's Effect: Scout goes on each person in that room; sf2e takes it off
    after the roll.
  - Follow the Expert's effect is made with the expert's skill and rank filled in, and taken off when the following
    ends.
- **Roll, on the GM's screen:** a secret check with `traits: ["secret", ...]`, which sf2e itself routes to the GM
  alone. The roll is an ordinary sf2e check, so its chat message carries the outcome, and the roll catcher already
  planned (design/book-follows-the-table.md part 3) records it with the rest.
- **Never:** write a sheet without its owner's or the GM's action; turn on the metagame setting; or keep a second
  copy of what sf2e already holds.

### 3.3 The gap to close: the activities must be on every sheet

Because sf2e lists only a character's own items (`sf2e.mjs:24417-24441`), a recruit who never dragged Search onto
their sheet cannot choose it. The Induction (Session 0) is the place to fix it: a GM key gives every recruit the main
exploration activities from sf2e's compendium, as copies of the compendium's own items. A check in the rig confirms
that each recruit has them.

### 3.4 Kept honest by contract tests

`design/testing-strategy.md` asks for contract tests against the local sf2e tree. A test reads the facts above: that
`system.exploration` is still a list of item ids; that the `secret` option still routes to the GM; that traits still
reach the roll options; that `game.actors.party` still exists; and that the two effects are still in their packs. An
sf2e update that breaks one fails `npm test` before it reaches the table.

## 4. Her round

### 4.1 Its shape

1. **Open.** The GM presses **Where do you go?** on the page's rooms strip. On every player's screen the plan says
   "Pick a room", and the places they can go light up.
2. **Pick.** Every player clicks where their character will spend the round. Each sees their own pick at once, and the
   GM sees all of them as they arrive. A player can change their pick until the round closes.
3. **Close.** When everybody has picked, or when the GM says, she presses **Go**. All the tokens move together, along
   their paths, at once. What the moves find is drawn: rooms entered for the first time, and floors reached by the
   stair (§5).
4. **What triggers by itself** fires as the tokens land (§4.4). Its results go to the GM's page alone.
5. **Resolve, room by room.** The page lists the rooms that have somebody in them, in the order GM Core advises,
   beginning with whoever's activity matters most there. The GM presses **We're here** on a room. It lights on every
   screen, and she asks each person there what they do. Her page shows that room's entry: what is there, who, what
   happens, the levers, and this round's automatic results, with what to tell and the keys to reveal.
6. **The world moves.** Where the scene has a danger with a clock (the fire takes a floor's stair or a floor's air),
   the page shows the clock's step, and she sets it on the plan.
7. **Next round**, or **Back to the stage**.

### 4.2 The pick

- **What can be picked:** a found room the character can reach; a found door into blank space ("I go through"); a
  stair's **Up** or **Down** ("I go up", which is how a floor is reached, §5); **Stay**, for the room they are in; and
  **Something else**, for anything that is not a room. Something else is always there, by her standing rule for every
  group choice.
- **How far** (the Rules Agent, question 13): in an exploration round, any found room the token can reach through
  found ways, however far, or one way into the unknown, which reaches one new room or one new floor. Nobody passes
  through a room nobody has found. In a danger round, one move: the next room through a found way, or one floor by the
  stair. A character who Hustles takes two moves and no task.
- **Fair, as she asked.** Everybody picks at once, so nobody's turn comes first and nobody is left out. Everybody sees
  the others' picks as they come, and nobody moves until Go (C147).
- **Each token shows its activity**: a small badge with the activity's icon. A player chooses it on their token while
  picking, and it is saved to their sheet (C147).
- **Follow the Expert picks itself:** the follower's pick goes with their expert's. A player who picks elsewhere stops
  following for that round.
- **People**: the GM's tokens move when she moves them, at any time.

### 4.3 It is her choice prompt

Her standing rule is that a group choice is the choice prompt: one GM button, every player picks, "Something else"
last, and its close records who went where (`foundry/choice-prompt.mjs`, its header). The round is that prompt, of a
new kind:

- **The same engine.** The prompt already keeps its question and every pick in one world setting. A player's pick
  reaches the active GM through Foundry's queries, and picks are applied one at a time on the GM's screen, so a reload
  brings everything back. The round adds a kind, `rooms`, whose options are the places the plan offers, written from
  the plan, never by hand.
- **Picked on the plan.** For a rooms prompt the player clicks on the plan instead of a button in the prompt's window.
  The window shrinks to one line: "Pick a room on the plan, or Something else."
- **Who builds it:** the prompt is the adventure's (the Book Agent's, beside the Book's own choices). Stagecraft only
  draws the picks it is given and reports the clicks (§11).

### 4.4 What triggers by itself when the tokens land

| When | What happens by itself | Who sees it |
| --- | --- | --- |
| A token enters a room nobody had entered, through a found way | The room is found and drawn, with its label | Everybody |
| A token stands on the plain side of a way hidden from one side only (the quay, outside the coal door) | The way is found and drawn, with no roll | Everybody |
| A token passes a barred way from its bar's side (somebody in the cellar draws the coal door's bar) | The way opens, for anybody, from then on. From the other side it opens only by force, on her press | Everybody |
| A token takes a stair to a floor nobody has reached, or passes one on the way | The floor unfolds (§5) | Everybody |
| A found room's people | Their tokens appear, unless the GM has hidden them | Everybody |
| Anybody first enters a room with a hidden hazard that needs no minimum proficiency (any round) | A secret Perception check against its Stealth DC | The GM |
| A Searcher's first round in a room (an exploration round) | One secret Perception check against every hidden thing there, and every hazard their rank allows. A thing marked *only by a thorough search* waits for their second round there | The GM: who, the total, what it found and what it missed, and what to tell |
| An Investigator's first round in a room with a clue (an exploration round) | One secret Recall Knowledge, in their chosen skill or their best listed one | The GM: the degree, and the room's words for it |
| A Detector's first round in a room with magic (an exploration round) | "Magic here", with the rank or the source their spell allows. No roll. On the Rock, where "the Rock drinks magic", a Detector is told once a room that there is none, and why | The GM |
| Somebody Analyzing their Environment in a room with heat or bad air (an exploration round) | The gauges' reading | The GM |
| Somebody Avoiding Notice first enters a room with somebody who might notice (an exploration round) | A secret Stealth check (Society, with Blend In, in a crowd) against each of their Perception DCs | The GM |
| A fight starts in a room | Scout's effect on each person in the Scout's room; Avoid Notice's Stealth initiative already set; Defend's raised shield | Everybody, as sf2e shows it |
| A room is found for the first time | The page's cue anchored to that room fires (`@room:<id>`): somebody comes on, a sound, a light | Everybody |

**One look, one roll** ◇. A character gets one secret Perception roll for a room in a round, compared with everything
they are entitled to notice there: as a Searcher on their first round, every hidden thing and every hazard their rank
allows; otherwise only a hazard that needs no minimum proficiency. Nobody rolls twice for one look. This is my reading
of the Rules Agent's questions 3 and 5, for that agent to confirm.

**A find is revealed when she says** (C147). A secret check that finds something puts it on her page with **Reveal**.
She describes it, and one press draws it on the plan for everybody. A scene's `rooms` entry may be set so that its
finds appear by themselves. Her other presses are:
- **Search again, another way:** a second check, for a new approach.
- **Found, in time:** a calm room's thorough search, granted with no roll.
- **Seek**, in a danger round, for a token that spends its task on it.

### 4.5 What she reads

Everything that is not automatic is in the Book. For each room the page gives:

- **This round**: who is here and what each is doing, and the automatic results.
- **What the room holds**: what is there, who is there, what happens, what can be found and by what, and where it
  leads.
- **The levers**: the checks and the moments, as every page has them, under the room they belong to.

So when she asks "what do you do?", what each answer can find, and why, when and how, is on the page in front of her.

### 4.6 Automatic, or read: the split

| By itself | Read by her in the Book |
| --- | --- |
| The plan: rooms found by going in, floors unfolding, people appearing | What each room means, and what to say |
| The secret checks that exploration activities call for, rolled and shown to her | Every other check, asked through the room's levers, as now |
| Initiative by Stealth, Scout's bonus, Follow the Expert's bonus | Whether a moment becomes a fight |
| The record of every pick, move, roll and find | The danger's clock, which she sets each round |
| A cue anchored to a room, when it is first found | Whatever the players think of that the page did not |

### 4.7 Two kinds of round (settled by the Rules Agent)

- **An exploration round** is ten minutes, unless the scene says otherwise (GM Core pg. 34; its infiltration
  subsystem lets a scene set its own, pg. 218). The activities run, and a pick may be any found room the token can
  reach, however far, or one way into the unknown.
- **A danger round** is the danger's own step, about a minute ◇: the fire's, which takes a floor's stair or a floor's
  air each round.
  - It is a subsystem's round, not an encounter round, as GM Core's chases (pg. 214) and Victory Points against a clock
    (pg. 206) have.
  - The activities stop. Each character has **one move** (the next room through a found way, or one floor by the
    stair) and **one task** (a check, a Seek, carrying something, a word with somebody), with Something else always
    there.
  - Search is replaced by a secret **Seek**, which the GM presses.
  - A character who **Hustles** takes two moves and no task.
  - What a character was doing before the danger began still counts if a fight breaks out: Scout's bonus, Stealth
    initiative, Defend's shield.
- **When it becomes an encounter:** a fight, or a complex hazard whose routine calls for initiative (GM Core pg. 102
  and pg. 38). Then rooms mode gives way to the fight (§6).
- The plan shows which kind is running ("Round 3 · the fire"), and the Place piece's first line says which a place has.

### 4.8 The record of a round

Each round goes into the Book's record as it happens: the picks, the moves, every automatic check with its degree,
every reveal and who found it, and the danger's step. The debrief can then tell the evening's search round by round,
room by room. That is her "much better record of session", for rooms.

## 5. The unfolding building

### 5.1 What the table sees

- **Every floor is a sheet, side by side, labelled**, from the lowest at the left to the highest at the right, as she
  asked: CELLAR, GROUND FLOOR, FIRST FLOOR, TOP FLOOR. They are all there from the moment rooms mode opens, so the table
  knows at once how big the building is.
- **Only the floor they arrive on is drawn**: its outline and whatever is in plain sight from the door. The other
  sheets are labelled and blank.
- **The way up is drawn.** The stair on the arrival floor shows **Up** and **Down**. A labelled blank sheet and a stair
  that leads to it is an invitation.

### 5.2 How a floor unfolds

- **By the stair.** A floor unfolds when a token's move reaches it by the stair, and a move that passes a floor on the
  way unfolds that floor too, because the character has seen it. The GM can unfold a floor by hand (they look up
  through a hole in the ceiling).
- **From the landing, outwards.** The floor's outline draws in from the stair's landing, as if a sheet were unrolled
  from that corner, in about a second. The landing appears first, then the walls that can be seen from it, then the
  rooms in plain sight, each label settling into place. Rooms found by going in stay blank until somebody does. Calm
  mode keeps the order and drops the motion.
- **A floor can close again.** Smoke fills a floor; the stair to it is blocked. The sheet stays drawn, with the
  condition across it. What was found is never unfound.

### 5.3 What it feels like to play

- **Anticipation.** Four labelled sheets and only one drawn tell the table how much is still to find, and a stair is a
  promise. "Who goes up?" is a real question before anybody has said a word about the building.
- **A blank inside an outline is a question.** The ground floor's outline is drawn, and there is a stretch at the back
  that no room accounts for. A sharp table notices, and sends somebody to find out. The plan rewards looking at it.
- **Every round shows progress.** A round's moves draw something new nearly every time: a room, a door, a floor. The
  table can see what its choices have opened up.
- **Splitting up is a real choice.** Two groups unfold the building twice as fast, and each is on its own. The plan
  shows the cost: one token at the top of a stair that the fire has just taken.
- **A hidden thing found changes the drawing.** A coal door appearing in the cellar wall is a bigger moment than a
  room found by walking into it. It gets a short flourish: a line drawn in with a brighter edge, and a small sound.
- **The plan at the end is the story of the search.** The finished plan, with its tokens where they ended, is a picture
  of what the table did: which floors they reached, what they found, where they were cut off. It can be kept as a
  handout of the evening.

### 5.4 Secret floors

Rarely, and only where `DEPTH.md` says so (C147). A secret floor has no label until something finds it: a hidden way
up or down, with what finds it, as any hidden thing has (R1's second test holds that). The Counting House's cellar is
not one: it is found by going down the stair, and only its coal door is hidden (rooms-rules.md §3), so the press, one
of the scene's three choices, is always on the plan.

## 6. At the table, from start to end

1. **Arriving.** The scene's own picture, its cards and its read-aloud, as any stage.
2. **Into rooms mode.** **Show the rooms**: the picture darkens to about two thirds, a dark olive wash; the cards and
   the party deck's tiles fade out; the plan draws in over the open middle of the screen, clear of the GM Book, the
   sidebar and the chat box. The six's tokens stand at the way in, or where the record already puts a recruit.
3. **Rounds** (§4), and the building unfolding (§5).
4. **A conversation on its own picture.** A room that `DEPTH.md` marks for it has a stage of its own. **Play this
   room** takes the plan down on every screen, so the room is played on the stage, and marks it as the room being
   played. Her rule for the party's deck stands (2026-11-23: only a player's own pull puts their card in the scene), so
   the players whose tokens are in that room pull their own cards, and the GM brings the room's people on from the
   wings as always. **Back to the plan** returns, every token in place. (As built in stage three, the room is played on
   the scene's own stage; a room's own stage, from the scene's `rooms` entry, comes with the first real scene that
   needs one.)
5. **A fight.** Rooms mode closes, as the scene's fight is set up: on the grid, where the Combat Map Agent has a map,
   or on the stage. Scout and Avoid Notice have already done their part.
6. **Back to the stage.** The plan fades; the picture brightens; the cards come back where they stood. The plan keeps
   its state for when it is opened again.
7. **Another day.** What the six found in a building stays found, and a later scene at the same place opens with it.

## 7. How it looks

- **The plan**: fine tan walls on rooms filled with the dark olive at about half strength, so the darkened picture shows
  through; the building's outline a little stronger. The scene's own picture stays the ground of it: darkened by about a
  third, under sheets of paper about a third opaque (stage two's bench, over the tea house at night). Doors are gaps with
  a small tick. A stair is drawn with treads and its **Up** and **Down**. An exit is a gap in the outline with a short
  arrow and the outside place's name. A place outside is dashed. Plain polygons and straight lines.
- **Sheets**: each floor's name above its sheet in letter-spaced small capitals. An unrevealed sheet is the same paper,
  blank but for its name.
- **Labels**: what each room is for, in the restyle's panel-legend face (`--bi-font-plate`), tan, small capitals,
  never under 14 px. A second, smaller line holds a condition (SMOKE) or a state (LOCKED, SEARCHED). **A label is fitted
  inside its room** (`core/rooms-draw.mjs#fitLabel`): at the room's top first, as a plan names its rooms, which leaves
  the room below for its people; then at its most open point, the one farthest from its walls, so that a room wrapped
  round a stair is not labelled on top of the stair (`core/rooms.mjs#labelPoint`); on one line, then two, then with
  tighter letter-spacing, and always clear of a stair's Up and Down. **A label that still does not fit gives way to a
  small numbered key** in the room, read in a legend just below the sheets (KEY ① KIOSK ② QUAY).
- **A stair or a climb is drawn as treads and has no word**: its landing is too small for one, and it is plain to see;
  its name is on its buttons ("Stair, first floor"). Each flight says only **Up** or **Down** from each drawn end (Up at
  the lower landing, Down at the upper), never where it leads. **Up and Down stand inside the landing** at that end when
  they fit; else just past that end, or beside the landing; else, on a landing too narrow for the word, the arrow alone
  (▲, ▼) inside. They lie on another room only when nothing clear is left, never on another chip, a label or a key, and
  never off their sheet. On a landing with people on it they step outside, if that lets more of the people be seen. A
  blocked flight's chip is drawn with a cross (✕ UP).
- **Tokens**: circles about 44 px across on a 1080 screen, the character's own token picture ringed in their player's
  colour, with a small activity badge at the lower right. The GM's people have a thinner tan ring. Tokens keep clear of
  labels, keys and chips. **A small room shrinks its tokens**, down to 22 px, before anybody is hidden
  (`core/rooms.mjs#tokenSpots`). **On open ground outside, people stand round their place** at their own size, in front
  of it first, then beside it: inside its sheet, off every room and off the building's outline. When there is no room
  round it, every sheet grows a strip at its foot for them, up to three rows. **Whoever still cannot be seen is
  counted**, "+n" on the last spot the room had, never silently dropped.
- **Nothing leaves its own sheet**: no label, key, chip, token or "+n". The sheets are as large as the building needs and
  sit centred in the screen's open middle, the picture round them.
- **What the screens give, measured on the bench** (the test house, four floors side by side, 17 by 26 metres on its
  largest floor):

  | Screen | The plan's box | Scale | What gives way |
  | --- | --- | --- | --- |
  | A player at 1920 by 1080 | 1510 by 970 | 19.3 px a metre | Nothing: every label on one line, everybody at full size |
  | A laptop at 1280 by 720 | 870 by 610 | 9.9 px a metre | Two-line labels; keys for the kiosk and the quay; Down as ▼ on a narrow landing; the six at the kiosk in a strip at the sheets' foot |
  | The GM at 2560 by 1271, the Book open | 1430 by 1161 | 18.1 px a metre | Nothing |

  At 9.9 px a metre a four-metre stair is 40 px, too narrow for DOWN at 14 px. A real plan's rooms should be at least
  five metres across where a label matters, or the laptop's players read it from the legend.
- **Picks**: every pick is a dashed ring in its player's colour, seen by everybody as it comes (C147); a player's own is
  a little stronger. **A room picked is marked on the spot its picker will stand on**, so that two picks of one room stand
  apart. A way picked (a stair's Up, a door into the unknown) is marked on its chip or on the way, at the picker's end,
  and a second pick of the same way is a ring round the first. On Go, the tokens glide to their places.
- **The room being played** has a bright edge and a little light inside, and the rest dim a little.
- **Conditions**: smoke a slow grey haze, fire a warm glow, a blocked way a cross, a locked one a small lock. Calm mode
  keeps the colours and drops the movement.
- **The colours and the type come from the adventure's skin**. Stagecraft draws a plan in neutral greys, and the
  adventure gives it the olive and tan. The CSS / Style Agent owns the restyle, so the final look goes to that agent,
  through the Boss, before it is built.

## 8. One form, three levels

The heart of what she asked for (C145): one form, kept consistent from `DEPTH.md` to the page to the stage, each fact
written once, and tests holding the other levels to it.

### 8.1 Who writes what, once

| The fact | Written once, in | By | Held equal by |
| --- | --- | --- | --- |
| That a scene has rooms, and in which place | `DEPTH.md`: the scene's **rooms table** | Plot Agent | R2, R4 |
| Each room's label (what it is for), its floor, what is there, who is there, what happens, where it leads, what can be found, and how it starts | the rooms table | Plot | R1, R2, R3 |
| Each check in a room, with its skills, DC and four degrees; what each exploration activity finds there; the people's DCs to notice an intruder | `DEPTH.md`: the **Place** piece of the scene's mechanics card | Rules Agent | R1, R2 |
| Which rooms are played on their own picture | the rooms table ("on its own picture") | Plot | R2, R4 |
| What a round is (an exploration round, or the danger's) | the mechanics card (a Clock, or the Place piece's first line) | Rules | R2 |
| Where the building stands, and its footprint | `ledger/places.md` and the map's building index | Map Agent | R5 |
| Each room's shape, each floor's sheet, where doors and stairs sit, where labels go | the plan file | Stagecraft and Scene Agent | R3, R5 |
| Cards hidden, darkening, which picture is under the plan | `stages.json` and `ART.md` | Stagecraft and Scene; Midjourney | R4 |
| What the GM reads at the table, and what the automatic checks need (their DCs and their words) | the page's `## Rooms`, and `room:` on its levers and people | Book Agent | R2 |
| At the table: what is found, conditions, who is where, the round | the building's scene, in Stagecraft's flags, and the choice prompt's setting | (the table) | |
| Afterwards: every round, pick, roll and find | the Book's record, per place | (the table) | read by the debrief |

Two rules follow:

- **The page and the plan never invent a room.** A room exists because `DEPTH.md` keys it.
- **The plan file holds no story words.** It has ids and shapes. The labels come from the page, which takes them from
  `DEPTH.md`.

### 8.2 In DEPTH.md: the rooms table and the Place piece

**Settled by the Paizo Rules and Mechanics Agent** (`design/stagecraft/rooms-rules.md` §2), for the Plot Agent to agree
through the Boss. Each fact is written once: the story in the rooms table, the mechanics in the Place piece.

**The rooms table, in the scene's story (the Plot Agent's).** It keeps the Plot Agent's own keyed rooms for Chapters 3
and 4 (`story/proposals/C144-chapters-3-and-4.md`), with two columns renamed and one added:

| Column | What it holds |
| --- | --- |
| **Room** | Its label: what the room is for, three words at most, the same in every scene at that place |
| **Floor** | *Cellar*, *Ground*, *First*, *Second*, *Top*, *Roof*; *Every floor* for a stair through all of them; *Outside* for a place outside the building; *Outside, every floor* for something like an outside wall |
| **What is there**, **Who is there**, **What happens** | As the Plot Agent writes them |
| **Leads to** (was Connects to) | Each place one move away, by its label; *Every floor* for a stair; *by* a named door or a climb (*the quay, by the coal door*); *(hidden)* or *(locked)* after a way that is |
| **To find** (was What can be searched) | What there is to find, named as the card names it ("the coal door", "the slip") |
| **Starts** | One of: *discovered* (in plain sight, once its floor is reached); *found by going in*; *hidden*, with what finds it in the story's words; *hidden, its door seen* (the Plot Agent's "glimpsed": the way is found, the room is not); *when the record says* what (the cells) |

A room played on its own picture says so in What happens: *on its own picture*. The table never holds a skill, a DC or
a degree. A hidden way is a hidden thing of the room it leaves from: the coal door is the cellar's.

**The Place piece, in the scene's mechanics card (the Rules Agent's).**
- **Its first line**: the place, how many floors and rooms, and what a round is (*a round is ten minutes*, or *a round
  is the fire's, about a minute*, naming the Hazard or the Clock that drives it).
- **Then one line for each room**, in the table's order, led by its label. A room with nothing says *Nothing to find.*
  Under a room, up to five parts:
  - **Hidden**: each hidden thing and hidden way, with what finds it: a DC in the syntax's words, a Hazard's Stealth DC,
    a hider's Stealth DC, or a *Knows*, and *only by a thorough search* where that applies. A way may be hidden from one
    side only (*hidden from inside*): the coal door is hidden in the cellar and a plain iron hatch from the quay, found
    with no roll by anybody who goes round to look. A way may be *barred* on one side: it opens from that side only, and
    from the other only by force (the Plot Agent, 28 November);
  - **Investigate**: a secret Check of the same card, with its skills, its DC and four degrees, the critical failure a
    false lead;
  - **Magic**: what Detect Magic shows (magic here, and the strongest's rank and source), or *hidden from detect magic*.
    Detect Magic works as the rules say in the city. On the Rock, "the Rock drinks magic", so the island's rooms have no
    Magic part, and a place there says so once for all its rooms (the Plot Agent, 28 November);
  - **Environment**: heat, air, radiation, or a Hazard by name;
  - **Notice**: who there could notice an intruder, by name, whose statblock holds the Perception DC, and *a crowd*
    where ten or more people stand.
- The full example, the Counting House's, is in rooms-rules.md §2.

**The check that holds the two layers together (R1)** is warn-only, by her yes (C149). It has the seven tests of
rooms-rules.md §2:
1. the same rooms in both layers;
2. every hidden thing found by something;
3. every DC in range;
4. every Investigate whole;
5. every name under Notice somebody real;
6. a round said;
7. no numbers in the story.

It goes into `card.mjs`, with the Place row of `SCENE-MECHANICS.md`, once the Plot Agent agrees the split.

**What the module reads** is not `DEPTH.md`, which is not shipped, but the page's `## Rooms`. The Book Agent carries
the Place piece's five parts there (§8.3), and R2 holds them to it.

### 8.3 On the GM Book page

The Book Agent's page gains one section, `## Rooms`, and one kind of line, `room:`. In the page's own style, and for
the Book Agent to settle:

```md
## Rooms
place: at-counting-house
arrive: the paper stall
round: the fire, about a minute
finds: on her press

### The cellar {#cellar}
floor: cellar
starts: discovered
leads: the stair; the quay, by the coal door (hidden)
here: A seal press bolted to the floor, with a crest in its casting.
hidden: the coal door | perception 18 | knows: tug-yard-hand | reveals: coal-door | tell: A coal door behind the press, to the quay.
investigate: the press | crafting, society | 16 | (critical success) | (success) | (failure) | (critical failure: a false lead)
environment: heat, rising; air, thin
```

- **The `{#id}`** is the label made into an id by rule (*The cellar* gives `cellar`), the same rule the tests apply to
  `DEPTH.md`, so nobody chooses ids by hand.
- **The five parts** of the Place piece become five kinds of line: `hidden:` (what, by what DC or Knows, what it
  reveals on the plan, and what to tell), `investigate:`, `magic:`, `environment:` and `notice:`. They are what the
  automatic checks need. R2 holds them to the Place piece.
- **`finds:`** at the head is the scene's setting for finds: *on her press* (the usual), or *by themselves* (C147).
- **`room:` on the page's other pieces** (levers, people, cues, landings) groups them under their rooms. A person's
  `room:` is where they are when the scene opens.
- **The ticks** get one key for each room, `room:<id>`. A cue anchored `@room:<id>` fires when that room is first found,
  by the same machinery as the stage following the Book.
- **The keys**, at the head of `## Rooms`: **Show the rooms** and **Back to the stage**; **Where do you go?** and
  **Go**; on each room **We're here**, **Reveal**, **Search again, another way**, **Found, in time**, **Seek** (in a
  danger round), and **Play this room** where it has a stage.

### 8.4 In the stage's data

- **The plan file**, one per place, shared by every scene there:
  `module/blank-inheritance/stagecraft/plans/<place id>.json`. Floors (each a sheet, in order), rooms (each with its
  floor, or its floors for a stair or an outside wall, and a shape on each), ways (door, stair, exit, window, climb, with
  where each sits on a wall), and outside places. Ids and shapes in metres, and no story words.
- **The outline from the map.** The map's building index holds every building's footprint
  (`data/map/buildings-index.json`; the Counting House is building `c0c125c375369c87`, 240 m², and Shigure-an
  `0b95d637fdf37455`, 118 m²). A small tool turns a footprint into metres, so the building on the plan is the building
  on the Atlas.
- **A room through several floors** (the Counting House's stair; its outside wall) is one room in the story and one id,
  with a shape on each floor it reaches: a landing. A token on it stands on one landing. A condition can be set on one
  landing ("the stair is alight above the first floor"), which is how the fire takes a floor's stair.
- **The stage's `rooms` entry** in `stages.json`: the plan's id, how dark the picture goes, and the room stages for
  conversations on their own picture.

### 8.5 Live state, and the record

- **At the table** (as built in stage three), the adventure keeps the plan's state, and Stagecraft draws what each
  screen is given. One world setting, `roomsLive`, holds the building on the screen: its scene and plan, which floors
  are unfolded, what is found and revealed, the ways' states, conditions, who is where, the room being played, the round
  and what each character has already tried where. Its one writer is the GM's screen; every screen redraws from it when
  it changes, as the choice prompt's does. The round's picks are the choice prompt's, in its world setting; a player's
  click is a request to the active GM, judged there. It holds ids and places, like the plan file, and no word of what
  is hidden. (The design first had Stagecraft keep this on the scene; stage two built Stagecraft to draw what it is
  given, so the adventure keeps it, beside the round it belongs to.)
- **What a secret check found** never enters a world setting: it is kept on the GM's own browser (`roomsDesk`, a client
  setting) and shown on her desk, with what to tell, until she reveals it. Foundry hides another user's whisper from
  the screen but still sends it, so nothing GM-only is put where every screen holds it.
- **For the record**, every change goes into the Book's record as it happens (§4.8), and the Book's export brings it
  home for the debrief.
- **Between visits**, the record keeps per place what the six have found, and the bridge hands it to the stage when a
  scene there goes live. The episode reset does not clear it. Where in the record it lives is the Book Agent's to say.

### 8.6 The tests that hold it together

| Test | What it holds | Where | Built by |
| --- | --- | --- | --- |
| **R1** | The two layers of `DEPTH.md` agree: the rooms table and the Place piece, by rooms-rules.md §2's seven tests. Warn-only, by her yes (C149) | `story/tools/card.mjs` | the Rules Agent, once the Plot Agent agrees |
| **R2** | The page's `## Rooms` matches its scene: the same rooms, floors, ways and starts; its five kinds of line match the Place piece; every person's `room:` matches who is there | beside the Book's page tests | Book Agent |
| **R3** | The plan matches the page: a shape for every room on each of its floors, an opening for every way, of the right kind and hidden alike; nothing more | `test/rooms-plan.test.mjs` | Stagecraft and Scene |
| **R4** | The stage matches both: its plan exists; each room on its own picture has its stage; the plan's place is in `ledger/places.md` | `test/rooms-plan.test.mjs` | Stagecraft and Scene |
| **R5** | The plan is drawable: rooms inside their floor's outline, none overlapping, doors on shared walls, exits on the outline, every label fitting at 14 px on a 1280 by 720 screen, the outline within 15% of the map's footprint | `test/rooms-plan.test.mjs` | Stagecraft and Scene |
| **R6** | Stagecraft's rules: reachability through landings and found ways; what a pick may target in each kind of round; floors unfolding by the stair and on the way; a player's view never holding anything unfound (serialised and searched) | `module/stagecraft/test/rooms.test.mjs` | Stagecraft and Scene |
| **R7** | The round and the activities: a round opens, takes one pick per player and Something else, and closes into moves; each activity triggers exactly what §4.4 says, once where it should be once; one look, one roll; a secret check is always secret | `test/rooms-round.test.mjs`, `test/rooms-explore.test.mjs` | Stagecraft and Scene |
| **R8** | The sf2e contract of §3.4 | `test/tier3-sf2e-exploration-contract.test.mjs` | Stagecraft and Scene |

R3 to R5 wait for the first real plan. The prototype builds R6 to R8 (§13).

### 8.7 What changes in the team's line (TEAM.md, for the Boss)

- **Stage 2** asks for "a top-down map ... wherever the card has a fight or keyed rooms". Keyed rooms now ask for a
  room plan; a top-down map stays for fights on the grid (D146). The mechanics pass also writes the Place piece's
  exploration lines.
- **Stage 4** adds: *its room plan (Stagecraft and Scene), wherever the scene keys rooms.*
- **Stage 5** adds the page's `## Rooms` (Book).
- **Stage 6** adds, for a scene with rooms: a round with a split party, a floor unfolded by the stair, a Searcher's
  secret find revealed, and rooms mode in and out, in the rig (QA).

## 9. The case: the Counting House, in the Plot Agent's rooms

*Episode Six. The rooms are the Plot Agent's, from `story/proposals/C144-chapters-3-and-4.md`; the rules are the Rules
Agent's, from rooms-rules.md; what I add is how they play on the plan.*

**The rooms.**
- The paper stall (outside, discovered).
- The street door, with its three brass plates (ground, discovered).
- The stair, the one stair through every floor, with Mr. Nezu coughing on it with his deed box (every floor,
  discovered).
- The ledgers' floor (first, discovered).
- The wager room, with Abacus, who will not leave his book (top, discovered).
- The cellar, with the press and its slip (cellar, discovered once somebody goes down), and its coal door to the quay
  (hidden from inside: a Tug-Yard Hand knows it; from the quay, a plain iron hatch, barred inside).
- The outside wall, its drainpipes and every floor's window, which a mitflit recruit can climb unseen (outside, every
  floor, hidden).

The fire takes a floor's stair or a floor's air each round, and the cellar burns last.

**The cellar** (settled, rooms-rules.md §3). It is found by going down the stair, like any floor, and only its coal door
is hidden. That door is a secret door of the place, at the scene's level DC. It is found by a Seek in the fire (or a
Searcher's first round there, before it), and a Tug-Yard Hand knows it with no roll. A secret cellar would hide one of
the scene's three choices.

**The coal door from the quay** (the Plot Agent, 28 November). From outside it is a plain iron hatch at the foot of the
wall, with no roll for anybody who goes round to the quay to look: their token standing there draws it. It is barred
inside, so from the quay it opens only by force (her press) or when somebody in the cellar draws the bar by going
through it. It is a way out for two: one in the cellar, one on the quay. The plan says both in two words on the way,
`hidden: "b"` (hidden from its cellar side) and `bar: "b"` (barred on that side); the stage-two bench plays it, with a
recruit on the quay finding the hatch, drawn barred.

**How it plays: the fire's rounds are danger rounds** (one move and one task each, no activities, Seek in place of
Search).

1. The scene opens on its own picture, the building from the street at night (the Midjourney Agent's, from `ART.md`).
   Rooms mode: four sheets, CELLAR, GROUND, FIRST, TOP.
   - GROUND is drawn: the street door, the stair's foot with **Up** and **Down**, the paper stall outside.
   - Mr. Nezu's token is on the stair.
   - If a recruit was at the evening's wager, their token is already on TOP, and TOP is drawn, because they are in it.
2. The plan says "Round 1 · the fire". The GM presses **Where do you go?**. Everybody sees the picks arrive:
   - two pick **Up**, and one picks **Down**;
   - one picks the stair, to take Mr. Nezu's box;
   - the mitflit recruit's player picks Something else, and says they climb the outside;
   - one stays at the paper stall.
3. **Go.** The tokens move together, one move each:
   - FIRST unfolds from the stair's landing as two tokens reach it, and the ledgers' floor appears with it.
   - The cellar unfolds as one token goes down, with the press in it.
   - The GM reveals the outside wall for the climber, whose token goes onto it.
4. **Tasks.** The recruit in the cellar spends their task on a Seek. The GM presses **Seek**, a secret Perception check
   is rolled against the coal door's DC, and her page says what it found. She describes it; **Reveal**, and the coal
   door is drawn in the cellar wall, with its flourish. If that recruit is a Tug-Yard Hand, the door is on her page
   before any roll, theirs to tell.
5. **Resolve:** she presses **We're here** on the ledgers' floor, then the stair, then the cellar, then the wall,
   asking each what they do. Abacus's refusal is played on the plan, because it is short and in the smoke: no stage of
   its own.
6. **The fire moves:** she sets SMOKE on FIRST and blocks the stair's flight above it. Everybody sees who is cut off,
   and the climber's way up the wall is now the one way to TOP.
7. Round 2, and so on, to the end. The record holds every round. The finished plan, with the stair blocked above the
   first floor, is the story of the night.

## 10. The other shapes in the Plot Agent's list

- **The Blue Pigeon** (Episode Five), a cellar club under a pawnshop. It has a door seen at the side of the stage into a
  back room not yet found (*hidden, its door seen*); a hidden cloakroom for hidden people; and **Madam Suzume's
  conversation, which may want its own picture**: **Play this room** on the stage, and back.
- **The cells** (Episode Seven), two places and two plans. A cell is hidden until the record says its person is held
  (*when the record says*), so the plan is drawn from the campaign itself. Ten minutes a cell: an exploration round.
  Hirata's and Nozomi's conversations may each want their own picture.
- **The Works Yard** (Episode Six) and **the scrapyard** (Episode Seven) are outdoor places and fights: areas rather
  than rooms, on one sheet, OUTSIDE. The plan works the same way, and the fights go to the grid or the stage, as their
  scenes say.
- **The booking office** (Episode Eight): two rooms over a tram stop, a hidden tram roof out of the back window, and a
  conversation too short for its own picture.
- **Shigure-an, Mr. Manako's tea house**, her own example, is not keyed yet. When its scenes reach the line, it is two
  sheets, GROUND and UPSTAIRS, and the conversation at the corner table upstairs is the kind that has its own picture.

## 11. The parts to build

**Stagecraft**, a module of its own, knows plans, floors, rooms, ways, tokens and picks, and never the Book, sf2e or
Kurose. The boundary test holds it.

- `core/rooms.mjs`, pure (**built in stage one**): the sheets laid out in the room the screen leaves; reachability
  through found ways and landings; what a pick may target; floors unfolding, on arrival and on the way; conditions on a
  room, a landing or a floor; token places in a room, clear of its label; the player's view, with everything unfound
  left out. Its words are generic (plan, floor, room, landing, way, token), with nothing of the campaign in it.
  - A position is a **landing**, `room@floor`. A stair or an outside wall is one room with a landing on each floor it
    reaches, and the file makes its flights itself.
  - A player's screen knows a way into the unknown only by its number (`way:<n>`), in a pick, an option or the view, so
    no id names a room nobody has found. The GM's view has every id.
  - `targetsFor`, `resolveMoves`, `reveal`, `setWayState`, `setCondition`, `placeToken`, `setFocus`, `viewFor`,
    `layoutSheets`, `labelPoint`, `tokenSpots`, `checkPlan`; every one returns a new state and changes nothing it is
    given.
  - Stage two added a way hidden from one side only (`hidden: "a"` or `"b"`, found by a party token standing on its
    plain side) and a bar (`bar: "a"` or `"b"`: the way starts `barred`, opens from that side, and from the other only
    by her press); people outside standing round their place, inside their sheet (`tokenSpots` with `around`); and a
    strip at the sheets' foot and room for the legend in `layoutSheets` (`foot`, `reserve`).
- `core/rooms-draw.mjs`, pure (**built in stage two**): the plan drawn for one seat, as SVG markup built from `viewFor`
  (so a player's drawing is leak-safe), with where every token and pick stands and a report of how it fitted (§7):
  labels fitted or keyed, Up and Down placed, people placed or counted, the legend, and nothing off its sheet. It takes a
  measure of a word's width (the page's canvas in Foundry, an estimate in the tests).
- `foundry/rooms.mjs` (**built in stage two**, behind the switch): the drawing put on the page as a layer above the
  stage's canvas and below Foundry's own windows, in the open middle the margins leave, with a dark wash; tokens kept
  from one drawing to the next so that a move is a glide, each wearing the badge its caller gives; what is new marked to
  unfold or glow (none of it in calm mode); where this screen's player may go lit while a round is open; and a press on
  a room, a way, a stair's chip or a token said as `stagecraft.roomClicked`. While the plan covers the stage the cards are
  hidden and the stage draws once, then not at all. **The GM's key for the cards is in her own panel** (stage three,
  C146: "A key or button on the GM panel"): a bar at the top of Stagecraft's controls, docked in the Book's Stage drawer,
  shows them under the plan for a moment; the Stage key wears a mark while the plan is up.
- `api.rooms` (0.24.0): `on`, `allow`, `show`, `update`, `hide`, `peekCards`, `showing`, `drawn`, and `core` (the pure
  functions above, with `indexPlan` and `landingVisible`, so that the adventure keeps the state and Stagecraft only draws
  it). The hook `stagecraft.roomClicked`. The design's `roomsChanged` and `roomPlay` hooks proved unneeded: the adventure
  keeps the state and plays the room itself.
- **The switch.** Rooms mode cannot be shown until it is allowed: Stagecraft's own switch is off (`ROOMS_SWITCH`); a
  calling module allows it on its screen (`api.rooms.allow`), and a bench page for itself (`?rooms=1`). The adventure
  allows it only while its world setting `roomsMode` is on, which is off by default and kept across a reset, so that a
  deploy never shows the table half a feature (the Boss, 28 November).

**The adventure:**

- `core/rooms/round.mjs`, pure (**built in stage one**): the round, as a kind of the choice prompt, using its own
  core (`openPrompt`, `applyPromptPick`, `promptTally`, `settlePrompt`): open, picks (refused with a reason when the
  character cannot make them), Something else, Follow the Expert's picks, close into moves, and the resolve order. Its
  buttons name a stair's landing by its floor ("Stair, first floor"), a flight by the floor it reaches when a player
  may see that floor ("Up the stair to the first floor"), and a way into the unknown only as a way.
- `core/rooms/explore.mjs`, pure (**built in stage one**): given the page's rooms, the tokens' places and activities,
  and what each has already tried where, the checks to roll and the facts to show (§4.4); and, given a total and the
  die, what it finds, by Player Core's degrees (pg. 393). It also holds one activity at a time and the five feats, Scout's
  cover, Follow the Expert's effect, Stealth initiative, and the GM's presses (Seek, Search again, Found, in time).
- `core/rooms/live.mjs`, pure (**built in stage three**): the live record (§8.5); a scene's `rooms` entry made plain; the
  party as the plan has them; what every screen draws for each token (the badge of what they are doing); the round's
  picks as the plan marks them; **a press on the plan made into the pick it means**, from where the player's character
  stands (a stair's chip is "this flight, from here": the landing at its far end once drawn, the way itself while it
  leads into the unknown); the GM's desk; and the record's lines.
- `foundry/rooms/` (**built in stage three**): `live.mjs` (the settings: `roomsMode`, `roomsLive`, and the GM's own
  `roomsDesk`), `party.mjs` (the party from the players' characters, their activities read from the sheet, the one write
  a player makes), `table.mjs` (every screen's drawing; a press made into a pick, sent to the active GM and judged
  there; on the GM's screen the round, Go, the secret checks, Reveal, We're here, Search again, Found in time, Play this
  room, and the record), `desk.mjs` (the GM's desk, the stand-in for the page's keys, opened by itself on a scene with
  rooms while the switch is on) and `activity-menu.mjs` (a player's activity, chosen on their own token). A secret check
  is rolled through sf2e's own statistic with the `secret` trait (sf2e keeps only action traits, and `secret` is one: R8
  holds it) and the GM-only message mode as well, so it stays secret even if a trait were ever dropped. Stealth
  initiative, Scout's and Follow the Expert's effects are computed by the core (explore.mjs) and wait for the first fight
  in rooms mode to be applied.
- `foundry/stagecraft-rooms.mjs` (**built in stage three**): rooms mode's half of the one bridge (rule 3 of the boundary
  test: only `stagecraft-*.mjs` may name the module): allow, draw, take down, the press, the plan's file
  (`stagecraft/plans/<id>.json`) and a scene's `rooms` entry.
- The choice prompt (`foundry/choice-prompt.mjs`) learned kinds: a prepared prompt, a judge for each kind on the GM's
  screen, and for a rooms round a player's window of one line ("Pick a room on the plan, or Something else") in the
  corner, off the plan.
- Still the Book Agent's: the page's `## Rooms`, its keys (which will call the desk's functions) and the record's place
  for what the six found at a place between visits.

**Versions**: Stagecraft 0.24.0. **Known traps** (`.claude/rules/stagecraft.md`): the host's Escape handler is on
`document`, capture, so the plan's menu listens on `window`, capture; bench checks on SwiftShader; rebuild the bundle
before any live Foundry check.

## 12. What it costs on her graphics card

- **The plan** is drawn by the browser, not the 3D renderer: a few dozen polygons, lines and labels, and at most a dozen
  small round pictures, redrawn only when something on it changes. The unfolding and the tokens' walks are the
  browser's own transitions.
- **The stage underneath stops drawing** while the plan covers it: an ordinary stage draws about 20 times a second when
  nothing moves (`core/pace.mjs`); under the plan it draws once, and then not at all.
- **The automatic checks** are ordinary sf2e rolls on the GM's screen, a handful a round.
- **So rooms mode costs less than the stage it covers.** The bench measures it on SwiftShader as a relative number. Her
  real GPU is measured only with her OK.

## 13. The prototype (approved, 28 November)

On the bench and in the playtest rig on 30100 only, never on her live world and never on the local world on 30000.
The rig is held by this agent alone for the prototype, until it reports. Rendering is on the CPU (SwiftShader); her
GPU is used only with her OK, since she games on it. The bundle is rebuilt before every Foundry check. The auto-sync
was paused by the Boss before step 1. Each stage stops for the Boss's commit, with screenshots it can show her.

1. **The pure cores and their tests** (stage one):
   - Stagecraft's `core/rooms.mjs`;
   - the adventure's `core/rooms/round.mjs` and `core/rooms/explore.mjs`;
   - R6 and R7's tests, on a test fixture of the Counting House's shape (four floors, a stair through all of them, an
     outside wall, a hidden coal door), never shipped;
   - R8's contract test against the local sf2e tree.
   The Place piece's final syntax is the Rules and Plot Agents' to settle, so the prototype reads its own fixture, in
   the shape of §8.3's page lines.
2. **On the bench** (stage two, **built**): the plan over a real 2.0 stage picture (the tea house at night), darkened,
   with the cards hidden, behind Stagecraft's switch (§11). `tools/stagecraft/bench/rooms-check.mjs` plays it on a GM's
   screen and a player's, at 1920 by 1080 and 1280 by 720, with stand-ins for Foundry's controls, sidebar and lower
   interface, and for the adventure's skin. Screenshots (`reviews/stagecraft/rooms-stage2/`):
   - rooms mode in, the six at the kiosk;
   - a round's picks, seen as they come;
   - **Go** and the moves, the cellar and the first floor unfolding from their landings;
   - a way hidden from inside found from its plain side (the hatch on the quay), drawn barred;
   - smoke on a floor, a blocked flight, the room being played;
   - the GM's screen, with the whole building;
   - the cards' key;
   - rooms mode out.
   The drawing rate under the plan, against without it: the stage is drawn no times in 2.5 seconds under the plan, and
   draws its cards again the moment the plan goes or the GM peeks.
3. **In the rig, as the GM and two players** (stage three, **built**): `tools/stagecraft/rooms-rig-check.mjs`, real
   Foundry 14 and sf2e 1.4.1 on the playtest rig's port 30100, three browser contexts (the GM at 1920 by 1080, a player
   at 1920 by 1080, a player on a 1280 by 720 laptop), real pointer presses, SwiftShader only. Two test recruits with
   sf2e's own exploration activities on their sheets, a scene of the rig's own stage, and the world's switch turned on
   (and the game unpaused) for the run, and put back after. The test house's plan and the stage's `rooms` entry exist in the rig's copy alone, never
   in the repo's module. It leaves the world as it found it, whatever happens. Screenshots in
   `reviews/stagecraft/rooms-stage3/`. It proves:
   - the GM's desk opening by itself on a scene with rooms, and coming back with her plan after a reload;
   - **Show the rooms** on all three screens, with nothing unfound in a player's page;
   - **Where do you go?**: each player's window one line, the places they may go lit, the GM's plan unlit;
   - picks made by pressing the plan (a room; a stair's Down), seen on all three screens as they come and on the desk;
   - a player's reload in the middle of a round: their plan, every pick, and their own;
   - **Go**: everybody moves at once, and the cellar unfolds on every screen;
   - an activity chosen on a token, saved to the sheet, its badge on the other player's screen; Avoid Notice setting
     initiative to Stealth, and stopping it putting Perception back;
   - a Searcher's secret Perception check (the `secret` trait and the GM-only message mode), its content hidden from the
     players, its find on her desk and on no player's plan until **Reveal**, which reaches both;
   - the cards' key in her own panel, docked in the Book's Stage drawer;
   - **Play this room** taking the plan down on every screen, and **Back to the plan**, every token in place;
   - the record: the rounds, the look, the reveal and the room played, in the Book's events;
   - **Back to the stage**; and with the switch off, no screen may show a plan.
   For that one roll the d20 is forced to 20 on the GM's screen (Foundry 14 maps a draw u to a face as
   `ceil((1 - u) * faces)`), so the find is certain; every other roll is the dice's own.
4. **Her look**: the screenshots to the Boss for Ingram.
5. **Then for real**, once the forms are agreed: the Book Agent's `## Rooms`, R1 to R5, and the first real scene with
   rooms, a scene at a time down the line.

## 14. The rules, as the Rules Agent answered them

The fourteen questions are answered in `design/stagecraft/rooms-rules.md` (6cb78bdb), looked up, never recalled. This
design follows them. In short:

| Question | The answer | In this design |
| --- | --- | --- |
| 1. An exploration round | Ten minutes, unless the scene says otherwise | §4.7 |
| 2. A danger round | The danger's own step, about a minute ◇; not an encounter round; one move and one task, no activities; Seek replaces Search | §4.7 |
| 3. Search once per room | Yes, each Searcher's first round in a room, against every hidden thing; a second chance needs another way; *only by a thorough search* on a second round; **Found, in time** in a calm room. And a hazard with no minimum proficiency is checked for everybody who enters | §2.3, §4.4 |
| 4. A hidden thing's DC | The level-based DC for a thing hidden by the place; a hazard's own Stealth DC; a hider's Stealth DC; a creature's Stealth DC | §8.2 |
| 5. Several Searchers | A secret check each, each against every DC; what any finds is found | §4.4 |
| 6. Investigate | Once per Investigator per room; the player's chosen skill wins, the best listed is the default; a critical failure is a false lead | §2.3, §4.4 |
| 7. Detect Magic | "Magic here" or nothing, with the strongest's rank at spell rank 3 and its source at rank 4; never a list | §2.3, §4.4 |
| 8. Avoid Notice | A secret Stealth check on entering, against each Perception DC; Stealth initiative while chosen; Society with Blend In in a crowd | §2.3, §3.2, §4.4 |
| 9. Scout | Only those in the Scout's own room ◇ | §2.3, §3.2 |
| 10. Follow the Expert | The follower stays in the expert's room; sf2e's effect is the whole bonus, with skill and rank filled in | §2.3, §3.2, §4.2 |
| 11. One activity | One; a second only with one of five feats | §3.1, §3.2 |
| 12. Analyze Environment | Not smoke through armour; the gauges give heat and air | §2.3 |
| 13. How far a pick goes | Any found room in an exploration round, or one way into the unknown; one move in a danger round; Hustle two moves and no task | §4.2 |
| 14. The Place piece | Settled: five parts under each room, and a first line that says what a round is | §8.2 |

Two corrections it made are folded in: Detect Magic never lists auras (§2.3), and both effects are in
`packs/other-effects` (§3.1). One reading of mine is left for it to confirm: one look, one roll (§4.4).

## 15. Her answers (C147)

She pressed the four recommended answers on 28 November:

1. **Picks are seen as they come**, and everybody moves together on Go (§4.2).
2. **A find from a secret check is drawn on the plan only on her press**, after she has described it, with a setting
   for scenes where finds appear by themselves (§4.4, §8.3).
3. **A secret floor only rarely**, where `DEPTH.md` says so (§5.4).
4. **Each player's activity is chosen on their token** on the plan and saved to their sheet, the sheet being the truth
   (§3.2).

And on the Rules Agent's proposal (C149), "Yes, warn-only": a check that holds a scene's two layers of rooms together,
which warns and never fails (§8.2).

Small calls, decided unless she says otherwise: what the six find in a building stays found on later visits; a room's
label is what it is for, the same in every scene at that place; floors run from the lowest at the left to the highest
at the right.

## 16. Not in this design, and later

- **A fight played on the plan**, with rooms as positions (the same room engaged, the next room near), as the fight board
  does for zones (`stage.md` §8.6).
- **Edit plan** for the GM, moving a room's corners by hand at the table and saving them home, as Edit stage does for
  zones.
- **A room's sound**: a soundscape for each room, so the stage's sound follows the room being played.
- **The finished plan as a handout**, saved at the end of the scene for the players' notebook.

## 17. Where this stands

The design is researched and answered (C146, C147, C149; rooms-rules.md), and the prototype is approved.

**Stage one, the pure cores and their tests, is built and committed** (28 November, a8b547ad):
- **Stagecraft's `core/rooms.mjs`**, with R6: 28 tests on the test house (`module/stagecraft/test/rooms-fixture.mjs`),
  among them a leak check that serialises a player's view after every step and finds nothing unfound in it. A
  scratch check proved the leak check can fail: run on the GM's view, it finds 21 leaks.
- **The adventure's `core/rooms/round.mjs` and `core/rooms/explore.mjs`**, with R7: 10 and 17 tests
  (`test/rooms-round.test.mjs`, `test/rooms-explore.test.mjs`). One of them runs a whole round on the test house
  through all three cores: picks, Go, a Searcher's secret look, her reveal, and the door it opens.
- **R8**, `test/tier3-sf2e-exploration-contract.test.mjs`: 8 tests against sf2e 1.4.1.
- **A storyboard** of what the cores compute (`reviews/stagecraft/rooms-stage1/storyboard.png`): three moments, from a
  player's view. Drawing it found four defects, each fixed where it was and held by a regression test:
  - three landings of one stair all labelled "Stair";
  - every flight drawn as "Down";
  - tokens hidden as "+n" in a small room;
  - a label set on top of a stair.

**Stage two, the bench, is built** (28 November), waiting for the Boss's commit:
- **The drawing**, `core/rooms-draw.mjs` (pure), and **its layer**, `foundry/rooms.mjs`, behind Stagecraft's switch, which
  is off (§11); `api.rooms` in Stagecraft 0.23.0.
- **The Plot Agent's three facts** folded in: the cellar found by going down; the coal door hidden from inside, a plain
  hatch from the quay, barred inside (a way out for two); Detect Magic as the rules say in the city, and no Magic part
  on the Rock (§4.4, §8.2, §9).
- **Tests**: 29 on the core (`module/stagecraft/test/rooms.test.mjs`) and 27 on the drawing
  (`module/stagecraft/test/rooms-draw.test.mjs`), which measure the space on three screens: a player's at 1920 by 1080, a
  laptop's at 1280 by 720, and the GM's at 2560 by 1271 with her Book open. On the adventure's side, 10 and 18
  (`test/rooms-round.test.mjs`, `test/rooms-explore.test.mjs`).
- **The bench**, `tools/stagecraft/bench/rooms-check.mjs`: 38 checks, 19 at each size, every one measured in the page
  as the browser drew it, on the player's screen and the GM's. Among them: nothing off its own sheet; no chip on a label
  or a key; every pick marked; nothing unfound in a player's page; the stage not drawn under the plan; nothing shown with
  the switch off.
- **What it found**, each fixed where it was and held by a test or a bench check:
  - the Boss's three, from stage one's storyboard: FRONT OFFICE clipped by the stair; the stair's Up under the tokens;
    three at the kiosk shown as "+3";
  - from the first screenshots: the picture lost under a dark wash and darker paper; sheets stretched to the box's
    edges; a flight's Down missing at its upper landing; the kiosk's people drawn tiny; the GM's key on a title;
  - from their review: Up and Down off the edge of their sheet on the laptop; the people beside the kiosk hanging over
    the sheet's foot and into the next sheet; a chip on the quay's key; the legend far below the plan; a blocked
    flight's cross wider than its chip; anybody who could not fit dropped without a "+n"; a room's pick drawn on the
    clerk standing there; two picks of one way drawn as one ring; a token drawn at 22 px under an Up that could stand
    above it; the GM's screen marking no pick of a stair; the Stage key, standing on the stage, on the cellar's title.

**Stage two is committed** (3a53f4d1). **Stage three, the rig as the GM and two players, is built** (28 November),
waiting for the Boss's commit:
- **Stagecraft 0.24.0**: `api.rooms.allow` (a calling module's switch); the cards' key moved into the GM's own panel
  (C146); a token's badge; a player's targets lit; a stair's chip carrying its landing; the Stage key fully on screen from
  the first measure of its margins (the Boss's "tage"); and a pressed panel key filled under the pointer.
- **The adventure**: the world setting `roomsMode` (off by default, kept across a reset) and the live record
  `roomsLive` (cleared by a reset); the GM's own `roomsDesk`; the round on the choice prompt, of the rooms kind, judged
  on the GM's screen; the secret checks, Reveal, We're here, Search again, Found in time, Play this room; activities
  chosen on the token and saved to the sheet (Avoid Notice's Stealth initiative with it); the record in the Book's
  events; and the GM's desk, the stand-in for the page's keys (§11).
- **Tests**: `test/rooms-live.test.mjs` (11), and the drawing's tests grown to 28; the rig check above.
- **What the rig found**, each fixed: the GM's desk not opening when she logged in to a rooms scene already on her screen
  (that scene is drawn before the module is ready); a plan not coming back after a reload until something changed (the
  stage not up yet on that screen: it now tries again for half a minute); a player's round window covering more of the
  plan than it needs (now one line and Something else, in the corner); and in the check itself, a scene made active while
  the GM's first scene still loaded, Foundry's SwiftShader banner over the plan's top rooms, a background page's paused
  fade-in, a whispered roll's visibility read the wrong way, and a forced die read the wrong way round.

Stage four is her look: the screenshots to the Boss for Ingram. Waiting elsewhere, and routed by the Boss:
- the Rules Agent's confirmation of one look, one roll (§4.4);
- the rooms table and the Place piece, for the Plot Agent and the Rules Agent to agree (§8.2), and then R1;
- the page's `## Rooms` and the round's prompt, for the Book Agent (§4.3, §8.3);
- the plan's look, for the CSS / Style Agent (§7);
- TEAM.md's four lines, for the Boss (§8.7).

**Stage three is committed** (a619a61a). **Real scenes (bi-lh3), built 28 November**, Intake Medicals passing end to end:
- **Her word, via the Boss:** "a feature turned off by default ends up being forgotten about … take some Episode 1 and
  Episode 2 scenes and build them a layout for this mode and some content". The Plot Agent's rooms tables (37f0ccbe)
  for Intake Medicals, Flood Tunnel Clearance and Slack Water; the Book Agent's `## Rooms` on their pages.
- **The plans**, `module/blank-inheritance/stagecraft/plans/{at-medical,at-flood-tunnel,at-sea-wall}.json`: ids by the
  rule of §8.3, shapes in metres, no story words. Medical is its intake wing at a readable scale, not the whole
  5,600 m² block. The drain is `cellar`, its ladder head `outside`, joined by a climb named `ladder`. An "(out)" way
  leads to a small outside place (the island, the sea), since a way needs a room at each end. `test/rooms-plans.test.mjs`
  holds each plan to its table in DEPTH.md (R3).
- **The page wins, and players never read it.** The bridge's `roomsEntryFor` merges the page over the stage
  (`core/rooms/page.mjs#mergeRoomsEntry(page, stage)`) on the GM's screen alone. Her screen writes the words a player
  may see into the live record (`core/rooms/live.mjs#publicWords`): the labels of found rooms, the titles of floors
  reached, the people standing in found rooms, and the wash. A doctor behind a screen nobody has looked behind is not
  named. The plan is drawn with those words put on it (`labelledPlan`). The place's memory (`roomsPlaces`) is kept
  when she goes back to the stage, and the next visit starts from it.
- **Clear of what stands over the plan** (Stagecraft 0.25.0): Foundry's chat input beside a folded sidebar, and the
  windows a module reports through `api.rooms.setObstacles`. The plan is laid out in the boxes beside them, on all four
  sides (`core/rooms-draw.mjs#boxesClearOf`), at the larger scale. The adventure reports its rooms windows and keeps
  the corner where the round's prompt opens reserved all visit (`ROOMS_CORNERS`), so the plan keeps still. The rooms
  prompt lost its intro line, and the activity menu closes once a choice is made.
- **Smaller pieces:** an Investigate with a DC per skill (`dcBySkill`, the screen's Medicine 15 or Hospital Lore 13);
  a stage's `rooms.wash` (0 to 0.85; Intake 0.45, matched to the tea house's darkness and capped so a day scene stays
  day); a token's letter past a title (Mr. Seki is S, Doctor Mordant M).
- **Checks:** the bench 44 (the chat box and a stand-in prompt among them, the sidebar folded as on the real screens);
  `rooms-rig-check.mjs --scene b1c1e1s3-intake-medicals`, 14 on the real page, plan and stage, as the GM and two
  players (`reviews/stagecraft/rooms-intake-rig/`).
- **What the rig found**, each fixed: the round's prompt over the cellar a player had to press; Mordant's name
  published before his room was found; the merge's arguments swapped by its owner under the bridge (the entry came back
  null, so no desk opened); token letters from titles; and in the check itself, a label on two lines read as missing,
  and a GM's page measured while its tokens' glides were paused.
- **Parked for C158 (bi-92s), 28 November:** the stages of Flood Tunnel Clearance (with the ladder head's own picture)
  and Slack Water are in stages.json and the Scene Set (rig only), measured and judged (`reviews/scene-geometry/`), their
  plans without words and every start target pressable (`test/rooms-plans.test.mjs`). Not yet proven in Foundry: card
  **bi-guo** (the tunnel's rerun; Stagecraft could not take over the sea wall's scene). Still to build: Play this room
  switching to a room's own picture and back; each scene's full staging. A held-back name on an actor and its token:
  card **bi-7wy**.
