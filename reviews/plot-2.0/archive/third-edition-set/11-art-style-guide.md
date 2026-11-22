# The art style guide: Kurose Print

*Plot 2.0 · written 16 November 2026 · a proposal, quarantined in this folder like the rest. If you take it, it
belongs in `design/`, and its checker belongs in `tools/` with a test.*

---

## Summary

**The style.** Every picture in the campaign looks like a mid-century print on warm paper: flat planes of slate
and cream, a confident ink line, and one band of low golden light raking across it from the upper right. I have
called it **Kurose Print**.

**Where it comes from.** It is yours. I looked at your seventy portraits, fifty-four backdrops and eighty-seven
opening plates, and measured their colours. Your best portraits already share one strong look. The backdrops and
the opening do not share it. This guide writes that look down, makes it strict, and extends it to everything.

**What makes it distinct.**

- **Colour carries the story.** Two inks are reserved. Violet belongs only to the Watcher and what it makes. A
  clear blue belongs only to mitflits and their machines. Nothing else in the world may use either.
- **The Unrung are drawn differently from everything else.** The light of the world does not fall on them.
- **It names no show and no artist.** It is anchored on a set of our own pictures, so it looks like itself.

**How it is enforced.** By eye, with the ten checks in section 7, and by measurement, with a small script that
scores any picture against the inks. I ran the script on today's art:

| What | Passes today |
| --- | --- |
| Character portraits | 41 of 70 |
| Places and scenes, judged as daytime | 20 of 54 |
| Opening plates | 26 of 87 |

So redoing everything, as you intend, means redoing a little over half of it, and keeping the best of the rest
as the anchor.

**One thing here is yours to rewrite if you wish:** the subject of the first new plate, in section 10. My draft
stands until you do.

---

## 1. Why this style

1. **You already make it.** Hana, Nadi, Nobu, Michiru, Ren and Taka are the six portraits closest to the centre of
   it. The ground is flat slate. A hard-edged wedge of sunlit paper crosses behind the figure. The light on the
   face is warm and comes from one side. The line is ink. The paper shows.
2. **It suits the place.** Kurose is a harbour city of trams, tea houses and temple roofs, in something like the
   1950s. Printed posters and woodblock views of exactly such places are the visual memory of that time.
3. **It treats everything alike.** A print draws a face, a crane and a monster with the same line and the same
   inks. That is what lets characters, enemies and backdrops look like one world.
4. **It cuts out.** A figure with an ink edge on a flat ground lifts cleanly onto a stage.
5. **It can be measured.** A style made of a few inks can be checked with arithmetic.
6. **It suits the opening.** That sequence is built from flat fields, silhouettes and hard cuts. A print is made
   of the same things.

**What it replaces.** The backdrops today are dark, soft and cinematic: beautiful, but a different world from the
portraits. The opening plates are 1990s cel animation, in a wider and cooler range of colour, with violet used
freely. Neither is wrong. They are simply three styles, and you asked for one.

---

## 2. The look, in ten rules

| # | Rule | In practice |
| --- | --- | --- |
| 1 | **Paper** | The lightest tone in any picture is warm cream paper, never white. Paper grain is visible. Something in every picture is left as bare paper |
| 2 | **Ink** | Forms have a confident, slightly dry ink outline: a green-black, never pure black. The line varies in weight. Hair and deep shadow are solid ink |
| 3 | **Flat planes** | Colour is laid flat, in two or three steps, with hard edges. No airbrush, no soft gradient, no glow, no bloom, no haze |
| 4 | **One light** | There is one light. It is low, golden and warm, and it comes from the viewer's upper right. It lands as hard-edged shapes |
| 5 | **The wedge** | Behind a figure, the light makes one hard-edged diagonal wedge of sunlit paper across the ground, rising to the right. In a room it is a shaft of sun across the floor |
| 6 | **Slate shadow** | Whatever the light does not touch is slate teal. Shadows are never violet, never blue-grey, never black |
| 7 | **Few inks** | Every ordinary colour is a mix of the ten working inks in section 3. If a colour could not be mixed from them, it does not belong |
| 8 | **Violet is reserved** | For the Watcher, the Unrung, Sap, Cicada's marks and rifts. Nowhere else, ever |
| 9 | **Maker blue is reserved** | For mitflit skin and the light of the makers' technology. A mitflit is the bluest thing in any picture |
| 10 | **The period** | Kurose in something like the 1950s. Natural human proportions and small eyes. No modern objects. No lettering made by Midjourney: we set all type ourselves |

