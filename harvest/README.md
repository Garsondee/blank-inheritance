# harvest/

Pulled off the live Foundry server by `node tools/module-sync/sync-harvest.mjs`.
Read-only in that direction: nothing here is ever pushed back.

- **`sessions/<date>.json`** — the Director's own log bar, one file per real-world
  day. What the GM typed while running the game: what a moment *meant*, which is
  the one thing no amount of mechanical logging can reconstruct. Tracked in git.
- **`chat-<date>.json`** — every chat message Foundry's own log recorded that
  day, normalized by `module/blank-inheritance/scripts/core/chat-export.mjs`
  (real `@Check` roll outcomes, bare `@Actor`/`@Item`/`@UUID` references, plain
  text otherwise). Written flat under `storage/` on the server (no `chat/`
  subfolder — see that file's own header for the real, live-found Foundry bug
  this sidesteps), so it lands flat here too once pulled. Tracked in git for now,
  same reasoning as `sessions/` — reconsider if it turns out too voluminous.
- **`book-state-<date>.json`** — the GM Book's run state (flags, choices, how each
  scene landed, rolls, clocks, attitudes) as it stood at the end of that day, written
  by `foundry/book.mjs` a moment after every change. A world setting never leaves the
  server, so this is how a debrief learns what the evening set (design/session-cycle.md).
  Flat under `storage/` for the same reason as the chat logs. Tracked.
- **`session-notes/`** — Ingram's end-of-session notes from the GM Book's notepad, one evening per
  `<date>.json` (as saved) and `<date>.md` (her notes word for word, then what went live, ticked, ended and
  rolled). Brought home by `npm run notes` (design/session-notes.md); read the newest first when planning the
  next evening. Tracked.
- **`scene-edits/`** — every edit Ingram makes in the Scene Runner's edit sheet,
  byte for byte as it came off the server (hash-checked), pulled and merged by
  `tools/scene-edits` (design/scene-edits.md). Tracked in git: the record of
  every correction she has made, and how she writes. Never hand-edited (the
  pre-edit hook refuses). `.merge.lock` here is gitignored.
- **`foundry-edits/`** — the latest copy of any document she edited directly
  in Foundry (an episode journal, a Papers handout), which the module kept
  instead of overwriting. Folded into the repo by hand. Tracked.
- **`inference/`** — `tools/module-sync/review-harvest.mjs`'s own output:
  `sessions/` + `chat-*.json` run through
  `module/blank-inheritance/scripts/core/harvest-inference.mjs`'s three-tier
  classifier (design/harvest-inference.md). Regenerable from the two sources
  above on demand (`node tools/module-sync/review-harvest.mjs [--date
  YYYY-MM-DD]`), gitignored like `test-reports/`.
- **`test-reports/`** — diagnostics written by the module's sync self-test.
  Regenerated constantly, gitignored.

This is a staging area, not an archive. Per `design/foundry-module-design.md` §4,
promoting anything from here into the canonical `data/` files is a deliberate
human step — "did the GM's version improve on the authored one" is a judgement
call, not a merge algorithm's job. `review-harvest.mjs`'s "RESOLVED" list and
disambiguation batch are exactly that judgement call made easier, never automatic.
