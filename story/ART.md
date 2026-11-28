# Art

*Plot 2.0 · the pictures · decided by Ingram on 21 November 2026 (D116, from C21)*

---

## Summary

**Redoing the artwork is part of the plan.** Every picture in the campaign is remade in one look, early-1990s
Japanese OVA cel, and chosen with care, one at a time. What is chosen here is the official selection for when the
plot is revamped entirely.

**Where it is going.** One day the 2.0 plan is one illustrated document: the whole of `DEPTH.md`, with pictures
from the story, to sell the world as a place. So every chosen picture names the section of `DEPTH.md` it belongs
to. Pictures of history earn their place twice: as handouts, and as flashback scenes.

**Where it stands.** Book One's main people, its first places, and first pictures of the city, its history, the
Watcher's children and the Frames. Section 4 is the list. Section 6 is what is still to do.

---

## 1. The look

- **Early-1990s OVA cel.** In her words: "1990's OVAs are very precious to me because that was when I was growing
  up." Not generic, not concept art, not a sombre print: those were tried on 21 November and turned down.
- **The mood fits the subject.** "Make the mood fit the character or scene." Night, rain, neon, dawn: whatever the
  person or the moment needs. Not everything is cheerful.
- **A picture looks its part.** A petty man is unpleasant. A spy is a grown woman. A nuar woman is a woman, with a
  minotaur's neck and hands. Nobody is dressed to be revealing, and nobody is sexualised.
- **The figure and the ground are painted in one hand.** Never an anime drawing on a photograph.
- **The house sentence.** It goes in every prompt, word for word, after the subject and its mood. It changes only
  here, and a change is dated.

  ```text
  early-1990s Japanese OVA anime cel, hand-painted on acetate over a hand-painted gouache background: crisp
  confident ink linework, two-tone cel shading with bold hard-edged shadow shapes, highlight shapes cut into the
  hair, rich colour, subtle 35mm film grain, the background painted in the same hand as the figure with simplified
  shapes and no photographic detail, 1950s Japanese harbour-city period
  ```

  (21 November: the clause about the background was added after Evangeline's first portrait put a cel figure on a
  photographic room.)
- **One film stock.** Every chosen picture goes through the colour pass, `tools/art-grade` at medium strength, to
  the frozen centre in `tools/art-grade/target-ova.json`. It gives the whole set one ink-black floor, one paper-white
  ceiling and one saturation limit, and pulls colour casts part of the way together, so a portrait does not look
  pasted onto a backdrop. Mood survives: a neon scene stays blue. On the first 34 pictures it brought the set about
  twice as close together.

## 2. How a picture is made

1. **Brief from `DEPTH.md`, never from memory.** Age, ancestry, what they wear, what their hands are doing, where
   they stand. Keep out of the picture anything the players learn later. A picture that gives a secret away is
   marked *GM only* in section 4.
2. **One prompt:** the subject, its mood and light, the house sentence, then `--ar 2:3` for a person, `--ar 2:1`
   for a place or a scene, `--ar 1:1` for a handout, and `--stylize 150` with the usual `--no` list.
3. **One batch of four, or several.** Importance sets the effort, and slow mode costs her nothing but time (C29).
   Manako, who will be seen most, had 52 candidates.
4. **Choose by section 3,** and say why in a line.
5. **Fix by editing, not by rolling again.** Midjourney 8's `--edit <picture>` (its *Attach to prompt* box) changes
   only what the prompt asks: Vetch made meaner, Evangeline built from a take Ingram pointed at, Rand cut off at the
   wrist, Manako made fifteen years younger.
6. **The same face in another picture:** an edit given two pictures, whose prompt says that the face in the first is
   the face of the person in the second: `in the first image, … his face is the face of the man in the second image`.
7. **A pair that must line up,** such as Manako masked and unmasked: make the face, then edit the mask on; or make
   the mask, edit the face back with a second picture, and keep only the area where the mask was. Either way, only
   the face changes.
8. **Grade it, file it** in `art/images/`, and add it to section 4.

(How Claude drives it. Midjourney 8.2 at midjourney.com, in Ingram's own Chrome, logged in, with Raw mode on. A
prompt is put into the box by script and sent; the four pictures are fetched from Midjourney's image server and
kept in `art/rounds/`. A page reload loses the script, and the server sometimes refuses a fetch, so fetches are
retried, with a browser's full request headers. A prompt carries `--relax`; a button, such as Upscale, runs at the
account's default speed, so for upscales the default is set to Relax and put back to Fast afterwards. Her default is
Fast.)

**What Midjourney gets wrong, and the fix.**

- An animal word is taken literally. "Still as herons" drew herons; describe the shape instead (`an eyeball on a
  thin stalk`) and put the animals in `--no`.
- A wide scene grows a big face in the foreground. Say `nobody close to the viewer`, and put `portrait, close-up,
  face` in `--no`.
- A ghostly shape drawn "grey and wet" turns into rock. Put `rock, cliff, iceberg, stone` in `--no`.
- Some words in `--no` make it drop a prompt without a word of explanation. If a job never appears, send it again
  with a plainer `--no` list.
- A creature-headed woman turns into a woman in a mask unless the prompt says `the real head of` and `no human face`.
- It invents its own lettering, and Midjourney's crew numbers and signs are never to be trusted.
- It rewrites a long prompt before it runs it, so a job cannot be found by its own words, and other sessions use
  the same account at the same time. Find a job by one plain word that survives the rewrite, look at it before
  filing it, and look before sending again: a job that seems lost has usually run.
- **A crowd is more than Midjourney can cope with. A standing rule (C29, C31):** draw one figure wherever the moment
  allows, and let the others be felt by their light, their shadow or what they left behind: Whale Night's dawn is
  Baldwin alone on the quay. If a crowd truly cannot be avoided, be careful: it will need a lot more work to get
  right, and it is marked *her check*, because Ingram checks it herself before it is chosen.
- A framed portrait collects people standing in front of it (C29). Hang it far off, down a corridor, seen from
  further away.

**Slow mode, and her own pictures** (C29). Since 21 November her plan is Standard: slow (Relax) generation without
limit, and fifteen fast hours a month. Every job is sent slow, with `--relax`: she does not mind how long a picture
takes, and wants it right. So send as many batches as a picture deserves. (C24's limit, 39 fast minutes left of
200, is past.) She also redoes the hard pictures herself and leaves them in her Downloads folder. They replace
mine after the colour pass, and are kept with the pictures they replaced in `art/rounds/round10-hers/`.

## 2a. A scene painting is measured for the stage (D117)

