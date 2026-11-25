# Step 3: how we work, so the mistakes don't creep back (a proposal)

*For Ingram, from the Boss Agent, 25 November 2026. Nothing here is done until you say yes to it, one change at a
time if you like (D78, as you changed it). The evidence is the QA Agent's, `reviews/step3-evidence.md` (a5bc42c2),
drawn from all three sweeps and the audit.*

**Her answer, 25 November: yes to all of it, as recommended,** the five changes and the tool fixes (C115, D183): "I
accept all your proposed recommendations entirely". And: "a continuous fixing of the process is likely to be
something we'll have to keep returning to."

## The one thing that matters

You asked for three steps: rewrite DEPTH.md, then fix "others that might be causing issues", then "your memory and
protocols in order to try and avoid these things creeping back in". This is the third.

The QA Agent counted every finding of the three sweeps and the audit, 246 of them, by what in our process let each
one happen. **Two in five were the same mistake: one fact told in two places, and the copies drifted apart.** It is
the only kind that grew. The third sweep found 47 of them in the documents around DEPTH.md, just after the second
sweep had found DEPTH.md itself nearly clean.

It was not bad writing and not bad research. Every safeguard we added since 16 November was another copy of the
plot: the table of facts, the cards' descriptions of each person, the voices' lines, the gallery's "Knows", the
descriptions written for you in each scene's working file, the status tables. And our tools carry a change in one
direction only. When the ledger changes, the check lists every part of DEPTH.md that leans on it. When DEPTH.md
changes, nothing is told. The fix rounds changed DEPTH.md, so the copies quietly went stale.

You asked on 16 November for "a more strict approach to work in future that keeps us from drifting accidentally",
and the plan you took then was "one home per fact". The table of facts was meant to be that home, and became one
more copy.

The rest of the evidence, briefly:
- **The rules that worked are short, and about process.** Never open old material. Read a person's whole brief
  first. Fix a correction where the mistake is. Never stamp a section nobody re-read. Each held.
- **The rules that broke are all about keeping two things in step.** The ledger and DEPTH.md; the table of facts and
  DEPTH.md; the voices and the episodes; the front page and the Book. No tool enforces any of them.
- **The forms that write people did real harm, though rarely.** The required "Cannot happen" and the voices'
  `never:` asked for absolutes, and got them. Since your corrections of 25 November, no new harm, but the forms
  are unchanged.
- **The reading is heavy.** A writer reads about 40,000 words of rules, memory and notes before reaching the story.
  Evangeline's whole brief, everything we know of her, is 5,422 words.

## What I propose

Five changes, most important first. For each: what it is, why, what it costs, and my recommendation.

### 1. Fewer copies, with the plot as the one home

**What.** DEPTH.md stays the one source of truth (D124). Everything else keeps only what DEPTH.md does not say,
and points to DEPTH.md for the rest.
- **The table of facts** (`ledger/facts.md`) was the rewrite's own method. Its value was in writing the rewrite from
  one set of numbers, and that is done. **Option A:** retire it to the archive now. **Option B:** keep it, but make
  each row a pointer to where the fact lives in DEPTH.md, with no value of its own.
- **The cards' descriptions** (`is:` in `ledger/cards.md`) shrink to what a brief needs to find a person: name,
  people, role, and where DEPTH.md tells them. Their facts stay in DEPTH.md's gallery. The cards' dates, ages and
  names stay, because the check already holds those to DEPTH.md.
- **The descriptions written for you** in each scene's working file point to the scene in DEPTH.md, and keep only
  what is not there (why a stage changed what it did).
- **The voices** keep what DEPTH.md cannot hold: what each force knows and will do next, between scenes. They lose
  any retelling of a scene.

**Why.** Each copy cut is a copy that cannot drift. It is your "one home per fact", done for real.

**Cost.** One careful pass by the Plot Agent over the ledger, about the size of the third sweep's fix rounds, and a
look at every working file. It changes no story.

**My recommendation:** yes, with Option A for the table of facts. A table that copies the plot is the problem we
are removing.

### 2. A change in DEPTH.md tells the copies that remain

**What.** When a passage of DEPTH.md changes, the plot check lists every ledger record, Book page and sheet that
names the same person or thing, so they are looked at. It would warn, not block. It is the arrow that is missing
today.

**Why.** Even after change 1, some copies remain: the live Book pages, the NPC sheets, the voices. The 47 drifts of
the third sweep were nearly all DEPTH.md moving while a copy stood still.

**Cost.** A new check, so it needs your yes (D78). The plot tools already know which passages each person appears
in (`plot.mjs brief` lists them), so it is modest tool work, with its tests.

**My recommendation:** yes.

### 3. Retire the stamps, and keep the seals

**What.** Two of our tools share one word.
- **The seal** (`validate`) is yours: a scene you have approved, whose words are locked. It stays exactly as it is.
- **The stamp** (`stamp`) records that a passage was re-read after a ledger record it leans on changed. When the
  record changes again, the passage shows as stale.

I propose retiring the stamp and its warnings.

