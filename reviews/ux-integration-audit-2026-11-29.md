# How the Book reaches everything else: a UI/UX integration audit, 29 November 2026

Read-only. Nothing was run in Foundry, live or local; every finding below comes from reading the code and the pages.
Paths are relative to the repo root. `BI/` means `module/blank-inheritance/scripts/`, `F/` means
`module/blank-inheritance/scripts/foundry/`, `SC/` means `module/stagecraft/scripts/`, and `FVTT/` means
`foundryvtt/Foundry Virtual Tabletop/resources/app/client/`.

Ingram asked whether the Book really uses the systems we built, the dice and checks above all, and what else was built
but never wired up for this version of the interface.

## 0. The answer in brief

- **Checks: yes. A Book check does go through the check console and onto Stagecraft's dice and result cards.** A
  card's **Ask for the roll** opens the check console with the card as its source, its DC and its blind flag
  (`F/book.mjs:1614-1628`). Each player then rolls through sf2e's own `Statistic#roll`, with the DC attached and
  `secret` added for a blind check (`F/check-console.mjs:422-440`). The roll becomes an ordinary chat message.
  Stagecraft's dice chooser throws every roll made while a stage is on screen (`F/stagecraft-bridge.mjs:71-82`,
  `BI/core/stagecraft-bridge.mjs:561-568`). The result card shows the DC and the degree of success
  (`SC/render/dice-results.mjs:1-15`), a blind roll is thrown as ethereal dice (`design/stagecraft/dice.md` §3), and
  the roller's card reacts to sf2e's outcome. When the check closes, each degree is written back onto the Book card
  (`F/book.mjs:776-800`). The route itself is sound.
- **Hardly any live page uses it yet.** Of the 16 compiled live scenes, one card has a `check:`: Intake Medicals,
  `gm-book/b1c1e1/15-intake-medicals.md:106`. The rest are on pages still marked `rig only: yes`: Flood Tunnel
  Clearance and Slack Water (`gm-book/b1c1e1/40-flood-tunnel-clearance.md:9`, `gm-book/b1c1e2/03-slack-water.md:11`).
  I counted this from `data/book/b1c1e1.json` and `data/book/e0.json`.
- **The holes are around the edges of the route, not in it:**
  - Lore DCs and second DCs have no way in (§2.2).
  - The Luck Throw has no door from the Book, and nothing in the adventure hears its result (§2.1).
  - Fights cannot be set up from a 2.0 page at all (§2.3).
  - A split party is still asked as one table (§2.4).
  - Two of the GM's other menus still close and change scenes the pre-Book way (§2.5, §2.6).

## 1. What the two modules offer, and how a GM reaches each today

I checked the call sites myself for the Book, the check console, Stagecraft and the bridge. For the wider list I had a
read-only search agent find each feature's opener and its callers, and I spot-checked its lines. Where the reach is
"Book", a key on a Book page or its header calls the feature.

### 1.1 The adventure (module/blank-inheritance)