Every scene painting that is chosen, before it goes on the stage, is measured by **scene geometry**
(`tools/scene-geometry/`), with care: "each scene deserves careful care and attention". It works out the scale, the
perspective and where the lights are, so that the people on the stage stand, shrink and are lit as the painting
says.

1. **The machine measures.** The painting's straight lines and where they meet (the horizon and the vanishing
   point; with two points, the lens as well), the floor, the shapes standing on it (counters, tables, benches), and
   its lamps and windows.
2. **Claude judges by eye.** Every correction has a reason, written in
   `reviews/scene-geometry/judgements/<scene>.json`. Paintings cheat perspective, and that is expected. The judging
   also sets **scale and placement** (D122): cards keep "some semblance of real scale", erring "slightly on the big
   side" (a card is a person, sized from how high the painter's eye was, then made 1.15 times bigger, and no bigger
   than lets the party of six stand in the wings), and the places to stand are put where they tell the scene's story
   (in the headlight, behind the desk, at the foot of the stair).
3. **The bench proves it.** The scene drawn with people on their marks, before and after, on the processor.
4. **Ingram approves** from the contact sheet (`reviews/scene-geometry/<scene>.jpg`) and the proofs. Only then does
   anything reach the stage.

The prototype ran on three of today's paintings on 21 November. On two of them the hand-set horizon was wrong: in
the Assembly hall the painting's own lines and the sea through its doors put it at 0.80, not 0.62, so the stage drew
a person at the back of the hall about three times too big. The floors, the shapes and the lamps needed the eye in
all three. Nothing more is measured until the new scene paintings exist.

## 3. What is checked before a picture is chosen

1. It is the right person, by `DEPTH.md`: age, ancestry, build, clothes, what their hands do.
2. It is in the house look, and the figure and the ground are in one hand.
3. The mood and the light fit the person or the moment.
4. Nothing in it gives away a secret, unless it is marked *GM only*.
5. Nobody is dressed to be revealing or drawn to be sexualised.
6. Nothing in it is from after the 1950s, unless it is meant to be alien.
7. Letters that Midjourney invented are noted. Real signs and type are set by hand.
8. A place has room in front for people to stand.
9. Hands, faces and the number of fingers are right.
10. Of the four, it is the one that would sell the world best.
11. A scene picture paints nobody who will stand on the stage as a card; statues stay (Ingram, through the Boss, 23 November).
12. A held-back person's card art is filed under a neutral id, never a name (`shape-tall`, not the person), because a file name reaches every player's browser; and the founders' true-form portraits are never a default card (H11, the cold open, 23 November).

## 4. The selection

**Status:** *approved* (Ingram has said it is right), *chosen*, *her pick* (she chose it herself), *her check* (it
shows a crowd, so she checks it herself, C31), *to redo* (she has said it is wrong), *GM only* (it shows a secret). Files are in `art/images/`. A section is where it belongs in `DEPTH.md`.

### People of Book One (`B1/the-people-of-book-one`)

| Who | File | Status | Note |
| --- | --- | --- | --- |
| Takamine, the Deputy Director | `person-takamine.png` | chosen | `DEPTH.md` gives no looks; these are mine |
| Rupiah | `person-rupiah.png` | chosen | Not shown as a founder |
| Doctor Mordant | `person-mordant.png` | chosen | |
| Rand | `person-rand.png` | chosen | Round 3's best take, edited off at the wrist |
| The Test Pilot | `person-test-pilot.png` | chosen | No bead, no spirits |
| Section Officer Vetch | `person-vetch.png` | chosen | Edited meaner, to her note |
| Wren | `person-wren.png` | chosen | |
| Nobu | `person-nobu.png` | chosen | About sixty |
| Evangeline Bright | `person-evangeline.png` | approved | Built from the take Ingram pointed at |
| Agent Evangeline | `person-evangeline-agent.png` | approved, GM only | Her own face, in her dangerous agent mode. It shows her secret |
| Anabala | `person-anabala.png` | chosen | Ingram's own portrait, redrawn in the house look |
| Taka | `person-taka.png` | chosen | |
| Hulda Brack | `person-hulda.png` | chosen | A minotaur's neck and hands, cow's ears, nothing revealing (round 6) |
| Major Hesk | `person-hesk.png` | approved | Redrawn so that he is nothing like Takamine |
| Captain Oshiro | `person-oshiro.png` | chosen | |
| Bonfire Kessel | `person-kessel.png` | chosen | |
| The Young One | `person-young-one.png` | chosen | No lens, no mask |
| Manako | `person-manako.png` | chosen | 52 candidates; fifteen years younger and larger than life |
| Miss Tanuma | `person-tanuma.png` | chosen | |
| Dame Ottoline Marsh | `person-ottoline.png` | her pick | The sword is right |
| Auntie Chalk | `person-auntie-chalk.png` | approved | A goblin, so green: `DEPTH.md` has her tired of being asked whether the little blue ones are her cousins |
| Nozomi | `person-nozomi.png` | chosen | Drawn human |
| Pip | `person-pip.png` | chosen | Of Evangeline's people; the hand mended (round 6) |
| Inspector Sumida | `person-sumida.png` | chosen | |
| Kiri | `person-kiri.png` | chosen | |
| The Soldier | `person-soldier.png` | her pick | Her own (round 12): masked only, a staff and a weighted net, in the rain |
| Doctor Hirata | `person-hirata.png` | chosen | |
| Madam Suzume | `person-suzume.png` | chosen | A crow's head, not a mask |
| Lucky Drago | `person-drago.png` | chosen | |
| Mr. Pell | `person-pell.png` | chosen | |
| Section Officer Kanbara | `person-kanbara.png` | chosen | chosen by me (round 17, 22 November, before D153); shown to her in the gallery, no note from her yet; a strix |
| Sachi | `person-sachi.png` | chosen | chosen by me (round 17, 22 November, before D153); shown to her in the gallery, no note from her yet; crew chief in a headscarf |
| Thunderclap Mitsu | `person-mitsu.png` | chosen | chosen by me (round 17, 22 November, before D153); shown to her in the gallery, no note from her yet |
| Ren | `person-ren.png` | chosen by me (round 34, 24 November; her check before play) | elf-blooded first-year in Mitsu’s uniform and sky, blushing over a napkin poem, a pencil behind his ear; made to pair with Mitsu |
| Lark Ibuse | `person-lark.png` | chosen by me (round 34, 24 November; her check before play) | a young crow-headed tengu in a uniform a size too big, beak open, holding up a fan of pilots’ cigarette cards |
| Mr. Seki | `person-seki.png` | chosen by me (round 34, 24 November; her check before play) | the registry’s elf-blooded clerk, cardigan and round spectacles, eyes closed and humming as he stamps, his rack of stamps beside him |
| Mayor Okabe | `person-okabe.png` | chosen | chosen by me (round 17, 22 November), confirmed with the Boss (round 27, 23 November, D153); her check before play; a tanuki |
| Brother Nine | `person-brother-nine.png` | chosen | chosen by me (round 17, 22 November), confirmed with the Boss (round 27, 23 November, D153); her check before play; an automaton |
| Granny Kame | `person-granny-kame.png` | chosen | her note (22 November): the mottled take, which I then filed |
| Sister Marit | `person-sister-marit.png` | chosen | chosen by me (round 17, 22 November), confirmed with the Boss (round 27, 23 November, D153); her check before play; a sunflower leshy |
| Dame Sabine Ardier | `person-sabine.png` | her pick | her pick (round 20): her own redone centaur knight, after her note that mine was a rider on a headless horse |
| Big Sister Shimazu | `person-shimazu.png` | chosen | redone on her notes (rounds 17 and 18): a water-buffalo head with a mouth, bovine hands, one fur colour, tall |
| The Anchor | `person-anchor.png` | chosen | chosen by me (round 17, 22 November, before D153); shown to her in the gallery, no note from her yet |
| Reika Asano | `person-reika-asano.png` | chosen | chosen by me (round 18, 22 November, before D153); shown to her in the gallery, no note from her yet |
| Mr. Ibuki | `person-ibuki.png` | her pick | her word, 23 November (through the Boss): "I love the current portrait, no changes needed." Drawn as a fox in a grey suit, a pair at a glance with the tanuki mayor (round 18; confirmed with the Boss, round 27); a kitsune |
| Shinobu | `person-shinobu.png` | chosen | chosen by me (round 18, 22 November, before D153); shown to her in the gallery, no note from her yet; a tengu; the weakest of the ten (face in shadow), a possible retry |
| Chief Marrow | `person-marrow.png` | chosen | chosen by me (round 18, 22 November, before D153); shown to her in the gallery, no note from her yet; a dwarf |
| Instructor Dreng | `person-dreng.png` | chosen | redone on her note (round 18): a real PF2e hobgoblin from the pictures she sent |
| Advocate Kagami | `person-kagami.png` | chosen | chosen by me (round 18, 22 November, before D153); shown to her in the gallery, no note from her yet; a nagaji |
| O-Riku | `person-o-riku.png` | chosen | chosen by me (round 18, 22 November, before D153); shown to her in the gallery, no note from her yet; an azarketi |
| Brother Calder | `person-calder.png` | chosen | chosen by me (round 18, 22 November, before D153); shown to her in the gallery, no note from her yet; a tripkee |
| Mr. Nezu, the Bookkeeper | `person-nezu.png` | chosen | chosen by me (round 18, 22 November, before D153); shown to her in the gallery, no note from her yet; a ratfolk |
| Lieutenant Arima | `person-arima.png` | chosen | chosen by me (round 18, 22 November, before D153); shown to her in the gallery, no note from her yet |
| Dry Jiro | `person-dry-jiro.png` | chosen | chosen by me (round 18, 22 November, before D153); shown to her in the gallery, no note from her yet; a cat, by D132 |

