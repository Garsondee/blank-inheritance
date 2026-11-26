# data/audio/soundscapes

One JSON file per scene's soundscape (design/audio-system.md), read by the audio director in Foundry. A story scene's soundscape
has its scene-brief id; a scene with no brief (the landing) has its own scene-set id (`soundscapeIdFor`,
module/blank-inheritance/scripts/core/generators/scene-set.mjs).

**Since 2026-11-23 (D154, card bi-a67):** the old plot's soundscapes (`episode-c1e1--*`, `episode-c1e2--*`) moved, with git mv,
to `attic/quarantine/old-plot/data/audio/soundscapes/`, all but one: From Up Here's, Ingram's overture, is re-keyed as `lobby.json`
for the landing scene "Blank Inheritance" (D159), its music exactly as she picked it. The music library and the tracks stay.
Plot 2.0's soundscapes are made here as their scenes are built.