---

## 3. The inks

Taken from your own portraits, then rounded to clean values.

### Working inks

Every ordinary colour is one of these, or a mix of them.

| Ink | Value | What it is for |
| --- | --- | --- |
| **Paper** | `#F1E6CC` | The stock. Highlights, shirts, sky |
| **Sun** | `#F8C684` | Paper in the raking light. The wedge |
| **Light** | `#EE8A45` | The light itself. Lamps. Lit skin |
| **Vermilion** | `#BE3219` | Collar tabs, signals, shrine gates, hazard stripes. Torii red, never neon |
| **Brass** | `#AC8A4D` | Bells, buttons, lamps, tea. Khaki when mixed with slate |
| **Pine** | `#557A52` | Slate printed over brass: hills, pines, canvas, moss |
| **Slate** | `#4C6A6B` | The ground. The Directorate's uniform. The shadow side of everything |
| **Teal** | `#2F625C` | Slate at full strength: deep shadow, water |
| **Deep** | `#22373A` | Night |
| **Ink** | `#0B0F0F` | The line |

Vermilion and brass are the same values the interface already uses for the Directorate's accent and for brass.

### Reserved inks

Each means one thing.

| Ink | Value | Means | Never |
| --- | --- | --- | --- |
| **Violet** | `#5B3A8E`, and `#A986E8` where it glows | The gods cannot see this. The Watcher, the Unrung, Sap, the marks on the walls, a rift | A shadow, a dress, a sunset, a uniform |
| **Maker blue** | `#4A86C8` | The makers made this. Mitflit skin. The light inside their machines | Sea, sky, a uniform, an eye colour on anyone else |

One more colour is ours and not Midjourney's: **green ink**, for Rand's handwriting. It appears only on documents
that we letter ourselves.

### What the colours say

| The table sees | It means |
| --- | --- |
| A warm wedge of light | The ordinary world, and the gods' sun on it |
| Something the light does not touch, edged in violet | The gods cannot see it |
| A clear blue | The makers' people, or the makers' work |
| Violet and maker blue in one picture | The ship and its lost eyes, together. Save this for the end |

◇ One consequence I like: the six carry a trace of mitflit descent. When you want to hint at it, long before
anyone says it, put the faintest touch of maker blue in the reflected light under a pilot's jaw when they sit in a
living machine. Nobody will notice the first time.

---

## 4. Subject by subject

### People

- **The plate.** Head and shoulders to the waist, three-quarter view. Flat slate ground. The wedge behind. Shape
  2:3, as now.
- **The figure.** Natural proportions. Eyes are small and drawn in a few strokes. Nobu, Nadi, Taka and Michiru are
  the standard. Hana's eyes are the largest the style allows, and only for a child.
- **The hands are doing something.** Every one of your best portraits has a hand and an object in it: a pencil, a
  card, a ledger. Keep that. It is how a portrait says who somebody is.
- **Clothes.** The Directorate's uniform is slate, with a vermilion collar tab and brass buttons, exactly as on
  Michiru. Civilians wear paper, brass and pine. Freelances wear foreign cuts in the same inks.
- **Visitors under a glamour** have one small tell that is drawn in the ordinary inks: too many buttons done up, a
  sleeve that hangs wrong. No colour gives them away.
- **Mitflits** have maker-blue skin. Nothing else in the picture is blue.

### Enemies

There are two kinds, and they are drawn by different rules.

**Creatures and people of the world:** centipedes, gangsters, a soldier. The ordinary rules. They are lit by the
same light as everyone else.

**The Unrung:** the Watcher's things. ◇ This is the rule that makes the style ours.