### Places

| What | File | Section | Status |
| --- | --- | --- | --- |
| Bell Street | `place-bell-street.png` | B1.C4/bell-street | chosen |
| Shigure-an, Manako's tea house | `place-shigure-an.png` | B1.C1.E1.S8 | chosen |
| Hangar Two, empty | `place-hangar-two.png` | B1.C1.E2.S5 | chosen |
| The Hill of Twenty Temples | `place-twenty-temples.png` | P1.11 | her pick: a clash of faiths up a steep, forested Japanese hill, her own upscale (round 10) |
| The temple stairs | `place-the-temple-stairs.png` | P1.11 | chosen: in its cedar forest (round 7) |
| The Range | `place-the-range.png` | B1.C1.E2.S6 | chosen |
| The Slope at night | `place-the-slope-at-night.png` | P1.11 | chosen |
| A Kurose kitchen: the wireless, and the bag by the door | `place-a-kurose-kitchen.png` | P1.15 | chosen |
| The fish market | `place-the-fish-market.png` | B1.C2.E4.S7 | her check: a crowd |

### Kamo-ya, the quacking duck shop (`B1-kamo-ya`)

Ingram asked for it directly (through the Boss, 24 November). Not staged yet: the NPC Agent stages it when its scene comes down the line.

| What | File | Status | Note |
| --- | --- | --- | --- |
| The shopfront | `place-kamo-ya-shopfront.png` | chosen with the Boss (round 31, D153; her check before play) | a corner shop open on two sides, duckling noren, duck lanterns, duck bentō tins, a wide empty lane in front |
| The back office | `place-kamo-ya-office.png` | chosen with the Boss (round 31, D153; her check before play) | the desk nobody sits at, a duck lamp, a duck calendar, postcards, the in-tray |
| Gon (card) | `person-gon.png` | chosen with the Boss (round 31, D153; her check before play) | a crow tengu in a falling-apart duck costume, the foam bill pushed over his real beak, a dead stare |
| Hinata (card) | `person-hinata.png` | her pick | her word, 24 November (through the Boss): "My pick". The gnome in the too-big duck suit, a soft closed smile, grey-blue hair with pink streaks, hands clasped, before the counter (round 31, take hi3-1). Her note, "it looks like a mass of ducks": the pile behind her replaced by the costume's own fabric tail, only that region taken from an edit (`rounds/round31/tail_composite.py`). Her pick replaces the hard-stare version the Boss and I chose, which stays in the round folder (`person-hinata-stare.png`) |
| Ondine Ninebells (card) | `person-ondine.png` | chosen with the Boss (round 31, D153; her check before play) | a fey illusionist, lavender, silver bells in her hair, rain; a modest high-necked gown (an edit covered a slipping robe) |
| Mr. Kamo (card) | `person-kamo.png` | chosen with the Boss (round 31, D153; her check before play) | my call, not human: a jolly kappa in a linen safari suit and pith helmet, a camera, a labelled suitcase |
| Mrs. Kuwahara (card) | `person-kuwahara.png` | chosen with the Boss (round 31, D153; her check before play) | an elderly halfling, furious, a slipper raised, in her doorway |
| The lucky waving duck (prop card) | `card-waving-duck.png` | chosen with the Boss (round 31, D153; her check before play) | white and gold, mid-wave, a red collar and bell, a coin under one wing; the Fey's anchor |
| Kamo's postcard (handout) | `handout-kamo-postcard.png` | chosen with the Boss (round 31, D153; her check before play) | the safari picture, and a back lettered by hand (`rounds/round31/postcard_back.py`): "Business booming? Back in spring! QUACK! - K."; the address says "Market Lane" and may need re-lettering once the Map Agent names the shop's street |

