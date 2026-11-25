# Keeping the house in order: how others stop the drift

*Plot 2.0 research · the QA Agent, 25 November 2026 · for Ingram and the Boss Agent*

This answers two questions of hers from 25 November. The first, through the Boss: "this is more of an organisation
problem so perhaps it's worth its own research pass?" The second, to me while the work ran: "Is there already a system
out there designed to work with LLM agents which is free and designed to help with the sort of issue we are having?
Has someone else already encountered this problem and solved it?"

**What it rests on.**
- The step 3 evidence, `reviews/step3-evidence.md`: 246 findings, sorted by their cause in our process.
- What step 3 changed (D183, all done): `proposals/step3-memory-and-protocols.md`, `HOW-WE-WRITE.md` and the plot
  tools, read today.
- 80 public pages, read for this pass and listed in section 5. Every claim about others names its source by number.
  Ten more pages could not be read (refused, behind a login, or gone), and nothing from them is used.
- Searches and requests used generic words only. Nothing of hers or of the project left this machine.

**Proposals only (D78).** She told the Boss on 25 November: "Whatever the QA agent suggests, read it and as long as it
all is sensible I want you to apply it to this project." So each proposal says what it would change and what it would
cost. One that adds a check or a rule is marked **(new check)** or **(new rule)**, because C106 asks for her word
before a correction becomes either. Her message to the Boss may be that word; the Boss judges.

---

## 1. The short version

**The one thing that matters.** Others have met our problem many times, and the answer that has lasted is an old one.
Keep each fact in one place, and let every other place point to it, show it from its home, or be checked against it.
Copies written out again by hand drift apart: in program code [23], in documentation [25], in hospital notes [30], and
across a film series' licensed books and games, whose contradictions a whole database exists to settle [56]. Step 3
cut most of our copies. What is left is to stop new ones growing back, and to keep a watch.

**Has someone already solved it with a free system?** They have met it. People who use AI agents to write large sets
of planning documents report our troubles almost exactly: more documents than anyone can review, instructions not all
followed, and a master document kept current only by discipline [73, 74]. But nobody has solved it with one free
system, as far as I could find. Each free tool does one part. Two we already use, Beads and Claude Code's own
features, and the ideas in the rest are already in our tools since step 3. A memory database would only make one more
copy of the plot. Section 2 has the list.

**Five practices that would matter most here,** most important first. None of them changes the story.

1. **Keep the arrow pointing until the copies have been read.** Traceability means following each requirement both
   forwards and backwards [31]. Requirements tools mark a link "suspect" when either end changes, and keep it so until
   a person has checked both ends [32]; people given such links did maintenance work 24% faster, with 50% more correct
   solutions [33]. Our arrow (change 2) compares with the last commit, so its list empties when the Boss commits.
   - *The change:* the check compares with one marker, the commit at which the copies were last read, and the Boss
     moves it once they have been. It is one line of record, not 233 stamps, so it cannot pile up.
   - *Cost:* a small change to `plot.mjs check`, with its test.

2. **Trust checks that are rarely wrong, and test them with planted faults.** Rules need constant effort from people,
   so safety engineering ranks them below designing a danger out [39]. Google switches off checks whose warnings
   developers mostly do nothing with [42]. A test that catches planted faults also tends to catch real ones [43].
   - *The change:* before each sweep, plant three to five known faults in a scratch copy, never in the real files, and
     count what is caught. After it, count which kinds of warning led to a fix, and mend or drop the kinds that never
     do. The stamps were our lesson: 127 of 164 warnings were noise.
   - *Cost:* minutes for each sweep, and a small counter in the check **(new check)**.

3. **Keep the pages everyone reads small, and load the rest when it is needed.** Models follow fewer instructions as
   more are given: the best kept about 68% of 500 [9]. Claude Code can load the rules for one kind of work only when
   that work is touched [4]. Step 3 cut a writer's reading before the story from about 40,000 words to about 21,300,
   but nothing stops it growing back.
   - *The change:* a word budget, so that a new rule comes in only by merging or retiring another **(new rule)**; each
     trade's notes load with that trade's files; and, with her own word, her taste file read by section, its titles,
     art and screens parts only by the agents who need them, with no word of hers cut.
   - *Cost:* about a day of the Boss's time.

