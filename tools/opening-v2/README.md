# The new opening titles (bi-aw6), the Video Director Agent's tools

Ingram's brief (24 November 2026): an anime intro to "Heroes" where **text is the art**: Midjourney only for strong
silhouette masks, filled with layers of type; "Blank Inheritance" as a huge title in black marble, looming; text
redacted, censored, forgotten; kanji beside English, only where certain; hints at the history, never a spoiler.
The old NGE homage (`tools/title-sequence/`) is retired, and nothing here reuses its concept.

| File | What it does |
| --- | --- |
| `cut.json` | The cut: 18 shots, V01 to V18, each starting on a song bar and beat; their words; what is pending or a placeholder |
| `render.py` | `draft` (labelled 1280x720 with an id strip), `final` (clean 1920x1080), `stills` (one PNG a shot), `--only V05,V06` |
| `shots.py` | One function per kind of shot |
| `kit.py` | Timing (78 bpm, the snare's lead), type, type-filled masks, redaction bars, stamps, typewriting, film finish |
| `marble.py` | The title as black marble: letter mask, veins made of censored text, sheen, bevel, the looming perspective |
| `analyse_music.py` | Bars, loudness, and which stem plays in which bar of the full mix (waveform correlation per bar) |
| `kanji_check.py`, `kanji.json` | Every Japanese word on screen, checked against JMdict (headword, reading and meaning) |

Tests: `python -m unittest discover -s test/opening-v2 -t test/opening-v2`.

**The music.** `artwork/title-sequences/opening/v2/audio/heroes-with-snare-intro-overlap.wav`, from the Audio Technician
Agent: one bar of synthesised field snare alone, then its roll over the mix's own silent first bar, cutting dead on the
erhu's first note (5.742 s). 86.15 s in all. The mix's sections: bars 2-9 erhu and low piano; bar 10 a quiet turn;
bars 11-18 choir, strings, bass, with the horns entering on bar 12 beat 2, bar 14 beat 1, bar 16 beat 2 and bar 18
beat 1; bars 19-26 bass, guitar and low piano; bar 27 the tail, nearly silent.

**Needs on this machine.** Python with numpy, opencv-python and Pillow; ffmpeg at `BI_FFMPEG_DIR`; the fonts in
`third-party/fonts/` and JMdict in `third-party/jmdict/` (both gitignored, licences in `CREDITS.md`). CPU only:
Ingram games on the same GPU. A full draft takes a few minutes on 16 workers.

**Not to be reused:** the first draft's hint lines are waiting on the Plot Agent (marked `pending` in `cut.json`, and
shown in the draft's strip). Anything near a secret goes past the Plot Agent before it is drawn. A redaction bar over
a true secret has nothing drawn under it.
