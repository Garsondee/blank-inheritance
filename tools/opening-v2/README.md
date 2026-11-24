# The new opening titles (bi-aw6), the Video Director Agent's tools

Ingram's brief (24 November 2026): an anime intro to "Heroes" where **text is the art**: Midjourney only for strong
silhouette masks; text redacted, censored, forgotten; kanji beside English, only where certain; hints at the history.
Her notes on drafts 1 and 2 (the same day) reshaped it: less text, clearer, held long enough to read, never jumping;
fewer shots; the camera always moving, slowly, across landscapes of text; the old opening's bubble splash, its VHS
tape and its title brought back, the title made huge in black marble with veins of gold.

| File | What it does |
| --- | --- |
| `cut.json` | The cut: 14 shots, V01 to V14, each starting on a track time or a song bar and beat; their words and events |
| `render.py` | `draft` (labelled 1280x720 with an id strip), `final` (clean 1920x1080), `stills`, `--only V13`, `--face nge|lemon` |
| `shots.py` | One function per kind of shot: plates drawn once, a camera moving over them |
| `nge.py` | The bridge to the old opening's engine (`tools/title-sequence/titleseq`): its clips taken by id and moved in time, its tape finish, its title logo redrawn at any size |
| `kit.py` | Timing (78 bpm, `mixStart`), type, captions laid out once and revealed in place, redaction bars, stamps, masks |
| `marble.py` | Black marble: cloudy stone, hairline veins, thin gold veins of constant width, bevels, a spotlight and a sheen |
| `analyse_music.py` | Bars, loudness, and which stem plays in which bar of the full mix (waveform correlation per bar) |
| `kanji_check.py`, `kanji.json` | Every Japanese word on screen, checked against JMdict (headword, reading and meaning); phrases built from checked words listed under `composed` |

Tests: `npm run test:opening-v2`.

**The music.** `artwork/title-sequences/opening/v2/audio/heroes-v3b.wav` from the Audio Technician Agent (87.754 s):
tape hiss and a distant siren, then the snare's first accent at 1.60 s, its energy dying over one bar into a slow
funeral march; the mix starts at 4.6769 s (its own bar 1 is silent) and the erhu enters at 7.342 s. Its strokes are
listed in `opening-v3b-strokes.json`, and the picture lands on them. The song's landmarks: the cymbal swell into the
choir peaks at bar 11 (35.446 s, the ship struck); horns on bar 12 beat 2, bar 14, bar 16 beat 2 and bar 18; the last
note dies at about 84 s.

**Needs on this machine.** Python with numpy, opencv-python and Pillow; ffmpeg at `BI_FFMPEG_DIR`; the fonts in
`third-party/fonts/` and JMdict in `third-party/jmdict/` (both gitignored, licences in `CREDITS.md`); the old
opening's timeline `data/title-sequences/opening.json` and engine. CPU only: Ingram games on the same GPU.
