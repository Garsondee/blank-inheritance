# Rooms: a floor plan over the scene, for investigation

*A design by the Stagecraft and Scene Agent, for the Boss's review (card bi-yeu.21; C144, C145, C146). This is its
third version, 26 November 2026. The first, a painted cutaway, was turned down (C145). The second, on her model, was
committed as c9773b99, and her answers to its four questions (C146) widen it: this version takes them in, with the
research she asked for into SF2E's exploration activities, in the rules and in the sf2e system's code. Nothing is
built. No module file is touched until the Boss has read this and paused the auto-sync.*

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
  will spend the round in. Everybody picks at the same time. When the GM closes the round, all the tokens move
  together. Then she goes from room to room and asks each what they do (§4). It is her standing choice prompt, one GM
  button and a pick from every player, with "Something else" always there, drawn on the plan.
- **SF2E's exploration activities do some of the work by themselves.** Each token shows its character's exploration
  activity, read from their own sheet. When the tokens land, some activities trigger on their own: a Searching
  recruit's secret Perception check against the room's hidden things, an Investigating recruit's secret Recall
  Knowledge, the auras for whoever is Detecting Magic, initiative by Stealth for whoever is Avoiding Notice. The results
  go to the GM's page alone, beside what each room should reveal, why, when and how. A find appears on the plan when
  she presses to reveal it. Everything else she reads in the Book and asks (§2, §3, §4.6).
- **People are shown as tokens, and the GM can hide any** (C146).
- **A critical conversation can leave the plan** for a stage of its own, and come back with every token where it was.
- **One form, from `DEPTH.md` to the page to the stage.** The Plot Agent's keyed rooms for Chapters 3 and 4 already
  have nearly every column the plan needs. This design aligns with them (§8): a rooms table in the scene's story for
  the narrative, a Place piece in its mechanics card for the checks, the same facts on the page, and only shapes in the
  stage's plan, with tests holding all of it equal.
- **Fourteen rules questions** go to the Paizo Rules and Mechanics Agent (§14), and **four questions** to Ingram (§15).
- **A prototype first**, on the bench and in the local Foundry, with screenshots, never on her live world (§13).

## 1. What her answers settled, and what they opened

| Her answer (C146) | What it settles | What it opens |
| --- | --- | --- |
| Cards: "A key or button on the GM panel" | The cards are hidden in rooms mode, always. A key on the GM's Stage panel (Stagecraft's controls, docked in the Book's Stage drawer) shows them for a moment and hides them again | The players' hands are on the plan, not on cards. Exploration activities should drive the Book and the stage: research, §2 and §3 |
| Floors: "All floors, side by side, labelled but we only reveal floors once the players use the stair" | Every floor is a labelled sheet from the start. A floor's contents are drawn only once somebody takes the stair to it | The building unfolding as a discovery, as play: §5 |
| Moves: "ask all the players at the same time to pick a room and I'll ask them what they are doing in each" | Movement is by rounds of simultaneous picks, not free clicks. The second design's switch of Free, Ask first and Hold is withdrawn | The round's shape, and what triggers by itself when a pick lands: §4 |
| Other people: "Show them, hideable" | The people in a found room show as round tokens; the GM can hide any | |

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

