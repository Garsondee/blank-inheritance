# What let rigid, badly researched characters through

*The Boss Agent, 25 November 2026, at Ingram's request: "We need to look through your protocols and your memory and
work out what might be causing rigid inflexible and badly researched things to get through? Take your time to work
out what limitations you are operating under which hamper your abilities."*

Everything below was checked against the files, the commits and this session's own record. Where something is my
own fault, it says so.

---

## 1. Evangeline: what actually happened

1. **My brief started it.** On 24 November at 23:39 I asked the NPC Agent for her statblock. I wrote: "DEPTH.md's gallery
   has her entry: what she does here, her level and job, how she is met. She 'never lies', in Ingram's meaning
   (C102)... Build her for how she's actually met here, from Paizo's galleries first, reworded for Kurose." The work
   was asked for because the scene's card listed her statblock as "still missing". So it was there to fill a box.
2. **The NPC Agent built a prop for one scene.** It read her card, which says she is "Baldwin's spy and heir". It
   then built only what Assembly needed. Its own note says: "her one number there is her Perception, for the
   fitter's look at a hidden recruit. Nothing on this sheet says what she is besides the fitter." It used Paizo's
   stock Gadgeteer at level 6, the gallery statblock nearest her job, and gave her no Deception because of "never
   lies".
3. **The Rules Agent ruled from the same scene.** It lowered her Perception to +11 because she "reads kit perfectly
   and people less well". That came from Assembly's picture of her looking at boots and buckles, not from her
   history.
4. **I committed both, and described her to you without reading her story.** Her history is 66 lines of DEPTH.md
   ("The fitter", line 1162). `plot.mjs brief evangeline` would have shown me in its first card line that she is
   Baldwin's spy.
5. **"Never lies" was never yours for her.** On 17 November you said she "speaks the truth even if it makes others
   uncomfortable". The Plot Agent turned that into "She never lies", on her card and in her story, to square her
   bluntness with being a spy. Then it told you your words supported it. C102 was your answer about Takamine, and I
   applied it to her.

So the research was available and cheap, and nobody's job required it. The spy fact was even read once, but the
brief, the scene and "never lies" all outweighed it.

## 2. Did the fix create the opposite error? Yes

Your words were: "Can we not just assume that characters have internal motivations, things they don't want to
speak about or things that they are covering up?" That is a default: don't deny anyone an inner life. I turned it
into requirements:

- **TEAM.md** (mine): "In every scene, each person who speaks wants something from it, leaves something out for a
  reason of their own, and has a tell that a sharp table can catch."
- **HOUSE-STYLE rule 17** (C103): "every person has inner motives, things they will not speak about, and things
  they cover up".
- **An `unsaid:` line for all 44 voices**, with a check that refuses anything it counts as filler (written, not
  committed). Every character would be pushed to have something hidden, even where nothing is.

The people pass then did what the rule said. I checked each claim against the record, and most are grounded:
Takamine's reason for "operational requirements" is Nozomi's own "Not to be made into a slogan", Vetch's fear of the
budget cut is already in the plot (As Discussed, Episode Two), and the bell strip "a minute before everything else" is in a voice. The error is
the uniform pattern. All seven speakers got something hidden and a tell. Then the Rules Agent priced each one: five
new reads, and new Deceptions for Brack, Wren and Vetch. **Brack is the clearest case.** "They tell me" is her
honestly saying that she is only repeating what she was told. The pass turned it into a deception for the players to
see through. A welcome where every face on the platform is hiding something is not a normal adventure. It is the
"never lies" mistake in reverse.

## 3. The causes in the process

1. **Research was optional, and scoped to the scene.**
   - "Brief first" (PROTOCOL sections 4 and 5) bound only the Plot Agent's writing.
   - Until 25 November, nothing told the NPC Agent, the Rules Agent or me to read a person's story before building,
     ruling on or describing them.
   - The line works one scene at a time, and every person in a scene needs a statblock before it is complete (D145).
     So a person is built from the first scene they appear in, for that scene's needs.
   - Paizo's stock statblocks come first, which is right for a guard and wrong for a major character.
   - The brief lists the sections to read ("read these before writing"), but nobody had to say they had read them.
2. **Every correction becomes an absolute, applied everywhere, and grown.**
   - D78 says each rant is "applied across the whole of Plot 2.0, accurately, with its ripples, and developed in more
     depth than she suggested".
   - That is the amplifier. A note about one character becomes a rule for all of them, then a field, then a check.
     "Never lies" means honest (C102), so rule 17 listed three people who "truly do not lie", and two statblocks lost
     their Deception. "Assume inner motives" (C103) became "every person covers something up", and the people pass
     followed.
   - Both directions are the same failure: your judgement about a case, read literally and made universal.
3. **Forms write the characters.**
   - The voice record has a `never:` field, defined as "what it would not do, whatever the plot would like". That
     field is where "Say anything false" came from.
   - Every scene card must end with "Cannot happen", which produced "Kiri does not lie to them" and "The fitter
     gives nothing away".
   - Every new name needs "a want and a place to be met". The voice treats a person as a "force", with wants, fears,
     nevers, knows, next, see, change and sway, a model built for factions.
   - `unsaid:` would have added another box. Boxes get filled whether or not the person has anything to put in them.