4. **Put a person's life in dates at the top of their brief.** A passage read without its surroundings loses what it
   is about [13], and models read the middle of a long text worst [10]. Our brief has the life in dates ("Events, in
   order"), but fifth of its seven parts, nearly three-quarters of the way down Evangeline's.
   - *The change:* the card's line, then the events in order, at the top of every brief. It is printed fresh each
     time, so it cannot drift.
   - *Cost:* a small change to the brief, with its test.

5. **A standing watch, as she asked: "a process that keeps an eye on this sort of problem creeping in again".** A
   television series updates its bible as each fact is established on air [55]. A games master updates one status
   document between sessions [60]. A study of one developer's rules for AI agents found that they piled up faster
   than they were retired, and that a code check worked where a written rule failed; it advises re-testing old rules
   [18].
   - *The change:* after each episode, a small sweep on a cheap model checks ten facts at random against every copy,
     with the planted faults among them. The count of drifts goes on the state board (`ledger/STATE.md`), so that it
     can be seen to fall. At each review of the process, like step 3, a rule nobody used goes to the appendix.
   - *Cost:* one short run on a cheap model for each episode, and a few minutes of the Boss's time.

**What to keep, because the evidence backs it:** one pen on `DEPTH.md` and one writer for each file [64, 35, 36]; work
passed on in files, not retold [2]; two agents at most, with effort set for each job [2]; old material kept shut
[58]; and the sweeps, an independent read after each big change [7, 2]. Section 3 gives each its evidence.

---

## 2. Her question: is there a free system that already does this?

**Not as one system.** People making large piles of documents with AI agents have met these problems, and some have
built free tools for parts of them. None is made for a long story written by a team, and none keeps a plot's facts in
step across documents. I looked at about a dozen; there may be others, but the pattern was the same.

| System | What it does | Free? | Made for AI agents? | For us |
| --- | --- | --- | --- | --- |
| Claude Code's rules, skills and hooks [3, 4, 5] | Rules that load only with the files they concern; skills that load only when needed; hooks that make an action always happen | Part of what she has | Yes | **Use.** The cheapest help there is (practice 3). |
| Beads [70, 71] | An issue tracker that is the agents' memory of the work | Yes (MIT licence) | Yes | **Already our board.** For tasks, not for the plot's facts. |
| OpenSpec and Spec Kit [72, 75] | One master specification; each change written as what it adds, changes and removes, then merged into it and archived | Yes (MIT) | Yes, for writing code | **Already our way of working.** `DEPTH.md`, its editions and the ledger do this. Its users report our problems [73, 74]. |
| Graphiti [65, 66] | A database of facts that carry dates: a contradicted fact is ended, not deleted | Yes (Apache 2.0), but it needs a graph database and a model call for each fact stored | Yes | **No.** It would be a second home for the plot. An independent test found that memory systems handle out-of-date facts worst [67]. |
| Basic Memory [68] | A notebook of Markdown files that AI agents read and write, and Obsidian can open | Yes (AGPL) | Yes | **No.** Our ledger already does this, and its page says nothing of facts that contradict each other. |
| Claude's memory tool [78] | A folder of files the model keeps between conversations | Part of Claude's API | Yes | **No.** Claude Code has its own memory. |
| Obsidian's embeds and Bases [28, 48] | A note shows a passage from another note and keeps it up to date; tables built from the notes | Part of Obsidian | No | **Partly.** It would help her reading, but an agent reading the file sees only the link, not the passage. |
| Doorstop [76] | Requirements as text files in version control, with links between them and checks | Yes (LGPL) | No | **No.** Its idea, links checked both ways, is our arrow. |
| MCP Agent Mail [69] | Messages between coding agents, with claims on files and an optional block on commits | Open source; licence not confirmed | Yes | **Not needed.** None of the 246 findings came from two writers on one file. |
| ConStory-Checker [79] | A research tool: a model reads a long story and lists its contradictions, each with the lines that prove it | Code linked from the project; it runs on another company's model by default | Yes | **Perhaps, as a trial.** It would need moving to Claude, since we use only her Claude plan. Our sweeps do this by hand. |
| Lore books: NovelAI, SillyTavern [49, 50] | A world's entries put into the model's context only when their names come up, within a budget | Not checked | Yes, for fiction | **The idea only.** `plot.mjs brief` gathers a person by name already. |
| Novelcrafter's Codex [51] | A story bible where a change to a character is added from the manuscript | Not checked | Yes, for novels | **The idea only** (practice 4). |
| Drift checkers, such as spec-drift [77] | Check documentation against program code | Yes (MIT or Apache) | Partly | **No.** They check documents against code, never against each other. |

**What the evidence on these tools says.** Most of them are young, and no controlled study tests any of them.
Thoughtworks, a consultancy that rates tools in public, puts Beads, OpenSpec and Graphiti at "Trial" [71, 73, 66].
Its caution about OpenSpec is ours exactly: agents write a great many Markdown files, and keeping the master
specification current still takes discipline [73]. A Thoughtworks writer who tried three spec tools reports more
Markdown to review than code, and agents that did not follow all their instructions, ignoring notes and building again
what already existed [74].

---

## 3. Cause by cause

The causes are step 3's, with their counts from `reviews/step3-evidence.md`. "We already do" names the D183 change.

| Cause | What others do | What we already do | The gap left | Proposal |
| --- | --- | --- | --- | --- |
| **Copies drift apart.** Kind (a): 104 of 246, and the only kind that grew. | One home for each fact: "Every piece of knowledge must have a single, unambiguous, authoritative representation within a system" [19]. Databases store a fact once, because a fact held in several rows comes to give conflicting answers [20]. Wikis and Obsidian show a passage from its home instead of copying it, so a change appears everywhere [27, 28]; Wikipedia allows a summary linked to the main article, never a second article on one subject [29]. Film and television give continuity to named keepers: the script supervisor [53], the script coordinator and the series bible [54, 55]; Lucasfilm keeps one database, which replaced the binders [56]. *Studied:* in five systems, about half the groups of copied code had been changed in one place only, and about half of those slips were faults [23], though a later study found a weaker link [24]. | Change 1: `facts.md` and the run log retired; a card is one line, with `told:` pointing to `DEPTH.md`; the voices keep only what a force knows and does next; the working files point to their scenes. Change 2: the arrow. | The copies that must exist still restate `DEPTH.md`: the Book pages, the sheets' notes, the voices, `PEOPLE-NUMBERS.md` and `QUARTERMASTER.md`. The arrow compares with the last commit, so its list empties at every commit. | Practice 1, the marker; a copy edited since the marker can drop off its list, so that the list shrinks as the owners work. And for any new file: a fact enters a file other than `DEPTH.md` only as a pointer, unless the file exists to tell it another way, as read-aloud or as a statblock **(new rule)**. |
| **Rules for keeping two things in step, with nothing to enforce them.** The rules step 3 found broken: the ledger first, `facts.md` first, the reaction pass, the front page, the status tables. | Safety engineering ranks rules and training below removing a danger or engineering it out, because rules need constant effort [39]; mistake-proofing stops a slip or shows it at once [40]. Claude Code's instruction files are context, not enforced settings, while hooks make an action always happen [4, 5]. In the case study a written rule failed where a pre-commit check worked every time [18]. Documentation teams change the documents in the same change as the code, and can refuse a change that lacks them [21, 22]. | Change 2: the arrow and the reaction-pass reminder, both warnings. The line check now fails loudly, and the reports say what a check proves. "The ledger first" and "`facts.md` first" went with change 1. | Each pairing that remains is held by a warning, which a person must still read: the arrow "warns and never blocks" (`HOW-WE-WRITE.md`). That is right for the story, since only reading can tell whether a copy is wrong. | Keep story checks as warnings. When a mechanical slip comes back (a date, a name, an age, a count), make that one kind an error in the check **(new check)**, one kind at a time. |
| **Checks of form taken as proof of substance.** Kind (c): 3, and the stamps. | A measure that becomes a target stops measuring well [41]. Google counts a warning as wrong when developers do nothing with it, keeps new checks under 10% of those, switches off checks that stay noisy, and shows results at code review, where the change is being made [42]. Catching planted faults goes with catching real ones [43]. A surgical checklist cut deaths from 1.5% to 0.8% in its pilot; later studies failed to show the gains, and the barriers named include staff who understood neither why nor how to use it [44]. In 1,642 multi-agent runs, missing or wrong checking was one of three main kinds of failure [7]; agents mark work done without testing it from end to end [6]; a model judging text tends to favour its own [16]; and Anthropic's human testers caught what its automatic judging missed [2]. | The small fixes: the line check fails loudly, and the reports say what a check proves. Change 3: the stamps retired (127 noisy warnings gone), the seals kept. The sweeps kept. | Nothing measures how often a check or a sweep catches what it is for. The sweeps are written and read by the same kind of model. | Practice 2: planted faults before each sweep, and a count of which warnings lead to fixes **(new check)**. Where it can be done, a sweep runs on a different model from the one that wrote the text [16]. |
| **A heavy reading load.** About 40,000 words before the story, at step 3. | Models follow fewer instructions as more are given [9], read the middle of a long text worst [10], and do worse as the text grows, even at simple tasks [11, 12]. Anthropic's aim is the smallest set of words that does the job, with the rest fetched when needed [1]; skills load only their name until used [3]; an instruction file should stay under 200 lines, with rules for one part of the work loaded only with it [4]. Google: a small set of fresh, accurate documents beats a large one in disrepair [21]. The case study's always-read rules file grew from 916 to 3,543 words in six weeks [18]. | Change 5: `HOW-WE-WRITE.md` (2,418 words) is the one page; PROTOCOL, HOUSE-STYLE and TEAM are references; three notes became one; the trade notes are for their trade; seven house-style rules went to an appendix. A plot writer now reads about 21,300 words before the story. | Nothing stops it growing back. Her taste file is now the largest part, at 6,098 words. Every trade's notes are still listed in the memory index that every session loads. | Practice 3: a word budget **(new rule)**; the trade notes as rules or skills that load with their trade's files; her taste file read by section, with her word. At each review of the process, a rule unused since the last review goes to the appendix [18]. |
| **Forms that ask for absolutes.** Kind (b): 7. | Anthropic's advice for keeping a model from inventing things is to give it explicit permission to say it does not know [17]. Game prep keeps only what is useful at the table, and skips any step that is not [63]. | Change 4: Kept back (optional), `would-rather-not:`, Keeps to himself or herself; the check refuses the old forms. | The ledger has no "not decided yet" answer, as the data files have (CLAUDE.md: `null` means not decided yet). | One line in `HOW-WE-WRITE.md`: any field may say "not decided yet", and a field is required only if the table needs it **(new rule)**. |
| **A person misread from part of their record.** Within kinds (f) and (h): Evangeline's statblock built from one scene; "cannot lie" read into Mr. Ibuki's curse. | A passage read without its surroundings loses what it is about; adding a line of context to each cut failed searches by 49%, and by 67% with re-ranking [13]. Given a task in pieces, models guess early and do not recover, scoring 39% lower [15]. A series bible and a franchise database keep everything about a character in one entry [55, 56]; agent memories give each fact the dates when it held true [65]. | Read the whole person first (`HOW-WE-WRITE.md`; `plot.mjs brief`). Three notes on it became one (change 5). | The brief puts the person's life in dates ("Events, in order") fifth of seven parts, nearly three-quarters of the way down Evangeline's brief, far from the start, where a model reads best [10]. | Practice 4: the card's line, then the events in order, at the top of every brief. |
| **Old material leaking in.** Kind (d): 10, and none new since the rewrite began. | Lucasfilm kept its old stories in print as "Legends" and made new work canon by default [58]; its database marks each entry's level of canon [57]. A reversed decision stays on record, marked as superseded, with a pointer to what replaced it [34]. Dead documentation misleads, and should be deleted [21]. An error that gets into an agent's context is referred back to again and again [14]. | D76: old material shut, never opened by default; the archive folders; in Foundry, retired and never deleted. | Every default search still reaches the old files: none of them is excluded from search, so a search for a name finds old canon beside `DEPTH.md`. | An `.ignore` file at the root listing D76's paths, so that ripgrep, on which the search tools are built, skips them unless asked; `rg --no-ignore` still searches everything, as the name search needs [52]. Test first that the search tool honours it. Low priority: D76 already works. |
| **Coordinating many agents.** One writer for each file, work through the Boss, paced to her usage. | Multi-agent systems fail most in their design and in agents misreading each other: not asking for clarification, keeping information back, ignoring another agent [7]. Cognition's advice is to share the full context, because each agent's actions carry decisions the others cannot see [8]. Anthropic gives each sub-agent an objective, a form for its answer, its tools and clear bounds, has results written to files, and found multi-agent work used about 15 times a chat's tokens [2]. Lines of communication grow much faster than the team [38]. At Microsoft, code with many occasional contributors failed more [35, 36]; a later study elsewhere did not find it [37]. Paizo gives each multi-volume adventure one lead developer, from concept to outline, who makes six authors' drafts into one whole [64]. | One pen on `DEPTH.md`; one writer for each file; work through the Boss; two agents busy at most; effort set for each job (C115); only the Boss commits. | Small. None of the 246 findings came from two writers on one file. | Keep it. A hand-over names its files and commits rather than retelling them [2]. |
| **The team's notes left in the GM's text.** Kind (e): 26. | Checks run where the change is made [42], and can refuse a change [22]. A code check held where a written rule did not [18]. | The attribution check fails `DEPTH.md` on the marks of who wrote what (N054). Change 1 took team names out of the gallery's statblock lines. | The attribution check reads `DEPTH.md` only. The Book pages and the sheets' notes are not scanned for agents' names or card ids (step 3, section 1.5). | The same scan over the Book pages and the sheets' GM notes **(new check)**. |
| **A judgement about one case made a rule for all.** Kind (h): 13. | A decision record states the forces behind it, so a later reader can tell when it applies, and a reversed one stays, marked superseded [34]. The case study advises recording which failure, and which model, each rule came from, and re-testing rules so that they can be retired [18]. | D78 as changed by C106: a correction is fixed where it is, never made a blanket rule, a field or a check without her word. `HOW-WE-WRITE.md` names the decision behind each rule. | The memory index, which every session loads, still says of the scene quality ratchet that every finding is locked, a check first ("check > feature > question > memory"). That pulls against C106. | Reword that line of the index to match C106. |
| **One road assumed.** Kind (i): 21, and three in the third sweep. | Prepare situations, not plots: a plot is a chain of points where the players can leave it [61]. For every conclusion the players must reach, at least three clues, since each clue can fail in several ways, and the GM, who knows the answer, cannot judge what is obvious [62]. Prep kept brief and ready to be thrown away, with its secrets not tied to one place [63]. | C110: no scene assumes one route; "If they went" and "If they obeyed"; `PAIZO-CONTENT-COMPLETE.md` item 7 counts the roads to each clue. | None worth a change: it mended itself once the question was asked. | None. If she wants a number for the roads to each clue, the usual one is three [62]. |

The seventh kind, (g), prose and a model's habits (47 findings), belongs to the writing research of 25 November
(`reviews/depth-sweep-2026-11-25.md`, section 1), and is not repeated here.

---

## 4. How strong the evidence is

- **Strongest: controlled studies, many cases.** Models doing worse with longer texts and more instructions [9, 10, 11,
  12, 15]; how multi-agent systems fail [7]; trace links helping maintenance [33]; planted faults going with real ones
  [43].
- **Measured, but in one place or by one party.**
  - Context added to passages cutting failed searches, on Anthropic's own tests [13].
  - Copied code going wrong [23], with a weaker link found later [24].
  - Documents going stale silently [25]; copied hospital notes, at one centre [30].
  - Ownership at Microsoft, not found at another company [35, 36, 37].
  - Google's warning rates, at one company [42].
  - The checklist pilot and the later studies that failed to repeat it [44].
  - The rules case study: one repository over six weeks, which its author calls exploratory [18].
  - Memory systems handling out-of-date facts badly, on one benchmark [67].
- **Standard practice, with little evidence of outcomes.** One home for each fact, normal forms, single-sourcing,
  showing passages from their home, docs as code, decision records, trace links, the hierarchy of controls,
  mistake-proofing, Wikipedia's rule on forks, and the continuity roles of film and television [19, 20, 21, 22, 26, 27,
  28, 29, 31, 32, 34, 39, 40, 53, 54, 55, 56, 57]. Long tried, but no study compares a team that has them with one that
  does not, except the trace-link experiment [33].
