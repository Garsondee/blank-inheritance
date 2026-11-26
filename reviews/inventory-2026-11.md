# The house inventory, November 2026

*The QA Agent, 25 November 2026: step 1 of D189 (C126, card bi-a67.83). Read only: nothing was moved, changed or
deleted. Measured on the working tree at ca56547c. Classes as the Boss set them: **live** (used by the module, the
deploy, the data channel, a tool, a test, the reader, the watch or a current document), **reference** (kept to be
read), **old** (superseded or unused), and **unsure**, with the reason, where the evidence does not settle it.*

*Corrected on 26 November, while batches 1 and 2 moved: nine rows that live things still use. See section 8 at the end.
The plot's folder has since moved from `reviews/plot-2.0/` to `story/` (29cf6471), and the tables keep the old path.*

## 0. What I found

**The counts.** The repository tracks 4,605 files. Of them:

- **2,485 are live** (54 in a hundred): the two modules, the deploy and the auto-sync, the shipped data, the tools in
  use, 475 tests, and the plot's folder.
- **200 are reference** (4 in a hundred): the technical designs, the Craft Library, the research shelves, the studies
  and the audits.
- **1,491 are old** (32 in a hundred): the quarantine (660), the old plot in `canon/` (349), the plot's archive (204),
  the idea bank (50), the old harvest (35), sixty files of canon-era and one-off tools, the 25 tests of them, and smaller things.
- **429 are unsure** (9 in a hundred): mostly four dormant tools and their tests (the battle simulator, the story
  store, Launch Control and the character builder).

I judged 345 rows (folders and loose files at the levels that matter: 143 live, 73 reference, 96 old, 33 unsure), and
the 609 test files apart (475 live, 25 old, 109 unsure), each following what it tests. The eight gitignored bulk
folders get one line each. 161 files name `reviews/plot-2.0` (section 5).

**Five things decide how steps 2 and 3 can go.**

1. **The live deploy path still runs the canon-era story store.** Whenever a file under `canon/` changes, the GM
   Book's 2.0 pages in `canon/book/` included, the auto-sync runs `tools/story/story.mjs build` (canon into data)
   before it deploys (`tools/module-sync/autosync.mjs:298`, `autosync-plan.mjs:91`). The deploy imports
   `tools/story/guard.mjs` (`deploy.mjs:75`). Two session-start hooks import `tools/story/lib.mjs`: the scene-edits
   merge, which also rebuilds canon into data after each merge (`tools/scene-edits/edits.mjs:37, 120`), and the board
   line (`tools/beads/board-line.mjs:11`). `lib.mjs` reads `canon/decisions`, `canon/plan`, `canon/threads` and the
   quarantine's old scenes. So `canon/`, `tools/story/` and `quarantine/old-plot/` cannot move until those links are
   cut. Moved first, they break the deploy and the session start.
2. **Live tools and commands still write the old, and teach it.** The Map Finder writes a canon place file by
   default (`tools/map-finder/places.mjs`, unless `--no-canon`). `/register-location` tells the writer to make a canon
   place file and a canon decision, and to read `canon/scenes/`, which is in quarantine. `/find-place` sends the
   writer to `/lore`, a retired command. The story hook's memory guard tells every writer that story belongs in
   `canon/` (`tools/story/pre-edit.mjs:84`). These are open doors for old material, today.
3. **Two live folders sit inside the old one.** `canon/book/` (the GM Book's 2.0 pages, built by `tools/book`) and
   `canon/sources/` (her words, S002) are live. They need a home of their own before `canon/` can go to the attic.
4. **The checkpoint hides the dates.** The checkpoint of 22 November (a9f45b60) first committed 497 files that had
   sat untracked for weeks, and is the last commit of 779. A git date of 22 November mostly means "committed then",
   so the tables give the disk date beside it.
5. **Two decision series share the letter D.** `canon/decisions/` holds D001 to D124 (the canon era); the 2.0 ledger
   holds D01 to D189. Canon D074 and 2.0's D74 are different decisions. The attic's index should say so, and anything
   that cites an old one should write "canon D074".

**Smaller things found on the way.**

- `.claude/launch.json`: two servers, "foundry" and "foundry-blank-inheritance", use a data folder under another
  Windows user (`C:/Users/HiveDisco`) that this machine has not got; three servers run the canon-era timeline; one
  serves September's UI prototypes.
- Two crash dumps are committed at the root: `bash.exe.stackdump` and `du.exe.stackdump`.
- The root `README.md` is the pre-2.0 pitch, and it links the quarantined story ledger. It wants new text, not a move.
- Of the quarantine's 79 tests, 48 are originals whose trimmed copies still run in `test/`. They differ by design
  (D154 step 2 kept each original), not by drift.
- The plot's folder holds 213 files of one-off edition scripts and their texts (`tools/edition/`), each script run once to write an edition of
  `DEPTH.md`. They move with the folder in step 2 unless the Boss wants them in the attic.
- Launch Control is not switched on: `settings.local.json` registers its marketplace but enables no plugin, and the
  plugin is not installed.
- Three memory notes in the current list cite the old re-read's rules by number (R29, R32 to R37, R40 to R42) in
  `canon/reread.md`, which is old.

## 1. How the evidence was gathered

- **A read-only script** (kept in my scratchpad, not in the repository) read git's file list, every commit's list of
  files, and the text of every tracked file under 3 MB. It also read the memory notes, her taste files and the global
  CLAUDE.md. It searched as `rg --no-ignore` does, since `.ignore` now hides old material from default searches.
- **What reads or imports it.** I used two kinds of link:
  - **strong:** imports, quoted paths in runnable code with comment lines dropped, Python imports, and `path.join`
    pieces;
  - **weak:** any mention of a path in any file.

  From the strong links I measured three kinds of reach:
  - from a live entry point: the npm scripts, the session and edit hooks, the dev servers in `launch.json`, git's
    hooks, the plugin and both module manifests;
  - from a test: everything `npm test`'s runner finds, plus the Python suites;
  - from a current document: CLAUDE.md, AGENTS.md, HOW-WE-WRITE, TEAM, PROTOCOL, STATE, HOUSE-STYLE, DEPTH, the
    rules, the commands, the agents, the memory notes outside "Old plot only", and the design documents CLAUDE.md
    names.

  I checked the traces by hand wherever a reach looked wrong. The method was corrected twice. Data files' prose had
  made almost everything look reached, and a `/*` inside a line comment had hidden some tests' imports.
- **Tests.** A test file follows what it tests. The code it imports decides; if it imports no code, the data it reads
  decides. A test in `test/<tool>/`, or named after a tool, follows that tool.
- **Last change.** Git's newest commit for each file, with the disk date beside it.
- **Which decision retired it.** The 2.0 decisions (`ledger/decisions.md`), the canon decisions
  (`canon/decisions/`), the quarantine's index, lines in the documents that say something was retired, and the
  board's cards.
- **What it cannot see:** a path built from variables at run time, a reader outside the repository, and whether she
  still wants a dormant tool. Those are most of the unsure rows.
- **A mixed folder** gets the class of most of it in its own row; the exceptions get rows of their own beneath it.

## 2. The folders, by top-level folder

### `.beads/` (13 tracked files): live

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `.beads/` | **live** | 13 · 18 Oct | the board (bd). *named by AGENTS.md* |
| `.beads/backup/` | **live** | 0 · untracked | bd's local backup (gitignored). *no code in the repository reads it* |
| `.beads/embeddeddolt/` | **live** | 0 · untracked | the board's database (gitignored). *no code in the repository reads it* |
| `.beads/hooks/` | **live** | 9 · 18 Oct | git's hooks path points here (core.hooksPath); the three *.backup files inside are old. *no code in the repository reads it* |

### `.claude/` (14 tracked files): live

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `.claude/` | **live** | 14 · 25 Nov (2 only in the checkpoint) | Claude Code's project settings, hooks, rules, commands and agents. *read by tools/playtest/commands/preflight.mjs; tests: 6 (test/beads-board.test.mjs, test/module-sync/live-probe.test.mjs); old readers: 2* |
| `.claude/agents/` | **live** | 3 · 14 Oct; disk 6 Oct | the playtest rig's three agents; tools/playtest/commands/preflight.mjs checks them. *read by tools/playtest/commands/preflight.mjs; tests: reached by test/playtest* |
| `.claude/commands/` | **live** | 5 · 22 Nov (2 only in the checkpoint) | the slash commands; one of the five is old (qc-merge.md, the QC bot). *named by design/location-editor.md, design/playtest-process.md; tests: 1 (test/qc-bot/docs.test.mjs); old readers: 1* |
| `.claude/rules/` | **live** | 4 · 25 Nov | the four path-scoped trade rules (aab5dfc8); test/reading-budget.test.mjs checks them. *tests: 1 (test/reading-budget.test.mjs)* |

### `canon/` (379 tracked files): old

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `canon/` | **old** | 379 · 25 Nov (75 only in the checkpoint) | the old plot's store (D76), but for two folders: canon/book/ (the GM Book's 2.0 pages, live) and canon/sources/ (her words). Live code still reads the rest: the auto-sync's story build (run whenever anything under canon/ changes), the scene-edits hook, the story hook, the board line, the Atlas and the Map Finder (see the path list's twin, 'What still reads the old'). *read by claude-mods/launch-control/hooks/prompts.ts, module/b-i/scripts/core/timeline-when.mjs, reviews/plot-2.0/tools/checks.mjs (+40); tests: 51 (claude-mods/launch-control/tests/fixtures/snapshot.ts, claude-mods/launch-control/tests/harness.ts); old readers: 31* |
| `canon/book/` | **live** | 28 · 25 Nov | the GM Book's 2.0 pages (b1c1e1, e0), built by tools/book/build.mjs into data/book; the plot's checks.mjs and ripple.mjs read it (CLAUDE.md: being emptied for 2.0's pages). *read by reviews/plot-2.0/tools/checks.mjs, reviews/plot-2.0/tools/edition/c94-read-aloud.mjs, reviews/plot-2.0/tools/ripple.mjs (+9); tests: 15 (reviews/plot-2.0/tools/ripple.test.mjs, reviews/plot-2.0/tools/watch.test.mjs); old readers: 9; decisions: quarantine/README.md (D154 step 2)* |
| `canon/decisions/` | **old** | 124 · 22 Nov (36 only in the checkpoint); disk 21 Nov | the canon era's decisions D001 to D124 (30 Sep to 21 Nov; their numbers collide with 2.0's D01 to D189); read by tools/story/lib.mjs, which the scene-edits hook and the board line import, and by ten tests. *read by tools/story/daybook.mjs, tools/story/import/casebook-coverage.mjs, tools/story/import/old-stores.mjs (+3); tests: 10 (test/casebook-generated.test.mjs, test/location-sync/from-handoff.test.mjs); old readers: 4* |
| `canon/ideas/` | **old** | 25 · 22 Nov (7 only in the checkpoint); disk 13 Nov | canon-era ideas; read by the story hook and Launch Control. *read by tools/launch-control/core/find.mjs, tools/story/pre-edit.mjs; tests: 3 (test/casebook-generated.test.mjs, test/story/merge.test.mjs); old readers: 2* |
| `canon/plan/` | **old** | 21 · 22 Nov; disk 1 Nov | the old plot's plan; read by the story hook, tools/story/lib.mjs and Launch Control. *read by module/b-i/scripts/core/timeline-when.mjs, tools/launch-control/sources/canon.mjs, tools/story/lib.mjs (+1); tests: 12 (claude-mods/launch-control/tests/fixtures/snapshot.ts, claude-mods/launch-control/tests/matrix.test.ts); old readers: 2* |
| `canon/questions/` | **old** | 23 · 22 Nov; disk 18 Oct | the old plot's open questions; read by Launch Control and three tests. *read by tools/launch-control/core/find.mjs; tests: 3 (test/casebook-generated.test.mjs, test/story/merge.test.mjs); old readers: 1* |
| `canon/sources/` | **live** | 2 · 24 Nov | her own words, S002 (story talk), not old material (PROTOCOL section 2); read by the plot's quotes.mjs and tools/story/rants.mjs. *read by reviews/plot-2.0/tools/quotes.mjs, tools/story/rants.mjs; tests: 4 (claude-mods/launch-control/tests/pure.test.ts, test/casebook-generated.test.mjs); old readers: 1* |
| `canon/threads/` | **old** | 11 · 22 Nov; disk 24 Oct | the old plot's threads; read by tools/story/lib.mjs and plot.mjs. *read by tools/story/lib.mjs, tools/story/plot.mjs; tests: 3 (test/casebook-generated.test.mjs, test/story/merge.test.mjs); old readers: 1* |
| `canon/world/` | **old** | 140 · 22 Nov (30 only in the checkpoint); disk 21 Nov | the old plot's people and places (140 files); read by tools/atlas/load.mjs (the Atlas), tools/map-finder/places.mjs (which also WRITES a canon place file by default), the story tools and Launch Control. *read by tools/atlas/load.mjs, tools/launch-control/core/find.mjs, tools/launch-control/core/where.mjs (+9); tests: 25 (claude-mods/launch-control/tests/fixtures/snapshot.ts, claude-mods/launch-control/tests/harness.ts); old readers: 13; decisions: quarantine/README.md (D154 step 2)* |

### `claude-mods/` (38 tracked files): unsure

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `claude-mods/` | **unsure** | 38 · 22 Nov (2 only in the checkpoint); disk 20 Oct | Launch Control, her control-panel mod (epic bi-2tu, 6 of 8 children closed, last 22 Nov). It is not switched on: settings.local.json registers its marketplace but enables no plugin, and installed_plugins.json does not list it. Its memory note is filed under Old plot only, and its engine (tools/launch-control) reads canon/. Her call: retire it, or rebuild it on 2.0. *no code in the repository reads it* |
| `claude-mods/.claude-plugin/` | **unsure** | 1 · 20 Oct; disk 19 Oct | the mod's marketplace file; follows Launch Control. *no code in the repository reads it* |
| `claude-mods/launch-control/` | **unsure** | 37 · 22 Nov (2 only in the checkpoint); disk 20 Oct | the mod itself; follows Launch Control. *no code in the repository reads it* |

