# Wanted sounds

The sounds the Audio Technician Agent would like to find as real recordings, because making them would sound made.
Card **bi-a67.58** tracks this list. Ingram, 24 November 2026, relayed by the Boss: "Hold fire on Freesound,
currently I cannot access it. You only need to flag sounds you'd like for now." So nothing here is downloaded, and no
account is made, until she says. When one is found, it gets its licence checked, an entry in `CREDITS.md`, and the
usual path through the pipeline (`README.md`), and its line here moves to **Found**.

Each entry gives the id it would take, what it is, the scene it is for, why it must be found rather than made, and
where it might be. "Freesound" means CC0 recordings only, which need no credit line (a credit is still written).
Other places worth looking, licence to be checked each time: Sonniss's free GDC bundles (royalty-free, no account),
Pixabay sound effects (Pixabay Content License), and her own packs once bi-9t6 says what they are.

## Intake Medicals (B1.C1.E1.S3), the intake hall

The hall's made sounds already exist (`tools/audio-sketches/intake-hall.mjs`: the fan, the clock, the tube clinks and
the cap). Until these come, the soundscape plays the made ones and the GM says the stamp and the screen.

| id | what | kind | why found, not made | where it might be |
|---|---|---|---|---|
| `intake-hall-room-tone` | A large empty hall with a hard floor and high ceiling, the windows shut, the outside faint and far off. A loop of a minute or more, with no voices or footsteps. | ambience, loop | A real room's air is many small sounds at once. Made room tone sounds like filtered hiss. | Freesound "room tone hall", "empty gymnasium", "school hall"; Sonniss bundles (room tones) |
| `intake-rubber-stamp-1` to `-3` | A rubber stamp thumped onto paper on a wooden counter: single thumps, and one double. | sfx, scatter | The thump is wood, felt, ink pad and paper together. Made, it sounds like a drum. | Freesound "rubber stamp", "stamping documents", "office stamp" |
| `intake-stamp-firm` | One heavy, satisfying stamp thump, for comic timing. The pick of the stamp recordings. | sfx, cue 3 | As above | As above |
| `intake-paper-shuffle-1`, `-2` | A stack of forms squared up, sheets shuffled. | sfx, scatter | Paper is noise with a texture that synthesis does not get right. | Freesound "paper shuffle", "papers handling" |
| `intake-page-turn` | A page of a ledger or form turned. | sfx, scatter | As above | Freesound "page turn" |
| `intake-bench-creak-1`, `-2` | A wooden school bench creaking as someone shifts their weight. | sfx, scatter | Wood creaks are stick-slip friction, very hard to make convincing. | Freesound "wooden bench creak", "chair creak" |
| `intake-cough-1`, `-2` | A polite cough in a quiet room, one male and one female, not ill-sounding. | sfx, scatter | A voice. Never synthesised. | Freesound "cough"; the in-tray's `CoughFemale_SFXB.2011.wav` once bi-9t6 clears it |
| `intake-shoe-scuff-1`, `-2` | A shoe scuffed on a hard floor, someone shifting while they wait. | sfx, scatter | Friction on a surface, like the creaks | Freesound "shoe scuff", "footstep shuffle" |
| `intake-screen-fold` | A hinged, metal-framed cloth privacy screen folded up and set against a wall: cloth flapping, the frame rattling. | sfx, cue 1 | Several objects moving at once. Made, it would sound artificial. | Freesound "folding screen", "folding chair", with cloth from "fabric flap"; may need two layered |
| `intake-clerk-hum` | A man humming a few bars under his breath, contented and tuneless-ish, muffled. Mr. Seki. | sfx, scatter | A voice, never synthesised. If none fits, the GM hums. | Freesound "man humming"; or Ingram or a friend records ten seconds on a phone |

## The Luck Throw wheel (bi-yeu.22's child, "Luck Throw sounds"), 29 November 2026

Ingram's prize wheel for asks outside the rules: "really fun", "a gag for the players", with "fun pachinko style
noises". Each cue is one file, `module/stagecraft/assets/luck/<cue>.ogg`: short and dry, about -16 LUFS (the
Stagecraft Agent's spec). Candidates were read on their own pages on 29 November. **Nothing is downloaded until she
says yes, file by file.**

Sources:
- **BSB** is BigSoundBank: CC0, no account needed. Its pages block scripted fetches, so each file is downloaded in a
  browser.
- **Px** is Pixabay: the Pixabay Content License, no credit required (credited anyway). MP3 only. No size is shown,
  and whether a download needs a login is not known. Most Px files are copies of CC0 Freesound originals, noted where
  checked.
- **WC** is Wikimedia Commons: the licence is on each file page, and the file can be fetched directly.