4. **Checks police wording, not truth.**
   - The quality ratchet ("check > feature > question > memory") turns every finding into a check.
   - A check can ban a phrase (the honesty check) or count a field (the `unsaid:` check). It cannot tell an honest
     person from a robot.
   - Evangeline's first sheet passed every check we had. Gates prove form. They have been treated as proof of
     substance.
5. **The rules crowd out the story.**
   - An agent is expected to read about 218 KB of standing rules before a word of the story: CLAUDE.md, TEAM.md,
     PROTOCOL.md, HOUSE-STYLE.md, the Paizo checklist, the memory index and your taste file. That is roughly 55,000
     tokens.
   - Then comes its role note. Mine is 62 KB.
   - Your taste file was meant to be a short tiebreaker of about 3.5 KB and is now 35.8 KB, ten times over.
   - Evangeline's whole history is 5 KB. Agents read the rules and skim the story.
6. **The research lessons were thrown out with the old plot.**
   - When the old plot was retired on 22 November (D154), the Boss filed memory notes by era, not by what they taught.
   - "Research before telling" was filed under "Old plot only: never apply to Plot 2.0". It came from October, when
     writing Manako's backstory from one file got First Impact wrong.
   - So was "Read her ideas first", from the first 2.0 pass, which was built from a briefing pack alone and
     reinvented your ideas.
   - So was "Explain plot as if she is new", which is dated 22 November and is plainly about 2.0.
   - The lessons about how to research were quarantined as if they were story.
7. **Pace and effort.**
   - After two usage-limit hits on 23 November you asked us to "work slower and less intensely".
   - I set all nine agents to medium effort and kept two busy at once. Medium effort means shallower reading and
     less thought.
   - For people and story, that is the wrong economy. Slower should have meant fewer things at once, each done
     deeply.
8. **The Boss checks form, not substance.**
   - In two days I have run the party deck, audio, the opening titles, the map, the machines' rules, Scene 3 live,
     the city grid, the leak guard, the Projects research and Assembly.
   - I verified tests, line endings and file lists, and passed people on without reading their stories.
   - Verifying an agent's work means reading the source myself, and with this many threads I did not.

## 4. What I propose

**Mine to do, on your word:**

1. **Undo the reverse error.**
   - Rewrite TEAM.md's "People are people" and HOUSE-STYLE rule 17 to what you said. Write each person from their own
     story. Never deny anyone an inner life: anybody can lie, keep quiet or want something. But never hand everyone
     a secret either. Honest, ordinary people are fine, and most people are ordinary.
   - Drop the `unsaid:` line and its check.
   - Turn the honesty check into a warning.
   - Have the Plot Agent re-read the people pass against the records. It keeps what is grounded and needed (Takamine,
     Vetch, Mordant, the elf, the eight questions, the ways out), drops the uniform tells and Brack's "deception", and
     cuts the Rules Agent's round back to what the scene needs.
2. **Research first, for real.**
   - Before anyone builds, rules on, writes or describes a person, they read that person's history in DEPTH.md, not
     just the brief, and the working file says what they read.
   - A major character gets a short "who she is" from the Plot Agent before any statblock.
   - I read the history myself before I tell you anything about a person.
3. **Build people, not props.** A person who recurs is built once, from their whole Book One life, at their real
   level. Stock statblocks are for minor people.
4. **Restore the research lessons** from the old-plot section of memory, rewritten for 2.0's tools.
5. **Fewer, shorter rules.** Bring the taste file back to a short tiebreaker, merge HOUSE-STYLE's rules, and trim my
   role note, so that agents spend their reading on the story.
6. **Fewer threads for me,** and the substance of each person checked, not only the tests.

**Yours to decide:**

7. **How a correction ripples (D78).** I would change it to: find where the same mistake actually happens, fix
   those, and say so. Develop your ideas, but never turn a correction into a blanket rule, a required field or a
   check without asking you.
8. **Effort.** Plot, Rules and NPC work at high effort, still at most two busy at once: slower and deeper, rather
   than parallel and shallow.

---

## 5. Corrections to this audit (later the same day)

When I made the changes, I searched her own words first, as PROTOCOL section 9 says. I should have done that before
writing the proposals. Three things above were wrong:

1. **Medium effort was hers, not mine.** On 23 November she wrote: "All the agents are set to Opus 5.5 and Max effort,
   they should ideally be set to just medium effort I think." I carried that out. On 25 November she approved high
   effort for the Plot, Rules and NPC Agents.
2. **Her taste file is not ten times over.** On 24 November she chose to "raise the cap" to about 32 KB. At about 36 KB
   it is a little over. The fix is to merge it back under her cap, not to cut it to 3.5 KB.
3. **"Build people, not props" went against her own rule of 23 November.** She said: "If it's an NPC start in the NPC
   gallery and only create something from scratch if nothing is there that would be suitable". She said the current
   use case "is more important than the overall importance to the plot". And she said "the more important a character
   is the more effort should go into it": "Manako needs a rich statblock and very high level, but a social orientated
   one".
   - My brief's "for how she's actually met here, from Paizo's galleries first" followed that rule.
   - What failed was the research, and "never lies". The shape of a sheet follows its use. Its level and numbers follow
     the whole story.
   - TEAM.md and design/npc-agent.md now say so ("Build for the use, from the whole story").

So the audit made the same mistake it describes: proposals written before her own words were read.
