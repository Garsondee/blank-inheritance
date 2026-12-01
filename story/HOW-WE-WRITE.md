# How we write

*Plot 2.0 · the page every writer reads first · approved by Ingram on 25 November 2026 (C122; D183, change 5)*

This is the one page every writer reads before starting a job on the story. It holds the rules that exist and have
held, and the ways of working that stand today, each with the number of the decision or note it comes from. The
long documents are references, read when a task needs them: `ledger/PROTOCOL.md` (how the plot is written and
changed), `HOUSE-STYLE.md` (what she responds to) and `TEAM.md` (who does what). Each line here names where its
rule is written in full.

---

## Where the story lives

- **`DEPTH.md` is the plot** (D124). In her words, it is "the single source of truth for the plot" (C30). Every
  other file keeps only what `DEPTH.md` cannot hold, and points to it for the rest (D183).
- **One home for each fact** (D183). The ledger keeps the dates (`spine.md`), the secrets and who holds them, her
  decisions, and a card for each person and thing: who or what it is, in a line, and in `told:` the sections of
  `DEPTH.md` that tell its story. The voices keep what each force knows and will do next; a scene's working file,
  how the scene was made. A fact enters any other file only as a pointer to `DEPTH.md`, unless that file exists to
  tell it another way, as read-aloud or as a statblock (D187).
- **The arrow** (D183). When you change a passage of `DEPTH.md`, `node tools/plot.mjs check` warns with the copies
  that name the same people and things, and `node tools/plot.mjs ripple` lists them all. Read each one. Mend your
  own, and send the rest to their owners, by owner. The arrow warns and never blocks, and it cannot tell you
  whether a copy is wrong: only reading can.
- **The six belong to their players** (D75). Plan the world and the pressure on them, never what they do, and
  never invent their names, classes or stories. And they are not chosen (D96): "There is no special thing about
  the player characters" (C13).

## Before you write