- **Practitioner advice, close to folklore.**
  - Atomic, densely linked notes and the Zettelkasten [45, 46], whose case rests mainly on one scholar's success [47].
    Researchers have built an agent memory on the same idea of linked notes, where a new note updates older ones
    [80], but that is a laboratory result, not a tested way of working.
  - Tabletop prep [60, 61, 62, 63].
  - The spec-driven tools, new and judged by impressions [73, 74].
- **The makers' own claims.** articy:draft [59], Novelcrafter [51], and each tool's own page in section 2.
  Thoughtworks' ratings are an industry judgement, not a study.

---

## 5. Sources

Read on 25 November 2026. The readers kept to the pages given; no files were downloaded.

**Agents, models and context**
- [1] Anthropic (Rajasekaran, Dixon, Ryan, Hadfield). *Effective context engineering for AI agents.* 29 Sep 2025.
  https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
- [2] Anthropic (Hadfield and others). *How we built our multi-agent research system.* 13 Jun 2025.
  https://www.anthropic.com/engineering/multi-agent-research-system
- [3] Anthropic (Zhang, Lazuka, Murag). *Equipping agents for the real world with Agent Skills.* 16 Oct 2025.
  https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills
- [4] Claude Code documentation. *How Claude remembers your project.* https://code.claude.com/docs/en/memory
- [5] Claude Code documentation. *Automate actions with hooks.* https://code.claude.com/docs/en/hooks-guide
- [6] Anthropic (Justin Young). *Effective harnesses for long-running agents.* 26 Nov 2025.
  https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- [7] Cemri and others (UC Berkeley). *Why Do Multi-Agent LLM Systems Fail?* arXiv 2503.13657, 2025.
  https://arxiv.org/abs/2503.13657
