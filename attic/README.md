# The attic

What left the house when it was reorganised in place (D189, card bi-a67.83, from 25 November 2026). Each thing sits
under its old path: `design/node-registry.md` is now `attic/design/node-registry.md`. The one exception is the old root
`README.md`, which would collide with this index; it is `attic/root/README.md`. Git keeps every move, so `git log
--follow` on the new path shows the whole history.

- **Read-only.** The edit hook refuses any Edit or Write under `attic/` except this index (b98c7790). Things come in
  or go out only by `git mv`, with a line here.
- **Never copied from.** Old material is a possible pathogen (D76). Look something up here to learn how an old tool
  worked, or why something was retired. Never take wording or story from it, and never let it correct `story/DEPTH.md`.
- **Default searches skip it** (`.ignore`). Only this index stays searchable. Use `rg --no-ignore` when you really
  need to look inside.
- **Two decision series share the letter D.** Decisions of the canon era are `canon/decisions/D001` to `D124`. 2.0's
  decisions are `story/ledger/decisions.md`, D01 onward. Canon D074 is not 2.0's D74, so cite an old one as
  "canon D074".
- **The quarantine** (`attic/quarantine/`, D154) holds the old plot itself. It joined the attic in batch 5b, below, on 26 November 2026.

## Batch 1: nothing read them (25 November 2026)

| Old path | What it was | Why it left |
|---|---|---|
| `bash.exe.stackdump` | A crash dump of Git Bash's bash.exe (3 Oct), committed by accident | Nothing read it (inventory, D189) |
| `du.exe.stackdump` | A crash dump of du.exe (26 Sep), committed by accident | Nothing read it (D189) |
| `README.md` (now `attic/root/README.md`) | The front page of the canon era: the pre-2.0 pitch, linking the design bible and the quarantined story ledger | Replaced by a front page of pointers only (D189) |
| `docs/simulations/` | A solo simulation of the old Episode One's intake medicals (9 Sep) | Old plot (D76); only an old design document named it |
| `design/scene-writing-session-record.md` | A record of the old Episodes One and Two writing pass (Sep) | Old plot (D76) |
| `design/scene-audit-question-bank.md` | The raw questions behind the canon-era scene audit (18 Sep) | Canon era; the scene audit itself goes in batch 2 |
| `design/downtime-activities.md` | A September proposal for the old plot's rest and downtime systems | Old plot (D76); links in the Craft Library now point here |
| `design/node-registry.md` | The Node Registry, frozen on 7 Oct and superseded by canon (canon D079) | Canon era (D76) |
| `reviews/episode-c1e1--the-road-in.json` | A Sign-Off report on the old Episode One (14 Oct) | The Sign-Off was retired (attic/quarantine/README.md) |
| `reviews/episode-one-prose-pass-2026-10-25.md` | A prose pass on the old Episode One | Old plot (D76) |
| `reviews/github-triage-2026-10.md` | A triage of the GitHub issues (Oct) | GitHub issues are retired; the board is Beads |
| `reviews/gm-book-cold-review.md` | A cold review of the old Episodes One and Two in the GM Book (25 Oct) | Old plot (D76, D154) |
| `story/PROJECT-BOSS.md` (first `reviews/plot-2.0/PROJECT-BOSS.md`) | A proposal for a Claude Project above the team | Declined: "Let's continue as we are" (24 Nov) |
| `tools/foundry-macros/` | `scatter-party.js`, by its own header a temporary demo macro (22 Sep) | One-off; the module's demo party took its place |
| `harvest/sessions/` | The Director's log bar for nine days of the old plot's tests (Sep to Oct) | Records of the old world (D154); read only by `tools/module-sync/review-harvest.mjs`, which nothing runs |
| `harvest/chat-*.json` | Twenty days of Foundry chat from the old plot's tests (17 Sep to 25 Oct) | The same |
| `harvest/admin-snapshot-20261001T004020274Z.json` | An admin-panel snapshot of the old world (1 Oct) | A copy nothing read (D154) |
| `harvest/haunt-attitudes.json` | The old haunts' attitudes | The old haunts were retired (D154 step 2) |
| `harvest/location-draw-session.json` | The Location Editor's draft session on the old world | A copy nothing read |
| `harvest/notebook.json` | The party notebook as the old world held it | A copy nothing read |
| `harvest/stage-art-p1b686fde87aa.webp` | One stage picture pulled from the old world | A copy nothing read |
| `harvest/stage-places.json` | Her stage places on the old world (`npm run stages` keeps the live record in `harvest/stage-places/`) | A copy nothing read |
| `.beads/hooks/post-checkout.backup`, `post-merge.backup`, `pre-push.backup` | Backups of three git hooks, made when `bd init` installed its own (18 Oct) | Git never runs a `.backup` |

