# The GM Book

**Status:** built on the branch `gm-book/reimagining` (2026-10-25), from Ingram's overnight brief: read the UI/UX review of
the Scene Runner (the claude.ai doc *UI/UX review: Scene Runner and module interface*, kept at
`attic/reviews/ui-ux-review-2026-10-25.md`), then reimagine the GM's tool and rewrite Episodes One and Two together, "a UI with
breathing space, slightly larger than current sized text and clarity", and "a story with some fun choices to make along
the way, that have fun impacts". This document is the design; the case for it, with 32 screenshots, is the report
`reviews/gm-book-shots/report.html` (published privately as https://claude.ai/artifact/Ud7KKQYX5VFk46TKr2SitJ).

**Approved 2026-10-25.** Ingram, after reading the report: "The GM Book should completely replace the scene runner, I've
read your report and I'm very impressed with it as an improvement." The Book replaces the Scene Runner entirely; until
the haunts and the night's rests are rewritten as Book pages, the Runner stays in the module, untouched, for those alone.

## 1. What a GM needs from a tool at the table

A GM at the table is doing three things at once: talking, listening, and glancing down. Everything on the screen has to
be answerable in one glance, and nothing may cost a scroll to find. The review measured the old Runner at about 74
screens of scrolling to read Episode One, and found that the size of a scene on screen tracked how much speech it had,
not how hard it was to run (PAT-1, PAT-3). The tool has to answer nine questions, in this order of how often they are
asked:

1. **Where am I?** The scene, what the table is looking at, how long we have been here, what comes next.
2. **What do I say now?** The read-aloud, big and continuous, in order, and the spoken menu that goes with it.
3. **What can they do here?** The levers, each with what it pays, its roll and all four results, on the card.
4. **Who is here?** What each person wants, says first, will tell, will never tell, and how they feel about the group.
5. **What is secret?** Kept apart from everything spoken, behind a deliberate press.
6. **How can this end?** The landings, and what each one makes true later.
7. **What has already happened that changes this?** The earlier choices, surfaced where they matter, with names.
8. **What do I press?** Going live, asking the players, asking for a roll, a handout, a fight: each one obvious, and the
   one-way ones unmistakable.
9. **What did I decide?** One stamp for how the scene landed, and a note line that costs nothing.

## 2. The shape of a scene: Open, Play, Land

The review's thesis (tab *Toward a redesign*) is adopted whole: a scene is three things with three lifespans, and
authoring weight belongs at the two ends.

- **Open** (setup): short, scripted, reliable. The point of the scene in one plain sentence; what earlier choices change
  here (**Because**); the read-aloud as one continuous text; **Then say**, the spoken menu that joins the mood to the
  options (PAT-2); who is on stage.
- **Play** (drift): not a script but a board. **Levers** are what the players can do here, each a typed card (Talk,
  Look, Do, Choice, Fight, Give), carrying its outcome text inline. **People** are cards with an attitude dial.
  **If they…** answers attack, lie, refuse and walk out. **Secrets** sit in their own guarded drawer.
- **Land** (resolution space): two to four named ways the scene can end, each with what becomes true, what the players
  are told, and a free "Something else". The GM stamps one; the stamp stays provisional until the scene is closed (the
  FATE discipline: collect everything, decide once). Episode threads (stakes questions, PbtA's sense) are marked here.

The three are tabs, numbered 1 2 3, so no part of a scene is more than one press from any other, and none of them is
long. A Book scene is written to fit: an Open of about a screen, a Play board of six to ten cards, two to four landings.

## 3. The look

The paper register (visual-identity.md §1b): the Book is a document a person wrote, so it is set like a printed module.

- **Type.** Body text is 18px Signika at 1.6 line height; read-aloud is 21px Spectral at 1.7, in a boxed panel with a
  brass rule, measure capped at about 68 characters; Read out mode sets it at 28px. Sized for Ingram's screen, a 16:9
  4K monitor at 150% (a 2560 x 1271 window), where every screenshot in the report was taken. Labels are Antonio, tracked. Numbers are Share Tech Mono.
- **Space.** 30px padding inside the page, 16px between cards, nothing touching the edge. One idea per card. Cards sit
  in two columns from a page 860px wide and three from 1200px (the Wide size on her screen). The breathing room is in
  the type and the line height, not in dead height: a closed card puts its tags on the kind line, and the header and
  footer are kept slim, so Intake Medicals' whole board fits one screen at Comfortable (measured, §12 of the report).
- **Genre boxes.** Each lever kind has one icon and one colour band, in the campaign's honest palette, the way Paizo's
  Encounter / Exploration / Treasure boxes answer "is there a fight here" by shape alone: Talk (brass), Look (phosphor
  green), Do (steel blue), Choice (amber), Fight (signal red), Give (bone). Violet stays reserved for Claimants.
- **Secrets** are the one dark surface on the page: ink-black, closed until pressed, with a lock. They are never inline
  with read-aloud text (PAT-6).
- **One-way actions** (a handout, a fight, going live, closing a scene) wear a hatched edge and a ⚑, and ask in place,
  never in a modal (PAT-4): the first press arms the button and says what cannot be undone, the second does it.
- **Width** is one of three visible sizes (Narrow, Comfortable, Wide), shown on the header with the current one lit.
  There is no hidden drag handle and no invisible stored state (PAT-5, G8, G9). The Book never collapses its layout
  silently: below its smallest size it says so.

**Short windows (bi-305, 2026-10-31).** The look is drawn for a tall window (2560 x 1271). Under 860px tall the header and footer used to keep their
natural height and leave the page no room: a 527px-high window showed no body at all. A rule for short windows now caps the header at 36% of the
height and lets it scroll inside itself with the Open / Play / Land tabs pinned at its foot, and caps the footer at 28%; type sizes do not move, and a
taller window is untouched. Measured in a real Foundry (the playtest rig), body space before and after: 564x527 0 to 190px, 1024x768 217 to 343px,
1280x720 169 to 312px, 1366x768 217 to 343px, 1280x1000 449 to 449px. `test/tier1-book-short-window.test.mjs` holds the rule's shape.

## 4. Reading is not cueing

The old Runner fused "open this scene's script" and "show this scene to the table" into one click (M3), and gated every
cue with a modal (G7) that stacked four deep. In the Book:

- Opening a scene in the episode list, or pressing Next, only changes what the GM is reading. The table never moves.
- The header always says what the table is on: **● Live** when the GM is reading the live scene, or **Reading ahead —
  the table is on Kit Issue** with a **Go live** button.
- Go live is a one-way action (§3): armed by one press, done by the second. A drafted scene says "Draft" on the button
  itself; there is no separate modal and nothing can queue.
- The time on a scene is the time since it went live, capped: anything under a minute reads "just now", anything over
  six hours reads "—" (G6).

## 5. The format: a scene is a Markdown page

Ingram's second named fear is that writing content becomes a second job. A scene in the Book is written as a Markdown
page that reads like a printed module, so it can be written and read in any editor and on GitHub, and is compiled by
`npm run book` into the JSON the module loads (`data/book/<episode>.json`). The grammar is small and strict, and the
build names the line of any mistake.

```
gm-book/
  cast.md                    every recurring person, once: who they are, how they talk, their DCs
  c1e1/_episode.md           the episode: its point, threads, flags, and what is NOT a thread
  c1e1/01-from-up-here.md    one file per scene, in play order
  ...
```

A scene page:

```markdown
---
id: c1e1-assembly
title: Assembly
shape: speech, choice
minutes: 20
where: The drill hall, on the island.
clock: day 2, morning
backdrop: episode-c1e1--assembly
sound: episode-c1e1--assembly
cast: takamine, vetch, brack, wren
---

The point: They hear why the Directorate is in Kurose, choose how to stand for the anthem, and Vetch collects them.

## Because
- if filed-loudly: The hall already knows about the vial.

## Open
> The drill hall smells of floor polish and four hundred people.

### Then say
- You can stand for the anthem, or not.

## Levers
### Choice · The anthem
ask: The piano starts and four hundred people stand. What does your character do?
each: yes
- Stand and sing | Stand, and sing the words you know. | Nothing on the record. [+stood-and-sang]
- Stay seated | Stay in your seat. | Vetch writes the name in his book. [vetch -1] [+in-vetchs-book]

### Look · The charter
check: Society DC 15
gets: The four founders' signatures.
success: They read three of the four names. [+read-the-charter]

## People
### Seiichi Takamine {#takamine}
wants: This intake to understand what it has joined.
opens: "My name is Seiichi Takamine."

## Secrets
- Wren is watching the intake, not the speaker.

## If they
- walk out: Vetch follows them to the door and writes the name down.

## Landings
### They listened {#listened}
looks like: Everyone stood, or nobody made a scene of not standing.
becomes: Nothing on the record yet. [+assembly-quiet]
told: Section Nine sat through the address in the front row.
```

**Effects** are tokens in square brackets at the end of a choice option, a check result or a landing:
`[+flag]` sets a flag, `[-flag]` clears one, `[vetch +1]` moves a person's attitude one step, and
`[thread rand]` marks a thread as touched. **Conditions** (in Because and in a lever's `only if:`) are a flag, `not
flag`, or `person >= friendly`, joined by `and`. Every flag is declared in its episode's `_episode.md` with what it
means; the corpus test fails a flag that is set and never read, read and never set, or used and never declared, so a
choice cannot land in a void and a plant cannot be forgotten. A flag that only exists to be remembered is declared
`log` and is shown in the episode's record instead.

**A check line** names its ways and a DC, then its words: `check: Society or Diplomacy DC 15, blind`. Every player
picks one of the ways and rolls it in the check console, each result kept, so a check is how the whole group is asked
(her word, 29 November 2026: "SF2E has no group throws but I will often ask the whole group to choose from a list of
skill options"). Ways at other DCs follow a semicolon, each group with its own DC:
`check: Crafting or Survival DC 15; Old Kurose Lore DC 13, blind`. A Lore is named as on the sheet; the Book makes it
sf2e's own slug for that Lore (`old-kurose-lore`, `core/book/parse.mjs#loreSlug`), and a player whose character lacks
that Lore rolls it untrained, as the rules allow for Recall Knowledge (`foundry/check-console.mjs#statisticFor`). Each
way's DC goes onto its roll, so the dice cards show the DC and the degree. The words: `blind` (or `secret`), and
`texture` or `matters`.

**Tracks** are counts that run across pages and sessions and fill by themselves (her word, 30 November 2026: "any levers
which you can effectively fully automate ... we can have more things that we track IF they are the sort of thing you can
automate"; they add no lever, so they do not count against the ten a page). A track is declared once, in an episode's
`_episode.md`, under `## Tracks`, and any page of any episode may use it (`core/book/tracks.mjs`):

```markdown
## Tracks
### Bells {#bells}
kind: progress
start: 0
against: Section Eight 12
mark: knows the count cold
- at 13: Section Nine wins: Ota gives them the last round of the next lesson to ring themselves.
```

`kind:` is `progress` (GM Core's Victory Points), `influence` or `countdown` (a time limit counted down); `start:` its
first count (Daylight 6); `scores:` its own table if not GM Core's (`scores: crit 1, success 1, fail 0, critfail -1`);
`against:` a rival's fixed total, shown beside the count; `mark:` what a player who rolls a critical success into it is
marked (Bells' "knows the count cold"); and each `- at N:` the payoff line put on the live page, once, when the count
reaches or passes N either way. It moves three ways:

- **A check feeds it** as the check closes: `check: Perception DC 15; Religion DC 15, feeds bells` adds every roller's
  degree; `feeds daylight once` counts the best degree once (a group's one plan, First Period's route).
- **A card costs it** as the GM ticks the card (it happened), and gives it back unticked: `costs: daylight 2` on the
  card (Shigure-an). Ticking twice never spends twice.
- **A page costs it** as it goes live: `costs: daylight 1` in its front matter (the tram).

A page that reads a track shows it at the top of its Main tab, with its rival, what it has paid, the next threshold and
who is marked: `reads: bells` in its front matter (the Canteen reads Bells; the third day reads who knows the count cold).
A card that feeds or costs one says so, with the count now. Nothing else shows it: no strip of its own. A threshold
reached is a notice and a session-log line too. The counts are the Book's own state (`bookState.tracks`), on the admin
panel's reset list with it; only the acting GM's screen moves them, so a second GM's screen never counts a roll twice.
The build refuses a page that feeds, costs or reads a track no episode declares.

A choice made by each player (`each: yes`) records who picked what, so a later Because names them: "Because Aiko and
Ren went to the workshop: +2 on the panels."

## 6. State

One world setting, `bookState`, written only by the GM:
`{ episode, reading, live, liveSince, flags, picks, attitudes, landings, read, results, threads, story, haunts, clocks,
met }`. Attitudes are SF2E's five steps (hostile, unfriendly, indifferent, friendly, helpful); a person's starting step
comes from `cast.md`, and the state holds the step they are on now. `story` is the episode the table was last live in
(the haunts read their rumour sets by it); `haunts` holds tonight's visit to each haunt (§13); `clocks` a fight card's
clock (§14); `met` who has been brought on the stage before (§14). The pure model is `scripts/core/book/state.mjs`;
nothing in it touches Foundry. What a haunt remembers between nights is not here: the haunt engine's own settings keep
it (`runnerDecks`, `hauntAttitudes`, `hauntFactions`), so nothing the table did at a place before the Book was lost.

## 7. The players' side

Nothing a player heard used to be kept anywhere (PAT-8, P5). The Book keeps **The Story So Far**, a journal every player
can read: when the GM marks a read-aloud as read (or reads it in Read-out mode), it is filed on that scene's page, and
when a scene closes its landing's `told` line is added. Nothing GM-only can reach it: only read-aloud and `told` text
are ever written there, and both are player-facing by definition.

## 8. What it reuses

The Book is new code over old plumbing, and reuses rather than rebuilds: `director-panel.mjs#cueScene` and the travel
sequence to move the table; the Check Console (`openCheckConsole`) to put a roll to the table, with the Book's lever as
its source; the choice prompt (`openChoicePrompt`) for every group question, with "Something else" added automatically;
`fight-setup.mjs#setUpFight` for fights; `handouts.mjs#fileHandout` for papers; `stage.mjs#summonToStage` for the stage;
`audio-director.mjs#applySoundscape` for sound; `session-log.mjs#recordLogEntry` for notes. The Foundry scenes, art and
Stagecraft stages built for the old briefs are the Book's backdrops (`backdrop:` names the old brief).

## 9. Tests

`test/book/*.test.mjs`: the parser (grammar, errors with line numbers), the state model, the view model, and the corpus
(every page in `gm-book` builds, every reference resolves, every flag is set and read, every choice has a blurb and
a consequence, every landing has a `told` line, every scene fits its budget); `test/book/haunt.test.mjs` (the haunt
grammar, the engine's shape, the view, and that every haunt page carries everything its scene brief did while it is
still the imported text); `test/book/jobs.test.mjs` (objective chips, stage cues, a fight's clock, the day ring, and
that Episode One's pages carry exactly the 26 objective acts and 3 stage cues the old briefs did). `tools/book/shoot.mjs
after` drives a real Foundry (the playtest rig's, port 30100) with real clicks and takes the screenshots in the report.
Three live checks, each with real clicks in the rig, each putting back what it changed: `tools/book/live-check.mjs`
(a fight, editing and sealing a page), `tools/book/haunt-live-check.mjs` (a haunt page, its deck, its regulars, the
rumour mill, the rest, closing the night, and the whole rest flow through The City), `tools/book/jobs-live-check.mjs`
(objectives given, ticked and closed; the compactor rising on a real round; the nest waking on the stage; the day ring).

## 10. Carried over, and not yet

**The Scene Runner is retired (2026-10-25, bd bi-jrj).** Everything it did that the table needs is in the Book: the
haunts, the night's rests and the Magic Show (§13), objectives, stage cues, a fight's clock, the day ring and first
entrances (§14), the Location Editor (the header's **Map** key), the City's queue of groups (closing a scene that was
one group's turn moves the next group on). The Palette's "GM Book" entry, the Console hub's tile, the deck's script key,
the admin panel's Jump and the opening titles all open the Book. Its window, templates and party panel are deleted; its
settings `runnerEpisode`, `runnerBrief` and `runnerRuns` are no longer registered (a reset snapshot that still holds
them skips them).

The tools that drove the Runner drive the Book now (bd bi-orp, 2026-10-25): the playtest rig's GM walker walks every
Book page and every haunt's night through the Book's own keys (`pt walk --episode c1e1`, `c1e2` or `haunts`), the
coverage ledger, the probes and `read-aloud` read `bookState` and the Book's pages, the check console's live check
(`tools/check-console/live-check.mjs`, in the rig) opens a check from a card's **Ask for the roll** and sees the rolls
land on the card, and the click-through check (`tools/overlay-check/click-through.mjs`) measures `#bi-book`, shut and
open. The Runner's styles (about 550 rules) and its last pure modules (beat-autofire, note-lines, runner-party,
scene-edit-sheet, scene-spectrum) are gone with their tests.

Not yet: the Approvals Desk does not read Book pages (the Sign-Off does, §12). The Sign-Off's
automatic checklist (the board's Completeness checks) reads the old briefs; on a Book page the four passes are run in
the conversation and recorded with the same commands. `attic/canon/scenes/` still holds the old briefs, which the story tools
read; the Book's pages have moved on from them (the Episode One rewrite, the prose pass), so the pages are the play
text and the briefs are what the story tools know.

## 11. Her edits (design/scene-edits.md, her hard rule)

Ingram rewrites scenes only on the live server, and nothing old may overwrite what she wrote. In the Book:

- **Edit page** (a key on the header) opens the page itself, the Markdown it was built from, in a text box. The line
  under the box says, as she types, whether it still reads as a page (and which line does not); **Save** is off until
  it does. Typing never re-renders the window. Cancel with unsaved changes arms first, like every one-way action.
- **Save** writes one immutable record into the module's `storage/` (`core/book/edits.mjs#makeEditRecord`): the page
  as she left it, the page she started from, and a hash of each. A deploy never touches `storage/`.
- **What the Book shows**: each compiled scene carries its page and its hash (`file`, `source`, `sourceHash`); her
  latest record for a page is laid over it until the deployed page is hers (`overlayEdits`), and the header says
  "Your edit · saved 12 min ago". A record the ledger calls settled is never laid over a page again.
- **Home**: `npm run book:edits` (also step 0 of every deploy) pulls the records into `harvest/book-edits/` and merges
  each three ways with `git merge-file`: her page word for word if the repo has not changed; both changes if the repo
  changed elsewhere; a **clash** if it changed the same lines, which writes nothing and is settled her way with
  `resolve <id> --hers`. Each merge prints her change line by line. The ledger is `data/book/edits.json`, written only
  by the tool and deployed with the Book.
- **The guard**: `npm run book:edits -- check`, a test, and every deploy fail while any line she wrote in a merged edit
  is missing from its page (she may take her own lines back out; nothing else may).
- Live check: `node tools/book/live-check.mjs` in the playtest rig (real clicks and typing; it cleans up after itself).

## 12. Sealing a Book page

**Her seal in the Book (D097, 2026-10-25).** Ingram reads a page in the Book and presses **Seal this page** (one-way: the
first press arms it, the second seals the page as it reads now, her own edit included). The press is one record in the
module's `storage/` (`core/book/seals.mjs`), naming the page and the hash of the text she read; the Book shows the page
sealed at once (the Draft mark and the key go, "Sealed · saved just now" shows). `npm run book:edits` (and deploy step
0) brings the record home and, after her edits are merged, applies it through `tools/book/seal.mjs book-key`, which refuses if the
page is no longer exactly the text she sealed; `core/promote.mjs#sealByReading` decides, as `seal()` does for the passes.
No Sign-Off passes are needed for a Book page. She may also seal by saying so in chat, which Claude records with
`tools/book/seal.mjs`.

**Or the Sign-Off's passes.** A Book page can still be sealed with the Sign-Off's own commands and the same `seal()` decision (`node
tools/book/seal.mjs pass b1c1e1s1-dawn comprehension CLEAR` and so on). Its record lives beside the pages in
`gm-book/reviews/<scene id>.json`, written only by `tools/book/seal.mjs`; a seal sets the page's front-matter status to
`live`, which takes the Draft mark off its header and its Go live key. The build refuses a page that says `status:
live` without a sealed record behind it, so a status typed into a page (an edit included) cannot pass as a seal.

## 13. Haunts: a place run as a menu

A haunt (design/haunts.md) is a place the group keeps coming back to: its regulars remember them, a deck of events is
drawn from at random and never repeats what the table saw, and a night there restores a fraction of maximum HP. Haunt
pages live in `gm-book/haunts/` (the Book's third "episode", `kind: haunts`, after Episodes One and Two), one per
place, in the order The City offers them after Flood Tunnel Clearance. `tools/book/import-haunts.mjs` brought the
twelve in from their scene briefs and checked each against the brief it came from through the engine's own readers;
`check` re-runs that comparison.

A scene page's `clock: day <n>, <morning|afternoon|evening|night>` is the story's time when it is played
(bi-a67.72). Going live on the page moves the day ring at the centre of the console to it, forward only: an earlier
page never winds the day back (core/day-ring.mjs `ringMoveFor`). A page outside the story's clock (the Induction, a cold
open in the past) has no clock and leaves the ring alone, and so does a haunt. Day 1 is the first day, the morning the six report, as DEPTH.md counts it; Day 0 is the day
before (Episode One's Mind's Eye), which the readout shows as "The day before", never "Day 0". A new world, and the
admin reset, start the ring at Day 0, morning.

A haunt page says `kind: haunt` in its front matter, and `place:` (the location its regulars are remembered at; a
converted page keeps its brief's, so the attitudes already stored carry on), and optionally `discovery: yes`, `one time:
yes` and `deck:` (a shared deck's id). Its sections:

- `## Open`: the read-aloud and the GM's running order up to the night, like a scene's.
- `## The place`: `every visit:`, `changes:`, `first thing:`, `landmark:`, `hold in reserve:` (shown in The night as a
  secret), and `- Carries in: when | then`.
- `## Regulars`: `### Name {#id}` with `is:`, `npc:`, `start:`, `faction:`, `walk on: yes`, `wants:`, `opens:`, `voice:`,
  the five attitudes as `hostile:` … `helpful:` (how they behave at each), `statblock:`, and list items `- Opens at
  friendly: …`, `- Closes at unfriendly: …` (their doors), `- Tells: topic | note`, `- Never: topic | why`, `- Pushed:
  topic | how`, `- Asked: question | answer`, `- Tic: …`, `- Sample: …`.
- `## Levers`: a scene's own levers, for a choice everyone makes (Kaede's three jobs, Tamsin's volunteer).
- `## Deck`: a lead line, then `### Kind · Title {#id}` events (Roll, Buff, Roleplay, Dilemma, Informant, Plot, Danger)
  with free text, `ask:`, `roll:` (in words; the console opens with the skills it names, at the party's level DC plus
  any `+N` it says), `crit:` `success:` `fail:` `critfail:` (with `[regular +1]` for whoever that result moves),
  `moves: [regular +1]` (whatever happens, pressed when it lands), `foe:` `press:` `retreat:` `surrender:` (a danger's
  fight, narrated), `note:`, `episodes:`.
- `## Rumours`: a lead line, then `### Set N {#id}` with `episode:` and `- True: … | hint: …` / `- False: … | plot`.
- `## Rest` (`hp:` quarter, half, three-quarters or full; `buff:`), `## Upgrades` and `## Setbacks` (`### Title {#id}`,
  text, `how:` or `lasting:`, and `rest:` `buff:` when it changes the night's rest: a setback in effect wins over an
  unlocked upgrade, which wins over the page's own).
- `## Closing`: the closing running order, `> what is read as they leave`, `ends when:`, `onwards:`, `- write down`.
- `## Notes`.

In the Book a haunt's tabs are **Open**, **The night** and **Morning**. The night: the alert while a danger or a plot
event is on the table; Draw an event; each drawn event as a card whose result keys move the regulars it names (pressed
again, taken back exactly), with Done (played, never back) and Put back (nobody saw it); the rumour mill (choose a set,
roll it in secret or deal by hand; each player's three marked true or false for the GM); the choices; the regulars with
their standing at this place (▲▼, the faction holding it lower said out loud, the line for how they behave now, their
doors open or shut); how the place has changed (upgrades and setbacks toggled). Morning: the closing lines, the rest
(who it heals, at what HP; one-way, arms first), what to write down, the notes, and **Close the night** (one-way: events
with a result are played, the rest go back in the deck; then The City takes the next group to its night, or, after the
last, the GM goes live on the morning).

The Book follows The City: when a group is taken to a haunt, the Book opens that haunt's page; when the table goes back
to the story, a Book still on a haunt follows it. Code: `core/book/parse.mjs#parseHaunt`, `core/book/haunt.mjs`
(`hauntBrief` builds the brief shape the haunt engine has always read; `hauntView` the page), `foundry/book-haunts.mjs`.

## 14. The jobs the Book took over from the Runner

- **Objectives** (design/objectives.md): a page's `## Objectives` lists chips, `- Give|Tick|Reveal|Strike|Close
  <objective>[/<part>] [@lever]: when it happens`. A chip on a card shows on that card, the rest at the top of Play; each
  says whether it has happened and is pressable only when it can be (a tick waits for the give). Giving arms first, since
  every player sees it; giving a paper on a Give card gives the objective that card names (D059); closing asks for the
  Record's paragraph. Episode One's pages carry the 26 acts the old briefs did.
- **Stage cues**: `## Stage` lists Stagecraft cues, `- <cue id> [@lever]: what happens`. A cue on a fight card fires when
  the fight is set up (the nest wakes); the others are buttons in the Open. They fire the same hook the Runner did, so
  `foundry/stagecraft-bridge.mjs` is unchanged.
- **A fight's clock**: `clock: <subsystem>` on a fight card shows its pool on the card (the compactor's Encroachment),
  started where the scene's results put it, ▲▼ by hand, rising by itself as each round of that fight ends unless switched
  off on the card, each threshold said before it lands.
- **The day ring**: going live (or The City moving the table) on a scene moves the ring forward to that scene's day and
  quarter, from its episode file (an episode page's `ref:` names it); never backwards.
- **First entrances**: a cast card's `arrival:` (quiet, announced, splash) is how they come on the stage the first time
  they are brought on; after that they come on quietly. The Book remembers who it has met (`met`; a reset forgets).
  Agreed with the Stagecraft and Scene Agent (2026-11-23), not built until a page needs it: `enters: @<lever-id>` on a
  person in `## People` says WHEN they come on: off the stage at open, brought on with that card (the build checks the
  card exists; core/book-stage-cast.mjs maps it to present: false plus that card's trigger). With no `enters:`, everyone
  in `cast:` stands on the stage at open.
- **Who goes where** (2026-11-22, bd bi-5a4; design/world-map-destinations.md §15): by Go live, a chip per player (a
  dark one stays where they are), and Go live walks each goer's pawn once the party is on the map, as the Runner did;
  Let them choose puts a choice between ticked pages to the players on The City; and while the party is split, the
  Runner's party block is back under the live line, with each player's destination the GM can change. A scene at a
  meta place (off the map on purpose: core/siting.mjs OFF_MAP_REASONS) is a straight cut and says why. Live check:
  `node tools/book/party-check.mjs --port 30100 [--move]` in the playtest rig.

## 15. The Book's own room: the stage's controls, its width, its words, the Admin key (2026-11-21)

Ingram, looking at the live server: "The Stagecraft UI needs to be smaller and when I said it should be attached to the
scene runner I meant it should be a button inside that Scene Runner perhaps at the top to open it"; "The Scene Runner needs a
way to shrink it's width and it would be nice to include a + / - set of buttons to change font size"; "The + / - means
we're losing height on the Scene Runner and adding a whole row with very little on it"; "the admin button, could we move that
into the Scene Runner too please. Make it big and bold, but it doesn't need to be square."

- **Stage**, the first key on the tools row, opens the Stage drawer: Stagecraft's own controls stand in it (its compact
  panel, a row of small keys: Scene, Cast, Light, Chalk, Table, More), given a home there through Stagecraft's
  `api.controls.setHome` (`stagecraft-bridge.mjs#stageControlsHome`). Off the stage, under nothing. The key wears a dot
  when the controls call for the GM's eye (a screen at the table struggling, Edit stage left on). With no stage up, the
  drawer says so.
- **The width** is the Book's own edge: a grip on it (a brass handle high on the edge, clear of the spine) drags it
  between 360 pixels and six tenths of the window, arrow keys step it, a double-click puts back its usual width. Kept in this
  browser (`bookWidth`); the stage beside it refits as it goes. The three widths it had (all wide: the narrowest was 760
  pixels on her window) are gone.
- **A- and A+** step the size of the Book's words, 70% to 135%, the size shown between them (`bookTextSize`): the whole
  page is zoomed, its width held, so every card keeps its proportions. They stand on the **top line**, beside the
  episode's name, so they add no row.
- **The Admin key** stands there too: the red launch key, wide and bold (`design/admin-panel.md`).

Code: `book.mjs` (`bindGrip`, `#onTextSize`, `#onAdmin`), `core/book/layout.mjs`, `book.hbs`, `bi-book.css`. Tests:
`test/book/layout.test.mjs`, `test/book/foundry-contract.test.mjs`, `test/tier3-admin-contract.test.mjs`.

## 2026-11-22: the Book's attitudes are the one attitude ledger

The run state's `attitudes`, with a new `attitudeLog` and `attitudeRequests`, is the one place a person's attitude lives: the haunts'
regulars and the Character Card read and write it too, and Claude changes it from the repo with requests the world sync applies once.
See design/npc-agent.md, "Attitudes".

## 16. Pages on the line: `rig only: yes` (2026-11-22, bd bi-a67.7)

Since 22 November each 2.0 scene goes down a line (story/TEAM.md): its Book page is built and played in the
playtest rig (stages 5 and 6), and reaches the live server only at stage 7, when the Boss Agent puts it there and
confirms it. But `npm run book` writes `data/book/`, and the auto-sync deploys `data/` to the live server within about a
minute, while the deploy never builds the Book itself. So, until this, building a page put it live.

- **The line.** A page on the line carries `rig only: yes` in its front matter (scene and haunt pages alike). It is not
  called `stage:`, because a page's `## Stage` is its Stagecraft cues. Any other value stops the build and names the
  line, so a typo can never let a page through; a misspelt key is already refused by the parser.
- **The live build** (`npm run book`, into `data/book/`) leaves those pages out. An episode with nothing but such pages
  is left out whole, and a live landing's `next:` that names one is dropped, so that the live Book goes on to the next
  page in order. The page's own text is kept word for word.
- **The rig build** (`npm run book -- --rig`) compiles every page straight into the rig's module copy
  (`tools/playtest/foundry-data/Data/modules/blank-inheritance/data/campaign/book/`) and never touches `data/book/`.
  `node tools/book/push-rig.mjs` copies `data/book/` as before and then runs the rig build over it.
- **The checks** judge the whole Book, the pages on the line included, so errors there stop both builds. What fails only
  in the live part (a flag set on a live page and paid off on a page still on the line, say) fails because its other
  half is on the line, and is a warning there, marked "in the live Book only".
- **Going live.** At stage 7 the Boss sends the Book Agent "go live <section id>"; the line comes out, `npm run book`
  runs, and the auto-sync ships the page.
- **`pt build`** (2026-11-23, bd bi-a67.8) is the real deploy aimed at the rig, so it sends the live `data/book/`; it then
  lays the rig build over it (`tools/playtest/foundry/build.mjs#rigBook`), and `pt build --check` judges the Book's
  compiled files by the rig build, not by `data/book/`, so a rig holding pages on the line still reads as current.
- **The rig's checks read the Book the rig serves** (2026-11-23, bd bi-a67.12, found by the QA Agent): the leak scan and
  the coverage ledger take the Book from `RIG_BOOK_DIR` (`tools/playtest/paths.mjs`), the pages on the line included,
  never from `data/book/`, and read it again whenever its files change, so a page fixed between runs is what the next
  scan searches. With nothing to search or cover they call no seat clean: they file one rig finding a run. Tests:
  `test/playtest/rig-book.test.mjs`.
- **What the leak scan searches** (2026-11-23, bd bi-a67.13, scope by the QA Agent): every field the Book keeps for the
  GM's eyes only (an episode's point, threads and flag meanings; a page's Secrets, point and Because lines, a choice's
  GM line, a check's results by degree, If they, a landing's looks like and becomes; a person's is, here, wants, voice,
  pushed, knows, never and next, on the page and in the cast, `is` being where a hidden identity is written; a haunt's
  hold in reserve, its events' results and notes, its regulars' role, wants, voice, lines by attitude, doors, tics, never
  and pushed), and an objective's hidden parts while the world has not revealed them (asked through the GM's seat; if
  it cannot say, none is searched, and the poller files that once a run as a rig finding). A line the table is also told
  word for word (a person's `called` caption included) is never searched. Code: `tools/playtest/core/canaries.mjs`;
  tests: `test/playtest/canaries.test.mjs`. **A new field in the page grammar goes into `secretLines` if it is the GM's,
  or `toldLines` if the table is told it.**
- **Held-back names** (2026-11-23, bd bi-a67.17). Two ways a cast entry in `cast.md` holds a name back, and the scan
  searches each as a whole word, case as written, on players' visible screens only, until the world says the table knows:
  - `called: <what the table calls them>` protects their `name` (and `short`) until the stage files the name as known
    (`markNameKnown`, keyed by the entry's `npc:`, else its id).
  - `true name: <one or more names>` with `known when: <flag>` holds back a hidden identity (a person's own name under the
    one they go by, a disguise's wearer) until that Book flag is set; the build refuses a true name with no `known when:`, or an
    undeclared flag, and the flag counts as read. Take each hidden identity from the ledger through the Plot Agent,
    never from memory.
  If the GM's seat cannot say what is known, no name is searched, and the scan files that once a run as a rig finding.
- **On and off the stage** (2026-11-24, Q3 on Intake Medicals). A person in a page's `## People` may say `comes on:
  <cue id>` (in the wings when the stage opens, on when that cue fires) or `goes off: <cue id>` (off when it fires). Each
  names a cue in the page's own `## Stage`, or the build refuses it; `core/book-stage-cast.mjs` (the Stagecraft and Scene
  Agent's) seats them. They are cue ids, not words anybody reads, so the leak scan has nothing to search in them.
- **Italics and bold** (2026-11-24, QA's Q4 on Intake Medicals). The pages' `*italics*` and `**bold**` are drawn as such:
  every prose field in `templates/book/book.hbs` prints through the `biProse` helper (foundry/book.mjs), which escapes the
  text first and then turns only those marks into `<em>` and `<strong>` (`core/emphasis.mjs#renderProse`), and the
  Story So Far files its paragraphs the same way. Before, every asterisk showed raw. Test: `test/book/foundry-contract.test.mjs`.
- **Faces and file names** (2026-11-23, H11). A held-back person's look on the stage is the page's: `portrait: <stage art
  id>` in its `## People`; with none, their card is faceless (core/stage-names.mjs#stagePortraitKey). The build refuses a
  held-back person's `portrait:` in cast.md, and a page portrait whose art id holds one of their held-back names, since
  every player's browser loads art by its path. The probe also reads the paths of the images a player's browser loaded
  (resource timings, `<img>`s, Foundry's texture cache), decoded with - _ . / as spaces, for held-back names.

Code: `tools/book/build.mjs` (`rigOnlyLine`, `liveBooks`, `buildBook({ rig })`), `tools/book/push-rig.mjs`, the field in
`core/book/parse.mjs`. Tests: `test/book/rig-only.test.mjs`; `test/book/corpus.test.mjs` holds `data/book/` to the live
part.

## 17. The old plot's pages are retired (2026-11-23, D154)

The old plot's 33 pages (Episodes One and Two, the haunts), their episode files and `cast.md` moved with `git mv` to
`attic/quarantine/old-plot/canon/book/`, and their compiled files to `attic/quarantine/old-plot/data/book/`. `attic/canon/book/` now holds
only its index (no episodes yet) and `reviews/`, for 2.0's pages; the Book builds empty, and the module reads an empty
index as no episode. Gone with them: `tools/book/playthrough.mjs` and `import-haunts.mjs`, the playthrough test, the
rig's walk-plan and oracle-coverage tests, and the tests that held old content (Episode One's cues and objective acts,
its held-back secrets, its fight, the haunts' import), each original file kept in `attic/quarantine/tests/`. The mechanism
tests run on fixtures (`test/fixtures/book/`). `tools/book/shoot.mjs` still loads, but its plan was the old pages, and its
played states came from the retired playthrough; 2.0 pages get a plan of their own.

What the retirement left to do, all done on 2026-11-23: a backdrop names a Scene Set entry (section 16), 2.0's handouts
live in the Book (section 18), and Ingram's edit and seal records take any page id in slug form, in any episode folder
of `attic/canon/book/` (`core/book/edits.mjs`, `seals.mjs`; `test/book/page-ids.test.mjs`).

**Objectives, the same day.** The old objectives (`attic/canon/objectives/` and `data/objectives/`) are retired too. The objective
chips' mechanism tests (`test/tier4-objectives.test.mjs`, `test/tier1-objectives-pull.test.mjs`) run on sample
objectives in `test/fixtures/objectives/`; `test/tier2-objectives-canon.test.mjs`, which held the old canon store's
objectives to D057's rules, is in `attic/quarantine/tests/`. 2.0's objectives need a home the chips can read, and those rules
(the giver's own words, every part marked required or optional, at most four group objectives an episode) come back as
the Book's own checks, with the first page that gives one.

## 18. 2.0's handouts live in the Book (2026-11-23, bd bi-a67.19)

A paper the players are given is a file of its episode: `gm-book/<episode>/handouts/<id>.md`. Its front matter is
`id`, `title`, `personal: yes` (a copy of their own to each player, their recruit's name typed in), `page name`, and
`from` (the DEPTH.md gallery entry its words are copied from; the gallery is the one source of a paper's words, as it is
of read-aloud). Its body is the HTML that `core/handouts.mjs` renders and files: `<typed>…</typed>` for typewritten
words, `<typed field="character" fallback="…"/>` for each reader's own name. The build compiles an episode's papers
into its JSON (`handouts`), so they ship with the Book and need nothing else on the server.

A Give card names one by id, `handout: <id>`; the old `<brief>/<handout id>` form still reads an old brief. The build
refuses a Give card naming no paper, two papers with one id, and a body that does not render for a reader; Foundry's
own HTML allowlist is checked by `test/book/handouts.test.mjs`. Pressing the card files it in Papers, as every handout
is filed (`design/handouts.md`). The leak scan counts a paper's words as told. E0 gives two: the page for the players
and the letter.

`to: one player` (bi-a67.10) makes a paper one player's alone: pressing its Give card asks the GM whose it is, from
every player account, connected or not (such a paper is often given before the evening), and the journal is opened to
that player only; closing the picker gives nothing. It cannot also be `personal`. The cold open's five lines are one.

## 19. The GM's ticks (2026-11-25, design/book-follows-the-table.md part 1)

Ingram: "I need a tickbox for each section of the Book (scene runner) so that I can tick things off as I present them
to the group." A box at the head of every section she presents: each read-aloud block, the Then say, each card, each
person and each landing. A ticked section dims, and comes back to full ink under the pointer.

- **Keys** (`core/book/sections.mjs`): `open:read-1` … `open:read-n`, `open:say`, `lever:<id>`, `person:<id>`,
  `landing:<id>`. The kind leads, so a lever and a person sharing an id stay apart. Part 2's stage cues name these.
- **State** (`core/book/state.mjs`, `ticks: { page: { key: at } }`, `tickSection`, `isTicked`): kept over a reload
  (it is one of `emptyBookState`'s keys, which `normalizeBookState` keeps), cleared by the episode reset, and a
  haunt's with its night. Each tick and untick is a line in the episode's record and the session log, so it comes
  home with the harvest (`book-state-<day>.json`) for the debrief.
- **Not "Mark as read".** That button files a read-aloud block into The Story So Far for the players; a tick files
  nothing for anyone. The two stay apart.
- **GM only.** The Book is the GM's, and the handler refuses anyone else.
- **Tests:** `test/book/ticks.test.mjs`.

## 20. The Book's own home: gm-book/ (2026-11-26, D189, the canon cut)

The pages, `cast.md`, `index.json`, the handouts and `reviews/` moved with `git mv` from `attic/canon/book/` to
`gm-book/`, at the top of the repo beside `story/`, so that the old plot's store can go to the attic whole. Its own
folder because the Book is neither the plot (`story/`, the Plot Agent's) nor data (`data/book` is what the build makes,
and the deploy ships that folder whole), nor module code (`module/` ships whole too, so the pages would go to the
server a second time beside `data/book`, and every page edit would be a module deploy). The pages never shipped
themselves, from `attic/canon/` or anywhere: the deploy ships `data/book`, which `npm run book` makes from them, and deploy
step 0 writes her edits into them.

- **One name for the home:** `core/book/edits.mjs#BOOK_HOME`. `tools/book/build.mjs#BOOK_DIR` is built from it, and
  so are the record rule (`BOOK_PAGE_FILE`), the improvised pages' folder (`gm-book/improvised/`) and the live check.
- **Her records keep working:** a record names its page by its path in the repo. One saved before the move names
  `attic/canon/book/…`, and it is still a Book page: the module accepts both homes, and `tools/book/edits.mjs` merges and seals
  it into the page at its home now (`pageFileNow`). `test/book/page-ids.test.mjs`, `edits.test.mjs` and `seals.test.mjs`
  hold it.
- **What changed in what she is served:** each compiled scene's `file` and each episode's `$comment` name `gm-book`
  (18 lines across `data/book/b1c1e1.json` and `e0.json`); every other byte, her pages' text and their hashes
  included, is the same.
- **The seal left the Sign-Off:** `attic/tools/scene-signoff/seal.mjs` is now `tools/book/seal.mjs`. It loaded the Sign-Off's
  whole corpus, and through it the old story model of `attic/canon/`, even for her press; now it reads the Book and, for
  the passes only, the checklist (`data/campaign/signoff-checklist.json`). The old plot's scenes it also sealed are gone
  (`data/episodes`), so it seals Book pages alone. It is still the one writer of `live`
  (`test/tier1-writer-audit.test.mjs`, `data/schema/common/authoring.schema.json`).
- **The canon build never fed the Book.** The auto-sync's "canon" step (`attic/tools/story/story.mjs build`) wrote no Book file.
  Its one reach into the Book was `attic/tools/story/copies.mjs`, which wrote the old plot's facts into `cast.md`'s `knows:`
  and `next:` lines wherever an old fact named a cast id. Two old facts did, both about one person of 2.0's cast, and they
  wrote nothing only because that person's entry has neither line. With the pages out of `attic/canon/`, it cannot reach them.
- **Tests:** `test/book/home.test.mjs`.