**Why.** In the whole history, a stale stamp has led to two real fixes, in one edition. Against that, it has cost:
- your button presses, twice on 22 November;
- a batch of 78 that waited for your word;
- a true line dropped from Takamine's card, "because it would have made twenty scenes stale for nothing";
- sessions waiting on each other;
- 115 of today's 164 warnings, which are noise, so a real warning is one line lost in a long list.

And it watches the wrong side: it goes stale when the ledger moves, never when DEPTH.md moves, which is the drift
the sweeps found. Change 2 is the stamp facing the right way. What actually caught our mistakes was reading: the
sweeps, and the closing re-check.

**Cost.** Small: the command and its file go to the archive, and the check stops printing stale warnings.

**My recommendation:** yes, together with change 2. If you'd rather keep stamps, the 115 waiting today need a
choice: stamp them as "brought into line, not re-read", or leave them.

### 4. The forms that write people ask for what they are for

**What.** Three fields asked for an absolute about a person, and were filled with one:
- the scene card's required **"Cannot happen"**;
- the voices' **`never:`** ("what it would not do, whatever the plot would like");
- the gallery's **"Knows · Never"**.

Each becomes optional, and its prompt says what it is for:
- "Cannot happen" becomes **"Kept back"**: a secret this scene must not let out, or a road the story truly closes,
  with its reason. For example: "nobody learns why the stop is empty".
- `never:` becomes **`would rather not:`**, a habit and not a law.
- The gallery's "Never" becomes **"Keeps to himself"** (or herself).

**Why.** The harm was rare (seven findings), but it fell on people, which is what you mind most. The scene's
choices, the "If they obeyed" and "If they went", now carry what Cannot happen was reaching for, and do it better.

**Cost.** The Plot Agent rewords the forms in PROTOCOL.md and the ledger's headers. The existing lines are read once
and kept where they guard a secret.

**My recommendation:** yes.

### 5. Less to read, and rules that each do one thing

**What.** Today a writer reads, before the story:

| What | Words |
| --- | ---: |
| The standing rules (TEAM.md, PROTOCOL.md, HOUSE-STYLE.md and both CLAUDE.md files) | 22,223 |
| The memory index | 2,545 |
| The memory notes marked READ FIRST or READ BEFORE | 16,533 |
| Your taste files | 6,096 |

I propose:
- **One short "How we write" page,** about 2,500 words, for every writer. It holds the rules that held (old material,
  brief first, corrections where they are, plot holes hunted, no attribution, the two roads, your house style's
  heart) and points to the long documents. PROTOCOL.md and HOUSE-STYLE.md stay as references, read when a task needs
  them, not at every start.
- **Each memory note says one thing.** Three notes now say "read the whole person first". They become one. The
  protocol's summary in memory goes, since the protocol is the source.
- **The notes for one trade** (the map, the art, the geometry, the stagecraft audit) are read by that trade's agent
  only, as their titles already say. They stop being marked for everyone.
- **Seven house-style rules** that no sweep or audit has ever needed move to an appendix, kept word for word, not
  deleted.

**Why.** Your house style, your words and the story are what matter. A writer who reads 40,000 words of rules first
has less attention left for the person in front of them. In the QA Agent's words, "HOUSE-STYLE.md alone is longer
than Evangeline's whole brief."

**Cost.** My work, with the Plot and Book Agents for their own documents. No rule of yours is lost: every quote of
yours stays, word for word, in the reference documents.

**My recommendation:** yes. I'd show you the "How we write" page before anyone uses it.

## Three small fixes that need no story decision

These are tool faults, not new rules. I'll make them unless you say no.
- **The line check** (`line.mjs`) silently sets aside a scene's working file if its status table does not have
  exactly eight rows, and then reports a pass without having read it. I found this today. It should fail, and say
  which file.
- **Reports say what a check proves.** "PASSED" has been read as "good". A report will say "the check passed: dates,
  seals and quotes agree; it does not read the story", so that nobody mistakes form for substance.
- **The reaction pass gets a reminder.** The voices stayed as of 17 November through the whole rewrite, because only
  memory reminds anyone to run it. The check will warn when the voices are older than the episodes they speak for.
  This is a new warning, so say if you'd rather not.

## What stays as it is

- The seals, and your approval of every scene before it is played.
- Old material stays shut (D76).
- Research first: a person's whole brief before any number or word about them.
- A correction fixes the mistake where it is, never as a blanket rule without your yes.
- The sweeps: an independent read after each big change. They found what the tools could not.
- Your words, quoted exactly, everywhere they are.

## Your taste file

It is about 33 KB against your cap of about 32 KB, after this morning's merge. I can merge further, which would mean
shortening some quotes of yours. Or you can raise the cap a little. I'd raise it: your phrasing is what the file is
for.

## If you say yes

The order I'd do it in, with the five-hour window in mind, one or two agents at a time:
1. The three small fixes (a day, mostly tests).
2. Changes 3 and 2 together: retire the stamps, add the arrow back.
3. Change 1, fewer copies (the largest).
4. Change 4, the forms.
5. Change 5, less to read, with the "How we write" page shown to you first.

None of this changes the story. Book One is ready for you to read now, whatever you decide here.
