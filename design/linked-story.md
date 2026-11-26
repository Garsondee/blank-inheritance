# The linked story store

**Status:** built 2026-10-31 (D098, D099, D100), from Ingram's goal: *"unify and properly manage/architect the way that we store
information about this adventure"*, with individual files for characters, locations, concepts and arcs, a process that always
gives Claude the right context when researching a story improvement, and links between files so connections are easy to see.
It has to be reflected in the Timeline and reachable from the GM Book in Foundry (the Scene Runner it names was replaced by the
Book on 2026-10-25, D097). The filing rules are [canon/README.md](../canon/README.md); the Timeline's own design is
[plot-timeline.md](plot-timeline.md). This document holds no story: only how the story is stored, linked, read and shown.

## 1. What was wrong

Canon already had a file per person, place, group and thing, and one home per kind of story material (D070). Three things were
missing:

- **No links.** A fact was plain words. Kiri's facts about Manako did not appear when you asked for Manako; Vetch stood on eighteen
  GM Book pages and `story context` knew none of them. Research was by id, one thing at a time.
- **Old stores outside canon.** The places the story uses had their lore only in `data/locations`; NPC files held secrets with
  reveal triggers; the GM Book's cast list said what each person knows. Story in three more places than one.
- **Nothing proved the rule.** Filing rule 2 ("nowhere else") was a rule; no file or test noticed a document drifting into a second home.

## 2. The shape

```
canon/                      the one home
  world/<id>.md             a person, place, group, thing, event or idea: names:, facts, cards
  threads/ questions/ ideas/ plan/ decisions/ sources/ scenes/ ...   (unchanged, canon/README.md)
  loose.json                every file OUTSIDE canon that talks about the story, and what it is (§6)
data/campaign/codex.json    GENERATED: the Codex's entries, for the GM Book in Foundry (§5)
canon/book/                 the GM Book's pages: read by the story tools now, never edited by them
```

Everything is read through **one web** (`module/blank-inheritance/scripts/core/story-links.mjs`, pure, so the Timeline page, Foundry and
Claude's tools cannot disagree), built from canon by `tools/story/links.mjs`.

## 3. Names, links and the web

**A name** is what the story calls a thing. Every world file says so in its head:

```
# The Section Officer
kind: person
names: Vetch, Section Officer Vetch, Section Officer
```

A thing is known by its title (with a leading "The" in lower case) and by the names its line lists; `-the age` takes a default away.
A name written in lower case matches either case of its first letter (it may begin a sentence); a capital name matches only as written, so
`Sap` links the substance and not tree sap. The longest name wins, a name inside a word is not a name, and a possessive still counts.
**A name belongs to one thing:** two things sharing one is an error (`story check`). `story names` lists them; `story names suggest <id>`
proposes names for a new entity from its title, its NPC file and the GM Book cast; `story names set <id> "A, B"` writes the line.

**Two kinds of link, never mixed up.**

| | Where it comes from | What it is | Drawn as |
|---|---|---|---|
| **written** | a thread's entities, a fact's `threads:` `payoff:` `truth:` `about:`, a question's roads and answer, a scene's facts, a Book page's cast and place, a decision's changes | something a person wrote down as a link | solid |
| **read** | a name found in the words of a fact, thread, question, idea, beat, scene, Book page, decision or one of her rants | evidence that the words are about the thing, with the name that made it | counted, shown with the words |

`about:` on a fact (meta line) names the entities a fact is about when its words do not (a pronoun, a role). The twenty-three edge types are
listed in `EDGE_TYPES`. Pencil, ink and open facts link alike; a link changes nothing about a fact's status.

## 4. How Claude researches a story change

The routine is `/plot`. Instead of reading one thing at a time:

1. **`node tools/story/story.mjs research <id> [<id> ...]`**: one brief for the change. The things being changed (ink and open in full,
   pencil in a line each); what they connect to, strongest first, with the facts that say so; the threads and questions they sit in;
   where the table meets them (Book pages, scenes, chapters); the ideas that name them (pencil); her words (decisions and her rants) that name them; what is hers to decide
   and what is sealed; and a **Read next** list. `story context <id>` goes deeper on any one thing and now carries four more sections:
   *Linked*, *On the page*, *Ideas that name it* and *Her words that name it*, found by name, not only by the decisions a fact happens to cite.
2. Write inside the filing rules (canon/README.md): Claude's ideas are pencil, her ink is hers.
3. **`node tools/story/story.mjs ripple <id>`** on what was changed: everything that leans on it, written down and read from words, and the
   sealed or approved play material a change reopens (D097: her seal approves what a page says). Update or re-read each, or say why not.

`story health` now also says what the links report: a thing nothing links to, a cast person no entity stands for, a page set nowhere.

## 5. What the people at the table see

**The Timeline** (`npm run timeline`). Every name in a fact is a link to its entity. An entity's page gains *Linked to* (who its facts name,
who names it, the thread and question they share, how many GM Book pages they share), *On the page* (where the Book stands on it), *Ideas that name it* (pencil, never facts) and *Her
words that name it*, and every fact row carries a coloured left edge: yours or Claude's. Three views are new:

