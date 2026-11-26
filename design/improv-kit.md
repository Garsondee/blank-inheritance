# The improv kit: a scene from a backdrop, someone to put in it, and a way to keep score

Ingram, 2026-11-01 (D121): *"The goal for both these systems is flexibility and rapid deployment. I use the scene
artwork to paint a picture for the group, I have access to a way to bring in NPCs if I need them... so if the players go
off script I can follow along with their needs."* Session X must test it: the players choose a scene, and the NPC
generator is used at the table.

Three tools, all in the GM Book, each a few presses. What is already built: **New scene** makes a real Book page from a
short sheet (`design/improvised-scenes.md`). Since D121 it asks for no place on the map; the Map Finder stays as Claude's
own tool for official places (`design/map-finder.md`).

## 1. A scene from an unused backdrop

**The library.** 133 painted scenes sit unused in `artwork/in-tray/scenes/` (bars, control panels, basements, coastal
roads, hangars...), plus a few landscapes. Claude looks at every one and catalogues it in `data/campaign/backdrops.json`:
an id, the file, a **category**, a short label ("A narrow bar, lanterns, late"), a few tags, and whether it is used.
Ingram corrects the catalogue on a page that shows them all (an Artifact contact sheet). Proposed categories, about ten so
each list is short:

| Category | For example |
|---|---|
| Bars and eateries | izakaya, noodle stands, canteens |
| Streets and alleys | back streets, crossings, rooftops |
| Shops and markets | counters, stalls, arcades |
| Homes and rooms | flats, bedrooms, kitchens |
| Offices and control rooms | desks, consoles, monitors |
| Industry and docks | warehouses, cranes, workshops |
| Hangars and machines | Frame bays, vehicle sheds |
| Transit | stations, trains, roads |
| Outskirts and nature | hills, shore, woods |
| The strange | alien, ruins, the inexplicable |

**At the table.** New scene opens on the categories: pick one, see its unused backdrops as thumbnails, pick one. The
sheet below stays as it is (title, who, what they see, checks, notes). **Make it and go live** then also:

- makes a Foundry Scene with the backdrop as its picture, in a *Made at the table* folder, flagged as this page's
  backdrop, so the Book's Go live shows it to everyone;
- turns it into a Stagecraft stage with the standard stage (the same default floor and camera a new canon scene gets,
  `design/stagecraft/scene-standard.md`), so people can be brought on;
- marks the backdrop used, so it isn't offered again (the debrief can give it back).

The art is uploaded to the server with the rest (`npm run deploy`'s art step), so a backdrop is ready before it is
picked.

## 2. Someone to bring on

**Bring on someone** on any page (a key beside the page's People) opens a small panel with two ways:

- **Make someone:** a name, a word for what they are ("cart owner"), a kind from the NPC archetypes
  (`data/campaign/npc-archetypes.json`: the same recipes the NPC generator uses for the cast), and a level (the party's
  level is filled in; up or down a step). The stat block comes from GM Core's own creature-building numbers
  (`core/npc-generator/`, already built and tested), the portrait from the unused character portraits (172, by folder:
  aliens, enemies, mitflits...), and the person appears on the stage at once.
- **From the compendium:** search SF2E's own creatures and NPCs by name or trait, shown with their level, filtered to the
  party's level −2 to +3 by default; pick one and it is brought into the world and onto the stage.

Each person made this way is listed on the page and kept for the debrief (who they were, what they were made from), so
a favourite can become a recurring character (D118).

## 3. Keeping score: the trackers

**Add a tracker** on any page. Each kind below is one of GM Core's own subsystems (`reference/srd/gm-core/1124`–`1170`),
or the time limit GM Core's Victory Points describes, so it works in SF2E as written. A tracker shows on every player's
screen as a strip under the objectives tracker, and the GM moves it with + and − (or a check result from the Check
Console moves it by its degree: critical success +2, success +1, failure 0, critical failure −1).

| Kind | GM Core | What it tracks | What the table sees |
|---|---|---|---|
| **Progress** | Victory Points; Research | the group working toward a goal (repairing, persuading a crowd, studying a file) | a bar with its goal and thresholds ("at 5: they find the name") |
| **Influence** | Influence | one person's goodwill, in points | the person's portrait, points, and the next threshold |
| **Chase** | Chases | a run of obstacles, the group against what chases (or flees) them | a road of obstacles with both positions on it |
| **Infiltration** | Infiltration | how aware the other side is (Awareness), and the group's Edge | an alarm meter with its thresholds, and Edge to spend |
| **Countdown** | Victory Points' time limit | rounds or minutes until something happens | a clock face filling up, and what happens when it fills |

Hacking (GM Core's computer subsystem) is left out: it is a Progress tracker with harder steps, and one fewer kind is
easier to remember. Quick templates fill in sensible numbers from GM Core's own table (a quick encounter: 3–5 points;
a long one: 7–10).

Trackers are kept in the Book's state, so they come home with the evening for the debrief.

## 4. Session X

Session X (`attic/canon/ideas/session-x.md`) tests all three: the players choose where they go, Ingram makes the scene from a
backdrop, brings on someone made at the table and someone from the compendium, and runs at least one tracker. The
debrief reports how fast each was and what got in the way.

## 5. Built (2026-11-01)

All three are in the GM Book and live-checked in the playtest rig (`node tools/book/improv-kit-check.mjs`, 18 checks;
`tools/book/improvise-check.mjs`, 13):

- **Backdrops:** 137 catalogued in 12 categories (`data/campaign/backdrops.json`), staged with thumbnails by
  `tools/stage-scenes/stage_backdrops.py` (part of the deploy's art step; the folder is gitignored). New scene opens on the
  categories; a picked backdrop becomes a Foundry scene in *Made at the table* with the standard stage
  (`core/improv-kit.mjs#standardStage`), found by the page's Go live, and is not offered again.
- **Bring on** (a Book drawer): *Make someone* (name, what they are, an archetype, a level, a portrait from the 132 unused
  ones in `assets/people/`), stat block from GM Core's tables (`module/blank-inheritance/rules/creature-building-math.json`,
  a byte-for-byte copy of the extracted table, held by a test); *From the compendium* (every Actor pack's NPCs, two below
  to three above the party's level, nearest first). Both go straight onto the stage, and stay listed for "Bring on again".
- **Trackers** (a Book drawer): the five kinds in `core/trackers.mjs`, kept in the world setting `trackers` (cleared by
  the admin reset), drawn for every client as the strip `#bi-trackers` at the top of the screen.

Not yet: a check result moving a tracker by itself (the GM presses + and −), and the debrief listing the people made at
the table (they are in the session log: "Made at the table: …", "From the compendium: …").

## 6. Build order and tests

1. The backdrop catalogue (Claude's look at each picture), its contact sheet for her corrections, and the upload.
2. New scene's backdrop picker, the Foundry Scene and the Stagecraft stage.
3. Bring on someone: make someone, and from the compendium.
4. The five trackers: pure rules in `core/trackers.mjs`, the strip for players, the GM's controls.

Each part gets its pure tests and a live check in the playtest rig, as New scene has (`tools/book/improvise-check.mjs`).
