# Working together

*Plot 2.0 · a proposal about method, not story · written 16 November 2026*

---

## Summary

**Your question.** How do you make sure I am a reliable co-writer and editor for a world this large, and is anyone
else working on the same problem?

**The answer in one sentence.** Make me look things up instead of remembering them, by giving every fact one home,
and check the result by machine before you read it.

**The proposal, as six rules.**

1. **One fact, one home.** A small set of *source* documents holds every fact once. Everything you read is a
   *view* made from them.
2. **A brief before every piece of work.** A script gathers what I need for the job in hand: a few thousand words,
   not the whole folder.
3. **Checks a machine can run.** Dates, ages, names, numbers and reveals are tested by a script, not by my
   re-reading.
4. **Your notes are numbered change requests.** Each IB note is logged, applied to a source, and closed with a
   line saying what changed.
5. **Every fact says who knows it, and when the table learns it.**
6. **Files are the memory. Sessions are disposable.**

**Why this and not something else.** Every mistake I have made in this job was the same mistake: I wrote a fact
from memory while its true value sat in a file I had not reopened. The published research says that is what
models like me do at this length, and that asking us to find our own contradictions by reading does not work. The
people who get consistent results, in research and in practice, all do the same three things: keep the world's
state outside the model, fetch the relevant part for each task, and verify.

**You already own most of it.** Your `canon/` folder does rules 1, 2, 3 and 5 for the old plot. Plot 2.0 has been
written as fifteen prose documents outside that machinery, which is why it has been harder to keep straight.

**What I need from you** is in section 7: three decisions.

---

## 1. What has gone wrong so far

These are my errors from the last three days. I list them because the pattern is the argument.

| What I wrote | What was true | Where the truth was |
| --- | --- | --- |
| A harbour by-law treating mitflits as vermin | Kurose has never hunted them | Your canon file on mitflits |
| The four never knew the rift was their doing | They caused it and know it | Your canon file on the rift |
| The Watcher came from the second ship | It was torn from the first ship | Your Core |
| Manako was bound over by a magistrate in 4882 | He was not charged | My own profile of him |
| Gozreh's bell is "the Tide" | I had already named it "Old Salt" | My own city document |
| A replacement set too wide, which deleted two sections of Baldwin's profile | Those sections should not have been touched | I was patching one fact into its ninth document |

Three causes sit under all six.

- **Recall in place of lookup.** By the time I am writing page ninety, the detail from page three is a memory, and
  memory at that length is unreliable.
- **One fact in many places.** The same fact is restated in the history, the long read, the timeline, Book I and
  the profiles. Each of your notes means finding every copy. In the last run that took about a hundred and fifty
  hand-anchored replacements, and one of them cut two sections out of a profile. On 16 November your ruling on the
  Proof and twenty-two notes took about two hundred and seventy more, across twenty-seven files.
- **Notes with no life cycle.** Your notes arrive in the margin of a document that is then rewritten. Nothing
  records which note changed which fact. The Proof took three different positions in three days, and I found the
  clash only by reading.

---

## 2. Is anyone else tackling this?

Yes: three groups, coming at it from different sides. None has a measured recipe for a tabletop campaign of this
size. What matters is that all three have arrived at the same shape.

| Who | What they found or built | What it means for us |
| --- | --- | --- |
| **Researchers testing models on plot holes** | State-of-the-art models struggle to find continuity errors, and get worse as the story gets longer. More reasoning effort does not help. When a model summarises or adapts a story, it adds plot holes: over 50% more in summaries | Do not ask me to "check it for contradictions" by reading. And every time I rewrite a long document from memory, I am doing the very thing that adds errors |
| **Researchers on long context** | Recall falls as the context fills. It is a slope, not a cliff, and near-duplicate material makes it worse | Fifteen documents that restate each other are the worst case. Load less, and load the right part |
| **Researchers building long-story systems** | The plan is kept as structured data, apart from the prose. People, objects and their states are tracked explicitly. A separate step checks each draft for factual consistency. In one study, removing the state tracking hurt most | Sources and views. A ledger of events. A check step |
| **Researchers on role-play** | Models playing a character at a point in a story leak knowledge the character should not have yet | For a mystery, every fact needs "who knows this, and from when" |
| **Researchers on agent memory** | Facts are stored with two dates: when it became true in the world, and when it was learned. A contradicted fact is marked superseded, never deleted | Your "newest wins" rule, kept with its history |
| **Makers of tools for novelists** | A codex or lorebook: one short entry per person, place or thing. An entry is pulled into the model's context when its name appears in the text. A few entries are always on | Cards with a line of names. Your canon already has this |
| **Anthropic, on its own agents** | Treat context as a finite budget. Keep a little always loaded and fetch the rest when needed. Keep notes in files outside the conversation. Start each session from a progress file and a list of what is done | A short Core that is always read, briefs for the rest, and a run log |
| **A widely copied pattern for personal knowledge bases** | Raw sources are never edited. A wiki is compiled from them and kept current. A rules file says how. A regular "lint" pass looks for contradictions, stale claims and orphans | It is nearly your own arrangement: your words kept verbatim, canon compiled from them, the rules in a file |
| **Novelists with large worlds** | One of the best-known employs a continuity editor, who keeps an internal wiki and a master timeline in a spreadsheet. He calls them people whose job is to keep him honest | A timeline as the spine is how humans do it too |
| **People using coding agents for worldbuilding** | A folder of notes as canon, with a rule about what outranks what. Decisions that stay locked until deliberately revised. Linting for drift | Much the same as below. All of it is anecdote: I found no measured results |
| **A study of game masters using a model** | Useful as a brainstorming partner and for digesting material. The game master keeps creative control | Which is how you already use me |