### `data/` (272 tracked files): live

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `data/` | **live** | 272 · 25 Nov (19 only in the checkpoint) | the campaign data; the data channel ships an allow-list of it (tools/module-sync/stage-campaign-data.mjs). Some story files of the old plot remain (below). *read by claude-mods/launch-control/hooks/prompts.ts, module/b-i/scripts/core/atlas/checks.mjs, module/b-i/scripts/core/authored-profile.mjs (+140); tests: 146 (claude-mods/launch-control/tests/fixtures/snapshot.ts, claude-mods/launch-control/tests/matrix.test.ts); old readers: 70* |
| `data/antagonists/` | **old** | 2 · 14 Oct; disk 7 Oct | old-plot story files (the Watcher, the claimant guidelines; 14 Oct; D76: the story files in data/); shipped by the data channel, and only comments in the module name them, but four tests name the folder (stage-campaign-data, tier2-authoring-lifecycle, tier2-prose-reference-integrity, tier4-mocked-adapter): run them when it moves. *old readers: 5* |
| `data/audio/` | **live** | 44 · 25 Nov | the audio library, cues and soundscapes; the audio pipeline and the Book read it; shipped. *read by tools/audio-pipeline/analyse-music.mjs, tools/audio-pipeline/audio-pipeline.mjs, tools/audio-pipeline/conform-music.mjs (+2); tests: 4 (test/audio-pipeline/made.test.mjs, test/stage-cue-bells.test.mjs); old readers: 4* |
| `data/backgrounds/` | **live** | 10 · 23 Nov | Kurose's backgrounds (23 Nov); the module's background code and three tests read them; shipped. *tests: 3 (test/background-feat.test.mjs, test/kurose-backgrounds.test.mjs)* |
| `data/book/` | **live** | 4 · 25 Nov | the GM Book's built pages and her edits (edits.json); shipped; tools/book, the Atlas and the plot's ripple read it. *read by reviews/plot-2.0/tools/ripple.mjs, tools/atlas/load.mjs, tools/attitudes/attitudes.mjs (+6); tests: 10 (reviews/plot-2.0/tools/ripple.test.mjs, test/attitudes.test.mjs); old readers: 3; decisions: quarantine/README.md (D154 step 2)* |
| `data/campaign/` | **live** | 26 · 25 Nov (2 only in the checkpoint) | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by module/b-i/scripts/core/codex.mjs, module/b-i/scripts/core/generators/background.mjs, module/b-i/scripts/core/world-sync.mjs (+75); tests: 52 (test/attitudes.test.mjs, test/book/backdrop.test.mjs); old readers: 38; decisions: quarantine/README.md (D154 step 2)* |
| `data/characters/` | **old** | 2 · 14 Oct; disk 7 Oct | two READMEs left where the old characters were (the TEST ONLY kids moved to quarantine, D154 step 2); tools/character-builder/build-real-kids.mjs still names it. *read by tools/character-builder/build-real-kids.mjs; decisions: quarantine/README.md (D154 step 2)* |
| `data/factions/` | **old** | 1 · 26 Sep; disk 23 Sep | directorate.json, an old-plot story file (26 Sep); shipped, read by nothing. *no code in the repository reads it* |
| `data/generated/` | **old** | 2 · 25 Nov; disk 24 Nov | the canon-era Casebook (casebook.md) and the NPC art-gap report; read by tools/casebook and tools/npc-gaps and their tests. *read by tools/casebook/build.mjs, tools/npc-gaps/generate.mjs; tests: 3 (test/casebook-generated.test.mjs, test/module-sync/autosync-plan.test.mjs); old readers: 2* |
| `data/hangar/` | **old** | 1 · 16 Sep | legacy-units.json (16 Sep), the old plot's hangar; shipped, read by nothing; 2.0's machines are FRAME-SCALE.md (D151). *old readers: 1* |
| `data/induction-agreement/` | **unsure** | 1 · 25 Sep; disk 5 Oct | the Service Agreement's GM text (25 Sep), built by tools/induction-agreement into a module page that stays switched off until she grades it (design/induction-agreement.md). *tests: reached by test/tier1-induction-agreement.test.mjs* |
| `data/intray/` | **live** | 0 · untracked | her drop zone for incoming files (gitignored). *no code in the repository reads it* |
| `data/locations/` | **live** | 54 · 24 Nov (7 only in the checkpoint) | the 42 regions and the 2.0 sites (quarantine/README); location-sync, the plot's places.mjs and the module read them; shipped. *read by claude-mods/launch-control/hooks/prompts.ts, module/b-i/scripts/foundry/director-palette.mjs, reviews/plot-2.0/tools/places.mjs (+8); tests: 13 (claude-mods/launch-control/tests/fixtures/snapshot.ts, claude-mods/launch-control/tests/matrix.test.ts); old readers: 5; decisions: quarantine/README.md (D154 step 2)* |
| `data/manga/` | **unsure** | 1 · 30 Sep; disk 26 Sep | the propaganda manga's first issue (30 Sep); follows tools/manga. *tests: 1 (test/manga/test_page.py); old readers: 1* |
| `data/map/` | **live** | 17 · 22 Nov (3 only in the checkpoint); disk 21 Nov | the city map's GIS data and the travel graph; seven files shipped; the Atlas, location-sync and the plot's places.mjs read it. *read by module/b-i/scripts/core/atlas/checks.mjs, reviews/plot-2.0/tools/places.mjs, tools/atlas/edit.mjs (+26); tests: 42 (reviews/plot-2.0/tools/places.test.mjs, test/atlas/travel-edits.test.mjs); old readers: 3* |
| `data/npcs/` | **live** | 22 · 25 Nov | 2.0's people (22 files, 25 Nov), shipped; the NPC Agent's. *read by module/b-i/scripts/core/authored-profile.mjs, module/b-i/scripts/foundry/social-store.mjs, reviews/plot-2.0/tools/checks.mjs (+19); tests: 19 (reviews/plot-2.0/tools/ripple.test.mjs, reviews/plot-2.0/tools/watch.test.mjs); old readers: 8; decisions: quarantine/README.md (D154 step 2)* |
| `data/schema/` | **live** | 80 · 25 Nov (7 only in the checkpoint) | the schemas the corpus tests validate data against; some serve data that is now old. *read by tools/character-builder/build-real-kids.mjs, tools/character-builder/generate-fixtures.mjs; tests: 25 (test/character-builder/kid-fixtures.test.mjs, test/kurose-backgrounds.test.mjs); old readers: 16* |
| `data/title-sequences/` | **live** | 4 · 14 Oct; disk 12 Oct | the opening titles' data; tools/opening-v2/nge.py (the Video Director's) reads it. *read by tools/opening-v2/nge.py, tools/title-sequence/render.py, tools/title-sequence/titleseq/card.py; tests: 5 (test/opening-v2/test_opening_v2.py, test/title-sequence/test_card.py); old readers: 1* |
| `data/watcher/` | **unsure** | 1 · 14 Oct; disk 7 Oct | one README for the Watcher's in-fiction file (module/blank-inheritance/scripts/core/watcher-file.mjs, test tier1-watcher-file); last 14 Oct. *tests: 1 (test/tier1-watcher-file.test.mjs)* |

### `design/` (257 tracked files): reference

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `design/` | **reference** | 257 · 25 Nov (9 only in the checkpoint) | the technical design documents and the Craft Library; D76 names the story documents in design/ as old (below). *read by .claude/launch.json, claude-mods/launch-control/hooks/prompts.ts, module/b-i/scripts/core/bounce.mjs (+22); tests: 24 (claude-mods/launch-control/tests/worstcase.test.ts, test/audio-pipeline/music-sets.test.mjs); old readers: 51* |
| `design/playtests/` | **old** | 10 · 14 Oct; disk 6 Oct | the old Episode One's confidence dry run (7 Oct), but for the scorecard (below). *read by tools/episode-confidence/collect.mjs, tools/playtest/commands/report.mjs; tests: reached by test/playtest* |
| `design/playtests/2026-10-07-c1e1-dryrun/` | **old** | 9 · 14 Oct; disk 6 Oct | the old Episode One's dry run, 7 Oct. *named by design/playtest-process.md; tests: reached by test/playtest* |
| `design/research/` | **reference** | 84 · 14 Oct; disk 7 Oct | the research shelves: Evangelion, Giant Robo, manga; two tests check them. *named by CREDITS.md, design/audio-system.md; tests: 2 (test/manga-research.test.mjs, test/support/research-shelf.mjs); old readers: 2* |
| `design/stagecraft/` | **reference** | 33 · 25 Nov (2 only in the checkpoint) | Stagecraft's design; CLAUDE.md names its README and module.md; lab/ holds runnable prototypes. *read by tools/stagecraft/bench/chalk-check.mjs, tools/stagecraft/bench/health-check.mjs, tools/stagecraft/bench/live-chalk-check.mjs (+6); tests: 3 (test/stagecraft-boundary.test.mjs, test/stagecraft-docs.test.mjs); old readers: 2* |
| `design/ui/` | **unsure** | 47 · 25 Oct | September's UI prototypes (console.js and phone.js say 'Prototype-only') with two live pieces: handout-preview.html (design/handouts.md) and serve.py (launch.json); shots/ is the 25 Oct UI review's screenshots. *run by launch.json ui-prototypes; read by .claude/launch.json, tools/check-console/live-check.mjs, tools/objectives/live-check.mjs; tests: 2 (test/tier1-redaction.test.mjs, test/tier3-theme-contract.test.mjs); old readers: 3* |

### `docs/` (1 tracked files): old

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `docs/` | **old** | 1 · 26 Sep; disk 20 Sep | one file: a simulation of the old Episode One's intake medicals (9 Sep), named only by design/scene-simulation-testing.md. *no code in the repository reads it* |
| `docs/simulations/` | **old** | 1 · 26 Sep; disk 20 Sep | as docs/. *no code in the repository reads it* |

### `harvest/` (38 tracked files): old

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `harvest/` | **old** | 38 · 25 Nov (35 only in the checkpoint) | mostly copies of the live world's module storage from the old plot's test sessions (chat logs 17 Sep to 25 Oct), pulled home by 1 Nov and first committed in the 22 Nov checkpoint; two small folders are still read (below). *read by tools/attitudes/attitudes.mjs, tools/haunts/pull.mjs, tools/launch-control/core/state.mjs (+2); tests: reached by test/attitudes.test.mjs, test/launch-control/actions.test.mjs* |
| `harvest/attitudes/` | **live** | 1 · 22 Nov (checkpoint only) | read by tools/attitudes (npm run attitudes); design/npc-agent.md names it. *read by tools/attitudes/attitudes.mjs; tests: reached by test/attitudes.test.mjs* |
| `harvest/haunts/` | **unsure** | 1 · 4 Oct | read by tools/haunts (npm run haunts), last 4 Oct; the old haunts were retired (D154 step 2), but 2.0 has haunts again (39 mentions in DEPTH.md). *read by tools/haunts/pull.mjs; tests: reached by test/tier1-haunts.test.mjs* |
| `harvest/inference/` | **old** | 0 · untracked | review-harvest.mjs's output (gitignored); nothing runs it. *no code in the repository reads it* |
| `harvest/launch-control/` | **unsure** | 1 · 22 Nov (checkpoint only); disk 19 Oct | Launch Control's state; follows Launch Control. *read by tools/launch-control/core/state.mjs; tests: reached by test/launch-control/actions.test.mjs* |
| `harvest/sessions/` | **old** | 9 · 22 Nov (8 only in the checkpoint); disk 1 Nov | the Director's log bar for nine days of the old plot's tests (Sep to Oct); read only by tools/module-sync/review-harvest.mjs, which no script or hook runs (only harvest-report's test names it). *no code in the repository reads it* |
| `harvest/test-reports/` | **old** | 0 · untracked | sync test reports (gitignored), regenerated diagnostics. *no code in the repository reads it* |

### `ideas/` (50 tracked files): old

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `ideas/` | **old** | 50 · 22 Nov; disk 31 Oct | the idea bank (48 entries, 23 Aug to 31 Oct); D76 names ideas/ as old and .ignore skips it; nothing runs it, but technical design docs cite entries as provenance (testing-strategy, notebook, audio-system, foundry-module-design) and city-map's ops/construct.py names one in a string. *read by tools/city-map/citymap/ops/construct.py, tools/story/merge.mjs, tools/story/plot.mjs (+1); tests: 2 (test/story/pre-edit.test.mjs, test/tier1-watcher-file.test.mjs); old readers: 2* |
| `ideas/entries/` | **old** | 48 · 22 Nov; disk 31 Oct | as ideas/. *read by tools/city-map/citymap/ops/construct.py; tests: reached by test/tier1-writer-audit.test.mjs; old readers: 3* |
| `ideas/schema/` | **old** | 1 · 23 Aug; disk 22 Aug | the idea entries' schema; only the entries use it. *old readers: 48* |

### `module/` (750 tracked files): live

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `module/` | **live** | 750 · 25 Nov (49 only in the checkpoint) | the two Foundry modules; the deploy ships both. *read by design/stagecraft/lab/blocking.mjs, design/stagecraft/lab/blueprint.mjs, design/stagecraft/lab/diorama.mjs (+146); tests: 324 (reviews/plot-2.0/tools/reader/test/server.test.mjs, test/atlas/commands.test.mjs); old readers: 42* |
| `module/blank-inheritance/` | **live** | 567 · 25 Nov (27 only in the checkpoint) | the adventure module; every script is reached from module.json or a live tool. *read by design/stagecraft/lab/index.html, design/stagecraft/lab/lab.mjs, design/stagecraft/lab/three-spike.html (+115); tests: 319 (test/atlas/commands.test.mjs, test/atlas/corpus.test.mjs); old readers: 42; decisions: quarantine/README.md (D154 step 2)* |
| `module/stagecraft/` | **live** | 183 · 25 Nov (22 only in the checkpoint) | the Stagecraft module; Foundry loads dist/stagecraft.js. *run by npm build:stagecraft, npm test:stagecraft; read by design/stagecraft/lab/blocking.mjs, design/stagecraft/lab/blueprint.mjs, design/stagecraft/lab/diorama.mjs (+49); tests: 11 (reviews/plot-2.0/tools/reader/test/server.test.mjs, test/module-sync/autosync-plan.test.mjs); old readers: 4* |

### `quarantine/` (660 tracked files): old

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `quarantine/` | **old** | 660 · 23 Nov; disk 24 Nov | the old plot and its era's instructions, retired 22 to 23 Nov (D154, bi-a67.1); the attic's natural first tenant. Still read by the deploy (deploy.mjs and old-plot-check.mjs refuse quarantined copies), by test/module-sync/deploy.test.mjs and test/story/retired-scenes.test.mjs, and kept read-only by the story hook. *read by tools/module-sync/deploy.mjs, tools/module-sync/old-plot-check.mjs, tools/story/lib.mjs (+1); tests: 2 (test/module-sync/deploy.test.mjs, test/story/retired-scenes.test.mjs); old readers: 1* |
| `quarantine/claude-commands/` | **old** | 5 · 23 Nov; disk 1 Nov | the retired slash commands /lore, /plot, /signoff, /narrative, /debrief (23 Nov). *no code in the repository reads it* |
| `quarantine/claude-output-styles/` | **old** | 1 · 23 Nov; disk 24 Oct | the Narrative Agent's output style, retired with /narrative. *no code in the repository reads it* |
| `quarantine/old-plot/` | **old** | 573 · 23 Nov; disk 24 Nov | the old plot's data, canon, tools and tests, git mv'd on 23 Nov (D154 step 2). *read by tools/module-sync/old-plot-check.mjs, tools/story/lib.mjs; tests: 2 (test/module-sync/deploy.test.mjs, test/story/retired-scenes.test.mjs)* |
| `quarantine/tests/` | **old** | 79 · 23 Nov | 79 retired tests: 48 originals whose trimmed copies still run in test/, and 31 retired whole. *named by design/gm-book.md* |

### `reviews/` (686 tracked files): live

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `reviews/` | **live** | 686 · 25 Nov (199 only in the checkpoint) | mixed: the plot (plot-2.0/), live working data (scene-geometry/), studies and audits (reference) and old reviews of the old plot. *read by .claude/launch.json, tools/audio-sketches/quack-song.mjs, tools/book/measure.mjs (+12); tests: 11 (test/kurose-backgrounds.test.mjs, test/location-sync/test_crop.py); old readers: 1* |
| `reviews/gm-book-shots/` | **old** | 41 · 25 Oct | screenshots of the old Episodes One and Two (25 Oct); tools/book/shoot.mjs still writes its shots here. *read by tools/book/measure.mjs, tools/book/shoot.mjs; tests: reached by test/playtest* |
| `reviews/plot-2.0/` | **live** | 556 · 25 Nov (175 only in the checkpoint) | the plot's home (DEPTH.md, the ledger, the scenes, the tools); step 2 moves it to story/. *run by launch.json plot-reader; read by .claude/launch.json, tools/audio-sketches/quack-song.mjs, tools/module-sync/person-art.mjs (+6); tests: 7 (test/kurose-backgrounds.test.mjs, test/module-sync/deploy.test.mjs); decisions: quarantine/README.md (D154 step 2)* |
| `reviews/plot-2.0/.obsidian/` | **live** | 4 · 22 Nov (checkpoint only); disk 25 Nov | an Obsidian vault's settings (workspace.json changes as it is used); tracked since the checkpoint. *no code in the repository reads it* |
| `reviews/plot-2.0/archive/` | **old** | 204 · 25 Nov (110 only in the checkpoint) | D76: everything in archive/, including the earlier Plot 2.0 documents; .ignore skips it. *read by reviews/plot-2.0/tools/edition/change1-a.mjs, reviews/plot-2.0/tools/edition/change4.mjs, reviews/plot-2.0/tools/edition/eleventh-runlog.mjs (+4); tests: 1 (reviews/plot-2.0/tools/ripple.test.mjs)* |
| `reviews/plot-2.0/art/` | **live** | 1 · 22 Nov (checkpoint only); disk 21 Nov | the art pipeline's folder (ART.md's images, rounds and pages, gitignored). *read by tools/opening-v2/shots.py* |
| `reviews/plot-2.0/ledger/` | **live** | 19 · 25 Nov (1 only in the checkpoint) | the ledger: decisions, notes, changes, STATE.md, PROTOCOL.md, the watch. *read by reviews/plot-2.0/tools/card.mjs, reviews/plot-2.0/tools/checks.mjs, reviews/plot-2.0/tools/edition/abraxas-she.mjs (+96); tests: 9 (reviews/plot-2.0/tools/line.test.mjs, reviews/plot-2.0/tools/profiles.test.mjs); decisions: quarantine/README.md (D154 step 2)* |
| `reviews/plot-2.0/map/` | **live** | 1 · 22 Nov (checkpoint only) | the places' pictures (gitignored) and their index. *read by reviews/plot-2.0/tools/places.mjs, tools/module-sync/stage-campaign-data.mjs; tests: 1 (test/module-sync/stage-campaign-data.test.mjs)* |
| `reviews/plot-2.0/proposals/` | **reference** | 2 · 25 Nov | decided proposals (step 3, D183). *read by reviews/plot-2.0/tools/edition/sweep2-mediums.mjs; tests: reached by the plot tools' own tests* |
| `reviews/plot-2.0/research/` | **reference** | 1 · 25 Nov | the organisation research (ORGANISATION.md). *named by reviews/plot-2.0/TEAM.md* |
| `reviews/plot-2.0/scenes/` | **live** | 35 · 25 Nov | the scenes' working files. *read by reviews/plot-2.0/tools/edition/c73-ledger.mjs, reviews/plot-2.0/tools/edition/c86-ledger.mjs, reviews/plot-2.0/tools/edition/c90-placement-b.mjs (+7); tests: 2 (reviews/plot-2.0/tools/line.test.mjs, test/kurose-backgrounds.test.mjs)* |
| `reviews/plot-2.0/sketches/` | **live** | 2 · 24 Nov | the Audio Technician's sketches (two drafts untracked). *read by tools/audio-sketches/quack-song.mjs; tests: reached by test/audio-pipeline/made.test.mjs* |
| `reviews/plot-2.0/sources/` | **reference** | 1 · 22 Nov (checkpoint only); disk 17 Nov | her old table's records (D111): a source, not a law. *read by tools/story/lib.mjs; tests: reached by test/scene-edits* |
| `reviews/plot-2.0/tools/` | **live** | 263 · 25 Nov (55 only in the checkpoint) | plot.mjs and the plot's tools, with their tests (run by npm test). *read by .claude/launch.json, tools/npc-agent/honesty.mjs; tests: 2 (test/support/run-tests.mjs, test/tier1-run-tests.test.mjs)* |
| `reviews/qc/` | **old** | 12 · 14 Oct | the QC bot's reports on the old Episode One (14 Oct). *read by tools/qc-bot/apply.mjs, tools/qc-bot/lib.mjs, tools/qc-bot/qc.mjs; tests: 3 (test/qc-bot/apply.test.mjs, test/qc-bot/docs.test.mjs)* |
| `reviews/scene-geometry/` | **live** | 51 · 24 Nov (13 only in the checkpoint) | the scene-geometry tool's stage ids, judgements, test beds and proofs (the scene-geometry rule). *read by tools/scene-geometry/run.py; tests: reached by test/scene-geometry/test_scenegeom.py; old readers: 1* |
| `reviews/stagecraft/` | **reference** | 6 · 25 Nov; disk 24 Nov | the Stagecraft and Scene Agent's Mind's Eye plan and proof shots (23 to 25 Nov). *no code in the repository reads it* |
| `reviews/stagecraft-audit-2026-11-21-probes/` | **reference** | 8 · 22 Nov (checkpoint only); disk 21 Nov | the Stagecraft audit's probes; one test reads one. *tests: 1 (test/location-sync/test_crop.py)* |

