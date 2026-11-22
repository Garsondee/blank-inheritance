# The Atlas: one map tool, here and in Foundry

*Built 2026-11-21 (bd epic `bi-334`). Code: `module/blank-inheritance/scripts/core/atlas/` (the pure engine), `tools/atlas/` (the command line),
`foundry/atlas-dots.mjs` with additions to `foundry/location-draw-layer.mjs` and `foundry/location-editor.mjs` (the scene dots in Foundry),
`tools/location-sync/core/picture.py` and `tools/location-sync/sea_roads.py` (the painting).*

Ingram, 2026-11-21: *"consider how you might make a tool to make it easy for you to work with GIS data and to make life easy for you to be able
to use the map, check the map, edit the map, remove things, add things etc etc. ... Ideally every scene in the adventure would have a location on
the map (unless it's a dream sequence or something strange) and the player tokens will be travelling between each location between each scene, so
we need these systems to work well together so that this is smooth and reliable."* Then, seeing the scene dots: *"dragging a 'Scene' location from
one place in the city to a different building or different place might be a quick workflow for me too"*, and where: *"I'd like it to be in Foundry
... if I run into an issue I need to know if it works in Foundry primarily for sessions to run well. I honestly don't mind if you produce both, so
that we can change things here AND in Foundry."*

## 1. What it is

One engine with two faces. The engine holds the whole map as one model in one space (map px: 1 px = 1 m on the 12,400 px painting). Claude's face
is `npm run atlas` (look, ask, check, move, cut and join roads). Ingram's face is in Foundry: every GM Book scene is a dot on the Campaign Map that
she can drag onto another building. Both reach the same files through the same writers, so a change made in one is the change the other sees.

What it found and fixed on its first day: every map tool was reading an older copy of the painting (section 2); the road network the tokens ride
ran 76 stretches, 10.7 km, across open sea (section 6), and two Episode Two journeys rode one of them (Hangar Two to The Range went 4.5 km with
1.3 km over water; it is now 788 m by land).

## 2. The picture of record

The live Campaign Map scene is four quarter tiles of Ingram's hand-finished painting, uploaded to the Foundry data root's `assets/`
(`campaign-map-{nw,ne,sw,se}.webp`, the south-west repainted on 22 September). Their masters are `artwork/in-tray/campaign-map-{nw,ne,sw,se}.png`
(checked 2026-11-21 by downloading the live tiles: identical bar compression). `data/map/campaign-map.json`'s `image.parts` names them, where each
sits, and the hash of each master and of its served copy.

**Every tool reads the painting through `tools/location-sync/core/picture.py`** (`crop`, `full`, `verify`, a tile cache rebuilt when a quarter
changes), never through a path of its own: before this, `map-finder/render.py`, `location-sync/crop.py` and `landmask.py` all read the single export
`artwork/in-tray/campaign-map.png` of 14 September, older than her edits (breakwaters, the B6 expressway, a perimeter road on the runway pier). A test
fails if code names a campaign map image file again. The land grid and the module's fallback picture (`assets/scenes/campaign-map.webp`, 6,200 px,
for a world that builds the hub itself: `map-production/make_scene_image.py`, with `--check`) are made from it. `npm run deploy:probe` hashes the four
tiles the server serves against the manifest.

**When she repaints a quarter:** put the new PNG in place, re-hash it in the manifest (`picture.verify()` names it), upload its WebP and put that
hash in `served`, then `python tools/location-sync/landmask.py`, `python tools/location-sync/export_land_grid.py`,
`python tools/location-sync/sea_roads.py`, `python tools/location-sync/map-production/make_scene_image.py`, and `npm run atlas -- check`.
Her Photoshop master is `artwork/in-tray/Kurose_World_Map.webp`, a 3 GB `.psb` despite its name.

## 3. One model of the map

`core/atlas/model.mjs#buildAtlas(inputs)` joins, in map px: the buildings (`buildings-index.json`, `building-uses.json`), the road and rail graph
(`travel-graph.json` with `travel-edits.json` applied), the land (`land-grid.json`), the places (`data/locations`), the canon place files, the GM
Book's pages and where each happens, and the journeys between them. `tools/atlas/load.mjs` reads them from disk; Foundry fetches the same files.