- **Web.** Pick anything: a picture of what it is linked to, strongest nearest, and a list saying why each is. With nothing picked, the
  whole story's most connected things.
- **Episodes.** An episode at a glance, computed from canon and the GM Book (`core/timeline-brief.mjs`): its pages in play order with
  place, time and who stands there; who is on stage and what the table learns of each; the questions it raises and where each is answered;
  and **what it sets up**, chapter by chapter, for the people it puts on stage. IMPROVISED ideas, if any, appear marked.
- **Together.** How you and Claude hold the story (§7).
- **History** (D107, D108). The lore before Episode 0, which informs the plot and which the players cannot change, on one line, every event with its exact year in AR (a when may be a span, "4879 to 4882 AR", or before AR, "-15079 AR"). The whole of history is drawn on a log scale, cut into six sections (the ships, the old campaign and First Impact, the Directorate's century, Manako's fall, the quiet years, Aoi, the Envoy and Cicada); a click on a section's band or the wheel over the line zooms into it, drawn to a straight scale of its own years, to scroll and zoom within, and zooming out past it goes back. On the line: what the world knows above it, what few or nobody know below, every dated event placed, a crowded moment folded into one note that opens on a click, and long empty stretches shaded so the gaps show (`core/timeline-history.mjs`, `page/history.js`). The Timeline holds Episode 0 onwards. `story history` prints the same events, oldest first: it is the version of the backstory to retell, never memory or an old document.

**The Codex** (Foundry). `story build` writes `data/campaign/codex.json`: an entry for every person, place, group, thing, thread and
question, with what canon has settled, what is hers to decide, who it is linked to and where the GM Book stands on it. The module
(`core/codex.mjs`, `foundry/codex.mjs`) writes it as one **GM-only** journal, a page per entry with Foundry's own `@UUID` links between
pages, whenever canon changes (a fingerprint decides; nothing is rewritten when it has not), and the login that writes it says so on the whispered sync card ("The Codex was rewritten (N pages)"). The GM Book has a **Codex** key in its footer
and on every person. As with the Actor notes (D080), **pencil is counted and never shown**: the Codex is read aloud from, and play material
never cites pencil until she inks it.