## Batch 2: old, and named only by documents or tests (26 November 2026)

| Old path | What it was | Why it left |
|---|---|---|
| `ROADMAP.md` | September's technical roadmap (Foundry sync, the simulator, the map) | Planning lives on the board; only the old front page linked it |
| `design/design-bible.md` | The original pitch, kept unchanged since September | Old plot (D76) |
| `design/campaign-arc.md` | The old plot's campaign arc, with the design principles it grew ("penalties cost risk, never choice") | Old plot (D76); its story went to canon on 31 Oct (canon D100); links in the Craft Library and the research shelves now point here |
| `design/directorate-discipline.md` | An old-plot mechanic written from canon D053 (29 Sep) | Old plot (D76) |
| `design/story-data-refactor.md` | The canon tree's design (canon D047) | Canon era (D76); the canon tree goes in a later batch |
| `design/episode-one-redesign.md` | The old plot's Episode One, reimagined (19 Sep) | Old plot (D76) |
| `design/playtests/2026-10-07-c1e1-dryrun/` | The first confidence run, a dry run on the old Episode One (6 to 7 Oct, 9 files) | Old plot (D76); the scorecard keeps its row, and new runs still go to `design/playtests/` |
| `reviews/ui-ux-review-2026-10-25.md` | The review of the Scene Runner era's interface that led to the GM Book (25 Oct) | Its subject was replaced; the Book keeps its three rules in code |
| `ideas/` | The idea bank: 48 entries (23 Aug to 31 Oct), its README and its schema | Old (D76); design documents and comments that cited entries as provenance now point here |
| `tools/art-review/` | Applied catchphrase edits to the old scenes (`canon/scenes`) and built their art review page (30 Sep) | Its target went to quarantine (D154); nothing ran or tested it |

## Batch 3: old tools, with their own tests (26 November 2026)

| Old path | What it was | Why it left |
|---|---|---|
| `tools/casting/`, `test/casting/` | A contact sheet of candidate portraits for casting (26 Sep) | Nothing ran it, and its Python test had no npm script, so it never ran |
| `tools/plot2/`, `test/plot2-pack.test.mjs` | The Plot 2.0 briefing pack of 13 Nov, copied from canon before the plot had DEPTH.md | DEPTH.md is the plot's one source (D124) |
| `tools/npc-gaps/`, `test/npc-gaps.test.mjs` | An NPC art-gap tracker of the Scene Runner era, diffing the old roster against the asset registry | The old roster went to quarantine (D154); its report, `data/generated/npc-asset-gaps.json`, follows with the shipped data |
| `tools/casebook/`, `test/casebook-generated.test.mjs`, `test/casebook-part-zero.test.mjs` | The Casebook, generated from canon (canon D080): the whole old plot as one page, and Part Zero's scenes in full | Canon era (D76); its last build, `data/generated/casebook.md`, follows with the shipped data. Its gitignored build output stays at `tools/casebook/out/` until someone deletes it |
| `tools/qc-bot/`, `test/qc-bot/`, `reviews/qc/`, `design/qc-bot.md` | The QC bot (14 Oct): a scheduled cloud agent proposing improvements to the old Episode One's scenes, its tools, briefing (`PROTOCOL.md`) and creator prompt (`CREATOR-PROMPT.md`), its reports and her decisions, its design | Old plot (D76; its memory note is filed under Old plot only); the npm scripts `qc` and `test:qc` went with it. Its cloud routine reads the pushed branch and is checked by the Boss; two `origin/qc/2026-10-14-*` branches remain on the remote. Its gitignored page stays at `reviews/qc/inbox.html` until someone deletes it |
| `.claude/commands/qc-merge.md` | The `/qc-merge` slash command: bring the QC bot's reports home, take her decisions, merge what she accepted | It ran `tools/qc-bot/qc.mjs`, now in the attic; moved by the Boss, since `.claude/` is the Boss's (D189) |