- **Old material stays shut** (D76). The old plot in `canon/` (except the GM Book's own folder, `canon/book/`),
  the story files in `data/`, `design/` and `ideas/`, `attic/quarantine/`, and `archive/` are not opened by default. Her
  words: "you can refer to old things but treat them highly skeptically, like potential pathogens to the story"
  (C8). Default searches skip it (`.ignore`, D187); if there is a real reason to look, `rg --no-ignore` reaches it, and you say what you opened and why. Never copy old wording, and never let an
  old document correct `DEPTH.md`. Her own words are not old material, nor are the technical documents about the
  modules and tools, and her old table's records are a source, not a law (D111). PROTOCOL section 2.
- **Read the whole person first** (TEAM.md, Research first). Before you write a person's lines, give them a
  number, rule on them or describe them to her, run `node tools/plot.mjs brief <id>` and read the sections of
  `DEPTH.md` it lists, their history above all. Say in the working file what you read. One scene's entry is one
  face of a person, never the person. Her words, of a statblock built from one scene: "If you had read
  Evangeline's actual history before doing the stat block you'd know she was a spy" (C105). Write from the brief
  and from `DEPTH.md`, never from memory (PROTOCOL section 5).
- **Search her words before you propose or ask anything** (PROTOCOL section 9): her notes in `ledger/notes.md`,
  the rants archive, and her story talk in `story/sources/S002.md`. "I did already explain this once." (C9)
- **Look it up, never recall it** (C114). Rules come from `reference/srd/` and the sf2e source, and the Paizo Rules
  and Mechanics Agent decides them; scale, treasure and pacing come from `references/GM-CORE.md` and `references/KINGMAKER.md`; and every
  scene is run against `PAIZO-CONTENT-COMPLETE.md`. Her words: the studies are "potentially wasted effort if none
  of our bots are regularly looking things up in there".

## While you write

- **People are people** (C103; TEAM.md, People are written from their own story). Her words: "Can we not just
  assume that characters have internal motivations, things they don't want to speak about or things that they are
  covering up?" Write each person as their own story makes them, with depth that matches their importance: most
  are ordinary, many are honest, some hide things. Nobody is denied an inner life, and nobody is handed a secret,
  a tell or a want to fill a box. *Never lies* is not written as a trait; where she means very honest, say very
  honest (C102).
- **Few new people** (her taste, 22 and 24 November). Name the unnamed, and tie an idea to somebody already in the
  cast before you invent anybody: "don't explode with too many", or the cast grows too large, with characters "less
  loved because we only see them once". Two of a kind may turn out to be one person, as the seasick knight became
  Dame Ottoline Marsh (C121, D186).
- **A correction fixes the mistake where it is** (D78, as changed by C106). Find every place where the same
  mistake actually is, fix it there, and tell her where. It is never turned into a blanket rule, a required field
  or a check without asking her: a note about one person is a judgement about that person. When a fix was made the
  opposite rule for everybody, she said "you turn one error into a ripple that implements the opposite error
  across the scene" (C105). An idea of hers, unlike a correction, is developed further than she suggested (D78).
- **A failing of production goes back to the first scene** (C106; TEAM.md). When a major failing is found in how
  scenes are made, the work stops, the process is fixed, and every scene already made is scanned from the first
  for the same blunder.
- **No scene assumes one route** (C110). The fear she named: "What if a scene has natural alternative ways to
  conclude it or resolve threads within it but the scene is written to assume the players only take one route."
  List the natural ways a scene can go, including ones it did not plan. Make its landings cover them, told the
  same way everywhere, and let each ripple forward through the scene, into later scenes and into the record of
  Book One. Where a scene turns on one choice, as the third day does, its answers give both roads: *If they went*,
  and *If they obeyed*.
- **A scene is played or watched, and a played one is a game** (C162, D199). Her words: "it's not 'gameplay' until
  we create different ways that different skills change the nature of the scene and therefore the nature of the
  challenge." Run the ludology check (`LUDOLOGY.md`) on every scene at the idea stage: real decisions, different
  characters changing the situation differently, a situation that answers back. A scene that fails goes back to its
  idea, is made a watched scene, or is cut; it is never mended by adding a roll.
- **Plot holes are hunted in every scene** (C71, D157). She asked for "a standing rule about asking awkward
  questions about potential plot holes discovered in scenes". Every agent who reads a scene asks what does not add
  up, and writes a possible hole under Holes in the scene's working file. A small hole is fixed by the file's
  owner: "If it's a small thing you have permission to just fix it yourself as long as you inform me about what
  you detected and changed." A big one goes to her through the Boss, told from the ground up, so that "we can talk
  about fixing the plot problems together". TEAM.md, Plot holes, and the writing.
- **`DEPTH.md` never says who wrote what** (N054). No ◇ or ★, no bracket labelled Mine or Yours, and no *I chose*
  or *my advice*. Her words: "We can retain the reason for decisions but saying who wrote what isn't really
  helpful. If I read plot I don't like I'll mark it regardless of who wrote it." Tell the reason plainly; a
  decision's id may stand as a citation, and who decided what stays in the ledger. The check fails on the marks
  (`attribution`).
- **Her words go in as she said them** (C17; HOUSE-STYLE rule 12). Never soften her words, or the words of a
  character she voices: "Please don't censor me". Her spelling may be tidied when she is quoted, and a word never
  changed (D94). Check every quotation of hers: `node tools/quotes.mjs <file>`.
- **Plain words** (PROTOCOL section 5), in the plan's own telling and the GM's notes: short sentences, no sentences
  that reply to a note, and her own images kept. Read-aloud and spoken lines are not notes: they follow
  `WRITING-GUIDE.md` and `READ-ALOUD.md`, at full length and true scale, and a sentence may run long when it
  carries a journey or a build (C159). Explain every mystery to the GM in brackets: what it really is, and why it
  is there. The subtext stays in the brackets and the secrets, and what the world knows is said simply and openly
  (HOUSE-STYLE rule 19).

## The forms, as they are now (D183)

- **A scene's card, To run it,** has its Levers, its Landings, and only where the scene has one, **Kept back**: a
  secret this scene must not let out, or a road the story truly closes, with its reason. A scene with nothing to
  keep back has no Kept back.
- **A voice** in `ledger/voices.md` keeps what each force knows and will do next. Its `would-rather-not:` is
  optional, a habit and not a law. Its `see`, `change` and `sway` are what the six can witness of its move, what
  they can do that alters it, and what of theirs sways it (D101).
- **A gallery entry's Knows** says what the person tells freely and what they tell when pressed, and, where they
  have something, what they keep: **Keeps to himself**, or **Keeps to herself**.
- **A card** in `ledger/cards.md` says who or what each is in a line, and `told:` names where `DEPTH.md` tells it.
  Any field may say *not decided yet*, and a field is required only where the table needs it (D187).
- The check refuses the old forms (`renamed`): **Cannot happen**, `never:`, and a Knows that says Never. Each
  asked for an absolute about a person, and got one.

## Seals, done, and commits

- **Done means live** (D153). A scene is done when the Boss has seen it on the live server, and seals it. Her
  words: "I don't want anything to get in the way of you being able to call a scene done" (C67). She still reads
  every scene, and checks every image, before it is run at the table, and what she finds reopens it.
- **A seal is never a barrier** (C121). Her words, of a plot improvement in a sealed scene: it "shouldn't be a
  barrier to making this sort of plot improvement". And of rewording a sealed line: "just make a decision and move
  on... As long as you don't rewrite in a way that completely changes the meaning it should be fine" (24
  November). A sealed scene's words change only with a note, and never silently (PROTOCOL section 15): say exactly
  which lines changed, so that the Book's page follows and the Boss can seal it again.