- They are flat shapes of ink and deep violet.
- **The light does not land on them.** No wedge, no warm edge, no cast shadow. The street round them is lit
  normally, so they look cut out of the picture.
- They have a thin violet edge that sits a little off the shape, like a colour plate printed out of register.
- They have no texture. Everything else shows paper grain.
- When one copies something, such as a statue or a face, it copies the outline exactly and fills it flat.

The gods cannot see these things, and so the print cannot quite hold them.

**The Watcher itself** is seen only through a lens: eyes and long lines in the sky, in violet, drawn as a pattern
and never as a creature.

### Places

- **Shape** 2:1, as now.
- **A stage.** Seen from the front or at a slight angle, with a clear floor across the lower third, because people
  stand on it.
- **The same light.** A hard-edged shaft of sun from the upper right, across the floor and one wall. Every other
  surface is a flat plane of slate, paper, brass or pine.
- **Day is the default.** Some of the picture is always bare paper.
- **Night is deep slate, never black.** Lamps make hard-edged pools of light and vermilion. Paper still shows
  inside the lamplight.
- **Nothing soft.** No fog, no dust in sunbeams, no reflections that blur.
- **The hill.** Twenty roofs in a row on the skyline, in slate, wherever the hill would be in view. It becomes a
  signature of the city.

### Machines

- **First-generation Frames** are converted diggers: slate plate, rust mixed from light and ink, vermilion hazard
  stripes, brass fittings. Rivets, boom mounts, welded-over chutes. Heavy plant, never sleek.
- **Second-generation Frames** are living machines: slate hide, ink joints, and maker blue showing in the seams.
- **The makers' own things**, the ship and its doors, are ink and deep, with fine lines of maker blue. They are
  the only place the blue appears as light.

### Paper things

Letters, dockets, charters and maps are bare paper with ink. We letter them ourselves. Midjourney draws no words.

---

## 5. The opening, redone

The cut list, the timing and the type all stay. The plates are remade in Kurose Print.

| Today | Redone |
| --- | --- |
| 1990s cel animation, anchored on the name of a show | Kurose Print, anchored on our own plates |
| Violet in crowds, suits and a machine | Violet only in the shots that show the Watcher, Sap or a rift |
| Cool whites and blue-greys | Paper and slate |
| A different look from the campaign's own art | The same world |

Four things the print style gives the sequence.

1. **Silhouette shots become one-ink prints.** Ink on paper, or paper on slate.
2. **Flashes become plate changes.** A cut to the same picture with the inks swapped is a strong beat, and it is
   kinder to the reduced-motion version than a strobe.
3. **The Unrung are the only things out of register.** A shot with one in it carries a slight colour offset. No
   other shot does.
4. **One finish over everything.** The renderer can lay the same paper grain over every plate, and over the type
   and the effects that Midjourney never touches. That is my work, and it comes after the plates.

---

## 6. How to prompt it

### Lock these once

Write the answers at the top of your prompt sheet, and do not change them in the middle of a set.

| Setting | Lock it to |
| --- | --- |
| Model | One for people, one for places and machines. Whichever of yours gives the flattest, most printed result with the plates attached. Then never mix within a set |
| Shape | People 2:3. Places 2:1. Opening 4:3 |
| Style references | The plate set in section 9, attached to every prompt |
| Style weight | Start at 300. You have used 200 to 300 before. Raise it if results drift |
| Stylize | Low to middle. A high value lets the model's own taste override the plates |
| Variety | Low. This is a set, and the pictures should agree |
| A character who recurs | Use that character's approved portrait as a subject reference, where your model allows one |

**A caution about versions.** Your prompt sheet uses `--niji 7`, `--v 7`, `--sw` and `--ow`. Third-party guides
say a newer default model arrived during 2026, and they disagree about whether subject references work on it or
fall back to the older model. I could not confirm any of it from Midjourney's own pages. So this guide fixes what
to lock, not which switch does it. Check the switches in your own interface.

### The house sentence

This goes in every prompt, word for word, after the subject. Never edit it for one picture. If it needs changing,
change it here and redo the plates.