- [8] Walden Yan (Cognition). *Don't Build Multi-Agents.* 12 Jun 2025. https://cognition.ai/blog/dont-build-multi-agents
- [9] Jaroslawicz, Whiting, Shah, Maamari. *How Many Instructions Can LLMs Follow at Once?* arXiv 2507.11538, 2025.
  https://arxiv.org/abs/2507.11538
- [10] Liu and others. *Lost in the Middle: How Language Models Use Long Contexts.* TACL, 2024.
  https://arxiv.org/abs/2307.03172
- [11] Hong, Troynikov, Huber (Chroma). *Context Rot.* 14 Jul 2025. https://research.trychroma.com/context-rot
- [12] Levy, Jacoby, Goldberg. *Same Task, More Tokens.* ACL 2024. https://arxiv.org/abs/2402.14848
- [13] Anthropic. *Introducing Contextual Retrieval.* 19 Sep 2024. https://www.anthropic.com/news/contextual-retrieval
- [14] dbreunig.com. *How Long Contexts Fail.* 22 Jun 2025.
  https://www.dbreunig.com/2025/06/22/how-contexts-fail-and-how-to-fix-them.html
- [15] Laban, Hayashi, Zhou, Neville. *LLMs Get Lost In Multi-Turn Conversation.* arXiv 2505.06120, 2025.
  https://arxiv.org/abs/2505.06120
