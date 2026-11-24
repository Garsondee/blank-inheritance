# audio-pipeline

Turns `audio/in-tray/` into one consistently-loud, web-ready library that
Foundry can play, and proves each file is usable before anyone relies on it.

Full design and reasoning: [`design/audio-system.md`](../../design/audio-system.md).

```bash
node tools/audio-pipeline/audio-pipeline.mjs analyse   # measure everything (cached)
node tools/audio-pipeline/audio-pipeline.mjs process   # encode whatever changed
node tools/audio-pipeline/audio-pipeline.mjs verify    # prove every processed file is usable
node tools/audio-pipeline/audio-pipeline.mjs upload    # push to the server, checksummed both sides
node tools/audio-pipeline/audio-pipeline.mjs status    # what the library currently holds
```

Options: `--only <text>` (limit to matching paths/ids), `--jobs N` (parallel
ffmpeg processes, default half your cores), `--dry-run` (upload only),
`--sandbox <dir>` (below). `analyse --dry-run` and `process --dry-run` say what a real run would add, remove,
correct and encode, and write nothing to the library or its record (`core/dry-run.mjs`): since `library.json` and
`audio/library/` ship by themselves, a real `process` is shown to the Boss this way first.

`audio/in-tray/music/modular_music/` is never taken into the library: it belongs to the dynamic-music tools below
(`core/sources.mjs`, bi-1sv). Before that guard, a real run would have shuffled 270 stems into the music pools.

A file in `audio/in-tray/sfx/` or `audio/in-tray/unorganised/` that the library has never recorded is held out of
it, because those folders' source and licence are not yet known (`LICENCE_UNKNOWN`, card bi-9t6). Files already in
the library stay. The run says why each file is held. Once Ingram answers bi-9t6, take the folder off the list.

## Made sounds, held for her ear, and the sandbox

Sounds we make ourselves (`tools/audio-sketches/`, such as the Kamo-ya quack song) come in through
`audio/in-tray/made/`: the sketch tool writes its WAV there, the same bytes every run
(`core/made.mjs`, bi-uqd, 2026-11-24).

- **How it was made** goes on its decision in `data/audio/review.json`, by hand: `made: { tool, args, sources }`,
  every third-party source credited in `CREDITS.md`. `verify` fails a made sound without it.
- **Held until Ingram confirms it by ear** (`status: "confirmed"`). A held sound is left out of
  `data/audio/library.json` and `audio/library/`, because the auto-sync ships both to the live server by itself.
- **`--sandbox <dir>`** writes the whole run (the library, its record, the verify report) into a folder outside
  the repo's shipped paths, so a held sound can be processed and verified exactly as it would ship:

  ```bash
  node tools/audio-pipeline/audio-pipeline.mjs process --sandbox <dir> --only kamo
  node tools/audio-pipeline/audio-pipeline.mjs verify  --sandbox <dir> --only kamo
  ```

  A sandbox inside `audio/library/`, `data/` or `module/` is refused, a sandboxed `process` needs `--only`, and a
  sandbox is never uploaded.
- **`loopAsIs: true`** (with `loop: true`) on a decision: the file was cut to loop exactly, so no crossfade is folded
  over its start, and it keeps its whole length. The quack song stays sixty seconds, and plays once a minute.

## Dynamic music: a separate set of tools

`audio/in-tray/music/modular_music/` is not ordinary library material — stems meant to be layered, never played
alone — so it gets its own three tools instead of going through `audio-pipeline.mjs` (design/dynamic-music.md):

```bash
node tools/audio-pipeline/analyse-music.mjs    # measure every stem, group into sets, propose a step ladder each
node tools/audio-pipeline/encode-music.mjs     # encode a set's stems (or one set by slug) to Ogg Opus
node tools/audio-pipeline/conform-music.mjs    # retime one set's stems onto another's tempo/key, for "two themes meet"
```

The first two write `data/audio/music/{analysis,encoded}.json` and `proposed/<slug>.json`; Ingram's own moods,
ladders and leitmotifs go in `data/audio/music/sets/<slug>.json`, which neither tool writes or reads.