### Generic faceless portraits: the standing fallback set

Ingram, 23 November (through the Boss): "generic faceless portraits for when something happens and it's improvised or scenes where they don't see the characters face... the fallback artwork for cases where we don't have something better suited yet." The face is never seen and nothing says the people, so any recruit, person or improvised face can stand behind one; each is a strong silhouette that reads small. Slightly more painterly than the cast on purpose, so they read as someone we haven't met. Stagecraft wires them in as the fallback (bi-a67.33).

| Card | File | Status | Note |
| --- | --- | --- | --- |
| A figure in a coat | `generic-coat.png` | chosen with the Boss (round 29, D153; her check before play) | long belted coat and wide hat, back to us, a sunlit street of wooden shops |
| A hooded figure | `generic-hood.png` | chosen with the Boss (round 29, D153; her check before play) | cloaked and hooded, black against a glowing doorway |
| A small figure | `generic-small.png` | chosen with the Boss (round 29, D153; her check before play) | a yellow hooded raincoat and umbrella, from behind, a wet cobbled lane |
| A large figure | `generic-large.png` | chosen with the Boss (round 29, D153; her check before play) | very broad, heavy coat and cap, back turned, a quay at red dusk with cranes |
| A figure at night | `generic-night.png` | chosen with the Boss (round 29, D153; her check before play) | coat and hat, dark under a street lamp in the rain |

### Episodes One and Two: every place, for the stage (C31)