| cue | first pick | licence, size, length | alternative | made from it |
|---|---|---|---|---|
| `luck-curtain` | Px "Snare roll" by lucianodato, https://pixabay.com/sound-effects/musical-snare-roll-84943/ (a real Pearl snare at 20 cm) | Px (CC0 at Freesound), about 85 KB, 1.5 s | Px "curtain" by BraveFrog, https://pixabay.com/sound-effects/household-curtain-82308/ (CC0 at Freesound, 518 KB, 2 s) | as it is, faded |
| `luck-reveal` | Nothing real found. The brass "ta-da"s are all virtual instruments. Nearest: Px "Two Kazoo Fanfare" by pel2na, https://pixabay.com/sound-effects/film-special-effects-075667-two-kazoo-fanfarewav-83382/ | Px (CC0 at Freesound), 512 KB, 3 s | BSB "Battery Joke #1" (a ba-dum-tss), https://bigsoundbank.com/battery-joke-s0433.html (CC0, 852 KB, 5 s) | the kazoos, trimmed to 2 s, or a counter-bell ding run up under the coin cascade |
| `luck-tick-1` to `-4` | BSB "Fishing reel, fast", https://bigsoundbank.com/fishing-reel-fast-s1435.html (a studio recording, ratcheting clicks) | CC0, 2.0 MB WAV, 15 s | Px "Wheel Spin Click Slow Down" by pooky1, https://pixabay.com/sound-effects/film-special-effects-wheel-spin-click-slow-down-101152/ (CC0 at Freesound, 718 KB). A real game-show wheel exists only on Freesound (tony_bear 274007, leocb 752284, both CC0, need an account) | four single clicks of 30 to 60 ms, cut from one recording and varied slightly in pitch |
| `luck-grab` | BSB "Handbrake, activated #1", https://bigsoundbank.com/handbrake-activated-1-s3100.html (a real ratchet catch) | CC0, 207 KB, 2 s | BSB "Creaking closet door", https://bigsoundbank.com/creaking-closet-door-s0305.html (CC0, 268 KB) | trimmed to under 0.5 s |
| `luck-throw` | BSB "Whoosh #3", https://bigsoundbank.com/whoosh-3-s1795.html (a long rope swung) | CC0, 258 KB, 1 s | BSB "Sword Through the Air", https://bigsoundbank.com/sword-through-the-air-s0128.html (CC0, 21 KB) | as it is |
| `luck-rattle` | Px "Steel Balls Dropping Into Cardboard Box" by Ted_Erski, https://pixabay.com/sound-effects/film-special-effects-038801-steel-balls-dropping-into-cardboard-boxwav-64207/ (real ball bearings pouring) | Px (CC0 at Freesound), 4.0 MB, 24 s | Px "Akasaka Pachinko Parlor" by markystar, https://pixabay.com/sound-effects/city-akasakapachinkoparlorlunchtime-4micsstereoexpanded-34769/ (CC0 at Freesound, 20 MB, 59 s; the parlour's music is in it) | a 2 to 3 s cut, looped seamlessly |
| `luck-stop` | BSB "Drumsticks #2", https://bigsoundbank.com/drumsticks-2-s1489.html | CC0, 253 KB, 2 s | BSB "Cartoon 'block' #1", https://bigsoundbank.com/cartoon-block-1-s2270.html (CC0, 25 KB) | one clack cut out |
| `luck-jackpot` | Px "slot machine payout" by jack126guy, https://pixabay.com/sound-effects/film-special-effects-slot-machine-payout-81725/ (real Vegas coin drops) | Px (CC0 at Freesound), 716 KB, 4 s | Px "quarters from machine" by DisasterServices, https://pixabay.com/sound-effects/city-quarters-from-machine-20188/ (CC0 at Freesound, 19.9 MB, 73 s) | the coins, under a counter-bell ding run up, 2 to 3 s |
| `luck-yes` | BSB "Counter bell #1", https://bigsoundbank.com/counter-bell-s0479.html (a hotel desk bell) | CC0, 1.2 MB, 13 s | BSB "Counter Bell #3", https://bigsoundbank.com/counter-bell-3-s2531.html; or `shop-door-bell` already in the library (CC0) | one ding |
| `luck-wild` | Px "Boing Spring Mouth harp" by pan14, https://pixabay.com/sound-effects/film-special-effects-boing-spring-mouth-harp-04-20-13-4-103346/ (a real jaw harp) | Px, 1 s | WC "NoiseCollector KazooA.wav", https://commons.wikimedia.org/wiki/File:NoiseCollector_KazooA.wav (CC BY 3.0, 358 KB, 4 s) | as it is |
| `luck-no` | Px "wah wah sad trombone" by kirbydx, https://pixabay.com/sound-effects/film-special-effects-wah-wah-sad-trombone-6347/ (a real trombone) | Px (CC0 at Freesound), 897 KB, 5 s | WC "Sad Trombone.wav", https://commons.wikimedia.org/wiki/File:Sad_Trombone.wav (CC BY 4.0, 844 KB, 4.8 s) | trimmed to 3 s |
| `luck-disaster` | Px "FX swanee whistle down" by v0idation, https://pixabay.com/sound-effects/film-special-effects-fx-swanee-whistle-down-42035/, then Px "Crash (Pots and Pans)" by Henrythetrain, https://pixabay.com/sound-effects/household-crash-pots-and-pans-107031/ | Px, 1 s and 3 s | BSB "Broken Plate #1", https://bigsoundbank.com/broken-plate-1-s1643.html (CC0, 246 KB) for the clatter | the whistle sliding down into the crash, 2 to 3 s |
| `luck-close` | BSB "Tent or curtain shower", https://bigsoundbank.com/tent-or-curtain-shower-s0399.html (soft fabric) | CC0, 2.2 MB, 26 s | the BraveFrog curtain from `luck-curtain` | a soft 1 s cut |

Rejected:
- Brass ta-das made with virtual instruments (Kontakt, GarageBand).
- BigSoundBank's drum rolls, which are a sampled instrument.
- Pachinko recordings that are NonCommercial only, or that need an account and have music in them.

## Found

- **The Luck Throw wheel**, 29 November 2026: all its cues, from 14 of the recordings above (first picks, with the kazoo fanfare for `luck-reveal`), approved by Ingram and downloaded that day; cut by `tools/audio-sketches/luck-throw.mjs` into `module/stagecraft/assets/luck/`, credited in `CREDITS.md`, live in build 31dbed6a.
- The intake hall's sounds are still wanted.
