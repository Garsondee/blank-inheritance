# Quarantine

The old plot's material, and the instructions of its era, retired for Blank Inheritance 2.0 (D154, from 22 November
2026; card bi-a67.1 on the board). Nothing here is read by default, cited for 2.0, or built. It stays for history, and
for looking up how an old tool or module part worked. Old material is a possible pathogen
(reviews/plot-2.0/ledger/PROTOCOL.md, section 2). The story hook keeps this folder read-only to Claude's file tools.

- `CLAUDE-2026-11-22.md`: the project instructions as they stood before 2.0, word for word.
- `claude-commands/`: the old plot's slash commands, retired on 23 November 2026: `/lore` and `/plot` (canon's filing
  rules), `/signoff` (the Sign-Off), `/narrative` (the Narrative Agent, with its output style in
  `claude-output-styles/`), and `/debrief` (canon reports: it is rebuilt for 2.0 when play begins, around PROTOCOL
  section 12's reaction pass).
- `tests/`: tests that only held a retired feature (`narrative-agent.test.mjs`).

## The old plot leaves the build (D154 step 2, 23 November 2026; card bi-a67)

Everything below moved with `git mv` to the same path under `old-plot/`, so the world sync retires its documents into
"Old plot (retired)" folders (never deletes them; `module/blank-inheritance/scripts/core/retire.mjs`). Led by the NPC Agent,
each group confirmed by its owner.

- **People** (NPC Agent): `data/npcs/` (86; the folder stays with a README), `data/campaign/npc-roster.json` (an empty roster
  stays in its place), `data/campaign/actor-notes.json` (regenerated empty), the six TEST ONLY kids in `data/characters/kids/`.
- **Places** (Map Agent): 199 of `data/locations/` (the 42 regions and the seven 2.0 sites stay).
- **The GM Book** (Book Agent): `canon/book/c1e1`, `c1e2`, `haunts`, `cast.md`, the old `canon/book/index.json`;
  `data/book/c1e1.json`, `c1e2.json`, `haunts.json`; `tools/book/playthrough.mjs`, `import-haunts.mjs`.
- **Scenes and stages** (Stagecraft and Scene Agent): the full old `data/campaign/scene-set.json` and
  `module/blank-inheritance/stagecraft/stages.json` (the live ones keep the six test beds, the-city hub and the lobby landing);
  `tools/stagecraft/episode-check.mjs`, `preview-episode.mjs`, `foundry-npc-check.mjs`; old scene-geometry judgements and shots.
- **The old canon play material** (NPC Agent, the Boss's go): `canon/scenes`, `challenges`, `encounters`, `subsystems`,
  `objectives`, and their data copies `data/scene-briefs`, `challenges`, `encounters`, `subsystems`, `objectives`, plus
  `data/episodes` (Episodes One and Two). canon/world, plan, threads, questions, decisions, sources, ideas and core stay; the story
  check accepts a citation of a scene retired here (`tools/story/lib.mjs`, `model.retiredScenes`;
  `test/story/retired-scenes.test.mjs`).
- **The two old demos**: `module/blank-inheritance/scripts/foundry/demo-runner.mjs` as it was (the runner stays, with no demo).
- **The playtest rig's defect** `plant-dc-changed`: `tools/playtest/defects/defects.json` as it was (the live file keeps it
  under `_retired`, to be re-anchored on the first 2.0 page with a DC and a Secret).
- **Tests** (`tests/`): those that only held old content, whole (among them `tier2-npc-stats-corpus`, `tier1-scene-set`,
  `tier2-objectives-canon`, and the 25 scene-brief, episode and haunt corpora); and, for each test file that keeps its tests of a
  mechanism, its full original from before its old-content cases were taken out. Mechanism tests moved onto fixtures:
  `test/fixtures/content-sync/`, `test/fixtures/story/cast.md`, `test/fixtures/book/`, `test/fixtures/objectives/`.