```
mid-century Japanese print illustration on warm cream paper, flat gouache colour planes with hard edges, confident dry ink outline, limited palette of slate teal, cream, warm orange and brass, one low golden light from the upper right, hard-edged teal shadows, visible paper grain, 1950s
```

### What to add for each kind

| Kind | Add after the house sentence |
| --- | --- |
| A person | `head and shoulders to the waist, three-quarter view, natural proportions, small eyes, plain flat slate teal background, one hard-edged diagonal wedge of pale sunlit paper behind the figure` |
| A mitflit | The same, and `small blue-skinned person with large ears, clear azure blue skin, nothing else in the picture is blue` |
| A place, day | `wide stage-like view, clear empty floor across the lower third, hard-edged shaft of sunlight across the floor and one wall, pale cream sky, no people` |
| A place, night | `wide stage-like view, clear empty floor across the lower third, deep slate teal night, hard-edged pools of orange lamplight, cream paper showing inside the lamplight, no people` |
| A machine | `converted mining excavator fitted as a walking machine, riveted slate plate, rust, vermilion hazard stripes, brass fittings, heavy industrial plant` |
| The Unrung | `a flat silhouette of black ink and deep violet standing in an ordinary sunlit street, no light falls on it, no cast shadow, a thin violet outline printed slightly out of register, the street around it lit normally` |
| The makers' work | `black and deep slate metal with fine glowing lines of clear azure blue, no other blue in the picture` |

### What to exclude

For everything except the Unrung and the Watcher:

```
photograph, 3d render, glossy, bloom, lens flare, soft gradient, airbrush, fog, haze, neon, purple, violet, magenta, blue shadows, text, lettering, signature, watermark, frame
```

For the Unrung and the Watcher, take `purple, violet` out of that list.

### The order of a prompt

Subject, in your words. Then the house sentence. Then the line for its kind. Exclusions last.

**Write the subject plainly.** Who or what, doing what with their hands, holding what, and what one object beside
them says who they are. Leave style words out of it. The house sentence does the style.

### When a picture comes back wrong

| What is wrong | Add |
| --- | --- |
| Too dark | `daylight, pale cream sky, more bare paper showing` |
| Violet or blue-grey in the shadows | `teal shadows only`, and check the exclusions |
| Soft, glowing or painterly | `flat colour, hard-edged shapes, no gradient, no glow` |
| A busy background behind a person | `plain flat slate teal background, no scenery` |
| A blue-grey uniform | `slate teal-grey uniform, vermilion collar tab, brass buttons` |
| Large shining eyes | `natural proportions, small eyes drawn in a few strokes` |
| White that is whiter than the paper | `warm cream paper, no pure white` |
| Lettering on a sign | `blank signboards` |
| The light from the wrong side | `sunlight entering from the right` |

---

## 7. What I look at

When you show me a picture, I check these ten things by eye, in this order, and answer in the same order.

| # | I look at | It fails if |
| --- | --- | --- |
| 1 | **The lightest tone** | Anything is whiter than cream |
| 2 | **The line** | There is no ink contour, or it is thin and even all round like a vector drawing |
| 3 | **The planes** | I can see a soft gradient, a glow or a blur anywhere |
| 4 | **The light** | There is more than one light, or it is not warm, or it comes from the left |
| 5 | **The wedge or the shaft** | It is missing, or its edge is soft |
| 6 | **The shadows** | They are violet, blue-grey or black |
| 7 | **Strange colours** | There is a green, pink, blue or purple that could not be mixed from the inks |
| 8 | **Violet** | It appears on anything that is not the Watcher's |
| 9 | **Maker blue** | It appears on anything that is not the makers', or a mitflit is not the bluest thing there |
| 10 | **The drawing** | Proportions, eyes, hands, period, a stray modern object, stray lettering |

Then two more that only an eye can judge.

- **Is it the person?** Against their profile: age, bearing, what their hands are doing.
- **Does it sit beside the others?** I put it on a sheet with the plates and look at the sheet.

