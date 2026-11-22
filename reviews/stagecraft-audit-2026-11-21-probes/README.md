# Probes for the Stagecraft audit (2026-11-21)

Scratch tools made for [the audit](../stagecraft-audit-2026-11-21.md), kept so the fix step can take the same "before" and "after" pictures.
They drive the module's own bench pages (`tools/stagecraft/bench/`) in headless Chrome and **render on the CPU (SwiftShader), never the
graphics card**: they show *what* is drawn, not *how fast*. For real frame times use `tools/stagecraft/foundry-chalk-perf.mjs --breakdown`
on a free card (ask first if a game is running, see the `chalk-lag-audit` memory).

Start the repo's static server once (it serves the repo root, read only):

```powershell
py tools/induction-terminal/serve.py 4197        # BENCH_PORT overrides the port the probes use; CHROME overrides Chrome's path
```

Run a probe at low priority so it stays out of the way of anything else (cmd's `start /belownormal`; Chrome inherits it):

```powershell
cmd /c 'start "" /belownormal /wait /b node reviews/stagecraft-audit-2026-11-21-probes/shadow-probe.mjs out/shadow haunt-the-paper-lantern 1920 1080 1 current,far12k'
```

| Probe | What it does | Output |
|---|---|---|
| `shadow-probe.mjs <out> <stage> <w> <h> <dpr> <variants>` | Holds a card up, flattens the painting to grey so only cast shadows show, and applies a shadow variant at runtime (`current`, `pcf2048`, `far12k`, `pcf2048far`, `vsm1024r14`, `vsm2048r24far`...). `LOOK=lamplight` plays that look first (the one that turns the footlights on). | `<variant>-isolated.png`, `<variant>-normal.png`, `facts.json` (the real lamp and shadow settings), `timing.json` |
| `ui-probe.mjs <out> [w] [h] [stage] [tier]` | Drives the real GM furniture through folded, open, lamp panel, health board, formation armed, Edit stage, chalk in hand, card menu; measures every block's rectangle and control count. Use a stage whose chalk mode is not `off` to see the chalk kit. | one PNG a state, `report.json` |
| `mem-probe.mjs <stage> <w> <h> <dpr> <tier>` | What the post-processing chain allocates at a window size and pixel ratio. | JSON on stdout |
| `target-probe.mjs <stage>` | Which render targets a real frame binds (proves the composer's first target is never drawn into). | JSON on stdout |
| `clean-shot.mjs <out> <stage>` | The stage with and without the GM furniture, high tier, 2560 x 1271. | `clean.png`, `current-open.png` |
| `crop.py`, `montage.py` | Zoom a crop (nearest-neighbour at 2x and up) and lay variants side by side (needs Pillow). | |

Pictures show the paintings and cards, which are Ingram's art: keep outputs out of git (write them outside the repo, or under the
already-ignored `design/stagecraft/lab/shots/`).