---

## 3. The proposal

### Rule 1 · One fact, one home

Split the folder into **sources** and **views**.

**Sources** are the only places a fact is stated. There are six.

| Source | What it holds | Exists today as |
| --- | --- | --- |
| **The Core** | What the story is and how it is handled. Two pages. Always read first | `core-draft.md`, and your own Core |
| **The timeline** | One row for each event, with a short name, a date or a Book and chapter, what it causes, who knows, and whose it is | `00-the-timeline.md`, without names on the rows yet |
| **The cards** | One for each person, place, group and thing: the names it goes by, what it wants, what it knows and when, how it sounds | `profiles/`, for people only |
| **The secrets** | One entry for each mystery: the truth, who holds it, what the table has been shown, the roads to it, where it pays off | Scattered through the long read's brackets |
| **The plan** | Each Book, chapter and scene, and which events, cards and secrets it touches | `03-book-one/`, `04-books-two-to-five.md` |
| **Your words** | Every note you write, verbatim, numbered, with what was done about it | The rants archive, without the numbering |

**Views** are what you read and write on: the long read, the ten-minute story, the history told as a story, a
briefing for an evening. A view states nothing that is not in a source. If I change a fact, I change it in its
source, and the views that rest on it are flagged as out of date.

*Why.* A fact with one home cannot disagree with itself. All six errors above, and every one of the hundred and
fifty replacements, came from facts having several homes.

### Rule 2 · A brief before every piece of work

Before I write or decide anything, a script puts together a brief for that job: the Core, the cards for everyone
named, the timeline rows that mention them, the secrets involved, and your last few notes about them, word for
word. I work from the brief. Anything I use that is not in it, I either look up or mark as new and mine.

*Why.* This is what the novelists' tools do with a lorebook, and what Anthropic recommends for its own agents:
fetch the relevant part at the moment of need. Your `story research` command already does it for canon.

### Rule 3 · Checks a machine can run

A script that fails loudly when:

- a date and an age do not add up;
- a name is used that has no card;
- a number that must agree everywhere does not: forty-one, nineteen, 4808;
- player-facing text states something the table should not know yet;
- a phrase appears that you have already corrected. Each correction you make adds the wrong version to a list, so
  it can never come back.

Then, for what a machine cannot judge, one cold read by a fresh session that has only the brief and the new text.

*Why.* The research is blunt that models are poor at finding their own contradictions by reading, and that length
makes it worse. A check that can be run is worth more than a promise to be careful.

### Rule 4 · Your notes are numbered change requests

You keep writing IB notes exactly as you do now. For each one I:

1. copy it word for word into the archive, with a number;
2. change the source it touches;
3. write one line against the number: what changed, and where;
4. rebuild the views, with the note taken out of the text.

When a new note overrules an old decision, the old one is marked as superseded, with both dates, and I list those
at the top of my report.

Views are written as plain statements of what is so. They are never written as replies to you. You pointed out
that the long read is full of sentences that only make sense as answers to your notes. Those belong in the change
log.

### Rule 5 · Every fact says who knows it, and when the table learns it

Each event and each secret carries three things: who in the world knows it, when the players learn it, and when
their characters learn it. Those last two are now different, since the Proof tells the table something the six
will not know for two Books.

*Why.* It is the commonest failure in a mystery, and the research on role-play shows models do it readily: a
character says something they could not know yet.

### Rule 6 · Files are the memory. Sessions are disposable

Each session starts the same way: the Core, a one-page state of the story, the last run's log, and the brief for
today. Each ends by updating the log. A long job is cut into pieces, and each piece leaves the folder passing its
checks.

*Why.* This conversation has been summarised more than once, and each summary kept the gist and lost exact values.
Nothing important should live only in a conversation.