- [16] Panickssery, Bowman, Feng. *LLM Evaluators Recognize and Favor Their Own Generations.* arXiv 2404.13076, 2024.
  https://arxiv.org/abs/2404.13076
- [17] Anthropic, Claude documentation. *Reduce hallucinations.*
  https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations
- [18] Hassan Hassanzadeh Aliabadi. *Lessons Outlive Their Failures: A Case Study of Rules for AI Coding Agents.* arXiv
  2610.32578, 23 Oct 2026. https://arxiv.org/abs/2610.32578

**One home for each fact, and drift**
- [19] Wikipedia. *Don't repeat yourself* (from Hunt and Thomas, *The Pragmatic Programmer*, 1999).
  https://en.wikipedia.org/wiki/Don%27t_repeat_yourself
- [20] Wikipedia. *Database normalization.* https://en.wikipedia.org/wiki/Database_normalization
- [21] Google style guides. *Documentation Best Practices.*
  https://google.github.io/styleguide/docguide/best_practices.html
- [22] Write the Docs. *Docs as Code.* https://www.writethedocs.org/guide/docs-as-code/
- [23] Juergens, Deissenboeck, Hummel, Wagner. *Do Code Clones Matter?* ICSE 2009. https://arxiv.org/abs/1701.05472
- [24] Wagner, Abdulkhaleq, Kaya, Paar. *On the Relationship of Inconsistent Software Clones and Faults.* SANER 2016.
  https://arxiv.org/abs/1611.08005
