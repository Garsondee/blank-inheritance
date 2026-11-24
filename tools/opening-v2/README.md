# The new opening titles (bi-aw6), the Video Director Agent's tools

Ingram's brief (24 November 2026): an anime intro to "Heroes" with text redacted, censored and forgotten, kanji beside
English only where certain, and hints at the history. Her notes on drafts 1 and 2 (the same day): less text, clearer,
held long enough to read, never jumping; fewer shots; the camera always moving, slowly, across landscapes of text;
the old opening's bubble splash, its VHS tape and its title brought back, the title huge in black marble with gold.

Her notes on draft 3b (the same evening) made draft 4:
- "more Midjourney graphics and less masks/text shapes": the shots are paintings now, the Midjourney Agent's and her
  own approved ones from the Artwork Bible, with a few large words over them;
- the intro leads with Kurose: the old opening's push with its hand-drawn speed lines, on her From Up Here painting;
- camera moves that "ease in and out" lose energy (see below);
- "a whole range of transitions", and fades rather than hard edits between quiet scenes;
- LEMON MILK "in extra bold", italic in doubt; Midjourney's whole-screen black marble with gold veins, masked by the
  set type (Midjourney "doesn't do a good job of keep consistent Font kerning and spacing");
- the mech and the bells were weak: her digger painting and a bells panorama replace the masks;
- full-size stills and a critique pass before anything moves on; the review render at full quality.

| File | What it does |
| --- | --- |
| `cut.json` | The cut: 15 shots, V01 to V15, each starting on a track time or a song bar and beat; how each comes in (`in`); its words, pictures and events |
| `render.py` | `draft` (1280x720 with an id strip), `full` (1920x1080 at high quality: a labelled copy and a clean master from one pass), `final` (clean only), `stills --full` (1920x1080 PNGs for a critique pass), `--only V07`, `--face` |
| `shots.py` | One function per kind of shot; paintings looked up in the opening's art folder, then the Artwork Bible, with a stand-in if neither has one |
| `motion.py` | Camera moves at one speed (`lin`, `expo`), hits (`kick`, `shake`, `flash`), motion blur, and the transitions (`blend`) |
| `nge.py` | The bridge to the old opening's engine (`tools/title-sequence/titleseq`): its clips taken by id and moved in time, its tape finish, its title logo redrawn at any size and in any of the faces |
| `type_ref.py` | The title set in LEMON MILK, black on white, for masks and for the Midjourney Agent; "extra bold" made from Bold with its spacing kept |
| `kit.py` | Timing (78 bpm, `mixStart`), type, captions laid out once and revealed in place, redaction bars, stamps, masks |
| `marble.py` | Black marble: the drawn stone of draft 3, and draft 4's lighting of a Midjourney texture (gold found by colour, a carved edge, a hue-keeping roll-off) |
| `analyse_music.py` | Bars, loudness, and which stem plays in which bar of the full mix (waveform correlation per bar) |
| `kanji_check.py`, `kanji.json` | Every Japanese word on screen, checked against JMdict (headword, reading and meaning); phrases built from checked words listed under `composed` |

Tests: `npm run test:opening-v2`.

## How the camera moves, and why (draft 4)

Her note on draft 3b: "If it eases in then it feels like it starts with no energy and if it slowly slows down it
feels like it's losing energy. Do some research on how the editing and the motion of anime intros would tend to be."

- **Easing belongs to holds.** Steinberg's scene-planning primer for Sullivan Bluth tapers a move "into and out of
  held camera positions". A move that runs from one cut to the next has no held picture to leave or land on, so here
  it keeps one speed all through its shot (`lin`); the cut starts it and the cut ends it, still moving. Dissolves show
  both shots still moving.
- **Zooms at one ratio.** A push at a constant number of pixels per frame seems to speed up as it goes in; the primer
  calls for an exponential truck, as the old opening's R04 push was. Here every zoom is `expo`.