**How I will answer.** One line: keep, redo, or keep with one fix. If redo, the single phrase to add from the
table above. Never more than one correction at a time, because two changes at once teach us nothing.

---

## 8. What the script measures

`art/palette_check.py`, in this folder. It needs only Pillow and numpy, reads pictures, and writes nothing.

```bash
python reviews/plot-2.0/art/palette_check.py check artwork/in-tray --kind character --why
```

| It measures | What that is | The limit |
| --- | --- | --- |
| **Off** | How much of the picture is a colour that is not a mix of the working inks | 8% |
| **Black** | How much is true black | 12% by day, 25% at night |
| **Dark** | How much is very dark | 35% by day, 60% at night |
| **Whiter than paper** | | 2% |
| **Too saturated** | The strongest colours in the picture | A fixed ceiling |
| **Violet** | Share of the picture in the reserved violet | Under 0.6%, unless the picture is of the Unrung, when over 6% |
| **Maker blue** | Share in the reserved blue | Under 1.5%, unless it is a mitflit (over 3%) or the makers' work (over 5%) |
| **Warm light** | Share lit by the raking light | 4 to 45%. A warning only |
| **Soft** | Share of the picture that is gentle gradient, not flat plane or hard edge | 46%. A warning only |
| **Ground** | For a person: how plain the upper border is, so that they cut out | 55% |

The kinds are `character`, `backdrop`, `unrung`, `maker` and `shot`. Add `--night` for a night scene and
`--mitflit` for a mitflit. `--why` prints each failure in plain words. `selftest` checks the checker against seven
made-up pictures, and passes.

**What it cannot do.** It cannot see drawing, likeness, composition or where the light comes from. A picture that
passes can still be wrong. A picture that fails is almost always off-style. It is a net, and the ten checks above
are the judgement.

**Where today's art stands.**

| Set | Pictures | Pass | What mostly fails |
| --- | --- | --- | --- |
| Portraits | 70 | 41 | A detailed background where a plain ground should be. Blue-grey and violet-tinted shadows |
| Places, as day | 23 | 8 | Too dark. Soft gradients. Little paper |
| Places, as night | 23 | 14 | Soft gradients. True black |
| Scenes, as day | 31 | 12 | Too dark |
| Scenes, as night | 31 | 22 | — |
| Opening plates | 87 | 26 | Blue-greys, cool whites, plum and violet outside the inks |

The limits were set by measuring the portraits, so that the look you already like passes.

---

## 9. The plate set

A style built on words drifts. A style built on pictures holds. So before anything is redone, we fix a small set
of pictures that are the style, and attach them to every prompt from then on.

| Plate | What | From |
| --- | --- | --- |
| 1 to 4 | Four people | Already made: Nobu, Nadi, Michiru and Taka. They score closest to the centre, and by eye they are right |
| 5 | A place by day | New. Section 10 |
| 6 | A place by night | New |
| 7 | A machine | New |
| 8 | One of the Unrung | New. It is used only for the Unrung, never as a general reference |

**How the new ones are made.** Attach the four portraits as style references. Run the prompt. I check each result
by script and by eye. When one passes both, it is frozen as a plate, and the next plate is made with it attached
as well. The style spreads outward from what you already have.

**When to change the plates.** Almost never. Changing a plate changes everything made after it. If the style has
to move, we move it once, on purpose, and redo the set.

---

## 10. The first five prompts

In order. Each is ready to paste, with the four portrait plates attached as style references.

### Plate 5 · a place by day

This one is the tea house, because it is the room the whole story turns on, and it should be the first picture
that exists in the new style. The subject is yours.

> **The subject is yours to rewrite,** in two to four plain lines: the corner of Shigure-an with the
> table by the open window, the shrine on its shelf, and the hill of temple roofs outside. Say what is on the
> table, what is on the shelf, and what the light is doing. No style words. Until you do, my draft below stands.

*My draft of the subject:*

```
the corner of an old Japanese tea house, a low wooden table beside a wide open window, one teacup and a folded newspaper on the table, on a shelf by the window a small framed photograph, a cup of tea and a folded paper umbrella, through the window a hillside of twenty temple roofs with small bell towers
```