- [25] Tan, Wagner, Treude. *Detecting Outdated Code Element References in Software Repository Documentation.* Empirical
  Software Engineering. https://arxiv.org/abs/2212.01479
- [26] Wikipedia. *Single-source publishing.* https://en.wikipedia.org/wiki/Single-source_publishing
- [27] Wikipedia. *Transclusion.* https://en.wikipedia.org/wiki/Transclusion
- [28] Obsidian Help. *Embed files.* https://obsidian.md/help/embeds
- [29] Wikipedia. *Wikipedia:Content forks* (a content guideline). https://en.wikipedia.org/wiki/Wikipedia:Content_forks
- [30] Wang, Khanna, Najafi. *Characterizing the Source of Text in Electronic Health Record Progress Notes.* JAMA
  Internal Medicine 177(8), 2017. https://jamanetwork.com/journals/jamainternalmedicine/article-abstract/2629493

**Trace links, decisions and teams**
- [31] Wikipedia. *Requirements traceability* (after Gotel and Finkelstein, 1994).
  https://en.wikipedia.org/wiki/Requirements_traceability
- [32] IBM Engineering Lifecycle Management documentation. *Link validity.*
  https://www.ibm.com/docs/SSYMRC_7.0.3/com.ibm.jazz.vvc.doc/topics/c_linkval.html