## Batch 4: shipped data that nothing read (26 November 2026)

Moved with the auto-sync paused. The data channel ships a folder only if it exists, so these simply stop shipping, and
the next deploy retires any world document made from them into "Old plot (retired)", never deleting it.

| Old path | What it was | Why it left |
|---|---|---|
| `data/antagonists/` | `the-watcher.json` and `claimants/claimant-guidelines.json`, the old plot's antagonist files (14 Oct) | Old plot (D76: the story files in data/); no module code, tool or Book page read them |
| `data/factions/` | `directorate.json`, the old plot's Directorate (26 Sep) | Old plot (D76); only comments named it |
| `data/hangar/` | `legacy-units.json`, the old plot's hangar (16 Sep), empty of units | Old plot (D76); 2.0's machines are `story/FRAME-SCALE.md` (D151) |
| `data/characters/` | Two READMEs, `frames/` and `kids/`, left where the old characters were | The six TEST ONLY kids went to `quarantine/old-plot/data/characters/kids/` (now under `attic/`) on 23 Nov (D154 step 2); the READMEs said so |
| `data/campaign/gm-notes.json` | GM notes of the old world (26 Sep) | No code, tool or test named it |
| `data/campaign/art-status.md` | An art status note of the old cast (4 Oct), with the casting contact sheet's commands | Nothing read it; the casting tool went to the attic in batch 3 |
| `data/generated/npc-asset-gaps.json` | The NPC art-gap report, built by `tools/npc-gaps` | Its tool went to the attic in batch 3 |
| `data/generated/casebook.md` | The Casebook's last Markdown build (canon era) | Its tool went to the attic in batch 3 |

## Five dormant features, retired at her word (26 November 2026)

Ingram (C134): "All of them." for the four dormant features, and "Retire to the attic" for Launch Control. Moved with
the auto-sync paused.

| Old path | What it was | Why it left |
|---|---|---|
| `claude-mods/` | Launch Control, her control panel as a Claude Code mod (19 to 20 Oct, epic bi-2tu): its plugin marketplace, the mod, its own tests | Retired at her word (C134); it was switched off, and it read the old plot in `canon/` |
| `tools/launch-control/`, `test/launch-control/`, `harvest/launch-control/`, `design/control-panel.md` | Launch Control's engine, its 10 tests and fixture, its state file, its plan | The same |
| `tools/manga/`, `test/manga/`, `data/manga/`, `design/propaganda-manga.md`, `design/propaganda-manga-prompts.md` | The propaganda manga (Sep to Oct): the Directorate's recruitment comic, its renderer, its Python tests, its first issue, its plan and prompts | Retired at her word (C134); `npm run test:manga` went with it. Its research shelf, `design/research/manga/`, stays as reference |
| `tools/music-lab/`, `test/audio-pipeline/music-lab-*.test.mjs` | The Music Lab (24 Oct): an offline renderer and browser harness for dynamic music case studies, and its two tests | Retired at her word (C134); the module's own dynamic music stays. Its gitignored renders stay at `tools/music-lab/` until someone deletes them |
| `tools/haunts/`, `harvest/haunts/` | The haunts pull (`npm run haunts`, 30 Sep): the Scene Runner's haunt attitudes brought home | Retired at her word (C134); no 2.0 Book page uses the haunts' regulars, and 2.0's standings are the attitude ledger (`npm run attitudes`) |
| `tools/induction-agreement/`, `data/induction-agreement/` | The Service Agreement's builder, source and preview (25 Sep), and the GM's copy with the hook index | Retired at her word (C134). The page itself is still in the module, off by default, with its built asset |

## Batch 6: the inventory's unsure rows, settled (26 November 2026)

