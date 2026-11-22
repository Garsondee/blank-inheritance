# art-grade: one film stock for the campaign's pictures

Built 2026-11-21 for the art facelift (Plot 2.0, `reviews/plot-2.0/ART.md`), where the campaign's portraits and backdrops are
being remade in an early-1990s OVA cel style in Midjourney.

## What it does, and why

A 1990s OVA was tied together by its film, not by its lighting. The colour designer repainted cels for night, dusk
or neon on purpose, but every cel and background then went through one film stock and one telecine, so they shared
an ink-black floor, a paper-white ceiling and a saturation limit. Midjourney gives each picture its own idea of all
three, so a card can look pasted onto a backdrop on the Stagecraft stage.

This tool pulls each picture part of the way towards a shared centre, in CIELAB:

| Step | What moves | Default (medium) |
| --- | --- | --- |
| tone | black point and white point; the midtone a little | 70%; midtone 35% |
| cast | the picture's overall colour cast | 35%, never more than 6 Lab units |
| chroma | the saturation ceiling (90th percentile of chroma) | 50%, never scaled outside 0.75 to 1.3 |

It keeps mood: a neon scene stays blue and a lamplit one stays orange, only less far apart. It does not fix a
picture drawn in the wrong register (a photographic background behind a cel figure); that is a prompting fix.

## Use

```powershell
python tools/art-grade/grade.py analyse <images...>
python tools/art-grade/grade.py target <images...> --save tools/art-grade/target-ova.json
python tools/art-grade/grade.py apply <images...> --out DIR --target tools/art-grade/target-ova.json
```

`--strength` is `none`, `light`, `medium` (the default) or `strong`. `apply` writes the graded pictures (a `.webp`
input becomes `.png`) and `grade-report.json`, which gives how far apart the set was before and after.

**Freeze the centre.** `target-ova.json` is the centre of the accepted OVA set. Grade new pictures to it, rather
than to whatever batch came last, so the look does not drift. Rebuild it only when the accepted set changes a lot.

## Tests

`npm run test:art-grade` (Python `unittest`, `test/art-grade/`).