Then the house sentence, then the line for a place by day, then the exclusions.

### Plate 6 · a place by night

```
a small dockside bar seen from the doorway, a long wooden counter, paper lanterns hanging in a row, bottles on shelves, a curtain across a back doorway, empty stools
```

Then the house sentence, the line for a place at night, and the exclusions.

### Plate 7 · a machine

```
a walking machine three storeys tall standing in an open hangar doorway, built from a mining excavator, a gun mounted where the digging boom used to be, a welded-over spoil chute, a painted number on its flank, a mechanic on a ladder for scale
```

Then the house sentence, the line for a machine, and the exclusions.

### Plate 8 · one of the Unrung

```
a tall shape like a standing wave of black oil in the middle of a narrow shopping street, tram wires overhead, shop awnings, people at the edges standing perfectly still
```

Then the house sentence, the line for the Unrung, and the exclusions without purple and violet.

### The first redone portrait · Evangeline Bright

```
a small blue-skinned woman with large ears standing on a folding step at a workbench, a fitter's canvas apron over a slate uniform, a brass certification plate in one hand and a stamp in the other, framed certificates on the wall behind her kept very small, looking at the viewer as if measuring them
```

Then the house sentence, the line for a mitflit, and the exclusions.

She should be the first person redone, because the rule about maker blue stands or falls on her.

---

## 11. The order of work

| Step | What | About how many |
| --- | --- | --- |
| 1 | The four new plates | 4 |
| 2 | Everyone the six meet in Episodes One and Two | 25 |
| 3 | The Unrung: the three from the sea, the Movers, the Breakers | 6 |
| 4 | The places of Episodes One and Two, by scene | 21 |
| 5 | The machines | 8 |
| 6 | The opening, shot by shot, from the first frame | 87 |
| 7 | Everyone and everywhere else | The rest of 70 people and 137 backdrops |

Pictures that already pass stay. Nothing is thrown away: what is replaced moves to an archive folder, as with the
documents.

---

## 12. What I am least sure of

1. **Whether one model can do both people and places flat enough.** The plates will tell us in an afternoon.
2. **Night.** Your night backdrops are some of your most beautiful pictures, and this style asks them to be much
   lighter and flatter. If the first night plate loses too much, the rule to relax is the limit on darkness, not
   the rule about soft gradients.
3. **The Unrung rule.** "No light falls on it" is hard to get from a prompt. It may need to be finished by hand:
   I can flatten a shape and offset a violet edge in the renderer, the same way for every picture.
4. **The eyes.** I have asked for small ones, and several portraits you like have large ones. If you would rather
   keep them, say so, and the rule becomes one size for everybody.
5. **Light from the upper right.** I chose a side because one side must be chosen. If your eye prefers the left,
   change it before the plates are made, not after.

---

## Sources for the notes on Midjourney's versions

Third-party pages, which disagree with each other. Treat them as leads to check, not as facts.

- [Midjourney 8.2: What's New and How to Use It](https://vidmuse.ai/blog/midjourney-8-2)
- [Midjourney V8.1 prompt guide, Evolink](https://docs.evolink.ai/en/api-manual/image-series/midjourney/midjourney-v8-1-prompt-guide)
- [Midjourney V8.2 prompt guide, Evolink](https://evolink.ai/docs/en/api-manual/image-series/midjourney/midjourney-v8-2-prompt-guide)
- [Midjourney V7 prompt guide, Evolink](https://docs.evolink.ai/en/api-manual/image-series/midjourney/midjourney-v7-prompt-guide)
- [Midjourney V8 vs V7: The Prompt Anatomy That Actually Changed](https://blakecrosley.com/es/blog/midjourney-v8-vs-v7-prompt-anatomy)
- [Niji 7 launch post](https://alpha.nijijourney.com/blog/niji-7)
- [Omni Reference notes, prompt-faqs](https://prompt-faqs.notion.site/Parameter-oref-Omni-Reference-V7-299024c0a17e81d38080c028f44894cb)