- [33] Mäder, Egyed. *Do developers benefit from requirements traceability when evolving and maintaining a software
  system?* Empirical Software Engineering 20(2), 2015; summary in Software Engineering 2016.
  https://dl.gi.de/items/690677a5-bbad-45af-8843-2380ea5ee92f/full
- [34] Michael Nygard. *Documenting Architecture Decisions.* Cognitect, 15 Nov 2011.
  https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- [35] Bird, Nagappan, Murphy, Gall, Devanbu. *Don't Touch My Code! Examining the Effects of Ownership on Software
  Quality.* ESEC/FSE 2011.
  https://www.microsoft.com/en-us/research/publication/dont-touch-my-code-examining-the-effects-of-ownership-on-software-quality/
- [36] Greg Wilson. Review of [35]. *It Will Never Work in Theory*, 5 Sep 2011.
  https://neverworkintheory.org/2011/09/05/dont-touch-my-code.html
- [37] Koana and others. *Examining Ownership Models in Software Teams: A Systematic Literature Review and a Replication
  Study.* arXiv 2405.15665, 2024. https://arxiv.org/abs/2405.15665
- [38] Wikipedia. *Brooks's law* (Fred Brooks, *The Mythical Man-Month*, 1975). https://en.wikipedia.org/wiki/Brooks%27s_law

**Controls and checks**
- [39] CDC, NIOSH. *Hierarchy of Controls.* 2024, reviewed 2026.
  https://www.cdc.gov/niosh/hierarchy-of-controls/about/index.html
- [40] Wikipedia. *Poka-yoke.* https://en.wikipedia.org/wiki/Poka-yoke
- [41] Wikipedia. *Goodhart's law.* https://en.wikipedia.org/wiki/Goodhart%27s_law
- [42] Caitlin Sadowski. *Static Analysis*, chapter 20 of *Software Engineering at Google*.
  https://abseil.io/resources/swe-book/html/ch20.html
- [43] Just, Jalali, Inozemtseva, Ernst, Holmes, Fraser. *Are mutants a valid substitute for real faults in software
  testing?* FSE 2014. https://homes.cs.washington.edu/~mernst/pubs/mutation-effectiveness-fse2014-abstract.html
- [44] Wikipedia. *WHO Surgical Safety Checklist.* https://en.wikipedia.org/wiki/WHO_Surgical_Safety_Checklist

**Notes, lore and search**
- [45] Andy Matuschak. *Evergreen notes should be atomic.* https://notes.andymatuschak.org/Evergreen_notes_should_be_atomic
- [46] Andy Matuschak. *Evergreen notes should be densely linked.*
  https://notes.andymatuschak.org/Evergreen_notes_should_be_densely_linked
- [47] Steven Tennies. *A Review of "How to Take Smart Notes".* 2 Apr 2025.
  https://steventennies.substack.com/p/a-review-of-how-to-take-smart-notes
- [48] Obsidian Help. *Bases.* https://obsidian.md/help/bases
- [49] NovelAI documentation. *Lorebook.* https://docs.novelai.net/en/text/lorebook
- [50] SillyTavern documentation. *World Info.* https://docs.sillytavern.app/usage/core-concepts/worldinfo/
- [51] Novelcrafter Help. *Progressions on Codex Details.* 6 May 2025.
  https://www.novelcrafter.com/help/docs/codex/progressions-codex-details
- [52] Andrew Gallant. *ripgrep user guide.* https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md

**Continuity in film, television and franchises**
- [53] Wikipedia. *Script supervisor.* https://en.wikipedia.org/wiki/Script_supervisor
- [54] Wikipedia. *Script coordinator.* https://en.wikipedia.org/wiki/Script_coordinator
- [55] Wikipedia. *Bible (screenwriting).* https://en.wikipedia.org/wiki/Bible_(screenwriting)
- [56] Leland Chee. *What is the Holocron?* StarWars.com, 20 Jul 2012. https://www.starwars.com/news/what-is-the-holocron
- [57] Chris Baker. *Meet Leland Chee, the Star Wars Franchise Continuity Cop.* Wired, 18 Aug 2008 (read on a mirror of
  the article). https://www.wired.com/2008/08/ff-starwarscanon/