| Feature | Opener | How the GM reaches it | Reaches the Book? |
|---|---|---|---|
| GM Book | `mountBook` `F/book.mjs:2474`, `toggleBook` `:2508` | Mounted at ready (`BI/blank-inheritance.mjs:639`); the director bar's key, still named `openRunner` (`F/director-bar.mjs:39`, `:164-167`); the palette (`F/director-palette.mjs:580`); the console hub (`F/console-window.mjs:92`) | It is the Book |
| Check console | `openCheckConsole` `F/check-console.mjs:317` | Book card (`F/book.mjs:1619`), haunt events and rumours (`F/book-haunts.mjs:111`, `:138`); ad hoc from the director bar (`F/director-bar.mjs:150`) and the palette (`F/director-palette.mjs:243-261`) | Yes, from `check:` cards |
| Choice prompt | `openChoicePrompt` `F/choice-prompt.mjs:146` | Book **Ask the players** (`F/book.mjs:1584-1593`); rooms rounds (`F/rooms/table.mjs:264`) | Yes |
| Handouts | `fileHandout` `F/handouts.mjs:227`, `pickHandoutPlayer` `:56` | Book Give cards (`F/book.mjs:1641-1673`) | Yes |
| Fight setup | `setUpFight` `F/fight-setup.mjs:79` | Book Fight cards only (`F/book.mjs:1686-1695`) | Wired, but no 2.0 page can use it (§2.3) |
| Stage cues | `fireStageCue` `F/book.mjs:664` → hook `blankInheritance.triggerFired` | Book `## Stage` keys; heard by the bridge (`F/stagecraft-bridge.mjs:711`) and by the audio cues (`F/audio-director.mjs:629-633`) | Yes |
| Bring someone on the stage | `summonToStage` (`F/stage.mjs`) | Book person cards (`F/book.mjs:1826-1834`), haunt regulars (`:2412-2418`); the palette's cast list (`F/director-palette.mjs:118-136`) | Yes |
| Objectives | `runObjectiveTrigger` `F/objectives-runner.mjs:97` | Book objective chips (`F/book.mjs:1675-1684`), Give cards (`:1662-1667`) | Wired, but no 2.0 page has `## Objectives` (§2.8) |
| Haunts, nights, rests, rumours | `F/book-haunts.mjs`, Book actions `F/book.mjs:2366-2470` | Book haunt pages | Wired, but `gm-book/index.json` lists no haunts episode (§2.8) |
| Improvised scenes, improv kit, trackers | `F/book-improvise.mjs`, `F/improv-kit.mjs` | Book **Improvise** and People drawer (`F/book.mjs:1988-2280`) | Yes |
| Record of the Six, Equipment Locker | `openRecordOfSix` `F/record-of-six.mjs:17`, `openEquipmentPanel` `F/equipment-panel.mjs:113` | Book `tool:` cards (`F/book.mjs:1812-1822`); the Locker also from the palette, the hub and a macro | Yes |
| Story So Far, Codex | `openStorySoFar` `F/story-so-far.mjs:69`, `openCodex` `F/codex.mjs:54` | Book keys (`F/book.mjs:2349-2360`) | Yes |
| Travel, scene curtain | `runTravelSequence` `F/travel.mjs:428`, `changeSceneThroughBlack` (`F/scene-curtain.mjs`) | Book Go live (`F/book.mjs:546-569`) | Yes |
| The City (who goes where) | `openCityDeparture` `F/city-state.mjs:230` | Book **Let them choose** (`F/book.mjs:1357-1410`); old departure cards (`:1801-1809`); the admin panel (`F/admin-actions.mjs:519`) | Yes |
| Rooms | `F/rooms/table.mjs` | Book `## Rooms` keys (`F/book.mjs:1703`) | Yes |
| Session notes, log | `recordLogEntry` (`F/session-log.mjs`) | The Book writes a line for nearly every press; the session rail's Mark key | Yes |
| Soundscapes, music | `applySoundscape` `F/audio-director.mjs:252` | Scene activation (`:543-554`); Book page `sound:` (`F/book.mjs:572`, but no page sets it, §2.9); the Sound Desk and the palette | Indirectly, by scene |
| Admin panel | `openAdminPanel` `F/admin-panel.mjs:332` | Book header key (`F/book.mjs:1284-1288`), the palette, the hub, a macro | Yes |
| Location Editor | `openLocationEditorOnMap` (`F/location-editor.mjs:1506`) | Book **Map** key (`F/book.mjs:912-914`), the palette, a macro | Yes |
| Scene Close dialogue (pre-Book) | `openSceneCloseDialogue` (`F/scene-close.mjs`) | The palette (`F/director-palette.mjs:555-561`), the hub (`F/console-window.mjs:94`), the Director's Panel (`F/director-panel.mjs:175`) | **No: it bypasses the Book** (§2.5) |
| Director's Panel (`cueScene`) | `openDirectorPanel` `F/director-panel.mjs:187`; `cueScene` `:54` | The palette, the hub, a macro | No (§2.6) |
| Palette scene cuts | `F/director-palette.mjs:95-108` | Ctrl+K | No (§2.6) |
| Approvals Desk | `openApprovalsDesk` `F/approvals-desk.mjs:529` | Palette and macro only; it does not read Book pages (`design/gm-book.md:233`) | No |
| Reaction window | `F/reaction-window.mjs:93` | The api only (`BI/blank-inheritance.mjs:144`), for the Watcher's live play | No (by design) |
| Opening titles | `playOpeningForTable` `F/opening-titles.mjs:222` | The session rail (`F/session-rail.mjs:222`), the palette | No |
| Phone and radio, notebook, journal, objectives deck | `F/phone.mjs:510`, `F/notebook.mjs:338`, `F/objectives-deck.mjs:91` | Command bar, keys N, O and J (`F/notebook.mjs:371`, `F/objectives.mjs:24`, `:32`) | Player side |
| Roll echo | `registerRollEcho` `F/roll-echo.mjs:42` | Automatic: any sf2e check not asked through the console goes into the session log | Automatic |