`conform-music.mjs` always rewrites `data/audio/music/conform-proposed.json` (every pair close enough in tempo
and key to be worth it, nearest first), but only actually conforms a pair once it is named in
`data/audio/music/conform-pairs.json` — a file this tool never writes either; conforming is real processing for a
real file, worth doing only where the story actually wants two themes able to meet. Needs the same ffmpeg as
everything else, plus the `rubberband` filter specifically (checked up front, with a clear error naming what is
missing rather than a cryptic failure partway through a run).

## Two promises

1. **Nothing in `audio/in-tray/` is ever modified, moved or deleted.** A
   processed file can always be rebuilt; an original cannot.
2. **Every claim is measured, not assumed.** Loudness, true peak, decoded
   length and the output's own loudness are all measured with ffmpeg, and
   `verify` re-checks the files on disk rather than trusting the record.

## ffmpeg

Needs a full ffmpeg build (**not** Playwright's bundled copy, which has no
audio codecs at all — the tool checks for `libopus` and says so if it finds a
stripped build). Installed 2026-09-17 under `~/tools/ffmpeg-*/bin`; the tool
looks there, then on `PATH`. Set `BI_FFMPEG_DIR` to point somewhere else.

Note: the Windows "essentials" build first installed had **no libsoxr**. The
full build used since (`BI_FFMPEG_DIR`, `~/tools/ffmpeg-master-latest-win64-gpl/bin`)
has it, and rubberband and LV2 too, but the pipeline still uses ffmpeg's own
swr resampler deliberately: a plan that depended on which build ran it would
produce different bytes on different machines.

## What comes out

| Path | Tracked? | What it is |
|---|---|---|
| `audio/library/<kind>/<id>.ogg` | no (gitignored) | the processed files, served as `blank-inheritance-audio/…` |
| `data/audio/library.json` | yes | every measurement and how each file was processed — regenerated in full each run |
| `data/audio/review.json` | yes | human decisions. **The pipeline never writes this.** |
| `audio/.pipeline-cache/` | no | analysis cache (safe to delete; the next run rebuilds it, slowly) |

## Structure (core/adapter split, same as the rest of the project)

- `core/` — pure: parsing ffmpeg output, classifying, planning an encode,
  building the library document, deciding what "verified" means. Fully unit
  tested (`test/audio-pipeline/`) against **real captured ffmpeg output**.
- `adapters/` — the only place a process is spawned or a file is touched.
- `audio-pipeline.mjs` — the CLI wiring them together.
- `upload.mjs` — reuses `tools/module-sync/`'s transport and pure diffing;
  sends only what the server does not already have, then re-hashes both sides.

## Gotchas found the hard way

- **Checkpoint writes race.** Several workers writing the same JSON at once
  collided on one temp filename and Windows failed the rename with `EPERM`,
  losing one asset's record mid-run and reporting it as an ffmpeg failure.
  Temp names now carry a counter (`adapters/files.mjs`).
- **A container can lie about its length.** One MP3 here declares 358 seconds
  and contains 89. The pipeline records what actually decoded and `verify`
  reports the discrepancy against the source rather than the output.
- **Opus reconstructs peaks.** Nine files came back hotter than their sources
  (up to +1.9 dB), so encoding aims a dB under the true-peak ceiling.
- **A surround downmix changes measured loudness**, because R128 weights the
  rear channels. The second pass exists for exactly this and corrects it.
- **Exact digital silence reads `nan`.** ffmpeg's ebur128 prints `M: nan` for a window of pure zeros, and the
  parser used to stop counting frames there, so a made sound ending in silence measured short (the quack song read
  as 31 s of its 60) and `verify` failed the right file. Fixed 2026-11-24 with a real captured log
  (`test/audio-pipeline/fixtures/ebur128-digital-silence-tail.log`); readings cut short like that are measured again.
- **Not every full build has `rubberband`.** Unlike `libopus`, it is left out
  of some distributable ffmpeg builds because linking it pulls in GPL code —
  `conform-music.mjs` checks for the filter itself (`adapters/ffmpeg.mjs#ensureRubberband`),
  separately from the general `libopus` check every other tool relies on.