- **Energy comes in hits.** In fight animation the build-up is long, the strike short (often one frame), the settle
  long (the Demon Slayer analysis). Here a hit is a `kick` (the camera jumps and settles in a few frames, on top of
  the steady move, which never stops), with a `shake` and a frame of `flash` when it is hard. A shake follows the
  primer: 8 to 16 frames, one axis dominant on twos, the other on ones (a figure-8), the first move with the hit.
  The hits sit on the snare's strokes and the horns (the strike on the cymbal peak, the stamps on the horns).
- **Velocity changes hide under light.** Where a move must change (the title pulls back, then leans in), it changes
  on a flash: the R08 light, the kanji's ignition.
- **Transitions are named as anime time sheets name them** (`in` on the shot coming in): O.L. (a dissolve, for the
  quiet first half), a luma O.L. (the brightest parts first: the moonlit night comes through the dusk), W.O./W.I. out
  of the strike, B.O./B.I. into the title, flash cuts on the horns, and plain cuts on the bar.

Sources: David Steinberg, *The Perfect Pan: An Animation Scene-Planning Primer* (Sullivan Bluth Studios, 1987;
animationmeat.com); J.B. Siraudin, "Demon Slayer visual grammar" (jbsiraudin.github.io); Animation Obsessive, "Time
and Space the Miyazaki Way"; Justin Sevakis, Anime News Network's Answerman, on how sparing camera moves in anime
give the ones that happen more weight.

## The pictures

`artwork/title-sequences/opening/v2/art/` holds the Midjourney Agent's deliveries for draft 4 (brief:
`video-director-draft-04-art-brief.md` in the team's notes folder): `marble-1..5` (marble-4 for her own method),
`title-marble-1line-a` and `title-marble-italic-1line-a` (our set type, dressed as carved marble: the title),
`ship-night` and `ship-strike` (her offer picture at night, one framing, before and at the strike), `ship-falls`,
`digger-tall` (her digger, extended upwards), `bells-hill-b` (the cut's bells; `bells-hill` and its empty ridge are
the other take), and upscales of her chosen history pictures. If one is missing, its shot uses her approved picture
from the Artwork Bible (`reviews/plot-2.0/art/images/`) or a drawn stand-in, and the cut still renders.

**The music.** `artwork/title-sequences/opening/v2/audio/heroes-v3b.wav` from the Audio Technician Agent (87.754 s):
tape hiss and a distant siren, then the snare's first accent at 1.60 s, its energy dying over one bar into a slow
funeral march; the mix starts at 4.6769 s (its own bar 1 is silent) and the erhu enters at 7.342 s. Its strokes are
listed in `opening-v3b-strokes.json`, and the picture lands on them. The song's landmarks: the cymbal swell into the
choir peaks at bar 11 (35.446 s, the ship struck); horns on bar 12 beat 2, bar 14, bar 16 beat 2 and bar 18; the last
note dies at about 84 s.

**The strike is a Midjourney video** (`ship-strike-clip.mp4`, made in Fast mode with her yes): from ship-night to
ship-strike, 5 s at 1344x672. Its frames are pulled out once (`shots.prepare_clips`, into `art/_frames/`), and only
the light each adds to its calm first frame is laid over the full-size night painting, so the lightning moves and the
cliffs stay sharp. Its calm start plays at its own speed; its crawl is sped up evenly so its last frame lands on the
hit (`shots.clip_frame`), where the flash hides the cut to the full-size strike.

**Renders run below normal priority** (`render.lower_priority`, on the workers and ffmpeg too): a full-quality
render pinned the CPU and froze the Midjourney Agent's Chrome. Tell that agent before any render longer than a minute
or two.

**Needs on this machine.** Python with numpy, opencv-python and Pillow; ffmpeg at `BI_FFMPEG_DIR`; the fonts in
`third-party/fonts/` and JMdict in `third-party/jmdict/` (both gitignored, licences in `CREDITS.md`); the old
opening's timeline `data/title-sequences/opening.json` and engine. CPU only: Ingram games on the same GPU.
