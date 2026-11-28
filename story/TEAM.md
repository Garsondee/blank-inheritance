# The team

*Plot 2.0 · how the agents build Book One into Foundry, one scene at a time · the Boss Agent's operating model (D152
to D155, from C67) · written 22 November 2026*

---

## In one line

Each scene of `DEPTH.md` goes down one line, from the plan to the live server, a stage at a time. It is done only when
the Boss has seen it on the live server.

## Why

The first scenes made for Foundry were not the quality Ingram wanted. Since then the plot has been rewritten in
`DEPTH.md`, Paizo's adventures and the GM Core have been studied, the checklist (`PAIZO-CONTENT-COMPLETE.md`) and the
mechanics card (`SCENE-MECHANICS.md`) have been built, and the tools have grown. The line below puts all of that to work
on every scene, in the same order every time, with one owner for each part. So no scene is rushed, and no two agents
do one job two ways.

## Who does what

| Agent | Owns |
| --- | --- |
| **Boss** | The line: which scene is next and who works on it; Ingram's questions; the live server; both modules; the sweep of old material; the board; the commits |
| **Plot** | The story: `DEPTH.md` and the story's ledger, with the only pen on `DEPTH.md`; the narrative pass, which judges whether each scene is a good story and hangs together; every new edition; the reader |
| **Paizo Rules and Mechanics** | The rules and the numbers: the mechanics pass, each scene's card and the gallery entries it needs; every ruling on the rules, for the whole team; every line, anywhere, that states a rule, a number or a named mechanic, before it changes (24 November); the machines (`FRAME-SCALE.md`), and building them into Foundry (bi-a67.36, her word of 26 November) |
| **Map** | `ledger/places.md`, and every place on the live map (the locations and the Atlas). Only the Map Agent sites anything |
| **Midjourney** | Every picture, chosen with the Boss (`ART.md`), with its upscale and its repairs |
| **NPC** | A statblock and a token for every person, creature and hazard; the attitude ledger |
| **Stagecraft and Scene** | Each scene's Foundry scene and stage: the scene list, the stages, scene geometry, the cast on the stage and its animations; each scene's soundscape and cues (from 23 November); the Stagecraft module |
| **SF2E Combat / Encounter Map** | Every top-down scene: its map, walls, light, foes, hazards and notes |
| **Book** (new) | The words: the GM Book page for each scene, made from `DEPTH.md` and the scene's card: Open, Play and Land, its checks and chips, its handouts and objectives; readability and good writing in every line Ingram reads at the table, aloud or to herself, by the read-aloud pass (`READ-ALOUD.md`), for every scene now and to come (24 November) |
| **QA** (new) | The proof: it plays each built scene in the playtest rig and reads its page against `DEPTH.md` with fresh eyes. It reports, and never fixes |
| **Audio Technician** (new) | Every sound itself: found (its licence checked, credited in `CREDITS.md`) or made (synthesis, sampling, editing), and processed through the audio pipeline into the library; the audio tools (`tools/audio-pipeline/`, `tools/audio-sketches/`). The Stagecraft and Scene Agent still chooses each scene's soundscape and cues, working with the Audio Technician Agent on every scene with ambience or music (24 November), and asks it for any sound the library lacks |
| **Quartermaster** (new) | Everything the six can own and get (`QUARTERMASTER.md`): the budget for six by level and the ledger that keeps them on it; the stipend; promotion; what each scene holds to find and take, listed for the Rules Agent's mechanics pass; the stores' items, from sf2e's compendium in Kurose's words; the shops' stock; the players' requests for gear made for them (D149); and the Foundry pieces for giving items and paying credits. It proposes the story of it, and the Plot Agent writes it |
| **Video Director** (new) | The opening titles, made new (bi-aw6, D165): the cut, the type, the motion and the render, to "Heroes". Its pictures come from the Midjourney Agent, its sound from the Audio Technician Agent, and any hint at a secret goes past the Plot Agent first. It is not on the line: "a special agent who isn't needed most of the time" (24 November) |
| **CSS / Style** (new) | The interface's look (C132, bi-lfb.16): Foundry's own interface, the pause overlay and sf2e's sheets, restyled from the module's own stylesheet in military olive and tan and panelled like the lower UI; the sheets' new band, by a render hook, never a fork of sf2e's templates; where the lower UI sits, clear of the chat popups. Directorate wording goes past the Plot Agent, kanji only when verified (26 November) |