| Old path | What it was | Why it left |
|---|---|---|
| `design/research/manga/`, `test/manga-research.test.mjs` | The manga research shelf, gathered on 26 Sep for the propaganda manga's plan, and the test that kept the shelf in order | It follows the manga, by her "All of them." (C134) |
| `design/ui/foundry-harness.html` | A September page that set the module's styles inside Foundry's own CSS, for review | Nothing read it; the rest of `design/ui/` stays (a live test still reads the V1 prototype, and the handout preview and its server are live) |
| `design/ui/shots/` | Screenshots from the October live checks (check console, deck keys, grime, objectives) | Records of old runs; the live checks still write new ones into `design/ui/shots/` |
| `design/induction-backgrounds.md` | A canon-era proposal (canon D066, 7 Oct) for the Induction's backgrounds | 2.0's backgrounds (`data/backgrounds/`, 23 Nov) were made without it; only an old data note named it |
| `data/campaign/naming-placeholders.json`, `data/schema/naming-placeholders.schema.json` | Things that needed names (Sep), and its schema | By its own status line merged into `open-questions.json` on 19 Sep; nothing read it |
| `data/schema/antagonist.schema.json`, `claimant-guidelines.schema.json`, `faction.schema.json`, `gm-notes.schema.json`, `hangar.schema.json`, `manga-issue.schema.json` | The schemas of data that went to the attic in batches 4 and 5 | They validated no file; `test/tier2-authoring-lifecycle.test.mjs` dropped its antagonist and faction entries |

## Batch 5a: the canon cut, the old story store and the Sign-Off (26 November 2026)

After the Book Agent cut every live path to them (D189 batch 5, steps 1 to 3; `test/canon-cut.test.mjs` follows the live
entry points and fails if one reaches the attic), with the auto-sync paused.

| Old path | What it was | Why it left |
|---|---|---|
| `canon/` | The old plot's store (30 Sep to 25 Nov, 349 files): its people and places (`world/`), the canon-era decisions D001 to D124 (`decisions/`), ideas, plan, questions, threads, the old Core, the filing rules, the loose-file judge and the re-read | Old plot (D76). The GM Book's pages left for `gm-book/` and her story talk for `story/sources/` first (steps 1 and 2) |
| `tools/story/` (35 files), `test/story/` (19), `test/canon.test.mjs`, `test/tier1-table-knows.test.mjs`, `test/tier1-timeline-brief.test.mjs`, `test/tier1-timeline-play.test.mjs` | The linked story store (canon D098): the canon model, its build into data, its checks, the old edit hook, the briefs and the reports, and the tests that read it | Canon era (D76); nothing live runs it since step 3. `tools/story/pre-edit.mjs` is now a forwarding stub to `tools/house/pre-edit.mjs`, for sessions still holding the old hook config |
| `tools/timeline/` (18), `test/timeline/` (9), `design/plot-timeline.md` | The plot timeline: her page for editing canon on one timeline, its server, and its design | Canon era; `npm run timeline` went with it. Its gitignored copy and state stay at `tools/timeline/` until someone deletes them |
| `tools/scene-audit/`, `tools/scene-signoff/` (9), `reviews/README.md`, `test/tier1-signoff.test.mjs`, `test/tier2-signoff-board.test.mjs` | The canon-era scene audit, the Sign-Off and its board, and their tests | Retired with `/signoff` (attic/quarantine/README.md); the seal it held moved to `tools/book/seal.mjs` (step 1), and the writer audit dropped its Sign-Off case |
| `design/linked-story.md`, `design/narrative-agent.md` | The linked story store's design, and the retired Narrative Agent's | The store went above; the live Codex keeps its own account in `module/blank-inheritance/scripts/core/codex.mjs` |

## Batch 5b: the quarantine, and the module's dead code (26 November 2026)

With the auto-sync paused. The module's load graph, traced from `module.json`'s esmodules through every static and dynamic
import, is the same 290 files before and after: none of the code below was ever loaded by Foundry.

