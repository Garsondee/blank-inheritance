# Credits — third-party assets

A ledger of other people's work used in this project: who made it, under what
license, where the original lives, and where our own derived/processed
version ships from. Started 2026-09-16 at Ingram's request, specifically
because Noisehead's kits below are free gifts from an indie designer with no
money changing hands today — exactly the kind of use that's easy to forget to
credit later if the terms ever change or the work goes commercial.

Raw source files for everything below live under `/third-party/`
(gitignored — see that directory's note in `.gitignore` for why: it's someone
else's licensed work, not ours to redistribute raw, same treatment as
`gamesystems/`/`foundryvtt/`/`reference/`). Only the specific frames/crops we
actually use, processed into our own module assets, get committed — same
shape as `tools/font-pipeline/`'s upstream-TTF-to-shipped-woff2 split.

---

## UI control art

### Noisehead / VST-Design (Julian Behrens) — analog knob & control filmstrip bundle

- **Author:** Julian Behrens, [vst-design.com](https://www.vst-design.com)
- **Obtained:** 2026-09-16, free, directly from the author's own giveaway threads on the HISE forum
  ([Kit 01](https://forum.hise.audio/topic/6427/free-hise-filmstrips-analog-knob-kit-01-by-noisehead),
  [Kit 02](https://forum.hise.audio/topic/6652/free-hise-filmstrips-analog-knob-kit-02-by-noisehead))
- **Local copy:** `/third-party/noisehead-vst-design/` (gitignored — see above)
- **License:** full text at `Knob_Bundle_Licence.txt` in each kit folder (identical file in both). Summary:
  - Permits commercial and non-commercial use, with modification, **"in VST plugin projects."**
  - For open-source projects, credit to Julian Behrens is **required**.
  - Resale or redistribution as standalone design resources is prohibited (using the art as part of our own compiled/rendered UI is not that).
  - Attribution is "appreciated but not required" for commercial use.
  - No warranty; author may change the license for future bundle versions.
- **⚠ Scope flag, not yet resolved:** the license's permission grant is worded specifically for "VST plugin projects." A Foundry VTT module is not a VST plugin. Our repo is public on GitHub, which likely satisfies the separate "open source projects" credit requirement regardless — but the core usage grant doesn't cleanly cover our actual use case. Given the material was a personal, no-money gift, the respectful path is to email Julian Behrens (contact@julianbehrens.studio) before shipping anything built from this art in the live module, describing the actual use (a private, non-commercial six-player tabletop RPG aid) and asking for an explicit yes. Not yet done as of 2026-09-16.
- **Contents:**
  - **Kit 01 — "Analog Light"** (`kit-01-analog-light/`): 128-frame filmstrips for three knob sizes — big (180×180/frame), medium (100×100/frame), small (70×70/frame) — plus full-mockup preview images showing them in a real plugin skin (cream/silver brushed-metal panels, an amber-lit analog VU meter, black ridged knob caps with a white indicator line, four ADSR sliders). **Ingram's clear preference: "Kit 1's whole vibe is perfect."** Its `analog_knob_toolkit_gui.png` is now the project's standing **UI north star** — copied to `third-party/UI-NORTH-STAR-analog-light.png`, written up in full in `design/visual-identity.md`'s "The UI north star" section. Consult it before UI work, don't just read the summary.
  - **Kit 02 — "Takeshy Retrofuture"** (`kit-02-takeshy-retrofuture/`): a larger bundle — knobs (128 frames, 250×250/frame, three style variants), faders both orientations (150 frames), switches and buttons (small state-sprite sheets, not full filmstrips), a modwheel (61 frames) and a drum pad. Also includes separately-layered **scale rings and panel "holes"** (`Holes and Scales/`) and standalone **background panels** (`Background Images/`, including a transparent one) — i.e. built for exactly the layered fixed-backdrop + moving-part compositing approach, not just flat filmstrips. Darker gunmetal/red-accent styling; Ingram's read: "some nice switches and dials though, just not quite as nice of a backdrop."
- **How to use:** treat Kit 01's backdrop language (brushed steel, amber VU glow, black ridged knobs) as the closer match to this project's own palette (`design/visual-identity.md`) than Kit 02's. Kit 02's *mechanism* (separate scale/hole/background layers, not just filmstrips) is worth reusing even where its colours aren't — recolour those layers to our own brass/bakelite/phosphor-green rather than importing them as-is. Never commit the raw kit contents; only whatever gets cropped, recoloured or re-rendered into `module/blank-inheritance/assets/ui/`.
- **Shipped so far (2026-09-17, the V2 console build):** three filmstrips copied whole (no cropping needed — the sprite-strip technique reads frames via CSS `background-position`, not individual crops) into `module/blank-inheritance/assets/ui/filmstrips/`, all **committed to the public repo** since they're now compiled into the module's own CSS rather than sitting as raw source:
  - `knob-small.png` ← Kit 01's `hise_knob_small.png` (70×70/frame, 128 frames) — the six ability-score dials on the Console's Overview tab (`.bi-knob` in `bi-components.css`).
  - `switch-big.png` ← Kit 02's `switch_big.png` (94×29/frame, 2 frames: off/lit-red) — the Gear tab's equipped-state indicator (`.bi-toggle`).
  - `button-big.png` ← Kit 02's `big_button.png` (96×38/frame, 2 frames: off/lit-red) — the Director's Hub tab's launcher tiles.
  - Kit 01's big/medium knobs, Kit 02's faders, modwheel, small button/switch and the drum pad (explicitly excluded per Ingram's "not the synth pads") were not used and stay unshipped in `/third-party/` only.
  - `fader-vertical.png` ← Kit 02's `fader_vertical.png` (72×387/frame, 150 frames: frame 0 is the cap at the bottom, 149 at the top — verified by cropping both ends) — the three channel faders on the Sound Desk (`.bi-fader` in `bi-components.css`), added 2026-09-17.
  - **✅ LICENSING FLAG RESOLVED 2026-09-17.** Ingram checked the terms directly and confirmed: *"Kit 1 and Kit 2 are both free to use for non-commercial, I checked, no problems there."* This module is a private, non-commercial campaign aid, so the use is covered. The credit requirement for open-source projects is satisfied by this ledger in a public repo. The paragraphs above are kept as the record of the concern and how it was settled, not as an open question.
  - **The VST-plugin-scope licensing flag above was raised, and is now answered (see the line immediately above).** This is a private, non-commercial, six-player home campaign module, never sold or redistributed as a standalone resource — but committing these three files to a public GitHub repo is the point at which "ask first" stops being purely hypothetical. Emailing Julian Behrens (contact@julianbehrens.studio) is still the right next step and has not been done yet.

---

## Paper handouts (`design/handouts.md`)

### TT2020 — Fredrick R. Brennan

- **Author:** Fredrick R. Brennan, [github.com/ctrlcctrlv/TT2020](https://github.com/ctrlcctrlv/TT2020) (version 0.2.1)
- **License:** SIL Open Font License 1.1, so bundling and redistribution inside the module are fine.
- **What we use:** Style E (a well-inked ribbon) for everything typed on a handout, and one fixed
  damaged version of each lower-case letter from Style F (misstrikes) for a typewriter with a
  broken typebar. Chosen 2026-09-26 at Ingram's suggestion, so the damage on our documents comes
  from a real typewriter font rather than being drawn in CSS.
- **How it ships:** `tools/font-pipeline/build_fonts.py` downloads the TTFs from GitHub, subsets
  them (Latin, keeping the font's own glyph-cycling `calt`) and writes `assets/fonts/tt2020-*.woff2`.

## The opening titles (`design/opening-titles.md`)

### Fonts

Downloaded 2026-09-25 into `/third-party/fonts/` (gitignored). They are used only to render the opening's typography into video frames; no font file ships in the module.

- **Noto Serif CJK JP** (Black, Bold, Medium): Adobe and Google, [notofonts/noto-cjk](https://github.com/notofonts/noto-cjk). SIL Open Font License 1.1.
- **Shippori Mincho B1** (ExtraBold), **Zen Old Mincho** (Black), **Reggae One**, **Dela Gothic One**, **Yuji Boku**: via [google/fonts](https://github.com/google/fonts). SIL Open Font License 1.1 each.
- **TeX Gyre Heros** (all eight cuts): GUST e-foundry, [gust.org.pl](https://www.gust.org.pl/projects/e-foundry/tex-gyre/heros). GUST Font License, a free license modelled on the LPPL.

All of these permit embedding in rendered output, so rendering them into a video is covered.

### The new opening (bi-aw6, `tools/opening-v2/`), added 2026-11-24 by the Video Director Agent

Downloaded into `/third-party/fonts/` (gitignored), and only rendered into video frames; no font file ships.

- **LEMON MILK** (all eight cuts; the title uses Bold Italic, Ingram's choice): Marsnev, [marsnev.com](https://www.marsnev.com),
  from [dafont.com/lemon-milk.font](https://www.dafont.com/lemon-milk.font), in `third-party/fonts/lemon-milk/` with its
  READ_ME. **Donationware:** "absolutely free for personal, educational, non-profit, or charitable use. For commercial use,
  kindly donate". Her private table is personal use; if the opening is ever sold or shown commercially, donate first.
- **Bodoni Moda, Playfair Display, Cormorant Garamond, Oswald, Caveat, Stardos Stencil, IBM Plex Mono, Noto Serif JP**:
  via [google/fonts](https://github.com/google/fonts). SIL Open Font License 1.1 each.
- **TT2020 Style E**: copied from `tools/font-pipeline/.cache/` (see TT2020 above). SIL Open Font License 1.1.
- **JMdict** (`third-party/jmdict/JMdict_e.gz`): the Electronic Dictionary Research and Development Group,
  [edrdg.org](https://www.edrdg.org/), CC BY-SA 4.0. Used only to check the opening's kanji (`kanji_check.py`); nothing
  from it is shown on screen.

### Source material: private table use only

- **The song:** "Zankoku na Tenshi no Tēze" ("A Cruel Angel's Thesis"), the TV-length mix, from the *Neon Genesis Evangelion* soundtrack. It is copyrighted and not licensed to us. It is used as the opening's soundtrack **for private play at the table only**. It lives in `audio/in-tray/music/intro/` (gitignored) and is never committed, uploaded to a public place or distributed. The same goes for the "Fly Me to the Moon" versions in `audio/in-tray/music/outro/`, kept for the deferred outro.
- **The reference video:** the series' original opening titles, in `artwork/in-tray/video/` (gitignored). It is used only to study timing and composition. Its frames, stems and analysis stay in the gitignored `artwork/title-sequences/reference/`. **No frame of it appears in our video**, except as a Midjourney style reference, which Ingram attaches privately.
- **What this means for shipping:** the finished opening combines that song with our own art. It can be played to the table, and served from the private Foundry server to the six players. It must never be posted publicly or committed to this public repo.
- **Credited on screen** (Ingram, 2026-09-25: "it would be the right thing to do to give them credit, the real composers"). The opening names the people whose music the table hears, in the slots where the source credits its own:
  - R14: Shiro Sagisu (the *Evangelion* score), Masamichi Amano (the *Giant Robo* score, performed by the Warsaw Philharmonic Orchestra) and Maurice Jarre (the Directorate's theme, his waltz from *Is Paris Burning?*, 1966).
  - R15: the song's lyricist Neko Oikawa, composer Hidetoshi Sato, arranger Toshiyuki Omori and singer Yoko Takahashi.
  - The ending song is credited in the outro, which plays it.

  A credit is honesty, not a licence: it changes nothing above about private use.

## The Stage Renderer (`design/stagecraft/renderer.md`)

### three.js — r186 (npm 0.186.1)

- **Author:** the three.js authors ([threejs.org](https://threejs.org), [github.com/mrdoob/three.js](https://github.com/mrdoob/three.js)).
- **Obtained:** 2026-10-01, from the npm package `three@0.186.1`.
- **Local copy:** `/third-party/three/` (gitignored, like the rest of `third-party/`): `build/` (the library) and `addons/`
  (the `examples/jsm` folder: the rounded-box geometry and the post-processing passes the spike uses), with the licence
  and a `README.txt` naming the version.
- **License:** MIT. The notice must travel with the library wherever it is shipped; when the Stage Renderer is bundled
  into the module (`design/stagecraft/module.md` §10), the licence text goes in the bundle and in the module's own
  `LICENSE` notices.
- **Used for:** plate 38, the spike (`design/stagecraft/lab/three-spike.html`, which loads the copy in `third-party/`), and the
  Stagecraft module (`module/stagecraft/`), whose build (`tools/build.mjs`, esbuild) bundles three.js 0.186.1 from the
  module's own `node_modules` into `dist/stagecraft.js`. The MIT notice is kept at the end of that file (esbuild
  `legalComments: "eof"`) and named in the module's `LICENSE`. The adventure's own module does not load it.
- **Pinned on purpose:** an exact version, upgraded deliberately behind the golden-image test
  (`design/stagecraft/renderer.md` §6.6).

### Shippori Mincho Bold, the numerals on the dice (`design/stagecraft/dice.md` §8)

- **Author:** The Shippori Mincho Project Authors ([github.com/fontdasu/ShipporiMincho](https://github.com/fontdasu/ShipporiMincho)).
- **Obtained:** already in this project (`tools/font-pipeline/`, from Google Fonts); cut down on 2026-11-21 with fontTools
  `pyftsubset` to the ten digits and `+ - = ?`: `module/stagecraft/fonts/dice-numerals.woff`, 2.3 KB.
- **License:** SIL Open Font License 1.1, no Reserved Font Name. The licence travels beside the file
  (`module/stagecraft/fonts/OFL.txt`) and the module's `LICENSE` names it. Embedding and modifying are permitted; the font
  is never sold by itself.

## Sound effects

### "Duck Quack" — iedurodrigues (Pixabay Content License)

One clean quack, 1.4 s at 48 kHz, that Ingram chose and downloaded herself on 2026-11-24, from Pixabay:
https://pixabay.com/sound-effects/duck-quack-112941/, by iedurodrigues (https://pixabay.com/users/iedurodrigues-27915902/),
published 9 June 2022 under the Pixabay Content License (https://pixabay.com/service/license-summary/). It may be
modified and used in our own work without attribution (credited here all the same), but never sold or passed on by
itself, unchanged. Kept as she downloaded it, with a 48 kHz WAV decoded from it for the sampler, in
`third-party/audio/iedurodrigues-duck-quack-112941/` (gitignored). It sings the Kamo-ya quack song
(`tools/audio-sketches/quack-song.mjs --sample`; the sketch is `story/sketches/kamo-ya-quack-song-real-duck.ogg`),
which is our own work built from it. The song comes into the audio library as the made sound `kamo-ya-quack-song`
(`audio/in-tray/made/`, recorded in `data/audio/review.json`), held until Ingram confirms it by ear.

### The Luck Throw wheel (29 November 2026)

Fourteen real recordings, approved by Ingram file by file on 2026-11-29 ("Yes, all 14"), cut into the wheel's sound
cues in `module/stagecraft/assets/luck/` by `tools/audio-sketches/luck-throw.mjs`. The originals are kept as
downloaded in `third-party/audio/luck-throw/` (gitignored). BigSoundBank's sounds are CC0. Pixabay's are under
the Pixabay Content License (https://pixabay.com/service/license-summary/): free to use and modify in our own work,
with no attribution required (credited here all the same), never sold or redistributed alone and unchanged. Each
Pixabay file is a copy of a CC0 original on Freesound by the author named.

- "Snare roll" by lucianodato (via freesound_community), https://pixabay.com/sound-effects/musical-snare-roll-84943/, Pixabay Content License; in `luck-curtain`.
- "075667_Two Kazoo Fanfare" by pel2na (via freesound_community), https://pixabay.com/sound-effects/film-special-effects-075667-two-kazoo-fanfarewav-83382/, Pixabay Content License; in `luck-reveal`.
- "Fishing reel, fast" by Joseph SARDIN, https://bigsoundbank.com/fishing-reel-fast-s1435.html, CC0; in `luck-tick-1`, `luck-tick-2`, `luck-tick-3`, `luck-tick-4`.
- "Handbrake, activated #1" by Joseph SARDIN & Axeline T., https://bigsoundbank.com/handbrake-activated-1-s3100.html, CC0; in `luck-grab`.
- "Whoosh #3" by Joseph SARDIN, https://bigsoundbank.com/whoosh-3-s1795.html, CC0; in `luck-throw`.
- "038801_Steel Balls Dropping Into Cardboard Box" by Ted_Erski (via freesound_community), https://pixabay.com/sound-effects/film-special-effects-038801-steel-balls-dropping-into-cardboard-boxwav-64207/, Pixabay Content License; in `luck-rattle`.
- "Drumsticks #2" by Joseph SARDIN, https://bigsoundbank.com/drumsticks-2-s1489.html, CC0; in `luck-stop`.
- "slot machine payout" by jack126guy (via freesound_community), https://pixabay.com/sound-effects/film-special-effects-slot-machine-payout-81725/, Pixabay Content License; in `luck-jackpot`.
- "Counter bell #1" by Joseph SARDIN, https://bigsoundbank.com/counter-bell-s0479.html, CC0; in `luck-jackpot`, `luck-yes`.
- "Boing Spring Mouth harp 04-20-13 4" by pan14 (via freesound_community), https://pixabay.com/sound-effects/film-special-effects-boing-spring-mouth-harp-04-20-13-4-103346/, Pixabay Content License; in `luck-wild`.
- "wah wah sad trombone" by kirbydx (via freesound_community), https://pixabay.com/sound-effects/film-special-effects-wah-wah-sad-trombone-6347/, Pixabay Content License; in `luck-no`.
- "FX swanee whistle down" by v0idation (via freesound_community), https://pixabay.com/sound-effects/film-special-effects-fx-swanee-whistle-down-42035/, Pixabay Content License; in `luck-disaster`.
- "Crash (Pots and Pans)" by Henrythetrain (via freesound_community), https://pixabay.com/sound-effects/household-crash-pots-and-pans-107031/, Pixabay Content License; in `luck-disaster`.
- "Tent or curtain shower" by Joseph SARDIN, https://bigsoundbank.com/tent-or-curtain-shower-s0399.html, CC0; in `luck-close`.

#### The music under the wheel

"Winner Winner" by Kevin MacLeod (incompetech.com), from *Oddities* (2014),
https://freemusicarchive.org/music/Kevin_MacLeod/Oddities/Winner_Winner/, licensed under Creative Commons
Attribution 3.0 (https://creativecommons.org/licenses/by/3.0/). Ingram chose and downloaded it herself on
2026-11-29; the licence was read on the track's own page that day. Changes made: the opening 44 bars cut into a
seamless loop and turned down (`tools/audio-sketches/luck-throw.mjs`, `luck-music.ogg`); the original is kept in
`third-party/audio/luck-throw/`. Wherever the wheel's music is heard, this is its credit.

### Bells from Freesound, found by Ingram (25 November 2026)

Ten bell recordings Ingram chose and downloaded herself from Freesound on 2026-11-25, after the Audio Technician
asked for bells. Each licence was read on its own Freesound page that day. The originals are kept as downloaded in
`third-party/audio/freesound-bells/` (gitignored), with copies named by id in `audio/in-tray/found/`; they reach
the library through the pipeline (`data/audio/review.json`). Attribution licences require this credit; Sampling+
allows use and transformation with credit (never in advertising); the one NonCommercial sound (`elevator-bell`)
is for the private table only and never goes into anything sold.

- `cash-register-bell`: "Cash Register" by kiddpark, https://freesound.org/s/201159/, CC BY 4.0. In the campaign it
  is the bell of the church of Abadar (Ingram, 25 November 2026).
- `church-bells-peal`: "Church Bells, Borgweg, Hamburg, Germany 25th December Christmas" by vonfleisch,
  https://freesound.org/s/212037/, CC BY 3.0.
- `gamelan-gong-kantilan`: "GMB Kantilan 9.WAV" by anamorphosis, https://freesound.org/s/24629/, Sampling+.
- `elevator-bell`: "elevator_bell.wav" by Syna-Max, https://freesound.org/s/60344/, CC BY-NC 4.0.
- `temple-bell-daitokuji`: "Bell at Daitokuji temple,kyoto.wav" by nahmandub, https://freesound.org/s/131348/, CC0.
- `wind-chime-tolling`: "Wind Chime, Tolling, A.wav" by InspectorJ, https://freesound.org/s/411729/, CC BY 4.0.
- `struck-bowl`: "bowl_struck.wav" by suburban grilla, https://freesound.org/s/2166/, Sampling+.
- `old-church-bell`: "Old Church Bell.wav" by dsp9000, https://freesound.org/s/76405/, CC0.
- `shop-door-bell`: "shop_door_bell.wav" by 3bagbrew, https://freesound.org/s/57743/, CC0.
- `school-bell`: "School bell.wav" by deleted_user_7020630, https://freesound.org/s/378394/, CC0.

### "Domestic duck sound 01.wav" — Ganesh Mohan T (CC BY-SA 4.0): kept, not used

A field recording of a domestic duck in Kerala, the recorder's own work, from Wikimedia Commons:
https://commons.wikimedia.org/wiki/File:Domestic_duck_sound_01.wav, licensed CC BY-SA 4.0
(https://creativecommons.org/licenses/by-sa/4.0/). Fetched 2026-11-24 at Ingram's word into
`third-party/audio/domestic-duck-sound-01/` (gitignored); her own duck above replaced it the same day, so nothing
made from it ships. Anything that ever does is a derivative, shared under CC BY-SA 4.0 too, with this credit:
*made from "Domestic duck sound 01" by Ganesh Mohan T, CC BY-SA 4.0.*

## Session and scene music (`design/audio-system.md`)

### Source material: private table use only

The pipeline's raw sources, `audio/in-tray/music/` (gitignored), draw on four copyrighted, unlicensed
soundtracks, sorted by hand into folders named for dramatic use (`battle`, `briefing`, `playful`, and so
on). Processed copies live in `audio/library/` (also gitignored) and are served, loudness-matched, from
the private Foundry server to the six players only — never committed, uploaded anywhere public, or
distributed. Same private-table-use terms as the opening titles' song above.

- **Masamichi Amano — the *Giant Robo: The Day the Earth Stood Still* score**, performed by the Warsaw
  Philharmonic Orchestra. The bulk of the library: the campaign's tone is locked to this series
  ([[feedback_tone_giant_robo_not_eva]]), so its own score is the default in-session music. First named
  use: "Ashita e no Kibou" (track `05-masamichi-amano-ashita-e-no-kibou`), Ingram's pick for Scene 0,
  "From Up Here," 2026-09-27.
- **Shiro Sagisu — the *Neon Genesis Evangelion* score.** Filed under the `eva-3-*`/`OST1`/`OST2` names.
  Used freely for mood and cue variety (Ingram, 2026-09-17: the score itself is fine; only the series'
  *tone* is quarantined, per `design/research/evangelion/tone-guardrail.md`).
  `data/audio/review.json` records two corrupted `eva-3-*` sources, rejected and excluded from every
  pool.
- **Maurice Jarre — his waltz from *Is Paris Burning?* (1966)**, in
  `audio/in-tray/music/Directorate Theme Song - …mp3`. The Directorate's own theme.
- **Christopher Larkin — the *Hollow Knight: Silksong* original soundtrack (2025)**, 53 tracks, in
  `audio/in-tray/music/` as `01 Enter Pharloom.flac` to `53 Silksong.flac` (ids `01-enter-pharloom` …
  `53-silksong`). Provided by Ingram on 2026-11-25 for any scene it suits ("these are all tracks that you
  should feel free to use for scenes that they are suitable for"); encoded the house way, Opus 160k, at her
  choice.

Already credited on screen in the opening titles, above; the credit there stands for this broader,
in-session use too.

### Modular music (`design/dynamic-music.md`): Splice

`audio/in-tray/music/modular_music/`: 270 stem files, 18 songs, with filenames prefixed `DBK_`/`DBM_` plus a pack
code (e.g. `DBK_LI_109…`, `DBM_TC_87…`, and "Heroes", which opens the titles). They are Ingram's own 2026-10-24
download, used to build the dynamic-music engine (`design/dynamic-music.md`) and the opening titles' sound.
**Source and licence, confirmed by Ingram on 2026-11-25:** "the modular music was all downloaded from Splice so I
have permission to use all of it under that license". Splice's sounds licence covers use in her own productions,
and forbids redistributing the samples on their own, as they are. So the raw files stay in the gitignored
`audio/in-tray/` and their processed stems in the equally gitignored `audio/library/music/`. They are never
committed or shared as loose files, and are played only inside the campaign.

