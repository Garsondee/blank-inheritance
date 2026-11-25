---
paths:
  - "reviews/plot-2.0/ledger/places.md"
  - "reviews/plot-2.0/map/**"
  - "reviews/plot-2.0/tools/places.mjs"
  - "data/locations/**"
---

# Siting places on the map

Moved from the memory note `map-agent.md` (D187, ORGANISATION.md practice 3). It loads when a place file is read or
edited. Who sites a place, and the rule for everyone else, stay in that memory note.

**If you are the Map Agent** (PROTOCOL section 14, `reviews/plot-2.0/ledger/places.md`):
- Reuse a place before making one.
- Find it with the Map Finder, look at the picture, check it, then `plot.mjs places set` with an `about` line (GM-only
  secrets kept out of it), then `places valid`. Reply to whoever asked with the place id.
- A place reaches the live map when its first scene is built, at stage 5 of the Boss's line (`reviews/plot-2.0/TEAM.md`,
  D152, D154).

**If you are not,** and no Map Agent is running, site it yourself by section 14 and say so.
