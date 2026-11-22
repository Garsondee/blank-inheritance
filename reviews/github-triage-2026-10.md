# GitHub issues: what to close and what to keep

*Triage for card bi-cy2.2, written 2026-10-18 by Claude. **Ingram approved it the same day and card bi-cy2.3 carried it out:** the 106 issues below were closed on GitHub, each with a comment naming its card or its reason (closed issues stay readable), and the 8 new cards were created (ids in the last table). The eleven issues already imported as cards (#117, #140, #155, #162, #164, #195, #202, #203, #204, #206, #214) are not covered below; with Ingram's second yes they were closed too, each with a comment naming its card (#206 maps to bi-dah.3, the others by their external ref). No GitHub issue is open now.*

## The short version

There are 117 open issues. Eleven are already beads cards (#117, #140, #155, #162, #164, #195, #202, #203, #204, #206, #214), which leaves **106** to decide.

| Proposal | Issues | What happens |
|---|---|---|
| **CLOSE** | 56 | Built, superseded, cut, filed in canon, or stale. Closed issues stay readable on GitHub. |
| **MOVE onto an existing card** | 1 | One line added to a card that is already on the board. |
| **MOVE into 7 iced cards** | 48 | Bundled so the board does not grow by 48 cards. Each bundle is one card, deferred until after Session 1. |
| **MOVE as a decision** | 1 | One new decision card (#212), with a recommended answer. |

So the board would gain **8 new cards** (7 iced, 1 decision) instead of 106. The iced ones can wait: `bd defer --until 2027-02-06`, the day after Session 1.

### What you are being asked to decide

1. **Is the whole CLOSE list right?** Skim the one-line reasons. The ones worth a second look are marked in bold: #198 (not checked against the live server), #146 and #147 (each leaves one sentence to carry to another card), and #134 (an old design I would not build from unread).
2. **Are the 7 iced bundles the right shape**, or would you rather close some outright? The least wanted, in my view, are card F2 (its items were written against systems cut on 2026-09-20) and card P (the phone has mostly given way to the Journal and notebook).
3. **#212:** accept the browser-visibility limit, as D055/D057 already assume? One word settles it.
4. **#67:** do you want the encounter-math check on the Flood Tunnel fight before Session 1? If yes, card S is not iced and #66/#67 come out as a small task.

### A caution about the ideas folder

`ideas/entries/` (50 files) is untouched by any of this and is the real home of every idea issue below. After closing, several entries are worth re-marking so they do not read as live: the ones for #28, #29, #30, #37 and #46 lean on cut systems. They have not been edited: re-marking them is a separate small job.

## CLOSE: already built

The thing the issue asks for exists. The file or decision that proves it is named.

| Issue | Title | Why |
|---|---|---|
| [#39](https://github.com/Garsondee/blank-inheritance/issues/39) | [World] School Schedule system — class periods, attendance rolls, report cards, clubs | Built as two school periods per episode (#197): `episode-c1e1--school-first-period` and `-second-period` are board cards bi-bm3.13 and bi-bm3.15. |
| [#42](https://github.com/Garsondee/blank-inheritance/issues/42) | [Co-Creation] Chat log scraper as structured session ground truth | `core/chat-export.mjs` and `harvest/README.md`: chat logs are pulled home as `harvest/chat-<date>.json`. The idea file is already `in-progress`. |
| [#43](https://github.com/Garsondee/blank-inheritance/issues/43) | [Co-Creation] Private player journals + GM journal, ingested as growing context | Built as the party notebook (`design/notebook.md`, 2026-09-29), which files itself as `storage/notebook.json` for `sync-harvest`. The private-diary variant is not built, and the shared one is what she chose. |
| [#44](https://github.com/Garsondee/blank-inheritance/issues/44) | [Co-Creation] Dialogue management panel for critical NPC conversations | The check console (D061/D062, `foundry/check-console.mjs`): one window per challenge with a range of ways to solve it, results per degree, recorded on close. |
| [#47](https://github.com/Garsondee/blank-inheritance/issues/47) | [Devices] Terminal login and personal comm-device: a shared, self-uncovering information ecosystem | Induction terminal (`foundry/induction-terminal.mjs`, `design/induction-terminal.md`) plus Papers (`design/handouts.md`: a document shown to some players is filed for them for good). The Finish-button polish is bi-se9.6 (#162). |
| [#92](https://github.com/Garsondee/blank-inheritance/issues/92) | Add Snake (and other primitive minigames) to the phone app suite | Snake shipped: `foundry/phone.mjs`'s header lists Session Log, Snake, Pet and Fortune. |
| [#93](https://github.com/Garsondee/blank-inheritance/issues/93) | Notes app / timestamped personal log, player and GM | The notebook (N key, `design/notebook.md`) is the notes space; the GM's side is the Director's log bar. |
| [#99](https://github.com/Garsondee/blank-inheritance/issues/99) | Cold open / outro video handling | The opening-titles player already listens for `ended` (`foundry/opening-titles.mjs:682`), the exact hook the issue asked for. Finishing the video is epic bi-anl. |
| [#115](https://github.com/Garsondee/blank-inheritance/issues/115) | Design the two-level sync model: in-session manual (Level 1) vs. restart-triggered automatic (Level 2) | Both levels exist: `core/world-sync.mjs` (re-syncs at GM login and within 90 s of a deploy) and the auto-sync watcher (CLAUDE.md, 2026-10-07). |
| [#116](https://github.com/Garsondee/blank-inheritance/issues/116) | Blue sky, deferred: automatic zero-click sync polling | The 'blue sky' zero-click sync is the auto-sync watcher, built 2026-10-07 (`npm run autosync -- status`). |
| [#125](https://github.com/Garsondee/blank-inheritance/issues/125) | V2 console stage 5: the scene-close dialogue | `core/scene-close.mjs`. Per CLAUDE.md the played label is deliberately not wired yet; Scene Close is a test until Ingram says so. |
| [#133](https://github.com/Garsondee/blank-inheritance/issues/133) | module-sync always reports MISMATCH: it counts the campaign-data script's files as deletions | Fixed: `tools/module-sync/sync-module.mjs` now excludes `data/campaign/` from its remote scan (lines 35, 104, 138). |
| [#135](https://github.com/Garsondee/blank-inheritance/issues/135) | Objectives tracker: floating quest log that resolves into a history | Objectives tracker rewritten and built 2026-10-04 (D057, `design/objectives.md`); the issue text itself says 'Not built' and is stale. |
| [#137](https://github.com/Garsondee/blank-inheritance/issues/137) | Self-play scene simulation: a testing protocol for scene content and the console UI | Superseded and exceeded by the playtest rig (`design/playtest-process.md`, `design/playtests/2026-10-07-c1e1-dryrun`) and the `/episode-confidence` skill. |
| [#144](https://github.com/Garsondee/blank-inheritance/issues/144) | Point-to-point routing across the road network (a dot travelling A to B) | `core/travel-route.mjs#createRouter` routes a dot along the road network; it is what `foundry/travel.mjs` uses (`design/location-editor.md` section 16, Journeys). |
| [#173](https://github.com/Garsondee/blank-inheritance/issues/173) | Field ownership: one authoritative writer per contested field, declared and enforced | Built: `OWNER:` declarations in `data/schema/common/authoring.schema.json` and `location.schema.json`, enforced by `test/tier1-ownership`, `tier2-authoring-lifecycle`, `tier3-ownership-contract` (`design/data-ownership.md`). |
| [#189](https://github.com/Garsondee/blank-inheritance/issues/189) | scene-set.json missing Foundry Scene entries for The Tram Back and The Walk Down | Fixed: `data/campaign/scene-set.json` now lists `episode-c1e1--the-tram-back` and `--the-walk-down`. |
| [#197](https://github.com/Garsondee/blank-inheritance/issues/197) | School periods: two per episode, a choice of two classrooms, one optional roll each | A 'what was built' record, and it is built. The school scenes are board cards bi-bm3.13 and bi-bm3.15. |
| [#199](https://github.com/Garsondee/blank-inheritance/issues/199) | 80 bold spans in scene briefs rendered as literal asterisks on the GM's screen | Fixed: `core/emphasis.mjs` with `test/tier1-emphasis.test.mjs` (the issue body describes the fix as shipped). |
| [#200](https://github.com/Garsondee/blank-inheritance/issues/200) | Character Cards: nine recurring NPCs now have real Facts, and nothing carries them to the vault | The missing delivery step exists: `core/authored-profile.mjs`, called from `foundry/sync.mjs`. 52 of 86 `data/npcs` files now carry a `socialProfile`; `test/tier2-npc-social-profiles.test.mjs` guards it. |
| [#205](https://github.com/Garsondee/blank-inheritance/issues/205) | Handouts are kept: one press shows a document and files it in the players' Papers | Handouts built and in use (`design/handouts.md`, 'built 2026-09-26'). Grading the acceptance letter's words rides on Episode One card bi-bm3.3 (The Road In). |
| [#207](https://github.com/Garsondee/blank-inheritance/issues/207) | Story data refactor and the scene re-read (design/story-data-refactor.md) | Done: `canon/` exists with D047 and the scene re-read (`canon/reread.md`); since overtaken by D070/D079 (the timeline as gold standard). |
| [#208](https://github.com/Garsondee/blank-inheritance/issues/208) | World map destination system on The City (departures, picks, split and muster) | Phases 0 to 3 built and deployed (`design/world-map-destinations.md` section 14: `core/departures.mjs`, `foundry/city-layer.mjs`, `city-pawns.mjs`, `city-state.mjs`). **Phase 4, the downtime board, is not built and carries into card E below.** |
| [#210](https://github.com/Garsondee/blank-inheritance/issues/210) | End of Episode One: night rests (fraction of max HP), event decks, Runner spectrum banner (D050) | Rests built: 11 `canon/scenes/rest--*.json` scenes plus `discovery--the-magic-show`, all in `scene-set.json`; the Runner banner, event deck and rest are shipped. What is left sits on existing cards: reading the rests is bi-bm3.26, the free departure on Flood Tunnel is bi-bm3.25. |

## CLOSE: superseded or never taken up

A later design or decision replaced it, or it was never reviewed and the idea file already keeps it.

| Issue | Title | Why |
|---|---|---|
| [#40](https://github.com/Garsondee/blank-inheritance/issues/40) | [World] SF2E terminology reflavor (cosmetic sheet language) | Cosmetic; the idea file `sf2e-terminology-reflavor` is still `new` (never reviewed) and keeps it. The leaks that matter are card bi-se9.3 (#203). |
| [#41](https://github.com/Garsondee/blank-inheritance/issues/41) | [Co-Creation] Overall campaign-managing system (umbrella tool) | The idea file `campaign-managing-system` is `rejected`. |
| [#103](https://github.com/Garsondee/blank-inheritance/issues/103) | Add transaction-safety to the sync pipeline before scaling past 3 test documents | `tools/module-sync/deploy.mjs --dry-run` exists, world-sync has run at scale since 2026-09-27, and the safety net is card bi-lfb.4 (a full server backup). |
| [#108](https://github.com/Garsondee/blank-inheritance/issues/108) | Build map-pin infrastructure: Note generation + click-to-travel hook | Pins were removed on 2026-09-28 (`design/world-map-destinations.md` section 14: 'The pins are gone') and replaced by the City markers (#208). |
| [#136](https://github.com/Garsondee/blank-inheritance/issues/136) | Custom scene transitions: a real iris/shutter shader | Stagecraft takes over scene rendering with three.js for staged scenes (`design/stagecraft/renderer.md`), so Foundry's own transition shaders no longer carry the look. The issue itself calls it 'the furthest from load-bearing'. |
| [#146](https://github.com/Garsondee/blank-inheritance/issues/146) | The Mirror is the campaign's load-bearing mechanic and is underspecified in two ways | The Mirror is canon: `watcher.the-mirror`, `watcher.mirror-lean`, `watcher.hidden-numbers`, and the question `why-it-fights-like-them` (raised Chapter 3, answered Chapter 11). **The one live point, 'what counts as mercy', matters to decision card bi-dah.3 (the Watcher's G1)**; D078 files the ratio itself as tooling. |
| [#147](https://github.com/Garsondee/blank-inheritance/issues/147) | Craft library audit: nine smaller gaps surfaced while writing design/craft-library.md | Nine loose observations: the Character Card gap is fixed (#200), the intake-versus-induction contradiction was settled when induction was rebuilt, the rest are craft notes. **One carry-over worth a line on bi-ies.1 (who counts as recurring cast): the Nobu/Nozomi/Nao name-collision warning.** |
| [#150](https://github.com/Garsondee/blank-inheritance/issues/150) | Cast a curated NPC roster from the Giant Robo archetype catalogue | Casting now lives in canon (`canon/world/*` people files, D074/D077), the NPC generator (`design/npc-generator.md`) and the cast-arc cards under bi-ies. |
| [#158](https://github.com/Garsondee/blank-inheritance/issues/158) | EPIC — Content buffer: staying one session ahead, with real depth to build from | A standing principle ('stay one session ahead'), not a deliverable. The board covers up to Session 1; after Session 1 a 'prep Session 2' card is the right form. |

## CLOSE: cut by a decision, or the system it needs is gone

The premise was removed on 2026-09-19/20 (frame-scale simulator, Resonance, Bleed, Anchors, ground roles), or it duplicates something that was.

| Issue | Title | Why |
|---|---|---|
| [#20](https://github.com/Garsondee/blank-inheritance/issues/20) | ONE AI, both scales: unify the decision layer behind a scale-parameterized engine interface | Its premise (one AI over a Frame-scale and a personnel-scale engine) is gone: the frame-scale engine was deleted 2026-09-19 (CLAUDE.md, battle-simulator entry), and only `PERSONNEL_ADAPTER` remains. |
| [#193](https://github.com/Garsondee/blank-inheritance/issues/193) | Rebuild the frame-scale battle simulator once approved Claimant/Frame/Vehicle content exists | Asks to rebuild the deleted frame-scale simulator. Frames are now PC-grade sheets that amplify the pilot (#196, `open-questions.json#vehicle-and-frame-rules-model`), so the old engine is not the thing to rebuild. If wanted later it starts as a new design; git history keeps the old one. |
| [#101](https://github.com/Garsondee/blank-inheritance/issues/101) | Coordination placeholder: what will the combat-AI bot need from this module's Actor/Scene data? | A coordination placeholder with 'no active work'. Nothing outside `tools/` consumes the simulator (`foundry/sync.mjs` only mentions it in a comment). |
| [#28](https://github.com/Garsondee/blank-inheritance/issues/28) | [Intel] Automated, structured Recall Knowledge per enemy (the party's side) | Built on the Sensor Operator ground role, cut 2026-09-20 (`open-questions.json#ground-roles-viability`). Idea file stays. |
| [#79](https://github.com/Garsondee/blank-inheritance/issues/79) | Audit: which of Items / Spells / Active Effects / Cards / RollTables / Macros does this campaign actually need as authorable data? | Audits for Active Effects on Resonance bands and Bleed conditions, both cut 2026-09-20 (`resonance-playability`, `bleed-playability`). If Frame equipment needs real Items, that belongs inside card F1. |
| [#80](https://github.com/Garsondee/blank-inheritance/issues/80) | Build schema + generator for whatever the audit confirms (Items, Active Effects, etc.) | Same: its 'first candidate' is Active Effects for Resonance and Bleed, both cut. Equipment items, if needed, go under card F1. |

## CLOSE: the story is filed in canon

These are story ideas. The old issue is a thin pointer to an `ideas/entries/` file (the epic #25 says so itself), and the story half has been imported into canon.

| Issue | Title | Why |
|---|---|---|
| [#26](https://github.com/Garsondee/blank-inheritance/issues/26) | [Intel] Claimants roll Recall Knowledge against PCs — the Watcher learns the party's skills and saves through play | Filed: D072 imports 'children rolling Recall Knowledge' as a Watcher fact. The wiring into a combat AI is part of card S. |
| [#27](https://github.com/Garsondee/blank-inheritance/issues/27) | [Intel] Watching alien intelligence that logs player tactics and adapts combat AI to counter them | Filed: D072 imports the Watcher's hard gate ('it knows only what it has seen'). |
| [#31](https://github.com/Garsondee/blank-inheritance/issues/31) | [Antagonists] Antagonist structure: fey-aliens + human cicada-cult allies, required moral complexity | Filed: D077 (the antagonists' reserved twists; Cicada's moral complexity). |
| [#32](https://github.com/Garsondee/blank-inheritance/issues/32) | [Antagonists] Cicada motif — civic symbol and antagonist logo | Filed: D077 (Cicada's civic reverence), `canon/world/cicada.md`. |
| [#33](https://github.com/Garsondee/blank-inheritance/issues/33) | [Antagonists] Mitflits and Anabala — stranded star-farers and a centuries-old hybrid lore NPC | Filed: `canon/world/mitflits.md` and `canon/world/anabala.md` (D072, D074). |
| [#34](https://github.com/Garsondee/blank-inheritance/issues/34) | [Antagonists] Golarion grounding: our own 1950s alternate-history branch | Filed: `canon/world/era.md` (D074) and D077 ('Golarion's 1950s branch'). |
| [#52](https://github.com/Garsondee/blank-inheritance/issues/52) | [Antagonists] Gap-derived tech explains the setting's uneven tech level, and why the Watcher reads comms trivially | Filed: D077 ('how ship technology explains the era', four facts). |
| [#53](https://github.com/Garsondee/blank-inheritance/issues/53) | [Intel] The Watcher reads every private message and action on the party's phones | Filed: D072 ('native to the phones', children as eyes). |

## CLOSE: stale repo-hygiene findings

Overnight-sweep findings (2026-09-19) that have since been fixed, overtaken or outlived.

| Issue | Title | Why |
|---|---|---|
| [#188](https://github.com/Garsondee/blank-inheritance/issues/188) | main-school-complex.json bibleRef still null; bibleRef path format inconsistent across data/locations | `ideas/story/bible/` no longer exists (the bible is quarantined; D076/D077), so there is nothing for `bibleRef` to point at. |
| [#190](https://github.com/Garsondee/blank-inheritance/issues/190) | lore-library.json hasn't been touched since 2026-09-13 — missing ~20+ newer documents | D076 settled it: `lore-library.json` is 'index only', and the story in each document is imported from the documents themselves. |
| [#191](https://github.com/Garsondee/blank-inheritance/issues/191) | Two live-Foundry sessions (2026-09-17, 2026-09-18) not yet pulled into harvest/sessions/ | The two dated sessions were test sessions on the local Foundry (`module/blank-inheritance/storage/sessions` now holds nine). No real table has met. `sync-harvest` runs when one does. |
| [#192](https://github.com/Garsondee/blank-inheritance/issues/192) | rules-search index (srd-index.json) has no automated freshness check against reference/srd | The SRD mirror is static and gitignored (`reference/`), so a freshness test could only ever run on this machine. Low value; closing. |
| [#198](https://github.com/Garsondee/blank-inheritance/issues/198) | The 14 c1s artwork files are load-bearing for nine live Scene backgrounds and cannot be deleted yet | Very likely resolved by `core/world-sync.mjs` (refreshes and retires scenes) and `scene-set.json` using `c1e` ids. **Not checked against the live server.** Auto-sync never prunes, so the 14 old files may still sit there harmlessly. `npm run deploy:check` will say. |

## CLOSE: epics and scaffolding replaced by the board

Tracking shells for work that is built, or that the beads epics now carry.

| Issue | Title | Why |
|---|---|---|
| [#25](https://github.com/Garsondee/blank-inheritance/issues/25) | EPIC — Campaign & Narrative Idea Backlog: worldbuilding, antagonist intelligence, AI-assisted session co-creation, and player-facing devices | A tracker for the idea backlog; its own text says `ideas/entries/` stays canonical. Every sub-issue is triaged on this page. |
| [#102](https://github.com/Garsondee/blank-inheritance/issues/102) | EPIC — Foundry module production line: from a provably-built scene to a full collaborative-writing + play-aid module | The module production line: its phases are built (Stage 1, sync, console, phone, audio) or moved. Closed phase by phase above. |
| [#118](https://github.com/Garsondee/blank-inheritance/issues/118) | EPIC — The Claude-to-Foundry content pipeline: verified push to mid-session live sync | Content pipeline epic: #112, #113, #114 done; #82/#81 closed; #115, #116, #133 closed above; #117 is bi-lfb.2. |
| [#119](https://github.com/Garsondee/blank-inheritance/issues/119) | EPIC — V2 console: the campaign interface, built in Foundry | V2 console epic: stages 0 to 3 and 5 built; the rest is under card F2 (combat UI) and card E (the day ring's board). 'Open until a GM has run a real scene' is bi-lfb.2, the dry run. |

## MOVE onto an existing card (no new card)

Real work, but it belongs on a card that already exists. Close the issue with a pointer, and add the line to that card.

| Issue | Title | Why |
|---|---|---|
| [#138](https://github.com/Garsondee/blank-inheritance/issues/138) | Scene brief: declining a mandatory beat, and per-player-repeated beats | Two authoring gaps (a declined mandatory beat has no authored outcome; a beat repeated per player has no worked example). `canon/reread.md` does not cover either. **Fold into bi-bm3.1 (Decide: what 'ready' means for a scene).** |

## MOVE: card S, iced. Combat AI and battle simulator

One iced card. The personnel-scale simulator is built and tested (`personnel-engine/search/` holds chance, expectiminimax, mcts, mcts-puct and trap-insurance) but nothing on the launch board needs it, and nothing outside `tools/` consumes it. The issues below are its roadmap, stage by stage, plus its known bugs. They close with a pointer to the one card.

| Issue | Title | Why |
|---|---|---|
| [#3](https://github.com/Garsondee/blank-inheritance/issues/3) | EPIC — Combat AI: from a one-move-ahead evaluator to Monte Carlo Tree Search and learned play | The epic. Becomes the card, with the stage list as its checklist. |
| [#7](https://github.com/Garsondee/blank-inheritance/issues/7) | Stage 2: dice in the tree — expected-value vs. chance nodes vs. open-loop sampling | Stage 2: dice in the tree. Enumerated chance nodes already built for the oracle and trap insurance; wiring into MCTS and open-loop rollouts open. |
| [#8](https://github.com/Garsondee/blank-inheritance/issues/8) | Stage 2: rollout policy and leaf evaluation — reuse decide() and evaluateState, don't replace them | Stage 2: rollout policy and leaf evaluation. Unstarted. |
| [#9](https://github.com/Garsondee/blank-inheritance/issues/9) | Stage 2: teams, initiative order, and tree reuse across the 3-action turn | Stage 2: teams, initiative and tree reuse. Mostly built; the unconscious-recovery chance node is open. |
| [#11](https://github.com/Garsondee/blank-inheritance/issues/11) | Stage 2: the two-mode split — fast greedy for tournaments, deep search for the table | Stage 2: the greedy-versus-search two-mode split. |
| [#12](https://github.com/Garsondee/blank-inheritance/issues/12) | Stage 3: priors and progressive widening — use the greedy evaluator to focus the search (PUCT) | Stage 3: PUCT priors and progressive widening. Built; tuning open. |
| [#13](https://github.com/Garsondee/blank-inheritance/issues/13) | Stage 3: opponent models from the archetype library — search against how the enemy actually plays | Stage 3: opponent models from the archetype library. |
| [#14](https://github.com/Garsondee/blank-inheritance/issues/14) | Stage 3: calibrate evaluateState to real win probability | Stage 3: calibrate `evaluateState` to win probability. |
| [#15](https://github.com/Garsondee/blank-inheritance/issues/15) | Stage 3: parallel search on the existing worker pool (root parallelization) | Stage 3: parallel search on the worker pool. |
| [#16](https://github.com/Garsondee/blank-inheritance/issues/16) | Stage 4: a learned value function — first re-learn the weights honestly, then a compact model | Stage 4: a learned value function. |
| [#17](https://github.com/Garsondee/blank-inheritance/issues/17) | Stage 4: Expert Iteration — let search teach the evaluator, then let the evaluator sharpen the search | Stage 4: expert iteration. |
| [#18](https://github.com/Garsondee/blank-inheritance/issues/18) | Stage 5: grow the action vocabulary in priority order — a search is only as strong as the moves it can consider | Stage 5: grow the action vocabulary (reactions partly done). |
| [#19](https://github.com/Garsondee/blank-inheritance/issues/19) | Stage 6: measure every search policy with the ladder already built — acceptance bar declared in advance | Stage 6: measure every policy with the ladder. |
| [#22](https://github.com/Garsondee/blank-inheritance/issues/22) | Stage 3: MCTS-minimax hybrid — shallow exact search at the root so the tree can't fall into the trip-pile-on class of trap | Stage 3: the MCTS-minimax hybrid. Core built; the 10-position trap corpus open. |
| [#23](https://github.com/Garsondee/blank-inheritance/issues/23) | Stage 2: search-state performance — clone vs. copy-on-write vs. apply/undo, transposition keys, node pooling | Stage 2: search-state performance. |
| [#66](https://github.com/Garsondee/blank-inheritance/issues/66) | XP-budget-driven encounter generator for a party of six | Phase 5: XP-budget encounter generator for six PCs. |
| [#67](https://github.com/Garsondee/blank-inheritance/issues/67) | The experiment: fixed 6-PC party vs randomized opposition across every threat tier | Phase 5: the experiment. **If Ingram wants a numbers check on the Flood Tunnel fight before Session 1, #66 and #67 are the route to it; otherwise the playtest rig covers feel.** |
| [#68](https://github.com/Garsondee/blank-inheritance/issues/68) | EPIC — Real encounters: can this AI actually play a level-1 SF2E party? | Epic 'can this AI play a level-1 party'. Phases 0 to 4 done (#65 is no longer open); only #66 and #67 remain. |
| [#142](https://github.com/Garsondee/blank-inheritance/issues/142) | areaAttack has no visual feedback or contact-detection in the artifact replay viewer | Sim bug: no replay-viewer feedback for `areaAttack`. |
| [#143](https://github.com/Garsondee/blank-inheritance/issues/143) | Tournament runner: make the scenario builder swappable (personnel-mirror vs personnel-complex-battle) | Sim gap: tournament runner hardwired to the mirror scenario. |
| [#156](https://github.com/Garsondee/blank-inheritance/issues/156) | Area attacks: the Interact action to draw a stowed/worn item isn't charged | Sim rules gap: Interact to draw a grenade is not charged. |
| [#157](https://github.com/Garsondee/blank-inheritance/issues/157) | No hand/equipment-state tracking — grenades and Trip/Shove/Grapple never check for a free hand | Sim rules gap: no hand-state tracking. |

## MOVE: card F1, iced until the day after Session 1. Frames and vehicles as PC-grade sheets

Real and decided, but it blocks Episode Two, not Episode One (#196 says so). Promote it the moment Session 1 is played.

| Issue | Title | Why |
|---|---|---|
| [#196](https://github.com/Garsondee/blank-inheritance/issues/196) | Frames and vehicles as PC-grade sheets, linked to their pilot in Foundry | Decided 2026-09-20 (`open-questions.json#vehicle-and-frame-rules-model`). Episode Two's Familiarisation and First Contact scenes assume it. Becomes the card. |
| [#35](https://github.com/Garsondee/blank-inheritance/issues/35) | [World] Mech physical classification, Frame equipment, and student vehicle tiers | Mech classification, Frame equipment and student vehicle tiers: the equipment lists of #196. The 2x2 / 1x1 / 3x3 grid convention is already decided. |

## MOVE: card F2, iced. Frame-scale combat at the table

Ideas for how Frame-scale fights look and play. Nothing here is designed against the lockstep Frames, and the combat UI items were written against the cut Resonance and ground-role systems. Revisit once F1 exists.

| Issue | Title | Why |
|---|---|---|
| [#29](https://github.com/Garsondee/blank-inheritance/issues/29) | [Intel] Vision as a core chassis axis — Frames are blind giants, vehicles are their eyes | Vision as a chassis axis (Frames blind, vehicles the eyes). Needs rewording now that the Sensor Operator role is cut. |
| [#30](https://github.com/Garsondee/blank-inheritance/issues/30) | [Intel] Foundry scene vision restricted per-player, plus a recon point-and-highlight tool | Per-player vision and a recon marking tool. Same caveat. |
| [#36](https://github.com/Garsondee/blank-inheritance/issues/36) | [World] World map / satellite-scale combat with defensible assets | City-scale combat map with defensible assets. 'One vector model at two scales' is decided; the named assets are not. |
| [#37](https://github.com/Garsondee/blank-inheritance/issues/37) | [World] Civilian-protection combat layer | Civilian-protection layer. The medic part leaned on a cut ground role. |
| [#121](https://github.com/Garsondee/blank-inheritance/issues/121) | Turn state machine, on-deck indicator, and the permissions plate | Turn state machine, on-deck indicator. The permissions-plate half names Resonance and Bleed (cut); the on-deck and Trigger-state half is still sound. |
| [#122](https://github.com/Garsondee/blank-inheritance/issues/122) | Per-MAP Strike buttons and the full action bar | Per-MAP Strike buttons and the action bar. No such buttons exist in the module yet; sf2e already computes MAP. |
| [#128](https://github.com/Garsondee/blank-inheritance/issues/128) | Dual-scale costume swap: one GLASS screen, one PAPER screen | Dual-scale costume swap (GLASS for Frame scale, PAPER for personnel). |

## MOVE: card E, iced. Days, downtime and the strategy layer

The Chapter 2 economy: what the players do between scenes. Episode Two names the Board, so this is wanted soon after Session 1 but not before.

| Issue | Title | Why |
|---|---|---|
| [#38](https://github.com/Garsondee/blank-inheritance/issues/38) | [World] Contact Pool curve retuning — quiet week start, near-certain by week's end | Contact Pool curve retune (`data/campaign/config.json#contactPool`, active from Day 7). |
| [#130](https://github.com/Garsondee/blank-inheritance/issues/130) | V2 console stage 4: the segment resolution queue and transition ceremony | Commit-then-resolve queue for a day segment. The ring's transition ceremony hook exists (`core/day-ring.mjs`, `foundry/campaign-state.mjs`); the queue does not. |
| [#134](https://github.com/Garsondee/blank-inheritance/issues/134) | Strategy layer: five tracks, Clearance rungs, the Observer's turn | The strategy layer (`design/strategy-layer.md`): Standing, Clearance rungs, bonds, the Observer's turn. Design only, Layer 3 in `design/design-layers.md`. **Written 2026-09-09, before the 2026-09-20 slimming, so it needs re-reading before anyone builds on it.** |
| [#149](https://github.com/Garsondee/blank-inheritance/issues/149) | [World] Group convergence on a shared downtime pick — venue voting, resolution logic, cross-session unlocks | Group convergence on a shared downtime pick (Night Out voting and prerequisite gating). Her own words, verbatim in the issue. |
| [#154](https://github.com/Garsondee/blank-inheritance/issues/154) | [World] Location discovery, tiered destinations, and risk/reward recovery | Location discovery and risky recovery. Partly built as haunts (`design/haunts.md`, Discovery; the Magic Show). The lucky-dip box and 'legendary' tier are open. |

## MOVE: card P, iced. The phone, correspondence and between-session contact

What is left of the phone ecosystem after Snake, Pet, Fortune, the Session Log and the notebook shipped. Resonance ticker and Bleed corruption are cut; the Hero Points lamps are already on the player deck (`core/deck-layout.mjs`).

| Issue | Title | Why |
|---|---|---|
| [#46](https://github.com/Garsondee/blank-inheritance/issues/46) | [Devices] Phone app suite — the specific things living on the personal comm device | Phone app suite: attack alert with staggered delay, bulletin board, contact list still open. |
| [#48](https://github.com/Garsondee/blank-inheritance/issues/48) | [Devices] In-universe correspondence & negotiation system (players ↔ GM/Claude via Journals) | Correspondence and negotiation via Journals (players write, replies come next session). |
| [#49](https://github.com/Garsondee/blank-inheritance/issues/49) | [Devices] In-scene character portrait frames — faction theming, comms-light notifications, NPC flavor dialogue | Portrait frames with a comms light. The portrait half is superseded by Stagecraft cards; the comms light only matters if correspondence is built. |
| [#91](https://github.com/Garsondee/blank-inheritance/issues/91) | Scope and build the phone app-suite v1 — including three apps not yet tracked anywhere: Hero Points, shopping, news | Phone v1 scope plus shopping and news apps. Hero Points part is already done by the deck. |
| [#94](https://github.com/Garsondee/blank-inheritance/issues/94) | Build the in-universe correspondence system (two-way NPC messaging via rigged Journals) | The build pass for correspondence. |
| [#95](https://github.com/Garsondee/blank-inheritance/issues/95) | Build in-scene portrait frames with the comms-alert light | The build pass for portrait frames with the comms-alert light. |
| [#97](https://github.com/Garsondee/blank-inheritance/issues/97) | Extend character intake into a recurring per-chapter check-in survey | Per-chapter check-in survey. Needs the induction questions (bi-se9) to exist first. |

## MOVE: card A, iced. Audio extras

The launch need (the music is on the server and plays) is bi-lfb.1. These are the extras.

| Issue | Title | Why |
|---|---|---|
| [#51](https://github.com/Garsondee/blank-inheritance/issues/51) | [Devices] Mech radio-chatter audio system (ElevenLabs + spatial/proximity) | Mech radio chatter (ElevenLabs, ATC style, degrading with damage). A Frame feature, so after F1. |
| [#100](https://github.com/Garsondee/blank-inheritance/issues/100) | Mech radio-chatter audio system | The build pass of the same. |
| [#110](https://github.com/Garsondee/blank-inheritance/issues/110) | Build the static outro: scene + bound playlist, cued from the GM panel | A static outro scene with a bound playlist. Her opening-titles plan defers the outro to 'one looping video with credits over it' (`design/opening-titles.md`), so it may sit under epic bi-anl instead. |
| [#163](https://github.com/Garsondee/blank-inheritance/issues/163) | Audio system: the pieces deliberately left unbuilt (review UI, marker authoring, real content) | Audio pieces left unbuilt: review UI for 398 assets, marker authoring by tapping, positional ambience. Comfort features, not blockers. |

## MOVE: card T, iced. Stage: the next round

Stagecraft is deployed and in use in Episode One. Batch 1 (names) is done.

| Issue | Title | Why |
|---|---|---|
| [#211](https://github.com/Garsondee/blank-inheritance/issues/211) | Stage, next round: names, who's there, light, personality | Batches 2 and 4 (channels, private reveals, raise a hand, signature entrances) iced as card T. **Batch 3 (hours, darkness, light) belongs on existing card bi-bm3.28, which already says it is folded into this issue; add the checklist there.** The issue lists four questions waiting on Ingram. |

## MOVE: one decision card

A one-minute decision for Ingram, with a recommended answer. It is the only new P2 item on this page.

| Issue | Title | Why |
|---|---|---|
| [#212](https://github.com/Garsondee/blank-inheritance/issues/212) | Foundry sends players every document: GM-only vaults are not secret from developer tools | Foundry sends every player every document, so GM-only vaults are not secret from browser developer tools. D055 and D057 already assume option 1 (privacy is UI-level only), and CLAUDE.md says Stagecraft needs 'no spoofing or security worries for a table of friends'. **Recommend: accept (option 1) and record it. Put it under bi-lfb (the table) as 'Decide: accept that players' browsers can read GM-only data'.** |

## The proposed new cards

Created by bi-cy2.3 after Ingram's yes. Each carries `external_ref gh-<lead issue>`, lists the other issue numbers in its description, and the iced ones are deferred until 2027-02-06 (the day after Session 1) with the label `icebox`.

| Card | Proposed title | Lead issue | Folds in | Parent | State |
|---|---|---|---|---|---|
| S (bi-1ij) | Combat AI and battle simulator | #3 | 22 issues (the stages, the experiment, the sim bugs) | none (icebox) | deferred to 2027-02-06 |
| F1 (bi-e8j) | Frames and vehicles as PC-grade sheets | #196 | #35 | none; becomes the Episode Two epic's first card | deferred, promote after Session 1 |
| F2 (bi-cng) | Frame-scale combat at the table | #128 | #29, #30, #36, #37, #121, #122 | none (icebox) | deferred |
| E (bi-i2p) | Days, downtime and the strategy layer | #134 | #38, #130, #149, #154, #208 phase 4 | none (icebox) | deferred |
| P (bi-o91) | The phone, correspondence and check-ins | #46 | #48, #49, #91, #94, #95, #97 | none (icebox) | deferred |
| A (bi-ohr) | Audio extras | #163 | #51, #100, #110 | none (icebox), or bi-anl for #110 | deferred |
| T (bi-e4q) | Stage: channels, private reveals, signature entrances | #211 | batches 2 and 4 | none (icebox) | deferred |
| D (bi-lfb.8) | Decide: accept that players' browsers can read GM-only data | #212 | none | bi-lfb | open, `human`, recommended answer: accept |

Open question for Ingram: there is no epic for work after Session 1, so the iced cards sit parentless under the `icebox` label (`bd list --status deferred` shows them). If she would rather have one epic called 'After Session 1' to hold them, that is one extra card.

## How this was checked, and what was not

- Every open issue body was read in full, not judged from its title.
- Claims of 'built' were checked by finding the file in the working tree (named in each row). I did not run the code or the tests.
- Claims of 'cut' cite `data/campaign/open-questions.json` (`resonance-playability`, `bleed-playability`, `anchors-without-resonance`, `ground-roles-viability`, all resolved CUT 2026-09-20) or CLAUDE.md.
- Claims of 'filed in canon' cite the import decisions D072, D074, D076, D077 and the `canon/world` file.
- **Not checked:** the live Foundry server (so #198 is a reasoned guess); GitHub comment threads (a few issues mention a comment with further scope, notably #3, #20 and #18; I read only the bodies); the `ideas/entries/` files beyond their `status` field.
- The iced bundles lose nothing: closed issues remain readable on GitHub and each bundle card would list its issue numbers.