- [58] CBR. *SWCA: Reinventing the Star Wars Universe With the Lucasfilm Story Group.* 22 Apr 2015.
  https://www.cbr.com/swca-reinventing-the-star-wars-universe-with-the-lucasfilm-story-group/
- [59] Articy Software. *articy:draft X Basics: Entities.* 10 Sep 2024. https://www.articy.com/en/adx_basics_entities/

**Tabletop campaigns**
- [60] Justin Alexander. *Smart Prep, Part 4: Campaign Status Documents.* The Alexandrian, 29 Mar 2019.
  https://thealexandrian.net/wordpress/42961/roleplaying-games/smart-prep-part-4-campaign-status-documents
- [61] Justin Alexander. *Don't Prep Plots.* The Alexandrian, 23 Mar 2009.
  https://thealexandrian.net/wordpress/4147/roleplaying-games/dont-prep-plots
- [62] Justin Alexander. *Three Clue Rule.* The Alexandrian, 8 May 2008.
  https://thealexandrian.net/wordpress/1118/roleplaying-games/three-clue-rule
- [63] Mike Shea. *The Eight Steps of the Lazy DM, 2023 Review.* Sly Flourish, 23 Oct 2023.
  https://slyflourish.com/eight_steps_2023.html
- [64] PathfinderWiki. *Pathfinder Adventure Path.* https://pathfinderwiki.com/wiki/Pathfinder_Adventure_Path

**Free systems made for agents**
- [65] Zep. *Graphiti.* https://github.com/getzep/graphiti
- [66] Thoughtworks Technology Radar. *Graphiti.* 15 Apr 2026. https://www.thoughtworks.com/radar/platforms/graphiti
- [67] Dongxu Yang. *Control-Plane Placement Shapes Forgetting: An Architectural Study of Agent Memory Across Thirteen
  System Configurations.* arXiv 2606.15903, 2026. https://arxiv.org/abs/2606.15903
- [68] Basic Machines. *Basic Memory.* https://github.com/basicmachines-co/basic-memory
- [69] *MCP Agent Mail.* https://github.com/Dicklesworthstone/mcp_agent_mail
- [70] *Beads.* https://github.com/steveyegge/beads
- [71] Thoughtworks Technology Radar. *Beads.* 4 Nov 2026. https://www.thoughtworks.com/radar/tools/beads
- [72] Fission-AI. *OpenSpec.* https://github.com/Fission-AI/OpenSpec
- [73] Thoughtworks Technology Radar. *OpenSpec.* Nov 2026. https://www.thoughtworks.com/radar/tools/openspec
- [74] Birgitta Böckeler. *Understanding Spec-Driven-Development: Kiro, spec-kit, and Tessl.* martinfowler.com, 15 Oct
  2025. https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html
- [75] GitHub. *Spec Kit.* https://github.com/github/spec-kit
- [76] *Doorstop.* https://github.com/doorstop-dev/doorstop
- [77] *spec-drift 0.2.0.* https://docs.rs/crate/spec-drift/0.2.0
- [78] Anthropic, Claude documentation. *Memory tool.*
  https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool
- [79] Li and others (Microsoft, SUTD). *Lost in Stories: Consistency Bugs in Long Story Generation by LLMs*
  (ConStory-Bench), project page, 2026. https://picrew.github.io/constory-bench.github.io/
- [80] Xu and others. *A-MEM: Agentic Memory for LLM Agents.* NeurIPS 2025. https://arxiv.org/abs/2502.12110

---

## 6. If the Boss applies them: an order

Small things first, then the tools, then the habits. Who would do each is the usual owner of the file.

1. **Minutes, the Boss:** reword the ratchet's line in the memory index (section 3, judgements); add the "not decided
   yet" line and the rule for new files to `HOW-WE-WRITE.md` (section 3, forms and copies), merging lines so that the
   page does not grow.
2. **Small tool changes, the Plot Agent, each with its test:** the marker (practice 1); the brief's order (practice 4);
   the count of which warnings lead to fixes (practice 2).
3. **The team-words scan** over the Book pages and the sheets' notes: the Book Agent and the NPC Agent, each for their
   own files.
4. **The reading budget and the trade notes as rules** (practice 3): the Boss, about a day. Her taste file by section
   only with her word.
5. **The standing watch** (practice 5): the Boss and the QA Agent, from the next episode; planted faults from the next
   sweep.
6. **When there is room:** the `.ignore` file (section 3, old material); an error in the check for each mechanical
   slip that comes back (section 3, rules in step); a trial of ConStory-Checker on Claude, only if a sweep needs help.
