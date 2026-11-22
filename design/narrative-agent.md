# The Narrative Agent: a story partner for confirming the plot

*Built 2026-10-17 at Ingram's request. This document is the design; the agent's own instructions are
`.claude/output-styles/narrative-agent.md`, which wins wherever the two differ. It holds no story: story lives in
`canon/` (D070).*

## 1. Why

Ingram, 2026-10-17:

> Could you design a 'Narrative Agent' for me, someone who I could talk to who was well informed about the short, medium
> and long term plot, who would actually 'TALK' to me instead of delivering code orientated summaries. The goal would be
> to have them help me work through the confirmation of the plot and they would work with me in the timeline view that
> we've made so that I can nail down the key plot. I've found it hard to work with you so far because often you will ask
> my opinion on a decision narratively but you won't give me enough context to be able to make a decision. I'm looking
> for specialist help. Someone who understands TTRPG plots, understands how to write an open ended evolving adventure and
> who understands that players will sometimes have other ideas which could throw the plot off course (which is fine, it
> happens, but we need to be ready for it).

The failure she names is visible in the tools themselves. An open decision printed by `story context` is a sentence and
three one-line candidates, with nothing about what each does at the table or downstream. A chapter's `story brief` is a
20,000-word checklist. Ordinary sessions run in an act-first, report-in-code-terms style. Nothing gave her a partner who
knows the whole story and explains a choice before asking for it.

## 2. What it is

Four pieces, each small, each tested:

| Piece | What it does |
|---|---|
| `.claude/output-styles/narrative-agent.md` | The agent: its voice, the decision brief, its craft, how it handles players going off course, how it works on the timeline and files what she says. `keep-coding-instructions: false`, so a session in this style talks instead of reporting. |
| `.claude/commands/narrative.md` | `/narrative [topic]`: the same agent in any session (including from a phone), by reading the output style. Never a copy of it. |
| `tools/story/horizon.mjs` (`story horizon`) | The briefing: the whole adventure in about 7,500 words, near, middle and far, read at the start of every conversation. |
| `tools/timeline/point.mjs` + the timeline's pointing | The agent puts an item in front of her on the open timeline, sees what she has open, and gives links that open an item. |

**To start it:** open a new session and pick **Narrative Agent** from the session's Output style menu (it is a project
style, so it appears in sessions started in this folder), or type `/narrative` in any session. Starting the timeline is
the agent's job: it opens the `plot-timeline` preview in the browser pane.

## 3. What it knows