Each place of Episodes One and Two gets a new picture, one at a time: generate, critique, then regenerate or pick,
and again, until it is right. A stage picture is empty of people (the cards stand in front of it), has room in
front, and is `--ar 2:1`. The old paintings it replaces are in `artwork/scenes/` (generic concept art, kept until
the old plot is replaced). Then each goes through scene geometry (section 2a). All of them are upscaled to
3072 x 1536 (C33): Midjourney's Upscale (Subtle), slow; a picture mended by hand is mended again at the new size
(the Plot Room's lamps, `art/rounds/upscales/twenty_lamps.py` at twice the scale).

| Scene | Place | File | Status |
| --- | --- | --- | --- |
| E0 The Induction (Session 0) `E0` | The landing: the world from very high up, the bay, the city, the island | `place-from-up-here.png` | her pick (round 15), reused: E0 plays on the landing, so its picture is the same painting the table gathers on (C73); no new picture needed (QA's D2, through the Boss, 23 November) |
| E1 Cold open, First light `B1.C1.E1/cold-open-first-light` | The glass crater at first light under Absalom's walls, two hundred years ago; no figures (the six are cards on the rim) | `place-first-light.png` | chosen by Ingram (round 35, 28 November: "A Storm Scar is better"), replacing round 21 ("kinda dull looking"): the storm’s aftermath under lifting clouds, wheat swirled flat in spirals, a broken windmill and a smashed barn, the cracked glass crater with a violet heart and steam, and the storm’s trail, a channel of glowing purple embers, running from the rim off the right edge past the burned temple; the walls and towers across the horizon, sun low left; edited (t1) and upscaled, 3072 x 1536. Needs scene geometry again before the stage (D117) |
| E1 Cold open, the four on the rim (cards) `B1.C1.E1/cold-open-first-light` | Four faceless silhouettes against the dawn: huge and stooped in a shaggy horsehide coat; tall, with a braid; very thin, arms folded, a dark coat buttoned to the neck; very small, under a great hat with a trailing scarf | `shape-huge-stooped.png`, `shape-tall.png`, `shape-very-thin.png`, `shape-very-small.png` (512 x 768) | picks with the Boss (round 25, H11, D153; her check before play): shapes only, rimmed by first light from low left, one trait each from the old portrait and nothing that says the species; neutral ids. The very small one reads small only by its card's scale on the stage |
| E1 S1 From Up Here | The world from very high up: the bay, the city, the island | `place-from-up-here.png` | her pick (round 15): her own hand-painted version, the artificial island made much smaller beside the city, under its mountains and the curve of the world |
| E1 S1 The Mind's Eye, dawn | A Kurose kitchen: the wireless, the bag by the door | `place-a-kurose-kitchen.png` | reused, chosen with the Boss (D153; her check before play): no person in it, a floor and a lamp for the cards, the wireless and the packed bag the glimpse needs; better than the bell recorder, which shows one strip, not twenty pens; upscaled (round 22) |
| E1 S1 The Mind's Eye, dawn | The Bell Office, its slate chalked 0 | `place-minds-eye-bell-office.png` | made for the Boss (round A, 23 November; her check before play): her Bell Office with the 2 on the slate painted out and a 0 chalked by hand (`rounds/round25/slate_zero.py`), because the day before the six arrive is a nought; Miss Tanuma is a card |
| E1 S1 The Mind's Eye, the end | From Up Here at night | `place-from-up-here-night.png` | made for the Boss (round A; HER CHECK before play: it is her own painting): a hand night grade, every brushstroke hers, only light and colour changed; the city and the island lit where her painting already had fine built-up detail (`rounds/round25/night_grade.py`) |
| E1 S1 The Mind's Eye `B1.C1.E1.S1` | Hori, the night watchman (card) | `person-hori.png` | chosen with the Boss (round 27, D153; her check before play): a painted background for its glimpse, in the same hand as the old portraits, because a card is a framed standee: an old watchman, lantern lit, on the night tram street |
| E1 S1 The Mind's Eye `B1.C1.E1.S1` | Dawn: the woman with the bag (card) | `card-bag-woman.png` | chosen with the Boss (round 27, D153; her check before play): a painted background for its glimpse, in the same hand as the old portraits, because a card is a framed standee: kneeling to repack the bag by the kitchen door at dawn |
| E1 S1 The Mind's Eye `B1.C1.E1.S1` | Morning: the small boy (card) | `card-small-boy.png` | chosen with the Boss (round 28, D153; her check before play): redrawn as a gnome boy; same pose, background and id |
| E1 S1 The Mind's Eye `B1.C1.E1.S1` | Late morning: the fishwife (card) | `card-fishwife.png` | chosen with the Boss (round 28, D153; her check before play): redrawn as a stout dwarf woman, no beard so she reads as a woman at a glance, russet braids, apron and boots; same pose, background and id |
| E1 S1 The Mind's Eye `B1.C1.E1.S1` | Afternoon: the freelance (card) | `card-freelance.png` | chosen with the Boss (round 27, D153; her check before play): a painted background for its glimpse, in the same hand as the old portraits, because a card is a framed standee: a scarred half-orc favouring his orc side, ragged coat and broadsword, in the Day Board shed |
| E1 S1 The Mind's Eye `B1.C1.E1.S1` | Afternoon: the woman with the tall bow (card) | `card-archer.png` | chosen with the Boss (round 27, D153; her check before play): a painted background for its glimpse, in the same hand as the old portraits, because a card is a framed standee: hooded, a bow taller than she is, in the Day Board shed |
| E1 S1 The Mind's Eye `B1.C1.E1.S1` | Afternoon: the three brothers in matching armour (one card) | `card-three-brothers.png` | chosen with the Boss (round 28, D153; her check before play): three leonin brothers, full length, matching plate and red tabards, helmets under their arms, the Day Board's chalk board behind |
| E1 S1 The Mind's Eye `B1.C1.E1.S1` | Dawn: a skipping child (card) | `card-skipping-girl.png` | chosen with the Boss (round 28, D153; her check before play): redrawn as a grinning goblin girl; same pose, background and id |
| E1 S1 The Mind's Eye `B1.C1.E1.S1` | Evening: the paper-whale seller (card) | `card-whale-seller.png` | chosen with the Boss (round 28, D153; her check before play): redrawn as an old crow-headed tengu (a fantasy cast, not humans: her worry, through the Boss); same pose, background and id. her note (23 November), "Human hands and ankles/feet": fixed by edit (round 30), black scaly taloned bird hands and clawed bird feet |
| E1 S1 The Mind's Eye `B1.C1.E1.S1` | Evening: the child at the gnoll (card) | `card-gnoll-child.png` | chosen with the Boss (round 27, D153; her check before play): a painted background for its glimpse, in the same hand as the old portraits, because a card is a framed standee: a cram-school girl on tiptoe reaching up, harbour at dusk |
| E1 S1 The Mind's Eye, night | The tram depot, for Hori | `place-the-slope-at-night.png` | reused (round A): a night street on the Slope with a lit tram; nobody who is a card (a tiny driver's shape in the tram window, and a cat); a street with a tram rather than a depot yard; 1536 wide, needs an upscale |
| E1 S1 The Mind's Eye, morning | The lane at the foot of the temple hill | `place-minds-eye-lane.png` | chosen with the Boss (round 22): morning sun on a wide swept lane, doorsteps (one with a cushion for the man who counts the towers), lamps by the doors, temple towers up the hill; nobody in it (the glimpses are Stagecraft scenes and their people are cards) |
| E1 S1 The Mind's Eye, morning | Inside Sarenrae's temple | `place-minds-eye-temple.png` | chosen with the Boss (round 22; her check before play): open doors, sun on a wide plank floor, two lamps, the kite under the eaves, nobody (Sister Marit and the boy are cards); an edit took the statue's second arm away, leaving a smooth draped shoulder; upscaled |
| E1 S1 The Mind's Eye, late morning | The fish market steps | `place-minds-eye-market-steps.png` | chosen with the Boss (round 22): a broad flight of wet steps with one crate at the top for the mayor's card, lamps under the roof, the harbour bright beyond, a wide open floor; replaces the fish market (a crowd) |
| E1 S1 The Mind's Eye, afternoon | The Day Board, empty | `place-minds-eye-day-board.png` | chosen with the Boss (round 22; her check before play): her Day Board emptied by edit (Auntie Chalk, the swords and the companies are cards), the seal's tub empty; some rubble left along the board reads as the day's litter; upscaled |
| E1 S1 The Mind's Eye, evening | The harbour square and the Harbour Gnoll | `place-minds-eye-harbour-gnoll.png` | chosen with the Boss (round 22): the bronze gnoll on his plinth shading his eyes, the toe of his boot rubbed gold, the island's fortress and lit causeway across the water, an open square; READY lettered by hand in small iron letters over a gate at the causeway's end (`rounds/upscales/ready_gate.py`) |
| E1 S1 The Mind's Eye, night | Shigure-an by night: the corner table and the shelf | `place-minds-eye-tea-house-night.png` | chosen with the Boss (round 22): the window open on the lit hill, the photograph of a woman laughing, a cup still steaming, the red paper umbrella, one paper lamp, the wireless; nobody (who sits there stays the GM's) |
| E1 S2 The Road In | The ferry coming in past the breakwater | `place-the-road-in.png` | her pick (round 20): her own upscaled edit, the bow deck across the front, the temple hill, a low walled sea fortress on its rocks at the end of a long low bridge |
| E1 S2 The Road In `B1.C1.E1.S2` | The ferry: Saba (card) | `person-saba.png` | chosen with the Boss (round 28, D153; her check before play): an athamaru deckhand, blue-green, finned crest, pointing out from the bow with the breakwater behind |
| E1 S2 The Road In `B1.C1.E1.S2` | The lorry: Sergeant Banba (card) | `person-banba.png` | chosen with the Boss (round 28, D153; her check before play): a lizardfolk sergeant in a dark uniform, reading the slip at the striped barrier. her note (23 November), "A stray arm on the lower back": fixed by edit (round 30), the third hand gone, his tail kept |
| E1 S2 The Road In `B1.C1.E1.S2` | The lorry: the driver (card) | `card-lorry-driver.png` | chosen with the Boss (round 28, D153; her check before play): a cheerful kobold, rust-red, flat cap, leaning from the crate lorry's cab with a thumbs-up, the checkpoint at first light behind; waist up, a talk-only face |
| E1 S2 The Road In `B1.C1.E1.S2` | The train: Old Bragga (card) | `person-bragga.png` | chosen with the Boss (round 28, D153; her check before play): an old tusked orc in a medalled greatcoat on a carriage bench, brooding |
| E1 S2 The Road In `B1.C1.E1.S2` | The ferry: the seasick knight (card) | `person-seasick-knight.png` | chosen with the Boss (round 28, D153; her check before play): plate with the visor shut, at the rail; nothing shows her people (still undecided). She is Dame Ottoline Marsh (D186): her face, for Scene 8, comes when that scene reaches the line |
| E1 S3 Intake Medicals | The intake hall: a school crossed with a passport office | `place-intake-medicals.png` | chosen (round 13): a grilled counter of forms and stamps, school benches, Mordant's screen and sample tubes |
| E1 S4 Assembly | The drill hall and its platform | `place-the-drill-hall.png` | chosen (round 13): nine crests over nine brass plates, the stores door with a crate beside it. The crests are alike; an edit could make them nine different Gifts |
| E1 S5 First Period, E2 S2 The Lesson | Mister Ota's classroom: the wall map, the rack of twenty hand bells | `place-the-classroom.png` | chosen (round 13): the city's map across the wall, about twenty bells on the rack, the sea at the windows |
| E1 S6 Kit Issue, S9's hatch | The stores: Nobu's counter, the fitter's bench, the hatch | `place-the-stores.png` | chosen (round 13): kit to the ceiling, the fitter's press and brass plates. Midjourney lettered the back door; to be painted out. The hatch is not in it |
| E1 S7 Second Period | Natural history: giant centipedes in jars | `place-natural-history.png` | chosen (round 13): giant centipedes coiled in big jars by the window, and a gull with its wings spread |
| E1 S7 Second Period | The machine shop: CHECK THE PLATE on every wall | `place-the-machine-shop.png` | chosen (round 13): a control-panel trainer, lathes, and blank enamel signs for the words to be set by hand |
| E1 S8 The Errand | Bell Street | `place-bell-street.png` | chosen |
| E1 S8 The Errand | The Bell Office, its slate outside | `place-the-bell-office.png` | chosen (round 13): a little office on the tram street, the slate chalked 2, the temple hill beyond |
| E1 S8 The Errand | The tram stop with the violet mark | `place-the-tram-stop.png` | chosen (round 13): the violet mark on the stop's wall, the rails running down to the harbour |
| E1 S8 The Errand | The instrument makers' counter | `place-the-instrument-makers.png` | chosen (round 13): bubble vials on the counter, and the Bell Office's brass drum recorder on the bench |
| E1 S8 The Errand | Shigure-an | `place-shigure-an.png` | chosen |
| E1 S9 The Train Back | The causeway train at dusk | `place-the-train-back.png` | chosen (round 13): the empty carriage, a newspaper left behind, the causeway running on to the island's lights |
| E1 S10 Canteen | The long supper hall | `place-the-canteen.png` | chosen (round 13): tin trays and tea urns, dusk at the windows, one empty chair at the head of a table |
| E1 S11 Flood Tunnel Clearance | The old town on a three-bell night | `place-three-bell-night.png` | chosen (round 13): shutters down, a tram left across the junction, steam from a grating, the temple hill lit above |
| E1 S11 Flood Tunnel Clearance | The flood tunnel under the old town | `place-the-flood-tunnel.png` | chosen (round 13): the ledge of tiny tools in front, the fused control panel, crates under a low lamp, the outfall |
| E2 S1 As Discussed | Vetch's office, the vial on his desk | `place-vetchs-office.png` | chosen (round 13): cold and tidy, the padded case shut on the desk, the roster board, the harbour cranes at the window |
| E2 S3 Slack Water | The sea wall at low tide, and the end pier's survey marks | `place-the-sea-wall.png` | chosen (round 13): the split crate in the rocks, the slick, and a column of survey cuts down the end pier |
| E2 S4 The Night Off, S10 The Names Are Still Up | Hangar Two after dark, the names on the board | `place-hangar-two-at-night.png` | chosen (round 13): six lit bays, empty, and a chalked board of names by the side door, too small to read |
| E2 S5 Hangar Two | Hangar Two | `place-hangar-two.png` | chosen |
| E2 S6 The Range | The Range | `place-the-range.png` | chosen |
| E2 S7 First Contact | The waterfront the third one crosses towards | `place-the-waterfront.png` | chosen (round 13): godowns, cranes, moored boats and the ferry pier across a calm channel, before anything comes |
| E2 S8 The Apron | The apron, where the crews cheer them in | `place-the-apron.png` | chosen (round 13): empty painted bays, a fuel bowser, smoke drifting off the beach, the causeway far off |
| E2 S9 The Hearing | The Plot Room: the map table and twenty dark lamps | `place-the-plot-room.png` | chosen (round 13): the map table with its counters and twenty dark lamps. Midjourney gave 28 lit lamps; an edit put them out, and one column was removed by hand to make twenty (`art/rounds/round13/twenty_lamps.py`) |

