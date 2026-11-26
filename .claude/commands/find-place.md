---
description: Find a real building on the map for a place the story needs, look at it, test the way there, and make it an official location (never drawn by hand)
argument-hint: "[what the place is for, and what it must be near]"
---

# Find a place — `$ARGUMENTS`

The design is `design/map-finder.md` (D120). Claude never draws a shape: every new place is a real building from the
map's data, adopted exactly as it stands. If Ingram picked a shape herself in the Location Editor and pasted it, use
`/register-location` instead: her pick wins.

Places are the Map Agent's (`.claude/rules/map.md`, `story/ledger/PROTOCOL.md` section 14). If this session is not the Map
Agent and one is running, send it the brief and stop there.

## 1. The brief

**Reuse before making:** look in `story/ledger/places.md` first (`node story/tools/plot.mjs places`, `places show <id>`). A
record that already is this place, or could be, wins over a new one; say so to whoever asked.

Before searching, write down in one or two lines: what happens there (the scene's needs), what it is (a use: `pub`,
`food`, `shop`, `home`, `workshop`, `worship`, `health`, `office`, `bath`, `civic`, `lodging`, `school`), how big, what it
must be near (the scene before it, a district), whether it faces a main road or a back street. Read what the plot says
about it first: the section of `story/DEPTH.md` that needs it, its card (`story/ledger/cards.md`), and any record of it in
`story/ledger/places.md`.

## 2. Ask the data, and look

- `npm run places -- uses --near <place> --within 600` when unsure what the area holds.
- `npm run places -- find --near <place> --within 600 --use <use> [--area 60-400] [--street back] [--in <region>] --image`
- **Read the picture** (`tools/map-finder/out/find.png`): painted streets, the sea, parks, what is round each candidate.
  The data can't see what the picture shows.
- `npm run places -- show <building> --image` on the best one to three.
- `node story/tools/plot.mjs places look <at-id>` draws the pick with the 2.0 places round it.

## 3. Test the way there

`npm run places -- route <previous place> <building>` from the scene before it, and from any other place the brief names.
An error (the sea, a network that stops short) rules a candidate out; a warning is said to her.

## 4. Record it, then make it official

**First, the place's record** in `story/ledger/places.md`: `node story/tools/plot.mjs places set <at-id> --stands "building
<id>" [--meant "..." --about "..."]`, the `about` line with GM-only secrets kept out of it, then `places valid <at-id>
--checked "what was checked"`. Reply to whoever asked with the place id. This is the whole job until the place's first
scene is built.

**A place reaches the live map when its first scene is built** (stage 5 of the Boss's line, `story/TEAM.md`; D152, D154),
on the Boss's or Ingram's word, because the auto-sync carries `data/` to the live server on its own. Then:

`npm run places -- adopt <building> --id <kebab-id> --name "<Name>" --kind <kind> [--tags a,b] [--scene <scene-set id>] --from <previous place>`
(`--dry-run` first if unsure). It writes the location (drafted, the exact outline, LF, its region found and the region's
list updated), places the scene if asked (only when Ingram or the Boss has said which scene), and routes the arrivals again.
Name the location for the building, not for its first scene, when more than one scene uses it.

Then:
- Add the `map:` line to the place's record: `places set <at-id> --map "<location id> (<Name>), the live map's place there"`
  (its status stays valid). A 2.0 scene sited here passes the story's places check only when the record names the location
  on that line, cites the scene's section, and is valid or off the map.
- Give the location file's `lore` only what the plot and the record say (`--fields`, or edit it).
- **Anything new about the story** that the place turned up (a name, who is there, what happens there): it is the Plot
  Agent's, and `story/DEPTH.md` has one pen. Send it to the Boss for the Plot Agent; never write it there yourself.
- `node story/tools/plot.mjs check` (0 errors) and `npm run journeys` if a scene was placed.
- Read `git diff --stat` and check every file you touched is still LF.
- Never use a real business's name from the map data in the story.
- **Do not commit or deploy.** Only the Boss commits (D155): send it one line with the place, its id and the files to commit.

## 5. Tell her

Send the contact sheet and the close-up, the route times from the scene before, and any warnings. She can move it in the
Location Editor; her pick always wins.