Each agent owns its files. An agent who needs something in another's files asks the owner.

## Who judges what (24 November)

Ingram asked whether every agent is used on every scene, and whether each knows its domain: the Plot Agent's is "good
story", the Book Agent's "readability and good writing" (24 November). So each kind of judgement has one owner, and
every scene meets all of them on the line below.

- **The story** is the Plot Agent's: whether the scene is a good story and hangs together; why each person acts; what
  the players can see, change and sway; the holes. It writes `DEPTH.md` in plain words, but it is not the judge of
  the prose.
- **The words** are the Book Agent's: whether every line Ingram reads at the table, aloud or to herself, is readable
  and well written (`READ-ALOUD.md`'s two lodestones, and the checklist's first question, plain words).
- **The rules and the numbers** are the Paizo Rules and Mechanics Agent's: the card, every DC, level, threat and
  reward, every named mechanic, and the machines.
- **The place, the picture, the sheets, the stage, the sound and the grid** are the Map, Midjourney, NPC, Stagecraft
  and Scene, Audio Technician and Combat / Encounter Map Agents'.
- **The proof** is QA's: all of it again, with fresh eyes, in the playtest rig.

**Crossing a border.** A change made in one domain that reaches into another goes past that domain's owner before it
is made, and nobody decides another's domain alone. A rewrite for the ear that could change what a line means goes
past the Plot Agent; one that touches a line stating a rule or a number goes past the Rules Agent too (in C94 the
players' page's machine rule went past the Plot Agent only: bi-a67.37). A story change that adds or alters a check, a
fight or a reward goes back to the Rules Agent. A rules change that alters what a person does, or what the players
learn, goes past the Plot Agent.

**Research first** (25 November). A person is researched before anything is made of them. Before anyone builds a
statblock for a person, rules on their numbers, writes their lines or describes them to Ingram, they read that
person's story. First `node tools/plot.mjs brief <id>` (the card, the voice, the secrets, the decisions). Then the
sections of `DEPTH.md` it lists, their history above all. The working file says what was read. One scene's gallery
entry is one face of a person, never the person. Ingram: "If you had read Evangelines actual history before doing the
stat block you'd know she was a spy. That's clearly an obvious failure of research and a big one." Her statblock was
asked for to fill the card's "still missing" box, "for how she's actually met here, from Paizo's galleries first". So
the NPC Agent built a prop for one scene, the Rules Agent ruled from that scene, and the Boss described her to Ingram
without reading her history: 66 lines, one command away.

**People are written from their own story** (25 November). There is no template for a person. Each is written as
their story makes them, with depth that matches their importance. Most people are ordinary, many are honest, some hide
things, and a face in the crowd stays a face. Nobody is denied an inner life: anybody can lie, keep quiet, or want
something the plot doesn't. Ingram: "Can we not just assume that characters have internal motivations, things they
don't want to speak about or things that they are covering up?" But nobody is handed a secret, a tell or a want to
fill a box. "Every speaker wants something, hides something and has a tell" was the same mistake in reverse, and she
said so: "you turn one error into a ripple that implements the opposite error across the scene". "Never lies" is not
written as a trait. What a person is honest about is said plainly: Evangeline tells the players the truth that the few
mitflits in the city are treated like vermin. Mr. Ibuki's Fey curse, her own idea (C83), is the one literal case.