### Manako, masked and unmasked (*GM only*)

| What | File | Note |
| --- | --- | --- |
| Masked | `manako-pair-masked.png` | The hood and robe of Ingram's own commissioned pair; a pale beaked mask; cloth over the beard |
| Unmasked | `manako-pair-unmasked.png` | The same picture with his face; only the face area differs |
| Revealed from the mask | `manako-pair-reveal.png` | Made her way: the mask edited off, his face given as a second picture, only the mask area kept |

Open: his beads and brass medallion show in the tea house and under the robe. A breadcrumb for a sharp table, or
to be hidden. Hers to say.

### Baldwin (*GM only*)

That he is alive, and is Mr. Croglang, is a secret until Book III. How he is drawn, all of it mine (◇), for Ingram to
strike:

- **One face for two hundred years.** He stopped growing old at sixty-five, in 4741, so every picture from then on
  shows the same man: thick silver hair, a silver moustache, warm creased eyes, and a smile that stops short of
  them. Before 4741 he ages: dark and eager at twenty, greying at forty-five.
- **What he always carries.** A dark bottle-green coat, a gold watch chain and signet ring, and a cane with a silver
  horse's head: he loved horses, and one of them is Hyuck's coat. Never the cane in his criminal disguise (D123). From her old table's records: he fought with a
  knuckle duster, and signed himself WCB. In Kurose he is W. Croglang.
- **A breadcrumb in the pictures.** The man cheered on the quay at Whale Night's dawn and Mr. Croglang today are
  plainly the same man. A sharp table that puts an old photograph beside him can find him out before Book III says so.
- **Warm light, until he is caught.** Furnace, candle and dawn: he is the warmth that hides the cold. Never a snarl.
  The Ban is the exception (C31): concrete, dark and cold, and he is neither heroic nor happy.