**A person's file and plot importance** (D101; `canon/world/<person>.md`; Manako is the worked example for every other person). The top of a person's page reads like an in-world file. Near the top is her rating, the head line `importance: N` (1 to 10), with what it asks of Claude: 9 to 10 is *Critical* (get every idea right, propose and never decide, guard every secret), 7 to 8 *Major*, 4 to 6 *Supporting*, 1 to 3 *Colour* (fill gaps in pencil and say so). `story research` and `story context` print what the rating means before anything is changed, and a person with no rating is treated as Major until she says (the bands and their wording are Claude's reading of her sentence, in `core/timeline-views.mjs`). The `## File` section has two sides. `### Public` is what the table can always find out, guess or see (name, age, gender, ancestry, profession, where, known for, manner); `### Private` is what they should have a very hard time uncovering (truth, wants, secret, hidden past, ties, allegiance, danger, what breaks them, what never to do, fate); either side may carry extra rows. Each row is `Label: value [fact ids]` and cites the facts that say it. A Public row may stand only on facts the world already knows (`known: some` or `everyone`) or a scene tells the table, so a fact that is mixed (public and secret in one) is split first, as `manako.frail` was. Under the two sides the page computes where the table first meets them, what the table knows, what is held back, and the questions that are hers to answer. The file is Claude's draft in pencil, yours to correct, and never reaches the Codex.

## 6. What is enforced

| What | Where | Fails |
|---|---|---|
| A name belongs to one thing; `about:` names a real entity | `tools/story/links-check.mjs`, run by `loadModel` | `story check` (error) |
| Every place a scene, Book page or the siting file sets somewhere is a place in canon (`world/<location id>.md`, kind: place) | `tools/story/places.mjs` | `story check` (error) |
| A scene's `npcRef` stands for a canon entity (the NPC file's `canon` link, or an entity of the same id) | `lib.mjs#npcEntity` | `story check` (note) |
| Every line of the old stores (used places, NPC secrets, cast knowledge) is in canon or has a written reason | `tools/story/import/old-stores.mjs`, D099 | `test/story/old-stores.test.mjs` |
| Every section of every closed old store has a home in canon or a written reason; a section that left a design document cannot come back | `tools/story/import/old-coverage.mjs`, `import/arc-to-quarantine.mjs`, D100 | `npm test` (`test/story/old-coverage`, `arc-to-quarantine`, and the sweep) |
| An NPC secret or a Book cast line that mirrors a canon fact says what the fact says | `tools/story/copies.mjs`, run by `loadModel` | `story check` (error), `test/story/copies` |
| Every file outside canon that names six or more of the story's things is judged in `canon/loose.json`; story still to move has a card | `tools/story/sweep.mjs` | `test/story/sweep.test.mjs` |
| The Codex is what canon builds; its pages pass Foundry's sanitiser; its links land | `lib.mjs` (generated file), `test/tier3-codex-contract.test.mjs` | `story check`, `npm test` |
| A person's file has both sides, every row cites real facts, a Public row stands only on what the world knows or a scene tells, and `importance` is a whole number from 1 to 10 | `tools/story/files-check.mjs`, run by `loadModel` | `story check` (error), `test/timeline/person-file.test.mjs` |

`node tools/story/story.mjs sweep --new` lists the files nobody has judged yet.

## 7. Working on it together

You and Claude edit the same canon: you on the Timeline, Claude through the story tools. The arrangement is made visible rather than
remembered:

- **Every fact says who holds it**: a left edge on each row (indigo, yours; teal, Claude's; blue, Claude's that you approved) and a plain word
  (*your words*, *Claude's pencil*, *yours to decide*).
- **Together** (a view, and a hand-off chip in the bar: *N for you · N for Claude*): how every fact in canon is held (your ink, ink you
  approved, Claude's drafts in scenes, pencil by each, open); **Your move** (open decisions, merges to check, scenes to read; Claude's standing
  pencil is a backlog, not an ask, and is not counted); **Claude's move** (your notes with no reply yet, and answers waiting for you to mark
  done); and **every change, newest first**, each marked *You* (your words, your edits on the page) or *Claude* (what Claude brought in or
  merged), with what is new since you last looked.