**Build for the use, from the whole story** (25 November, squared with her rule of 23 November). Her rule stands. An
NPC starts in Paizo's NPC gallery, reworded for Kurose, "and only create something from scratch if nothing is there
that would be suitable". Its shape follows how the person is actually met: "the current use case is more important
than the overall importance to the plot". But its level and its numbers come from who the person is, in their whole
story, and "the more important a character is the more effort should go into it": "Manako needs a rich statblock and
very high level, but a social orientated one" (23 November). Evangeline's sheet was right to be for talk, and wrong
in everything her story decides. It was a stock level 6 with no Deception, for one of the most dangerous people in the
Book. A major person gets a short "who they are" from the Plot Agent before any statblock is made.

**The Plot Agent signs off every person.** No statblock, ruling or description of a person reaches Ingram until the
Plot Agent, who owns their story, has read it against their whole story and said so in the working file. At stage 6
QA reads each person in the scene against their story as well. The Boss reads a person's history before reporting
them, and checks the substance, not only the tests. A check proves form, never that a person is right: Evangeline's
first sheet passed every check there was.

**A correction fixes the mistake where it is** (25 November, D78 as changed). A note of hers about one thing is
understood and applied wherever the same mistake actually is. Every place it occurs is found and fixed, and she is
told where. It is never turned into a blanket rule, a required field or a check without asking her. Her ideas are
still developed further than she suggested.

**A failing of production goes back to the first scene** (25 November). When a major failing is found in how scenes
are made, the work stops and the process is fixed. Then every scene already made, from the first, is scanned for the
same blunder and corrected, before any new scene goes down the line. Ingram: "Understand that each time we find a
major failing of production we'll be forced to shut everything down and start again or at the very minimal we'll
need to scan all previous scenes for the same blunders and correct them." She reads Book One only once it is written
in depth: "I can't judge the book for it's quality without it having a lot of written material and depth. So
therefore we need to get the scene generation process perfect".

## The line, for one scene

0. **Opened** (Boss). The scene's working file is made by `node tools/line.mjs open <section id> "<Scene N · Title>"`,
   with this checklist at its head, and the scene's card on the board is claimed and marked stage 1.
1. **Narrative pass** (Plot). PROTOCOL section 15, steps 1 and 2: gather, read, judge, with the checklist's questions on
   the story and the hunt for holes (Plot holes, and the writing, below). Out: numbered findings with their
   directions; small things decided and fixed, and listed for Ingram; any new or moved place asked of the Map Agent; questions for Ingram sent
   to the Boss.
2. **Mechanics pass** (Paizo Rules and Mechanics). Section 15, step 3, written into the working file: the mechanics
   card and the gallery entries it needs, with the numbers for six, and the Place piece's exploration lines wherever the
   scene keys rooms. Out: statblocks asked of the NPC Agent; a top-down map asked of the Combat Map Agent wherever the
   card has a fight on the grid (D146); a room plan, wherever it keys rooms (`design/stagecraft/rooms.md`).
3. **Edition** (Plot). Section 15, step 4: the story's changes and the card go into `DEPTH.md` by script, and the check
   passes.
