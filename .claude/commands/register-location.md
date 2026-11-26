---
description: Register a place Ingram picked in the Location Editor (pasted "Copy for Claude" JSON plus her brief): fill in the details and do every other step, end to end
argument-hint: "[her brief, if not already in the message]"
---

# Register a location — `$ARGUMENTS`

Ingram picks a shape in the Location Editor, presses **Copy for Claude**, and pastes the JSON with a few words (`design/location-editor.md` section 14).
**Do all the rest, in one go, without asking permission for the steps below.** Ask only about a genuine creative fork (a name she has not given, a
story fact in conflict), and even then bring a best-shot draft and carry on with it marked as proposed. Questions for her go to the Boss, with their
context (`story/TEAM.md`).

Places are the Map Agent's (`.claude/rules/map.md`, `story/ledger/PROTOCOL.md` section 14). If this session is not the Map Agent and one is running,
send it the paste and her brief, and stop there.

## 1. Understand what was asked

- Read the paste: `items[].adoptedFrom` (the real building), `geometry` (map-image px), `containedIn` (its district, and any existing place it
  sits on), `nearest`, `drawingFor` (the slot she was working from, often not what this paste is for: her message decides).
- **Is it a new place, a place that was mislabelled, or an existing place changed?** A paste that sits on an existing location
  (`containedIn` names a site) usually means *that* place is wrong: use `--retire <old-id>` and say so. `saved: true` means edit
  `data/locations/<id>.json` directly.
- **Reuse before making** (`.claude/rules/map.md`): look in `story/ledger/places.md` for a record that is already this place (`node story/tools/plot.mjs
  places`, `places show <id>`). If there is one, this paste is where it stands: it gets that record's words and its `map:` line.
- Find what the place is for: the section of `story/DEPTH.md` that needs it, its card (`story/ledger/cards.md`), `data/campaign/scene-set.json`, the NPC
  files. **Write only what those already say.** The place gets the plot's words, never new story. A name she did not give is yours to propose: mark it
  open (`data/campaign/open-questions.json`, `namingPlaceholderRef`), do not hide it.
- Look at it when the shape is odd: `crop.py` or a labelled crop of `artwork/in-tray/campaign-map.png` with the neighbours drawn
  (`node story/tools/plot.mjs places look <id>` draws a place with the 2.0 places round it).

## 2. Write the form

A JSON file of fields in the scratchpad (never in the repo): `name`, `kind` (commercial / civic / transport / military / residential ...),
`tags`, `rank` (design/location-rank.md), `depth` (design/location-depth.md: a place a scene runs in is `scene` or `standing`, colour is `named`),
`lore.summary/playerFacing/gmOnly`, `scene.hooks/activities`, `npcRefs`, `episodeRefs`, `assetRefs` (the scene brief id that uses its art),
`playlistRefs`, `note` (what it is and where it came from; keep the old text of anything it replaces), `namingPlaceholderRef`.
The `lore` fields carry only what `story/DEPTH.md` and the place's record say, with GM-only secrets in `gmOnly` alone.
Check the depth advice (`python -c` on `core/depth.py#check`): `missing` is yours to fix or to report.

## 3. Run it

```bash
node tools/location-sync/from-handoff.mjs <paste.json> --item N --id <new-id> --fields <fields.json> \
  [--scene <scene-set id> | --destination <brief>:<id> | --position <brief>:<which>] [--scene-note "..."] \
  [--retire <old-id>] [--within <region>] --dry-run
```

then again without `--dry-run`. It writes the location (drafted, exact outline, LF), lists it in its region's contents, places the scene in
`data/` alone, and retires the old place after proving nothing else names it (it reads `data/`, `gm-book/` and `story/ledger/places.md`).
Siting a scene is hers or the Boss's to decide: pass `--scene` only when her message, or the Boss, says which.

## 4. The rest of the work

- **The place's record in `story/ledger/places.md`** (PROTOCOL section 14): a new one, or the one you reused. `node story/tools/plot.mjs places set
  <at-id> --stands "building <id>" --map "<location id> (<Name>), the live map's place there" [--meant "..." --about "..."]`, the `about` line with
  GM-only secrets kept out, then `places valid <at-id> --checked "what was checked"`. Her pick is what was checked: say it was hers. A 2.0 scene
  sited here passes the story's places check only when this record names the location on its `map:` line, cites the scene's section, and is
  valid or off the map.
- **Anything about the story** (what a place IS, who is there, what happens there, a name she gave): it is the Plot Agent's, and `story/DEPTH.md` has
  one pen. Send it to the Boss for the Plot Agent, her words quoted verbatim, with what it touches. Never write it into DEPTH.md or its ledger
  yourself.
- Her words go first into the rants archive by the global rule (`~/.claude/rants/`), verbatim.
- Something stale that named the old state (a registry note, a scene-set blurb, a place record): fix it.
- `npm test` (the corpus tests validate the new file's schema), `python -m unittest` in `test/location-sync` if the bridge changed.
- `npm run journeys`: the party can still walk every episode (`design/location-editor.md` section 16). A new or moved place can strand a scene (a
  token that would stand in the sea, a street network that stops short); it exits 1 on an error, and `--notes` lists what a place being an area, a
  detour or a slow walk costs. Fix an error, or say it in the report.
- Read `git diff --stat` and check every file you touched is still LF.
- **Do not commit or deploy.** Only the Boss commits (D155); the auto-sync watcher carries `data/` to the live server on its own, so a new location
  reaches the live map once the watcher runs (the Boss may have paused it). Send the Boss one line: the place, its id, and the files to commit.
- Report in her terms: what the place is, what you proposed that she should check, what is still open.