| What | File | Section | Note |
| --- | --- | --- | --- |
| Baldwin, as Mr. Croglang | `person-baldwin.png` | P1.13 | The face every later picture carries |
| Mr. Croglang at home | `person-baldwin-at-home.png` | P1.13 | |
| At the stone, 4696 | `history-baldwin-and-the-stone.png` | P1.6 | Her pick (round 10). The keeper of the stone is in the room |
| The hunter at Otari, 4721 | `history-baldwin-at-otari.png` | P1.7 | Her pick (round 10). For her old players: the horse that became Hyuck's coat |
| Whale Night's dawn, 4797 | `history-whale-night-dawn.png` | P1.12, F5 | Redrawn alone (C31, round 13): he steps up onto the quay at sunrise and lifts his hat to cheers from beyond the picture, the doctors' bags and the bread stacked beside him, the night's smoke behind. A handout as an old photograph, and the breadcrumb: his face is plain to see |
| The Ban, 4808 | `history-the-ban.png` | P1.12, F7 | Rethought (C31, round 13): caught alone in a narrow aisle of a dark concrete armoury, hemmed in by racks of strange arcane weapons in storage (violet crystal hearts, black iron grown like coral, rune-cut shells glowing in cages), one hard beam of light from the doorway, his face cold and dangerous, neither heroic nor happy. The runes are Midjourney's own lettering |
| His criminal disguise, masked | `baldwin-pair-masked.png` | B1/the-landlords-broom | Her check: a crowd of thugs. D123: masked, stylish and rich, no cane; a darkened warehouse, menacing, among low-level street thugs. The mask is a smiling white okina (mine) |
| The same man, unmasked | `baldwin-pair-unmasked.png` | B1/the-landlords-broom | The same picture with his face: only the head differs |