4. **What the scene needs**, side by side. Its place (Map). Its picture, upscaled and then measured by scene geometry
   (Midjourney, then Stagecraft and Scene). A stage picture never paints a person who will stand on the stage as a card
   (Ingram, 23 November): the people are cards, the picture is the place. Its statblocks and tokens (NPC), each built from the person's whole story, never from one scene's entry (Build for the use, from the whole story). Its top-down
   map (Combat Map). Its room plan (Stagecraft and Scene), wherever the scene keys rooms. Its sound: the soundscape and its cues (Stagecraft and Scene), worked out with the Audio
   Technician for every scene with ambience or music ("scenes with background ambience and music will need to work
   with the audio technician too", 24 November), which also makes or finds any sound the library lacks. For now a
   sound to be found is flagged on the Audio Technician's wanted list, not fetched ("You only need to flag sounds
   you'd like for now", 24 November), and the GM says it at the table until it comes. Every person's pictures (token, stage card, sheet) ship under a
   neutral id, never a name: a name lives only in the actor, the registry and GM data, because a file's path reaches
   every player's browser (H11, 23 November).
5. **Built** (Book, with Stagecraft and Scene). The GM Book page, with its `## Rooms` wherever the scene keys rooms;
   the stage and its cast, every card with some life
   (her standing order: "give plenty of life to the scenes", 23 November); its soundscape bound; the handouts and
   objectives; the way in and the way out. All of it in the playtest rig first. Every line she will read at the table,
   aloud or to herself, passes the Book Agent's pass for readability and good writing (`READ-ALOUD.md`) before
   go-live. The pass is a reading, by ear; `node tools/book/aloud.mjs --lines` lists every spoken line for it.
6. **Proved** (QA). The scene is played in the rig: a success, a failure, a refusal and a split party. A fight is
   played on the grid, won and lost, the loss ending in its way out that is not death. A scene with rooms is played
   in rooms mode: a round with a split party, a floor unfolded by the stair, a Searcher's secret find revealed, and
   rooms mode in and out. The cards move and the sound plays. Its page is read against `DEPTH.md` and its card, and read again for holes and weak writing, with fresh
   eyes. Each person in it is read against their whole story (`plot.mjs brief <id>` and the sections it lists):
   written as that story makes them, never as a function, and never handed a secret to fill a box. Every finding goes to its owner, who fixes it, and QA checks it again.
7. **Live** (Boss). The scene is deployed, the server's files are checked, and the world is opened with the Boss's GM
   login so that the scene is seen there: its page, its stage, its people, its sound and its handouts. The in-depth
   description is written in the working file, thinned (D183): it points to the scene in `DEPTH.md` and keeps only
   what `DEPTH.md` does not hold, chiefly what each stage changed and why. The scene is sealed (D153), its table shows every stage done (the
   line's check holds it to the seal), a commit is made, and its card on the board is closed. Then Ingram gets the
   scene's report: how the scene improved (what it was before the line, what it is now, what each stage changed and
   why, and what is still open), and the next scene waits for her word: "you report back to me at the end and tell
   me how the scene improved and then I tell you to move to the next scene" (24 November).

After the last scene of an episode, the reaction pass (PROTOCOL section 12) runs before the next episode starts. After
the last scene of a level, the level is read against the checklist's Across a level. Only the six's gear is counted,
by `plot.mjs level`, against GM Core's treasure.

## How the scenes flow

- **In play order.** The Induction (E0); then Episode One, the cold open and Scenes 1 to 11; then Episode Two, Scenes 1
  to 10; then the reaction pass; then Episodes Three and Four.
- **One scene at a time** (her words: "ideally we would only work a single scene at a time giving each scene lots of
  attention and love", 22 November; "A small next step, a single scene", 23 November). A scene goes through every
  stage, to the live server, and the next is opened only at her word, after the scene's report (stage 7); within a
  stage, the agents it names may work on it side by side. Until 24 November this file let the next scene start while the one before was further down, and Scenes 3 and
  4 of Episode One had their narrative passes on the same day: Scene 4 is held at stage 2 until Scene 3 is live and she says to move on, and
  its pass is read again for ripples when it moves on. The board chains each scene's card to the one before it, so
  `bd ready` shows only the next.
- **What the line needs before it gets there** (24 November). The first fight, the storm drain in Episode One's
  Scene 11, needs Ingram's list of top-down battle maps (bi-a67.35); it is the Combat / Encounter Map Agent's first
  scene on the line, and QA's first fight on the grid. Episode Two's Scenes 4 to 8 use the machines, which wait on
  `FRAME-SCALE.md` being settled with her and on someone to build them into Foundry (bi-a67.36, and New agents).
- **Paced by Ingram's usage, at any hour.** "You may work whenever you like" (22 November), nights included. But
  slowly: "work slower and less intensely" (23 November), after the line hit her five-hour limit twice in a night.
  So at most two agents are busy at once, besides the Boss. The Boss sets each agent's effort for each piece of work
  it hands out (25 November, C115): "if you think a task is big or even huge them set the effort of that agent to
  max", and a smaller one lower, by judgement, "to preserve usage"; "When you assign work you can put more thought
  into changing the effort than I can". The Boss reads her plan's limits before every hand-over,
  and holds heavy work when the five-hour or the weekly window runs high, so that no session is cut off mid-task. The
  team may use the whole week ("Use it all", 23 November): nothing is kept back for her other projects. But near the
  top of either window, no heavy job starts that the rest of the window could not finish; it waits for the reset (the
  week resets on Friday at 02:00 UTC). Work that waits is not lost: there are many weeks before play.
- **Time to get it right.** The adventure starts no earlier than the end of January 2027 ("we have lots of time and
  many weeks of usage to get this perfect"), with Session 0, the Induction, before it. The Induction and Episodes One
  and Two come first, then the line goes on through Book One. The more is ready before play, the less she has to
  write and set up during it: that pressure burned her out before. So the later Books' arcs are planned too, as far as
  DEPTH.md's rule for them allows (D95).

## Talking to Ingram

- **One voice.** Questions for her go to the Boss, with the context PROTOCOL section 9 asks for. The Boss asks her a
  few at a time, each with its brief.
- **She may talk to any agent.** That agent files her words as usual (the rants archive, and a C record) and tells the
  Boss what she decided.
- **Plot is told from the ground up** (her words to the Plot Agent, 22 November). She knows Episodes One and Two well;
  the rest of the plot is likely new to her. So every plot decision, change or ripple put to her says where it sits in
  the campaign, who each person in it is and what they want, what was true before and what changes, where it ripples,
  and what the players can see, change and sway. The Boss passes that context through whole, never trimmed. Status
  reports stay short.
- **Her reading** (D153). She reads every scene and checks every image before it is run at the table. Nothing waits for
  that. When she finds something, by a mark in the reader or a word to anyone, the scene goes back on the line at the
  stage that owns the problem.
- **Where she sees it.** The board has a card for each scene, with its stage on it. When a scene is done, the Boss
  sends her its report, how it improved (stage 7), and opens the next scene only when she says to move on.

## Between agents

- **A hand-over** is a message to the Boss, for the next owner: the Boss sends it on, with its effort, when a slot
  is free, so that no more than two agents are busy at once (25 November). An instruction of hers meant for another
  agent goes the same way. Its first line says which scene, and what is wanted. The same
  hand-over is written in the scene's working file (who, what, when), so that nothing lives only in a message.
- **When your stage is done,** tell the Boss in one line. **When you are blocked,** tell the Boss at once, with what
  would unblock you.
- **One writer for each file.** The ledger's C and D numbers are claimed by message before they are written.
- **Rules questions** go to the Paizo Rules and Mechanics Agent, and its answer names its source.
- **A change to DEPTH.md reaches its copies** (D183). The check's ripple warning lists the copies that name the
  people and things in what changed. Whoever changed DEPTH.md mends the copies in their own files, and sends the
  Boss the rest of the list (`node tools/plot.mjs ripple`). The Boss sends each copy to its owner, Book pages to the
  Book Agent and NPC sheets to the NPC Agent, with the effort for the job. Since D187 the list runs from the arrow's
  marker, the commit at which the copies were last read, so it stays until they have been; then the Boss moves the
  marker (`node tools/plot.mjs ripple --mark`). The list works by names, so a fact copied without one is missed:
  reading still decides.

## The playtest rig

The rig is one Foundry world on port 30100, with one Gamemaster seat, so it has one holder at a time.

- **The Boss hands it out.** The holder tells the Boss when it takes the rig and when it lets it go.
- **QA comes first.** From the moment QA is handed a scene until it reports, the rig is QA's: it may stop Foundry,
  restore the clean "provisioned" world, build and play. Builders iterate in the local Foundry (port 30000) where they
  can, and use the rig only between QA's runs.
- **Never stop a Foundry another agent is using** without asking that agent first.

## Plot holes, and the writing (C71, D157)

Ingram asked for the prose and the narrative to be QA'd as the work goes, "and work together on the solution" (23
November).

- **Every scene is asked whether it is a good story and good writing.** The story in its narrative pass, by the
  questions in `PAIZO-CONTENT-COMPLETE.md` (The writing, 2 to 7, and the hunt for holes); the words in the Book
  Agent's pass (the first question, plain words, and `READ-ALOUD.md`); and both again, with fresh eyes, when QA
  proves it (Who judges what, above).
- **Awkward questions are part of the job.** Every agent who reads a scene asks what does not add up. Why would they
  do that? How could they know that? Where did that come from? What stops the obvious way round it? What happens if
  the players simply ask? Whoever finds a possible hole writes it under Holes in the scene's working file, and tells
  the Plot Agent and the Boss.
- **A small hole: fix it, and say so.** A missing reason, a name or a time that does not fit, a line that contradicts
  another: the file's owner fixes it, and Ingram is told in the scene's report what was found and what changed.
- **A big hole: bring it to her.** A hole that touches what a person is or wants, when a secret comes out, one of her
  decisions, or what the players can find out, is brought to her by the Boss, told from the ground up with the ways
  to mend it, and solved together.
- **Read aloud (24 November).** Every line Ingram reads or says to the table passes the Book Agent's read-aloud pass
  before it goes live, by her two lodestones: good science-fiction and fantasy prose, and the speechwriter's ear
  (`READ-ALOUD.md`). A rewrite that keeps the meaning is not a blocker, even in a sealed scene: "just make a decision
  and move on". The Book Agent and the Plot Agent decide it between them, with the Rules Agent wherever the line
  states a rule or a number; the Plot Agent mirrors it into `DEPTH.md`, and the Boss re-validates any sealed section
  whose words change (`validate <section> --note C..`, as in C94).

## Keeping the house in order (D187)

Ingram, 25 November: "we need a process that keeps an eye on this sort of problem creeping in again in future"
(C123). The research behind it is `research/ORGANISATION.md`.

- **After each episode goes live, the watch** (the QA Agent). `node tools/plot.mjs watch` makes a packet of ten
  facts with every copy of them, three planted faults among them. A cheap model (a Haiku subagent) reads it and lists
  what disagrees; `watch --score` and `watch --record` put the count of real drifts on `ledger/STATE.md`, so that it
  can be seen to fall. Each real drift goes to its owner through the Boss.
- **Before each sweep, planted faults** (the QA Agent). `plot.mjs plant` puts three to five known faults in a scratch
  copy, never in the real files; the sweep reads that copy too, and `plant --score` says how many it caught.
- **At each review of the process** (the Boss, with the QA Agent). `plot.mjs warnings` names any kind of warning that
  never leads to a fix, to be mended or dropped. A rule nobody used since the last review goes to its document's
  appendix, word for word.
- **Any cause that grows** goes to her through the Boss, told from the ground up, before it becomes a sweep's worth.

## Done (D153)

A scene is done when stage 7 is over: it is on the live server, the Boss has seen it there, and it is sealed and
committed. Until play begins, a done scene may still change. Once play has begun, only the scenes the players have not
reached are changed.

**The line's check** (24 November). `tools/line.mjs`, in this folder, with its tests in `npm test`, holds each
working file to its record: a sealed scene shows stage 7 done and a scene showing it is sealed; a stage called done
has its section written; the stages are done in order; and only one scene is worked at a time, the rest held. On 24
November it found all four finished scenes still showing stages "waiting" that were long done. `node tools/line.mjs
--board` shows where every scene stands beside its card, and what is still open for it. Since 25 November (D183)
every file in `scenes/` is read: one whose table cannot be read fails the check, by name, unless it says on a line of
its own that it is **Not on the line.**, as a record does (`scenes/B1-kamo-ya.md`, `scenes/beetle-races.md`).

A scene that is live stays live while it is being fixed. Taking it off the build ("rig only" again) makes the world
sync retire it into "Old plot (retired)" in Ingram's world, and bring it back later as a duplicate. So the fix is made
on the live scene, unless it would show players something wrong, and only the Boss takes a live scene off.

## The live server and the modules

- Every change reaches the server by itself within about a minute (the auto-sync). The Boss pauses it while a change
  must not go out half-built (`npm run autosync -- pause`), and resumes it after.
- The Boss looks at the live world with its own GM login (D155): Ingram's user "The Watcher", an Assistant GM with no
  password (C131), reached through a tunnel over the deploy's own SSH key, because nginx's password stands in front of
  the site (`preview_start` "live-foundry", then join as The Watcher; stop it after). By her word it may be in the
  world while she is, and may watch a whole session (D190). Foundry gives the module's GM-only work (the world sync,
  the players' picks, check results, the fight clocks) to one connected GM, the higher role first, so while she is in
  the world it stays in her browser, and what reaches every screen sounds once (bi-lfb.15). Alone, the Watcher does
  that work itself. `npm run deploy:probe` says first who is connected.
- Both modules, Blank Inheritance and Stagecraft, are the Boss's to keep healthy. Their tests pass before any scene
  reaches stage 7 (`npm test`, and `npm run test:stagecraft`), and a failing test stops the line until it is fixed.

## The old plot (D154)

Everything of the old plot on the live server leaves it now, and nothing is deleted.

- **On the live server.** The world sync deletes any document that the build no longer has, so the old plot cannot
  simply be dropped from the build. Its documents are first moved into world folders named "Old plot (retired)" and
  released from the sync. Only then do the old pages, scenes, stages, people, places, objectives and handouts leave
  the build. It is all done in the playtest rig first.
- **In the repo.** Old material moves into a quarantine folder, outside everything that is built or read by default,
  and it stays in git's history. Plot 2.0's rule stands: old material is a possible pathogen (PROTOCOL section 2).
  After the retirement, the GM Book's own folder (`canon/book/`) holds only 2.0 pages, and the rest of the old canon
  is quarantined.
- **First, what every agent reads.** The project's instructions file, the memory index, the session-start messages and
  the slash commands are rewritten for 2.0 before anything else, because every agent reads them at the start of every
  session.

## Commits (D155)

The Boss commits on this machine after each finished scene and after each larger step, and never pushes. The other
agents do not commit.

## New agents

- **Book Agent** and **QA Agent**, above, started by Ingram from the Boss's proposals.
- **Audio Technician Agent**, above, started by the Boss at Ingram's word on 24 November (Opus 5.5, medium effort;
  "Agent" added to its title at her word, like every other), with the Kamo-ya quack song as the example of its work.
  Its first task: to say which libraries and tools it would like.
- **Video Director Agent**, above, started by the Boss at Ingram's word on 24 November (Opus 5.5, medium effort), free to
  install the libraries and fonts it needs, with "plenty of artistic freedom" for its first pass.
- **Quartermaster Agent**, above, started by the Boss on 25 November, when Ingram chose "New session" for it. She had
  written: "We ALSO need to have someone (an agent) be in charge of making sure that scenes can contain items which the
  players can take... We've almost certainly overlooked this", and asked for a stipend. Its first task, an audit and a
  plan, is `QUARTERMASTER.md`.
- **CSS / Style Agent**, above, started by the Boss on 26 November, when Ingram chose "New session" for her restyle of
  Foundry and the SF2E sheets (C132). Its first task, a plan and a look previewed in the local Foundry only, she saw and
  took on with it directly.
- No Machines Agent: the Paizo Rules and Mechanics Agent builds the machines into Foundry as well as ruling on them
  (bi-a67.36), at Ingram's word on 26 November ("Give it to the Rules Agent"). Episode Two's Scenes 4 to 8 wait on them.