### 1.2 Stagecraft (module/stagecraft): what its API offers, and what the adventure uses

The API is in `SC/api.mjs:36-230`.

| Stagecraft feature | API | Used by the adventure? |
|---|---|---|
| Dice and result cards | `dice.setChooser` `SC/api.mjs:190` | Yes, every roll on a stage (`F/stagecraft-bridge.mjs:73-82`) |
| Dice of the GM's own | `dice.throw` `SC/api.mjs:192` | No caller in the adventure |
| **Luck Throw** | `luck.choose/start/close` `SC/api.mjs:38-41`; hook `stagecraft.luckThrow` (`SC/stagecraft.mjs:41`) | **Macro only** (`SC/foundry/luck.mjs:210-216`). Only `stagecraft.luckHush` is heard (`F/stagecraft-bridge.mjs:49-51`); nobody listens to `stagecraft.luckThrow` |
| Stage controls in the Book's drawer | `controls.setHome` | Yes (`F/stagecraft-bridge.mjs:64`) |
| Moments (authored blocking) | `blocking.registerMoments` | Yes, as keys on the strip in the Stage drawer (`F/stagecraft-bridge.mjs:57`, `:378`) |
| Lighting looks | `lights.*` (`SC/api.mjs:167-180`) | Only from audio cue steps (`F/audio-director.mjs:413-414`); the Book has no key for a look |
| Give the floor (speaker) | `cards.setSpeaker` `SC/api.mjs:96` | Not by the adventure; the GM can click a card on the stage itself (`SC/foundry/card-menu.mjs:260`, `SC/foundry/host.mjs:483`) |
| Emotes | `cards.setEmote` `SC/api.mjs:104` | Not by the adventure (the GM's card menu offers them) |
| Turn light, badges, down | `cards.setTurn/setBadges/setDown` | Yes, from combat and conditions (`F/stagecraft-bridge.mjs:604`, `:657`, `:723-727`) |
| Rooms mode | `rooms.*` `SC/api.mjs:210-225` | Yes (Book `## Rooms`) |
| Wings, finder, card actions, tokens | `wings.*`, `cards.setCardActions`, `tokens.setActorProvider` | Yes (`F/stagecraft-bridge.mjs:66-70`) |

## 2. Built, but not wired (or wired the old way)

### 2.1 The Luck Throw cannot be started from the Book, and its result goes nowhere

- **The only door is a world macro.** It is made on the acting GM's screen (`SC/foundry/luck.mjs:210-216`) and runs
  `api.luck.choose()`. The Book, the palette and the director bar have no Luck key: I searched `F/book.mjs`,
  `F/director-palette.mjs`, `F/director-bar.mjs` and `F/session-rail.mjs` for "luck" and found nothing.
- **Nothing in the adventure hears the result.** Stagecraft raises `stagecraft.luckThrow` when a wheel lands
  (`SC/stagecraft.mjs:41`), and no file in `module/blank-inheritance/scripts` listens for it. The only record is a chat
  card (`SC/foundry/luck.mjs:162`): no session-log line, nothing on the page, and nothing for the debrief harvest. Every
  other press the Book makes lands in the log.
- It is a gag "outside the rules" (`design/stagecraft/luck.md` §1), so the natural home is the Play tab beside
  **If they**, or a key on each person in `## People` ("who is pushing their luck" is a player, though).

### 2.2 Lore checks and second DCs cannot go through the console

- **The pages write Lore DCs as prose,** beside the card's one `check:` line. There are five such lines:
  `gm-book/b1c1e1/40-flood-tunnel-clearance.md:52` ("Old Kurose Lore: DC 13") and
  `gm-book/b1c1e2/03-slack-water.md:41`, `:53`, `:66`, `:78`.
- **The Book cannot pass them on.** A check line holds one DC (`BI/core/book/parse.mjs:98-114`), and the Book opens the
  console with that DC alone (`F/book.mjs:1619-1626`). The console already takes a DC per way, `wayDcs`
  (`F/check-console.mjs:313`, `:332`), so this is built on one side and not wired on the other.
- **The GM cannot add a Lore by hand either.** The console's own list of ways (`F/check-console.mjs:75-79`) and the
  palette's askable checks (`F/director-palette.mjs:240`) have Perception, the skills and the saves, but no Lore.
- **So a Lore roll misses the console.** A player who rolls a Lore from the sheet still gets dice on the stage. The
  roll carries no DC, though, so its result card is the plain one with no degree (`SC/render/dice-results.mjs:9-11`),
  the card does not react, and nothing lands on the Book card.
- **Unsure:** whether `actor.getStatistic("old-kurose-lore")` finds a lore item by the slug the Book would make.
  sf2e's lore slugs come from each actor's own lore items (`BI/core/skills.mjs:15-18`).

### 2.3 Fights cannot be set up from a 2.0 page

- **The Book's fight route is complete.** A Fight card fetches `data/campaign/encounters/<id>.json` and calls
  `setUpFight` (`F/book.mjs:1686-1695`). On top of that, a fight's clock rises each round (`F/book.mjs:89`, `:140-148`),
  a stage cue on the fight card fires as the combat starts (`:1693`), and combat-start audio cues play
  (`F/audio-director.mjs:560-563`).
- **No 2.0 page uses it.** None has a `### Fight ·` card (I grepped `gm-book/**/*.md`). The first real fight, the nest
  in Flood Tunnel Clearance, is a Do card that says "The fight's grid map is still to come"
  (`gm-book/b1c1e1/40-flood-tunnel-clearance.md:81-87`), and the page has no `## Stage` section, so the nest-waking cue
  the old Episode One had is gone too.
- **The repo's `data/` has no `encounters/` folder**, though the staging list still names one
  (`tools/module-sync/stage-campaign-data.mjs:34`). The local module copy
  (`module/blank-inheritance/data/campaign/encounters/`, gitignored) holds three old-plot encounters dated 4 October.
  **Unsure:** what the live server holds there.
- **So the GM at the nest drives the fight by hand:** the combat tracker, tokens, the water's steps.

### 2.4 A split party is still asked as one table

- The Book knows who is in the live scene: `here` in its state (`BI/core/book/state.mjs:48`), set by Go live
  (`F/book.mjs:573-579`).
- **Checks** are put to everyone with a character (`checkRoster`, `F/check-console.mjs:229-231`, used at `:335`).
  **Questions** wait on everyone in `choiceRoster` (`F/choice-prompt.mjs:60-66`).
- The Book passes neither its `here` (`F/book.mjs:1587-1591`, `:1619-1626`). On the Road In pages, where the six take
  different roads, the players on another road get the window too.
- The GM can untick players in the console (`toggleAsked`, `BI/core/check-console.mjs:137`), so this is a wrong
  default, not a block.

### 2.5 Two of the GM's menus still close scenes the pre-Book way

- The palette's **Close this scene** (`F/director-palette.mjs:555-561`) and the console hub's tile
  (`F/console-window.mjs:94`) open the old Scene Close dialogue (`F/scene-close.mjs`).
- That dialogue writes the session log and a review counter (`F/scene-close.mjs:1-40`) and never touches `bookState`:
  "bookState" does not occur in the file.
- **So closing through it stamps no landing, files no `told` line into the Story So Far, and does not move the Book
  on.** The Book's own close (`F/book.mjs:1870-1900`) does all of these.
- It also still asks for the Runner's theme setting, which nothing registers any more. Reading it is guarded
  (`F/runner-theme.mjs:12-23`), but `setRunnerTheme` (`:25-27`) would throw if anything called it. **Unsure** whether
  the dialogue's template still offers that toggle.

### 2.6 Changing scene outside the Book skips what Go live does

- The palette's **Cut to:** commands (`F/director-palette.mjs:103-106`) and the Director's Panel (`F/director-panel.mjs:54`,
  `:154`, `:180`) call `cueScene` directly.
- The Book follows any activation of one of its backdrops (`F/book.mjs:612-646`), so the page goes live. But that cut
  skips Go live's own steps (`F/book.mjs:546-569`): through black on every screen, the travel sequence, and walking each
  goer's pawn.
- So there are three ways to change the table's scene, and only the Book's is the full ritual.

### 2.7 Checks asked off the page land nowhere on it

- A check from the director bar or the palette is an ad hoc one (`source: { kind: "adhoc" }`, `F/check-console.mjs:330`).
- The Book's provider only writes results back for `book`, `book-haunt` and `book-rumour` sources (`F/book.mjs:776-800`).
- The rolls still reach the session log, but the live page's record does not show that "the table rolled Athletics
  here", which the debrief would want.

### 2.8 Machinery with no 2.0 content yet (not bugs; say so to her plainly)

- **Haunts:** the whole night (draw, regulars, rumours, rest, Close the night) is built (`F/book.mjs:2366-2470`), but
  `gm-book/index.json` lists only `e0`, `b1c1e1` and `b1c1e2`.
- **Objectives chips:** built (`F/book.mjs:1675-1684`), but none of the 16 compiled pages has `## Objectives`, and
  `design/gm-book.md:471-476` says 2.0's objectives still need a home.
- **A fight's clock:** see §2.3.

### 2.9 Small loose ends

- **A check word that is read and dropped.** `each` and `group` are parsed (`BI/core/book/parse.mjs:105`, `:113`), but
  nothing reads `check.each`: the Book never passes it to the console. No page uses them yet.
- **People's DCs are shown but cannot be pressed.** For example "Perception 16" on Whistle Sanza
  (`gm-book/b1c1e1/40-flood-tunnel-clearance.md:126`) and "Perception 18, Will 16" on the knight (`:143`). They are
  drawn as plain chips (`BI/core/book/view.mjs:295`, `module/blank-inheritance/templates/book/book.hbs:611`), with no
  key to ask, for example, Stealth against Sanza's Perception, or Diplomacy against the knight's Will.
- **Page `sound:` is never used.** It is parsed (`BI/core/book/parse.mjs:460`) and applied at Go live
  (`F/book.mjs:572`), but no compiled page sets it. Sound comes from the scene's own soundscape, bound by scene id at
  build (`F/scene-build.mjs:504`), so this is harmless.
- **Old-plot paths still in the Book:**
  - departure cards read `data/campaign/scene-briefs/` (`F/book.mjs:1801-1809`);
  - Give still falls back to an old brief's handout (`:1651-1655`);
  - three handlers have no key in the template: `unstamp` (`:850`, `:1860`), `episode` (`:856`, `:1267`) and
    `improvAnother` (`:888`). I checked every `data-action` in `book.hbs`.
- **"Scene Runner" names are still on screen:**
  - `module/blank-inheritance/lang/en.json:561`, `:563` and `:643`;
  - the director bar's `openRunner` key (`F/director-bar.mjs:39`, `:164`).

## 3. Foundry's own features: what the Book duplicates, fights or could use

Foundry's v14 client source is in `FVTT/`.

| Foundry feature | Where in Foundry | The adventure today | Verdict |
|---|---|---|---|
| Scene activation | `Scene#activate`, `FVTT/documents/scene.mjs:242` | The Book's Go live wraps it in curtain and travel; it follows Foundry's own Activate (`F/book.mjs:612`); the palette and the Director's Panel use a third way | Duplicated three ways (§2.6) |
| Chat messages and rolls | `createChatMessage` hook; sf2e `CheckRoll` | The console, roll echo and the Stagecraft dice all read the same message: the right design. The console also posts its own card for checks with many ways (`F/check-console.mjs:558`) | Good |
| sf2e's own check prompt | `gamesystems/sf2e/lang/en.json:726` ("CheckPrompt") | Not used; the console replaces it | Fine. **Unsure** of sf2e's dialogue's exact code location (the bundle is one file) |
| World time and calendar | `GameTime`, `FVTT/helpers/time.mjs:14`, `calendar` `:58`, `worldTime` `:92`, `advance` `:146` | The day ring is the adventure's own setting (`BI/core/day-ring.mjs`); nothing in `BI/` reads or writes `worldTime` | **Could use it** (proposal 7). **Unsure** how much of sf2e's effect expiry follows world time; PF2E's effect durations do |
| Playlists and audio | `FVTT/audio/` | The adventure's own mixer (`F/audio-engine.mjs`) sits beside Foundry playlists (`F/audio-playlists.mjs`); the Luck hush has to quiet both (`F/audio-engine.mjs:227`, `F/stagecraft-bridge.mjs:47-51`) | Two channels by design; each new feature has to remember both |
| Combat tracker | `Combat`, `combatStart` | Fight setup, combat audio and Stagecraft's turn light all ride on it (`F/stagecraft-bridge.mjs:723-727`) | Good, but unreachable from 2.0 pages (§2.3) |
| Journal | JournalEntry | Story So Far, Papers (handouts) and the Codex are journals | Good |
| Keybindings | `game.keybindings` | Five: Ctrl+K palette, N, O, J, Enter for drawing (`F/director-palette.mjs:812`, `F/notebook.mjs:371`, `F/objectives.mjs:24`, `:32`, `F/location-draw-layer.mjs:2408`). **None for the Book** | Could use (proposal 8) |
| Pings | `Canvas#ping`, `FVTT/canvas/board.mjs:1871` | Unused (no `ping(` in `BI/`) | Little value on a Stagecraft stage; useful on a grid fight map only |
| Tours | `FVTT/nue/tour.mjs` | Unused | Low value; she knows the Book |
| Roll tables | `RollTable` | The dice chooser turns table draws away (`BI/core/stagecraft-bridge.mjs:563`); haunt decks are the Book's own | Fine |
| Scene controls | `getSceneControlButtons` | None registered; the Location Editor only activates its own tool (`F/location-editor.mjs:615`) | Fine: the Book is the control surface |

## 4. Proposals, ranked by value to the GM at the table

Size: small is under a day with its test; medium is one to three days; large needs another agent's work first.

| # | Proposal | Kind | Files | Size |
|---|---|---|---|---|
| 1 | **A Luck Throw key in the Book's Play tab, and its result on the page.** The key calls `api.luck.choose()` (or `start(player, ask)` with the player picked on the key). A listener on `stagecraft.luckThrow` writes the session-log line and a line in the page's record, as every other press does | Built, not wired | `F/book.mjs` (action and handler), `module/blank-inheritance/templates/book/book.hbs`, a listener in `F/stagecraft-bridge.mjs`; a test in `test/book/` | Small |
| 2 | **Lore and second DCs on the check line,** for example `check: Crafting or Survival DC 15, blind; Old Kurose Lore DC 13`, compiled into per-way DCs and passed as `wayDcs`. Let the console and the palette add a Lore from the rollers' own sheets. Then the five prose Lore lines can become real ways, and the dice card gets its DC and degree | Built (`wayDcs`), not wired | `BI/core/book/parse.mjs:98-114`, `F/book.mjs:1614-1628`, `F/check-console.mjs:75-79`, `F/director-palette.mjs:240`; the five page lines (the Book Agent's) | Small to medium |
| 3 | **Fights from 2.0 pages.** Give `encounters/` a home in repo `data/` again (or point Fight cards at the Combat Map Agent's grid scene plus an encounter file). Turn the nest into a `### Fight ·` card with `clock:` for the water and a `## Stage` cue on it. The fight clock, the turn light and the combat audio then come for free | Built, not wired | `data/` (new folder), `tools/module-sync/stage-campaign-data.mjs:34`, `F/book.mjs:1686-1695`, `gm-book/b1c1e1/40-flood-tunnel-clearance.md:81-110` | Large (needs the Combat Map, NPC and Book Agents) |
| 4 | **The check on the card, live.** Draw the six lights on the lever card while its check is open (the Book already knows `checkOpen`, `F/book.mjs:1022`; `gmLights` exists at `F/check-console.mjs:287`), so the GM need not watch a second window. Let ad hoc checks asked during a live page file their results on that page as an improvised line (§2.7) | New idea plus a not-wired fix | `F/book.mjs:776-800`, `:1011-1027`, `book.hbs`, `F/check-console.mjs:330` | Medium |
| 5 | **One way to close, one way to change scene.** Point the palette's **Close this scene** and the hub tile at the Book's Land tab or close (or retire the old dialogue). Send the palette's **Cut to:** for a scene that belongs to a page through the Book's `goLiveTo`, so the curtain, travel and goers apply | Wired the old way | `F/director-palette.mjs:95-108`, `:555-561`, `F/console-window.mjs:94`, `F/scene-close.mjs`, `F/book.mjs:546` | Small |
| 6 | **Ask only who is here.** Pass the Book's `here` as the console's `asked` and as the prompt's roster when the party is split. Pass `check.each` too, once the console has a group mode. **Unsure** what "group" should mean at the console (one roller? best of?); ask her | Built, not wired | `F/book.mjs:1584-1593`, `:1614-1628`, `F/check-console.mjs:317-346`, `F/choice-prompt.mjs:60-66,146` | Small |
| 7 | **Pressable DCs on people.** A person's DC chip opens the console against it: Stealth against Perception, Deception or Diplomacy against Will. Ask which ways on press, the DC already set | New idea | `BI/core/book/view.mjs:295`, `book.hbs:611`, `F/book.mjs` (new action) | Small |
| 8 | **Keys for the Book.** Toggle the Book; 1, 2 and 3 for Open, Play and Land (the design numbers the tabs, `design/gm-book.md:48`); R to ask for the roll on the open card. Through `game.keybindings`, so she can rebind them | New idea | `F/book.mjs`, beside `F/director-palette.mjs:812` | Small |
| 9 | **Give the floor from the Book.** Opening a Talk card, or pressing a person's name, calls `api.cards.setSpeaker`. An attitude step plays an emote on that person's card (`api.cards.setEmote`: warmer pleased, colder cross), so what the GM records is something the table sees | New idea | `F/book.mjs:1836-1844` (attitude), `F/stagecraft-bridge.mjs` | Small to medium |
| 10 | **The day ring writes Foundry's world time.** Moving the ring advances `game.time` to the same day and quarter, so anything sf2e times by the world clock follows the story. **Unsure** of the value until someone checks which sf2e effects expire by world time | New idea | `BI/core/day-ring.mjs`, `F/book.mjs` (`followDayRing`) | Medium |
| 11 | **Tidy the old names and paths:** the "Scene Runner" labels, `openRunner`, the three keyless handlers, the old departure and Give fallbacks, and the unregistered Runner theme | Cleanup | Listed in §2.9 and §2.5 | Small |

Not proposed: work on haunts and objectives. Their machinery is ready; what is missing is 2.0 pages that use them,
which is the plot's and the Book Agent's call, not an integration fault.

## 5. What I could not check

- Nothing was run. In particular, I have not seen a Book check's dice land on the live stage. The route above is read
  from the code; `tools/check-console/live-check.mjs` in the rig is the tool for seeing it.
- I did not read every template of the director bar, command bar or console windows; their reach comes from their
  scripts' action maps.
- I do not know whether the live server still holds old-plot files under `data/campaign/encounters/` and
  `scene-briefs/`.