| Old path | What it was | Why it left |
|---|---|---|
| `quarantine/` (660 files) | The old plot itself (D154, 22 to 25 Nov): `old-plot/` (its canon, data, design, module content, reviews and tools), the retired commands, output styles and tests, the long CLAUDE.md of 22 Nov, and its README | It joins the attic (D189). The deploy still refuses a byte copy of any file in `attic/quarantine/`, wherever it reappears (`tools/module-sync/deploy.mjs`, `quarantineIndex`); `tools/module-sync/old-plot-check.mjs` reads its old ids from there; the house hook still refuses a `quarantine/` that reappears at the top |
| `module/blank-inheritance/scripts/core/timeline-axis.mjs`, `-brief`, `-edits`, `-eras`, `-health`, `-history`, `-lanes`, `-model`, `-play`, `-together`, `-views`, `-when` (12) | The plot timeline's shared model, kept in the module for a Foundry timeline that was never wired in | Foundry never loaded them; their only users were the timeline tool and its tests (batch 5a) |
| `module/blank-inheritance/scripts/core/story-links.mjs`, `core/table-knows.mjs` | The linked story store's link resolver, and the list of facts the table has heard (canon D098) | Never loaded; their only users went to the attic in batch 5a |
| `module/blank-inheritance/scripts/core/demo-party.mjs` | The September demo party's origins and plan moves, for the Scene Runner's travel demo | Never loaded; only its own test imported it. Two travel tests still cite its numbers in comments |
| `test/tier1-timeline-axis.test.mjs`, `-edits`, `-model`, `-views`, `-when`, `test/tier1-story-links.test.mjs`, `test/tier1-demo-party.test.mjs` | Their tests | They tested only the code above |

Kept: `core/scene-brief.mjs` (it loads, through `foundry/stagecraft-bridge.mjs`), and `core/watcher-file.mjs` (never
loaded, but kept with `data/watcher/` until its owner is known). Seven other unloaded scripts stay because live tools use
them: the Atlas's `checks` and `query`, `book/validate`, `director`, `harvest-inference`, `marker-layout` and
`npc-generator/hazard`.

## Batch 5c: told-facts (26 November 2026)

With the auto-sync paused.

| Old path | What it was | Why it left |
|---|---|---|
| `data/campaign/told-facts.json`, `data/schema/told-facts.schema.json` | The words of every fact a canon scene said out loud, built by `tools/story` for the Scene Runner's "the table knows" drawer (canon D059, 4 Oct), and its schema | Nothing live read it since the Scene Runner went (25 Oct, bi-jrj); its builder and its last readers went to the attic in batch 5a, and since D154 it held no facts. Card bi-ejw |

## story/'s tidy, 26 November 2026, at her word (C137)

| Old path | What it was | Why it left |
| --- | --- | --- |
| `story/RECOMMENDATIONS.md` (first `reviews/plot-2.0/RECOMMENDATIONS.md`) | The Paizo pass's last document (22 November): what belongs to the whole of Book One and to no single scene, with her four decisions folded in (D148 to D151) | Done: D148 to D150 are carried into E0 and the gallery, and D151 is FRAME-SCALE.md's. What no scene carries now goes into DEPTH.md's How Book One is built (C137) |
| `story/RIFTS.md` (first `reviews/plot-2.0/RIFTS.md`) | The four's secret research (23 November): why they worked to open rifts, the Lid, how the research reaches Baldwin, the augury, and her two choices (D168, D170 to D173) | Merged: what she decided is in DEPTH.md (Part One sections 8, 9, 11 and 13; the nine doors, the Glass Shoal and the ransom). Left here, undecided: the breadcrumbs it marked as not taken, the code names, and who could hold the secret over the four |
| `story/FOUNDERS.md` (first `reviews/plot-2.0/FOUNDERS.md`) | A proposal for the four founders (C56, C57; 22 November): how history treated them, what two hundred years did to each, a problem each carries for the six to help with, the best ending, and the outside reader's two lists | Merged: what she decided is in DEPTH.md (D135 to D138, D141, D142, D163, D164, D167, and her C56 words in the founders' profiles). Left here, waiting for her: each founder's problem, the Charter's power, who holds the rift, the bead given up, and the second list's open fixes (11.1, 11.2, the keeper's moves) |

## Deleted for good, 26 November 2026, at her word (bi-mc4)

Ingram, asked about card bi-mc4 (D108: mine the quarantine, then delete it) after the board review: "Delete it for good",
for the old plot. Git history keeps it. With the auto-sync paused.

**What went (922 files, `git rm`):**