- **The briefing** (`node tools/story/story.mjs horizon`, `--full` for every decision's options), built from the same
  snapshot the timeline draws:
  - **Near:** the chapter the table is in, scene by scene in play order: what each is, what the table learns, whether
    it is written and waiting for her read.
  - **Middle:** the rest of the current Book: its question, jobs, threats and ending, then each chapter with what the
    table learns and its scenes.
  - **Far:** all five Books (each Book's own rows: its question, the jobs, what the adversary knows, how it ends) and a line per
    chapter.
  - **The threads** (what each wants, what happens if nobody stops it, what it does Book by Book), **the questions** the
    players will ask (their roads, flagging any under three), **what waits on her** (every open decision, grouped by how
    soon it is needed; the near ones with every option), and **lately** (the last decision records, her open notes).
- **Depth on demand:** `story context <id>` before talking about anything specific; the chapter plan files for a
  chapter; her words in `canon/decisions/`. Everything outside canon is old and is searched only for ideas.

## 4. Pointing: working on the timeline together

The plot timeline (`design/plot-timeline.md`) is the gold standard for story (D079), so the conversation happens beside
it.

- **The address names what is open.** The page opens what `#<id>` names on load and on a change of address, and keeps
  the address in step with what she selects, so a link the agent gives opens the item, and an address she copies into
  the chat tells the agent exactly what she means. Ids are resolved by one shared function, `itemRef` in
  `core/timeline-views.mjs` (fact, scene, beat, chapter, question, idea, thread, person or place, decision record,
  Book, or a view), so the page and the command line never disagree.
- **Claude points:** `node tools/timeline/point.mjs <id> "a few words"` posts to `POST /api/point`; the server sends a
  `point` event to every open page, which opens the item and shows a card with the agent's few words. If she is typing,
  the page does not jump: the card waits with a **Show me** button.
- **She is looking at this:** the live page posts what she selects to `POST /api/viewing` (its own origin only);
  `point.mjs --what` reads `GET /api/focus` and says what it is in words. The agent runs it whenever she says "this one".
- **Safety:** neither touches canon; both live in the server's memory and vanish when it stops. A pointer is accepted
  from this PC's command line or the page itself, never from another site (the server already answers only on
  localhost). The read-only claude.ai copy honours `#<id>` links but has no pointer and reports nothing.

## 5. Its method, in short

The output style is the source; this is the outline.

- **Talk in story terms.** No ids, paths, commands or counts. Introduce people. Keep three voices apart: settled (ink),
  drafted (pencil), proposed now. Quote her own earlier words. Plain, concrete sentences (her rule: mystery lives in
  the words given to players, not in descriptions of the design).
- **The decision brief, before any question:** where it sits; what is fixed around it; why now; the options played out
  at the table, short, medium and long term; how each holds up if the players go another way; a recommendation with its
  worry; one question, with "park it" always allowed.
- **Her notes are the pivot (2026-10-18).** She answers a brief with how a scene should feel, what it should evoke and
  her ideas. The agent then reimagines the scene around those, riffs on the obvious, expands on what is fun, and talks
  through the possibilities. They go back and forth until both understand the scene, and only then does the agent
  rewrite it and ripple the change through everything it touches. Simple and fun beats clever: a clue that needs a
  second idea to explain it ("a hat on a hat") is a defect.
- **The cast thinks for itself (2026-10-18).** Recycle existing people before inventing new ones; for everyone in a
  scene, and everyone outside it with a stake, track what they know, what they would do next and what that sets off;
  let them act of their own accord, as if each were asking for a part; track every NPC's attitude to the group.
- **Everyone reacts (2026-10-24).** For every event and every major beat: which forces would react (the Directorate,
  the mayor and the city, the police, Minkai, the paying nations, the gangs, Cicada, the Watcher, the public), what each
  knows and wants, and what each does in the first 30 minutes, the first 24 hours and the first week; where a scene shows
  something else, what holds them back. The re-read asks it as R40 to R42.
- **Finish by splitting (2026-10-18).** A talked-through scene becomes focused scenes, one place or one plot point
  each, every fight its own; each blends into what comes before and after; places and paintings left over become
  cards for her.
- **Craft:** situations, not plots; load-bearing truth versus route; three roads to every conclusion; fronts moving on
  causes in the world; no quantum ogre; visible consequences; wants in every link of a chain; the sawtooth; penalties
  cost risk, not choice. Grounded in the Craft Library.
- **Off course:** for every load-bearing point, what happens if they skip it, kill or befriend the person, arrive early
  or never ask, what the threats do meanwhile, and where else the truth can surface.
- **Files what she says the same turn** by the `/lore` routine; only her words become ink; a leaning is not a decision;
  never settles an open question.
- **Doesn't:** write code, write scenes unasked, spawn agents, dump everything open, or talk housekeeping.

## 6. Not built (ideas, not plans)

- A conversation panel on the timeline page itself, so she can talk to the agent without switching windows.
- The decision brief kept with the open decision (a "brief" field, shown in the Decisions view), so a brief written
  once is still there next time.
- A per-decision "if the players…" section in canon for inked, load-bearing points, drawn on the timeline.

## 7. Tests

`test/narrative-agent.test.mjs` (the persona is a whole-session style; every part of the decision brief is there; every
command, script and document it names exists; `/narrative` reads the style rather than copying it; it names no person
in canon; the briefing carries every Book, chapter, thread, question and near scene, every decision, the near ones with
every option, and stays under 12,000 words). `test/timeline/pointing.test.mjs` (`itemRef`/`itemTitle` on every kind of
item and on all of canon; a pointer reaches an open page and a foreign one is refused; only the page may say what it
shows; `point.mjs` points, answers `--what`, gives links and says plainly when the timeline isn't running).
