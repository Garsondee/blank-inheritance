---
paths:
  - "reviews/plot-2.0/ART.md"
  - "reviews/plot-2.0/art/**"
  - "tools/art-grade/**"
  - "artwork/**"
---

# Campaign art: the 1990s OVA cel look, and how a picture is made

Moved from the memory note `art-facelift-ova.md` (D187, ORGANISATION.md practice 3). It loads when an art file is read
or edited. The plan, the house sentence, the checks and the official selection are in `reviews/plot-2.0/ART.md`, which
also links the Artwork Bible. Who and what to draw comes from `DEPTH.md` and the person's brief (`plot.mjs brief <id>`),
never from this file.

**Her look.** Ingram chose the early-1990s OVA cel look for all campaign art on 21 November 2026: "very precious to me
because that was when I was growing up". Print, woodblock, ink and gouache read "far too somber", and the old art read as
generic concept art. Her taste file keeps the rest of what she wants of art.

**Where things are.** `reviews/plot-2.0/art/`: `images/` (chosen), `rounds/` (every round), `pages/` (review pages), all
gitignored; ART.md is the only tracked file from a round. `node tools/art-sizes.mjs --write` (in reviews/plot-2.0, with
tests) keeps ART.md's list of what still needs upscaling current: run it after filing pictures.

**Midjourney.** Her plan has unlimited slow (Relax) generation and some fast hours: send every job with `--relax`. Upscale
and edit buttons ignore `--relax` and run at the account default, so set Settings > Speed to Relax first and leave it
there. The Relax queue holds about ten. An upscale is a new one-image job, found by a prompt keyword. Midjourney runs in
her Chrome (midjourney.com/imagine, logged in; her defaults add `--raw --stylize 150`): submit by setting
`#desktop_input_bar` through the native value setter, an `input` event, then an Enter keydown. A page load wipes helpers
set on `window`.

**Finding and fetching jobs.** Other sessions use the same account and long prompts get rewritten, so find a job by one
plain keyword that survives the rewrite. The feed is virtualised: scroll its inner container, not `window`, and run long
scans fire-and-forget in the page, polled, or the connection times out at 45 s. Fetch
`https://cdn.midjourney.com/<id>/0_<n>.png` with curl, one file at a time, about 6 s apart, with full browser headers
(`Accept-Language`, `Sec-Fetch-Dest: image`, `Sec-Fetch-Mode: no-cors`, `Sec-Fetch-Site: same-site`), or most requests
are refused.

**Her own pictures win.** She redoes hard pictures herself and leaves them in her Downloads folder. When she says so, copy
them into a new `art/rounds/roundN-hers/`, match each to the picture it replaces by pixel difference, keep the replaced
ones, grade and file; after a hash check proves the copy, send hers to the Recycle Bin (she allowed it). When pushing a
mood, keep the gentler take on the sheet too: she can prefer likeable over bleak.

**How a picture is made.**
- One fixed house sentence in every prompt (ART.md §1). Mood and light for each subject; not everything cheerful.
- One figure for each picture: crowds come out mangled, so let others be felt by light or shadow. A crowd means care, a
  lot more work, and her own check: mark it *her check* in ART.md, never just *chosen*.
- A scene painting holds nobody who will stand on the stage as a card: open floor, lamps seen, nobody, and prompts end
  `--no people, figures, person, crowd`. Statues stay. A card's picture sits in a window on dark teal, so a card figure
  gets a simple painted background matching its scene's place and light, never a plain or keyed backdrop.
- Draw a people from its real Pathfinder look, not the word, and check that fur and skin match across the whole figure.
- Fix with `--edit <cdn png url>`, not rerolls: it changes only what the prompt says. `--edit <anchor portrait>` with
  "the same man in a new picture: ..." puts a known face into a new scene; two urls in one edit carry a face from the
  second picture into the first. Always add `--ar 2:3` to a portrait edit, and edit the original take, not an edit of
  an edit.
- Edits misbehave in known ways. Midjourney cannot count: check counts by zooming, and fix them by hand in Python when
  the geometry is simple. "Remove the X" works; count edits do not. A change of people changes only what it names, so
  name every part (head, hands, feet, tail, skin). A removal can take a neighbour with it: say what to keep. An edit
  will not move a small face's expression: make a fresh picture framed closer and describe the eyes. Edits slip modesty:
  check every figure and re-dress by edit. Check every pick at full size for extra limbs.
- Masked and unmasked pairs: make the face first, then edit the mask on; or mask first and composite only the mask area
  in Python. Report a composite exactly: keep the subject out of its box, or measure the changed pixels inside the
  subject before calling anything untouched.
- Colour pass: `tools/art-grade/grade.py apply ... --target tools/art-grade/target-ova.json --strength medium --out DIR`
  writes a grade report into DIR, so grade into a staging folder, then copy the PNGs to `images/`. Tests:
  `npm run test:art-grade`.
- A chosen scene painting then goes through scene geometry before the stage (D117).

**Battle maps** (top-down, for the Combat / Encounter Map Agent): 20 to 30 squares on the long side (3072 px upscaled is
about 100 px a square, Foundry's default); props sized to whole squares; strong simple silhouettes with drop shadows on a
calm mid-tone floor; clutter in clusters with clear lanes; a soft irregular border round an open middle, with obvious
ways in and out; no grid, no text; the start area off the bottom fifth, which the GM deck covers.

**The Artwork Bible** (a standing duty, 23 November): every approved picture, in story order, GM only. When a picture is
approved, add it to the lists in `reviews/plot-2.0/art/pages/cast/build_bible.py` (template `template-bible.html`), run
it, and republish. A publish holds at most 255 files and 64 MB, and a version at most 511 files: publish `img/` and part
of `full/`, then the rest.