| Path | What it was |
|---|---|
| `attic/canon/` (349) | The old plot's store, whole: its people and places (`world/`), the canon-era decisions D001 to D124 (`decisions/`), ideas, plan, questions, threads, the old Core and its ages, the loose-file judge, the re-read and its README |
| `attic/quarantine/old-plot/` (573) | The old plot as the build had it until 23 Nov (D154): its data (415: people, places, scene briefs, challenges, audio, the old Book's data and more), its GM Book pages, scenes, challenges, encounters, objectives and subsystems (131), the old versions of five scripts that walked it (the haunts import, the playthrough, three Stagecraft checks), the demo runner and the rig's defect list as they were, the old stages, and the old scenes' geometry and shots |

**What stays in `attic/quarantine/` (87 files)**, because it is not plot: `CLAUDE-2026-11-22.md` (the long CLAUDE.md, which
CLAUDE.md sends readers to for how tools worked), its `README.md` (which still describes `old-plot/` as it was), the retired
commands (`claude-commands/`) and output style, and the old tests (`tests/`). The rest of the attic stays as it was.

**The deploy's guard still refuses the deleted files.** `tools/module-sync/deleted-old-plot.json`, written just before the
deletion, holds each file's path, its sha256 on disk, the sha256 of its git blob where the two differ (a CRLF file on disk is LF
in git), its size, and the old ids. `deploy.mjs#quarantineIndex` reads it beside what stays in `attic/quarantine/`, so a byte
copy that an outside tool brings back is refused, by its old path; `tools/module-sync/old-plot-check.mjs` reads the old ids from
it. `test/module-sync/deploy.test.mjs` proves both, with a file brought back from git history.