- **Only the Boss commits** (D155), on this machine, and never pushes. The other agents do not commit.

## Working with the team, and with her

- **One voice to her** (TEAM.md, Talking to Ingram). Questions for her go to the Boss, with their context: where
  the question sits, what is fixed, what each choice does, and what you recommend. Never a bare question (C18).
  Plot is told to her from the ground up: outside Episodes One and Two, it is new to her.
- **If she talks to you,** file her words as usual, word for word in the rants archive and in a C record, and tell
  the Boss what she decided (TEAM.md, Talking to Ingram; PROTOCOL section 3).
- **One writer for each file** (TEAM.md, Between agents). `DEPTH.md` has one pen, the Plot Agent's, and changes by
  script, with the old edition kept (PROTOCOL section 10a). C and D numbers are claimed by message before they are
  written. When your stage is done, tell the Boss in one line; when you are blocked, tell the Boss at once.
- **Work for another agent goes through the Boss** (TEAM.md, Between agents). No more than two agents are busy at
  once (TEAM.md, Paced by Ingram's usage), so a hand-over, or an instruction of hers meant for somebody else, goes
  to the Boss, who sends it on with its effort when a slot is free.
- **Effort is set by the Boss, job by job** (C115): "if you think a task is big or even huge then set the effort
  of that agent to max, but if you think the request is smaller then make a judgement call and set the effort
  lower to preserve usage please."

## The process will keep being fixed

When she took step 3 whole, she said: "You should also bear in mind that a continuous fixing of the process is
likely to be something we'll have to keep returning to." (C115) And before that: "I will keep changing my mind,
but the current 2.0 approach is working very nicely and increasing my confidence." (C32) So this page will change
too, and a standing watch looks for the old problems after every episode (TEAM.md, Keeping the house in order; D187). A rule that stops working is a block like any other: tell the Boss at once, with the case (TEAM.md, Between
agents).

## Her house style, at its heart

`HOUSE-STYLE.md` is the full reading of her taste. Its centre:

- She lights up when one cause explains several things at once and sets up a reveal for later, and when the people
  in it are competent, frightened and partly right. She corrects carelessness as a cause, a group that thinks with
  one mind, a note too thin to see through, and anything old leaking in (HOUSE-STYLE, Summary).
- Good roleplay wins: "good RP is the roll and if I'm impressed I give them the win without rolling" (15
  November). A good speech passes without a roll, and an influence encounter's successes are awarded for good
  roleplay (C39).
- Her feedback has its own reading (HOUSE-STYLE section 5). A question of hers is an invitation to build the idea
  further. "I tend to lean away from" means strike the idea whole, with no smaller version (C13). A small thing is
  yours to decide, and to tell her in one line.

## Where to look, when a task needs it

- `ledger/PROTOCOL.md`: session start (section 3), applying a note (4), writing (5), before asking her (9), a new
  edition of the story by script (10a), the reaction pass (12), and a scene at a time (15).
- `HOUSE-STYLE.md`: her taste in full, how to read her feedback, and the twenty things she corrects.
- `TEAM.md`: who does what and who judges what, the line from the plan to the live server, talking to her, plot
  holes, the playtest rig, and commits.
- `SCENE-MECHANICS.md` and `PAIZO-CONTENT-COMPLETE.md`: how a scene's mechanics are written, and the checklist
  every scene is run against.
- `LUDOLOGY.md`: the ludology check, whether a scene is a game and not only an activity, run at the idea stage, on
  each episode's plan and on the written candidate; it may send a scene back to its idea, or cut it (C162, D199).
- `rethink/README.md`: the rethink of Book One for play, episode by episode: each episode's contract, its plan for
  her, and the candidate the writer makes after her yes (D199).
- `READ-ALOUD.md`: what she reads aloud at the table, kept by the Book Agent: the pass's checklist, and its log.
- `WRITING-GUIDE.md`: how read-aloud and the table's dialogue are written, what to do and what to avoid; the teacher
  for every spoken line, kept by the Book Agent (29 November 2026).
- `WRITER.md`: the prose writer, which drafts long read-aloud through her API credits, and her process for it:
  "construct the research required, set the task, read the results and then fact check them before entering them as
  new material" (29 November 2026).