- **How we work on this together** (a collapsed section at the top of the Together view): five steps (you say it; Claude writes in pencil; you go through it;
  Claude looks before it changes; the checks keep us both honest) and a line on where to put what (a decision you owe under Decisions; a note on an item,
  answered under Claude's move; everything else in chat). `test/timeline/together-howto.test.mjs` holds its words to the tree: everything it points at must exist.
- Claude's side of it: `story note` answers your notes, `tools/timeline/point.mjs` puts something in front of you, and the pre-edit hook stops
  an edit made against words you have just changed. None of that changed.

**Checked in real Foundry (v14.367, 2026-10-31).** In the local test world the Codex wrote in about half a second (166 pages, default ownership none, the GM its owner), a second sync wrote nothing, and every `@UUID` link on a sample page resolved. Then in the playtest rig's world, on the GM Book's Kit Issue page, with real pointer clicks and no handler called: the footer **The Codex** key wrote the Codex into a world that had none and opened it at the top; the **Codex** key on Nobu opened his page, and the one on Vetch opened "The Section Officer" (his cast id is not his entity's name); every link on those pages resolved, and each page counted its pencil without showing it. The check is a recipe, not a script: `node tools/book/push-rig.mjs`, copy `data/campaign/codex.json` to the rig's `data/campaign/campaign/`, start `foundry-playtest`, join as Gamemaster, `api.openBook("c1e1", "c1e1-kit-issue")`, open the Play part, press the keys. A Foundry "Migration Summary" dialog can sit over the Book and take the click; close it first. The automatic path was checked too: `api.runWorldSync()` in the rig wrote the Codex (172 pages, GM only) and its whispered card said so, which is what the next GM login on the live server will show. The live server itself was probed read-only on 2026-10-31 (`npm run deploy:probe`, no login): Foundry answered with the world active and nobody connected, served all 8 files the Codex and the Book fix depend on byte-identical to this tree, and the world's journals had not been written since the deploy, so no GM session has happened since and the Codex cannot exist there until the first GM loads the world. That first login is the one check left, and it is a GM's to make.

## 8. Not built, and why

- **Concept files are hubs, not homes, so far.** Six theme hubs exist (`mass-surveillance`, `the-runaway`, `core-theme`, `the-dire-trajectory`,
  `nobody-did-evil`, `doing-the-right-thing`; bi-wwe), each with a `names:` line matching how the story actually words the theme, so every fact, idea,
  scene and rant that says it is one click from one page. They restate nothing: a theme's statements stay where her words put them, and depth about how
  it is felt at the table goes in the hub as pencil facts as the two of you work it out. Other recurring concepts are still only words inside facts; a
  concept is a `kind: concept` world file like any other, and the web links it as soon as it exists.
- **Nothing is waiting to move.** The two old stores the first sweep left, `attic/design/campaign-arc.md` and two story ideas in `attic/ideas/entries/`, moved on 2026-10-31 (D100): the whole arc document is `quarantine/design/campaign-arc.md` and the live one keeps its design principles and ends with "Where the story went". `canon/loose.json` holds no `todo`, and the sweep test lets one back in only with a card.
- **The NPC files' secrets and the Book cast's `knows:` and `next:` lines are generated copies now (bi-3cp, 2026-10-31).** Each canon fact that came from
  one carries its old key in `from:`; `story build` writes the fact's words, less the framing the import gave it, back into the file the module
  still reads, and `story check` fails when a copy is behind (`tools/story/copies.mjs`). The framing is exactly invertible: all 74 copies (53 secrets,
  21 cast lines) already matched before the first build, so nothing was lost. Left alone: a fact joined by a merge or naming more than one copy, a cast
  line that runs over several lines (a note says so), and the reveal triggers, which are play mechanics and stay in the NPC file. The module reads these files the way it reads every generated file in `data/` (the scene briefs, the Codex, the Actor notes), so a copy that canon writes is the single-home design working, not a gap.
- **The claude.ai copy of the Timeline** is republished by hand, not on every change: `npm run timeline -- export`, then the Artifact tool over the same URL, then `node tools/timeline/serve.mjs published <url>`. It was republished on 2026-10-31 with the web, Episodes and Together views, and again after the fix to the clipped quotes (see test/story/snapshot-web-words); the session-start line says when it is behind.
- **Names for the 20 places the import made** were chosen on 2026-10-31 (bi-kua): 14 got a `names:` line from how scenes and Book pages actually refer to them; the other six are already named by their titles.

## 9. Where the code is

`module/blank-inheritance/scripts/core/` — `story-links.mjs` (names, graph, queries), `timeline-brief.mjs`, `timeline-together.mjs`, `codex.mjs`;
`scripts/foundry/codex.mjs`. `tools/story/` — `links.mjs`, `names.mjs`, `links-check.mjs`, `places.mjs`, `rants.mjs`, `book-index.mjs`,
`research.mjs`, `codex.mjs`, `sweep.mjs`, `import/old-stores.mjs`, `import/old-coverage.mjs`, `import/arc-to-quarantine.mjs`, `copies.mjs`. `tools/timeline/page/` — `links.js`, `web.js`. Tests: `test/tier1-story-links`,
`test/story/{links,ideas-web,old-stores,old-coverage,arc-to-quarantine,copies,sweep,snapshot-web-words}`, `test/tier0-no-lost-backslashes`, `test/tier1-timeline-brief`, `test/tier1-codex`, `test/tier3-codex-contract`, `test/tier4-codex-adapter`,
`test/timeline/page-links`.