Not drawn yet: the medicine going into his blood (4741), the old hands woken in Cheliax, and the Benefactor under the
east shed (with the Frames' own pass).

### The city, alive

| What | File | Section | Note |
| --- | --- | --- | --- |
| The Whale Night festival | `scene-whale-night-festival.png` | P1.12 | Her check: a crowd. Black paper whales on sticks |
| The Day Board | `scene-the-day-board.png` | B1.C2.E4.S1 | Her pick (round 10). Auntie Chalk on her ladder, and the Ninth Hour's arrested seal |
| The ferries | `scene-the-ferries.png` | P1.15 | Her pick (round 10). Freelances: hundreds, and more on every ferry |
| A noodle street at night | `scene-a-noodle-street.png` | P1.15 | Her check: a crowd. The pressure pot: thirty armed people within earshot |
| Behind the curtain | `scene-behind-the-curtain.png` | P1.15 | Her pick (round 10). The bar where the disguises come off |

### History: handouts and flashbacks

| What | File | Section | Status |
| --- | --- | --- | --- |
| The offer: the ship waits in the sky | `history-the-offer.png` | P1.1 | chosen |
| Sarenrae holds the rift | `history-sarenrae-holds-the-rift.png` | P1.8 | her pick (round 20): her own take of the round-19 edit, seen from below, in a full white-and-gold robe, hair of flame, her left arm black to the shoulder where the violet rift swallows it · was chosen (round 16): over Absalom at dusk, as tall as her dome, her left arm sunk in the violet rift and blackening to the shoulder while she holds on; no crowd. Alternate kept: as tall as her temple, in a full robe (round16/eb-1) |
| Pharasma defends her temple | `history-pharasma-defends-her-temple.png` | P1.8 | her pick (round 12): her own wide take of my prompt, alone and towering beside her temple against the rift, in Paizo's look for her: ash-grey skin, a mane of white hair, a black gown traced with crimson, an hourglass of red sand, her spiral comet. Open: `DEPTH.md` has the rift cut through her temple without slowing, and only Sarenrae stand in the world |
| The Rock from the shore, 4771 | `history-the-rock-from-the-shore.png` | P1.11 | chosen (C33, round 14): the bare black island just off a steep green coast, a tiny thatched fishing village on the shore, one boat rowing out, the same pink dusk |
| The Rock, before anyone landed | `history-the-rock.png` | P1.11 | her pick, remade larger (C33, round 14): no waterline, bare black rock to the edge of the picture; the picture below with the four taken out, so the two line up and this one gives nothing away |
| The door in the rock | `history-the-door-in-the-rock.png` | P1.11 | GM only, remade larger (C33, round 14): the four stand on the black rock itself, no shore in sight; the skeleton plain to see |
| The sleepers, and Anabala | `history-the-sleepers.png` | P1.11 | GM only. A cut-stone vault of cryo-sarcophagi: alien, not fantasy (round 7) |
| Whale Night | `history-whale-night.png` | P1.12, F5 | redrawn (C33, round 14): the burning boom town on its stilts, the black disc over the harbour mouth, matte and without a glow so it no longer reads as an eclipse, dripping heavy shadows onto the waterfront, and the thing in the bay, a ridged back longer than the wharf. Both are in `DEPTH.md` |
| The approved picture of the founders | `history-the-approved-picture.png` | B1.C1.E1.S5 | her pick (round 12): four tall portraits of four tall, handsome men in old coats, down the side wall of an empty school corridor in the afternoon sun; her own upscale of my take. A handout of the official version |
| The Bell Office's recorder | `history-the-bell-recorder.png` | P1.11 | chosen |
| The crest unbolted | `history-the-crest.png` | P1.12 | dropped for now: it did not look right |

### The Watcher's children

| What | File | Section | Size |
| --- | --- | --- | --- |
| Sprats on the shoal | `watcher-sprats.png` | B1.C2.E3.S8 | Human |
| A Sprat and a red shoe | `watcher-a-sprat.png` | B1.C2.E3.S8 | Human. The shoe is mine (◇) |
| First Contact | `watcher-first-contact.png` | B1.C1.E2.S7 | Frame |
| The one in the shape of the gnoll statue | `watcher-the-statue.png` | B1.C2.E4.S7 | Frame |
| The doll | `watcher-the-doll.png` | B1.C2.E4.S7 | Frame. From "last year a doll" |
| The sky through a lens | `watcher-through-the-lens.png` | P1.13 | rethought (C33, round 14): a hand holds a lens up to an ordinary starry night over the roofs, and only through the glass is the sky full of eyes on stalks, looking down. Two pictures composited by hand: the plain one, and an edit of it full of eyes, magnified into the lens with the glass's glare laid back on (`art/rounds/round14/lens_composite.py`). A handout |

### Frames: first ideas

The proper pass, one machine at a time, is still to come.

| What | File | Section | Note |
| --- | --- | --- | --- |
| Section Nine's digger | `frame-section-nine-digger.png` | P1.11, B1.C1.E2.S5 | Her pick (round 10), her own edit with no gun. `DEPTH.md` still bolts a gun where the boom was |
| The test pilot's machine | `frame-the-test-pilots.png` | B1.C1.E2.S6 | "Something enormous and badly painted" |
| A crane | `frame-crane.png` | P1.11 | |
| A hauler | `frame-hauler.png` | P1.11 | |
| The Duty Lance | `frame-duty-lance.png` | P1.11 | The film stars' machine |
| The kettle | `frame-kettle.png` | P1.11 | Mine (◇): one of the "great variety of shapes" |

## 5. The illustrated plan

The end of this work is one document: `DEPTH.md`, whole, with its pictures, made to sell Kurose as a place. It is
not built yet. When it is, a script reads section 4, puts each picture at the head of its section, and prints the
book. Until then, the rule is only this: **every chosen picture names its section.**

## 6. Still to do

- **Hulda Brack.** Ingram's note: a minotaur's neck and hands, and still nothing revealing. She expects it to be
  hard.
- **The Frames, properly.** One machine at a time, from `DEPTH.md`'s machines: the diggers, the cranes, the
  haulers, the Duty Lance, and the test pilot's. Hangars are drawn empty, and a Frame is drawn on its own.
- **The rest of Book One's people.** About twenty of the people in the table at `B1/the-people-of-book-one` are
  not drawn yet. Since 22 November (C40, D126) every one of them has a people, and most are not human: draw them
  as the table and the cards say (Banba a lizardfolk, Marit a sunflower leshy, Okabe a tanuki, and so on). Faces in
  the crowd, the part after it, adds thirty-seven more names, none drawn. Somebody from another world is drawn as
  they pass, under a glamour, and their own face is a second, GM-only picture, as Manako's pair is.
- **Every scene of Episodes One and Two,** as a backdrop for the stage, each then measured by scene geometry
  (section 2a).
- **More of the city,** and more of its history: every section of Part One should have at least one picture. Next
  in line: Aoi's evenings, with tea, a conjurer and basins of lenses on a trestle (P1.14); the convoy crossing the
  world (P1.11); the Shaft, and the join between the makers' half and the Directorate's (P1.11).
- **Nothing goes to `artwork/` or into Foundry** until the old plot is replaced from this folder (PROTOCOL
  section 8).

## 7. Where things are

- `art/images/`: the chosen pictures, graded. Named `person-<id>`, `place-<id>`, `scene-<id>`, `history-<id>`,
  `watcher-<id>`, `frame-<id>`.
- `art/rounds/`: every round, as Midjourney made it, with the prompts and picks of each. `round10-hers/` holds the
  pictures she made herself, as downloaded, with `named/`, `graded/` and the pictures they `replaced/`.
- `art/pages/`: the review pages. The latest is published at
  https://claude.ai/artifact/VQnkNrHUJdcmsvELgYmfbk.
- `tools/art-grade/`: the colour pass, with its tests (`npm run test:art-grade`).
- `tools/scene-geometry/`: the measure of a scene painting for the stage (section 2a), with its README and tests;
  its contact sheets and judgements are in `reviews/scene-geometry/`.
- `art/` is kept out of git, as `artwork/` is. Only this file is kept.

## 8. What still needs upscaling (C31)

Midjourney makes a picture small and upscales it on request. A picture is chosen small, and upscaled before it
reaches the table. This list is written by `node tools/art-sizes.mjs --write` (run it after filing a picture).

<!-- art-sizes:start (written by tools/art-sizes.mjs --write) -->

126 of 168 chosen pictures are still at Midjourney's base size (long side under 2048 px) and will need upscaling before they reach the table. Upscaled: 42.

| Kind | Size | To upscale |
| --- | --- | --- |
| Frames | 896 x 1344 | `frame-crane`, `frame-duty-lance`, `frame-hauler`, `frame-kettle`, `frame-section-nine-digger`, `frame-the-test-pilots` |
| History | 1024 x 1024 | `history-the-bell-recorder` |
| History | 1536 x 768 | `history-baldwin-and-the-stone`, `history-baldwin-at-otari`, `history-pharasma-defends-her-temple`, `history-sarenrae-holds-the-rift`, `history-the-ban`, `history-the-door-in-the-rock`, `history-the-offer`, `history-the-rock-from-the-shore`, `history-the-rock`, `history-the-sleepers`, `history-whale-night-dawn`, `history-whale-night` |
| Other | 1344 x 1832 | `handout-kamo-postcard` |
| Other | 1344 x 896 | `card-three-brothers` |
| Other | 512 x 768 | `shape-huge-stooped`, `shape-tall`, `shape-very-small`, `shape-very-thin` |
| Other | 896 x 1344 | `card-archer`, `card-bag-woman`, `card-fishwife`, `card-freelance`, `card-gnoll-child`, `card-lorry-driver`, `card-skipping-girl`, `card-small-boy`, `card-waving-duck`, `card-whale-seller`, `generic-coat`, `generic-hood`, `generic-large`, `generic-night`, `generic-small` |
| Pairs | 896 x 1344 | `baldwin-pair-masked`, `baldwin-pair-unmasked`, `manako-pair-masked`, `manako-pair-reveal`, `manako-pair-unmasked` |
| People | 896 x 1344 | `person-anabala`, `person-anchor`, `person-arima`, `person-auntie-chalk`, `person-baldwin-at-home`, `person-baldwin`, `person-banba`, `person-bragga`, `person-brother-nine`, `person-calder`, `person-drago`, `person-dreng`, `person-dry-jiro`, `person-evangeline-agent`, `person-evangeline`, `person-gon`, `person-granny-kame`, `person-hesk`, `person-hinata`, `person-hirata`, `person-hori`, `person-hulda`, `person-ibuki`, `person-kagami`, `person-kamo`, `person-kanbara`, `person-kessel`, `person-kiri`, `person-kuwahara`, `person-lark`, `person-manako`, `person-marrow`, `person-mitsu`, `person-mordant`, `person-nezu`, `person-nobu`, `person-nozomi`, `person-o-riku`, `person-okabe`, `person-ondine`, `person-oshiro`, `person-ottoline`, `person-pell`, `person-pip`, `person-rand`, `person-reika-asano`, `person-ren`, `person-rupiah`, `person-saba`, `person-sachi`, `person-seasick-knight`, `person-seki`, `person-shimazu`, `person-shinobu`, `person-sister-marit`, `person-sumida`, `person-suzume`, `person-taka`, `person-takamine`, `person-tanuma`, `person-test-pilot`, `person-vetch`, `person-wren`, `person-young-one` |
| Places | 1536 x 768 | `place-bell-street`, `place-hangar-two`, `place-kamo-ya-office`, `place-kamo-ya-shopfront`, `place-shigure-an`, `place-the-fish-market`, `place-the-range`, `place-the-slope-at-night`, `place-the-temple-stairs` |
| The Watcher's children | 1024 x 1024 | `watcher-a-sprat` |
| The Watcher's children | 1536 x 768 | `watcher-first-contact`, `watcher-sprats`, `watcher-the-doll`, `watcher-the-statue`, `watcher-through-the-lens` |
| The city | 1536 x 768 | `scene-a-noodle-street`, `scene-whale-night-festival` |

<!-- art-sizes:end -->