---

## 4. Why this is right, and what I am not proposing

**It fits how you work.** You write ideas and read prose. Nothing here asks you to fill in a form. The structure
is for me.

**It fits what you have built.** Your canon already holds facts with names, a status, who knows and when told. It
already has commands to research a thing and to trace what a change touches. The cheapest route is to write Plot
2.0's sources in canon's own format, so that on the day you adopt them they drop in, and your Timeline page can
show them.

**It is the simplest thing that could work.** It needs plain files and two or three small scripts.

**What I am not proposing.**

- **A search database or a knowledge-graph server.** They suit millions of words. This world is a few hundred
  thousand, and looking a thing up by its name finds it every time.
- **A crew of agents.** You have told me agents are costly, and one extra cold read catches most of what a crew
  would.
- **Generating the long read by machine from the sources.** That is a model rewriting a long story, which is the
  operation that adds plot holes. The long read stays written. Each section records which events it rests on, so
  that a change marks only those sections for rewriting.

**The honest limit.** Nothing I found measures any of this on a tabletop campaign. I am reasoning from a pattern
that three separate groups share, from research on what models are bad at, and from my own six errors.

---

## 5. What changes for you

| You do | Today | Under this proposal |
| --- | --- | --- |
| Read | The long read and the other documents | The same documents |
| Comment | IB notes in the text | IB notes in the text |
| Get back | A rewritten document, and a report | The same, plus one line against each of your notes saying what it changed |
| Change your mind | Say so, and I hunt for every copy | Say so. One source changes. The old decision is kept, marked as overruled |
| Worry about | Whether document nine still agrees with document two | A check either passes or names the line |

It helps, and is never required, if a note says which of three things it is: a decision, an idea, or a question.

---

## 6. Build order

Smallest first. Each step is useful without the next.

1. **Give every row of the timeline a short name, and add who knows and when the table learns it.** Write the
   secrets register out of the long read's brackets. An afternoon.
2. **The check script,** starting with dates, ages, the numbers that must agree, and the list of corrected
   phrases.
3. **Turn the profiles into cards** with a line of names, and add cards for places and things. Write the brief
   script.
4. **Mark each section of the long read** with the events it rests on, so that a change flags it.
5. **Adopt:** when you are satisfied with the sources, load them into canon.

---

## 7. Three decisions for you

1. **Shall I do steps 1 and 2 next,** before any more story work? I recommend yes. The next round of your notes
   would then be applied to one place and checked.
2. **Canon's format, or a simpler one of its own?** I recommend canon's. It costs a little more now and nothing
   on the day you adopt.
3. **Is the long read your main reading document from here on?** If so I treat it as the one view that must
   always be current, and the history, the ten-minute story and the weave are rebuilt less often.

---

## Sources

- [Finding Flawed Fictions: plot hole detection in language models](https://arxiv.org/abs/2504.11900)
- [Context Rot: how increasing input tokens impacts LLM performance](https://research.trychroma.com/context-rot)
- [SCORE: Story Coherence and Retrieval Enhancement for AI Narratives](https://arxiv.org/html/2503.23512v1)
- [Re3: Generating Longer Stories With Recursive Reprompting and Revision](https://arxiv.org/pdf/2210.06774)
- [CreAgentive: a story prototype as a knowledge graph](https://arxiv.org/html/2509.26461v1)
- [TimeChara: point-in-time character hallucination](https://arxiv.org/abs/2405.18027v1)
- [Zep: a temporal knowledge graph architecture for agent memory](https://arxiv.org/abs/2501.13956v1)
- [Novelcrafter: how Codex entries reach the model](https://www.novelcrafter.com/help/faq/ai-and-prompting/codex-context-in-prompting)
- [World Info: keyword-triggered entries](https://luker.cups.moe/basics/world-info.html)
- [Anthropic: Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- [Anthropic: Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- [Karpathy: LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f)
- [Coppermind: Brandon Sanderson's editorial team, with his continuity editor](https://coppermind.net/wiki/Peter_Ahlstrom)
- [worldbuilding-sdd: locked decisions in a worldbuilding plugin](https://github.com/bathrobe/worldbuilding-sdd)
- [loremaester: a notes vault as canon](https://github.com/mm-weber/loremaester)
- [CALYPSO: LLMs as Dungeon Masters' Assistants](https://arxiv.org/pdf/2308.07540)
- [PathfinderWiki: Earthfall](https://pathfinderwiki.com/wiki/Earthfall), [Inner Sea](https://pathfinderwiki.com/wiki/Inner_Sea), [Isle of Kortos](https://www.pathfinderwiki.com/wiki/Kortos), for the geography of the first night
