# Rooms: a floor plan over the scene, for investigation

*A design, 26 November 2026, by the Stagecraft and Scene Agent, for the Boss's review (card bi-yeu.21; C144, C145).
Nothing is built. No module file is touched until the Boss has read this and paused the auto-sync. This second design
replaces the first one (a painted cutaway under a veil), which Ingram turned down (C145) and which is withdrawn whole.*

Ingram, 26 November 2026 (C144):

> Any scene where the objective is investigation needs this level of depth AND we need to add a way into the Foundry VTT
> module and Stagecraft to display simple interior maps so that players can understand that they are looking at
> different rooms and allow players to decide which room to investigate. This simple overlay map version of scenes
> should allow for a single scene graphic and Foundry scene to contain multiple rooms and allow for plot to unfold as an
> investigation or to add complexity to how we setup scenes for the players in the Theatre of the Mind. Lots of scenes
> won't need it, but any scene which has real investigative depth or which asks the players to resolve a complex
> problem would likely benefit from this thinking.

And on the first design (C145):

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

## 0. In one page

- **Nothing new is painted.** A scene with rooms opens on its own picture, the front of the building as the six arrive
  (the tea house's front, say), with its cards, like any stage.
- **Rooms mode** is a switch the GM throws. On every screen the picture darkens a little, the cards fade away, and
  Stagecraft draws the building's **floor plan** over the top: plain polygons, one for each room, with a short, elegant
  label for what each room is for ("Kitchen", "Ledger room"). Each floor of the building is one sheet, and all of them
  are shown side by side, so a party split over three floors is in view at once.
- **The players say where they are.** Each of the six has a small round token, their own character's face. A player
  clicks a room, and their token walks there through the doors they know. The whole party can also be asked at once,
  with her standing "Ask the players" prompt: every player picks a room, "Something else" is always there, and the
  answers move the tokens.
- **Rooms are found.** A room is hidden until it is found. Some are found on arrival, some by going in, and some only
  by a check or something a recruit knows. Doors and stairs are found the same way. A room the party has not found is
  not drawn at all, but the building's outline is, so unaccounted space is something a sharp table can notice.
- **The GM runs one room at a time** ("We're here"): that room is lit on every screen, and her GM Book page brings up
  that room's entry: what is there, who is there, what happens, and its checks. One camera, cutting between groups, as
  Stagecraft already does for a split party.
- **A critical conversation can leave the plan.** A room can have a scene of its own, a stage with its own picture and
  the cards of whoever is in that room. The GM plays it and comes back to the plan, with every token where it was.
- **One form, three levels, each fact written once.** The rooms of a scene are written in `DEPTH.md`, in the scene's
  mechanics card, as the **Place** block that the Rules Agent's syntax already has (`SCENE-MECHANICS.md`), with three
  small additions: which floor, how it is found, and where it leads. The GM Book page carries the same rooms in a
  `## Rooms` section (the Book Agent's). The stage carries only geometry: the shapes on a plan file, which the
  Stagecraft and Scene Agent draws. Tests hold the page and the plan equal to `DEPTH.md` (§4.6).
- **Lighter on her graphics card than an ordinary stage.** The plan is a few dozen flat shapes drawn by the browser
  above the stage, not by the 3D renderer. While the plan covers the picture, the stage stops drawing altogether.
- **A prototype first,** on the bench and in the local Foundry, with screenshots, never on her live world (§9).

## 1. What is kept, and what is new

**Kept from the work so far:**

- **The party deck and the cards.** The stage itself is unchanged. Rooms mode is laid over it.
- **The choice prompt** (`foundry/choice-prompt.mjs`): one GM button, every player picks, "Something else" last, and
  closing it records who went where. Rooms use it as it is.
- **One camera for a split party** (`stage.md` §8.5): the whole table watches whichever group the GM is running.
- **The blueprint's three good ideas** (`stage.md` §9, `core/blueprint.mjs`, a sketch used nowhere): the building's
  outline comes from the real map; a room the party has not found is absent from a player's screen, not merely hidden;
  and a test serialises a player's view and searches it for anything unfound. The blueprint's corner panel is replaced,
  because she wants the plan over the scene itself.
- **The live state in the scene's flags**, published by the GM's screen, so a reload or a late player lands in the same
  building with the same tokens.

**Withdrawn from the first design:** the painted cutaway, the veil over the painting, and rooms as zones drawn on the
painting. The plan no longer has to fit the picture underneath: it is a drawing of its own, laid over a darkened
picture, so no painting has to show the rooms correctly. That was the point of her answer.

## 2. At the table

### 2.1 Arriving

The scene goes live as usual: its picture, its cards, its read-aloud. The six are in the deck, or on the stage if they
have pulled their cards out. Nothing yet says "rooms".

### 2.2 Into rooms mode

The GM presses **Show the rooms** on the page (or on Stagecraft's own panel). Everybody's screen, over about a second:

1. The picture darkens to about two thirds of its brightness, a dark olive wash, so it is still there, as the place
   outside the plan.
2. The cards fade out, the party deck's tiles too. The stage remembers where everybody stood.
3. The plan draws in over the open middle of the screen, clear of the GM Book, the sidebar and the chat box: each floor a
   sheet with its title ("GROUND FLOOR", "FIRST FLOOR"), the building's outline on every sheet, and the rooms already
   found, each with its label.
4. The six's round tokens appear outside, at the way in ("The lane"), or wherever the record says a recruit already
   is: one of them may be at the evening's wager upstairs when the Counting House catches fire.

Whether the cards hide or stay faintly visible under the plan is her call (§10, question 1). This design hides them.

### 2.3 Moving

- **A player clicks a room.** Their own token walks there, room by room, through ways the party has found and that are
  open. A room they cannot reach says why, in a word, and the token stays: "Locked", "Burning", "No way through".
- **A player clicks a door into the unknown,** a found door with nothing found beyond it. That is "I go through". The
  token goes to the doorway, and the GM sees the request. When she says yes, the room beyond is found and the token goes
  in.
- **The GM moves anybody:** a click on tokens (several with Shift), then a room, or a drag.
- **Three ways to run moves,** a switch on the GM's side, shown to everyone in one word:
  - **Free**: any move happens at once. The usual.
  - **Ask first**: a move shows as a dotted arrow until the GM accepts it, which she does with one click, or all at
    once. For tense scenes, where every move costs time: the fire.
  - **Hold**: nobody moves. For a moment when the room has to be played out first.
- A token never stands on another. Each room lays its tokens out in a neat row under its label, and a crowded room
  stacks the rest with "+2".

### 2.4 Finding a room

A room, a door, a stair or an exit is **hidden** or **found**. Each is found one of three ways, as `DEPTH.md` says for
each one (§4.2):

- **In plain sight**: found when rooms mode opens, because it can be seen from the way in (the shop's front room, the
  open window upstairs).
- **Found by going in**: unknown until somebody goes through a found way into it (the Counting House's top floor, in
  the smoke).
- **Hidden**: found only when the GM reveals it, after the check, the knowledge or the person that finds it (a coal door
  to the quay that only a Tug-Yard Hand knows of).

A reveal draws the room in over half a second, with its label, on every screen. The Book's tick for the room records
when it was found, and by whom (§4.5). A cue on the page anchored to that room can fire with it (§4.3): somebody comes on,
a sound, a change of light.

### 2.5 Running one room at a time

The GM presses **We're here** on a room: on every screen it is lit, a bright edge and a little light inside, and the
other rooms dim a little. Her page opens that room's entry first: what is there, who is there, what happens, its levers
and its checks. Pressed again on another room, the focus moves. This is the one camera: the whole table watches the
room being played, and sees on the plan where everybody else is.

### 2.6 A split party

The plan is what makes a split readable: four tokens on the first floor, one in the cellar, one outside at the kiosk.
The GM runs one room, then the next. The page says which rooms have somebody in them and nobody played yet, so nobody
is forgotten. "Elsewhere in this scene" (`stage.md` §8.5) is the plan itself.

### 2.7 The whole party chooses

Where the scene asks the table, as a group, where it goes, the GM presses **Ask the players** on the page's room
choice. Its options are written by the bridge from the plan, never by hand: every found room the party can reach, each
with its label, and "Something else". Every player picks. When the GM closes it, each token goes where its player
picked, and the record says who went where. A table that splits by its picks has split. Her standing rule, a group
choice is the choice prompt, holds.

### 2.8 A room changes

`DEPTH.md` says what can change in a scene, and the GM changes it on the plan, by a right-click or from the page:

- **A room's condition**: a short word shown under its label, with a quiet look. Built in: **Smoke** (a grey haze),
  **Fire** (a warm glow), **Dark**, **Water**, **Searched** (a small tick). A scene may name its own, shown as a word.
  A condition can be set on a room or on a whole floor ("the first floor's air").
- **A way's state**: **open**, **locked** (a small lock; the check that opens it is on the page), or **blocked**
  (a cross: "the fire takes the stair").
- **A person's token**: moved, hidden or shown by the GM.

### 2.9 A conversation on its own picture, and back

A room that `DEPTH.md` marks as **played on its own picture** has a stage of its own: a picture of that room, and its
people as cards. On that room the GM's page has **Play this room**. When she presses it:

1. Every screen goes to the room's own stage (the one camera).
2. Whoever's token is in that room comes onto it as their card, pulled from the deck. The six whose tokens are
   elsewhere stay in the deck, because they are elsewhere. The room's people come on as the page's cast says.
3. The conversation plays as any Stagecraft scene does: cards alive, the Book's levers, sounds.
4. **Back to the plan** returns every screen to the building's scene, in rooms mode, every token where it was.

The plan's state lives on the building's scene, so a detour to another scene loses nothing. A room without its own
picture is played on the plan, on the Book's levers and the GM's telling, which is the usual case.

### 2.10 Back to the stage

**Back to the stage** fades the plan, brightens the picture and brings the cards back where they stood. The plan's
state is kept, so the GM can go in and out of rooms mode as often as the scene wants: out for a scene-wide moment (the
fire brigade arrives in the street), in again to say where everybody runs.

### 2.11 Coming back another day

What the six have found in a building stays found. When a later scene at the same place opens its rooms, the rooms and
ways they found last time are there from the start. The record keeps it, per place (§4.5). This is decided, as a
small call; she can overrule it.

## 3. How it looks

- **The plan** is a drawing in the restyle's colours: walls as fine tan lines, rooms filled with the dark olive at about
  half strength so the darkened picture shows faintly through, the building's outline a little stronger than its inner
  walls. Doors are gaps in a wall with a small tick. Stairs are three short treads with "UP" or "DOWN". An exit is a gap
  in the outline with a short arrow, and the outside place's name beyond it ("THE LANE", "THE QUAY"). Plain polygons
  and straight lines: no texture, no perspective.
- **Labels** are what each room is for, in the restyle's panel-legend face (`--bi-font-plate`, Signika), tan, in letter-
  spaced small capitals, never under 14 px. A second, smaller line holds a condition ("SMOKE") or a state ("LOCKED").
  A room's label sits where the room has the most space, and the room's tokens sit under it.
- **Tokens** are circles about 44 px across on a 1080 screen, scaled with the screen like everything else on the stage:
  the character's own token picture, or their card's face cropped to a circle, ringed in their player's colour, with
  the name shown on hover. The GM's people, when shown, have a thinner ring in tan.
- **The focus room** gets a bright tan edge and a soft light inside; the rest dim slightly.
- **Calm mode** (Stagecraft's own setting) keeps every state and drops the slow drift of smoke and the glow of fire.
- **The colours and type come from the adventure's skin** (`module.md` §7): Stagecraft draws a plan in neutral greys,
  and the adventure's skin gives it the olive and tan. The CSS / Style Agent owns the restyle, so the plan's final look
  goes to that agent, through the Boss, before it is built for real.

## 4. One form, three levels

This is the heart of her request: one form, kept consistent from `DEPTH.md` to the page to the stage, each fact written
once, and the other levels held to it by tests.

### 4.1 Who writes what, once

| The fact | Written once, in | By | Held equal by |
| --- | --- | --- | --- |
| That a scene has rooms, and in which place | `DEPTH.md`: a **Place** block in the scene's mechanics card | Plot Agent; syntax by the Rules Agent | R2, R4 |
| Each room's label (what it is for) and its floor | the Place block: the room's lead-in, and the first words after it | Plot | R1, R2, R3 |
| How each room, door and stair is found: in plain sight, by going in, or hidden (and what finds it) | the Place block | Plot; a check in the Rules Agent's syntax | R1, R2, R3 |
| Where each room leads: doors, stairs, exits, a climb; which are hidden or locked | the Place block | Plot | R1, R2, R3 |
| What is in a room, who is there, what happens, what is found, and the checks | `DEPTH.md`: the room's line, and the card's own Check, Person and Clue pieces | Plot and Rules | the page's existing reading against `DEPTH.md` (stage 6), with R2 for who is in which room |
| A room played on its own picture | the Place block: "Played on its own picture." | Plot | R2, R4; its picture in `ART.md` as for any scene |
| Where the building stands, and its footprint | `ledger/places.md` and the map's building index | Map Agent | R5 |
| Each room's shape, where each door and stair sits on a wall, where each label goes | the plan file (§4.4) | Stagecraft and Scene Agent | R3, R5 (shape only: it is drawing, not story) |
| The picture under the plan | `ART.md`, the scene's own picture | Midjourney Agent | (already checked) |
| Cards hidden or kept in rooms mode; how dark the picture goes | `stages.json`, the stage's `rooms` entry | Stagecraft and Scene | |
| What the GM reads at the table | the page's `## Rooms` and the `room:` lines on its levers and people | Book Agent | R2 |
| At the table: found, conditions, way states, who is where, the focus, the mode | the building's scene, in Stagecraft's flags | (the table) | |
| Afterwards: what was found, by whom, when; who went where | the Book's record (`storage/book-state-<day>.json`), per place | (the table) | read by `npm run debrief` |

Two rules follow from it:

- **The page and the plan never invent a room.** A room exists because `DEPTH.md` keys it. A building with rooms that
  no scene uses has none drawn: the plan is as simple as the story needs.
- **The plan file holds no words of the story.** It has ids and shapes. The labels come from the page, which takes them
  from `DEPTH.md`, so a renamed room is renamed in one place and the tests say where else to look.

### 4.2 In DEPTH.md: the Place block

`SCENE-MECHANICS.md` already gives a scene's mechanics card a **Place** piece: "a place keyed room by room", its first
line "the place, and how many rooms", and "one line for each room, in order: what is there, who is there and what they
do when they start to lose, any hazard, and what is found, with the check that finds it". `card.mjs` already reads it
and counts its rooms. Nothing in Book One uses it yet, so it can grow before anybody has written one.

**The proposal: three things more, in plain words, at the head of each room's line.** The syntax is the Rules Agent's
to settle, and the words are the Plot Agent's. This is what the stage needs from them, in the form I recommend:

- **The first line** names the place as `ledger/places.md` names it, and says how many rooms, on how many floors, and
  where they arrive: *Shigure-an, Mr. Manako's tea house: four rooms on two floors, and the lane, where they arrive.*
- **Each room's lead-in is its label**: what the room is for, short (three words at most), and the same name in every
  scene at that place: **The shop.**, **Kitchen.**, **The corner table.**, **Ledger room.**
- **Then one italic sentence of three parts**, before the rest of the line:
  1. **The floor**: *Cellar*, *Ground floor*, *First floor*, *Second floor*, *Top floor*, *Upstairs* (in a house of two
     floors), *Roof*, or *Outside*.
  2. **How it is found**: *in plain sight*, *found by going in*, or *hidden*, followed by what finds it, in the card's own
     names: *hidden: Knows · The old waterfront, or Check · Search the cellar*.
  3. **Where it leads**: *to* each place one move away, named by its label or an outside place's name; *up the stairs* or
     *down the stairs* for a stair; *by* a feature for a named door or a climb (*by the side door*, *by the
     drainpipes*); and *hidden,* or *locked,* before a way that is.
- **Optionally, the room's line ends** "Played on its own picture." when its conversation leaves the plan.
- **What can change** is written where the card already writes change: in a Fight's or a Hazard's **Clock** (*each
  round the fire takes a floor's stairs or a floor's air*). The GM turns it into conditions and blocked ways on the
  plan. No new syntax.

What it reads like (the tea house, §5):

> - **Place · Shigure-an, Mr. Manako's tea house.** Four rooms on two floors, and the lane, where they arrive.
>   - **The shop.** *Ground floor, in plain sight; to the lane, to the kitchen, and up the stairs to the corner table.*
>     Low tables, the counter, and the kettle that is always on. ...
>   - **The corner table.** *Upstairs, in plain sight; down the stairs to the shop.* The window that is open in all
>     weathers, and the shrine on the shelf by it. ... Played on its own picture.

**Why one italic sentence, and not lines under each room.** The syntax's rule 1 is "plain words in the file", and its
table says "one line for each room". A sentence of three parts keeps a room to one line, reads as English, and is easy
for a parser: a floor word, a found word, and a list of ways. If the Rules Agent would rather have lines under each room
(**Floor.**, **Found.**, **Leads to.**), the stage takes either. What matters is that the three facts are always there.

**What the plot check would add** (R1, in `card.mjs`): every room has its three parts; every way names a room of the
same place or an outside place; ways go both ways (the shop leads to the kitchen, so the kitchen leads to the shop);
every hidden room or way has something in the card that finds it, as a clue must have two roads; no two rooms on one
floor share a label; the same label at the same place is the same room in every scene; the count in the first line
matches the rooms keyed, as it does today.

### 4.3 On the GM Book page

The Book Agent's page gains one section and one kind of line. In the page's own style:

```md
## Rooms
place: at-shigure-an
arrive: the lane

### The shop {#shop}
floor: ground
found: in plain sight
ways: the lane; the kitchen; up the stairs to the corner table
here: Low tables, the counter, and the kettle that is always on.

### The corner table {#corner-table}
floor: upstairs
found: in plain sight
ways: down the stairs to the shop
here: The window open in all weathers, and Aoi's shrine on the shelf by it.
stage: b1c2e3s6-corner-table
```

- **The `{#id}` is the label made into an id** (*The corner table* gives `corner-table`, a leading "the" dropped), the
  same rule the test applies to `DEPTH.md`, so nobody chooses ids by hand. Two rooms with one label on different floors
  take the floor in front (`first-floor-stairs`).
- **`room:` on the page's other pieces**: a lever, a person, a stage cue or a landing that belongs to one room says
  so (`room: corner-table`). In rooms mode the page groups them under their rooms, and the focused room's come first.
  A person's `room:` is where they are when the scene opens.
- **The ticks** (`design/book-follows-the-table.md` part 1) get one key for each room, `room:<id>`, beside `lever:`
  and `person:`. A tick says the room was presented. A reveal is recorded on its own, with who found it.
- **A stage cue anchored to a room** (`- <cue> @room:<id>: ...`) fires the first time that room is found: the same
  machinery as that plan's part 2 (`@open`, `@<section>`), so rooms and the stage following the Book are built
  together.
- **The keys**, at the head of `## Rooms` when the page is live: **Show the rooms** / **Back to the stage**; **Free**
  · **Ask first** · **Hold**; and on each room **Reveal**, **We're here**, and **Play this room** when it has a stage.
  **Ask the players** sits with them, building its options from the plan (§2.7).

The page's words are the Book Agent's to write for reading at the table. What the tests hold equal is the facts: the
rooms, their floors, how each is found, their ways, who is in each, and which have their own picture.

### 4.4 In the stage's data

Two small pieces, both mine:

**The plan file**, one per place, shared by every scene at that place:
`module/blank-inheritance/stagecraft/plans/<place id>.json`. Ids and shapes, in metres, and no story words:

```json
{
  "place": "at-shigure-an",
  "floors": [
    { "id": "ground", "shell": [[0,0],[12,0],[12,9.5],[0,9.5]] },
    { "id": "upstairs", "shell": [[0,0],[12,0],[12,9.5],[0,9.5]] }
  ],
  "rooms": [
    { "id": "shop", "floor": "ground", "shape": [[0,0],[8,0],[8,9.5],[0,9.5]], "label": [4,4] },
    { "id": "kitchen", "floor": "ground", "shape": [[8,0],[12,0],[12,9.5],[8,9.5]] },
    { "id": "corner-table", "floor": "upstairs", "shape": [[0,0],[6,0],[6,5],[0,5]] }
  ],
  "ways": [
    { "between": ["shop", "lane"], "kind": "door", "at": [[3,9.5],[4.5,9.5]] },
    { "between": ["shop", "kitchen"], "kind": "door", "at": [[8,3],[8,4.2]] },
    { "between": ["shop", "corner-table"], "kind": "stair", "at": [[6.5,1],[7.5,2.5]] }
  ],
  "outside": [ { "id": "lane", "side": "south" } ]
}
```

- **The building's outline comes from the map.** The map's building index already holds every building's footprint
  (`data/map/buildings-index.json`; Shigure-an is building `0b95d637fdf37455`, 118 m², and the Counting House
  `c0c125c375369c87`, 240 m²). A small tool turns a footprint into metres, squared to its long side, so the tea house on
  the plan is the same shape as the tea house on the Atlas. A floor's outline may be smaller than the footprint (a
  top floor under a roof).
- **I draw the rooms** inside the outline from the Place block: its floors, its rooms and its ways, sized by sense (a
  kitchen smaller than a shop). I check the plan by screenshot on the bench. Later the GM gets an **Edit plan**, moving
  corners by hand the way Edit stage moves zones, harvested home.

**The stage's `rooms` entry**, in `stages.json`, beside its places and life: `"rooms": { "plan": "at-shigure-an",
"cards": "hide", "dim": 0.35 }`. A room's own picture is an ordinary stage of its own in `stages.json`, named on the
page's `stage:` line.

### 4.5 Live state, and the record

- **During play** Stagecraft keeps the plan's state in the building's scene: the mode, what is found, each room's
  condition, each way's state, each token's room, the focus, and the move switch. One writer, the GM's screen; a
  player's click is a request to it, as a held card is today.
- **For the record** the bridge writes each change into the Book's record as it happens: *21:14 Found: the coal door
  (a recruit, by Knows · The old waterfront)*, *21:16 that recruit: hall → press room*, *21:18 First floor: Smoke*,
  each recruit by the name their player gave them. The Book already
  exports its state two seconds after each change, the harvest brings it home, and `npm run debrief` can then tell the
  evening's search room by room. This is her "much better record of session", for rooms.
- **Between visits** the record keeps, per place, what the six have found, and the bridge hands it to the stage when a
  scene at that place goes live (§2.11). The episode reset does not clear it, because it is the six's own knowledge of
  the city. Where in the record it lives is the Book Agent's to say.

### 4.6 The tests that hold the levels equal

| Test | What it holds | Where | Built by |
| --- | --- | --- | --- |
| **R1** | The Place block reads: every room has its floor, how it is found, and its ways; ways resolve and go both ways; every hidden thing has what finds it; labels short and unique on a floor; one label, one room, at one place | `story/tools/card.mjs` and its tests | the plot tools' owner, on the Rules Agent's syntax |
| **R2** | The page's `## Rooms` matches its scene's Place block: the same rooms, floors, found, ways and own pictures; each person's `room:` matches who is there | `test/` beside the Book's page tests | Book Agent |
| **R3** | The plan matches the page: a shape for every room on its floor, an opening for every way, of the right kind (door, stair, exit, climb), hidden alike; nothing more | `test/rooms-plan.test.mjs` | Stagecraft and Scene |
| **R4** | The stage matches both: its `rooms.plan` file exists; every room with a `stage:` has that stage in `stages.json`; the plan's place is in `ledger/places.md` | `test/rooms-plan.test.mjs` | Stagecraft and Scene |
| **R5** | The plan is drawable: rooms inside their floor's outline, no two overlapping, every door on a shared wall, every exit on the outline, every label fitting its room at 14 px on a 1280 by 720 screen; the outline's area within 15% of the map's footprint | `test/rooms-plan.test.mjs` | Stagecraft and Scene |
| **R6** | Stagecraft's own rules (§6): reachability, moves in each switch, finding by going in, conditions by floor, and a player's view never holding anything unfound (serialised and searched) | `module/stagecraft/test/rooms.test.mjs` | Stagecraft and Scene |

So a change in `DEPTH.md` that adds a room fails R2 until the page has it, and R3 until the plan does. Each failure
names the file to fix and the agent who owns it.

### 4.7 What changes in the team's line (TEAM.md, for the Boss)

- **Stage 2** asks for "a top-down map ... wherever the card has a fight or keyed rooms". With rooms mode, keyed rooms
  ask for a **room plan** instead; a top-down map stays for fights on the grid (D146).
- **Stage 4** adds: *its room plan (Stagecraft and Scene), wherever the card keys a Place.*
- **Stage 5** adds the page's `## Rooms` (Book).
- **Stage 6** adds, for a scene with rooms: a split party on the plan, a room found mid-scene, and rooms mode in and out,
  played in the rig (QA).

## 5. Case one: Shigure-an, Mr. Manako's tea house

*Episode Three's Scene 6, "The tea house again". Everything written here as `DEPTH.md` is an illustration of the form,
drawn only from what `DEPTH.md` and `ledger/places.md` say today. The real block is the Plot Agent's. Where the story
does not yet say, it is marked as theirs to say.*

**What the story has.** A small old tea house on the Slope (118 m²). A corner table upstairs, by a window open in all
weathers, looking down on the lane, with Aoi's shrine on the shelf by it. A kettle always on. On a Thursday the shop is
closed for a private party, and forty kind, ordinary people go in by the side door. A Back-Street Showman knows the
shape of a back-street show's side door. The heart of the scene is a conversation: Mr. Manako's question about the
nought, and what a recruit answers.

**The Place block, as it might be written:**

> - **Place · Shigure-an, Mr. Manako's tea house.** Four rooms on two floors, and the lane, where they arrive.
>   - **The shop.** *Ground floor, in plain sight; to the lane, to the kitchen, and up the stairs to the corner table.*
>     Low tables, the counter, the kettle that is always on. On a Thursday it is shut, and the woman with the tray
>     keeps the side door.
>   - **Kitchen.** *Ground floor, found by going in; to the shop.* (What is there is the Plot Agent's.)
>   - **The corner table.** *Upstairs, in plain sight; down the stairs to the shop.* The open window and the shrine;
>     Mr. Manako pours here. Played on its own picture.
>   - **The party room.** *Ground floor, hidden: Knows · A Back-Street Showman, or the side door on a Thursday; to the
>     lane, hidden, by the side door.* Where the forty go on Thursdays. (Where it is, and what is in it, are the Plot
>     Agent's to say: `DEPTH.md` does not yet say which room the forty go into.)

**How it plays.**

1. The scene opens on the tea house's front, the lane and the shopfront, and whoever the page puts there as cards
   (its picture is the Midjourney Agent's, from `ART.md`).
2. The GM shows the rooms. Two sheets, GROUND FLOOR and UPSTAIRS. Found from the start: **The shop**, and **The corner
   table**, because the open window can be seen from the lane. The ground floor's outline has a blank stretch at the
   back: the kitchen, not yet entered, and, unknown to anyone, the party room.
3. Players click. Two go into the shop. One goes up the stairs to the corner table. The others stay in the lane.
4. **A room found mid-scene.** On a Thursday, the recruit in the lane who is a Back-Street Showman looks at the side
   door and knows its shape. The GM reveals the **side door** as a way, and nothing beyond it: a door on the outline
   that opens into blank. The player clicks it ("I go through"), and the GM, with the woman with the tray, says no,
   kindly. The door stays found. The room behind it stays unfound, and on the plan that blank says more than any
   description could.
5. **A conversation on its own picture.** The GM presses **Play this room** on the corner table. Every screen goes to
   the corner table's own stage, with its window and its shrine; the recruit whose token is upstairs comes on as their
   card, with Mr. Manako's. The others are in the deck, downstairs. The conversation is played. **Back to the plan**,
   and the recruit's token is still at the corner table.
6. When a later scene at the tea house opens its rooms, the side door is already found.

## 6. Case two: the Counting House on fire

*Chapter 3's "The Counting House". The same caution as §5: this is the form, filled from what `DEPTH.md` and
`ledger/places.md` say today.*

**What the story has.** A narrow building (240 m²) on the corner where the quay meets the main road. Three brass plates
on one door: a bookmaker's, a moneylender's, a notary's. The wager is upstairs, the ledgers on the first floor, and the
press in the cellar, bolted to the floor. A kiosk across the street sells the paper. The night before the raid it
burns. Three things cannot all be saved: Abacus and his book on the top floor, the ledgers on the first, the press in
the cellar. A ratfolk clerk with a deed box is on the stairs. A Tug-Yard Hand knows the cellar has a coal door to the
quay. A mitflit recruit can go up the outside by the drainpipes. Each round the fire takes a floor's stairs or a
floor's air, and the cellar burns last.

**The Place block, as it might be written:**

> - **Place · The Counting House.** Five rooms on four floors, and the street, where they arrive, and the quay.
>   - **Front office.** *Ground floor, in plain sight; to the street, and to the hall.* Behind the door with three
>     brass plates.
>   - **The hall.** *Ground floor, found by going in; to the front office, up the stairs to the ledger room, and down
>     the stairs to the press room.* Mr. Nezu, on the stairs, with the wrong box.

(Two things here are the form's, not the story's. `DEPTH.md` names no front office or hall: they stand for whatever
rooms the Plot Agent keys on the ground floor. And on a plan a stair is a way between two rooms, not a room, so that the
fire can take one floor's stair and not another's. Somebody "on the stairs" is drawn in the room at the stair's foot,
beside it. If the Plot Agent would rather key the stairs as a room of their own, the plan can draw a stairwell on each
floor; the fire then takes a stairwell instead of a stair.)
>   - **Ledger room.** *First floor, found by going in; down the stairs to the hall, and up the stairs to the wager
>     room.* The ledgers that say who has been buying permits.
>   - **Wager room.** *Top floor, found by going in; down the stairs to the ledger room, and to the street by the
>     drainpipes.* Abacus, who will not leave without his book.
>   - **Press room.** *Cellar, found by going in; up the stairs to the hall, and hidden, to the quay by the coal door
>     (Knows · The old waterfront).* The seal press, bolted down, its slip inside the cover.

(The kiosk across the street could be an outside place on the plan, where a token can stand to ask the newspaper
seller. That is the Plot Agent's call.)

**How it plays.**

1. The scene opens on its own picture, the building from the street at night (the Midjourney Agent's, from `ART.md`).
2. Rooms mode. Four sheets side by side: CELLAR, GROUND FLOOR, FIRST FLOOR, TOP FLOOR. Found: the **front office**,
   seen through the door. The other floors are outlines with nothing in them yet. If a recruit was at the evening's
   wager, their token is already on the top floor, in the **wager room**, found because they are in it.
3. The GM sets the switch to **Ask first**: every move is a round's decision.
4. **A split party.** Two tokens run for the stairs, the hall is found, and Mr. Nezu's token with it. One goes on up and
   finds the ledger room. Two go higher, into the smoke. The mitflit recruit asks to climb the drainpipes; the GM
   accepts, and the token goes straight from the street to the wager room. One goes down to the cellar, and the press
   room is found.
5. **The fire on the plan.** Each round the GM marks what the fire takes: **Smoke** on the first floor; then the stair
   from the hall to the ledger room **blocked**. Everyone sees at once who is cut off. Whoever is on the top floor now
   has two ways down: a blocked stair, and the drainpipes.
6. **A room found by what a recruit knows.** The Tug-Yard Hand in the cellar says there is a coal door to the quay. The
   GM reveals the way, and the cellar has a way out that does not pass the fire.
7. Each round the GM presses **We're here** on the room she is running, and her page shows that room's people, its
   levers and its checks: Abacus and his book, the ledgers, the box, the slip.
8. When it is over, the record holds every round, room by room: who went where, what was found, and what burned.

There is no conversation on its own picture here: in a fire, everything is played on the plan. That is the usual case.

## 7. Stagecraft: the parts to build

Stagecraft stays a module of its own: it knows plans, rooms, ways and tokens, never the Book, `DEPTH.md` or a place in
Kurose (the boundary test holds it).

- **`core/rooms.mjs`, pure:** a plan's floors laid out as sheets in the room the screen leaves (sheets side by side,
  two rows for five or more); reachability through found, open ways; a move's verdict in each switch (go, ask, refuse,
  and why); finding by going in; conditions on a room or a floor; a token's place in its room, clear of the label; and
  the player's view, built from the state with everything unfound left out. Its tests come first.
- **`foundry/rooms.mjs`, the drawing:** an SVG layer above the stage's canvas and below Foundry's own windows, sized to
  the open middle of the screen that Stagecraft already measures for the deck (the margins of the GM Book, the
  sidebar, the hotbar), moved out of the chat box's way as the deck's tiles are. The dark wash is a plain layer between
  the canvas and the plan. Clicks and drags on rooms, doors and tokens; a right-click menu for the GM.
- **While the plan is up** the stage's cards are hidden (each card's `setShown`, which the deck already uses), the view
  goes home and stays there (no panning under a plan), and the stage stops drawing until the plan goes away.
- **The API** (`api.rooms`), for the adventure's bridge: `show(scene, plan, { found, cards })`, `hide(scene)`,
  `reveal(scene, ids)`, `setWay(scene, id, state)`, `setCondition(scene, target, condition)`, `focus(scene, roomId)`,
  `move(scene, tokenId, roomId)`, `setMoves(scene, "free" | "ask" | "hold")`. Hooks: `stagecraft.roomsChanged` (once,
  on the GM's screen, with the whole state, for the record), `stagecraft.roomAsk` (a player asks to move or to go
  through a door), `stagecraft.roomPlay` (the GM asks to play a room on its own picture: the bridge changes scene).
- **The bridge** (the adventure's side): reads the page's `## Rooms` and the plan file, feeds `api.rooms`, builds the
  choice prompt's options, applies its picks, writes the record, and changes scene for **Play this room**.
- **Version**: Stagecraft 0.23.0 (0.22.0 is the deck).

**The traps already known** (`.claude/rules/stagecraft.md`): the host's Escape handler is on `document`, capture, and
the plan's menu must listen on `window`, capture, to win. Bench checks run on SwiftShader; the GPU only with her OK.
Before any live Foundry check, rebuild the bundle.

## 8. What it costs on her graphics card

- **The plan** is drawn by the browser, not by the 3D renderer: a few dozen polygons, lines and labels, and at most a
  dozen small round pictures. It is redrawn only when something on it changes, and a token's walk is a plain movement
  the browser does on its own.
- **The stage underneath stops drawing** while the plan covers it. An ordinary stage draws about 20 times a second when
  nothing moves (`core/pace.mjs`); under the plan it draws once, to settle, and then not at all.
- **So rooms mode costs less than the stage it covers.** The bench measures it on SwiftShader against the same stage
  without the plan, as a relative number. A measure on her real GPU happens only with her OK.
- **Memory**: the round pictures reuse what the cards already loaded. Well under a megabyte more.

## 9. The prototype, before anything is built for real

Proved on the bench and in the local Foundry only (the playtest rig on 30100, held by one agent at a time), never on
her live world, with screenshots at every step. Before step 1 the Boss pauses the auto-sync.

1. **Pure first** (half a day): `core/rooms.mjs` and the plan format, with R6's tests, on a test plan of the Counting
   House's shape (four floors, five rooms, a hidden coal door, a climb), clearly a test fixture, never shipped.
2. **On the bench** (a day): the plan over a stand-in stage (an existing 2.0 picture, since the Counting House has
   none yet). A check screenshots: rooms mode in, at 1920 by 1080 and 1280 by 720; a reveal; a split party over three
   floors; Smoke on a floor and a blocked stair; Ask first, with an arrow waiting; rooms mode out with the cards back
   where they stood. And the stage's drawing rate under the plan, against without it.
3. **In the rig, as the GM and two players** (half a day): a player's click moves their token on all three screens; Ask
   first waits for the GM; a reveal reaches the players and nothing unfound reaches them before it; a reload lands in
   the same state; the choice prompt offers the reachable rooms and its picks move the tokens; **Play this room** goes to
   another stage and **Back to the plan** returns with every token in place.
4. **Her look**: the screenshots go to the Boss for Ingram, with her four questions (§10).
5. **Then for real**: the Rules Agent's syntax settled, the Book Agent's `## Rooms` parse and keys, R1 to R5, and the
   first real scene with rooms, a scene at a time down the line.

## 10. Questions for Ingram

Each in plain words, with what it changes. My recommendation comes first in each.

1. **The cards while the plan is up.** You said "We might hide the Stagecraft cards during this moment." Hiding them
   keeps the plan clear and lets the stage stop drawing, which is lighter on your graphics card. Leaving them faintly
   visible under the plan keeps the people in the scene in view. *I recommend hiding them, with a key to bring them
   back for a moment.*
2. **A building of several floors.** All the floors side by side on one screen, smaller, so a party split over three
   floors is in view at once (the Counting House fire), or one floor at a time, bigger, with tabs to change floor.
   *I recommend all at once, since a split party is the case this is for.*
3. **How free the players' moves are.** A player's click moves their token at once ("Free"), or waits for your nod
   ("Ask first"). Both are a switch you can throw during a scene. *I recommend Free as the usual, and Ask first for
   tense moments like the fire, where every move costs time.*
4. **The other people on the plan.** When a room is found, should the people in it show as round tokens too (Abacus on
   the top floor, Mr. Nezu on the stairs), or only the six? *I recommend showing them, with your hand able to hide any of
   them, since knowing who is in a room is often why the players go there.*

Decided as small calls, unless she says otherwise: what the six find in a building stays found on later visits
(§2.11); a room's label is what the room is for, and is the same in every scene at that place (§4.2).

## 11. Not in this design, and later

- **A fight inside a building.** A fight on the grid is the Combat Map Agent's (D146). A fight played on the plan, with
  rooms as positions (the same room engaged, the next room near), as the fight board does for zones (`stage.md` §8.6),
  can come later on the same data.
- **Edit plan** for the GM, moving a room's corners by hand at the table and saving them home, as Edit stage does for
  zones.
- **A plan for a large outdoor place** (the scrapyard's half mile of wrecks): the same polygons, as areas instead of
  rooms, when a scene needs one.
- **The sound of a room**: a soundscape per room, so the kitchen sounds of the kettle as the focus moves there. Easy
  later, on the existing soundscapes.

## 12. Where this stands

Designed, not built. Waiting for the Boss's review, and for the Boss to send §4 to the Plot Agent and the Rules Agent
(the Place block), §4.3 to the Book Agent (the page), §3 to the CSS / Style Agent (the look), and §10 to Ingram. When it
is approved, the next step is §9 step 1, after the auto-sync is paused.