**To recover any of it:** the commit before the deletion is `0a51a1e2` (the manifest's `before`). One file:
`git show 0a51a1e2:attic/canon/world/<file>`; a folder back into the tree: `git checkout 0a51a1e2 -- attic/canon/plan`. It is
old material (D76): read it for a fact, never copy its wording, and never put it back in the build (the guard would refuse it).

## The board's clean slate, 26 November 2026, at her word (C136)

Ingram: "You should probably go through every bead and reorganise them. Start with the oldest and just delete things you
suspect of being stale. If it's not stale then it needs to be reorganised. I'm looking for a clean slate here."

**The snapshot.** `attic/board/2026-11-26-before-the-clean-slate.jsonl` is the whole board as it was before (bd's own
export: 355 cards, 167 closed and 188 not), so any card below can be read again: search the file for its id. `bd delete`
is permanent, and rewrote other cards' mentions of a deleted card as `[deleted:ID]`.

**What happened to the 188.** 52 deleted, 8 closed with a reason (finished, but cited by live files, so `bd show`
still finds them), and 128 kept and reorganised under eight epics (the 2.0 line, the table, the adventure module, Stagecraft, art,
audio, video, the house), with 3 new epics and 4 new cards. The board's read-me card, `bi-h0o`, says how it works now.

**Deleted (52).**

| Card | What it was | Why it went |
|---|---|---|
| `bi-se9.2` | Decide: switch the Service Agreement on, or launch without it | the Service Agreement page retired at her word (C134, 'All of them.'); it stays switched off |
| `bi-se9.5` | Decide: how a GM is online when a player presses Confirm | superseded by DEPTH.md's Episode 0: the Induction is one evening with her at the table, so a GM is online for every Confirm; a recruit who misses it is made with her before the first evening |
| `bi-se9.6` | Induction terminal: Finish button and the pre-release UX pass | done or superseded: the Finish button is built (templates/induction/page9-review.hbs, finishInduction), and the UX pass became Episode 0's proof down the line (bi-a67.9, closed) and its own cards (bi-a67.25, bi-a67.30) |
| `bi-se9.8` | Clean the world before sign-ups: test PCs and demo actors out | superseded: its repo part went with the old plot (the test kids are deleted), and its live part is now bi-a67.21 (noted there) and the admin reset (bi-a67.20) |
| `bi-se9.9` | Decide: the shape of induction by post | the Induction by post (canon D055) is superseded by DEPTH.md's Episode 0: one evening at the table, and a recruit who misses it is made with her before the first evening |
| `bi-se9.10` | Induction by post: build the GM's 'enter this for a player' route | the by-post route it builds is superseded with bi-se9.9 (DEPTH.md, Episode 0) |
| `bi-dah` | Book I's plot, worked out in detail | the canon-era Book I plot (canon/plan, the timeline, /narrative), superseded by DEPTH.md (D124), where Book One is written at depth; canon is deleted (bi-mc4) |
| `bi-dah.2` | Decide: what Nozomi says if the interview goes well | a canon-era plot question filed for canon; in 2.0, Nozomi has her profile in DEPTH.md (The people, Nozomi) and the Plot Agent's ledger holds what is open |
| `bi-dah.3` | Decide: the Watcher's first new kind of child | a canon-era plot question (G1, the Sap); 2.0's Children of the Watcher are DEPTH.md's own (bi-a67.85) |
| `bi-dah.4` | Decide: who Taka is (age, rank, Frame time, the silence) | a canon-era plot question; Taka is in DEPTH.md (66 mentions), the place for who he is |
| `bi-dah.5` | Decide: why the Watcher starts probing the city's defences | a canon-era plot question about the old Chapter 3 plan, superseded by DEPTH.md |
| `bi-dah.6` | Decide: what people call the second-generation Frames | the old plot's Gen 2 Frames: DEPTH.md has no Gen 2 |
| `bi-dah.7` | Decide: Hyuck's protocol for Gen 2 | the old plot's Gen 2 protocol: DEPTH.md has no Gen 2 |
| `bi-dah.8` | Decide: Jamie's and Anne's flashback characters | superseded by D164: the two strangers' flashback sheets are made from scratch and handed over (bi-kv1) |
| `bi-dah.10` | Chapter 1's story moments, Episode Two included | the old Chapter 1 and Episode Two plan; its ten children closed at her word (C135); 2.0's Episode Two is on the line (B1.C1.E2) |
| `bi-dah.11` | Chapter 2's story moments (The Fortnight) | the old Chapter 2 plan in canon/plan, superseded by DEPTH.md |
| `bi-dah.12` | Chapter 3's story moments (Retrofit) | the old Chapter 3 plan in canon/plan, superseded by DEPTH.md |
| `bi-dah.13` | Chapter 4's story moments (Irregular) | the old Chapter 4 plan in canon/plan, superseded by DEPTH.md |
| `bi-dah.14` | Every Book I question has three roads to its answer | the old plot's questions (story horizon, canon); 2.0's 'many ways in' is PAIZO-CONTENT-COMPLETE.md, checked scene by scene |
| `bi-ies.1` | Decide: who counts as the recurring cast | the cast arcs are not wanted for 2.0 (C135, 'Neither.'); its epic bi-ies is closed |
| `bi-ies.2` | Arcs: Cicada and its people | cast arcs: not wanted (C135) |
| `bi-ies.3` | Arcs: the Directorate's people | cast arcs: not wanted (C135) |
| `bi-ies.4` | Arcs: the founders and the mitflits | cast arcs: not wanted (C135) |
| `bi-ies.5` | Arcs: the city | cast arcs: not wanted (C135) |
| `bi-anl` | The opening titles, finished | superseded by the new opening titles, made from scratch (D165, bi-aw6); its own note says so |
| `bi-anl.1` | List every shot still on a stand-in or the wrong art | the old opening's stand-in shots (R00 to R111), superseded by D165 |
| `bi-anl.2` | Make the missing art for the opening | art for the old opening's shots, superseded by D165 |
| `bi-anl.3` | The players' own portraits on the six cast cards | the old opening's six cast cards (R11), superseded by D165; whether the new opening shows the players is the Video Director's design |
| `bi-anl.4` | Review passes until Ingram calls the opening finished | review passes on the old opening, superseded by D165 |
| `bi-cy2` | Beads replaces GitHub issues | finished: GitHub issues were fully retired on 18 Oct (bi-h0o's note); its last open card moves to the house |
| `bi-kr7` | A campaign Discord server (optional) | iced since 18 Oct, optional by its own words, and no 2.0 document or card has asked for it since (an idea of D055's, the canon era); listed in the report so she can bring it back |
| `bi-1ij` | Combat AI and battle simulator (iced) | the iced simulator roadmap; the live idea is bi-lfb.14 (Claude runs combat as the Watcher, 'the old battle simulator is a start'), which gets a note pointing at this card in the snapshot |
| `bi-e8j` | Frames and vehicles as PC-grade sheets, linked to their pilot | superseded by the 2.0 machines (D151, D158, D175 to D180; epic bi-a67.36): our own hybrid system, each machine its own actor |
| `bi-cng` | Frame-scale combat at the table (iced) | written against the cut Resonance and ground roles; superseded by the 2.0 machines' Frame-scale layer and panel (bi-a67.36.8, bi-a67.36.1) |
| `bi-i2p` | Days, downtime and the strategy layer (iced) | the September strategy layer and the old Chapter 2 economy, superseded by DEPTH.md's own days, liberty and Standing |
| `bi-o91` | The phone, correspondence and check-ins (iced) | the canon era's phone device; 2.0's Kurose has telephones and valves, no personal phone |
| `bi-ohr` | Audio extras (iced) | iced extras of the canon era (an asset review UI, mech radio chatter, a static outro) that no 2.0 card or document has revived; the Audio Technician works from DEPTH.md's scenes |
| `bi-e4q` | Stage: channels, private reveals, signature entrances (iced) | iced Stagecraft extras from the October triage (channels, private reveals, signature entrances) that no 2.0 card has revived; Stagecraft's own epic holds what is live |
| `bi-ies.6` | Decide: what sort of person the mayor of Kurose is | the cast arcs are not wanted (C135); Mayor Okabe has his profile in DEPTH.md (The people, Mayor Okabe) |
| `bi-ies.7` | Decide: whom the mayor really works for | the cast arcs are not wanted (C135); DEPTH.md's profile says who plays the mayor |
| `bi-dah.15` | Decide: what the Cold Storage vault is | a canon-era plot question; DEPTH.md has no Cold Storage vault, and tells the second vial's resting place itself |
| `bi-dah.16` | Decide: when the city starts to leave | a canon-era plot question about the old chapter plans; when the city leaves is DEPTH.md's to tell |
| `bi-dah.17` | Decide: what the Directorate and Minkai know about the vial in Kurose | a canon-era plot question; DEPTH.md tells the second vial's history and who knows it (the Lid, built from its study) |
| `bi-dah.18` | Decide: when the party goes down into the vault | a canon-era plot question about the old twenty-chapter plan, superseded by DEPTH.md's Books |
| `bi-dah.19` | Decide: how the Watcher is sentient | a canon-era plot question; the Watcher's nature and voice are DEPTH.md's |
| `bi-dah.20` | Decide: who took the second vial | a canon-era plot question; DEPTH.md tells the vials' story itself |
| `bi-dah.21` | Decide: the words the crowd chants | settled in 2.0: 'Heroes' is the song, not its chant (her word of 24 Nov, in the taste record and DEPTH.md) |
| `bi-j4u.13` | Render the Lab's remaining case studies against real casting | the Music Lab's case studies; the Lab retired at her word (C134, 'All of them.') |
| `bi-8iv` | Flaky test: scene-edits merge lock times out under the full parallel suite | a duplicate of bi-a67.78 (the same scene-edits lock test, flaky under the full suite), which stays |
| `bi-6e4` | The empty objectives tracker catches clicks where it paints nothing | the top-right objectives tracker it names is gone: objectives moved to the deck's left shoulder (bi-yeu.17), and no #bi-objectives element is left in the module's styles |
| `bi-yeu.9` | Five Stagecraft test beds, measured by scene geometry, on the server | done but never closed: the five test beds were built, deployed (build d9e00284) and verified on the server; that she has not looked at them yet is said in the report |
| `bi-a67.23` | E0 R1: the Admin jump and Book navigation fetch the retired old episode file (404) | a duplicate of bi-a67.76, which takes out every read of the old episode files, the Admin jump's included, with a test |

**Closed, not deleted (8),** because live files cite them: `bi-cg4`, `bi-4nv`, `bi-my1`, `bi-a67.1`, `bi-a67.3`, `bi-a67.9.1`, `bi-a67.31`, `bi-a67.83`. Each carries its
reason on the board.
