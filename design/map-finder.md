# The Map Finder: finding, choosing and making a place on the real map

Ingram, 2026-11-01 (D120): *"I don't mean drawing it which you are very bad at but rather finding a suitable location and
then selecting the correct and appropriate building shape and then filling out any of the data which is needed to make
things official. You might also need to automatically test how players would arrive at that location from the previous
one / other locations as required."*

Claude never draws a shape. Every new place is a **real building** from the map's own data, chosen by asking the data
questions, looked at in a picture of the painted map, adopted exactly as it stands, filled in, and tested by the game's
own router. The GM's own picks in the Location Editor still win: this is how Claude does the same job without her.

## 1. What the map knows

| Source | What it holds | Who reads it |
|---|---|---|
| `data/map/kurose.gpkg` | 232,420 real features with their OpenStreetMap tags: 175,738 buildings, roads, rail, land use, and 1,293 amenities and shops (restaurants, clinics, shrines, police boxes, baths...) | Python only (123 MB) |
| `data/map/buildings-index.json` | the 55,509 buildings on the painted map's land: id, building kind, area, outline in map pixels (1 px = 1 m) | the Location Editor, the finder |
| **`data/map/building-uses.json` (new)** | what each building is **used for**: the shop or amenity tag on the building, or on a point inside it (`restaurant`, `pub`, `clinic`, `shrine`, `convenience`...), and its storeys | the finder, the GM's improvised scenes |
| `data/locations/*.json` | every place the story already has (regions, sites, pins), with outlines in map pixels | everything |
| `data/map/travel-graph.json`, `land-grid.json` | the street, rail and ferry network, and where the land is | the router and the journey checks |
| `artwork/in-tray/campaign-map.png` | the painted map itself (12,400 px square) | the picture Claude looks at |

`building-uses.json` is made by `tools/location-sync/export_building_uses.py` from the store, the same way the buildings
index is (`--check` fails when it is out of date). A building's real business **name is never copied**: these are real
shops in a real city, and the story's places are its own. Only the use is kept.

## 2. The process (the routine is `/find-place`)

1. **Brief.** What the place is for, in plain words: a scene's needs (a back-street izakaya, a clinic that takes cash, a
   warehouse by the water), what it must be near (the previous scene, a district, the Directorate's ground), and how the
   players get there.
2. **Ask the data.** `npm run places -- find` with the use, the building kinds, a size, a district and a distance from a
   place. It returns a ranked list and a **contact sheet**: a picture of the painted map with each candidate outlined and
   numbered, the places the story already has labelled, and the start place marked.
3. **Look.** Read the picture. Painted streets, the sea, a park, a cluster of houses: what the data can't say, the picture
   shows. `places show <building>` gives one candidate close up with its neighbours.
4. **Test the way there.** `places route <from> <building>` routes it with the game's router (the same one that moves
   the tokens) from the previous scene's place and any other place the brief names: metres, minutes, by street or rail,
   and every warning the Journeys check gives (walking across water, a street network that stops short, a detour, too
   far for the story's clock).
5. **Adopt.** `places adopt <building> --id <id> --name ...` makes it official in one step:
   - `data/locations/<id>.json`, with the exact outline, `drafted`, through the same bridge a Location Editor drawing
     goes through (`from-handoff.mjs`, `apply_geometry.py`), its region found, and the region's contents list updated;
   - the canon place file `attic/canon/world/<id>.md` (`kind: place`, `names:`), which a scene must have to be set there;
   - optionally the scene placed at it (`--scene`), as the Location Editor's Story tab does;
   - the arrival test run again from every place named with `--from`, and printed.
6. **Show her.** The contact sheet and the close-up go in the reply, with the route times. She can move it in the
   Location Editor if she disagrees: her pick always wins.

## 3. The commands

`npm run places -- <command>` (`tools/map-finder/places.mjs`; the pure finder is
`module/blank-inheritance/scripts/core/place-finder.mjs`, shared with the GM's improvised scenes):

| Command | Does |
|---|---|
| `find [--near <place\|building\|x,y>] [--within 600] [--use pub,restaurant] [--kind commercial,retail] [--area 60-400] [--in <region>] [--free] [--limit 8] [--image <png>]` | ranked candidates, and a contact sheet if `--image` |
| `show <building> [--image <png>]` | one building: kind, use, storeys, area, region, the places around it, the nearest street, whether a place already sits on it |
| `route <from> <to>` | the journey, with the game's router and the Journeys checks; each end a place id, a building id or `x,y` |
| `adopt <building> --id <id> --name <name> [--kind --tags --summary --player-facing --gm-only --fields <json>] [--scene <slot>] [--from a,b] [--dry-run]` | the location, the region list, the siting, the arrival tests; the place's story goes in `story/ledger/places.md` |
| `adopt ... --no-canon` | the same: still accepted, and changes nothing. Until the canon cut (D189) adopt also wrote a canon place file, `attic/canon/world/<id>.md`, unless told this; it never does now |
| `adopt <building> --id <place> --resite [--note <why>] [--dry-run]` | moves a `drafted` place onto this building, keeping its id, its words and every link to it (scenes, travel points, canon); a promoted place or a region is refused. Before moving one, read its `authoring.note`: a place Ingram picked herself stays hers (the Paper Lantern, 2026-11-21) |
| `uses [--near ... --within ...]` | what uses exist around a point, to know what to ask for |

`--use` takes OSM's own words (`restaurant`, `pub`, `bar`, `cafe`, `fast_food`, `clinic`, `doctors`, `place_of_worship`,
`public_bath`, `police`, `convenience`, `supermarket`...) or a family: `food` (restaurant, cafe, pub, bar, fast food),
`drink`, `shop`, `health`, `worship`, `bath`, `civic`, `industry`, `lodging`, `school`.

## 4. How a candidate is ranked

Each building scores on plain things, and the score's reasons are printed beside it:

- **Its use matches** (the strongest signal), or its building kind fits the family when no use is tagged.
- **Its size fits** the asked range (a bar is not a 4,000 m² warehouse).
- **It is free:** no place in the story already sits on it (a site whose outline holds its centre, or one adopted from it).
- **It is near a street** the router can reach (its nearest network node within 40 m), so tokens can arrive.
- **It is close** to the `--near` place, if one was given, by distance on the map.
- **It is on land** in the painted map, inside the asked district.

## 5. Rules

- Never draw. A building is adopted as it stands; a place with no building (a square, a pier) is a pin at a point the
  finder gives.
- Never use a real business name from the data in the story.
- A place the GM already sited is never replaced without her word (`--retire` stays her call, as in
  `from-handoff.mjs`).
- Every new place gets its arrival tested from the scene before it, and the result is said.
- Story words about the place (what it is, who keeps it) go to canon by the filing rules; the location file's `lore`
  carries only what canon says.

## 6. Tests

`test/map-finder.test.mjs` (the scoring, the free check, the families, routing by building id),
`test/location-sync/test_building_uses.py` (the exporter keeps a use, drops a name, matches a point to its building).