**Where a scene happens has one home**: its Scene Set entry (`locationRef`, or `offMap: { reason }`), written only through
`core/siting.mjs#applySiting` (the Location Editor's Story tab, `tools/location-sync/siting.mjs`, and `atlas move`). A Book page reaches it through its
`backdrop` (the entry whose `briefRef` it names), exactly as the Book's own travel does (`foundry/book.mjs#goLiveTo` cuts to the backdrop's scene and
travels when that scene's `locationRef` differs). A haunt page also says `place:`; the check holds the two equal. A second place field on every page
was considered and refused: two fields would be two things to disagree.

**The journeys are the Book's**: each episode's pages in order, and the last page of one episode to the first of the next. (`npm run journeys`
still reports the older model built from `data/episodes`, whose scene lists predate the Book.) A token stands at a place's centroid, as
`foundry/travel.mjs` puts it.

Built on the module's own pure code (the router, `core/journey-checks.mjs#planLeg`, the place finder), so the Atlas, the GM Book and a token cannot
disagree.

## 4. Asking and looking

```
npm run atlas -- look <target> [--layers scenes,places,regions,roads,rails,buildings,routes,sea,names] [--width 1600] [--out <png>]
npm run atlas -- what <x,y>          the building, the places holding the point, the district, the nearest street, the scenes there
npm run atlas -- about <id>          a scene, place, building or way
npm run atlas -- scenes [<episode>]  every Book scene in play order and where it happens
npm run atlas -- route <from> <to> [--look]
```

A target is `all`, an episode (`c1e1`), a scene (a Book page id, a Scene Set id or a backdrop), a place id, a building id (16 hex), a way id, `x,y`,
`x,y,radius` or `box:x0,y0,x1,y1`. `look` writes a spec (`tools/atlas/look.mjs`) that `tools/atlas/render.py` draws over the picture of record;
pictures go to `tools/atlas/out/` (gitignored). Scene dots are numbered in play order (`h` for a haunt), coloured by episode and ringed red or amber
by their worst problem. `core/atlas/query.mjs` answers `what` and `about`.

## 5. The check

`npm run atlas -- check [--area picture|roads|scenes|places|journeys] [--all] [--json]` (`core/atlas/checks.mjs`):

- **picture**: the quarters on disk are the ones the manifest hashed.
- **roads**: no stretch over painted open sea is still ridden (the audit, section 6); every road edit still fits the graph.
- **scenes**: every Book page has a place or is a meta place, with an honest reason to be off the map; its backdrop has a Scene Set entry (or the Book has nothing to cut
  to); an approximate place is a warning; a haunt page's `place:` agrees with its entry.
- **places**: every place a scene uses is somewhere a token can stand (not in the water; an area says tokens go to its middle; a stand point outside
  its own outline is a warning).
- **journeys**: every Book journey planned and judged by `planLeg` (no route, a gap in the streets, a walk across water, a long walk, a detour, a
  long watch), plus any stretch of road it rides across open sea.

`test/atlas/corpus.test.mjs` holds the real campaign to no errors in scenes, roads, places and journeys, so a new Book page without a place, or a
journey that cannot be walked, fails `npm test`. On 2026-11-21: 0 errors, 5 warnings (four approximate places; Long Hall's stand point outside its
outline), 4 notes (detours).

## 6. Roads across the sea

`python tools/location-sync/sea_roads.py` measures every edge of the graph against the painting and writes `data/map/sea-roads.json` (generated).
A pixel is water when it is bluer than red and bright (landmask.py's own rule), ink (ignored) when dark, land otherwise; a point on a road is open
sea when nearly all the non-ink pixels of the 14 m square round it are water **and** the land grid calls it water too (without that, the blue-grey
hill shading of the mountains read as sea in places). A stretch of 20 m or more along one edge is a run. First run: 76 edges, 10.7 km, none in the
mountains, no rail: OpenStreetMap streets of land the map returned to the sea (Rokko Island, op-0004, which the exporter's gap-fill never fenced),
and crossings with no bridge painted. `npm run atlas -- road cut-sea` cut them all (section 7).

## 7. Road edits

`data/map/travel-edits.json` (schema `travel-edits.schema.json`): authored **cuts** (a stretch of a way between two of its nodes, or the whole way)
and **joins** (a way through given points, its ends snapping to nodes within 12 m), each with a reason. Every reader of the graph applies them on
load through `core/travel-edits.mjs#applyGraphEdits`: `foundry/travel.mjs#loadTravelGraph` (tokens and the Journeys tab),
`tools/location-sync/journey-world.mjs` (journeys, the Map Finder) and the Atlas; a test fails if code loads `travel-graph.json` without them. The
generated graph is never changed, so a re-export keeps the edits; an edit that no longer fits is reported by the check, never half applied.

```
npm run atlas -- road list | cut <way> [--between a,b] [--reason ...] [--note ...] | cut-sea [--dry-run] | join <x,y> <x,y> ... [--class footway] | undo <id>
```

## 8. Moving a scene: here and in Foundry

**Here:** `npm run atlas -- move <scene> <place|building|x,y> [--dry-run] [--alone]` prints every journey to and from the scene before and after,
then writes the scene's place with `tools/location-sync/siting.mjs#placeAt` (the Story tab's own rule: clears `approximate`, writes a plain
`locationNote`), and with it every slot that names the same place today and that the Story tab ticks by default (`core/siting.mjs#linkedSlots`): the
scene's own travel points and every option that offers it. A haunt's place lives in all three; the first move made with the Atlas (the Magic Show off the
island, D124) found that moving the scene alone left the other three behind. `--alone` moves the scene by itself. A building no place stands on yet is
not adopted by `move`: adopt it with the Map Finder (`npm run places -- adopt`), then move.

**In Foundry, for Ingram:** open the Location Editor on the Campaign Map. Every GM Book page that stands somewhere is a dot where its tokens will
stand (`core/atlas/scene-dots.mjs`), numbered in play order, coloured by episode, half-drawn while a placement waits to be pulled, ringed red for a
gap or a journey that cannot be walked and amber for an approximate place. Scenes that share a place fan out round it so each can be grabbed.
Titles show from zoom 0.3 in; hovering a dot names it.

- **Drag a dot** onto a building or a pin (Shift: an area): the place is outlined as the dot passes over it, and letting go stages the move exactly as
  the Story tab's *Pick on the map* does: the confirm card opens on that scene, every journey it touches is judged before and after and drawn on the
  map, and nothing is written until **Save placement** (one `"site"` record, brought home by `npm run locations`). A real building no place stands on
  is adopted as a new draft place, as a pick adopts it. Let go over nothing, or back on its own place, and nothing happens.
- **Press a dot** to open that scene's place in the Story tab.
- A drag that starts anywhere else still pans the map; while a *Pick on the map* or a pin is waiting, the dots cannot be grabbed.
- The Story tab's **Scene dots** switch hides them (remembered in this browser).

The layer's part is thin (`setSceneDots`, a `"dot"` drag kind beside `"pan"` and `"marquee"`, drawn in a passive container between the journeys and
the focus highlight); the rule for which dots and where is pure and tested.

## 9. Held by

- `test/atlas/travel-edits.test.mjs`: cuts, joins, several cuts on one way, an unfit edit reported, the router riding a join and not a cut, every
  graph reader applying the edits, the repo's edits file valid and fitting.
- `test/atlas/model.test.mjs` (a made-up world, `test/atlas/fixture.mjs`): where pages happen, the journeys, `what`/`resolve`, every check finding
  its planted fault once.
- `test/atlas/commands.test.mjs`: what `look` draws, where `move` lands, what `cut-sea` proposes.
- `test/atlas/scene-dots.test.mjs`: the dots, their fan-out, their severity, and the editor's wiring.
- `test/atlas/corpus.test.mjs`: the real campaign, no errors.
- `test/tier4-location-draw-layer.test.mjs` ("scene dots"): a dot drawn through the hub's calibration, dragged onto a pin and onto an unadopted
  building, dropped on nothing, a click, a pan from empty ground, no grab while a pick waits, hidden and quit.
- `test/location-sync/test_picture.py`: the parts tile the sheet, a crop across a seam, a repaint noticed, the real quarters hashed, the fallback
  picture current, no code naming an image file.
- `test/module-sync/live-probe.test.mjs`: the probe hashes the served tiles.
- **The live check**: `node tools/atlas/foundry-dots-check.mjs` drives a real Foundry (the playtest rig by default: `node tools/playtest/pt.mjs build`,
  then the `foundry-playtest` preview) from headless Chrome with real mouse input, in software rendering: the dots shown, a press, a drag staged with
  its journeys judged and nothing written, Cancel, a pan from empty ground, the switch, closing the editor.

## 10. Not built yet

- **Painted roads the graph lacks.** The sea audit finds roads where the painting has none; it does not find roads she painted by hand that no export
  has (the runway pier's perimeter road). `atlas road join` adds one once it is seen; finding them all would need road-colour detection.
- **Plot 2.0's scenes** (Episodes Three and Four, Chapters 3 and 4) are not Book pages yet, so they have no dots and no journeys. Each gets both the
  moment it becomes a page with a backdrop and a Scene Set entry; the corpus test then insists on a place.
- **The stand point** is a place's centroid. For a concave place it can fall outside the outline (Long Hall); a pin is the cure, and the check says so.
- **Rooms and travel points** (a scene's sub-scenes, its intro and outro positions, the options players choose between) are not dots; the Story tab
  still places them.