| Activity | What it does (Player Core, from sf2e's compendium; GM Core advice where noted) | In a room, this design proposes |
| --- | --- | --- |
| **Search** | You Seek carefully for hidden doors, hazards and things, at half speed. When you come across something hidden, the GM makes a free secret Seek for you. GM Core pg. 42: one Perception result is compared against every hidden thing's DC in the area. It shows that something is there, not everything about it. A second chance needs a different approach | The first round a Searcher spends in a room, one secret check, rolled by itself, against everything hidden there. The GM sees what it found |
| **Seek** (the action under Search) | The GM rolls one secret Perception check for you, against the Stealth DC of any hidden creature and the DC of each hidden thing in the area. A success finds an object's place, or a clue to it | The same check, pressed by the GM in a danger round (§4.7) |
| **Investigate** | You look for clues at half speed, with Recall Knowledge as a secret check, in any skill that has one, if the GM finds it relevant. GM Core pg. 42: it gives a lead, rarely everything | The first round in a room, one secret Recall Knowledge with the character's best skill among those the room lists. The GM sees the clue for that degree |
| **Recall Knowledge** | One question, a secret check, the GM sets the DC. A critical success answers it with more; a critical failure answers it falsely | (Investigate's check) |
| **Detect Magic** | You cast it at regular intervals, at half speed or slower. At a careful pace you overlook no magic aura. GM Core pg. 41: hazards that need a minimum proficiency cannot be found this way, nor illusions of equal or higher rank | Each round in a room, the room's magic is listed to the GM, with no roll |
| **Analyze Environment** | With environmental protection or a field scientist's kit, you check your gauges at half speed, and automatically detect the environmental hazards your armour protects against | Each round in a room, the room's environmental hazards are listed to the GM |
| **Avoid Notice** | A Stealth check, at half speed. If you are Avoiding Notice when an encounter starts, you usually roll Stealth for initiative, which also says whether the enemy notices you | Entering a room with people who might notice: Stealth against their Perception DCs (if the Rules Agent agrees). While it is chosen, the character's initiative is set to Stealth |
| **Scout** | You scout ahead and behind at half speed. At the start of the next encounter every creature in your party gets +1 to initiative (sf2e's "Effect: Scout") | If a fight starts in a room this round, the effect is applied by itself to whoever the Rules Agent says it covers |
| **Follow the Expert** | You follow an ally who is at least expert in a recurring skill, and add your level to the check, plus +2, +3 or +4 for their rank (sf2e's "Effect: Follow The Expert"). GM Core pg. 41: usually you can then do no other activity | The follower's pick goes with their expert's by itself. The effect gives the bonus |
| **Defend** | Half speed, shield raised; at a fight's start you have Raised a Shield | Nothing in the room. Shown on the token |
| **Hustle** | Double speed, for Constitution × 10 minutes | Nothing indoors (§14, question 13) |
| **Repeat a Spell**, **Livestream**, **Recharge**, **Install Upgrade** | A spell kept up, footage recorded, a battery charged, an upgrade fitted | Nothing by itself. Shown on the token, for the GM to use |
| **Skill activities** (Hack, Access Infosphere, Decipher Writing, Repair, Treat Wounds, Gather Information and the rest) | Single tasks | Said by the player in the round, and asked for by the GM from the room's levers, as checks are today |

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
| "Effect: Scout" is in the `feat-effects` pack, and "Effect: Follow The Expert" in `other-effects` | `packs/feat-effects`, `packs/other-effects` |
| Foundry calls the `update<Document>` hook on every client after a change, so a changed `system.exploration` arrives as `updateActor` | `foundryvtt/.../client/data/client-backend.mjs:337` |

### 3.2 What the module may do, safely

Every change goes through Foundry's Document API, as `design/foundry-module-design.md`'s Safety section requires.

- **Read, always:** each party member's `system.exploration` and the slugs of those items (`search`, `investigate`,
  `avoid-notice` and so on); their Perception and skill modifiers; the people's Perception DCs from their actors. A
  change arrives as `updateActor` on every screen, so a token's activity badge is always current.
- **Write, on the player's word:** a player changes their own activity from their token on the plan, which is an
  `actor.update({ "system.exploration": [id] })` on their own actor, exactly what their sheet's toggle does. The plan
  keeps one activity at a time, by GM Core's intent (pg. 38), unless the Rules Agent rules otherwise (§14, question 11).
- **Write, by the GM's screen, as the rules say:**
  - Avoid Notice sets the character's initiative statistic to Stealth, and choosing something else puts it back. The
    token says so ("initiative: Stealth"), so nothing is changed behind anybody's back.
  - Scout and Follow the Expert apply sf2e's own effects from its packs, and take them off when the activity ends.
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
- **Fair, as she asked.** Everybody picks at once, so nobody's turn comes first, and nobody is left out. Whether the
  players see each other's picks as they arrive is her call (§15, question 1).
- **Each token shows its activity**: a small badge with the activity's icon, taken from the character's sheet. A
  player can change it from their token while picking, and it is written to their sheet (§3.2).
- **Follow the Expert picks itself:** the follower's pick moves with their expert's, unless the player picks
  otherwise.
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
| A token takes a stair to a floor nobody has reached | The floor unfolds (§5) | Everybody |
| A found room's people | Their tokens appear, unless the GM has hidden them | Everybody |
| A Searcher spends their first round in a room that holds hidden things | One secret Perception check against each hidden thing's DC | The GM: who, the total, what it found and what it missed, and what to tell |
| An Investigator spends their first round in a room with a clue | One secret Recall Knowledge, their best of the skills the room lists | The GM: the degree, and the room's words for it |
| Somebody Detecting Magic is in a room with magic | Its auras listed, no roll | The GM |
| Somebody Analyzing their Environment is in a room with an environmental hazard | The hazard listed | The GM |
| Somebody Avoiding Notice enters a room with people who might notice | Their Stealth against those people's Perception DCs (if the Rules Agent agrees) | The GM |
| A fight starts in a room this round | Scout's +1 to initiative applied; Avoid Notice's Stealth initiative already set | Everybody, as sf2e shows it |
| A room is found for the first time | The page's cue anchored to that room fires (`@room:<id>`): somebody comes on, a sound, a light | Everybody |

**A find is revealed when she says.** A secret check that finds something puts it on her page with **Reveal**. She
describes it, and one press draws it on the plan for everybody. A rolled check never draws anything by itself, because
the moment of telling is hers. Whether some finds should appear without her press is her call (§15, question 2).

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

### 4.7 Two kinds of round

- **An exploration round**: about ten minutes of the story, by GM Core's step (pg. 34), unless the scene says
  otherwise. The cells take ten minutes a cell. Exploration activities apply.
- **A danger round**, where the scene runs "a round at a time" (the Counting House's fire). Whether that is an
  encounter round, in which activities stop and the GM presses **Seek** for a token instead of Search firing by itself,
  is the first question for the Rules Agent (§14, questions 1 and 2). The plan shows which kind is running ("Round 3 ·
  the fire").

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

A building may have a floor nobody suspects, such as a cellar under the cellar. Whether a floor may be secret, with no
label until it is found, or whether every floor is always labelled, as her answer says, is her call (§15, question 3).

## 6. At the table, from start to end

1. **Arriving.** The scene's own picture, its cards and its read-aloud, as any stage.
2. **Into rooms mode.** **Show the rooms**: the picture darkens to about two thirds, a dark olive wash; the cards and
   the party deck's tiles fade out; the plan draws in over the open middle of the screen, clear of the GM Book, the
   sidebar and the chat box. The six's tokens stand at the way in, or where the record already puts a recruit.
3. **Rounds** (§4), and the building unfolding (§5).
4. **A conversation on its own picture.** A room that `DEPTH.md` marks for it has a stage of its own. **Play this
   room** takes every screen there, with whoever's token is in the room brought on as their card and the room's people
   as theirs; the rest stay in the deck. **Back to the plan** returns, every token in place.
5. **A fight.** Rooms mode closes, as the scene's fight is set up: on the grid, where the Combat Map Agent has a map,
   or on the stage. Scout and Avoid Notice have already done their part.
6. **Back to the stage.** The plan fades; the picture brightens; the cards come back where they stood. The plan keeps
   its state for when it is opened again.
7. **Another day.** What the six found in a building stays found, and a later scene at the same place opens with it.

## 7. How it looks

- **The plan**: fine tan walls on rooms filled with the dark olive at about half strength, so the darkened picture shows
  through; the building's outline a little stronger. Doors are gaps with a small tick. A stair is three treads with
  **Up** and **Down**. An exit is a gap in the outline with a short arrow and the outside place's name. Plain polygons
  and straight lines.
- **Sheets**: each floor's name above its sheet in letter-spaced small capitals. An unrevealed sheet is the same paper,
  blank but for its name.
- **Labels**: what each room is for, in the restyle's panel-legend face (`--bi-font-plate`), tan, small capitals,
  never under 14 px. A second, smaller line holds a condition (SMOKE) or a state (LOCKED, SEARCHED).
- **Tokens**: circles about 44 px across on a 1080 screen, the character's own token picture ringed in their player's
  colour, with a small activity badge at the lower right. The GM's people have a thinner tan ring.
- **Picks**: a player's own pick is a dashed ring of their colour on the place they picked, with a faint copy of their
  token. When the round closes, the copies become the tokens' destinations.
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

**The narrative layer: the rooms table, in the scene's story (the Plot Agent's).** The Plot Agent's keyed rooms for
Chapters 3 and 4 (`story/proposals/C144-chapters-3-and-4.md`) are already tables with the columns Room, What is there,
Who is there, What happens, Connects to, What can be searched and Starts. This design keeps them, renames two, and adds
one:

| Column | What it holds |
| --- | --- |
| **Room** | Its label: what the room is for, three words at most, the same in every scene at that place |
| **Floor** | *Cellar*, *Ground*, *First*, *Second*, *Top*, *Roof*; *Every floor* for a stair through all of them; *Outside* for a place outside the building; *Outside, every floor* for something like an outside wall |
| **What is there**, **Who is there**, **What happens** | As the Plot Agent writes them |
| **Leads to** (was Connects to) | Each place one move away, by its label; *Every floor* for a stair; *by* a named door or a climb (*the quay, by the coal door*); *(hidden)* or *(locked)* after a way that is |
| **To find** (was What can be searched) | What there is to find, in the story's words. The checks are the mechanics card's |
| **Starts** | One of: *discovered* (in plain sight, once its floor is reached); *found by going in*; *hidden*, with what finds it; *hidden, its door seen* (the Plot Agent's "glimpsed": the way is found, the room is not); *when the record says* what (the cells) |

A room played on its own picture says so in What happens: *on its own picture*.

**The mechanics layer: the Place piece, in the scene's mechanics card (the Rules Agent's).** `SCENE-MECHANICS.md`
already has it: "a place keyed room by room", one line for each room. Its lines give each room's mechanics, in the
card's own syntax:

- the checks that find each hidden thing, by Search or by a lever, with their DCs and four degrees;
- what Investigate can learn there: the skills, the DC, and the words for each degree;
- the room's magic, for Detect Magic, and its environmental hazards, for Analyze Environment;
- who there could notice an intruder, for Avoid Notice (their Perception DCs come from their statblocks);
- and, in its first line, what a round is in this place.

The words of each line are the Rules Agent's to settle (§14, question 14). The parts are what the automation needs.

### 8.3 On the GM Book page

The Book Agent's page gains one section, `## Rooms`, and one kind of line, `room:`:

```md
## Rooms
place: at-counting-house
arrive: the paper stall
round: the fire

### The cellar {#cellar}
floor: cellar
starts: found by going in
leads: the stair; the quay, by the coal door (hidden)
here: A seal press bolted to the floor, with the Directorate's crest in its casting.
find: the coal door | search standard | knows: A Tug-Yard Hand | tell: A coal door, behind the press, to the quay.
find: the slip | lever: read-the-slip
```

- **The `{#id}`** is the label made into an id by rule (*The cellar* gives `cellar`), the same rule the tests apply to
  `DEPTH.md`, so nobody chooses ids by hand.
- **`find:`** lines carry what the automatic checks need: what is found, by what (a search and its DC, a Knows, a lever),
  and what to tell. They come from the Place piece; R2 holds them to it.
- **`room:` on the page's other pieces** (levers, people, cues, landings) groups them under their rooms. A person's
  `room:` is where they are when the scene opens.
- **The ticks** get one key for each room, `room:<id>`. A cue anchored `@room:<id>` fires when that room is first found,
  by the same machinery as the stage following the Book.
- **The keys**, at the head of `## Rooms`: **Show the rooms** and **Back to the stage**; **Where do you go?** and
  **Go**; on each room **We're here**, **Reveal**, and **Play this room** where it has a stage.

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

- **At the table**, Stagecraft keeps the plan's state on the building's scene: the mode, which floors are unfolded,
  what is found, conditions, who is where, the room being played. The round's picks are the choice prompt's, in its
  world setting. One writer, the GM's screen; a player's click is a request to it.
- **For the record**, every change goes into the Book's record as it happens (§4.8), and the Book's export brings it
  home for the debrief.
- **Between visits**, the record keeps per place what the six have found, and the bridge hands it to the stage when a
  scene there goes live. The episode reset does not clear it. Where in the record it lives is the Book Agent's to say.

### 8.6 The tests that hold it together

| Test | What it holds | Where | Built by |
| --- | --- | --- | --- |
| **R1** | A rooms table reads: every room has its floor, its ways and how it starts; ways name rooms of the same place or an outside place, and go both ways; every hidden thing has what finds it; labels short and unique on a floor; one label, one room, at one place. Its Place piece has a line for every room with something to find | `story/tools/card.mjs` | the plot tools' owner |
| **R2** | The page's `## Rooms` matches its scene: the same rooms, floors, ways and starts; every `find:` matches the Place piece; every person's `room:` matches who is there | beside the Book's page tests | Book Agent |
| **R3** | The plan matches the page: a shape for every room on each of its floors, an opening for every way, of the right kind and hidden alike; nothing more | `test/rooms-plan.test.mjs` | Stagecraft and Scene |
| **R4** | The stage matches both: its plan exists; each room on its own picture has its stage; the plan's place is in `ledger/places.md` | `test/rooms-plan.test.mjs` | Stagecraft and Scene |
| **R5** | The plan is drawable: rooms inside their floor's outline, none overlapping, doors on shared walls, exits on the outline, every label fitting at 14 px on a 1280 by 720 screen, the outline within 15% of the map's footprint | `test/rooms-plan.test.mjs` | Stagecraft and Scene |
| **R6** | Stagecraft's rules: reachability through landings and found ways; what a pick may target; floors unfolding by the stair and on the way; a player's view never holding anything unfound (serialised and searched) | `module/stagecraft/test/rooms.test.mjs` | Stagecraft and Scene |
| **R7** | The round and the activities: a round opens, takes one pick per player and Something else, and closes into moves; each activity triggers exactly what §4.4 says, once where it should be once; a secret check is always secret | `test/rooms-round.test.mjs` | Stagecraft and Scene |
| **R8** | The sf2e contract of §3.4 | `test/sf2e-exploration-contract.test.mjs` | Stagecraft and Scene |

### 8.7 What changes in the team's line (TEAM.md, for the Boss)

- **Stage 2** asks for "a top-down map ... wherever the card has a fight or keyed rooms". Keyed rooms now ask for a
  room plan; a top-down map stays for fights on the grid (D146). The mechanics pass also writes the Place piece's
  exploration lines.
- **Stage 4** adds: *its room plan (Stagecraft and Scene), wherever the scene keys rooms.*
- **Stage 5** adds the page's `## Rooms` (Book).
- **Stage 6** adds, for a scene with rooms: a round with a split party, a floor unfolded by the stair, a Searcher's
  secret find revealed, and rooms mode in and out, in the rig (QA).

## 9. The case: the Counting House, in the Plot Agent's rooms

*Episode Six. The rooms are the Plot Agent's, from `story/proposals/C144-chapters-3-and-4.md`; what I add is how they
play on the plan. Their reading of where the cellar starts is theirs to confirm (below).*

**The rooms.** The paper stall (outside, discovered). The street door, with its three brass plates (ground,
discovered). The stair, the one stair through every floor, with Mr. Nezu coughing on it with his deed box (every floor,
discovered). The ledgers' floor (first, discovered). The wager room, with Abacus who will not leave his book (top,
discovered). The cellar, with the press and its slip, and the coal door to the quay (hidden: a Tug-Yard Hand knows the
coal door). The outside wall, its drainpipes and every floor's window, which a mitflit recruit can climb unseen
(outside, every floor, hidden). The fire takes a floor's stair or a floor's air each round, and the cellar burns last.

**One question for the Plot Agent.** Their table says the cellar starts hidden, with the Tug-Yard Hand's coal door. On
the plan I read it as: the cellar is found by going down the stair, like any floor, and it is the coal door, its way to
the quay, that is hidden until a Tug-Yard Hand says so, or somebody finds it. If they mean the cellar itself is hidden
(nobody knows the building has one), it is a secret floor (§5.4).

**How it plays.**

1. The scene opens on its own picture, the building from the street at night. Rooms mode: four sheets, CELLAR, GROUND,
   FIRST, TOP. GROUND is drawn: the street door, the stair's foot with **Up** and **Down**, the paper stall outside.
   Mr. Nezu's token is on the stair. If a recruit was at the evening's wager, their token is already on TOP, and TOP is
   drawn, because they are in it.
2. The plan says "Round 1 · the fire". The GM presses **Where do you go?**. Two players pick **Up**. One picks **Down**.
   One picks the stair, to take Mr. Nezu's box. The mitflit recruit's player picks Something else and says they go up
   the outside. One stays at the paper stall.
3. **Go.** The tokens move together. FIRST unfolds from the stair's landing as two tokens pass it, and the ledgers'
   floor appears. The cellar unfolds as one token goes down, with the press in it. The GM reveals the outside wall for
   the climber, and that token goes up it.
4. **By itself:** the recruit in the cellar is Searching. Their secret Perception check is rolled against the coal
   door's DC, and her page says what they found. She describes what they found; **Reveal**, and the coal door is drawn in
   the cellar wall, with its flourish. If the cellar recruit is a Tug-Yard Hand, the door is on her page
   before any roll, as theirs to tell.
5. **Resolve:** she presses **We're here** on the ledgers' floor, then the stair, then the cellar, then the wall, asking
   each what they do. Abacus's refusal is played on the plan, because it is short and in the smoke: no stage of its own.
6. **The fire moves:** she sets SMOKE on FIRST and blocks the stair's landing above it. Everybody sees who is cut off,
   and the climber's way down the wall is now the one way down from TOP.
7. Round 2, and so on, to the end. The record holds every round. The finished plan, with the stair blocked above the
   first floor, is the story of the night.

Whether the fire's rounds are encounter rounds, in which Search does not fire and she presses **Seek** for a token
instead, is the Rules Agent's (§14, questions 1 and 2). The plan works either way.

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

- `core/rooms.mjs`, pure: the sheets laid out in the room the screen leaves; reachability through found ways and
  landings; what a pick may target; floors unfolding, on arrival and on the way; conditions on a room, a landing or a
  floor; token places in a room, clear of its label; the player's view, with everything unfound left out.
- `foundry/rooms.mjs`: the plan as an SVG layer above the stage's canvas and below Foundry's own windows, in the open
  middle the deck already measures; the dark wash; the unfolding; clicks and the GM's right-click menu. While the plan
  is up the cards are hidden (each card's `setShown`, as the deck does), the view goes home and stays, and the stage
  stops drawing.
- `api.rooms`: `show`, `hide`, `unfold`, `reveal`, `setWay`, `setCondition`, `focus`, `move`, `setPicks` (draws the
  round's picks it is given), `setBadges` (a token's activity badge, given by the adventure). Hooks: `roomsChanged` (the
  whole state, once, on the GM's screen, for the record), `roomClicked` (a player's click, which the adventure turns into
  a pick), `roomPlay` (the GM asks to play a room on its own picture).

**The adventure:**

- `core/rooms/round.mjs`, pure: the round, as a kind of the choice prompt: open, picks, Something else, close into
  moves, and the resolve order.
- `core/rooms/explore.mjs`, pure: given the page's rooms, the tokens' places and activities, and what each has already
  tried where, the checks to roll and the facts to show (§4.4); and, given a degree, what it finds.
- `foundry/rooms/explore.mjs`: reads the activities (§3.2), rolls the secret checks through sf2e's own statistics, sets
  Stealth initiative, applies sf2e's effects, and writes the record.
- The page's `## Rooms` parse, its keys and the round's prompt (the Book Agent's), and the bridge between them and
  `api.rooms`.

**Versions**: Stagecraft 0.23.0. **Known traps** (`.claude/rules/stagecraft.md`): the host's Escape handler is on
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

## 13. The prototype, before anything is built for real

On the bench and in the local Foundry only (the playtest rig on 30100, one holder at a time), never on her live world,
with screenshots at every step. The Boss pauses the auto-sync before step 1.

1. **Pure first** (a day): Stagecraft's `core/rooms.mjs`, and the adventure's `round.mjs` and `explore.mjs`, with R6
   and R7's tests, on a test fixture of the Counting House's shape (four floors, a stair through all of them, an outside
   wall, a hidden coal door), never shipped. R8's contract test.
2. **On the bench** (a day): the plan over a stand-in stage picture. Screenshots at 1920 by 1080 and 1280 by 720: rooms
   mode in; a round's picks; **Go** and the moves; a floor unfolding from its landing; a hidden door revealed; smoke on a
   floor and a blocked landing; the cards' key; rooms mode out. And the drawing rate under the plan.
3. **In the rig, as the GM and two players** (a day), with two test recruits who have the activities on their sheets:
   a round on both players' screens; one Searching in a room with a hidden door, the secret check on the GM's screen
   alone and nothing on the players'; **Reveal** reaching both; one Avoiding Notice, and their initiative statistic
   Stealth; a reload in the middle of a round; **Play this room** and back; the record afterwards.
4. **Her look**: the screenshots to the Boss for Ingram, with her four questions.
5. **Then for real**, after the rules questions are answered and the forms agreed: the Book Agent's `## Rooms`, R1 to
   R5, and the first real scene with rooms, a scene at a time down the line.

## 14. Questions for the Paizo Rules and Mechanics Agent

Each is in plain words, with the rule it rests on. The design takes whatever the answers are.

1. **How long is a round in a rooms scene?** GM Core says exploration time can be counted in steps of about ten minutes
   (pg. 34). Is one exploration round ten minutes, or does each scene say?
2. **A danger that runs "a round at a time".** The Counting House's fire takes a floor's stair or air each round. Are
   those encounter rounds, so that exploration activities stop and the GM uses Seek, Stride and Interact, or longer
   steps in which activities still apply?
3. **Search, once per room?** GM Core says the GM rolls a free secret check for a Searcher when they come across a
   hidden thing in a place that stands out, and that a second chance needs a different approach (pg. 42). Is it right
   to roll one secret check for each Searcher, the first round they spend in a room, and to need the GM's press ("search
   again, another way") for a second?
4. **The DC of a hidden thing** (a secret door, a slip inside a press, a cache): set by the level-based DC table, by our
   syntax's words (standard, hard), or, for a hazard, by its own Stealth DC?
5. **Several Searchers in one room:** a secret check each, each compared to every hidden DC there?
6. **Investigate in a room:** may the module roll each Investigator's best skill among those the room lists, once per
   room? And what does a critical failure give: a false clue, as Recall Knowledge's does?
7. **Detect Magic in a room:** does a character Detecting Magic learn every magic aura in a room they spend a round in,
   with no roll, except what GM Core excludes (hazards with a minimum proficiency, illusions of equal or higher rank,
   pg. 41)?
8. **Avoid Notice on entering a room with people:** roll the character's Stealth then, against those people's
   Perception DCs, and is that roll secret? And should the module set their initiative statistic to Stealth while it is
   chosen, since Player Core says they usually roll Stealth for initiative?
9. **Scout, when the party is split:** if a fight starts in one room, does the +1 to initiative go to the whole party,
   or only to those with the Scout?
10. **Follow the Expert:** must a follower spend the round in their expert's room? And is sf2e's own Effect: Follow The
    Expert the whole of the bonus, so the module only applies it?
11. **One activity at a time:** sf2e's sheet lets a character tick several activities at once. GM Core says activities
    say what a character is focusing on, so nobody does everything at once (pg. 38). Should the plan allow only one, and
    are there feats that allow two?
12. **Analyze Environment and smoke:** does it detect the fire's smoke and its danger by itself? GM Core says armour's
    environmental protections do not protect against smoke (pg. 43), and the activity detects the hazards the armour
    protects against.
13. **How far a pick can go:** in an exploration round, any found room the token can reach, however far, or only the
    next one? In a danger round, how many rooms is a move? And does Hustle change either?
14. **The Place piece's syntax:** the words for each room's line in the mechanics card (§8.2): the checks for its hidden
    things, Investigate's skills, DC and degrees, its magic, its environmental hazards, and who could notice an
    intruder. Yours to settle with the Plot Agent.

## 15. Questions for Ingram

Each in plain words, with what it changes. My recommendation comes first.

1. **Seeing each other's picks.** When you open a round, should the players see each other's picks as they make them,
   or only when you press Go? Seeing them lets them plan together, as your choice prompt does today, where picks are
   public. Hiding them stops anybody simply following the first player to pick. *I recommend seeing them as they come,
   since your table talks its plans over anyway, with everybody moving at once when you press Go.*
2. **Finds that appear by themselves.** When a Searching recruit's secret check finds a hidden door, should it appear on
   the plan only when you press to reveal it, after you have described it, or by itself at once? *I recommend your
   press, so the moment of telling stays yours, with a setting for scenes where you would rather it happened by
   itself.*
3. **Secret floors.** May a building have a floor that is not labelled until it is found, such as a cellar nobody
   suspects, or should every floor always be labelled, as you said? *I recommend allowing it, rarely, only where
   `DEPTH.md` says so.*
4. **Choosing an activity on the plan.** Should each player choose their exploration activity from their token on the
   plan, where everybody can see it, written to their sheet, or only on their character sheet? *I recommend on the
   plan, so the table sees at a glance who is Searching and who is Avoiding Notice, and your sheet stays the truth.*

Decided as small calls, unless she says otherwise: what the six find in a building stays found on later visits; a
room's label is what it is for, the same in every scene at that place; floors run from the lowest at the left to the
highest at the right.

## 16. Not in this design, and later

- **A fight played on the plan**, with rooms as positions (the same room engaged, the next room near), as the fight board
  does for zones (`stage.md` §8.6).
- **Edit plan** for the GM, moving a room's corners by hand at the table and saving them home, as Edit stage does for
  zones.
- **A room's sound**: a soundscape for each room, so the stage's sound follows the room being played.
- **The finished plan as a handout**, saved at the end of the scene for the players' notebook.

## 17. Where this stands

Researched and designed, not built. Waiting for the Boss's review, and for the Boss to route: §14 to the Paizo Rules and
Mechanics Agent; §8.2 to the Plot Agent and the Rules Agent (the rooms table and the Place piece), with §9's one
question on the cellar; §4.3 and §8.3 to the Book Agent (the round's prompt and the page); §7 to the CSS / Style Agent;
§8.7 to the Boss; and §15 to Ingram. When it is approved, the next step is §13 step 1, after the auto-sync is paused.