### `tools/` (759 tracked files): live

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `tools/` | **live** | 759 · 25 Nov (69 only in the checkpoint) | the tools; about a third are the canon era's or one-offs (below). *read by .claude/launch.json, .claude/settings.json, claude-mods/launch-control/hooks/engine.ts (+8); tests: 383 (claude-mods/launch-control/tests/preview/dump-and-render.ps1, reviews/plot-2.0/tools/frame-scale.test.mjs); old readers: 39* |
| `tools/art-grade/` | **live** | 3 · 22 Nov (checkpoint only); disk 21 Nov | the colour grade (.claude/rules/art.md); npm run test:art-grade. *named by .claude/rules/art.md; tests: 1 (test/art-grade/test_grade.py)* |
| `tools/art-review/` | **old** | 11 · 14 Oct; disk 7 Oct | applied catchphrase edits to canon/scenes, which went to quarantine (D154); nothing runs or tests it; last 14 Oct. *old readers: 2* |
| `tools/assets/` | **live** | 1 · 24 Nov | derive-stage-portraits.py; tools/module-sync/person-art.mjs uses it; design/npc-agent.md names it. *read by tools/module-sync/person-art.mjs; tests: 1 (test/token-ring/test_stage_npc_portraits.py)* |
| `tools/atlas/` | **live** | 6 · 22 Nov (checkpoint only) | the Atlas (npm run atlas); it reads canon/world's place ids. *run by npm atlas; named by design/atlas.md; tests: 3 (test/atlas/commands.test.mjs, test/atlas/corpus.test.mjs)* |
| `tools/attitudes/` | **live** | 2 · 22 Nov (checkpoint only) | npm run attitudes and check:attitudes. *run by npm attitudes, npm check:attitudes; tests: 1 (test/attitudes.test.mjs)* |
| `tools/audio-pipeline/` | **live** | 20 · 25 Nov | the audio pipeline; the auto-sync uses it; 12 tests. *read by tools/module-sync/autosync.mjs; tests: 12 (test/audio-pipeline/classify.test.mjs, test/audio-pipeline/conform-plan.test.mjs); old readers: 1* |
| `tools/audio-sketches/` | **live** | 11 · 24 Nov | the Audio Technician's sketches tool; 7 tests. *named by CREDITS.md, design/audio-system.md; tests: 7 (test/audio-pipeline/made.test.mjs, test/audio-sketches/bells.test.mjs)* |
| `tools/battle-simulator/` | **unsure** | 97 · 26 Sep; disk 25 Sep | a standalone combat simulator, dormant since 26 Sep; only its own tests run it (test:all, test:battle-sim); design/testing-strategy.md names it; 2.0's machines (D151) are planned in FRAME-SCALE.md, which does not. *read by tools/character-builder/generate-fixtures.mjs, tools/character-builder/generate-raw-validation-fixtures.mjs; tests: 67 (test/battle-simulator/ai-common.test.mjs, test/battle-simulator/ai-profiles.test.mjs); old readers: 6* |
| `tools/beads/` | **live** | 2 · 22 Nov (checkpoint only); disk 31 Oct | board-line.mjs, a session-start hook; it imports tools/story/lib.mjs and merges.mjs. *run by a session hook; read by .claude/settings.json; tests: 1 (test/beads-board.test.mjs)* |
| `tools/book/` | **live** | 15 · 25 Nov (4 only in the checkpoint) | the GM Book's build, edits and checks (npm run book and friends); it imports from tools/scene-signoff. *run by npm book:improvised, npm book, npm book:check, npm book:edits; read by reviews/gm-book-shots/report.html, tools/debrief/debrief.mjs, tools/module-sync/deploy.mjs (+3); tests: 22 (reviews/plot-2.0/tools/ripple.test.mjs, test/book/aloud.test.mjs); old readers: 3; decisions: quarantine/README.md (D154 step 2)* |
| `tools/casebook/` | **old** | 7 · 14 Oct; disk 7 Oct | the canon-era Casebook (D080), built from canon; its memory note is under Old plot only. *tests: 2 (test/casebook-generated.test.mjs, test/casebook-part-zero.test.mjs); old readers: 1* |
| `tools/casting/` | **old** | 1 · 26 Sep; disk 21 Sep | a portrait contact-sheet tool (26 Sep); nothing runs it, and its Python test has no npm script, so it never runs. *tests: 1 (test/casting/test_contact_sheet.py)* |
| `tools/character-builder/` | **unsure** | 8 · 14 Oct; disk 6 Oct | builds the old premise's kid characters (build-real-kids.mjs) and the battle simulator's fixtures; its tests still run in npm test; design/playtest-process.md names it. *named by design/playtest-process.md; tests: 6 (test/character-builder/build-combat-pregen.test.mjs, test/character-builder/derive.test.mjs); old readers: 1* |
| `tools/check-console/` | **live** | 1 · 25 Oct | a console check that design/gm-book.md and playtest-process.md tell you to run. *named by design/gm-book.md, design/playtest-process.md* |
| `tools/city-map/` | **live** | 133 · 16 Sep | the city map's GIS pipeline; location-sync imports it; npm run test:city-map. *read by tools/location-sync/core/georef.py, tools/location-sync/core/groundtruth.py, tools/location-sync/export_building_uses.py (+3); tests: 63 (test/city-map-editor/tier0-architecture.test.mjs, test/city-map/test_acquire.py); old readers: 3* |
| `tools/debrief/` | **old** | 2 · 22 Nov (checkpoint only); disk 1 Nov | the canon reports behind /debrief, retired on 23 Nov to be rebuilt for 2.0 when play begins (quarantine/README); it reads canon/book and runs the harvest pull; npm run debrief still points at it. *run by npm debrief; tests: 1 (test/debrief.test.mjs)* |
| `tools/deck-keys/` | **old** | 1 · 14 Oct; disk 5 Oct | a one-off live check of the deck's skill keys (canon D063, 14 Oct); nothing runs it. *no code in the repository reads it* |
| `tools/episode-confidence/` | **live** | 9 · 14 Oct; disk 7 Oct | the confidence run (/episode-confidence); its gate imports tools/scene-audit and runs tools/story/story.mjs check. *run by npm confidence:gate; named by .claude/commands/episode-confidence.md, design/playtest-process.md; tests: 3 (test/episode-confidence/collect.test.mjs, test/episode-confidence/findings.test.mjs)* |
| `tools/font-pipeline/` | **live** | 3 · 30 Sep; disk 26 Sep | rebuilds the shipped fonts (build_fonts.py); CREDITS.md and design/handouts.md name it. *named by CREDITS.md, design/handouts.md; tests: 2 (test/tier3-deck-contract.test.mjs, test/tier3-fonts.test.mjs)* |
| `tools/foundry-macros/` | **old** | 1 · 26 Sep; disk 23 Sep | scatter-party.js, by its own header a 'TEMPORARY DEMO' for her test of 22 Sep. *no code in the repository reads it* |
| `tools/handouts/` | **live** | 1 · 30 Sep; disk 26 Sep | builds the paper handouts' assets; npm run test:handouts. *named by design/handouts.md; tests: 1 (test/handouts/test_build_paper_assets.py)* |
| `tools/haunts/` | **unsure** | 1 · 30 Sep; disk 29 Sep | npm run haunts pulls the haunts' state (30 Sep); the old haunts were retired, but 2.0 has haunts again. *run by npm haunts; tests: 1 (test/tier1-haunts.test.mjs)* |
| `tools/induction-agreement/` | **unsure** | 3 · 25 Sep | builds the Service Agreement page, switched off until she grades it. *tests: 1 (test/tier1-induction-agreement.test.mjs)* |
| `tools/induction-terminal/` | **live** | 3 · 4 Oct; disk 3 Oct | serve.py backs two launch.json servers (agreement-preview, stagecraft-bench). *run by launch.json agreement-preview, launch.json stagecraft-bench; read by .claude/launch.json, reviews/scene-geometry/proofs/b1c1e1-cold-open-first-light/proof.mjs, tools/stagecraft/bench/chalk-check.mjs (+16); tests: 1 (test/tier3-induction-ui-wiring.test.mjs)* |
| `tools/launch-control/` | **unsure** | 25 · 25 Nov (1 only in the checkpoint) | Launch Control's engine; follows Launch Control (claude-mods). *read by claude-mods/launch-control/hooks/engine.ts; tests: 12 (claude-mods/launch-control/tests/preview/dump-and-render.ps1, test/launch-control/actions.test.mjs)* |
| `tools/location-sync/` | **live** | 51 · 23 Nov (5 only in the checkpoint) | npm run locations, locations:handoff, journeys; 44 tests. *run by npm locations, npm locations:handoff, npm journeys; read by module/b-i/scripts/core/atlas/checks.mjs, module/b-i/scripts/core/location-handoff.mjs, tools/atlas/edit.mjs (+4); tests: 44 (test/atlas/travel-edits.test.mjs, test/location-sync/bearing.test.mjs)* |
| `tools/manga/` | **unsure** | 11 · 30 Sep; disk 26 Sep | the propaganda manga's renderer (30 Sep); npm run test:manga; no 2.0 document names it. *tests: 8 (test/manga/support.py, test/manga/test_art.py); old readers: 1* |
| `tools/map-finder/` | **live** | 2 · 22 Nov (checkpoint only); disk 21 Nov | npm run places (/find-place); it writes a canon place file by default unless --no-canon. *run by npm places; read by reviews/plot-2.0/tools/places.mjs, tools/atlas/render.py; tests: 1 (test/map-finder.test.mjs)* |
| `tools/map-generator/` | **unsure** | 19 · 2 Sep; disk 24 Aug | the procedural coastline generator (2 Sep); ROADMAP says it kept a narrow role (bathymetry), but nothing runs it except its own tests (npm test runs them). *tests: 5 (test/map-generator/amplify.test.mjs, test/map-generator/core.test.mjs); old readers: 1* |
| `tools/module-sync/` | **live** | 21 · 24 Nov (1 only in the checkpoint) | the deploy, the auto-sync, the probe; whenever a file under canon/ changes (the GM Book's 2.0 pages in canon/book/ included), the auto-sync runs tools/story/story.mjs build before it deploys, and the deploy imports tools/story/guard.mjs. *run by npm deploy, npm deploy:check, npm deploy:probe, npm autosync; read by .claude/launch.json, .claude/settings.json, tools/audio-pipeline/upload.mjs (+4); tests: 32 (test/atlas/travel-edits.test.mjs, test/attitudes.test.mjs); old readers: 1* |
| `tools/music-lab/` | **unsure** | 7 · 24 Oct | a lab for dynamic music (24 Oct; epic 'Dynamic music and the lighting desk' open); nothing runs it but its two tests. *tests: 2 (test/audio-pipeline/music-lab-mix-pcm.test.mjs, test/audio-pipeline/music-lab-timeline.test.mjs)* |
| `tools/npc-agent/` | **live** | 5 · 25 Nov (2 only in the checkpoint) | the NPC Agent (npm run npc-agent and friends). *run by npm npc-agent, npm npc-library, npm npc-agent:check, npm check:npc-agent; read by tools/npc-generator/apply.mjs; tests: 7 (test/fixtures/npc-agent/dock-tough.recipe.json, test/npc-agent.test.mjs)* |
| `tools/npc-gaps/` | **old** | 1 · 26 Sep; disk 20 Sep | an NPC art-gap tracker for the Scene Runner era (design/scene-triggers-and-depth.md section 5), diffing the old roster; its test was trimmed into quarantine. *tests: 1 (test/npc-gaps.test.mjs); old readers: 1* |
| `tools/npc-generator/` | **live** | 1 · 23 Nov | npm run npcs. *run by npm npcs, npm npcs:check; read by tools/episode-confidence/gate.mjs, tools/qc-bot/apply.mjs; tests: 4 (test/npc-agent.test.mjs, test/npc-person-extras.test.mjs)* |
| `tools/objectives/` | **live** | 2 · 22 Nov; disk 21 Nov | npm run objectives. *run by npm objectives; read by tools/story/lib.mjs, tools/story/objectives.mjs; tests: 1 (test/tier1-objectives-pull.test.mjs)* |
| `tools/opening-v2/` | **live** | 14 · 24 Nov | the new opening titles (the Video Director's). *named by CREDITS.md; tests: 1 (test/opening-v2/test_opening_v2.py)* |
| `tools/overlay-check/` | **live** | 3 · 25 Oct | an overlay check design/gm-book.md and playtest-process.md name. *named by design/gm-book.md, design/playtest-process.md; tests: 2 (test/tier1-overlay-check-world-guard.test.mjs, test/tier3-book-click-through-contract.test.mjs)* |
| `tools/pack-extractor/` | **live** | 3 · 13 Sep; disk 16 Sep | reads the sf2e compendium packs; memory points at it. *read by tools/character-builder/extract-pregen.mjs, tools/character-builder/extract-rule-choices.mjs, tools/character-builder/generate-raw-validation-fixtures.mjs (+2); tests: 9 (test/background-feat.test.mjs, test/character-builder/extract-npc.test.mjs); old readers: 2* |
| `tools/playtest/` | **live** | 79 · 25 Nov | the playtest rig (npm run playtest, the hub). *run by npm playtest, launch.json playtest-hub; read by .claude/launch.json, .claude/settings.json, tools/atlas/foundry-dots-check.mjs (+18); tests: 15 (test/book/cold-open.test.mjs, test/book/minds-eye.test.mjs); old readers: 2; decisions: quarantine/README.md (D154 step 2)* |
| `tools/plot2/` | **old** | 1 · 22 Nov (checkpoint only); disk 13 Nov | the 13 Nov briefing pack built from canon, before 2.0 had DEPTH.md; test/plot2-pack.test.mjs still runs it. *tests: 1 (test/plot2-pack.test.mjs)* |
| `tools/qc-bot/` | **old** | 16 · 14 Oct | the QC bot (npm run qc); its memory note is filed under Old plot only, its reports are on the old Episode One, it reads canon/reread.md. *run by npm qc; named by .claude/commands/qc-merge.md; tests: 10 (test/qc-bot/anchors.test.mjs, test/qc-bot/apply.test.mjs)* |
| `tools/reference-extract/` | **live** | 4 · 22 Nov (2 only in the checkpoint) | creature and hazard building from the SRD (npm run npc-agent:check). *run by npm npc-agent:check; read by tools/npc-agent/agent.mjs, tools/npc-agent/compendium.mjs, tools/npc-generator/apply.mjs; tests: 5 (reviews/plot-2.0/tools/frame-scale.test.mjs, test/improv-kit.test.mjs); old readers: 1* |
| `tools/rules-glossary/` | **live** | 1 · 5 Oct; disk 4 Oct | builds the rules glossary the module's core/scene-rules.mjs reads (rarely run). *tests: 1 (test/tier2-rules-glossary.test.mjs); old readers: 1* |
| `tools/rules-search/` | **live** | 1 · 26 Sep; disk 18 Sep | builds the Rules drawer's search index, module/blank-inheritance/data/srd-index.json (rarely run). *tests: 1 (test/tier1-rules-search-build-index.test.mjs)* |
| `tools/scene-audit/` | **unsure** | 1 · 30 Sep; disk 28 Sep | the canon-era scene audit (30 Sep), but the confidence gate imports it. *read by tools/episode-confidence/gate.mjs; tests: reached by test/episode-confidence* |
| `tools/scene-edits/` | **live** | 9 · 30 Sep; disk 27 Sep | her edits brought home (a session-start hook and npm run edits); it imports tools/story/lib.mjs and rebuilds canon into data after a merge. *run by npm edits, a session hook; read by .claude/settings.json, tools/attitudes/attitudes.mjs, tools/book/edits.mjs (+13); tests: 8 (test/attitudes.test.mjs, test/book/edits.test.mjs)* |
| `tools/scene-geometry/` | **live** | 14 · 23 Nov (11 only in the checkpoint) | scene geometry (.claude/rules/scene-geometry.md). *named by .claude/rules/scene-geometry.md; tests: 1 (test/scene-geometry/test_scenegeom.py)* |
| `tools/scene-signoff/` | **unsure** | 10 · 22 Nov | mixed: seal.mjs is live (the Book's seal, which D183 kept: tools/book/edits.mjs runs it and build.mjs checks its records); the rest is the retired Sign-Off (quarantine/README: /signoff retired). Split it before anything moves. *read by claude-mods/launch-control/hooks/prompts.ts, tools/book/build.mjs, tools/book/edits.mjs (+1); tests: 5 (test/book/seals.test.mjs, test/book/signoff.test.mjs); old readers: 2* |
| `tools/scene-thumbs/` | **unsure** | 1 · 30 Sep; disk 28 Sep | made the City cards' thumbnails (28 Sep); nothing runs it, but its output may still be shipped. *old readers: 1* |
| `tools/session-notes/` | **live** | 1 · 25 Nov | npm run notes. *run by npm notes; tests: 1 (test/session-notes.test.mjs)* |
| `tools/stage-assets/` | **live** | 2 · 7 Sep; disk 16 Sep | regenerates the shipped stage art (.gitignore says so; npm run test:stage-assets); rarely run. *tests: 1 (test/stage-assets/test_stage_assets.py)* |
| `tools/stage-places/` | **live** | 1 · 4 Oct | npm run stages. *run by npm stages; named by design/stagecraft/module.md; tests: 1 (test/stage-places.test.mjs)* |
| `tools/stage-scenes/` | **live** | 2 · 22 Nov (1 only in the checkpoint); disk 1 Nov | stages the backdrop library; the deploy uses it. *read by tools/module-sync/deploy.mjs; tests: 1 (test/stage-scenes/test_stage_scenes.py); old readers: 1* |
| `tools/stagecraft/` | **live** | 35 · 25 Nov (5 only in the checkpoint) | Stagecraft's checks and bench (npm run check:stagecraft and friends). *run by npm check:stagecraft, npm weak:stagecraft, npm bench:stagecraft, npm shoot:stagecraft; read by reviews/scene-geometry/proofs/b1c1e1-cold-open-first-light/proof.mjs; tests: reached by test/scene-geometry/test_scenegeom.py; decisions: quarantine/README.md (D154 step 2)* |
| `tools/story/` | **unsure** | 35 · 23 Nov (13 only in the checkpoint) | the canon-era linked story store (D098), but woven into the live path: pre-edit.mjs is a hook, the auto-sync runs story.mjs build whenever canon/ changes, the deploy imports guard.mjs, and scene-edits and the board line import lib.mjs. It cannot leave until those are cut. *run by a session hook; read by .claude/settings.json, tools/beads/board-line.mjs, tools/casebook/build.mjs (+18); tests: 44 (test/beads-board.test.mjs, test/canon.test.mjs); old readers: 13; decisions: quarantine/README.md (D154 step 2)* |
| `tools/timeline/` | **old** | 18 · 22 Nov (6 only in the checkpoint); disk 1 Nov | the canon-era plot timeline (npm run timeline, three launch.json servers); tools/story/story.mjs and Launch Control import it. *run by npm timeline, launch.json plot-timeline, launch.json plot-timeline-sandbox, launch.json plot-timeline-copy; read by .claude/launch.json, tools/launch-control/actions.mjs, tools/story/story.mjs (+1); tests: 14 (test/story/core.test.mjs, test/story/ideas-web.test.mjs)* |
| `tools/title-sequence/` | **live** | 18 · 14 Oct; disk 12 Oct | the first opening titles' renderer; tools/opening-v2/nge.py imports it. *read by tools/opening-v2/nge.py; tests: 12 (test/title-sequence/test_card.py, test/title-sequence/test_clock.py)* |
| `tools/token-ring/` | **live** | 2 · 23 Nov | token rings; the deploy uses it. *read by tools/assets/derive-stage-portraits.py, tools/module-sync/deploy.mjs; tests: 2 (test/token-ring/test_crop_ring_subject.py, test/token-ring/test_stage_npc_portraits.py)* |
| `tools/ui-grime/` | **old** | 1 · 14 Oct; disk 5 Oct | a one-off measurement of the interface's grime (5 Oct, bi-tokens.css section 7a-ii); nothing runs it. *no code in the repository reads it* |

### `test/` (676 tracked files): live

Each test file is classed by what it tests: the tool or module code it imports decides; a test that imports no code follows the data it reads; a test in `test/<tool>/`, or named after a tool, follows that tool. A test that is live but still reads old material is listed in section 6.

| Folder | Files | Live | Unsure | Old | What it tests |
|---|---|---|---|---|---|
| `test/ (loose files)` | 281 | 275 | 0 | 6 | the module, the tools and the data, one file each |
| `test/art-grade/` | 1 | 1 | 0 | 0 | tools/art-grade |
| `test/atlas/` | 5 | 5 | 0 | 0 | tools/atlas |
| `test/audio-pipeline/` | 14 | 14 | 0 | 0 | tools/audio-pipeline |
| `test/audio-sketches/` | 6 | 6 | 0 | 0 | tools/audio-sketches |
| `test/battle-simulator/` | 61 | 0 | 61 | 0 | tools/battle-simulator |
| `test/book/` | 28 | 28 | 0 | 0 | tools/book |
| `test/casting/` | 1 | 0 | 0 | 1 | tools/casting |
| `test/character-builder/` | 8 | 0 | 8 | 0 | tools/character-builder |
| `test/city-map-editor/` | 1 | 1 | 0 | 0 | tools/city-map |
| `test/city-map/` | 58 | 58 | 0 | 0 | tools/city-map |
| `test/episode-confidence/` | 3 | 3 | 0 | 0 | tools/episode-confidence |
| `test/handouts/` | 1 | 1 | 0 | 0 | tools/handouts |
| `test/launch-control/` | 10 | 0 | 10 | 0 | tools/launch-control |
| `test/location-sync/` | 37 | 37 | 0 | 0 | tools/location-sync |
| `test/manga/` | 7 | 0 | 7 | 0 | tools/manga |
| `test/map-generator/` | 5 | 0 | 5 | 0 | tools/map-generator |
| `test/module-sync/` | 16 | 16 | 0 | 0 | tools/module-sync |
| `test/opening-v2/` | 1 | 1 | 0 | 0 | tools/opening-v2 |
| `test/playtest/` | 10 | 10 | 0 | 0 | tools/playtest |
| `test/qc-bot/` | 9 | 0 | 0 | 9 | tools/qc-bot |
| `test/scene-edits/` | 2 | 2 | 0 | 0 | tools/scene-edits |
| `test/scene-geometry/` | 1 | 1 | 0 | 0 | tools/scene-geometry |
| `test/stage-assets/` | 1 | 1 | 0 | 0 | tools/stage-assets |
| `test/stage-scenes/` | 1 | 1 | 0 | 0 | tools/stage-scenes |
| `test/story/` | 18 | 0 | 18 | 0 | tools/story |
| `test/timeline/` | 9 | 0 | 0 | 9 | tools/timeline |
| `test/title-sequence/` | 12 | 12 | 0 | 0 | tools/title-sequence |
| `test/token-ring/` | 2 | 2 | 0 | 0 | tools/token-ring |
| support, fixtures, golden files | 67 | 67 | 0 | 0 | the runner (test/support/run-tests.mjs), fixtures and golden outputs the tests read |

## 3. The loose files

### At the root

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `.beads.gate.lock` | **live** | 0 · untracked | bd's runtime lock (gitignored). *no code in the repository reads it* |
| `.gitattributes` | **live** | 1 · 2 Sep; disk 25 Aug | git's own settings (2 Sep). *no code in the repository reads it* |
| `.gitignore` | **live** | 1 · 25 Nov | git's ignore list (25 Nov). *no code in the repository reads it* |
| `.ignore` | **live** | 1 · 25 Nov | ripgrep's default skip of old material (a68ed787); HOW-WE-WRITE.md names it. *named by reviews/plot-2.0/HOW-WE-WRITE.md* |
| `AGENTS.md` | **live** | 1 · 18 Oct | bd's agent instructions, written by bd init (18 Oct). *no code in the repository reads it* |
| `bash.exe.stackdump` | **old** | 1 · 3 Oct; disk 1 Oct | a crash dump of Git Bash's bash.exe (3 Oct), committed by accident; nothing reads it. *no code in the repository reads it* |
| `CLAUDE.md` | **live** | 1 · 25 Nov | the project instructions (25 Nov). *named by README.md, design/location-editor.md* |
| `CREDITS.md` | **live** | 1 · 25 Nov | the licence ledger CLAUDE.md requires before anything ships. *named by CLAUDE.md, design/handouts.md* |
| `du.exe.stackdump` | **old** | 1 · 26 Sep; disk 20 Sep | a crash dump of du.exe (26 Sep), committed by accident; nothing reads it. *no code in the repository reads it* |
| `package-lock.json` | **live** | 1 · 23 Aug; disk 22 Aug | npm's lock for package.json (ajv). *no code in the repository reads it* |
| `package.json` | **live** | 1 · 25 Nov | the npm scripts: test, deploy, autosync and the rest. *no code in the repository reads it* |
| `production-preview-1200.png` | **old** | 0 · untracked | scratch from a one-off city-map run at the root, caught 16 Sep (.gitignore says so); untracked, so git cannot recover it. *no code in the repository reads it* |
| `README.md` | **old** | 1 · 14 Oct; disk 7 Oct | the front page, but its text is the pre-2.0 pitch (three tracks, student, pilot or driver) and it links design/design-bible.md and the quarantined story ledger; last 14 Oct; nothing reads it. Replace the text rather than move the file. *no code in the repository reads it* |
| `region_buildings.json` | **old** | 0 · untracked | the same one-off run's scratch (.gitignore, 16 Sep); untracked. *no code in the repository reads it* |
| `residential_candidates.json` | **old** | 0 · untracked | the same one-off run's scratch (.gitignore, 16 Sep); untracked. *no code in the repository reads it* |
| `residential_picks.json` | **old** | 0 · untracked | the same one-off run's scratch (.gitignore, 16 Sep); untracked. *no code in the repository reads it* |
| `ROADMAP.md` | **old** | 1 · 22 Nov; disk 18 Oct | September's technical roadmap; planning lives on the board now (CLAUDE.md); named only by the stale README. *named by README.md* |
| `SSH.ppk` | **live** | 0 · untracked | the deploy's SSH key (gitignored by *.ppk, never committed); read by tools/module-sync/deploy.mjs and the sync tools. Stays put; its contents were not read. *no code in the repository reads it* |

### In `design/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `design/admin-panel.md` | **reference** | 1 · 22 Nov; disk 21 Nov | the admin panel's design; CLAUDE.md names it (every world setting on RESET_SETTINGS or KEPT_SETTINGS). *named by CLAUDE.md, design/gm-book.md* |
| `design/agency-and-player-choice.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library (craft research). *no code in the repository reads it* |
| `design/approvals-desk.md` | **reference** | 1 · 30 Sep; disk 29 Sep | the Approvals Desk, a module part (scripts/foundry/approvals-desk.mjs). *read by module/b-i/scripts/core/promote.mjs; tests: 4 (test/tier1-bounce.test.mjs, test/tier1-play-sequence.test.mjs); old readers: 1* |
| `design/atlas.md` | **reference** | 1 · 22 Nov (checkpoint only) | the Atlas; CLAUDE.md names it. *named by CLAUDE.md, design/location-editor.md* |
| `design/audio-system.md` | **reference** | 1 · 24 Nov | the audio system; CLAUDE.md names it. *read by tools/title-sequence/titleseq/encode.py; tests: 1 (test/tier1-bounce.test.mjs); old readers: 2* |
| `design/book-follows-the-table.md` | **reference** | 1 · 25 Nov | the Book follows the table (25 Nov). *named by design/gm-book.md* |
| `design/campaign-arc.md` | **old** | 1 · 22 Nov; disk 31 Oct | the old plot's campaign arc (D76); named by the stale README. *named by README.md; tests: reached by test/plot2-pack.test.mjs; old readers: 7* |
| `design/character-creation-and-progression.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *no code in the repository reads it* |
| `design/control-panel.md` | **unsure** | 1 · 22 Nov; disk 20 Oct | Launch Control's plan; follows Launch Control. *no code in the repository reads it* |
| `design/craft-library.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library's index. *tests: reached by test/plot2-pack.test.mjs* |
| `design/data-ownership.md` | **reference** | 1 · 30 Sep; disk 29 Sep | one writer per field, declared and enforced; read by tests. *read by module/b-i/scripts/core/bounce.mjs, module/b-i/scripts/core/promote.mjs; tests: 1 (test/tier2-authoring-lifecycle.test.mjs)* |
| `design/design-bible.md` | **old** | 1 · 26 Sep; disk 23 Sep | the original pitch (D76), kept unchanged since Sep; named by the stale README. *named by README.md; old readers: 1* |
| `design/design-layers.md` | **reference** | 1 · 26 Sep; disk 24 Sep | a standing method (6 Sep): build the SF2E baseline first, then add ours, which 2.0 keeps (D158). *named by design/stagecraft/README.md; old readers: 1* |
| `design/dialogue-and-character-voice.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *no code in the repository reads it* |
| `design/directorate-discipline.md` | **old** | 1 · 30 Sep; disk 29 Sep | an old-plot mechanic written from canon decision D053 (29 Sep). *named by design/objectives.md; tests: reached by test/plot2-pack.test.mjs* |
| `design/downtime-activities.md` | **old** | 1 · 26 Sep; disk 24 Sep | a September proposal for the old plot's rest and downtime systems. *old readers: 3* |
| `design/dynamic-music.md` | **reference** | 1 · 24 Oct | dynamic music (epic open). *named by CREDITS.md, design/audio-system.md; tests: 1 (test/audio-pipeline/music-sets.test.mjs)* |
| `design/encyclopaedia-checks.md` | **reference** | 1 · 26 Sep; disk 24 Sep | a standing pattern of hers for Recall Knowledge checks (9 Sep). *no code in the repository reads it* |
| `design/environmental-storytelling-and-place.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *old readers: 1* |
| `design/episode-one-redesign.md` | **old** | 1 · 14 Oct; disk 7 Oct | the old plot's Episode One (19 Sep). *old readers: 1* |
| `design/foundry-module-design.md` | **reference** | 1 · 30 Sep; disk 27 Sep | the module's design and Safety section; CLAUDE.md names it. *named by CLAUDE.md; old readers: 14* |
| `design/foundry-technical-reference.md` | **reference** | 1 · 4 Oct | cited findings from Foundry's and sf2e's source; CLAUDE.md names it. *named by CLAUDE.md, design/npc-agent.md; old readers: 5* |
| `design/gm-book.md` | **reference** | 1 · 25 Nov | the GM Book; CLAUDE.md names it. *named by CLAUDE.md, design/playtest-process.md; old readers: 1* |
| `design/gm-facing-prose-style.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *tests: 1 (test/qc-bot/docs.test.mjs); old readers: 2* |
| `design/handouts.md` | **reference** | 1 · 30 Sep; disk 26 Sep | handouts; CLAUDE.md names it. *named by CLAUDE.md, CREDITS.md; old readers: 1* |
| `design/harvest-inference.md` | **reference** | 1 · 22 Nov; disk 1 Nov | the design of a shipped module part, scripts/core/harvest-inference.mjs (the module entry exports the chat log for it); its review tool, tools/module-sync/review-harvest.mjs, is not run. *no code in the repository reads it* |
| `design/haunts.md` | **reference** | 1 · 22 Nov | the haunts mechanism; the old haunts were retired but 2.0 has haunts again. *named by design/gm-book.md, design/objectives.md; tests: 1 (test/story/old-stores.test.mjs); old readers: 1* |
| `design/improv-kit.md` | **reference** | 1 · 22 Nov (checkpoint only); disk 1 Nov | the improv kit; CLAUDE.md names it. *named by CLAUDE.md, design/improvised-scenes.md* |
| `design/improvised-scenes.md` | **reference** | 1 · 22 Nov (checkpoint only); disk 1 Nov | scenes made at the table; CLAUDE.md names it. *named by CLAUDE.md, design/improv-kit.md* |
| `design/induction-agreement.md` | **reference** | 1 · 25 Sep | the Service Agreement page (built, switched off). *no code in the repository reads it* |
| `design/induction-backgrounds.md` | **unsure** | 1 · 14 Oct; disk 7 Oct | a canon-era proposal (D066, 7 Oct) for the Induction's backgrounds; 2.0's backgrounds in data/backgrounds (23 Nov) do not cite it. *no code in the repository reads it* |
| `design/induction-intake-audit.md` | **reference** | 1 · 3 Oct; disk 30 Sep | an audit of the induction terminal's questions; two tests read it. *tests: 2 (test/tier1-induction-intake.test.mjs, test/tier3-contract.test.mjs)* |
| `design/induction-terminal.md` | **reference** | 1 · 14 Oct; disk 6 Oct | the induction terminal, a module part. *named by design/playtest-process.md; old readers: 1* |
| `design/induction.md` | **old** | 1 · 14 Oct; disk 7 Oct | the old plot's Induction, how six strangers arrive (9 Sep). *named by design/playtest-process.md; tests: reached by test/tier1-induction-agreement.test.mjs* |
| `design/japanese-narrative-conventions.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *old readers: 1* |
| `design/launch-checklist.md` | **unsure** | 1 · 22 Nov; disk 18 Oct | what must be true before the campaign starts (18 Oct); the board's launch line may have replaced it. *named by design/playtest-process.md; tests: 1 (test/launch-control/rank.test.mjs); old readers: 2* |
| `design/linked-story.md` | **unsure** | 1 · 22 Nov (checkpoint only); disk 31 Oct | the canon-era linked story store (D098), but it is also the design of the shipped Codex: module core/codex.mjs opens by citing it, and data/campaign/codex.json was rebuilt on 23 Nov. *old readers: 1* |
| `design/location-depth.md` | **unsure** | 1 · 30 Sep; disk 29 Sep | how developed a place is (29 Sep); /register-location still names it; 2.0 sites places by PROTOCOL section 14. *named by .claude/commands/register-location.md; old readers: 1* |
| `design/location-editor.md` | **reference** | 1 · 22 Nov | the Location Editor; CLAUDE.md names it. *read by tools/location-sync/store.mjs; tests: reached by test/location-sync* |
| `design/location-rank.md` | **unsure** | 1 · 13 Sep; disk 16 Sep | how much process a place earns (13 Sep); /register-location still names it. *named by .claude/commands/register-location.md; old readers: 2* |
| `design/map-finder.md` | **reference** | 1 · 22 Nov (checkpoint only); disk 21 Nov | the Map Finder; CLAUDE.md names it. *named by .claude/commands/find-place.md, CLAUDE.md* |
| `design/map-generation.md` | **unsure** | 1 · 16 Sep | the real-data city, procedurally editable (16 Sep); follows tools/map-generator. *old readers: 2* |
| `design/mechanics-as-meaning.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *no code in the repository reads it* |
| `design/mystery-and-investigation-design.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *old readers: 1* |
| `design/narrative-agent.md` | **old** | 1 · 22 Nov (checkpoint only); disk 24 Oct | the Narrative Agent, retired with /narrative (quarantine/README). *old readers: 1* |
| `design/narrative-theory-foundations.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *old readers: 1* |
| `design/node-registry.md` | **old** | 1 · 14 Oct; disk 7 Oct | frozen 7 Oct, superseded by canon (quarantine/CLAUDE-2026-11-22.md). *no code in the repository reads it* |
| `design/notebook.md` | **reference** | 1 · 30 Sep; disk 29 Sep | the party notebook; CLAUDE.md names it. *named by CLAUDE.md, design/foundry-technical-reference.md; old readers: 1* |
| `design/npc-agent.md` | **reference** | 1 · 25 Nov | the NPC Agent; CLAUDE.md names it. *named by .claude/commands/npc.md, CLAUDE.md* |
| `design/npc-generator.md` | **reference** | 1 · 22 Nov | the NPC Generator (npm run npcs); design/npc-agent.md names it. *named by design/npc-agent.md, design/stagecraft/module.md; old readers: 1* |
| `design/npc-social-intel.md` | **reference** | 1 · 26 Sep; disk 25 Sep | the Character Card, built as scripts/foundry/character-card.mjs. *tests: reached by test/plot2-pack.test.mjs; old readers: 3* |
| `design/objectives.md` | **reference** | 1 · 22 Nov; disk 21 Nov | objectives; CLAUDE.md names it. *named by CLAUDE.md, design/foundry-technical-reference.md; tests: reached by test/plot2-pack.test.mjs* |
| `design/opening-titles-prompts.md` | **reference** | 1 · 14 Oct; disk 12 Oct | the old opening's Midjourney prompts; design/opening-titles.md names it. *named by design/opening-titles.md; tests: 1 (test/title-sequence/test_timeline.py); old readers: 1* |
| `design/opening-titles.md` | **reference** | 1 · 14 Oct; disk 12 Oct | the opening titles; CLAUDE.md names it. *named by CLAUDE.md, CREDITS.md; old readers: 2* |
| `design/pacing-and-the-responsive-campaign.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *read by tools/story/context.mjs; tests: reached by test/story/cards.test.mjs* |
| `design/playtest-process.md` | **reference** | 1 · 23 Nov | the table playtest and the rig; CLAUDE.md names it. *read by claude-mods/launch-control/hooks/prompts.ts, tools/episode-confidence/collect.mjs, tools/playtest/foundry/bootstrap.mjs; tests: reached by test/playtest* |
| `design/plot-timeline.md` | **old** | 1 · 22 Nov; disk 31 Oct | the canon-era plot timeline. *tests: 1 (test/story/pre-edit.test.mjs); old readers: 1* |
| `design/propaganda-manga-prompts.md` | **unsure** | 1 · 30 Sep; disk 26 Sep | the propaganda manga's prompts; follows tools/manga. *old readers: 1* |
| `design/propaganda-manga.md` | **unsure** | 1 · 14 Oct; disk 7 Oct | the Directorate's recruitment comic (7 Oct); design/opening-titles.md names it. *named by design/opening-titles.md; tests: 1 (test/manga-research.test.mjs); old readers: 2* |
| `design/prose-craft-and-naming.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *old readers: 1* |
| `design/qc-bot.md` | **old** | 1 · 14 Oct | the QC bot (memory note under Old plot only). *named by .claude/commands/qc-merge.md; tests: 1 (test/qc-bot/docs.test.mjs)* |
| `design/quests-objectives-and-threads.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *named by design/objectives.md; old readers: 1* |
| `design/rpg-systems-design.md` | **reference** | 1 · 26 Sep; disk 24 Sep | the Craft Library. *no code in the repository reads it* |
| `design/scene-audit-question-bank.md` | **old** | 1 · 26 Sep; disk 24 Sep | the raw questions behind the canon-era scene audit. *no code in the repository reads it* |
| `design/scene-audit.md` | **old** | 1 · 14 Oct; disk 7 Oct | the canon-era scene audit, run before the retired Sign-Off. *named by design/playtest-process.md; old readers: 1* |
| `design/scene-edits.md` | **reference** | 1 · 25 Oct | her edits made in Foundry; CLAUDE.md names it. *read by claude-mods/launch-control/hooks/prompts.ts, tools/scene-edits/pre-edit.mjs; tests: reached by test/scene-edits* |
| `design/scene-signoff.md` | **old** | 1 · 14 Oct; disk 7 Oct | the Sign-Off, retired with /signoff (quarantine/README). *read by module/b-i/scripts/core/promote.mjs, tools/scene-signoff/checklist.mjs; tests: 3 (test/qc-bot/docs.test.mjs, test/tier1-writer-audit.test.mjs)* |
| `design/scene-simulation-testing.md` | **old** | 1 · 26 Sep; disk 25 Sep | solo play-through of the old scenes (9 Sep), superseded by the table playtest (design/playtest-process.md). *named by design/playtest-process.md; old readers: 1* |
| `design/scene-triggers-and-depth.md` | **unsure** | 1 · 14 Oct; disk 7 Oct | the Scene Runner's authoring syntax (20 Sep); the GM Book replaced the Runner (25 Oct), but the shipped choice prompt (core/choice-prompt.mjs, a standing rule of hers for group splits) cites its section 2.4. *old readers: 1* |
| `design/scene-writing-session-record.md` | **old** | 1 · 26 Sep; disk 21 Sep | a record of the old Episodes One and Two writing pass. *no code in the repository reads it* |
| `design/science-fiction-and-mecha-conventions.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *no code in the repository reads it* |
| `design/session-cycle.md` | **old** | 1 · 22 Nov (checkpoint only); disk 1 Nov | the session cycle and the Debrief; the debrief was retired, to be rebuilt for 2.0 (quarantine/README). *read by tools/debrief/core.mjs; tests: reached by test/debrief.test.mjs* |
| `design/session-notes.md` | **reference** | 1 · 25 Nov | the GM's notepad (npm run notes). *read by module/b-i/scripts/core/session-notes.mjs; tests: reached by test/tier0-architecture.test.mjs* |
| `design/story-data-refactor.md` | **old** | 1 · 14 Oct; disk 7 Oct | the canon-era story data refactor. *named by design/scene-edits.md; old readers: 1* |
| `design/strategy-and-downtime-design.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *old readers: 1* |
| `design/strategy-layer.md` | **old** | 1 · 14 Oct; disk 7 Oct | the old premise's between-sessions game (six schoolchildren; 9 Sep). *old readers: 4* |
| `design/testing-strategy.md` | **reference** | 1 · 24 Nov | required reading before module code (CLAUDE.md). *named by CLAUDE.md, design/playtest-process.md; tests: 2 (test/fixtures/verified-versions.json, test/tier0-architecture.test.mjs); old readers: 3* |
| `design/theatre-of-the-mind-staging.md` | **reference** | 1 · 3 Oct; disk 1 Oct | staging theatre of the mind; two current docs cite it. *named by design/foundry-technical-reference.md, design/notebook.md; old readers: 4* |
| `design/ttrpg-campaign-and-session-craft.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *old readers: 1* |
| `design/ux-doctrine.md` | **reference** | 1 · 14 Oct; disk 5 Oct | the UX doctrine, partly superseded on 4 Oct (D060, canon era). *named by design/objectives.md; tests: 1 (test/module-sync/autosync-plan.test.mjs); old readers: 6* |
| `design/visual-identity.md` | **reference** | 1 · 14 Oct; disk 5 Oct | one CSS system for the module; four current docs cite it. *named by CREDITS.md, design/handouts.md; old readers: 1* |
| `design/world-map-destinations.md` | **reference** | 1 · 22 Nov | The City's destination cards, built 28 Sep; design/gm-book.md cites it. *named by design/gm-book.md* |
| `design/worldbuilding-craft.md` | **reference** | 1 · 14 Oct; disk 7 Oct | the Craft Library. *old readers: 1* |

### In `reviews/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `reviews/depth-sweep-2.md` | **reference** | 1 · 25 Nov | the second sweep of DEPTH.md (25 Nov), evidence for step 3 (D183). *read by reviews/plot-2.0/tools/edition/sweep2-lows.mjs; tests: reached by the plot tools' own tests* |
| `reviews/depth-sweep-2026-11-25.md` | **reference** | 1 · 25 Nov | the first sweep of DEPTH.md (25 Nov). *no code in the repository reads it* |
| `reviews/depth-sweep-3-documents.md` | **reference** | 1 · 25 Nov | the third sweep, of the documents around DEPTH.md (25 Nov). *read by reviews/plot-2.0/tools/edition/sweep3-rest.mjs; tests: reached by the plot tools' own tests* |
| `reviews/episode-c1e1--the-road-in.html` | **old** | 0 · untracked | its generated page (gitignored). *no code in the repository reads it* |
| `reviews/episode-c1e1--the-road-in.json` | **old** | 1 · 14 Oct; disk 7 Oct | a Sign-Off report on the old Episode One (14 Oct); the Sign-Off was retired. *no code in the repository reads it* |
| `reviews/episode-one-prose-pass-2026-10-25.md` | **old** | 1 · 25 Oct | a prose pass on the old Episode One. *no code in the repository reads it* |
| `reviews/github-triage-2026-10.md` | **old** | 1 · 22 Nov (checkpoint only); disk 18 Oct | a triage of GitHub issues, which are retired (CLAUDE.md: the board is Beads). *no code in the repository reads it* |
| `reviews/gm-book-cold-review.md` | **old** | 1 · 25 Oct | a cold review of the old Episodes One and Two in the GM Book (25 Oct). *no code in the repository reads it* |
| `reviews/people-and-research-audit-2026-11-25.md` | **reference** | 1 · 25 Nov | what let rigid characters through (25 Nov). *no code in the repository reads it* |
| `reviews/README.md` | **old** | 1 · 26 Sep; disk 22 Sep | the Sign-Off reports' README; the Sign-Off was retired. *tests: 1 (test/qc-bot/docs.test.mjs)* |
| `reviews/stagecraft-audit-2026-11-21.md` | **reference** | 1 · 22 Nov (checkpoint only); disk 21 Nov | the Stagecraft audit; the stagecraft rule names it. *named by .claude/rules/stagecraft.md, design/stagecraft/module.md* |
| `reviews/step3-evidence.md` | **reference** | 1 · 25 Nov | step 3's evidence (25 Nov). *read by reviews/plot-2.0/tools/edition/house-style-appendix.mjs; tests: reached by the plot tools' own tests* |
| `reviews/ui-ux-review-2026-10-25.md` | **old** | 1 · 22 Nov (checkpoint only); disk 25 Oct | a review of the Scene Runner era's interface (25 Oct); the GM Book replaced the Runner it reviewed. *named by design/gm-book.md* |

### In `reviews/plot-2.0/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `reviews/plot-2.0/ART.md` | **live** | 1 · 25 Nov | the art plan and the official selection. *named by .claude/rules/art.md, .claude/rules/scene-geometry.md* |
| `reviews/plot-2.0/DEPTH.md` | **live** | 1 · 25 Nov | the plot, its one source of truth. *read by reviews/plot-2.0/tools/edition/eleventh-runlog.mjs, reviews/plot-2.0/tools/edition/profiles-d188-b.mjs, reviews/plot-2.0/tools/overview.mjs (+1); tests: 1 (reviews/plot-2.0/tools/watch.test.mjs)* |
| `reviews/plot-2.0/FOUNDERS.md` | **live** | 1 · 25 Nov | the four founders (25 Nov). *no code in the repository reads it* |
| `reviews/plot-2.0/FRAME-SCALE.md` | **reference** | 1 · 25 Nov | the Frame-scale study (D151); memory points writers at it. *named by CLAUDE.md* |
| `reviews/plot-2.0/GM-CORE.md` | **reference** | 1 · 25 Nov | the GM Core study. *named by design/npc-agent.md* |
| `reviews/plot-2.0/HOUSE-STYLE.md` | **live** | 1 · 25 Nov | her taste in full, a reference under HOW-WE-WRITE.md. *read by reviews/plot-2.0/tools/edition/eleventh-runlog.mjs; tests: reached by the plot tools' own tests* |
| `reviews/plot-2.0/HOW-WE-WRITE.md` | **live** | 1 · 25 Nov | the one page every writer reads (C122). *named by CLAUDE.md; tests: 1 (test/reading-budget.test.mjs)* |
| `reviews/plot-2.0/KINGMAKER.md` | **reference** | 1 · 25 Nov | the Kingmaker study (C37). *no code in the repository reads it* |
| `reviews/plot-2.0/MACHINES-CARDS.md` | **live** | 1 · 24 Nov | the machines' cards in Foundry (24 Nov). *no code in the repository reads it* |
| `reviews/plot-2.0/MITFLIT-ANCESTRY.md` | **live** | 1 · 25 Nov | the mitflit as a people a player can choose (25 Nov). *no code in the repository reads it* |
| `reviews/plot-2.0/PAIZO-CONTENT-COMPLETE.md` | **live** | 1 · 25 Nov | the checklist for every scene (C61). *no code in the repository reads it* |
| `reviews/plot-2.0/PEOPLE-NUMBERS.md` | **live** | 1 · 25 Nov | people's numbers, as ruled (25 Nov). *no code in the repository reads it* |
| `reviews/plot-2.0/PROJECT-BOSS.md` | **old** | 1 · 24 Nov | a proposal for a Claude Project above the team, declined: 'Let's continue as we are' (24 Nov, her taste file). *no code in the repository reads it* |
| `reviews/plot-2.0/QUARTERMASTER.md` | **live** | 1 · 25 Nov | the Quartermaster's plan. *no code in the repository reads it* |
| `reviews/plot-2.0/Read the plot.cmd` | **live** | 1 · 22 Nov (checkpoint only); disk 21 Nov | opens the reader. *no code in the repository reads it* |
| `reviews/plot-2.0/READ-ALOUD.md` | **live** | 1 · 25 Nov | everything read aloud (the Book Agent's). *read by reviews/plot-2.0/tools/edition/c94-read-aloud.mjs; tests: reached by the plot tools' own tests* |
| `reviews/plot-2.0/README.md` | **live** | 1 · 25 Nov | the folder's index. *no code in the repository reads it* |
| `reviews/plot-2.0/RECOMMENDATIONS.md` | **unsure** | 1 · 23 Nov | what no single scene carries (23 Nov); nothing names it. *no code in the repository reads it* |
| `reviews/plot-2.0/REWRITE.md` | **live** | 1 · 25 Nov | the end-to-end rewrite of DEPTH.md (25 Nov). *no code in the repository reads it* |
| `reviews/plot-2.0/RIFTS.md` | **live** | 1 · 25 Nov | the founders' secret work (25 Nov). *no code in the repository reads it* |
| `reviews/plot-2.0/SCENE-MECHANICS.md` | **live** | 1 · 25 Nov | how a scene's mechanics are written and shown in the reader. *named by design/npc-agent.md* |
| `reviews/plot-2.0/SF2E-ADVENTURE-COMPARISON.md` | **reference** | 1 · 22 Nov (checkpoint only) | Murder in Metal City, and how Paizo builds an SF2E adventure. *no code in the repository reads it* |
| `reviews/plot-2.0/TEAM.md` | **live** | 1 · 25 Nov | how the agents work together. *named by .claude/rules/map.md, CLAUDE.md* |

### In `harvest/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `harvest/chat-*.json (20 files)` | **old** | 19 · 22 Nov (checkpoint only); disk 1 Nov | twenty days of Foundry chat from the old plot's tests (17 Sep to 25 Oct); read only by review-harvest.mjs and harvest-report.mjs, which nothing runs but their own tests. *no code in the repository reads it* |
| `harvest/admin-snapshot-20261001T004020274Z.json` | **old** | 1 · 22 Nov (checkpoint only); disk 1 Nov | an admin-panel snapshot of the old world (1 Oct); nothing reads this copy. *no code in the repository reads it* |
| `harvest/haunt-attitudes.json` | **old** | 1 · 22 Nov (checkpoint only); disk 1 Nov | the old haunts' attitudes (D154 step 2 retired those haunts); nothing reads this copy. *no code in the repository reads it* |
| `harvest/inference` | **old** | 0 · untracked | review-harvest.mjs's output (gitignored); nothing runs it. *no code in the repository reads it* |
| `harvest/location-draw-session.json` | **old** | 1 · 22 Nov (checkpoint only); disk 1 Nov | the Location Editor's draft session as it stood on the old world; nothing reads this copy. *no code in the repository reads it* |
| `harvest/notebook.json` | **old** | 1 · 22 Nov (checkpoint only); disk 1 Nov | the party notebook as the old world held it; nothing reads this copy. *no code in the repository reads it* |
| `harvest/README.md` | **old** | 1 · 25 Nov | describes the harvest pull (tools/module-sync/sync-harvest.mjs), which only the retired debrief runs now (tools/debrief/debrief.mjs). *no code in the repository reads it* |
| `harvest/stage-art-p1b686fde87aa.webp` | **old** | 1 · 22 Nov (checkpoint only); disk 1 Nov | one stage picture pulled from the old world; nothing reads this copy. *no code in the repository reads it* |
| `harvest/stage-places.json` | **old** | 1 · 22 Nov (checkpoint only); disk 1 Nov | her stage places on the old world; tools/stage-places/pull.mjs pulls live ones, nothing reads this copy. *no code in the repository reads it* |
| `harvest/test-reports` | **old** | 0 · untracked | sync test reports (gitignored), regenerated diagnostics. *no code in the repository reads it* |

### In `canon/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `canon/core-ages.json` | **old** | 1 · 22 Nov (checkpoint only); disk 13 Nov | the old Core's ages; read by tools/story/core.mjs and the timeline. *read by tools/story/core.mjs, tools/timeline/ops.mjs; tests: reached by test/story/core.test.mjs* |
| `canon/core.md` | **old** | 1 · 22 Nov (checkpoint only); disk 13 Nov | the old Core (D116): 'The old Core is not consulted for Plot 2.0' (PROTOCOL section 2); read by tools/story/core.mjs (the auto-sync's story build) and tools/plot2. *read by tools/story/core.mjs, tools/timeline/page/core.js; tests: 2 (test/plot2-pack.test.mjs, test/story/core.test.mjs); old readers: 1* |
| `canon/loose.json` | **old** | 1 · 25 Nov | the canon era's judge of loose files (D100); read by tools/story/sweep.mjs, which the auto-sync's story build runs. *read by tools/story/sweep.mjs; tests: 1 (test/story/sweep.test.mjs)* |
| `canon/README.md` | **old** | 1 · 22 Nov; disk 1 Nov | canon's filing rules (D070); the story hook still reads it, and still tells writers that story belongs in canon/. *read by tools/story/pre-edit.mjs; tests: 1 (test/canon.test.mjs); old readers: 1* |
| `canon/reread.md` | **old** | 1 · 25 Oct | the canon era's scene re-read (R1 to R42); read by the QC bot and Launch Control; three memory notes in the current list still cite its rules by number (feedback_plain_scene_descriptions R29, feedback_scene_levers R32 to R37, feedback_forces_react R40 to R42). *read by claude-mods/launch-control/hooks/prompts.ts, tools/launch-control/sources/canon.mjs, tools/qc-bot/apply.mjs; tests: 3 (claude-mods/launch-control/tests/pure.test.ts, test/qc-bot/apply.test.mjs)* |

### In `quarantine/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `quarantine/CLAUDE-2026-11-22.md` | **old** | 1 · 23 Nov; disk 24 Nov | the pre-2.0 CLAUDE.md, word for word; CLAUDE.md points at it for how old tools work. *named by CLAUDE.md* |
| `quarantine/README.md` | **old** | 1 · 23 Nov | the quarantine's index; the attic's index can grow from it. *no code in the repository reads it* |

### In `ideas/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `ideas/README.md` | **old** | 1 · 23 Aug; disk 22 Aug | as ideas/. *old readers: 1* |

### In `.claude/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `.claude/launch.json` | **live** | 1 · 22 Nov | the dev servers. Stale entries inside: 'foundry' and 'foundry-blank-inheritance' use a data path under another Windows user (C:/Users/HiveDisco) that this machine has not got; the three 'plot-timeline' servers run the canon-era timeline; 'ui-prototypes' serves September's UI prototypes. *named by CLAUDE.md, design/location-editor.md; tests: 2 (test/module-sync/live-probe.test.mjs, test/playtest/kit.test.mjs); old readers: 2* |
| `.claude/scheduled_tasks.lock` | **live** | 0 · untracked | Claude Code's runtime lock (gitignored). *no code in the repository reads it* |
| `.claude/settings.json` | **live** | 1 · 23 Nov | the hooks (session start, pre-edit) and the bd actor. *read by tools/playtest/commands/preflight.mjs; tests: 2 (test/beads-board.test.mjs, test/story/pre-edit.test.mjs)* |
| `.claude/settings.local.json` | **live** | 0 · untracked | personal, gitignored: registers the claude-mods marketplace (no plugin is enabled in it). *no code in the repository reads it* |

### In `.beads/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `.beads/.gitignore` | **live** | 1 · 18 Oct | bd's own. *no code in the repository reads it* |
| `.beads/.local_version` | **live** | 0 · untracked | bd's runtime file. *no code in the repository reads it* |
| `.beads/backup` | **live** | 0 · untracked | bd's local backup (gitignored). *no code in the repository reads it* |
| `.beads/backup.lock` | **live** | 0 · untracked | bd's runtime file. *no code in the repository reads it* |
| `.beads/config.yaml` | **live** | 1 · 18 Oct | bd's own. *no code in the repository reads it* |
| `.beads/embeddeddolt` | **live** | 0 · untracked | the board's database (gitignored). *no code in the repository reads it* |
| `.beads/embeddeddolt.gate.lock` | **live** | 0 · untracked | bd's runtime file. *no code in the repository reads it* |
| `.beads/last-touched` | **live** | 0 · untracked | bd's runtime file. *no code in the repository reads it* |
| `.beads/metadata.json` | **live** | 1 · 18 Oct | bd's own. *no code in the repository reads it* |
| `.beads/README.md` | **live** | 1 · 18 Oct | bd's own. *no code in the repository reads it* |

### In `data/campaign/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `data/campaign/actor-notes.json` | **live** | 1 · 25 Nov; disk 24 Nov | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/story/lib.mjs, tools/timeline/serve.mjs; tests: 2 (test/story/actor-notes.test.mjs, test/tier3-actor-notes-contract.test.mjs); old readers: 1; decisions: quarantine/README.md (D154 step 2)* |
| `data/campaign/ancestry-catalogue.json` | **live** | 1 · 26 Sep | the module's campaign data, shipped whole; five files in it no module code reads (below). *tests: 2 (test/playtest/kit.test.mjs, test/tier1-induction-ancestry.test.mjs); old readers: 3* |
| `data/campaign/art-status.md` | **old** | 1 · 4 Oct | an art status note (4 Oct); nothing reads it, though the data channel ships it. *tests: reached by test/tier4-mocked-adapter.test.mjs; old readers: 1* |
| `data/campaign/asset-registry.json` | **live** | 1 · 25 Nov; disk 24 Nov | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/audio-pipeline/core/library-build.mjs, tools/handouts/build_paper_assets.py, tools/npc-gaps/generate.mjs (+5); tests: 6 (test/module-sync/autosync-plan.test.mjs, test/stage-cue-bells.test.mjs); old readers: 4* |
| `data/campaign/attitude-requests.json` | **live** | 1 · 22 Nov (checkpoint only) | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/attitudes/attitudes.mjs; tests: 1 (test/attitudes.test.mjs)* |
| `data/campaign/backdrops.json` | **live** | 1 · 22 Nov (checkpoint only); disk 1 Nov | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/stage-scenes/stage_backdrops.py; tests: 1 (test/improv-kit.test.mjs)* |
| `data/campaign/background-catalogue.json` | **live** | 1 · 14 Oct; disk 6 Oct | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/character-builder/extract-rule-choices.mjs; tests: 4 (test/kurose-backgrounds.test.mjs, test/playtest/kit.test.mjs); old readers: 1* |
| `data/campaign/class-catalogue.json` | **live** | 1 · 14 Oct; disk 6 Oct | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/character-builder/extract-rule-choices.mjs; tests: 3 (test/playtest/kit.test.mjs, test/tier1-induction-class.test.mjs); old readers: 1* |
| `data/campaign/codex.json` | **live** | 1 · 23 Nov | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/module-sync/live-probe.mjs, tools/module-sync/old-plot-check.mjs, tools/story/codex.mjs (+2); tests: 2 (test/tier1-codex.test.mjs, test/timeline/person-file.test.mjs); old readers: 3* |
| `data/campaign/config.json` | **live** | 1 · 26 Sep; disk 25 Sep | the module's campaign data, shipped whole; five files in it no module code reads (below). *tests: reached by test/tier4-mocked-adapter.test.mjs; old readers: 4* |
| `data/campaign/equipment-catalogue.json` | **live** | 1 · 26 Sep; disk 20 Sep | the module's campaign data, shipped whole; five files in it no module code reads (below). *tests: reached by test/tier4-mocked-adapter.test.mjs* |
| `data/campaign/gm-notes.json` | **old** | 1 · 26 Sep; disk 24 Sep | GM notes of the old world (26 Sep); no code, tool or test names it, though it is shipped. *tests: reached by test/tier4-mocked-adapter.test.mjs* |
| `data/campaign/induction-intake-prompts.json` | **live** | 1 · 3 Oct; disk 30 Sep | the module's campaign data, shipped whole; five files in it no module code reads (below). *tests: 3 (test/tier1-induction-bio.test.mjs, test/tier1-induction-intake.test.mjs)* |
| `data/campaign/lore-instructions.json` | **live** | 1 · 13 Sep; disk 16 Sep | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/location-sync/core/lore_library.py; tests: reached by test/tier4-mocked-adapter.test.mjs* |
| `data/campaign/lore-library.json` | **old** | 1 · 14 Oct; disk 7 Oct | the canon-era lore library (14 Oct); no module code reads it; one tool and two tests do. *read by tools/location-sync/core/lore_library.py; tests: reached by test/tier4-mocked-adapter.test.mjs; old readers: 1* |
| `data/campaign/naming-placeholders.json` | **unsure** | 1 · 26 Sep; disk 19 Sep | naming placeholders (26 Sep); no module code reads it, two tools name it. *tests: reached by test/tier4-mocked-adapter.test.mjs* |
| `data/campaign/npc-archetypes.json` | **live** | 1 · 22 Nov | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/npc-agent/agent.mjs, tools/npc-agent/compendium.mjs, tools/npc-generator/apply.mjs; tests: 2 (test/improv-kit.test.mjs, test/qc-bot/docs.test.mjs)* |
| `data/campaign/npc-roster.json` | **live** | 1 · 25 Nov | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/npc-agent/honesty.mjs, tools/npc-generator/apply.mjs, tools/qc-bot/apply.mjs (+1); tests: 4 (test/npc-person-reskin.test.mjs, test/qc-bot/apply.test.mjs); old readers: 3; decisions: quarantine/README.md (D154 step 2)* |
| `data/campaign/open-decisions.json` | **live** | 1 · 22 Nov; disk 1 Nov | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/story/lib.mjs, tools/timeline/serve.mjs; tests: 1 (test/canon.test.mjs); old readers: 1* |
| `data/campaign/open-questions.json` | **live** | 1 · 22 Nov; disk 31 Oct | the module's campaign data, shipped whole; five files in it no module code reads (below). *named by .claude/commands/register-location.md; tests: 1 (test/canon.test.mjs); old readers: 12* |
| `data/campaign/overview.json` | **live** | 1 · 30 Sep; disk 27 Sep | the module's campaign data, shipped whole; five files in it no module code reads (below). *tests: reached by test/tier4-mocked-adapter.test.mjs* |
| `data/campaign/scene-edits.json` | **live** | 1 · 30 Sep; disk 27 Sep | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/launch-control/sources/safety.mjs, tools/scene-edits/edits.mjs, tools/scene-edits/store.mjs; tests: 4 (test/module-sync/deploy.test.mjs, test/qc-bot/docs.test.mjs)* |
| `data/campaign/scene-set.json` | **live** | 1 · 24 Nov | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/book/build.mjs, tools/location-sync/siting.mjs, tools/location-sync/waiting.mjs (+6); tests: 12 (test/book/backdrop.test.mjs, test/location-sync/siting.test.mjs); old readers: 10; decisions: quarantine/README.md (D154 step 2)* |
| `data/campaign/signoff-checklist.json` | **old** | 1 · 14 Oct; disk 7 Oct | the retired Sign-Off's checklist (quarantine/README: /signoff retired); read by tools/scene-signoff. *tests: 2 (test/qc-bot/docs.test.mjs, test/tier1-signoff.test.mjs)* |
| `data/campaign/stage-demo.json` | **live** | 1 · 25 Nov | the module's campaign data, shipped whole; five files in it no module code reads (below). *tests: reached by test/tier4-mocked-adapter.test.mjs; old readers: 1* |
| `data/campaign/told-facts.json` | **live** | 1 · 23 Nov | the module's campaign data, shipped whole; five files in it no module code reads (below). *read by tools/story/lib.mjs, tools/timeline/serve.mjs; tests: 2 (test/qc-bot/apply.test.mjs, test/tier1-table-knows.test.mjs); old readers: 1* |

### In `module/blank-inheritance/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `module/blank-inheritance/.gitattributes` | **live** | 1 · 5 Sep; disk 4 Sep | the adventure module; every script is reached from module.json or a live tool. *no code in the repository reads it* |
| `module/blank-inheritance/module.json` | **live** | 1 · 25 Oct | the adventure module; every script is reached from module.json or a live tool. *read by tools/module-sync/live-probe.mjs; tests: 4 (test/module-sync/deploy.test.mjs, test/qc-bot/apply.test.mjs); old readers: 1* |
| `module/blank-inheritance/README.md` | **live** | 1 · 14 Oct; disk 7 Oct | the adventure module; every script is reached from module.json or a live tool. *no code in the repository reads it* |

### In `module/stagecraft/`

| Path | Class | Files · last change | Why, and the evidence |
|---|---|---|---|
| `module/stagecraft/API.md` | **live** | 1 · 25 Nov; disk 24 Nov | the Stagecraft module; Foundry loads dist/stagecraft.js. *named by design/stagecraft/module.md* |
| `module/stagecraft/api.schema.json` | **live** | 1 · 25 Nov; disk 24 Nov | the Stagecraft module; Foundry loads dist/stagecraft.js. *no code in the repository reads it* |
| `module/stagecraft/CHANGELOG.md` | **live** | 1 · 25 Nov; disk 24 Nov | the Stagecraft module; Foundry loads dist/stagecraft.js. *no code in the repository reads it* |
| `module/stagecraft/LICENSE` | **live** | 1 · 3 Oct; disk 1 Oct | the Stagecraft module; Foundry loads dist/stagecraft.js. *tests: 1 (test/module-sync/deploy.test.mjs)* |
| `module/stagecraft/module.json` | **live** | 1 · 25 Nov; disk 24 Nov | the Stagecraft module; Foundry loads dist/stagecraft.js. *named by design/stagecraft/module.md; tests: 1 (test/module-sync/deploy.test.mjs)* |
| `module/stagecraft/package-lock.json` | **live** | 1 · 3 Oct; disk 1 Oct | the Stagecraft module; Foundry loads dist/stagecraft.js. *no code in the repository reads it* |
| `module/stagecraft/package.json` | **live** | 1 · 25 Nov; disk 24 Nov | the Stagecraft module; Foundry loads dist/stagecraft.js. *read by reviews/scene-geometry/proofs/b1c1e1-cold-open-first-light/proof.mjs, tools/atlas/foundry-dots-check.mjs, tools/attitudes/foundry-check.mjs (+32); tests: reached by test/tier1-writer-audit.test.mjs; old readers: 3* |
| `module/stagecraft/README.md` | **live** | 1 · 22 Nov; disk 21 Nov | the Stagecraft module; Foundry loads dist/stagecraft.js. *named by design/stagecraft/README.md* |

### In `test/`

281 loose test files: 275 live, 0 unsure, 6 old. The ones not live:

| Test | Class | Last change | What it tests |
|---|---|---|---|
| `test/canon.test.mjs` | **old** | 23 Nov | tests canon |
| `test/casebook-generated.test.mjs` | **old** | 23 Nov | tests tools/casebook |
| `test/casebook-part-zero.test.mjs` | **old** | 23 Nov | tests tools/casebook |
| `test/debrief.test.mjs` | **old** | 22 Nov | tests tools/debrief |
| `test/npc-gaps.test.mjs` | **old** | 23 Nov | tests tools/npc-gaps |
| `test/plot2-pack.test.mjs` | **old** | 22 Nov | tests tools/plot2 |

## 4. Gitignored bulk, one line each

- `artwork/`: her raw art intake (in-tray, character portraits); read by the art tools, the asset registry, the deploy's art step; never committed (.gitignore). Stays put.
- `audio/`: the raw audio library; read by the audio pipeline and data/audio; never committed. Stays put.
- `third-party/`: other people's licensed source material, ledgered in CREDITS.md; read by the manga, opening and title tools. Stays put.
- `foundryvtt/`: Foundry's own source tree, readable reference and the local servers' program (launch.json). Stays put.
- `gamesystems/`: the sf2e system's source and packs, the rules' source of truth (CLAUDE.md: look rules up). Stays put.
- `node_modules/`: npm's packages (ajv). Stays put.
- `reference/`: the SF2E SRD mirror and the rules tables (reference/README.md). Stays put.
- `old server data/`: the old Foundry worlds, mostly Paizo's Abomination Vaults (.gitignore); .ignore skips it; card bi-a67.81 closed. Not this campaign's material: old, and outside git, so the attic cannot hold it; leave it or move it by hand.

Other gitignored working files are tools' caches, renders and runtime state (the city map's cache, the playtest rig's Foundry data, the auto-sync's state, the reader's cache, `__pycache__`), each listed in `.gitignore` with its reason. They belong to live tools and stay with them; the four scratch files at the root and `reviews/episode-c1e1--the-road-in.html` are the only gitignored files judged old (section 3).

## 5. Every path that names `reviews/plot-2.0`, for step 2

161 files name the folder: 86 elsewhere in the repository, 32 inside it, and 43 outside the repository (memory, her taste files). Two more name it without the word in a searchable file: `.gitignore` line 240 (`reviews/plot-2.0/ledger/warning-counts.json`) and `.ignore` line 9 (`/reviews/plot-2.0/archive/`). Lines in all: 363.

**What breaks if nothing else changes:** the lines marked **code** or **path** below (14 files outside the folder, and the `.gitignore` and `.ignore` lines), and the 6 scripts inside it that climb out (listed after). Everything else is prose, comments and notes, which only go stale; the memory notes' paths are prose, but writers follow them, so they change in the same step.

**Configuration and the test runner** (6 files)

- `.claude/launch.json`: **path** (breaks) 123
- `.claude/rules/art.md`: prose 3, 4, 12, 20, 21, 74
- `.claude/rules/map.md`: prose 3, 4, 5, 14, 18
- `.claude/rules/scene-geometry.md`: prose 12
- `CLAUDE.md`: prose 13, 15, 16, 17, 27, 77, 88
- `test/support/run-tests.mjs`: **code** (breaks) 42; comment 18

**Code (tools and the module)** (13 files)

- `module/blank-inheritance/scripts/core/generators/background.mjs`: comment 2
- `tools/art-grade/README.md`: prose 3
- `tools/audio-sketches/quack-song.mjs`: **code** (breaks) 134
- `tools/book/aloud.mjs`: comment 3
- `tools/book/build.mjs`: comment 14
- `tools/map-finder/places.mjs`: comment 128
- `tools/module-sync/person-art.mjs`: **code** (breaks) 22
- `tools/npc-agent/honesty.mjs`: **code** (breaks) 17; comment 8
- `tools/opening-v2/README.md`: prose 69
- `tools/opening-v2/shots.py`: **code** (breaks) 36
- `tools/playtest/checks/scene-retry-check.mjs`: comment 12
- `tools/plot2/build-pack.mjs`: **code** (breaks) 147; comment 5
- `tools/story/places.mjs`: **code** (breaks) 48; comment 45

**Tests** (10 files)

- `test/book/aloud.test.mjs`: comment 1
- `test/book/rig-only.test.mjs`: comment 1
- `test/kurose-backgrounds.test.mjs`: **code** (breaks) 35; comment 2
- `test/module-sync/deploy.test.mjs`: **code** (breaks) 610
- `test/reading-budget.test.mjs`: **code** (breaks) 35
- `test/stagecraft-bridge.test.mjs`: comment 320
- `test/story/old-stores.test.mjs`: **code** (breaks) 95, 97
- `test/tier1-land-grid.test.mjs`: comment 95
- `test/tier1-run-tests.test.mjs`: **code** (breaks) 44, 45, 49, 50, 71, 72, 73; comment 43
- `test/tier1-travel-router.test.mjs`: comment 177

**Data (provenance notes and picture paths)** (43 files)

- `data/audio/review.json`: note 36
- `data/backgrounds/back-street-showman.json`: note 21
- `data/backgrounds/behind-the-curtain.json`: note 21
- `data/backgrounds/constables-child.json`: note 21
- `data/backgrounds/fish-market-family.json`: note 21
- `data/backgrounds/hiring-hall-runner.json`: note 21
- `data/backgrounds/night-ward-orderly.json`: note 21
- `data/backgrounds/saucer-family.json`: note 21
- `data/backgrounds/temple-hill-child.json`: note 21
- `data/backgrounds/tram-family.json`: note 21
- `data/backgrounds/tug-yard-hand.json`: note 21
- `data/campaign/asset-registry.json`: **path** (breaks) 1792, 1805, 1818, 1831, 1844, 1857, 1982, 1995, 2008, 2021 and 9 more; note 819, 1647, 1799, 1812, 1878, 1892, 1906, 1920, 1934, 1948 and 30 more
- `data/campaign/npc-roster.json`: note 398
- `data/locations/the-counting-house.json`: note 11, 87
- `data/locations/the-day-board.json`: note 11, 88
- `data/locations/the-harbour-kinema.json`: note 11, 151
- `data/locations/the-old-dye-house.json`: note 11, 95
- `data/locations/the-temple-line-terminus.json`: note 11, 87
- `data/locations/the-tortoise-bath.json`: note 11, 87
- `data/locations/the-waterfront-post-office.json`: note 11, 87
- `data/npcs/banba.json`: note 14
- `data/npcs/brack.json`: note 14
- `data/npcs/bragga.json`: note 14
- `data/npcs/brother-nine.json`: note 14
- `data/npcs/chalk.json`: note 14
- `data/npcs/evangeline.json`: note 14
- `data/npcs/hori.json`: note 14
- `data/npcs/ibuki.json`: note 14
- `data/npcs/manako.json`: note 14
- `data/npcs/marit.json`: note 14
- `data/npcs/mayor.json`: note 14
- `data/npcs/mitsu.json`: note 14
- `data/npcs/mordant.json`: note 14
- `data/npcs/pell.json`: note 14
- `data/npcs/ren.json`: note 14
- `data/npcs/saba.json`: note 14
- `data/npcs/seasick-knight.json`: note 14
- `data/npcs/takamine.json`: note 14
- `data/npcs/tanuma.json`: note 14
- `data/npcs/vetch.json`: note 14
- `data/npcs/wren.json`: note 14
- `data/schema/background.schema.json`: note 5
- `data/schema/scene-set.schema.json`: note 177

**Documents** (14 files)

- `CREDITS.md`: prose 140
- `canon/decisions/D122.md`: prose 2, 38
- `canon/sources/S002.md`: prose 575, 585
- `design/gm-book.md`: prose 392
- `design/map-finder.md`: prose 61
- `design/npc-agent.md`: prose 109, 126, 197, 256, 282, 289
- `design/stagecraft/ledger.md`: prose 382
- `design/stagecraft/scene-geometry.md`: prose 99
- `design/testing-strategy.md`: prose 184
- `quarantine/README.md`: prose 6
- `reviews/depth-sweep-2.md`: prose 15, 18
- `reviews/depth-sweep-2026-11-25.md`: prose 9, 26
- `reviews/depth-sweep-3-documents.md`: prose 20, 22
- `reviews/stagecraft/minds-eye-plan.md`: prose 3

**Inside the folder** (32 files). Most are comments that give the command to run a test (`// node --test reviews/plot-2.0/tools/x.test.mjs`), and prose; they move with the folder and only their wording changes. What breaks is code that climbs out of the folder, since `reviews/plot-2.0` is two levels deep and `story/` would be one:

- `reviews/plot-2.0/tools/places.mjs`: imports `../../../module/blank-inheritance/scripts/core/buildings-index.mjs` (line 20) and sets `REPO = path.resolve(dirname, '..', '..', '..')` (line 24)
- `reviews/plot-2.0/tools/old-table/dump.mjs`: imports `../../../../tools/pack-extractor/read-pack.mjs` (line 8)
- `reviews/plot-2.0/tools/quotes.mjs`: reaches canon/sources/S002.md by `path.resolve(ROOT, '..', '..', 'canon', ...)` (line 24)
- `reviews/plot-2.0/tools/reader/server.mjs`: `const repo = path.resolve(root, '..', '..')` (line 27)
- `reviews/plot-2.0/tools/card.test.mjs`: the reference tables and the SRD by `path.resolve(ROOT, '..', '..', 'reference', ...)` (lines 15, 16, 298)
- `reviews/plot-2.0/tools/frame-scale.test.mjs`: the creature-building bands by `path.resolve(ROOT, '..', '..', 'tools', ...)` (line 16)
- `reviews/plot-2.0/tools/edition/rewrite-part11-finds.mjs, rewrite-part12-fixes.mjs`: import by an absolute `file:///` URL into the folder (one-off edition scripts, already run)

Everything else in the folder finds its place from its own location (`lib.mjs`'s `ROOT` is the folder; `Read the plot.cmd` uses `%~dp0`), so it moves unchanged.

**Outside the repository** (43 files)

- `~memory/audio-technician.md`: lines 13, 22
- `~memory/bd-notes-replace.md`: line 20
- `~memory/book-agent.md`: lines 3, 14, 15, 55, 89, 107, 111
- `~memory/boss-agent-log.md`: lines 14, 15, 48, 57, 72, 94, 103, 109, 116, 119, 192, 225 and 4 more
- `~memory/boss-agent.md`: lines 32, 51
- `~memory/combat-map-agent.md`: lines 16, 22, 25, 27, 49
- `~memory/feedback_agents_one_at_a_time.md`: line 33
- `~memory/feedback_read_canon_ideas_first.md`: line 12
- `~memory/frame-scale-study.md`: lines 3, 24, 73, 75
- `~memory/full-suite-command.md`: line 15
- `~memory/ingram-rants.md`: line 30
- `~memory/linked-story-web.md`: line 44
- `~memory/map-agent.md`: line 13
- `~memory/MEMORY.md`: lines 4, 7, 8, 48, 64
- `~memory/name-search-no-ignore.md`: line 17
- `~memory/npc-agent.md`: line 39
- `~memory/old/art-facelift-ova.md`: lines 15, 16, 18, 21, 22, 43, 117
- `~memory/old/map-agent.md`: lines 13, 15
- `~memory/old/scene-geometry-process.md`: line 14
- `~memory/paizo-rules-agent.md`: lines 25, 29, 42, 70, 78, 96, 98
- `~memory/patching-files-in-this-shell.md`: line 15
- `~memory/plot-2-gm-core-study.md`: lines 3, 11
- `~memory/plot-2-house-style.md`: lines 3, 11, 16
- `~memory/plot-2-kingmaker-yardstick.md`: lines 3, 13
- `~memory/plot-2-paizo-pass.md`: lines 3, 11
- `~memory/plot-2-project.md`: lines 3, 11, 29
- `~memory/plot-2-protocol.md`: lines 3, 11, 19
- `~memory/plot-2-reader.md`: lines 11, 24, 28
- `~memory/plot-2-shared-ledger.md`: line 11
- `~memory/plot-agent.md`: lines 12, 28, 61, 63, 67
- `~memory/qa-agent.md`: lines 3, 20, 21, 25, 140, 142
- `~memory/quartermaster-agent.md`: lines 3, 15, 57, 58
- `~memory/read-the-whole-person.md`: line 13
- `~memory/scene-stagecraft-agent.md`: lines 31, 36, 41, 75
- `~memory/story-filing-rules.md`: line 19
- `~memory/the-core.md`: line 18
- `~memory/video-director.md`: line 13
- `~rants/taste/Blank Inheritance.md`: line 3
- `~rants/taste/old/Blank Inheritance.before-compression-2-2026-11-25.md`: line 3
- `~rants/taste/old/Blank Inheritance.before-compression-2026-11-25.md`: line 3
- `~rants/taste/old/compression-check-dates.mjs`: line 11
- `~rants/taste/old/compression-check-quotes.mjs`: lines 10, 18
- `~rants/taste/old/compression-map-2026-11-25.md`: line 21

## 6. What still reads the old: cut these before the attic

### The deploy and the session start

Cut these before anything in `canon/`, `tools/story/` or the quarantine moves.

| Where | What it does with the old | What step 3 needs |
|---|---|---|
| `tools/module-sync/autosync-plan.mjs:91`, `autosync.mjs:298` | Any `.json` or `.md` change under `canon/` makes a "canon" deploy, which first runs `tools/story/story.mjs build` (canon into data). A failure is logged and the deploy goes on. | Settle what the GM Book's pages need from that build (tools/book builds them), then drop the step or point it at their new home. |
| `tools/module-sync/deploy.mjs:75` | Imports `checkTimelineReversions` from `tools/story/guard.mjs`, so her edits on the canon timeline come home first. | Drop it with the timeline. |
| `tools/module-sync/deploy.mjs`, `old-plot-check.mjs` | Read `quarantine/` to refuse quarantined copies (the outside tool that moved files back, 24 Nov). | Keep the guard; point it at the attic. |
| `tools/scene-edits/edits.mjs:37, 120` (a session-start hook; `npm run edits`) | Imports `build` and `loadModel` from `tools/story/lib.mjs`, and rebuilds canon into data after merging her edits. | Cut the canon rebuild; her Book edits already go through `tools/book/edits.mjs`. |
| `tools/beads/board-line.mjs:11-12` (a session-start hook) | Imports `loadModel` and `factIndex` from `tools/story/lib.mjs`, and `mergedInto` from `merges.mjs`. | Cut, or give the board line its own reader. |
| `tools/story/lib.mjs` | Reads `canon/decisions`, `canon/plan`, `canon/threads`, `quarantine/old-plot/canon/scenes` and `quarantine/old-plot/data/scene-briefs`. | Leaves when its importers are cut. |
| `tools/story/pre-edit.mjs` (the edit hook, on every Edit and Write) | Reads `canon/README.md`, `canon/ideas`, `canon/plan` and canon's merges. Keeps `quarantine/` read-only. Its memory guard says that story belongs in `canon/` (line 84). | Rewrite for 2.0: keep the attic read-only, and point story at DEPTH.md. |

### Tools that read or write the old

| Where | What it does | What step 3 needs |
|---|---|---|
| `tools/map-finder/places.mjs:119-130` | Writes a canon place file (`canon/world/<id>.md`) by default, and reads `canon/world`. | Make `--no-canon` the only way: 2.0's places live in `ledger/places.md` and `data/locations/`. |
| `tools/atlas/load.mjs:17-19, 78` | `canonPlaceIds` reads `canon/world`. | Read 2.0's places. |
| `tools/episode-confidence/gate.mjs:37` | Runs `tools/story/story.mjs check`, and imports `tools/scene-audit/audit.mjs` (canon era). | Drop the story check; settle the scene audit. |
| `tools/book/build.mjs:99-121`, `edits.mjs:216-218` | Check and write the Book's seal through `tools/scene-signoff/seal.mjs`. The seal is live (D183 kept it). | Move `seal.mjs`, and what it needs, out of the Sign-Off before the rest of the Sign-Off goes. |
| `reviews/plot-2.0/tools/quotes.mjs:24`, `tools/story/rants.mjs` | Read her words in `canon/sources/S002.md`. | Give `canon/sources/` a home first (beside the plot), then update both, and the exception in `.ignore`. |
| `reviews/plot-2.0/tools/checks.mjs`, `ripple.mjs`, `tools/book/*` | Read `canon/book/`, the GM Book's 2.0 pages. | Give `canon/book/` a home first, then update `tools/book`, the plot's tools, `.ignore` and CLAUDE.md. |
| `tools/launch-control/`, `claude-mods/launch-control/` | Read `canon/ideas`, `questions`, `plan`, `world` and `reread.md`. | Go with Launch Control, or are rebuilt on 2.0. |
| `tools/qc-bot`, `casebook`, `timeline`, `plot2`, `debrief` | Canon-era tools that read canon. | Go to the attic with it (section 7). |
| `module/blank-inheritance/scripts/core/timeline-when.mjs:31` | Shipped module code whose default chapters come from `canon/plan/books.md`, by its comment. | Check what it uses at run time before `canon/` moves. |

### Instructions that send writers to the old

- `.claude/commands/register-location.md:19-48` tells the writer to read `canon/scenes/` (now in quarantine) and
  `canon/plan/`, to write `canon/world/<id>.md`, and to record a canon decision `D0nn`.
- `.claude/commands/find-place.md:16, 36, 40` reads canon place files, writes `canon/world/<id>.md`, and files the
  place's story "with `/lore`", a retired command.
- The story hook's memory guard (above).
- Three memory notes in the current list (`feedback_plain_scene_descriptions`, `feedback_scene_levers`,
  `feedback_forces_react`) cite `canon/reread.md`'s rules by number.
- Current documents link old ones:
  - `design/playtest-process.md` links scene-audit, scene-signoff, induction, launch-checklist, scene-simulation-testing
    and the 7 October dry run;
  - `design/objectives.md` links directorate-discipline and ux-doctrine;
  - `design/scene-edits.md` links story-data-refactor and `canon/README.md`;
  - `design/gm-book.md` links the quarantine, the UI/UX review and the GM Book's old shots;
  - `README.md` links the design bible and the campaign arc.

  Update each link in the batch that moves its target.
- CLAUDE.md names `quarantine/CLAUDE-2026-11-22.md` (on purpose: search it for how a tool worked) and `canon/book/`.
  Both lines change when those move.

### Live tests that read old material

They stay live, but each needs its old part removed, or its fixture moved, when the old thing goes.

| Test | Old material it reads |
|---|---|
| `test/episode-confidence/collect.test.mjs`, `gate.test.mjs` | `canon/` (the gate's story check) |
| `test/location-sync/from-handoff.test.mjs` | `canon/`, `canon/decisions` |
| `test/map-finder.test.mjs` | `canon/world` (the default canon write) |
| `test/module-sync/autosync-plan.test.mjs` | `data/generated`, `canon/world` (the canon deploy kind) |
| `test/module-sync/deploy.test.mjs` | `quarantine/old-plot` (the guard) |
| `test/scene-edits/canon-reconciliation.test.mjs` | `canon/` (the rebuild after a merge) |
| `test/tier1-signoff.test.mjs` | `data/campaign/signoff-checklist.json` |
| `test/tier1-watcher-file.test.mjs` | an entry in `ideas/` |
| `test/tier1-writer-audit.test.mjs`, `test/tier2-authoring-lifecycle.test.mjs` | `design/scene-signoff.md` |

### Data that names old paths (notes only; nothing breaks)

Provenance notes in these files name the quarantine: `data/campaign/npc-roster.json`, `data/campaign/asset-registry.json`,
`data/audio/soundscapes/lobby.json` and `canon/book/index.json`. `data/campaign/open-questions.json` and several schemas'
descriptions name `canon/` and entries in `ideas/`. After a move these notes point at the old path. That is harmless,
but the attic's index should map each old path to its new one.

## 7. Recommended batches for the attic, smallest risk first

**How each batch goes** (D189):

- Pause the auto-sync.
- `git mv` each item into `attic/`, keeping its old path below it (`attic/canon/world/...`), so that anything found by
  its old name can be found again.
- Add each item to `attic/README.md`: what it was, why it left, and the decision or card.
- Run `npm test` and the plot check.
- Resume the auto-sync.

Add `/attic/` to `.ignore` in the first batch, and move the story hook's read-only rule from `quarantine/` to `attic/`.
Shipped data moves only in its own batch, with `npm run check:retire` after it: the world sync retires those
documents into "Old plot (retired)" and never deletes them.

Nothing in `module/` or the data channel's live folders needs to move, and nothing the deploy expects moves. The
quarantine is already an attic for the old plot: it has an index, the hook keeps it read-only, and `.ignore` skips it.
So rather than keep two attics, the quarantine joins the attic last, because the deploy's guard, two tests and the
hook name it.

### Batch 1: nothing reads them, no test, not shipped

- **The root:** `bash.exe.stackdump` and `du.exe.stackdump`. For `README.md`, write a new front page first; the old
  text goes to the attic.
- **Untracked, so git cannot hold them:** the four root scratch files (`production-preview-1200.png`,
  `region_buildings.json`, `residential_candidates.json`, `residential_picks.json`) and
  `reviews/episode-c1e1--the-road-in.html`. Deleting them is permanent, so it is her call; they can also simply stay
  where they are, ignored.
- **`docs/`:** one old simulation.
- **`design/`:** `episode-one-redesign.md`, `scene-writing-session-record.md`, `scene-audit-question-bank.md`,
  `strategy-layer.md`, `downtime-activities.md`, `node-registry.md` and `narrative-agent.md`. Code comments name some
  of them; those comments will then point into the attic.
- **`reviews/`:** `episode-c1e1--the-road-in.json`, `episode-one-prose-pass-2026-10-25.md`,
  `github-triage-2026-10.md` and `gm-book-cold-review.md`.
- **The plot's folder:** `PROJECT-BOSS.md`, a declined proposal. Move it before step 2, or during it.
- **`tools/`:** `art-review/`, `deck-keys/`, `foundry-macros/` and `ui-grime/` (14 files, no tests).
- **`harvest/`:** its old copies (`sessions/`, `chat-*.json`, the admin snapshot, `haunt-attitudes.json`,
  `location-draw-session.json`, `notebook.json`, the stage picture and `stage-places.json`) and its README. The two
  harvest tools (`review-harvest.mjs`, `harvest-report.mjs`) are named in the batch-3 question about the debrief.
- **`.beads/hooks/`:** the three `*.backup` files.

### Batch 2: old, but a current document or a test names them

These move together with the fix to whatever names them.

- **The root:** `ROADMAP.md`, together with batch 1's new README.
- **`design/`:**
  - `design-bible.md` and `campaign-arc.md`: the README links them;
  - `directorate-discipline.md`: `objectives.md` links it;
  - `induction.md`, `scene-audit.md` and `scene-simulation-testing.md`: `playtest-process.md` links them;
  - `scene-signoff.md`: two tests read it;
  - `story-data-refactor.md`: `scene-edits.md` links it;
  - `session-cycle.md` (with the debrief, batch 3) and `qc-bot.md` (with the QC bot, batch 3);
  - `playtests/2026-10-07-c1e1-dryrun/`: `playtest-process.md` and the scorecard name it.
- **`reviews/`:**
  - `ui-ux-review-2026-10-25.md`: `gm-book.md` links it;
  - `gm-book-shots/`: `tools/book/shoot.mjs` writes there, so give the shooter a new folder first.
- **`ideas/`, whole:** design documents cite its entries, and `tier1-watcher-file` reads one.

### Batch 3: old tools and their own tests

Each tool goes with its tests, its npm script and its documents.

- `tools/casting` and `test/casting/`.
- `tools/plot2` and `test/plot2-pack.test.mjs`.
- `tools/npc-gaps`, `test/npc-gaps.test.mjs` and `data/generated/npc-asset-gaps.json`.
- `tools/casebook`, `test/casebook-generated.test.mjs`, `test/casebook-part-zero.test.mjs` and
  `data/generated/casebook.md`.
- The QC bot: `tools/qc-bot`, `test/qc-bot/` (9 tests), `reviews/qc/`, `design/qc-bot.md`,
  `.claude/commands/qc-merge.md`, `reviews/README.md` (`test/qc-bot/docs.test.mjs` reads it), and the npm scripts
  `qc` and `test:qc`.
- `tools/debrief`, `test/debrief.test.mjs`, `npm run debrief` and `design/session-cycle.md`. The harvest pull (`tools/module-sync/sync-harvest.mjs`)
  is run only from the debrief, and the two harvest review tools only by their own tests, so settle all three with it.

Then run `npm run test:all` once, since the runner's file list shrinks.

### Batch 4: shipped data that nothing reads

With the auto-sync paused, move `data/antagonists/` (first run the four tests that name it), `data/factions/`,
`data/hangar/`, `data/characters/` (two READMEs), `data/campaign/gm-notes.json` and `data/campaign/art-status.md`.
The next deploy retires their documents in the world; run `npm run check:retire` after.

`signoff-checklist.json` and `lore-library.json` have readers, so they go later, with the Sign-Off and with the canon
cut.

### Batch 5: the canon cut

This batch needs code changes first, each made by the agent who owns the file (section 6).

1. Give `canon/book/` and `canon/sources/` their new homes, with step 2's `story/` or beside it, and update their
   readers.
2. Cut the deploy path (the auto-sync's story build and the deploy's guard import), the session hooks' imports of
   `lib.mjs` (scene edits and the board line), the edit hook's canon rules and wording, the Map Finder's default canon
   write, the Atlas's canon ids and the gate's story check. Move `seal.mjs` out of the Sign-Off.
3. Fix `/register-location`, `/find-place` and the three memory notes.
4. Then move the rest of `canon/`, then `tools/story/` and `tools/timeline/` (with its 9 tests, three `launch.json`
   servers and `npm run timeline`) with `design/plot-timeline.md` (the edit hook's test reads it), `tools/scene-audit/`, the rest of `tools/scene-signoff/`, and Launch Control if she
   retires it. Also take the old parts out of the 11 live tests above.
5. Last, the quarantine joins the attic. Point these at the new path: `old-plot-check.mjs`, `deploy.test.mjs`,
   `retired-scenes.test.mjs`, the story hook, `.ignore`, CLAUDE.md, HOW-WE-WRITE.md, `design/gm-book.md`,
   `data/npcs/README.md` and the two audio READMEs.

The plot's `archive/` (204 files) is old by D76. Seven live scripts in the plot's folder read it (edition scripts),
and so does one test (`ripple.test.mjs`). It can go to the attic with step 2, or move with the plot as
`story/archive/`, still skipped by `.ignore`.

### The unsure rows: what would settle each

- **Launch Control** (`claude-mods/`, `tools/launch-control/`, `harvest/launch-control/`, `design/control-panel.md`,
  10 tests). Hers to settle: retire it or rebuild it on 2.0. Today it is switched off and reads `canon/`.
- **The battle simulator** (97 files, 61 tests): dormant since 26 September. Does the machines' plan (D151,
  `FRAME-SCALE.md`) mean to use it? The Paizo Rules and Mechanics Agent or the Combat Agent can say.
- **The character builder** (8 files, 8 tests): it builds the old premise's kids and the simulator's fixtures. It
  follows the simulator, unless the Induction (Session 0) will use it.
- **`tools/story/`** (35 files, 18 tests): it goes with `canon/` in batch 5, once the live links are cut.
- **The map generator** (19 files, 5 tests): ROADMAP says it kept a narrow role. The Map Agent can say whether it
  still does.
- **Features that may come back:** the propaganda manga (`tools/manga`, `data/manga`, two design documents, 7 tests),
  the music lab (7 files), the haunts pull (`tools/haunts`, `harvest/haunts`; 2.0 has haunts again) and the Service
  Agreement page (`tools/induction-agreement`, `data/induction-agreement`). Each is hers to settle, or the owning
  agent's.
- **`tools/scene-signoff`:** split it, since `seal.mjs` is live. **`tools/scene-audit`:** follows the decision on the
  confidence gate. **`tools/scene-thumbs`:** check whether its thumbnails still ship.
- **`design/ui/`** (47 files): split it. `handout-preview.html` and `serve.py` are live; September's prototypes and
  `shots/` are old.
- **Design documents:** `launch-checklist`, `location-depth`, `location-rank`, `induction-backgrounds`,
  `map-generation`, `linked-story` and `scene-triggers-and-depth`. Also the plot's `RECOMMENDATIONS.md`,
  `data/watcher/` and `data/campaign/naming-placeholders.json`.
- **The plot's 213 edition files:** keep them with the plot as the history of each edition, or send them to the attic.

## 8. Corrections, 26 November 2026

Found while moving batches 1 and 2, when each row's names were searched again line by line. Each of these rows was
wrong, and stays where it is:

| Row | Was | Is | What uses it |
|---|---|---|---|
| `tools/deck-keys/` | old | **live** | `design/visual-identity.md:812` tells you to run `live-check.mjs`; `test/tier3-deck-keys-contract.test.mjs` and the module's CSS cite it as the real-Foundry measure |
| `tools/ui-grime/` | old | **live** | `design/visual-identity.md:798`; it is the measure behind `test/tier0-grime-budget.test.mjs`'s budgets (`--check` mode) |
| `design/narrative-agent.md` | old | **old, but with the timeline in batch 5** | its section 4 (pointing) is cited by the shipped `core/timeline-views.mjs:249` and by two live timeline tests |
| `design/strategy-layer.md` | old | **unsure** | it defines the Clearance rungs and the site classification that `test/location-sync/test_location.py:354` and the built destination cards (`design/world-map-destinations.md:98`) cite |
| `harvest/README.md` | old | **live** | `harvest/` is still the destination of live pulls: session notes, scene edits, stage places, the Book's state |
| `design/induction.md` | old | **unsure** | 2.0's `story/scenes/E0.md:85` quotes her reason from it; the induction terminal and two schemas cite it as their design |
| `design/scene-audit.md` | old | **live** | the confidence run's `tools/episode-confidence/briefs/arc-reader.md:13` tells its agent to answer its section 3; `design/playtest-process.md:188` files findings under its categories |
| `design/scene-simulation-testing.md` | old | **reference** | the playtest rig's `tools/playtest/personas/personas.json` takes its personas' behaviour from its section 3 roster |
| `design/scene-signoff.md` | old | **reference** | it defines the authoring rung and the seal that live code uses (`core/promote.mjs`, `core/episode-start.mjs`, `tools/book/build.mjs`, `tools/scene-signoff/seal.mjs`) and that five live tests cite |

Two rows that did move needed a fix first. `design/episode-one-redesign.md` and `tools/art-review/` were judged in
`canon/loose.json`, which the old story sweep's test checks; they moved in batch 2, after the sweep learned to skip
`attic/` (025cf91d) and their entries left the ledger.

**Settled in batch 6** (26 November), the rest of the unsure rows, with the evidence:

| Row | Is | Why |
|---|---|---|
| `design/ui/` | **split** | `style-prototype.html`, `console.js`, `phone.js`, `redaction-sample.js`, `build-redaction-sample.mjs` and `assets/` stay: eight tests in `test/tier3-theme-contract.test.mjs` and two in `test/tier1-redaction.test.mjs` still read them (the CSS / Style Agent's to trim). `handout-preview.html` and `serve.py` are live. `foundry-harness.html` and `shots/` went |
| `design/location-depth.md`, `location-rank.md` | **reference** | the design of `tools/location-sync/core/depth.*` and `lore_library.py`, and of their tests |
| `design/map-generation.md` | **reference** | the design the city map's code cites throughout (`tools/city-map/`, its tests) |
| `design/scene-triggers-and-depth.md` | **reference** | the authoring syntax of the shipped inline triggers and `choicePoint` (`core/inline-triggers.mjs`, `choice-prompt.mjs`, four tests) |
| `design/linked-story.md` | **batch 5** | the shipped Codex and `tools/story/` both cite it |
| `design/launch-checklist.md` | **unsure** | its items are the old campaign's, but `design/playtest-process.md:194` still files the confidence run's verdict against them |
| `data/watcher/` | **unsure** | not shipped (deliberately off the sync list); its rules (observations from the children's Recall Knowledge) may be C130's |
| `tools/scene-thumbs/` | **live** | its 49 thumbnails ship in `module/blank-inheritance/assets/scenes/thumbs/`, read by `foundry/city-layer.mjs` |
| `data/schema/creature`, `kid`, `frame` | **live** | test fixtures, the module's generators and other schemas' `$ref`s use them |

**Batch 5a** (26 November) moved `canon/`, the story store, the timeline and the Sign-Off. `design/linked-story.md` went
with them: the Codex it also describes keeps its account in `core/codex.mjs`, and its tests now run on made-up data
(`test/fixtures/codex/synthetic.mjs`). The module's 12 timeline files (`core/timeline-*.mjs`) and `story-links.mjs` and
`table-knows.mjs` are not loaded by Foundry (traced from `module.json`); they stay in the module, with their own tests,
until the Boss decides on them.

**Batch 5b** (26 November) moved `quarantine/` into the attic (`attic/quarantine/`, 660 files), with the deploy's guard
and the old-plot check aimed at it, and took the module's dead code with it, by the Boss's word: the 12 timeline files,
`story-links.mjs`, `table-knows.mjs` and `demo-party.mjs`, with their seven tests. The load graph from `module.json` is
the same 290 files before and after. `core/scene-brief.mjs` stays: it loads, through `foundry/stagecraft-bridge.mjs`.

**Batch 5c** (26 November) moved `data/campaign/told-facts.json` and its schema into the attic: every reader the
inventory found (`tools/story/lib.mjs`, `tools/timeline/serve.mjs`, two tests) had gone in batches 3 and 5a, and no
module code reads it, by name or by a path built at run time.

**Deleted for good** (26 November, at her word, bi-mc4): `attic/canon/` and `attic/quarantine/old-plot/`, 922 files, with
`git rm`; the commit before is `0a51a1e2`. The deploy's guard and the old-plot check read their hashes and ids from
`tools/module-sync/deleted-old-plot.json`. What is not plot stays in `attic/quarantine/` (87 files).
