---
description: Find a real building on the map for a place the story needs, look at it, test the way there, and make it an official location (never drawn by hand)
argument-hint: "[what the place is for, and what it must be near]"
---

# Find a place — `$ARGUMENTS`

The design is `design/map-finder.md` (D120). Claude never draws a shape: every new place is a real building from the
map's data, adopted exactly as it stands. If Ingram picked a shape herself in the Location Editor and pasted it, use
`/register-location` instead: her pick wins.

## 1. The brief

Before searching, write down in one or two lines: what happens there (the scene's needs), what it is (a use: `pub`,
`food`, `shop`, `home`, `workshop`, `worship`, `health`, `office`, `bath`, `civic`, `lodging`, `school`), how big, what it
must be near (the scene before it, a district), whether it faces a main road or a back street. Read the place's canon
first if it has any (`story research <id>`), and what the scene says about it.

## 2. Ask the data, and look

- `npm run places -- uses --near <place> --within 600` when unsure what the area holds.
- `npm run places -- find --near <place> --within 600 --use <use> [--area 60-400] [--street back] [--in <region>] --image`
- **Read the picture** (`tools/map-finder/out/find.png`): painted streets, the sea, parks, what is round each candidate.
  The data can't see what the picture shows.
- `npm run places -- show <building> --image` on the best one to three.

## 3. Test the way there

`npm run places -- route <previous place> <building>` from the scene before it, and from any other place the brief names.
An error (the sea, a network that stops short) rules a candidate out; a warning is said to her.

## 4. Make it official

`npm run places -- adopt <building> --id <kebab-id> --name "<Name>" --kind <kind> [--tags a,b] [--scene <scene-set id>] --from <previous place>`
(`--dry-run` first if unsure). It writes the location (drafted, the exact outline, its region found and the region's list
updated), the canon place file `canon/world/<id>.md`, places the scene if asked (only when Ingram has said which scene),
and routes the arrivals again.

Then:
- File what the story says about the place with `/lore` (canon, by the filing rules), and give the location file's `lore`
  only what canon says (`--fields`, or edit it).
- `node tools/story/story.mjs check` (0 errors) and `npm run journeys` if a scene was placed.
- Never use a real business's name from the map data in the story.

## 5. Tell her

Send the contact sheet and the close-up, the route times from the scene before, and any warnings. She can move it in the
Location Editor; her pick always wins.
