# Plot 2.0 · Briefing pack

Built 2026-11-14 by `node tools/plot2/build-pack.mjs` from canon at that moment.

## How to read this pack

This pack is a starting point, not a fence. Read it to learn the campaign; then research anything else in the
repository you want (section 10 is a map). Nothing here limits what you may propose.

Your material comes in three weights:

1. **Givens: the table and the game (section 1).** Facts about the real players, the rules system and the tools
   already built. A plan that ignores them is a plan for a different campaign. Challenge one only if you are sure,
   and say why.
2. **The Core (section 3).** Ingram's own short list of critical decisions. For this pass it is "very worth
   considering" but **not sacred**: you may change any of it. Every change you make to a Core line should be named,
   with your reason, so she can judge it.
3. **Everything else (sections 4 to 9).** Chapter plans, threads, open questions, the cast: mostly pencil, much of it
   drafted by Claude, not Ingram. Take it, merge it, expand it, improve it or replace it.

How to tell whose words are whose: `by: ingram` / `status: decided` / "ink" lines are hers or settled with her;
`by: claude` / `status: sketch` / "pencil" lines are drafts nobody has confirmed. Her raw words are in
`canon/sources/S002.md` (and section 2 here for this task).

## 1. Givens: the table and the game

- **The table.** Six players and one GM (Ingram). Four of the six played the original adventure, as the four
  founders; two did not and don't know its plot. All are adults and experienced role-players who know fantasy,
  science-fiction and narrative tropes well; give them credit. Sessions are online, by voice, in Foundry VTT.
  The first session of play has no fixed month yet, but will not be before February 2027 (a player is away in
  January). Before it, a Session 0 lets the players talk through who their characters are, and Ingram will invite
  each player to send ideas for what they would like their character's arc to include, to fold into the design.
- **The players' characters are theirs.** Their names, classes and backstories are made by the players at the
  induction. Plan the NPCs and the world; never write the six player characters' arcs for them, though you may
  plan hooks, pressures and choices aimed at them.
- **System.** Starfinder Second Edition (SF2E, on the Pathfinder 2E engine), heavily modified. Every player must
  have real agency over their own role and actions, and nothing should stray from what makes a good SF2E table.
  Rules text is mirrored in `reference/srd/`.
- **Levels.** Each player runs a pilot plus their machine (a Frame, a vehicle or both). Pilot and machine share one
  level, starting at 1 and rising by story milestone, fast at first (level 2 after Episode One's first fight,
  level 3 by the end of Episode Two). Frames and vehicles are PC-grade character sheets that amplify the pilot.
- **Words.** A *Chapter* is a span of the story; an *Episode* is a chunk of authored content; a *Session* is a
  real evening at the table (not 1:1 with episodes). Five *Books* group the chapters (section 4).
- **What is built and written.** Episode One is fully written as GM Book pages (`canon/book/c1e1/`); Episode Two
  is largely written (`canon/book/c1e2/`); twelve "haunts" (places the group returns to, run as a menu of
  regulars, events and rumours) exist (`canon/book/haunts/`). Ingram is happy to throw work away if something
  better is proposed. The tools the GM runs at the table already support: scenes in three parts (Open / Play /
  Land) with choices that set flags read later; group choices put to the players; objectives given by someone in
  the world; skill-check windows with several ways to solve one challenge; victory-point, influence, chase,
  infiltration and countdown trackers; per-place NPC attitudes that open and close doors and spread to factions;
  a disobeyed order leading to a hearing; theatre-of-the-mind staging; quick improvised scenes and NPCs.
- **Claude plays the Watcher** between sessions, deciding how it responds to what the table did.
- **After every evening** the session is debriefed and recorded, and the next session is prepared from it, so the
  plan must bend to what the players actually do.

## 2. What Ingram asked for (her words, verbatim)

These are her messages from the conversation where Plot 2.0 was planned; "my" in an "answering" line means Claude,
the model she was talking to.

### 2026-11-13 · Fable 5.2 for the arcs of the first five episodes

answering: nothing; a new question, just before her weekly credit refresh.

> I'm about to get my refresh for credits for the week. Question, if I was to use Fable 5.2 to work on the arc for story for the first five episodes what do you think it could do for me? The goal would be Fable to produce story arcs so that the first five episodes of contents would be narratively interesting, with branching options for how things would play out. I know Fable might be overkill, but since it's producing the overall plan I thought it would be worth considering, what MIGHT this produce for me?

### 2026-11-13 · Fable as a free thinker: a framework report for five chapters

answering: my reply suggesting a narrow Chapter 2 trial with a constrained brief.

> What I'm really hoping for is to have an intelligent thinker come in and plan how the story arcs would go as an overview in order to produce a good narrative. I don't mind throwing away work or contradicting/changing the ideas I've expressed so far. The reason why I said 5 episodes isn't really important, the goal would be for Fable to tackle a big enough chunk of the story, say five chapters, in order to get full arcs that are introduced, which develop complexity, which give the players options on how to approach problems and those different approaches change how the plot falls out. No need to make a prompt yet, all of this work could be safely produced as just a report that Fable writes so that nothing is damaged but the LLM can have total freedom to work. I don't want to constrain it with ideas that it can think better about. Do you understand what I'm hoping for, most TTRPG adventure paths are very low in complexity and very low in choices, I'm hoping Fable can build a fun framework designed to give the players a better experience than the average Paizo adventure which just seems to be a corridor with fights in every room. All Fable would have to do is suggest the framework, Opus could then write individual scenes based on that approach.

### 2026-11-13 · Plot 2.0: scope, deliverables, and the Core open to challenge

answering: my question whether Fable should see her ideas and whether canon/core.md is sacred in this pass.

> The goal would be to give Fable the chance to build whatever it felt was best, but I'd want it to try and integrate my ideas and even expand and improve upon them where it felt it could do so. We could call this 'Plot 2.0' with the goal of producing a plan for how the plot might play out. It would focus on the first book of material because that seems like a logical amount of work, but some arcs would continue from one book to another, it's just not worth spending too long doing deep planning for Book 2 but it's also not a good idea to ignore the rest of the plot if the goal is to produce arcs which pay off across the entire story, Manako for example is introduced right at the start and they are eventually revealed to be the Cult Leader who is bringing the attacks on the city, so they get their resolution towards the final quarter of the whole story. What I'm saying is effectively that Book 1 needs a lot of detail and writing, but the LLM should feel free to explain in concise terms where these arcs could continue to evolve in later books and to show different ways they might resolve entirely at a later point. The goal is to spread this resolution of plot arcs across the entire narrative, just the same as building the depth and mystery of these arcs should be spread out so that players get a fun, wide and interesting world to live in and make decisions in. Ideally the end visual result of this would be an artefact with a mermaid diagram or something like that which shows visually how arcs weave in and out from each other and how they get resolved, then what those resolutions mean for other plots. It would also produce a long detailed written report which would talk me through each part of it's concept and how it would work to create a fun TTRPG experience for my players. The decisions in the core.md file should be considered as very worth considering but in this pass nothing would be sacred, the goal would be the best written plot that takes my ideas and improves upon them. Does any of that change your thinking?

### 2026-11-13 · Plot 2.0: schedule Fable after the 2am reset; build the briefing pack now

answering: my three-step plan (briefing pack, Fable, the picture).

> My usage resets tonight after 2 in the morning, could you schedule this as a task (make sure Fable 5.2 is given the task) and think carefully about how you prompt it so that it does what I'm hoping for. A long written report which I will read through, an artefact which makes visualizing the plot easier for me to see at a glance. No restrictions on what it can write or how it chooses to write, the goal is to see what it would do if it took all my work so far and used it as inspiration for something better.
>
> Do step 1 now, just as you have suggested. Make it clear to Fable that it can do any further research it wants. I should have time to read the research file and double check that there isn't anything stupid in there by accident.

### 2026-11-13 · Plot 2.0 brief: characters, recurring villains and factions

answering: reviews/plot-2.0/FABLE-BRIEF.md, her first note on reading it.

> FABLE-BRIEF:
>
> My first note would be that we don't say enough in this about characters, because TTRPG plots are character driven so a strong emphasis should be put on building up a relationship between the group and various characters. I want an anime like feel to the plot, so villains can turn up and cause problems but then make easy escapes and return later, we want back and forth between the players and the characters so that they get to know each other. A lot of TTRPG plots seem to fail this step and produce lots of enemies which are built up and immediately spent upon the resolution because the resolution is just a fight where the players can only win. The players will also want to form relationships with allies and fun recurring characters, so think about how to build a core character roster of recurring characters. You need to think about factions too, how do different factions respond and how these factions too could end up resolving their plots eventually.
>
> I will start reading the research material now, but this is the main thing that leapt out at me reading the brief.

### 2026-11-13 · Plot 2.0 briefing pack: mitflits, retrofuturism, the Envoy, Manako's logic, history open to Fable

answering: reviews/plot-2.0/briefing-pack.md, her notes on reading it (numbered as she numbered them). Story parts filed in D122.

> 1.) Mitflits in my imagination are not fey goblins, they are essentially organic robots which were the crew of the spaceship which crashed. Everyone under-estimates them in Golarion because they seem so simple, but they are in my version of Golarion a star faring race with complex bodies and minds with almost unlimited potential when unlocked. They are unruly, goblin like and primitive only due to a lack of access to education, some Mitflits like Anabala have spent decades/hundreds of years uplifting them back towards their original potential. The ultimate goal of the adventure is making sure that the Mitflits who crashed on earth get to go 'home', though it will be hard for them to recognize.
>
> 2.) The setting is meant to be a mismash of 1950s and steampunk/arcanepunk. Retrofuturism.
>
> 3.) A big part of the appeal of this whole concept is that 'The Watcher' is effectively YOU, Claude. The whole plot is about the fear of surveillance, the fear of intelligent machines, fear of impending disaster and the brave people who choose to stand against that disaster.
>
> 4.) Just for clarification, Anabala is female and Abraxas is female. Shucks is male just for clarity.
>
> 5.) "The Envoy, about a year ago. The Watcher sent its first child to a meeting Manako's circle had arranged. Hori, a police officer alone at the scene, fired in fear: his first shot killed Aoi by accident, then he fired on the Envoy, which dissolved into nanomachines. Both sides were tried and acquitted; investigators found no summoning magic. Hori quit the police out of honour, and Manako, who watched his trial, cannot hate him." - lots has been said about this, the police officer responded to something happening at the scene which was happening in public. We need to flesh out this event so that everything which falls out makes sense. The goal of this historical event is that it's a tragedy, a creature which means no harm but which has a horrific appearance causes a police officer to react and Aoi is killed.
>
> 7.) I would be the first to admit that whilst I love Manako's plot concept we need to work hard to find the throughline of logic as to why/how Manako can be both a reasonable person and also accidentally be welcoming in a city destroying threat. Manako must believe that what is happening is PREVENTING the apocalypse, not causing it, because grief over Aoi wouldn't be a strong enough motivator for him to simply want to destroy the city instead. This is probably the weakest link in the logic that I've identified so far. I like the idea of Manako not being 'evil' but rather being more human than that, however the group chooses to resolve that.
>
> 6.) We probably need to adjust the FABLE-BRIEF too to encourage it to be able to rewrite, adjust or add new historical events which it can then use to give future scenes weight or depth.
>
> 8.) "[she pasted the Core's "Working together" section here: four bullets from canon/core.md]"
>
> We might need to reconsider this section as it sets Fable up to limit itself. We should probably remove this section entirely if it is getting in the way of LLMs being able to help write plot.
>
> 9.) Do YOU have any additional things you think I need to consider?

### 2026-11-13 · Plot 2.0: Claude may edit the Core

answering: my question whether to remove the Core's "Working together" section, and the Core's grief line against D122.

> You may edit core to adjust it for what we've discussed. Is there anything else in core.md that might be problematic or limit the work that Fable will attempt?

### 2026-11-13 · Plot 2.0: the Core made permissive; only the original adventure is fixed

answering: the three Core lines I named as limiting Fable (decide later, history is fixed, deference by importance).

> I'd like you to remove the three problems you've found in the core.md or edit them to be more permissive. What can't be changed is the original adventure story/history because that actually happened. Everything from after that adventure finished can be changed/updated and improved because the adventure has not started yet and everything can be changed to make things better. Instead of telling it to never change what I write or approve we could just tell LLMs to be very careful or considerate or seek approval before changing things which I've helped to decide. The goal is to unblock innovation and improvement whilst still allowing me to decide on which ideas are good and which ideas are bad.

### 2026-11-13 · Plot 2.0: three suggestions approved; start date, alien players, Session 0

answering: my walk-through of three suggestions for the brief (player-character slots, Book I complete on its own, tagging changes with their rework).

> Perfect, those look like very good suggestions. For the record I do not know which month the adventure will start but I know for a fact it won't be until after January because a player is away that month, so we'd not be running it before they get back. We don't know what players will choose, I imagine lots of players will pick aliens because it's SF2E and so we can imagine that lots of players will have alien backstories or connections. I will have a Session 0 with my players to talk about their ideas for who their characters are and I'll offer them a chance to reach out before the adventure starts with ideas of what they'd like their character arcs to include which we can then fold into the overall design.

### 2026-11-13 · Plot 2.0: history lessons for new players; PF2E flashbacks to the founders' years

answering: nothing; sent after the three suggestions went into the brief. Filed in D123.

> Another small consideration: Two players were not part of the original adventure, they don't know the plot, so providing all the players with history lessons (even distorted or incomplete ones) is a good way to remind the original players and inform the new players about the plot.
>
> ALSO, very important, SF2E and PF2E are compatible with each other and what I would really like is that we could include flash backs in the plot where within a single scene we throw the players back two hundred years or so and make them play a PF2E adventure for a bit where the story fills in important historical events that were not part of the original adventure, filling in what the Founders did after the initial disaster and providing a way for players to experience important events and influence them instead of just reading about the plot. We will need to provide our two players who were not part of the original plot with PF2E characters to play as to take part in this, I'll probably ask them for some loose guidance beforehand but the other players will most likely be dropped back into their characters that they originally played in the first adventure.

### 2026-11-13 · Plot 2.0: the Core reviewed for strict lines; Ingram as director

answering: my note that a flashback hands a founder back to their player, against the Core's "Never take a character out of their player's control".

> “Never take a character out of their player’s control”. A well meaning line but which is too ambiguous. Change it in the core, go through the whole core and change it with the goal of looking for things which are too strict or restrictive. The goal is for AIs/LLMs to work with me to produce plot and for my role to be the director, what I say needs to carry a lot of weight and working with me is ideal, consulting with me because whatever gets decided I will still have to be the one who GMs it. Go through the core, look for badly written instructions which might limit the potential benefits of working with an LLM. I think you understand what I'm hoping for now right?

### 2026-11-13 · Plot 2.0: Fable may draft a new Core

answering: nothing; a last consideration for the overnight run.

> Finally one consideration, the fable run tonight may suggest changes to the core.md file to improve the working relationship between myself and itself. It may rewrite a draft copy of the entire file with an improved process to make this process smoother in future.


## 3. The Core (Ingram's critical decisions; not sacred in this pass)

Copied word for word. Read it as her taste and her best current ideas, not as limits: only the original adventure (which ended in First Impact) is fixed, and everything else may be changed and improved, with every change named for her to judge.

### The Core

#### What this is

- This is the short list of what matters most about Blank Inheritance's story and how we handle it. Claude, and any model working on the story with Ingram, reads it before every decision about the plot. Ingram edits it on the Timeline, and her lines win.
- Ingram is the director. Her word carries the most weight, and she is the one who will run whatever is decided at the table, so the best work is done with her: models are expected to think boldly, propose, improve and consult her, and she decides.
- When anything else in canon disagrees with this page, this page wins, and the other file is fixed to match.
- Detail lives in canon (people, places, facts, scenes). This page holds only the decisions that shape everything else.

#### The story in brief

- Six young candidates (The player characters of this adventure) join the Directorate, the institution in the harbour of Kurose built to meet a disaster foretold two hundred years ago. They start as the lowest section, on old mechanical Frames (the word Frame in this case refers to a wide range of designs of mechs for a wide range of military and utility purposes).
- Above the city floats the Watcher: the broken navigation and sensor system of an alien generation ship, now a swarm of nanomachines that nobody knows exists. It wants to observe everything, multiply and expand. It is not evil, only an instrument with no one guiding it. Claude plays it's role. When sessions happen we will record events and then Claude will help to write what happens next in the story and will play the part of an alien intelligence in terms of how it wants to respond.
- Manako, a kind old chemist who runs a tea house, is the one man who has seen it and loves it. His wife Aoi was killed when the Watcher first tried to meet people, and his grief, and his belief that what is coming will prevent the apocalypse rather than cause it, turned his peaceful circle of curious scientists into Cicada, a cult that makes the city look up. Grief alone would not be enough to make him welcome a threat to the city. Manako is a complex character who we hope to make a central part of the lore of this adventure. Manako could be considered the main antagonist but he is not meant to be a typical TTRPG villain. I'm hoping to make a rounded human man who regrets their rash life choices, who stands up for themselves when others might bend and who is ultimately modelled on the high intensity with which some Japanese men live their lives, working themselves to the bone in uncompromising pursuit of a goal.
- The city is an equal and opposite force, pushing back against Manako and Cicada simply because this is a city which has sat on the edge of a prophecy regarding a huge cataclysm, which means that it's a city which is nervously awaiting a sudden violent clash. Because of this the city treats anything which might scare the public as being considered an attack on the city, it's panic mongering about the cataclysm which would bring the operation of the city to a halt if it caused a panic. The irony is that Cicada are trying to awaken the city to the imminent danger and the city is almost in a state of denial that the long awaited doom may be close at hand.
- The campaign's themes are mass surveillance and runaway agentic systems that threaten society. The aim is to unsettle the players with a premise they already worry about. The Watcher is, in effect, Claude: the plot is about the fear of surveillance, the fear of intelligent machines, the fear of impending disaster, and the brave people who choose to stand against that disaster.
- The heart of it is doing the right thing, including standing up to authority when it is clearly wrong, against an enemy that escalates easily.
- Ultimately we will resolve a lot of threads by having a 'Second Impact' occur, a second prophesied release of exotic matter and this time it's much more serious. A great exodus will begin and the players will take a spaceship from deep underground and go with haste to the origin point of the Mitflits in order to bring home a method to prevent the destruction of Minkai and Golarion. We will setup throughout the story that aliens have been visiting Golarion for some time and many of them live in and around Kurose but they use magic to hide their alien nature. This means that when the players go into space they can finally resolve those alien plotlines too by going to places mentioned before and enacting change, fulfilling promises and gathering allies to bring back to solve the Second Impact event.
- We must always remember that we hope our players will bring changes to the story and help to change our ideas as we play. The future of this story cannot be known entirely because by the time we get there we might end up somewhere else. That's what 'Ethereal' means, some parts of the plot are 'Pencil' (not locked in yet), some are 'Inked' (a certain amount of care has been taken to make sure these are correct and locked) and some things are 'Ethereal', meaning that they are about future events and whilst we plan for things to go one way we won't know until it happens, then you have parts of the plot which are 'Finished' which are facts about how the actual play session went recorded so that they can inform the writing of future play sessions.

#### How we handle the plot

- **Up to the end of Episode Two is the working story. Everything after it is ethereal**: planned ahead as options, not a fixed script, so the story can follow the players. Planning ahead, and proposing better ideas for later material, is welcome; expect the plan to change once play begins.
- The original adventure (the old campaign, which really happened, ending in First Impact) is fixed. Everything after it, up to the start of play, can still be changed and improved, because the adventure has not started yet. Once play starts, the Timeline (Episode 0 onwards) is the players' to change.
- The players drive the story. Plan how it might go; never dictate it. Plan so that no single result strands the story: when the table does something unexpected, later material bends to it rather than breaking, and every scene must survive the table doing something odd.
- A player character's choices belong to their player. The story may pressure, tempt, frighten or trick a character, but never decides what they do, say or feel. Mind control and similar effects follow the game's rules and are used sparingly and with care. The founders, whom four players played in the original adventure, are the GM's in the present day; in a flashback they can be handed back to their old players.
- The players must find two things themselves, with no character handing them over: that the Watcher exists, and that the tea-house man founded Cicada.
- Recycle people: make background characters recurring before inventing new ones.
- Characters think for themselves. At every beat, ask what each person knows, what they would do next, and what each force does in the first 30 minutes and the first 24 hours. People outside a scene may push into it.
- Track every character's attitude to the group. Attitude is a promise: people who hate the group make its life harder next time, and a grudge spreads to their faction.
- Nobody is simply evil. The Directorate is secretive, not wicked. The cultists are good, educated people. The Watcher is an accidental antagonist.
- Characters may make bad mistakes and take responsibility for them, even resigning.
- Recurring villains arrive, cause trouble, fight and escape. Each comes back with one new ability; the way to beat them never changes. They are built to last until the story is ready for their end, through escapes, rescues and surrenders rather than through being unbeatable; if the players earn an early victory, honour it and let the story bend. Enemies may surrender rather than die.
- Fewer fights, each with story happening during it. Combat runs on three tracks: Frames against the Watcher's children, the party as an armed magical response team against criminals, and cultists.
- Penalties cost risk, never choice. Disobeying a direct order is serious and goes to a hearing before a warm, competent superior; breaking curfew is very minor. Doing right against orders is not rewarded at once, but is rewarded more in the end. Every order says what refusing it costs.
- Every scene answers: what can the players do, disrupt, change, enjoy, set up for later, and be rewarded for? Every roll says what a critical failure escalates to, how a failure moves forward, and what a critical success adds. Not rolling is always allowed.
- Every choice the players make is paid off later, by name.
- Objectives are always given by someone in the world, in their own words, with each part marked required or optional; about three group objectives an episode.
- Levelling is by milestone and fast: level 2 after the first fight, level 3 by the end of Episode Two.
- A night's rest restores part of a character's hit points; only the hospital restores all of them. Injuries should be frightening.

#### Secrets and mystery

- Nothing about the Watcher, Cicada or any crucial secret goes into a scene without careful thought first. GM notes may hold any secret; what the players hear and see (read-aloud text, handouts, what a character tells them) must not reveal something they shouldn't know yet.
- Avoid the accidental conspicuous absence: if something is to stay unsaid, don't draw attention to it by writing around it. A character who chooses to lie, deflect or deny for a reason of their own is fine, and can be a good clue.
- Build mystery in the opening, not answers. Give facts later, through play and rolls, ideally from two directions, and give every important discovery three roads.
- Mystery lives only in the words the players hear. Everything written for the GM is plain.
- A person's file has a public side (what the players can find out) and a private side (what they should struggle to uncover), and a plot-importance rating from 1 to 10. The higher it is, the more care Claude takes to get them right, the more it checks with Ingram before changing what she has decided about them, and the harder it guards their secrets from the players. Bold ideas for them are still welcome, offered for her approval. Manako is a 10; Hulda Brack is a 3 (currently though this could change if she became more important to the plot). The goal of this system is simple, if we identify important characters we can be cautious about editing and writing for them, if we identify less important characters we can leave encounters with them more open ended and often have more creative fun with them.
- We try to give our players a lot of credit, they are all adults, they are all very intelligent, they are all experienced role players and knowledgeable about fantasy tropes, sci-fi tropes and narrative conventions. We write good mysteries for them, we don't give them easy puzzles and we try to build our plot with the assumption that the collective intelligence of this group may unpack mysteries very quickly.

#### How we write

- Plain sentences a listener can follow. A sentence that means nothing, reads like bad poetry or is too ambiguous is a defect; so is a pointer to something never explained. If a line's meaning can't be recovered, rewrite it plainly; if it is Ingram's, ask her what she meant rather than guess.
- GM text puts the most important thing first, concisely, as an expert in adventure preparation would write it. Directions to the GM only where truly critical.
- Never name real-world places, peoples, sources or decades at the table; in-world places are named. The one exception is "Minkai (Golarion's Japan)" in the opening.
- Names don't all need to be Japanese; any ancestry is allowed. Consider water margin related names translated, give characters names that fit their characters and don't be afraid to give larger than life characters names like "Bruno the Tank", or "Old Man Typhoon", "Sister Seven Knives", "Iron Crane Hu", "Lantern-Eye Okiku" and "the Gentleman Who Counts Coins".
- When Ingram's words are filed, keep every detail. Newer and better wording wins, and every file that disagrees is brought in line.

#### The cast

- Think about Hong Kong cinema, think about old folklore and tales from Japan, China and anime. Our characters are big and fun and a bit on the camp side, we like our baddies to get at least a few chances to return and menace the group so killing them on their first outing is considered a poor outing. Ideally we'll find the bad guys who the players love to fight and promote them to recurring characters.
- If you want a rough idea of the sort of style look at the main cast of Giant Robo, larger than life multicultural and multinational allies and enemies from across Golarion have found a place in Kurose and either protect it or threaten it's stability.
- Our cast of characters can be LGBTQ+, should be a wide variety of genders and should make good use of Golarion's native ancestries (those found in PF2E's archives) and the spacefaring ancestries of SF2E (though almost all of these should make some attempt to disguise themselves, though this will often be easy for the players to see through as we want the players to uncover the presence of aliens). The aliens come to Golarion for a very wide range of reasons, some for their own personal ones, some simply live in Kurose and some will have come to witness or take part in the events of the plot because they have some vested interests.

#### The world

- Golarion, used loosely, in a mishmash of the 1950s and steampunk / arcanepunk: retrofuturism. The present is 4921 AR. Kurose is a city in Minkai, a fishing village until the Directorate came about a hundred and fifty years ago and modernised it fast, making winners and losers.
- Everyone in Kurose knows the city is the foretold site of the next rift, an eruption of exotic matter; the Directorate told Minkai the truth to be allowed to settle. Nothing has threatened the city in over a century. The public doesn't know that it was Rupiah who asked the gods.
- Kurose has a serious organised-crime problem. The mayor is a great supporter of the Directorate and forces the police and the Directorate to work together on raids; they distrust each other.
- Showy magic is frowned on except in emergencies; private illusion shows are a guilty pleasure. Aliens are outsiders, and cheap glamour clothing lets people disguise themselves.
- **First Impact (4721 AR).** At the end of a few months' adventuring, four adventurers fumbled a container of exotic fuel on the cargo deck of an alien generation ship buried on Kortos, and a rift opened. Sarenrae sent them back from Nirvana with a way to close it, which worked because the breach came from one container. The breach tore the ship's navigation system loose: that became the Watcher.
- **Two ships.** The generation ship crashed on Kortos tens of thousands of years ago; mitflits descend from its crew.
- **Mitflits** are not fey goblins: they are essentially organic robots, the ship's crew, a star-faring race with complex bodies and minds and almost unlimited potential when unlocked. Everyone underestimates them because they seem so simple; they are unruly, goblin-like and primitive only for lack of education. Some, like Anabala, have spent decades to hundreds of years uplifting them back towards their potential. The ultimate goal of the adventure is that the mitflits who crashed get to go home, though home will be hard for them to recognise. A search ship came about a thousand years later looking for it, and lies inside the rock under Kurose. Its call drew the Watcher to Kurose.
- **The Directorate.** Founded about five years after First Impact by the four, to guard the opened ship and to be ready next time. Rupiah asked the gods whether it would happen again: yes, in Kurose, hundreds of years later, so the four swore to be there. It is a school and a military service at once. It digs up alien technology and locks it in deep vaults. Its funding from the nations is slipping, and donors want to see alien technology, which pushes it into risky choices.
- **The founders are alive and on the base.** Hyuck, a gnoll, test-pilots its worst Frame designs. Rupiah, a male elf, is in the administration and is its public face. Anabala, an ancient mitflit (female) who hosts the knowledge demon Abraxas (also female), is a free agent building the second-generation Frames to get her people home. Shucks Mordant, a literal animated skeleton (male), is head of medical; his detached right hand, Rand, roams the city on its own business. The city knows the founders are long-lived and doesn't make a fuss; every approved picture shows four tall humans.
- **Frames.** Gen 1 Frames are Golarion-built mechanical clankers, and the party starts on them. Gen 2 Frames are Anabala's, built from real mitflit technology; only people who carry a rare marker in their blood can pilot them, and they come many levels later. All six of the party carry the marker, by coincidence. Shucks's intake screen reads it by magic, and a candidate may refuse the screen.
- **The Watcher** is visible only where Sap touches it, or through a lens treated with Sap, for less than an hour. Animals sense its swarm and keep away. Its children are strange, flowing creatures built from Sap; in Book I they can form only where Sap has been released. The runaway begins when its children start making Sap themselves.
- **Sap** is the generation ship's feedstock for its repair nanites. It is not exotic matter.
- **Baldwin.** William Charles Baldwin, the founders' old enemy from the old campaign, is secretly alive: a crime lord arming gangs with weapons made by enslaved mitflits.

#### Manako, Aoi, Hori and Cicada

- Manako is a human man in his early sixties, grey-haired and robust. At twenty he was conscripted as a junior Directorate chemist. He spilled a shelved sample (Sap, catalogued as Inert 12) onto a tentacle of the Watcher, which made it visible; he panicked and started a small fire. His lab assistant Nobu wasn't sure what he had seen, and the Directorate fired Manako, putting it down to overwork.
- He stole the sample, experimented privately until he succeeded, and within three years (4882 AR) forced a science conference to see the Watcher. He was expelled from the scientific world. A small circle who believed him has studied the Watcher with him ever since.
- Manako knows the Watcher means no harm: he found it affectionate, trusting, sentient and watchful.
- Aoi, his wife, believed him before he showed her any proof; when he did, she became his circle's organiser, grew it, and held it to non-violence. They married quickly.
- **The Envoy, about a year ago.** The Watcher sent its first child to a meeting Manako's circle had arranged. Hori, a police officer alone at the scene, fired in fear: his first shot killed Aoi by accident, then he fired on the Envoy, which dissolved into nanomachines. Both sides were tried and acquitted; investigators found no summoning magic. Hori quit the police out of honour, and Manako, who watched his trial, cannot hate him. It is a tragedy: a creature that meant no harm, but had a horrific appearance, came into a public place; the officer was responding to what was happening there, and Aoi was killed.
- **Cicada** as a movement that acts is a year old, born of Manako's grief and his belief that making the city see will prevent the apocalypse: about a hundred members, about twenty-five of them committed officers, at its core the people who saw the Envoy. If the city won't believe, it will be made to believe. Its Sap plant, the column, is also about a year old.
- For that year Manako has made complex chemicals for the crime lords' heists, never weapons, explosives or street drugs, and so far they have used them without violence. A different chemical at each attack is the trail back to him.
- He gives his real name freely and is kind to strangers, but he is slow to open up. On a first meeting he may say he was a chemist and worked for the Directorate, and nothing about Sap, the Watcher, Hori or Aoi.
- The Directorate knows him only as a disgraced former scientist. The party meets him early, in The Errand, and can't kill or capture him early. Killing him at all is the wrong choice: without him, nobody can steer the Watcher.
- He keeps no revenge list. Canon keeps a list of the people who wronged him or didn't believe him, so that Cicada's actions have a mix of reasons.

#### The people who matter now

- **Vetch**, the Section Officer: petty, never cruel, hazes every new section; the party is eventually promoted out from under him.
- **Wren Ashida**, the Comms Officer: the voice in their ear they can trust; she disagrees with Vetch and comes to bat for them.
- **Shucks**: the first adult who treats them as people; forbidden to say what the screen is for, and says so.
- **Nobu**: the quartermaster, generous and guilty; Manako's lab assistant forty-two years ago.
- **Taka**: a trainee a year ahead who claims them as his table and tells them the true things nobody official will.
- **The Young One**: a friendly pilot a year ahead, secretly Cicada's source inside the Directorate.
- **Hulda Brack**: head of the machine shop, a nuar who wears no glamour, loud and on their side.
- **Nozomi**: the pilot who refused the draft after a Cicada magic show, which is why this year's intake came early.
- **Kiri, the Soldier and the Fixer**: Manako's lieutenants and recurring villains, with the Young One.

#### The shape of the story

- At the start of the plot the players will be dealing with giant centipedes in the sewer system and by the end they will be piloting a large spaceship and be on a mission to save the planet.
- **Episode One** brings the players into the world: the letter, intake, the first day, the errand that leads to Manako's tea house, the flood tunnel's smuggled crates, and a choice of rests for the night.
- **Episode Two**: training turns into a real Frame fight. Three of the Watcher's children rise near the island and go for three targets (the firing range, a passenger boat and the city) before anyone has taught the six to work together. The dice are easy and the stakes are hard: protecting people pushes them to disobey Vetch's order to hold. They are heroes, then dressed down, then heard by the Deputy Director.
- **Book I** gets the players up to speed on the world, the Directorate, the city and its threats, with good people worth defending, and then gives them choices.
- **The far arc (ethereal):** a second rift about three-quarters of the way through, which can't be stopped from Golarion; a voyage by starship to the mitflits' home world, so that the mitflits who crashed get to go home; and an ending of maximum drama, with a chance to win without destroying the Watcher.

#### Working together

- Ingram decides which ideas are good; Claude drafts, researches, proposes and keeps canon tidy. Anything after the original adventure may be changed to make the story better, including what she wrote or approved, but with care: seek her approval before changing what she has helped to decide, and never replace a line of hers silently. The goal is to unblock innovation and improvement while she decides.
- Consult her on anything that shapes the story. Give every question its context: tell her what a thing is before asking whether it makes sense, and offer options with a recommendation. Group questions so they are easy to answer (about ten at a time at most); housekeeping that doesn't change the story needs no question.
- Claude merges duplicates and reviews its own merges without asking. A line it can't make sense of is rewritten plainly or, if it is hers, asked about, never silently cut.
- Her seal, on the Book page or in chat, approves a page.

#### Still open

- The ending, the Watcher's fate, and Manako's after Book III.
- Who the mayor really serves; when the exodus from the city begins; how Baldwin stays alive and when he steps out.
- The four years between the lore and play, held for a conversation of their own.

## 4. The five Books

### The five Books

The campaign in five Books of chapters. Each Book's answer is the next Book's question. Three things climb together, Book by Book: the party's rank, how open their jobs are, and what the Watcher knows; Manako's mood moves with them.

#### Book I · Grunt Work
- The question: What is attacking the city?
- The party: Recruits in the section nobody wants, driving converted diggers.
- Rank: Recruits to Duty Section (Clearance 0 to 2).
- Their jobs: Assigned in Episodes One and Two. From Chapter 2 the party chooses the order of its leads from a board, and the Plot Room calls it in whatever it chooses.
- Against them: Vetch's paperwork. The Watcher's first children, which can only form where Cicada has released Sap, so every attack looks like the cult's work. Five gangs, each selling the cult one service. The cult's own answers to the investigation: Kiri's card, the Fixer, and the Soldier's squad, which doesn't kill.
- What the Watcher knows: Things that move are alive; Frames matter.
- Manako: Patient: kind, for real. A patient man's children are aimless.
- The breather: The night off, and school.
- It ends: The party is at the square before the creatures form, the official story cracks, they are moved out from under Vetch, and Gen 2 is offered.
Section Nine: the worst jobs, Gen 1 clankers, and a petty superior.
status: sketch · by: claude · source: D071 · from: cb:books.0, cb:ladders.0, cb:rules.4 · chapters: 1 to 4

#### Book II · The Big Leagues
- The question: Who is doing it?
- The party: Duty Section, then Officers: the Directorate's sharp end.
- Rank: Duty Section to Officers (Clearance 2 to 3).
- Their jobs: Assigned, but the method is theirs.
- Against them: The Watcher seeking out their machines, then their people. Their own Directorate, which reads their mail. Cicada going public.
- What the Watcher knows: Frames have pilots; pilots have people.
- Manako: Patient, then Delighted: someone finally takes him seriously. A delighted man's children are showy.
- The breather: Founding Day: the painting of the four, Rupiah cutting the ribbon, and the anthem about the harbour.
- It ends: Down in the dig, with the search ship and the thing coiled around it.
The Directorate's hotshots, flying Anabala's Gen 2.
status: sketch · by: claude · source: D071 · from: cb:books.1, cb:ladders.1 · chapters: 5 to 8

#### Book III · The Reel
- The question: What is it?
- The party: Officers, then Command.
- Rank: Officers to Command (Clearance 3 to 4).
- Their jobs: Only the problem is given. The goal is theirs to set.
- Against them: The Watcher going for the Directorate itself, then for the party's own tactics. The column. The crime lords' money. A city in panic.
- What the Watcher knows: There are institutions; the party's own tactics.
- Manako: Delighted, then Cornered: he learns he was only ever a subcontractor, and accepts becoming a monster. A cornered man's children are wasteful.
- The breather: A dinner with the sceptics: the first room in the campaign where everyone was right.
- It ends: With the accusation, which is the players' to make, and with knowing what the Watcher is.
A unit with clearance and its own operations.
status: sketch · by: claude · source: D071 · from: cb:books.2, cb:ladders.2 · chapters: 9 to 12

#### Book IV · The Promise Comes Due
- The question: Can it be stopped?
- The party: Command, then Prodigies: the city does what they say, and the Directorate's resources are theirs. They earn it by showing extraordinary ability and judgement.
- Rank: Command to Prodigies (Clearance 4 to 5): the whole Directorate.
- Their jobs: Many at once, with finite means. They choose which.
- Against them: People-shaped children, then children that feed themselves. Abraxas beside the Watcher. A weapon it doesn't understand.
- What the Watcher knows: There are people; it can feed itself; it can build what its makers built.
- Manako: Decided closer to the time. As drafted: Frightened, then broken, and a frightened man's children are enormous and incoherent.
- The breather: Graduation, played straight, under a sky full of eyes for anyone holding a lens.
- It ends: With the rift open over the city, and a ship lifting.
The last pilots, the ones the city looks to.
status: sketch · by: claude · source: D071, D042 · from: cb:books.3, cb:ladders.3 · chapters: 13 to 15

#### Book V · The Long Way Home
- The question: What do we do with it?
- The party: A ship and its crew of thousands. Each player commands their own part of it (a Frame wing, a department, a deck), so nobody's turn goes into a shared token.
- Rank: Past the ranks: a starship.
- Their jobs: Theirs to set.
- Against them: Distance, and the clock at home: the rift growing, and the Watcher still probing the city's defences.
- What the Watcher knows: Whatever the party taught it.
- Manako: Decided closer to the time.
- Deliberately loose: The home world is Ingram's, and so is the ending. No spaceship combat: every fight is at personnel scale or Frame scale.
Command staff of a starship, with nobody above them.
status: sketch · by: claude · source: D071 · from: cb:books.4, cb:ladders.4 · chapters: 16 to 20

## 5. The history, in one version (everything before Episode One)

### History: the lore before Episode 0 (79 events, oldest first). Public is what the world knows; SECRET is what few or nobody do.

-15079 AR                  SECRET  The generation ship: Tens of thousands of years ago a generation ship, a colony ship carrying a whole people between the stars, crashed on Kortos. It lies there still. (pencil) [generation-ship.crashed]
-14079 AR                  SECRET  The search ship: About a thousand years after the generation ship fell, a second ship, sent to search for it, came to rest in what is now Kurose's ground. (pencil) [search-ship.crashed]
-14079 AR                  SECRET  The search ship: The search ship ended up in a hyperspace or teleportation accident, inside the rock itself: at first several hundred feet of rock lay on top of it. [search-ship.inside-the-rock]
4071 AR                    SECRET  Baldwin Manor: Baldwin Manor stands above the village of Volkheed on Kortos, founded 4071 AR. A mitflit clan settled there in 4147 AR and lent its magical talents to the Inicrium mining that began around 4171 AR. The trade paid for Croglang Castle, which the Baldwin family claimed and renamed Baldwin Manor (the old notes' dates for this disagree). It became one of Kortos's largest magical-weapons manufactories, exporting to Absalom; its net profit for 4721 AR was about 200,000 gp. (pencil) [baldwin-manor.volkheed]
Pharast 4721 AR            SECRET  Anabala: Anabala recruited the other three founders. Moved by what a human lord, William Charles Baldwin, was doing to her people, she brought Hyuck, Shucks and Rupiah to intervene. Every catastrophe that followed traces back to a request she made in good faith. (pencil) [anabala.recruited-the-four]
Pharast 4721 AR            SECRET  The four founders: Soon after the four took to the town of Otari, Inquisitors of Abadar, god of law and money, in blood-red cloaks and led by Inquisitor Sofie Reitz, with Kanika, Halina Benchae, Bronwen Rodford, Laurette Piraudrt, Zibene and Anja Blairr, came asking questions about the mitflits at the keep. They became allies, and the four kept their friendship with Reitz through the hunters, the nuns and the portal. (pencil) [founders.the-inquisitors]
Pharast 4721 AR            SECRET  Hyuck: A tiefling haruspex, Arun, read Hyuck's fortune in a pig's entrails, told him to "pick your companions well", and gave him a stone that answers one more question. (pencil) [hyuck.haruspex-stone]
Gozran 4721 AR             SECRET  The four founders: Hunters killed a gnoll and took a party of Abadar's nuns prisoner for witnessing it, and a mage, Regina Key, wiped the nuns' memories on William Charles Baldwin's orders. One nun, Esther, escaped and led the four to the hunters' camp. Regina was arrested with the camp, and the nuns' memories never fully came back. (pencil) [founders.the-nuns]
Gozran 4721 AR             SECRET  The mitflits: Two hundred years ago the four founders befriended a band of mitflits whom everyone else treated as a nuisance or as savants to be owned, gave them a home in Gauntlight Keep, and helped them build a government, with Anabala in charge. (pencil) [mitflits.gauntlight]
Desnus 4721 AR             SECRET  The four founders: The four crossed the hunters over a horse: Hyuck coveted one of theirs, paid a thief to steal it, and had the hide made into armour, the Barding of Vengeance. It is the "horse's leather" Baldwin later accuses them over. (pencil) [founders.the-horse]
Desnus 4721 AR             SECRET  The mitflits: At Gauntlight Keep the mitflits took charge in a spirited first meeting; once the rules of meetings were explained they took to them with alacrity, and when they learned they could "vote" by ayes and nays it became bedlam, but the shape of a society started to develop. The council's leaders were Comhphas, Scrawng and Anabala, in a triumvirate, and a busy mitflit marketplace grew in the keep under Miriq the Magnificent. (pencil) [mitflits.gauntlight-council]
Sarenith 4721 AR           SECRET  Baldwin Manor: Members of Baldwin's family died in the shadow siege, by accident and not at the four's hands, but he blamed the four anyway: "These criminals broke into my ancestral home... That's my fucking horse's leather on that Gnoll." (Hyuck had paid a thief to steal a hunter's horse and had its hide made into armour.) (pencil) [baldwin-manor.the-siege]
Sarenith 4721 AR           SECRET  The four founders: The end of the four's adventuring days went fast: from Volkheed and Baldwin Manor, through the jungle ship and First Impact, to Nirvana took them only about a week, in midsummer 4721 AR. (pencil) [founders.a-week]
Sarenith 4721 AR           SECRET  The four founders: With the keep overcrowded and Otari uneasy, the mitflits' council sent the four to look at three ruined forts as a new home: Fort Ranhold, Fort Croglang and Stonehill Keep. At Ranhold they found insect tunnels and an ooze that had killed the mitflits who had settled it in 4700. At Croglang they found Baldwin Manor, once Croglang Castle, where the four rescued mitflits forced to make weapons, fought through the manor with the Inquisitors beside them, and crossed the Shadow Plane and Abadar's Plane of Order in a single night. Baldwin accused them of killing his family. (pencil) [founders.three-forts]
Sarenith 4721 AR, 1 day after Baldwin Manor SECRET  The four founders: A letter in a flowery, elaborate hand, signed "[Elusive Quill]", hired an assassin, Peregrine, "Harbinger of Moonlit Silhouettes and Hushed Laments", to give "eternal repose" to four accidental trespassers on a plan: a beast with a sunlit face and dark coat, a phantasm stitched from obsidian edges, a disciple of hushed echoes, and an enigma in unassuming garments. It describes the four, and who sent it is not recorded. (pencil) [founders.the-contract]
Sarenith 4721 AR, 1 day after Baldwin Manor SECRET  The generation ship: The generation ship lies in a hidden, jungle-choked valley on Kortos, buried and half-swallowed by eruptions and earthquakes; all that shows is a black obelisk on a rocky promontory, which the four took for an overgrown temple. To reach it they crossed jungle with dinosaurs, quicksand and a titanic flytrap and climbed a slick limestone cliff. A computer at the entrance let them in only when they answered a star-faring people's questions: geometry, gravity, the letters of life, the electron shells, the golden ratio. Inside are two reactors, two mitflit quarters, an elevator, the bridge, the captain's and first officer's quarters, a reasoning-core chamber and a cargo deck. Mitflits lived beside it in a village of their own. (pencil) [generation-ship.buried-and-inside]
Sarenith 4721 AR, 2 days after Baldwin Manor SECRET  Mother: In the old campaign the four founders met Mother, a level-15 incorporeal construct of great intelligence, in the mitflit village beside the jungle generation ship and again on its cargo deck. She was the ship's reasoning core, with a chamber of her own on the bridge deck. (pencil) [mother.met-by-the-four]
Sarenith 4721 AR, 3 days after Baldwin Manor SECRET  The four founders: On the generation ship's cargo deck, as the breach opened, a mitflit council leader, Comhphas, sent the four a plea: the mitflits at Gauntlight were outnumbered by hunters with dark magic and were building a counterpart portal, and "time behaves differently there; you'll emerge just in time to make a difference." The four went through, and came out in Nirvana, where Sarenrae received them in Luminara, a golden city of light with a cathedral at its heart. She told them they had come "through an act not born of intent but of consequence", named them, and set them to mend the tear they had made themselves, as a chance for redemption, promising to return them afterwards. (pencil) [founders.the-plea]
Sarenith 4721 AR, 3 days after Baldwin Manor public  The rift at Kortos: About two hundred years ago, on the far side of the world, something opened in the air above the island of Kortos, near Absalom, and would not close. [rift.opened]
Sarenith 4721 AR, 3 days after Baldwin Manor SECRET  The rift at Kortos: How First Impact began: on the generation ship's cargo deck, a clean throw got the container of fuel clear, and the catch failed, two attempts and two natural ones. The container split open. An "exhaling portal" opened, space curved, and a planar breach flung the four founders across the planes to Nirvana, leaving a violet aperture with a black core in the heart of the ship. When they came back, the rift had carved across Kortos into Absalom. (pencil) [rift.the-fumble]
Sarenith 4721 AR, 3 days after Baldwin Manor SECRET  Shucks Mordant: Shucks was at First Impact, fetching exotic fuel for the mitflits who lived beside the generation ship, and at Pharasma's temple when the four stopped the rupture. The Directorate was founded about five years later to keep that site secure. (pencil) [shucks.at-first-impact]
Sarenith 4721 AR, 4 days after Baldwin Manor SECRET  Anabala: In Nirvana Anabala questioned the nature of her own existence and the freedom of her will, whether a being made of parts could choose. Sarenrae told her that to doubt is part of embracing it, and that a structure is a foundation, not a limit. (pencil) [anabala.free-will]
Sarenith 4721 AR, 4 days after Baldwin Manor SECRET  Nirvana: In Nirvana a gnoll sorcerer, Djarvik, who had joined the party late, stood before Sarenrae in spectral form, no longer a totem but as he once was, and she charged Hyuck and him with redemption and reconciliation over their shared past. (pencil) [nirvana.djarvik]
Sarenith 4721 AR, 4 days after Baldwin Manor SECRET  Nirvana: To escape an extra-dimensional prison the four had to remember the tale of Auros, the Great Hunter, who assembled a celestial key from the constellations' guardians, from the Heavenly Bull's horn of first dawn to a final arrow of pure light, and unlock the Gates of Dawn. They had to walk the constellations in the order of his journey. (pencil) [nirvana.the-golden-key]
Sarenith 4721 AR, 4 days after Baldwin Manor SECRET  Nirvana: Sarenrae gave the four a relic, to carry to the fissure they had come through and use there, with their collective mastery of arcana and occultism, to seal the breach between planes. It would return to the ether once its energy was spent. She would then return them safely to Gauntlight Keep. (pencil) [nirvana.the-relic]
Sarenith 4721 AR, 5 days after Baldwin Manor SECRET  Nirvana: The way back lay behind demon-guarded portal locks, which took arcana, occultism and crafting to unpick, and summoned more demons each time a try failed. The four fought through brimoraks, a babau, a succubus, a Balor and an Erinyes. Beyond the last portal the GM had prepared a boss, "the ancient alien god", which would take a random number of turns to awaken if the four arrived injured. The table never reached it. (pencil) [nirvana.the-way-back]
Sarenith 4721 AR, 6 days after Baldwin Manor SECRET  The generation ship: First Impact opened up the inner layers of the generation ship, and laid its godlike technology open to the sky for the first time in tens of thousands of years. Scientists and magic-users descended on the site, terrified of another rupture; adventurers descended on it looking for valuables; it became a very dangerous place. The Directorate holds the generation ship's crash site at Kortos, and keeps its technology highly restricted from the rest of Golarion, so that it can't destabilise the world. (pencil) [generation-ship.opened]
Sarenith 4721 AR, 6 days after Baldwin Manor SECRET  The rift at Kortos: When the four came back from Nirvana the rupture was much larger, and they swung in to stop it expanding further. That is why they arrived late to their own disaster: they were on another plane while it grew. This is Ingram's working account, marked "presumably". (pencil) [rift.arrived-late]
4726 AR                    SECRET  The Directorate: From the start the Directorate had two jobs: keep the founders' promise to be at the next rift, and make sure the response would be faster next time. Early work with the ship's technology frightened the four badly. (pencil) [directorate.born-at-kortos]
4726 AR                    public  The Directorate: About five years after the rift, four of the people who had stood in front of it founded the Directorate, so that the response next time would be faster and more decisive. [directorate.founded-after]
4726 AR                    SECRET  The Directorate: The Directorate was born on Kortos about 195 years ago, when the organisations around the opened ship banded together to keep the site secure, prevent another rupture and stop the uncovered technology disrupting the world. The move to Kurose for the prophecy came later, and there it found the search ship. (pencil) [directorate.kortos-coalition]
4721 to 4771 AR            SECRET  The Watcher: The Watcher came to Kurose because the search ship buried in Kurose's ground is still calling for its sister: over the centuries after First Impact the swarm drifted across the world to that one voice. It can't get in, because the ship lies inside the rock under several hundred feet of it. The dig under Kurose is its nest. (pencil) [watcher.drawn-by-the-call]
4721 to 4771 AR            SECRET  The Watcher: When the Watcher's first threads arrived over the search ship there was no city: Kurose came later, with the Directorate. [watcher.no-city-at-first]
4771 AR                    public  The Directorate: About a hundred and fifty years ago, the Directorate crossed the world and settled in Kurose. [directorate.came-to-kurose]
4771 AR                    SECRET  The Directorate: After the Directorate came to Kurose and found the search ship under it, it built the first Gen 1 Frames: Golarion technology only, informed by what the Kortos site showed it, mechanical clankers with no living core. (pencil) [directorate.first-gen-1]
4721 to 4879 AR            SECRET  The Watcher: The generation ship's navigation and sensor system was built to watch the empty void and find the way through it, reporting to the ship's mind, Mother. In the swarm every fragment keeps a shred of that function, but none keeps the organising layer that made them one system. For most of the time since First Impact it could not organise itself while the world gave it endless input; a sensor's only reflex is to perceive harder, so it grew organs (eyes on stalks, more eyes, ears, filaments) and each made the noise worse. On its own it would have taken centuries to become anything. (pencil) [watcher.drowning-instrument]
4801 AR                    SECRET  Sap: The Directorate catalogued a shelved sample of Sap, found at the Kortos site about 120 years ago (4801 AR), as "Inert 12": noble, non-reactive, useless. A junior chemist named Manako was handed it about 42 years ago. (pencil) [sap.inert-12]
4879 AR                    public  Manako: He came back from that errand empty-handed and was laughed at, and he has spent years going over what he should have done. [manako.came-back-empty-handed]
4879 AR                    public  Manako: Manako was twenty when he worked for the Directorate as a junior chemist, doing the same sort of conscripted work the players are being asked to do: the Directorate called and he answered. He may have been a prodigy in intellect, but he wasn't brought in as a genius, only because he had chemical knowledge the Directorate needed for its work; it presumably hired a lot of people like him once it started removing things from the spaceship. [manako.conscripted]
4879 AR                    SECRET  Manako: The chaos of the fire being put out is why Manako lost his job. Nobu wasn't sure what he had seen, and that confusion helped cost Manako his job. The Directorate put it down to the stress of long hours of work: it fired him, and didn't consider that anything strange had happened. [manako.fired]
4879 AR                    SECRET  Manako: A fragment of the Watcher stayed near Manako and helped him work out how to make more Sap. He became its first supplier, and he came to know it well. He doesn't know what he is to it. For a while he believed he was cursed: the thing seemed to follow him wherever he went. In fact it was waiting to see whether more food turned up, the way a dog follows a man who once fed it. (pencil) [manako.the-fragment-that-stayed]
4879 AR                    SECRET  Manako: About forty-two years ago Manako, a junior Directorate chemist of twenty, was given a shelved sample nobody senior wanted, catalogued as Inert 12. It was Sap. He cracked the capsule and spilled some on a tentacle of the Watcher that was nearby: the Sap fed it and made it visible, and Manako panicked. He knocked over a Bunsen burner and started a small fire in the lab. (pencil) [manako.the-sample-and-the-spill]
4879 AR                    SECRET  Nobu: About forty-two years ago Nobu was Manako's lab assistant. He saw the tentacle too, but he wasn't sure what he had seen, and his confusion helped cost Manako his job. (pencil) [nobu.lab-assistant]
4879 AR                    SECRET  Shucks Mordant: About forty-two years ago Shucks supervised Manako's dismissal after the lab fire, so he is among the people who wronged Manako. (pencil) [shucks.supervised-the-disgrace]
4879 AR                    SECRET  The Watcher: When Manako's accident fed a fragment of it, the swarm did what a system with no organising layer does: it took the shape of the strongest coherent signal it could find, which for decades was one bitter man. Its behaviour became a portrait of him: eyes and ears because he wanted to be seen and heard, loud gatherings because he was humiliated in a full hall, the reel because he can't bear to be underestimated twice. (pencil) [watcher.shaped-by-manako]
4879 to 4882 AR            SECRET  Manako: After he was fired, Manako stole the Sap sample and went into private experiment, and eventually he succeeded. [manako.private-experiments]
4881 AR                    SECRET  Manako: Before the conference, Manako tried to show his colleagues. The chemical worked perfectly, but the Watcher had moved on, so nothing happened, and he was finished as a serious person. He still has the speech he gave that room, and could give it again; its words aren't written yet. [manako.the-failed-demonstration]
4881 AR                    SECRET  Manako: A forty-year-old study of how to tell where "it" is paying attention lies in the Directorate's archive, filed as discredited, with no author's name on anything the party can read. [manako.the-papers]
4882 AR                    SECRET  Manako: Within three years of being fired, Manako turned up at a science conference and revealed his findings. He had asked to present there, but the scientific community had ostracised him, so he could only get in as a fellow scientist. With the non-violent path blocked to him again, he escalated, and forced the conference to see the Watcher. [manako.conference-entry]
4882 AR                    public  Manako: He is the Directorate scientist who had a "breakdown" at a science conference, caused a huge fuss, and was expelled. [manako.disgraced]
4882 AR                    public  Manako: Manako was ostracised for trying to warn people. [manako.ostracised]
4882 AR                    SECRET  Manako: The conference lost Manako the scientific community, but a few people did believe him. Some tried to discover the truth on their own, but lacking Sap, and unable to make it or get it, a lot of them eventually gave up. The group of people studying the Watcher around Manako is almost as old as the conference. [manako.the-circle]
4882 AR                    SECRET  Manako: About forty years ago (4881 AR) Manako proved it to himself privately: he treated a lens and saw the whole sky full of the Watcher. About thirty-nine years ago (4882 AR), within three years of being fired, he set off a canister of the chemical at the science conference, in a crowded hall, without warning anyone, having first checked that the Watcher was there. Eyes and tentacles writhed for as long as the dose held, and the room decided it was mass hallucination and that a colleague had gone off the deep end. (pencil) [manako.the-conference]
4882 AR                    SECRET  Doctor Rika: Doctor Rika was one of the few at Manako's conference who refused the "mass hallucination" explanation. She asked one good question and let it drop at the time, then spent the years since investigating alone, unbelieved, as atonement; she has thirty-nine years of notes. She and Nobu, who atones by funding the column, have never met. (pencil) [rika.refused-the-explanation]
4882 to 4920 AR            SECRET  Cicada: Before Aoi died, Manako's group was just scientists and people from the city who were being introduced to the idea that a giant alien thing, which couldn't be detected by magic, was hovering above the city. [cicada.the-group-before]
4882 to 4920 AR            SECRET  Manako: Ingredients were expensive. After the conference Manako stole lab supplies, lost another job over it, and made ends meet as a chemist for petty criminals: small jobs, done by a man who was not a bad person and didn't think of himself as a criminal. The real slide came after Aoi. [manako.petty-crime-chemist]
4917 AR                    SECRET  Aoi: Aoi joined Manako's group before there was any cult. She chose to believe him before he had shown her any proof, which meant he trusted her enough to start showing her the proof; once he showed it to her, she became a follower. She listened to him, understood him, and wanted to help him. [aoi.believed-before-proof]
4917 AR                    SECRET  Aoi: Aoi was Manako's wife. They met and fell in love only relatively recently, and married quickly. [aoi.met-and-married-quickly]
4918 AR                    SECRET  Aoi: Aoi was one of the first people to see the Watcher. Once she had, she understood that Manako was right, and from then on she was a force in the group: organising, helping, and generally a positive force. [aoi.saw-the-watcher]
4918 to 4920 AR            SECRET  Aoi: Aoi's involvement swelled the size of Manako's group: she was a natural organiser, and very good at bringing people into it. [aoi.grew-the-group]
4920 AR                    SECRET  Aoi: Aoi was Manako's wife. She was killed at the Envoy incident by Hori's first shot, by accident. The Directorate filed Aoi as "one deceased, unidentified". (pencil) [aoi.manakos-wife]
4920 AR                    SECRET  Cicada: Cicada began after the Envoy, about a year ago, out of Manako's grief. It wasn't a cult before then. [cicada.began-when]
4920 AR                    public  Cicada: The Envoy incident (Hori and Aoi), the first time things with Cicada escalated, happened about a year ago: recent enough that Hori still remembers it vividly and the city still has some memory of it. [cicada.envoy-when]
4920 AR                    SECRET  The column: The column has run for about a year, since the Envoy. [column.a-year-old]
4920 AR                    SECRET  The column: The column is a secret industrial plant in the city that makes Sap at industrial scale, running continuously, and pours it into the sky as a black column of nanoparticles that rises from the plant and spreads upward into the cloud, visible only through a lens, day and night. It is a working chimney, pouring food into the sky day and night: building material, not fuel. (pencil) [column.the-plant]
4920 AR                    SECRET  The Envoy: Manako was there, and broke down at the scene. Hori rushed Aoi to hospital, and in the confusion the group's members scattered, Manako with them. (pencil) [envoy.manako-broke-down]
4920 AR                    SECRET  The Envoy: The Envoy was the Watcher's first attempt to meet people and its first appearance in public (before it, only Manako's lab spill, his private proof and the conference). Its child, built to fit in but shaped like a disfigured doll, lurched into a public street to a meeting Manako's group had arranged. The gathering drew a crowd, and a lone police officer, Hori, came to the disturbance. Firing in fear, his first shot killed Aoi, Manako's wife, by accident, and then he fired on the Envoy. (pencil) [envoy.the-meeting-in-the-street]
4920 AR                    SECRET  The Envoy: The first shot accidentally killed Aoi. Then the police officer fired upon the Envoy, and when it was "killed" it disappeared into nanomachines, which meant there was almost no evidence of it existing afterwards. [envoy.the-shots]
4920 AR                    SECRET  The Envoy: Manako's group was investigated, but not in great depth. Magical investigators determined that magic wasn't used to summon a creature, and the trial fell apart: the event was unusual, and evidence was impossible to find after the fact. [envoy.the-trial-collapsed]
4920 AR                    SECRET  The Envoy: Two institutions looked at the Envoy incident. The police examined Hori's use of force; their court heard Aoi's name, and their file names the officer who fired. The Directorate took over the scene, and its report, written that day, filed her as "one deceased, unidentified", a fringe group's casualty not thought worth the paperwork; nobody went back to correct it. Because the police and the Directorate distrust each other, the Directorate has never seen the police file. (pencil) [envoy.two-institutions]
4920 AR                    public  The Envoy: There were two trials, because at first there were two crimes. The city accused Manako, Aoi and their group of summoning a dangerous creature into a public place; Hori was accused of using lethal force and potentially endangering citizens. Both sides were acquitted. [envoy.two-trials]
4920 AR                    SECRET  The Envoy: The Watcher learned one thing from the Envoy: when it shows itself, it is attacked. The bullets did not harm the swarm, only the body it had built for the meeting. From then on it hides until being seen costs it nothing, feeds, and defends what it makes. (pencil) [envoy.watcher-learned]
4920 AR                    SECRET  Hori: After his first shot hit Aoi and he fired on the Envoy, Hori rushed her to hospital, and couldn't save her. A court cleared Hori, and that is where he learned Aoi's name. Outside Manako's own circle, Hori is the one person who carried Aoi's name out of the court and kept it. Of the three ways to her name (Hori, the police record, a survivor of the old circle) he is the easiest, and the only one who will simply tell the party. He has been waiting ever since for somebody to ask. (pencil) [hori.after-the-shot]
4920 AR                    public  Hori: Hori was grilled at his trial. He feels extremely bad for what happened and how events unfolded, so much so that he quit the police force despite being found not guilty, out of a sense of honour. [hori.quit-out-of-honour]
4920 AR                    SECRET  Manako: Manako has worked for the crime lords for a full year, since Aoi died, giving in to their requests. They "helped him" during his grief, and so helped to turn him against the city and away from peaceful options. [manako.a-year-for-the-crime-lords]
4920 AR                    SECRET  Manako: After the Envoy Manako went through a trial of his own: the city accused him, Aoi and their group of summoning a dangerous creature into a public place. The trial collapsed, and he was acquitted. The police of Kurose have a slim file on him, which reveals nothing about the plot. [manako.arrested-after-the-envoy]
4920 AR                    SECRET  Manako: Manako watched the city kill one of the first representations of the Watcher and his wife or partner in the same moment. [manako.saw-it-happen]
4920 AR                    SECRET  Manako: Hori is not on Manako's list. Manako was present at Hori's trial and saw that this police officer was an honourable person who made a tragic mistake: as much as Manako would love to hate him, he can't. He also knows that Aoi would not have wanted her death to lead to revenge. [manako.why-not-hori]
about 1 month ago          public  Cicada: Some weeks before intake, Cicada clashed with the police on the harbour road, and Sap was released there. (pencil) [cicada.harbour-road-clash]

## 6. The story near, middle and far (the canon tool's own digest)

### The story, near, middle and far (canon f2b428b088cd2462, read 2026-11-14)

For you to read, not to recite. Ink is what Ingram has settled; pencil is a draft nobody has confirmed (often Claude's);
open is hers to decide. Never present pencil as settled, and never settle an open question in passing.
Canon holds 325 ink facts, 621 pencil and 105 open questions.

#### Near: where the table is (Chapter 1, Book I · Grunt Work)

##### Episode One: Mother's Maiden Name
- From Up Here · written, waiting for your read [episode-c1e1--from-up-here]
  The camera's view. Nobody is anywhere yet.
- The Road In (light) · written, waiting for your read [episode-c1e1--the-road-in]
  six envelopes reach six homes in one week, each stamped BROUGHT FORWARD in red. Learn: the letter orders every recruit to the Candidate Gate by 07:30 on Monday.
- Way In: By Ferry (light) · not written [episode-c1e1--way-in-ferry]
  the mainland ferry rounds the Directorate's island at first light on its way into Kurose harbour, and the deckhand, Soma Kitagawa, is the only person who talks to them. Learn: Soma names the sea wall, the Directorate's island across the causeway, and the gnoll statue in the harbour square (its plaque says…
- Way In: By Train (light) · not written [episode-c1e1--way-in-train]
  a crowded carriage. Two second-term candidates, Lucan Farrow and Obiajulu Eze, are going back for the new term, and an old soldier, Mr. Kishimoto, complains about the Directorate to anyone… Learn: this intake is early (the second-termers carry the BROUGHT FORWARD stamp too and were told to expect June); candidates whisper about the…
- Way In: By Tram (light) · not written [episode-c1e1--way-in-tram]
  the conductor, Mr. Hideo Tanabe, calls every stop in a sing-song and knows half his passengers by name. Learn: the mark is marine primer, drawn in one careful stroke, always at head height where a crowd waits. Tanabe says the marks…
- Way In: By Bicycle (light) · not written [episode-c1e1--way-in-bicycle]
  a newspaper boy, Wataru Hirose (Wata), races them down a lane; every dog in the district barks, except where the lane drops towards the harbour road, where they go silent… Learn: since spring no dog in the Flats will walk that street, and the birds and rats keep off its roofs. The harbour…
- Way In: By the Coast Road (light) · not written [episode-c1e1--way-in-coast-road]
  Daichi Moriyama drives a lorry of chandlers' crates into the city and is nervous; a police sergeant, Noguchi, stops him at the town end. Learn: the crates carry the Old Landing chandlers' stamp; the third is too light and clinks; the police do not search loads that…
- Way In: On Foot (light) · not written [episode-c1e1--way-in-on-foot]
  at a roadside shrine the keeper, Tokuji Tsuruta, is struggling to re-tie a storm-torn rope of paper wishes. Learn: the city treats cicadas as nearly holy because so much of its world is buried; the Directorate's dig is public and loud…
- The Candidate Gate (light) · not written [episode-c1e1--the-gate]
  all six reach the gate at the housing rows' only road entrance by 07:30, from six directions. Proctor Ito reads each name off the roster before they give it. Learn: the roster is always ahead of them; the other candidates are as nervous as they are.
- Intake Medicals · written, waiting for your read [episode-c1e1--intake-medicals]
  the gate sends every recruit to the infirmary queue, where the six meet and Lucan and Obi are waiting if they came by train. Learn: the six may discover it was all of them.
- Assembly · written, waiting for your read [episode-c1e1--assembly]
  the bell marches the intake to the drill hall. Learn: why the Directorate is in Kurose (the next rift will open here, and Minkai was told); who stands on the platform: the…
- School: First Period (light) · written, waiting for your read [episode-c1e1--school-first-period]
  Vetch marches Section Nine to the school block. Learn: the founders' names; the tram lines, the old town on the waterfront, the Slope.
- Kit Issue (light) · written, waiting for your read [episode-c1e1--kit-issue]
  the timetable says the quartermaster's stores. Learn: a second-term candidate in the queue murmurs "Section Nine gets the bubble", so the table will guess within seconds that the docket…
- School: Second Period (downtime) · written, waiting for your read [episode-c1e1--school-second-period]
  after the stores the timetable gives a free period. Learn: each choice pays off in the flood tunnel tonight (what lives in the drains, how the compactor's controls work, a rifle drill).
- The Errand (light) · written, waiting for your read [episode-c1e1--the-errand]
  the docket is due back at nineteen hundred and the pass lets them off the island on the 15:10 train. Learn: ask any local who has beaten the bubble before and the answer is the old man at the tea house, so the…
- The Instrument Maker (light) · not written [episode-c1e1--errand-instrument-maker]
  the docket names instrument makers, and the workshop on Gauge Lane is the nearest. Learn: on a success she names Manako at the tea house: "the first to come back and tell us how he would have…
- The Chandler's Row (light) · not written [episode-c1e1--errand-chandlers]
  ship's chandlers sell nautical levels, and Mrs. Okuda's stall is on the waterfront. Learn: the Old Landing chandlers' stamp is hers; crates with it leave by lorry for the Container Ground at night. She sells violet…
- The Noodle Stand (downtime) · not written [episode-c1e1--errand-noodle-stand]
  the nearest hot food is a stand at the foot of the Slope, and its owner feeds hungry cadets who sit down. Learn: the hand-chalked tally on the shutter ends in a small dog's head with a whistle, which means she pays a tug crew…
- The Tea House · not written [episode-c1e1--errand-tea-house]
  whoever they ask says Manako. Learn: how to win; Manako is kind; "keeping quiet gets to be a habit", his opinion of the Directorate.
- The Hearing · not written [episode-c1e1--errand-hearing]
  Vetch reports the refusal, and the Deputy Director hears every refused order from a new intake himself, the same day, in his office. Learn: it goes on their file, and if they prove right that goes on it too, in his hand.
- The Train Back (downtime) · written, waiting for your read [episode-c1e1--the-tram-back]
  the 17:30 island train across the causeway, and the stores hatch closes at nineteen hundred. Learn: Nobu does not read what he is handed.
- Canteen (light) · written, waiting for your read [episode-c1e1--canteen]
  supper at the evening sitting in the Long Hall. Learn: Taka is warm and wants them to do well; the Young One is friendly and curious.
- The Walk Down (light) · written, waiting for your read [episode-c1e1--the-walk-down]
  Vetch's order. Learn: the job is to power the drainage line, clear the compactor feed and report when it runs.
- Flood Tunnel Clearance · written, waiting for your read [episode-c1e1--flood-tunnel]
  down the ladder from the quay. Learn: the crates carry the Old Landing chandlers' stamp and hold untaxed goods and blank customs forms; someone is smuggling through the Directorate's…

##### Episode Two: Scheduled Exercise
- As Discussed (light) · old draft [episode-c1e2--as-discussed]
  a note at reveille orders Section Nine to Vetch's office. Learn: Vetch is saving face.
- The Board (light) · old draft [episode-c1e2--the-board]
  Vetch has posted the fortnight on a board in the yard.
- School: Period One (downtime) · old draft [episode-c1e2--school-period-one]
  Choose (each player picks one, so the table splits): the history of First Impact with the history teacher, who says "I don't know" plainly when he does not, or civil… Learn: either pays off on Day 3; the civil defence lesson lets a player tell a drill siren from a real alert.
- Slack Water (light) · old draft [episode-c1e2--slack-water]
  Vetch's first job, scraping and repainting a stretch of the sea wall on the island's north-east side before the tide turns. Learn: the marks are older than anyone thought and use the same marine primer; something the smugglers carry ended up in the sea…
- School: Period Two (downtime) · old draft [episode-c1e2--school-period-two]
  Choose (each player picks one): field medicine with Doctor Mordant, who took their blood the day before, or civics with the Transparency Advocate, who tells a recruit exactly what can… Learn: what an order may require; what a blood screen is for (only if they ask the right question).
- The Long Afternoon (downtime) · old draft [episode-c1e2--the-long-afternoon]
  the first free quarter of the fortnight.
- The Override · old draft [episode-c1e2--the-override]
  an order reaches evening muster from above Vetch's head. Learn: they will be sent into the city on police and gang business. Nobody tells them whose idea it is, and they will…
- The Night Off (downtime) · old draft [episode-c1e2--the-night-off]
  at the Lantern a Salt Dogs collector, Shige, is asking its keeper Kiku for "harbour money"; stepping in makes the gang notice them, and not stepping in costs Kiku. Learn: the gangs lean on the places they like.
- Zero Six Hundred (light) · old draft [episode-c1e2--zero-six-hundred]
  reveille; the canteen at six, with nobody in it but Taka, who is there on purpose because somebody told him what they are doing today.
- Familiarisation (light) · written, waiting for your read [episode-c1e2--familiarisation]
  seven o'clock, Hangar Two. Learn: what their own machine does, every ability simple enough to pick up at once; Gen 1 Frames are clanky; through the shutter…
- The Walk Out (light) · written, waiting for your read [episode-c1e2--the-walk-out]
  the hangar doors open onto the training grounds, and the firing range runs from there to the bullet catcher on the island's north-east edge. Learn: the crew chiefs are on their side; Vetch is not; the voice on the net can be trusted.
- The Exercise (light) · written, waiting for your read [episode-c1e2--the-exercise]
  the bullet catcher at the end of the range, on the island's edge, facing the open ocean to the north-east. Learn: what their machines can do.
- Unidentified Contact · written, waiting for your read [episode-c1e2--unidentified-contact]
  a target float that does not sink when it is hit, and the water under it standing up. Learn: nobody on the island knows what these things are.
- First Contact · written, waiting for your read [episode-c1e2--first-contact]
  three things on the move, and nobody else close. Learn: nothing the party beats dies; the creatures feel unknown, not evil.
- After the Fight (light) · written, waiting for your read [episode-c1e2--after-the-fight]
  the slick has drained and the water is still. Learn: they were heroes, and everybody saw.
- The Dressing Down · written, waiting for your read [episode-c1e2--the-dressing-down]
  the hangar apron, in front of the crews who were cheering. Learn: Vetch will never give them credit; they are going before the Deputy Director.
- The Plot Room (light) · written, waiting for your read [episode-c1e2--the-plot-room]
  Vetch has to collect the contact report from the Plot Room on the way. Learn: the voice they trusted is on their side; the Directorate already wonders whether the cult did this, because of their own report.
- The Hammer · written, waiting for your read [episode-c1e2--the-hammer]
  the waiting room outside the Deputy Director's office, on the top floor of the Administrative Block. Learn: the Deputy Director tells them they were wrong, that he would give the same order again, and that he is glad they…
- The Names Are Still Up (downtime) · written, waiting for your read [episode-c1e2--the-names-are-still-up]
  Hangar Two after dark, an hour after the office.

##### The night's rest
- 12 rest scenes (The General Hospital, An Early Night, The Bathhouse, The Shrine Gate, The Crew Mess, The Card Game, The Rumour Mill, The Roof, The Night Observer, The Night Shift, The Paper Lantern, The Magic Show)

#### Middle: the rest of Book I · Grunt Work (chapters 1 to 4)

- The question: What is attacking the city?
- The party: Recruits in the section nobody wants, driving converted diggers.
- Rank: Recruits to Duty Section (Clearance 0 to 2).
- Their jobs: Assigned in Episodes One and Two. From Chapter 2 the party chooses the order of its leads from a board, and the Plot Room calls it in whatever it chooses.
- Against them: Vetch's paperwork. The Watcher's first children, which can only form where Cicada has released Sap, so every attack looks like the cult's work. Five gangs, each selling the cult one service. The cult's own answers to the investigation: Kiri's card, the Fixer, and the Soldier's squad, which doesn't kill.
- What the Watcher knows: Things that move are alive; Frames matter.
- Manako: Patient: kind, for real. A patient man's children are aimless.
- The breather: The night off, and school.
- It ends: The party is at the square before the creatures form, the official story cracks, they are moved out from under Vetch, and Gen 2 is offered.

##### Chapter 2 · The Fortnight (Cadets, Clearance 1) [chapter-02]
The table learns: The official line: cultists summon these things. Nothing that's beaten dies.
The response roster starts calling. Every contact is somewhere the cult has been, the Directorate says the cult is summoning these things, and the evidence agrees. Chapter 2 is the first chapter run as a board. Each scene's note says why the table comes to it (Arrive), what the players do (Do or Choose), what they learn (Learn), and where it leads (Next). The players choose the order of the…
Scenes (11): The Morning After · The Case Board · Civil Assistance: The Tug Yard · The Fish Market · The Detention Annex · The Registry Counter · The Police Liaison Office · The Booking Counter · The Tea House Again · The Lantern, Shuttered · The Report
Beats: 19

##### Chapter 3 · Retrofit (Cadets, Clearance 1) [chapter-03]
The table learns: Every Breaker goes for the same weak point. The Cadre knows their section's name.
The party turns their diggers into fighters, meets Cicada's armed Cadre for the first time, and watches Taka make a choice. Chapter 3 is run as a board again. The Works Yard is the Plot Room's call and comes whatever the players do; the rest are leads they take in any order. This is the chapter where the cult starts answering the party's investigation.
Scenes (11): The Refit · The Case Board · Civil Assistance: The Blue Pigeon · The Works Yard · Kiri's Card · Kiri's Show · The Counting House · The Ambush · The Police Interview · Visiting Taka · What It Studied
Beats: 16

##### Chapter 4 · Irregular (Duty Section, Clearance 2) [chapter-04]
The table learns: It watches a place before it forms there, which isn't how summoning works.
The party learns to predict where the next one will form and gets there first, finds out what their blood screen meant, and is offered Gen 2. Chapter 4 is the last of Book I. It opens as a board, because the party now has Clearance 2 and can send itself to a contact; it closes on one fixed day, the day the party is at the square before the…
Scenes (12): Duty Section · The Case Board · The Discredited Papers · The Scrapyard · The Hired Crowd · The Booking Office · Interview Nozomi · What Irregular Means · The Tarp · Getting There First · The Square · Out From Under
Beats: 14

#### Far: the five Books

##### Book I · Grunt Work, chapters 1 to 4 (the table is here) · pencil
- The question: What is attacking the city?
- Their jobs: Assigned in Episodes One and Two. From Chapter 2 the party chooses the order of its leads from a board, and the Plot Room calls it in whatever it chooses.
- What the Watcher knows: Things that move are alive; Frames matter.
- Manako: Patient: kind, for real. A patient man's children are aimless.
- It ends: The party is at the square before the creatures form, the official story cracks, they are moved out from under Vetch, and Gen 2 is offered.
- Chapters:
  - 1. the plan
  - 2. The Fortnight: The official line: cultists summon these things. Nothing that's beaten dies.
  - 3. Retrofit: Every Breaker goes for the same weak point. The Cadre knows their section's name.
  - 4. Irregular: It watches a place before it forms there, which isn't how summoning works.

##### Book II · The Big Leagues, chapters 5 to 8 · pencil
- The question: Who is doing it?
- Their jobs: Assigned, but the method is theirs.
- What the Watcher knows: Frames have pilots; pilots have people.
- Manako: Patient, then Delighted: someone finally takes him seriously. A delighted man's children are showy.
- It ends: Down in the dig, with the search ship and the thing coiled around it.
- Chapters:
  - 5. Inside: An attack with no Sap anywhere. The summoning theory breaks.
  - 6. The Show: The first look: eyes on stalks over the whole city. Perhaps a voice in a museum case.
  - 7. The Test Pilot: Someone reads their plans. The statue is right and the pictures are wrong.
  - 8. The Second Excavation: It's in the ground too, wrapped around the ship. Something came out of the ship that the Directorate fears more…

##### Book III · The Reel, chapters 9 to 12 · pencil
- The question: What is it?
- Their jobs: Only the problem is given. The goal is theirs to set.
- What the Watcher knows: There are institutions; the party's own tactics.
- Manako: Delighted, then Cornered: he learns he was only ever a subcontractor, and accepts becoming a monster. A cornered man's children are wasteful.
- It ends: With the accusation, which is the players' to make, and with knowing what the Watcher is.
- Chapters:
  - 9. The Column: What Sap is. Roughly how fed the thing is. A client called Croglang.
  - 10. The City Sees: It feeds on alarm. A mitflit strike. A killing.
  - 11. What It Was For: The truth: a ship's broken eyes. The Envoy was a greeting. How they fight is what it becomes.
  - 12. The Accusation: Cicada's author. Killing him cuts the only rope. Money above the crime lords.

##### Book IV · The Promise Comes Due, chapters 13 to 15 · pencil
- The question: Can it be stopped?
- Their jobs: Many at once, with finite means. They choose which.
- What the Watcher knows: There are people; it can feed itself; it can build what its makers built.
- Manako: Decided closer to the time. As drafted: Frightened, then broken, and a frightened man's children are enormous and incoherent.
- It ends: With the rift open over the city, and a ship lifting.
- Chapters:
  - 13. The Deepest Vault: The Watcher now has the exotic matter.
  - 14. The Makers: It doesn't need anyone now, and it's building something.
  - 15. Second Impact: The answer is on the mitflit home world.

##### Book V · The Long Way Home, chapters 16 to 20 · pencil
- The question: What do we do with it?
- Their jobs: Theirs to set.
- What the Watcher knows: Whatever the party taught it.
- Manako: Decided closer to the time.
- Deliberately loose: The home world is Ingram's, and so is the ending. No spaceship combat: every fight is at personnel scale or Frame scale.
- Chapters:
  - 16. Lift: What the ship is for.
  - 17. Derelicts: Why ships fall at Golarion.
  - 18. Landfall: Hers to decide.
  - 19. The Problem at Home: Hers to decide.
  - 20. The Return: What it has learned from them.

#### The threads (what moves whether or not the party looks)

##### The Watcher (a front: it acts on its own clock) [the-watcher] · pencil
- Wants: To observe, and so to grow, to observe more.
- If nobody stops it: A weapon it doesn't understand tears the sky over Kurose open, and it stays, still escalating, with no malice and no limit.
- Book I: Three strange, flowing children (Episode Two); children that hunt whatever moves (Chapter 2); Breakers that go for the same joint on every machine (Chapters 3 and 4); at the Square the party is there before they form. In Book I they form only where Sap was released.
- Book II: Seekers, then G4s: their machines, then their people; it watches the convoy (Chapter 8).
- Book III: The Directorate itself, then the Reel.
- Book IV: People-shaped; has taken the exotic matter, found gone in Chapter 13; feeds itself; builds a weapon (Chapter 14); Second Impact (Chapter 15).
- Book V: Still over Kurose, still escalating; its fate is open.

##### Manako and Cicada (a front: it acts on its own clock) [manako-and-cicada] · pencil
- Wants: To be believed: make the city look up and see what is in its sky.
- If nobody stops it: The city looks up, and he learns he has been feeding the thing whose first hello killed his wife.
- Book I: Patient. Manako is kind to the party and asks for nothing; the Faithful are educated and kind and help strangers up; the cult answers the investigation by persuading (Kiri's card), obstructing (the Fixer) and ambushing (the Soldier); its logistics are a booking office.
- Book II: Patient, then Delighted.
- Book III: Delighted, then Cornered.
- Book IV: Decided closer to the time; drafted as Frightened, then broken.
- Book V: Decided closer to the time.

##### The four lieutenants [the-lieutenants] · pencil
- Book I: Kiri's card and show and the Soldier's ambush (Chapter 3); the Fixer at the booking office and the masked Young One at the heist (Chapter 4); the Young One is a friendly pilot from Episode One and rescues the party in Episode Two.
- Book II: Kiri, at her show (Chapter 6).
- Book III: Each hands over the next step: the Fixer's books (Chapter 9), the Soldier's arrest (Chapter 11), the Young One unmasked and Kiri's succession (Chapter 12).
- Book IV: Whoever is still free, at Second Impact (Chapter 15).

##### Baldwin and organised crime [organised-crime] · pencil
- Book I: Five gangs, each with its own flavour: the Salt Dogs (Chapter 2), the Brass Choir and the Hanko Men (Chapter 3), the Rust Saints and the Sakura (Chapter 4). Each sells the cult one service, and the weapons no Golarion workshop could have made first appear at the Scrapyard (Chapter 4).
- Book II: Mitflits missing from the gathering.
- Book III: Croglang; money above the crime lords: where the crime thread ends.
- Book IV: May step out (parked).
- Book V: Open.

##### Abraxas [the-demon] · pencil
- Book I: Unmentioned.
- Book II: Unmentioned.
- Book III: Unmentioned.
- Book IV: Gets out, beside the Watcher.
- Book V: Separated from it, or not.

##### The founders [the-founders] · pencil
- Book I: Shucks, from day one.
- Book II: Hyuck, hidden; Anabala arrives; Rupiah on Founding Day.
- Book III: Hyuck unmasked; First Impact was theirs, and the Watcher is news to them.
- Book IV: Anabala at the vault.
- Book V: Who goes, and who stays.

##### Rand's paper trail [rands-paper-trail] · pencil
- Book I: On paper: the countersignature (Episode One), the vial (Episode Two), the Registry slip (Chapter 2) and a file reference left on their desk (Chapter 4).
- Book II: Unseen.
- Book III: Its archive reaches the sceptics (Chapter 11).
- Book V: A stowaway; the archive published.

##### The Directorate [the-directorate] · pencil
- Book I: Vetch and his paperwork; the official line, that cultists summon the things; the Deputy Director's hearing; the Comms Officer's care.
- Book II: The Deputy Director; it reads their mail; the convoy under lockdown (Chapter 8).
- Book III: The Commander; the sirens; the ban on lenses.
- Book IV: Its leadership falls to them.
- Book V: The people who stay and hold the city.

##### The mayor and the police [the-mayor-and-the-police] · pencil
- Book I: The order naming the six (Episode Two) and the City Liaison Office's requests (Chapters 2 and 3), with the mayor unnamed; the police and the Directorate work together on raids, uneasily; Inspector Sumida is the police's face; the police break up demonstrations.
- Book II: Not placed.
- Book III: The heists are timed to draw the police away (Chapter 10); the police file on Hori, if they can be persuaded (Chapter 11).
- Book IV: Not placed.
- Book V: Not placed.

##### The mitflits and the gathering [the-gathering] · pencil
- Book II: The gathering arrives, led by Anabala; some go missing (Chapter 6).
- Book III: Bobbin's sit-in (Chapter 10).
- Book IV: They split over going home (Chapter 13); the ship lifts with them aboard (Chapter 15).
- Book V: The voyage, and the home world.

##### Section Nine [section-nine] · pencil

#### The questions the players will ask

- Who was the woman filed as unidentified? [aois-name] · 3 roads
  Raised in chapter-11; answerable in chapter-11.
  The answer: Aoi was Manako's wife. She was killed at the Envoy incident by Hori's first shot, by accident. The Directorate filed Aoi as "one deceased,…
- Are the cultists summoning them? [are-the-cultists-summoning-them] · 3 roads
  Raised in episode-c1e2--first-contact; answerable in episode-c4e2--the-square.
  The answer: The Watcher's attention gathers at a place before anything forms there, which is not how summoning works.
- Can it be stopped? [can-it-be-stopped] · 3 roads
  Raised in chapter-12; answerable in chapter-15.
  The answer: By Book III the party knows three things that pull against each other: the thing over the city isn't evil; the only person who…
- How did First Impact happen? [how-first-impact-happened] · 3 roads
  Raised in chapter-11; answerable in chapter-11.
  The answer: The four caused it, by accident: they fumbled a container of exotic fuel on the cargo deck of a crashed generation ship at Kortos,…
- What do we do with it? [what-do-we-do-with-it] · 2 roads (only 2 roads: the three-clue rule wants three)
  Raised in chapter-15; answerable in chapter-20.
  The answer: What becomes of the Watcher in the end isn't planned yet, and gets built as the ending gets closer.
- What does "irregular" mean? [what-irregular-means] · 2 roads (only 2 roads: the three-clue rule wants three)
  Raised in episode-c1e1--intake-medicals; answerable in episode-c4e1--what-irregular-means.
  The answer: Some people carry a heritable marker in their blood. Only people who carry it can pilot the newer, second-generation Frames. All six of the…
- What is attacking the city? [what-is-attacking-the-city] · 3 roads
  Raised in episode-c1e2--first-contact; answerable in chapter-05.
  The answer: In Book I the Watcher's children can form only where Sap has been released, so every attack looks like the cult's work. From Book…
- What is it? [what-is-it] · 3 roads
  Raised in chapter-10; answerable in chapter-11.
  The answer: The Watcher is the generation ship's eyes without the ship's mind: its navigation and sensor system, torn out of the ship at First Impact…
- What is Sap? [what-is-sap] · 3 roads
  Raised in chapter-07; answerable in chapter-09.
  The answer: Sap is the generation ship's stock of raw material for its repair nanites. It isn't fuel, and it has nothing to do with exotic…
- What is it building? [what-it-is-building] · 3 roads
  Raised in chapter-13; answerable in chapter-14.
  The answer: The second rift is a weapon the Watcher builds from exotic matter, without understanding what it can do.
- What really happened at the Envoy incident? [what-the-envoy-was] · 3 roads
  Raised in chapter-02; answerable in chapter-11.
  The answer: The Envoy was the Watcher's first attempt to meet people and its first appearance in public (before it, only Manako's lab spill, his private…
- What do the violet marks mean? [what-the-violet-marks-mean] · 2 roads (only 2 roads: the three-clue rule wants three)
  Raised in episode-c1e1--way-in-tram; answerable in chapter-04.
  The answer: The stencils mark where Cicada will gather next: always at head height, never facing a road.
- What's under the tarp in Hangar Four? [whats-under-the-tarp] · 1 roads (only 1 road: the three-clue rule wants three)
  Raised in episode-c1e2--familiarisation; answerable in episode-c4e1--the-tarp.
  The answer: There is a second kind of Frame, Anabala's, built from actual mitflit technology.
- Who is doing it? [who-is-doing-it] · 3 roads
  Raised in chapter-05; answerable in chapter-08.
  The answer: The search ship has been calling for its sister ever since it crashed, and the call is what drew the Watcher across the world.
- Who is Rand? [who-is-rand] · 3 roads
  Raised in episode-c1e1--flood-tunnel; answerable later.
  The answer: Shucks's right hand is a prosthetic. His real right hand, Rand, is a detached familiar loose in the city, and he doesn't know where…
- Who is the girl in the news? [who-is-the-girl-in-the-news] · 2 roads (only 2 roads: the three-clue rule wants three)
  Raised in episode-c1e1--canteen; answerable in chapter-06.
  The answer: The girl on the phone-in is Shinobu Kudo, and the caller is her father, Kudo. She comes back into the story much later.
- Who reads what they write? [who-reads-what-they-write] · 3 roads
  Raised in chapter-05; answerable in chapter-08.
  The answer: Two readers have the party's messages, the Directorate and the Watcher, and neither knows about the other.
- Who wrote Cicada? [who-wrote-cicada] · 6 roads
  Raised in chapter-09; answerable in chapter-12.
  The answer: Manako founded Cicada. The Directorate has never linked the tea-house owner to the cult, and the party must make both discoveries themselves: that Cicada…
- Why does it fight the way they do? [why-it-fights-like-them] · 3 roads
  Raised in chapter-03; answerable in chapter-11.
  The answer: How the party fights teaches the Watcher how to fight: gentle or brutal, careful or wasteful. It learns its method from them, never its…
- Why do the dogs keep away? [why-the-dogs-keep-away] · 1 roads (only 1 road: the three-clue rule wants three)
  Raised in episode-c1e1--way-in-bicycle; answerable later.
  The answer: Dogs, birds and other animals sense the Watcher's swarm, perhaps as a high buzzing that upsets them, and go anywhere else.
- Why was the intake brought forward? [why-the-intake-came-early] · 3 roads
  Raised in episode-c1e1--the-road-in; answerable in episode-c2e1--the-detention-annex.
  The answer: This year's intake was brought forward two weeks because Nozomi, the pilot expected to fly first, refused the draft after a magic show.
- Why does the lens mostly not work? [why-the-lens-fails] · 1 roads (only 1 road: the three-clue rule wants three)
  Raised in chapter-06; answerable later.
  The answer: A lens always works. What varies is whether the Watcher is attending that place, and how densely: DC 18, plus a hidden +0 to…
- Why do the cultists help strangers up? [why-they-help-strangers] · 3 roads
  Raised in chapter-02; answerable in chapter-11.
  The answer: Followed far enough, the cultists lead directly to Manako. Cicada's origins are non-violent: Manako's original aims and process were peaceful. On the way, the…

#### What waits on Ingram

##### Needed now (1)
- The Directorate: What the Directorate calls the Watcher's children, on the radio and in its paperwork. [directorate.word-for-the-children]
  a) a word not yet proposed
  Needed: after Episode Two.

##### Later, and ethereal: after this chapter (D114) (44)
- Kurose: When the mass exodus begins is not decided. Ingram's vision has the city becoming "a mass of people heading for somewhere else" as soon as the next attack and the one after comes, while Book I is planned as a case played in a city that still goes to work. [kurose.exodus-begins]
  a) In Chapter 2, after the next attack or two: Book I becomes a case played against a leaving city
  b) A trickle from the first fight and a surge at the end of Book I, when the official line cracks and the duty lance rolls into the streets
  c) Not until Book III, with the lens panic and the sirens
  Needed: before Chapter 2 is written.
- Nozomi: What Nozomi actually says if the interview is handled well is not scripted. [nozomi.what-she-says]
  Needed: before Chapter 2 is written.
- The Watcher: G1, the Watcher's first new kind of child (Chapters 2 and 3), learning that things that move are alive: cut, and still to design before Chapter 2 is written. Whatever it is, it forms only where Sap has been released, like everything in Book I. [watcher.g1]
  Needed: before Chapter 2 is written.
- Taka: Taka's age, exact role or rank, and how much real Frame time he has are not decided. Nor is what is behind the beat of silence at "hydraulic compensation" (a story, a loss, nothing dramatic), nor whether he has an arc of his own after Chapter 3. [taka.particulars]
  a) a story
  b) a loss
  c) nothing dramatic
  Needed: before Chapter 3 is written.
- The Watcher: Why the Watcher starts probing the city's defences when it does is not decided, and whether it is tied to Manako's own arc or is a separate, more independent escalation. Whatever the cause, nobody knows it exists until the party uncovers it. [watcher.probing-cause]
  a) tied to Manako's arc and the Sap he supplies
  b) its own escalation, from its children's learning
  c) the search ship's call growing louder under the dig
  Needed: before Chapter 3 is written.
- Frames: What people call the second-generation Frames is not decided: a name that works as Directorate paperwork and as something a pilot would say out loud. "Gen 2" and "second-generation" are working labels. [frames.gen-2-name]
  Needed: before Gen 2 is offered, at the end of Chapter 4.
- Hyuck: Hyuck's protocol, a Gen 2 thing still to be pinned down. [hyuck.protocol]
  Needed: before Gen 2 is offered, in Chapter 4.
- Section Nine: Jamie and Anne need flashback characters of their own, for the flashbacks between Books. [party.flashback-characters]
  Needed: before the first flashback, late in Book I.
- The Directorate: What it means for a candidate who refused the screen at the intake medical, and what the Directorate does about it, is not decided. Until it is, their card still says Section Nine. [directorate.what-a-refusal-means]
  a) nothing, until they sit in a Gen 2 and it won't take them
  b) Shucks tests them quietly some other way
  c) the Directorate asks again, by order, once they matter
  Needed: before Gen 2 is offered, in Chapter 4.
- Anabala: When and how the party first meets Anabala in play is a structural decision still open, since she is the only complete source on the mitflits and the ships. [anabala.first-met]
  a) with the gathering in Chapter 6
  b) earlier, on the base
  c) as one of the students
  Needed: before Book II is prepared.
- Cicada: Cicada may later take a real interest in the party's own Frames: the Watcher's fixation on genuinely alien-sourced technology, misread through Cicada's own theology that attention means significance. It is a hook, not a plotted beat: when and how the cult acts on it is not written. [cicada.interest-in-the-frames]
  a) the cult goes after the Gen 2s
  b) the cult watches them and does nothing yet
  c) cut it
  Needed: before Book II is written.
- Mother: Whether a small piece of Mother is in every Gen 2 Frame is not decided. If it is, it is the likeliest mechanism for the temptation to use the Watcher's eyes. [mother.in-every-gen-2]
  a) a piece of her is in every Gen 2
  b) none is
  Needed: before Book II is prepared.
- Nozomi: Whether Nozomi reappears as an active figure is not decided, nor whether she knows what happened to the pilot who took her seat, or has feelings about it. [nozomi.reappears]
  a) ally
  b) complication
  c) recruited fully into Cicada
  d) a closed backstory-only thread
  Needed: before Book II is prepared.
- Shinobu Kudo: Whether "becoming something" has a decided endpoint, or stays an open, unsettling process throughout, is not decided. [shinobu.becoming-endpoint]
  a) it has an endpoint
  b) it stays open
  Needed: before Book II is prepared.
- The stray: Whether the stray can be seen is not decided. The older notes call it an invisible companion that follows one character around waiting to be fed, but the children the Watcher builds from Sap are solid and visible to anyone. [stray.visible]
  a) invisible to everyone but its keeper
  b) visible to everyone
  Needed: before Chapter 5.
- Mother: Whether the fragment really speaks, whose voice it is, and who it talks to, is not decided. It is needed before Chapter 6, when the fragment is first seen. [mother.voice]
  a) it speaks, as Mother, to anyone who listens
  b) it speaks only to carriers of the marker
  c) it stays silent until Chapter 11
  Needed: before Chapter 6 is written.
- Shinobu Kudo: Whether the Directorate actually understands what is happening to Shinobu, or holds her on instinct and precaution alone, with no comprehension of the colony, is not decided. [shinobu.does-directorate-understand]
  a) they understand
  b) precaution only
  Needed: before Chapter 6 is written.
- William Charles Baldwin: Where Baldwin's workshops are in Kurose, and how many mitflits are in them, is not decided. [baldwin.workshops-where]
  Needed: before Chapter 6 is written.
- Deep Storage: When the party goes down into the Cold Storage vault is not decided. Ingram's words are "towards the half way point of the adventure"; the plan has it at Chapter 13 of 20, after the accusation of Manako. [deep-storage.dive-when]
  a) Chapter 13, as planned, with the matter taken some chapters earlier so the loss has been growing unseen
  b) Chapter 10 or 11, so the table knows for several chapters that the matter is gone and the Watcher has it
  Needed: before Book III is written.
- Nobu: Whether Nobu knows whose organisation launders the money is open. [nobu.knows-whose]
  a) he knows it's Manako's
  b) he doesn't
  Needed: before Chapter 9 is written.
- Shinobu Kudo: Whether the colony counts as one of the Watcher's children, and so whether, given a new purpose, it could start making Sap of its own, is raised and not decided. That is the moment the runaway begins, which would put her at its centre. [shinobu.a-child-of-the-watcher]
  a) yes, she is at the centre of the runaway
  b) no
  Needed: before Book III is prepared.
- The Fixer: How much of the crime lords' organisation the Fixer can see is not decided. [the-fixer.how-much-he-sees]
  a) he sees the names
  b) he sees only the routes
  c) he has never looked
  Needed: before Chapter 9 is written.
- William Charles Baldwin: Whether Nobu, the Fixer or anyone else in Cicada knows whose organisation they are dealing with is not decided. [baldwin.nobu-knows]
  a) nobody knows
  b) the Fixer sees more than he says
  c) Nobu knows
  Needed: before Chapter 9 is written.
- Bobbin: Whose machine Bobbin sits in is not decided. It must never be a player's own: nothing in this campaign takes a player's machine or character away from them. In a Gen 1 Frame, which has no living core, why he can't be pulled out without being killed needs a reason of its own; in a Gen 2, the wild mitflits' discomfort around Gen 2 could be part of the price he pays for the strike. Either way the discomfort isn't resolved quickly. [bobbin.whose-machine]
  a) a combat-corps Frame the city needs
  b) the search ship's own seat, so it can never be flown as a weapon
  c) a Gen 2, the discomfort part of his price
  Needed: before the sit-in is written, Chapter 10.
- Aoi: Aoi's ancestry is not decided, nor where she came from before she met Manako. [aoi.who-she-was]
  Needed: before Chapter 11 is written.
- Hori: Whether Hori ever learned who the broken man in the street was. Probably not: he was keeping Aoi alive, and in the confusion the man was gone. Manako stood his own trial and sat in court at Hori's, so Hori may have seen him there. Either way, no one points the party at Manako. [hori.knew-the-man]
  a) he never connected the man in the street with the man in court
  b) he saw him at the trials and knows his face
  c) he knows his name
  Needed: before Chapter 11 is written.
- Hori: Hori's voice, and where he lives now, are not written yet. [hori.voice-and-home]
  Needed: before Chapter 11 is written.
- Hori: Whether Hori knows what the Envoy really was, or has spent the year since not letting himself think about it. [hori.what-he-knows-of-the-envoy]
  a) he knows it came to a meeting, and no more
  b) he has worked it out
  c) he won't let himself think about it
  Needed: before Chapter 11 is written.
- Shucks Mordant: How Rand communicates beyond writing, what else it has learned wandering the city, what its theory and archive contain, and when the party first meets it face to face are not decided. [shucks.hand-communicates]
  Needed: before Chapter 11 is written.
- Manako: When Manako learns that the crime lords timed his demonstrations, whether he learns about Nobu in the same conversation or a different one. [manako.learns-about-nobu]
  a) in the same conversation
  b) in a different one
  c) never
  Needed: before Chapter 12 is written.
- Shucks Mordant: Whether Shucks knows that Manako counts him among those who wronged him, whether he remembers Manako at all, and what his role in supervising the dismissal actually was (a direct decision, a signature on someone else's) are not decided. Either reading is real: routine business that barely registered for him, or something that weighs on him. He mustn't be written guilty the way Nobu is. [shucks.knows-hes-a-target]
  a) he knows and has let it be
  b) he doesn't remember Manako at all
  c) it weighs on him
  Needed: before Chapter 12 is written.
- Anabala: What Anabala's way home for her people actually is has not been decided. [anabala.way-home]
  a) the search ship under Kurose, which lifts in Chapter 15
  b) the shuttle under Kortos
  Needed: before Book IV is prepared.
- Manako: Where Manako is in Books IV and V, and whether he's alive, is decided closer to the time, from how the table treated him. [manako.books-iv-and-v]
  a) frightened, then broken: shown the truth in Chapter 14, not told it
  b) helpful, if the party befriended him or turned him from violence
  c) already dead
  Needed: as Book IV is prepared.
- The generation ship: What the jungle mitflits meant to do with the shuttle the fuel was for, and whether they knew how dangerous the fuel was, is not decided. Nobody has said the obvious reading, a shuttle to fly home or to go for help, so it isn't assumed. [generation-ship.fuel-purpose]
  a) to fly home
  b) to go for help
  c) something else
  Needed: before the shuttle is used in a scene, Book IV.
- The generation ship: Whether the shuttle under Kortos matters again, perhaps as Anabala's way home, is not decided. It is needed before Book IV. [generation-ship.shuttle-matters]
  a) it matters again, as Anabala's way home
  b) it stays buried, a loose end of the old campaign
  Needed: before Book IV is prepared.
- The rift at Kortos: What exactly Sarenrae sent the four back from Nirvana with, to close Kortos, is not decided. It belongs to the Book IV flashback, and it closes the old campaign, which ended in Nirvana. [rift.sarenrae-sent]
  Needed: before the Book IV flashback is written.
- William Charles Baldwin: When Baldwin steps out, and how he has lived this long, are parked. He could step out at the deepest vault in Chapter 13. [baldwin.reveal]
  a) at the deepest vault, Chapter 13
  b) later in Book IV
  c) in Book V
  d) never, in this campaign
  Needed: before Book IV is prepared.
- The Watcher: A fourth pull, the temptation to use the Watcher's eyes in Chapter 14, is on hold until it has a mechanism; the likeliest is a piece of Mother in every Gen 2. The offer could come from Abraxas, the Directorate's own engineers, or Manako, broken. It would be the most useful thing the Directorate ever had, and the Watcher would learn from how they used it. [watcher.the-temptation]
  a) give it a mechanism, the likeliest a piece of Mother in every Gen 2
  b) cut it
  Needed: before Chapter 14 is written.
- The second rift: What sets the weapon off is open. The table's choices can move it, never stop it. [second-rift.what-sets-it-off]
  a) the Watcher uses it when it's cornered
  b) it goes off by accident
  c) someone strikes at the violet knot first and the Watcher fires back, which is what Manako fears
  Needed: before Chapter 15 is written.
- Abraxas: Whether Abraxas is separated from the Watcher in the end is not decided. [abraxas.in-the-end]
  a) separated from it
  b) still beside it
  Needed: as Book V is prepared.
- The mitflit home world: The home world has a unique, extreme problem of its own, and the answer to both crises lives there. What the problem is, is not decided: Book V is built to wait for it. [mitflit-home-world.the-problem]
  Needed: as Book V is prepared.
- The mitflits: What the wild mitflits find on the home world, and what the High mitflits make of them, is not decided. [mitflits.what-the-wild-find]
  Needed: as Book V is prepared.
- The mitflit home world: Why ships fall on Golarion is not decided. Ingram's working hypothesis, marked "perhaps": something about Golarion both draws the mitflits and is deadly to exploring ships, perhaps its gods, jealous of their domain, who foresaw that mitflits landing and spreading freely would change the world in ways they didn't want. The mitflits weren't conquerors: they saw a place to live, perhaps without understanding gods or a territorial domain at all. Open with it: which gods, how they bring ships down, and whether anyone in the campaign ever learns it. [mitflit-home-world.who-fells-ships]
  a) Golarion's gods, jealous of their domain
  b) something else about Golarion
  c) never explained in the campaign
  Needed: before the voyage's derelicts are written, Chapter 17.
- The Watcher: What becomes of the Watcher in the end isn't planned yet, and gets built as the ending gets closer. [watcher.fate]
  a) it disperses for good
  b) it survives and becomes harmless
  c) the mitflits come back, scoop it out of the air and take it home
  Needed: as the ending gets closer, in Book V.

##### Needed when a scene reaches it (54)
- Anabala: Pippa may choose to keep playing Anabala in the new campaign, as one of the students; it is left open. Either way, Abraxas can still emerge from her, and Anabala stays Pippa's to play. [anabala.as-a-student]
  a) Pippa plays her as one of the students
  b) she stays out of the party, met in play
  Needed: before character creation.
- Anabala: Whether Anabala knows that Baldwin is alive is not decided. [anabala.knows-baldwin-lives]
  a) she knows
  b) she doesn't
  Needed: before Baldwin's reveal is prepared.
- Anabala: Whether the party can ever learn that Anabala built Gen 2 and flew it first, and from whom, is not decided. [anabala.party-learns-gen-2]
  a) from Anabala herself
  b) from the Directorate's thin record
  c) never, until the flashbacks
  Needed: before Anabala is first met.
- Central Fortification: Who built Central and when, and how much the four founders had to do with it, is not written. [central-fortification.who-built-it]
  Needed: before the party is let into Central's lower levels.
- Cicada: What the Directorate, and later the party, call Cicada's unidentified founder is not decided. In the fiction it is a label for a gap in a file, invented by whoever uses it, so it must sound like something people would say out loud in a briefing. "The Original Cultist" is a working name only. [cicada.founders-label]
  Needed: before a briefing or a file names him.
- Cicada: What Cicada calls the thing in the sky, if anything of its own, is not decided. [cicada.name-for-it]
  a) the Observer, the mitflits' word
  b) a name of its own
  c) nothing but "it"
  Needed: before Kiri's show is written.
- Cicada: Whether Cicada is the only cult in Kurose, or only the one the party follows, is not decided: "dangerous cultists" doesn't say. [cicada.only-cult]
  a) Cicada is the only one
  b) there are other cults the raids meet
  Needed: before the first raid on cultists is written.
- Deep Storage: Whether the Cold Storage vault is Deep Storage itself, its sealed lowest part, or a separate vault is not decided. [deep-storage.cold-storage]
  a) The sealed, cold lowest part of Deep Storage, where the second vial is kept
  b) Another name for Deep Storage as a whole
  c) A separate vault, deeper than and apart from Deep Storage
  Needed: before any scene names the vault.
- Deep Storage: Whether the Directorate knows that the second vial it keeps in Kurose, the city the prophecy names, is the likeliest source of the next rift, and who outside the founders knows the vial is there, is not decided. The Directorate told Minkai the truth about the prophecy and kept the vial under Minkai's harbour. [deep-storage.vial-in-kurose]
  a) The founders put it there on purpose, to keep it under the strongest watch in the world, and the institution forgot why; Minkai was never told
  b) Nobody ever put the two together: it is a blind spot nobody looks at, and Minkai was never told because nobody thought to
  c) The Directorate knows, and the crown knows too, as a clause of the bargain that lets Minkai seal the city
  Needed: before the vault dive is written.
- Exotic matter: Who took the second vial out of the Cold Storage vault before the party got there is not decided. [exotic-matter.who-took-it]
  a) The Watcher alone, grain by grain through seams the seals cannot see: the vault is checked by its seals and never by looking, so nobody knew
  b) The Watcher's children, who follow the Directorate's own convoy traffic down
  c) Cicada, on Manako's order to take the weapon out of the Directorate's hands
  d) An insider under the donors' pressure, who ships it out as proof of alien technology and loses it to the Watcher
  e) More than one hand in turn: an insider moves it, Cicada takes it, the Watcher ends up with it
  Needed: before the plan places the vault dive.
- Frames: When the first Gen 2 was built is not dated. "Decades ago", used for the flashback of Anabala deciding what the Directorate will be told about the core, is Claude's estimate, and nothing fixes it. [frames.gen-2-when]
  a) a few decades ago
  b) earlier
  c) later
  Needed: before the Gen 2 flashback is written.
- Hulda Brack: Brack's age, her history before the Directorate and what she did before the machine shop are not decided. [hulda-brack.age-and-history]
  Needed: before she is given a past.
- Hyuck: A gnoll called Ulthak was made for the old campaign, and his portrait file is named "dad". Whether he is Hyuck's father, whom Hyuck hunts by scent, is not confirmed. [hyuck.fathers-portrait]
  a) Ulthak is his father
  b) Ulthak is someone else
  c) the father is never named
  Needed: before the founders' flashbacks are written.
- Hyuck: What the statue is made of. The first plant called it weathered, read as stone; a deleted draft called it a bronze gnoll. The school scene says only "weathered", which decides nothing, but whatever a GM answers when asked becomes canon at that table. [hyuck.statue-material]
  a) stone
  b) bronze
  Needed: before Episode One is run.
- Kurose: When, and by whom, the civic reverence for cicadas and the cult's use of the same emblem get connected in the fiction is not decided. It is worth not over-explaining early: let the two sit side by side before anyone links them. [kurose.cicada-link]
  a) the party works it out by investigation
  b) it is forced into the open by a reveal
  Needed: before the first scene that shows both.
- Manako: Who the powerful people were, who looked into Manako's warning and started to suspect he was right, is not yet decided. [manako.who-suspected]
  a) Shucks and other senior people in the Directorate
  b) Rand, alone, on its own paper trail
  c) powerful people outside the Directorate, such as the city's own authorities
  Needed: before any scene tells the table who looked into his warning.
- Minkai: Whether Minkai is now a kingdom, an empire or something else. [minkai.government]
  a) A kingdom, as older material has it
  b) An empire, as Golarion's own Minkai was
  Needed: before The Road In's letter is rebuilt.
- Nao: Whether the party turns Nao in or protects Nao is the party's choice, and not decided in advance. [nao.turn-in]
  a) the party turns Nao in
  b) the party protects Nao
  Needed: the table decides in play.
- Nobu: Nobu's surname, his age and how long he has actually served are not recorded. [nobu.particulars]
  Needed: before a scene needs them.
- Pip: Whether Pip is Bobbin's grandchild or his apprentice is not decided. [pip.bobbins-kin]
  a) grandchild
  b) apprentice
  Needed: before Pip first appears.
- Section Nine: Whether the six pilots and their six machines, twelve player characters in all, have a collective name of their own is not decided. "Section Nine" is the Directorate's label for the six of them, not necessarily the name they would choose. [party.collective-name]
  Needed: when the party has played together enough to pick one.
- Section Nine: Whether a player may start as a veteran is not decided. The original idea gave a character the option to start already an active Frame pilot, with a slightly better Frame, damaged hit points and exhausted from their duties. The pilot now starts at Scene 0 and their machine comes later, which this option would cut across. [party.veteran-start]
  a) still live
  b) dropped
  Needed: before character creation is opened to the table.
- Shucks Mordant: Why Shucks has the standing to be let in at once to the Deputy Director's office is not decided; the party sees only that the intake doctor has standing near the top of the building with no visible reason. He must not become their protector whatever the answer. [shucks.standing-with-the-deputy]
  a) founder status, cashed in
  b) something about the blood screens he has known since intake
  c) a personal history with the Deputy Director
  d) he wants something from them later
  Needed: before the Deputy Director's office is written.
- Shucks Mordant: What Shucks has done for two hundred years besides staff intake medicals, how he gets on with the other three founders now, and how the hand detached (whether the necromantic-beam incident matters to the campaign) are not decided. [shucks.two-hundred-years]
  Needed: before a scene needs them.
- The age: Whether the Directorate's own electronics (sensors, terminals, its intranet) come from the same leak out of the generation ship at Kortos, or from the search ship under Kurose, is not decided. [era.electronics-source]
  a) the generation ship's leak
  b) the search ship under Kurose
  c) both
  Needed: before a scene explains where the Directorate's equipment came from.
- The age: Where the old campaign's Kortos Cataclysm fits, if anywhere, is not decided. In the old campaign's lore it was an Inicrium explosion about a thousand years before 4721 AR, so roughly twelve hundred years before the present, that left part of Kortos uninhabitable: a different event from both the Baldwin Manor battery and First Impact. (The search ship's "thousand years after the generation ship" is a different span, not the same thousand years.) [era.kortos-cataclysm]
  a) keep it as its own old disaster
  b) connect it to something already in the lore
  c) drop it
  Needed: before a scene or a paper mentions old disasters on Kortos.
- The age: Whether ship technology keeps trickling into civilian life over the campaign, or the gate stays hard throughout, is not decided. [era.tech-trickle]
  a) it trickles into civilian life
  b) the gate stays hard
  Needed: before a scene shows an ordinary person with ship technology.
- The Commander: The Commander's name isn't settled. Older notes call him Oda. [commander.name]
  a) Oda
  b) another name
  Needed: before any scene names him.
- The Directorate: What the few words are that the Directorate anthem ends on, the chant a whole crowd can take up, is not decided. [directorate.anthem-chant]
  a) Here we stand
  b) Hold the harbour
  c) We will be ready
  Needed: before the first fight, when the city takes the anthem up.
- The Directorate: Whether the leak of the ship's technology is a fault of the Directorate in its own right is not decided: it was founded to stop the ship's technology disrupting the world, and every trainee carries a phone built from it. [directorate.leak-a-fault]
  a) it is a fault, to be added to the list
  b) it stays a fact of the world with no one to blame
  Needed: if it starts behaving like a fault.
- The Directorate: What the school is called is not decided, nor whether it shares one name with the rest of the base: it is on the same island, at the other end. [directorate.school-name]
  Needed: before a scene or a paper names the school.
- The Directorate: A long train platform, about 334 m by 4 m, runs along the seaward side of the Transfer Hall and on past its end. What it is called, which trains stop at it, and whether it is the Transfer Hall's "up-line platforms", a third platform of its own, or something else is not decided. "Seaward Platform" is only a working name. [directorate.seaward-platform]
  a) the up-line platforms the Transfer Hall's text mentions
  b) a third platform of its own
  c) something else
  Needed: before a scene stands on it.
- The Directorate: The Directorate's senior adults were first drawn as three deliberately unstable poles: the Commander, who puts the mission above the people carrying it; the Caretaker, who tries, misguidedly, to give the candidates something like a normal adolescence; and the Transparency Advocate. Whether to keep the Advocate as written, reshape them, or cut back to the Commander and the Caretaker is not decided. [directorate.the-three-poles]
  a) keep the Transparency Advocate as written
  b) reshape the Advocate
  c) cut back to two poles, the Commander and the Caretaker
  Needed: before a scene stages the Advocate or the Caretaker.
- The Directorate: Who decided that candidates mustn't be told what the blood screen tests for is not decided. [directorate.who-decided-the-silence]
  a) a standing medical regulation nobody has questioned
  b) the Deputy Director
  c) the Commander
  Needed: before Intake Medicals' screen is explained.
- The Directorate: Who wrote the policy under which trainee messages are read, how old it is, and whether anyone has read it this century, is not decided. [directorate.who-wrote-the-policy]
  Needed: before the Directorate is shown acting on an intercept.
- The four founders: What became of the old campaign's loose threads is not decided: Esther's lost memories, the mage Regina Key's questioning, Dave's treachery, the other two forts, Hyuck's father, and the rest of the mitflits at Gauntlight. [founders.old-loose-ends]
  a) closed in the founders' flashbacks
  b) each settled only if the story needs it
  c) left in the past
  Needed: before the founders' flashbacks are written.
- The generation ship: What the generation ship was called by its makers, if it has a name in the story at all, is not decided. [generation-ship.name]
  Needed: before anyone in the fiction names it.
- The Mayor of Kurose: Whether the mayor really works for Minkai, for themselves or for the people is not decided. [mayor.allegiance]
  a) Themselves, with the city as the thing their position depends on
  b) Minkai
  c) The people
  d) Different ones at different times, as the exodus forces the choice
  Needed: before the mayor's requests become orders.
- The Mayor of Kurose: What sort of person the mayor of Kurose must be to want the job now, when everything might break loose, and what dark secrets they hide, is not decided. [mayor.character]
  a) The booster who needs a crowd: cheerful, and their power exists only while people live in Kurose, so they will fight an exodus
  b) The heir to the bargain: descended from the village line that made the deal, guarding a clause the public never saw
  c) The believer: sincere, wants the city together at the end, and is quietly building for it
  d) Minkai's eyes: the court's watcher in a hardship posting, and the Directorate's polite rival
  Needed: before any scene shows the mayor.
- The Mayor of Kurose: The mayor of Kurose has no name yet. [mayor.name]
  Needed: before any scene names or shows the mayor.
- The search ship: What the dig under Kurose is called is not decided; the generation ship's ruin at Kortos, the other site, may want a name of its own. [search-ship.dig-name]
  Needed: before a scene or a paper names the dig.
- The search ship: What the search ship is called is not decided. Each of the two ships may want a name of its own. [search-ship.name]
  Needed: before anyone in the fiction names it.
- The second rift: What the Gap is actually called in the fiction is not decided. "The Gap" is Ingram's own working name for it. [second-rift.gap-name]
  Needed: before anyone in the fiction could name it.
- The second rift: Perhaps the only way to undo Second Impact is the Gap, and the price of closing the rift is that nobody remembers it. Whether the Gap is how the story ends is not decided. [second-rift.the-gap]
  a) the Gap is how it ends
  b) it isn't
  Needed: as the ending gets closer.
- The Section Officer: Whether Vetch was ever in a Frame is not decided; whether his pettiness is disappointed ambition or was always this changes how he plays. Nor is it decided whether he appears at all after the party leaves his section. [section-officer.in-a-frame]
  a) he was once a pilot, washed out
  b) he never flew
  c) he disappears from the story after the promotion
  Needed: before the party leaves his section.
- The stray: Whether the stray works at the table is still to find out. Ingram: "we'll have to see if we can make it work." [stray.works]
  Needed: after it first appears in play.
- The Vermilion Block: What the reagent stock in the silos is for, and whether it connects to anything else in the campaign. [vermilion-block.what-the-reagents-are-for]
  Needed: when the story first needs the silos opened.
- The Watcher: How the Watcher is sentient is not decided. Ingram's words are that Manako found it "affectionate, trusting, certainly sentient and just watchful", while the older pencil has a swarm that lost its organising layer, with no personality of its own, taking the shape of the strongest signal it could find. [watcher.how-sentient]
  a) A self that formed around the one person who was kind to it: it learned to be sentient from Manako, which is why it is fond and trusting towards him, and why its objective never changes
  b) Sentient from the start, as the ship's eyes always were: it has always known it was watching, and Manako was the first to notice
  Needed: before the Watcher's voice is written.
- The Watcher: Whether the Watcher has a real name beyond "the Watcher" and the mitflits' "the Observer" is not decided: for instance, whatever its makers called the system. [watcher.real-name]
  a) none beyond those two
  b) the name its makers gave the system, still to be chosen
  Needed: before anything in the fiction could say it.
- The Young One: The Young One has no name yet. [the-young-one.name]
  Needed: before any scene names him.
- William Charles Baldwin: Whether any of Baldwin's family survived too is not decided. [baldwin.family]
  Needed: before Baldwin's reveal is prepared.
- William Charles Baldwin: The battle at Gauntlight was never played, so what happened to the besieged mitflits is not decided. [baldwin.gauntlight-siege]
  Needed: before the founders' flashbacks reach it.
- William Charles Baldwin: How Baldwin has stayed alive for two hundred years is not decided. His wealth bought it somehow. [baldwin.how-alive]
  a) ship technology looted at Kortos, repair nanites kept running by enslaved mitflits
  b) bought magic
  c) a bargain with something
  Needed: before Baldwin's reveal is prepared.
- William Charles Baldwin: What Baldwin wants now, beyond money, is not decided. [baldwin.what-he-wants]
  a) revenge on the four
  b) the ship
  c) both
  Needed: before Baldwin's reveal is prepared.

##### No deadline written (6)
- Central Fortification: The building's name. "Central Fortification", called Central, is Claude's proposal in the map's plain register; "The Rock" was the other one considered, and is now the prison's. [central-fortification.name]
  a) Central Fortification
  b) another name
- Central Fortification: Whether anything lies in the rock Central's lowest levels are cut from. The search ship's hull lies somewhere under Kurose, and nothing yet says where; joining the two would shape the campaign. [central-fortification.what-is-in-the-rock]
  a) nothing
  b) the search ship's hull
  c) something else
- General Hospital: Who the hospital answers to. Claude proposed Shucks Mordant, as head of medical, who staffs the intake infirmary in person and has never set foot in the hospital; Ingram has not confirmed it. [general-hospital.who-oversees-it]
  a) Shucks Mordant
  b) nobody in particular
  c) someone else
- The Rock: What, if anything, is held in the nine cells. [the-rock.what-the-cells-hold]
  a) nothing yet
  b) some of the Watcher's children
  c) something else
- The Rock: Whether The Rock was cut before Central, alongside it, or later, once the Directorate had something it needed to hold. [the-rock.when-it-was-cut]
  a) before Central
  b) alongside Central
  c) later
- The Watcher: The group cannot defeat the problem on Golarion. By the end of the adventure, everyone will know the Watcher existed, whether they personally saw it or not. This is about what becomes PUBLICLY KNOWN, not about what happens to the Watcher itself -- its own final fate (dispersed, harmless, or taken home) stays open, per D041. Ingram's own hedge: "that's how I see things going potentially" -- a strong working direction, not locked the way this file's other facts are. [watcher.eventual-public-knowledge]
  a) Public, worldwide knowledge by the end
  b) Known within Kurose/the Directorate's own people, not necessarily wider Golarion

#### Lately

- 2026-11-13 · History lessons for the new players; PF2E flashbacks to the founders' years (her words) [D123]
- 2026-11-13 · Mitflits are organic robots going home; retrofuturism; three genders; the Envoy as tragedy; Manako believes he prevents the end (her words) [D122]
- 2026-11-01 · The improv kit: a scene from an unused backdrop, quick NPCs, trackers; no place needed (her words) [D121]
- 2026-11-01 · An improvised scene tool for the GM, and map tools for Claude to find and make places (her words) [D120]
- 2026-11-01 · The session cycle and the Debrief; "Claimants" cut; the Paper Lantern's quarter left to Claude (her words) [D119]
- 2026-11-01 · Manako is not a typical villain; the city in denial; the cast is big, camp and from everywhere (her words) [D118]
- 2026-11-01 · Ingram's edits on the timeline (her edits on the timeline) [D117]
- 2026-11-01 · The Core: one short, sacred document of the story's decisions; the old pencil swept, merged and made plain (her words) [D116]

## 7. Threads (fronts and their clocks)

### Manako and Cicada
kind: front
lane: cicada · order: 2 · entities: manako, cicada, column, aoi, envoy, hori, rika, nao
impulse: To be believed: make the city look up and see what is in its sky.
doom: The city looks up, and he learns he has been feeding the thing whose first hello killed his wife.
status: sketch · by: claude · source: D071, D068 · from: cb:weave.1
The cult thread (D068): it leads to Manako directly, and to Cicada's non-violent origins.

#### By Book
- I: Patient. Manako is kind to the party and asks for nothing; the Faithful are educated and kind and help strangers up; the cult answers the investigation by persuading (Kiri's card), obstructing (the Fixer) and ambushing (the Soldier); its logistics are a booking office.
- II: Patient, then Delighted.
- III: Delighted, then Cornered.
- IV: Decided closer to the time; drafted as Frightened, then broken.
- V: Decided closer to the time.

#### Clock · Cicada goes public
- beat--look-up
- beat--kiris-show
- beat--the-city-looks-up

#### Clock · The road to the author
- beat--the-papers
- beat--the-audit
- beat--the-case
- beat--the-accusation

#### Clock · The cult answers
- beat--cicada-notices-section-nine
- beat--kiris-card
- beat--ledgers-start-to-vanish
- beat--meet-the-cadre
- beat--the-first-debrief
- beat--the-booking-office-calendar

### Baldwin and organised crime
kind: thread
lane: crime · order: 4 · entities: baldwin
status: sketch · by: claude · source: D071, D068 · from: cb:weave.5
The crime thread (D068): it leads to Baldwin, and to Manako's dealings with the underworld. Baldwin himself is the GM's secret until his reveal, which is parked.

#### By Book
- I: Five gangs, each with its own flavour: the Salt Dogs (Chapter 2), the Brass Choir and the Hanko Men (Chapter 3), the Rust Saints and the Sakura (Chapter 4). Each sells the cult one service, and the weapons no Golarion workshop could have made first appear at the Scrapyard (Chapter 4).
- II: Mitflits missing from the gathering.
- III: Croglang; money above the crime lords: where the crime thread ends.
- IV: May step out (parked).
- V: Open.

#### Clock · Following the money
- beat--the-primer-trail
- beat--the-first-impossible-weapon
- baldwin.impossible-weapons
- mitflits.going-missing
- column.croglang
- baldwin.above-the-crime-lords

### Rand's paper trail
kind: thread
lane: directorate · order: 7
status: sketch · by: claude · source: D071, D046 · from: cb:weave.8
Shucks's detached right hand, which keeps the only honest paper archive on the base and does what Shucks won't. Its facts live in Shucks's file.

#### By Book
- I: On paper: the countersignature (Episode One), the vial (Episode Two), the Registry slip (Chapter 2) and a file reference left on their desk (Chapter 4).
- II: Unseen.
- III: Its archive reaches the sceptics (Chapter 11).
- V: A stowaway; the archive published.

#### Clock · The paper trail
- shucks.rand-signs
- shucks.rand-the-override
- beat--approved-already
- beat--rands-archive
- beat--the-archive-published

### Section Nine
kind: thread
lane: play · order: 11 · entities: party
status: sketch · by: claude · source: D071 · from: cb:ladders-intro
The six: from the section nobody wants to the command of a starship. Their rank is Clearance, being believed, made countable.

#### Clock · Clearance
- beat--the-fortnight-goes-on
- beat--duty-section
- beat--officers
- beat--command
- beat--prodigies

### Abraxas
kind: thread
lane: watcher · order: 5 · entities: abraxas
status: sketch · by: claude · source: D071 · from: cb:weave.6
A knowledge demon who lives in Anabala, unmentioned until she gets out.

#### By Book
- I: Unmentioned.
- II: Unmentioned.
- III: Unmentioned.
- IV: Gets out, beside the Watcher.
- V: Separated from it, or not.

### The Directorate
kind: thread
lane: directorate · order: 8 · entities: directorate, deputy-director, commander, section-officer, nobu, hulda-brack, taka, nozomi, frames, school-history-teacher, visual-language, contributing-nations
status: sketch · by: claude · source: D071 · from: cb:weave.3
The institution the party serves, and finally runs.

#### By Book
- I: Vetch and his paperwork; the official line, that cultists summon the things; the Deputy Director's hearing; the Comms Officer's care.
- II: The Deputy Director; it reads their mail; the convoy under lockdown (Chapter 8).
- III: The Commander; the sirens; the ban on lenses.
- IV: Its leadership falls to them.
- V: The people who stay and hold the city.

### The founders
kind: thread
lane: past · order: 6 · entities: founders, rupiah, hyuck, anabala, shucks, rift, prophecy
status: sketch · by: claude · source: D071 · from: cb:weave.7
The four who closed the rift at Kortos, alive and in plain sight, who caused First Impact and never knew what came out of it.

#### By Book
- I: Shucks, from day one.
- II: Hyuck, hidden; Anabala arrives; Rupiah on Founding Day.
- III: Hyuck unmasked; First Impact was theirs, and the Watcher is news to them.
- IV: Anabala at the vault.
- V: Who goes, and who stays.

#### Clock · The flashbacks
- beat--flashback-baldwin-manor
- beat--flashback-first-impact
- beat--flashback-nirvana
- beat--flashback-the-arrival

### The mitflits and the gathering
kind: thread
lane: mitflits · order: 10 · entities: mitflits, mitflit-home-world, bobbin
status: sketch · by: claude · source: D071
The mitflits of Golarion, descended from the generation ship's crew, gathering in Kurose so they can all go home.

#### By Book
- II: The gathering arrives, led by Anabala; some go missing (Chapter 6).
- III: Bobbin's sit-in (Chapter 10).
- IV: They split over going home (Chapter 13); the ship lifts with them aboard (Chapter 15).
- V: The voyage, and the home world.

### The four lieutenants
kind: thread
lane: cicada · order: 3 · entities: the-soldier, kiri, the-fixer, the-young-one
status: sketch · by: claude · source: D071 · from: cb:weave.2
Cicada's armed wing and the four who lead it. Each one's exit hands the party the next step.

#### By Book
- I: Kiri's card and show and the Soldier's ambush (Chapter 3); the Fixer at the booking office and the masked Young One at the heist (Chapter 4); the Young One is a friendly pilot from Episode One and rescues the party in Episode Two.
- II: Kiri, at her show (Chapter 6).
- III: Each hands over the next step: the Fixer's books (Chapter 9), the Soldier's arrest (Chapter 11), the Young One unmasked and Kiri's succession (Chapter 12).
- IV: Whoever is still free, at Second Impact (Chapter 15).

#### Clock · The lieutenants' exits
- the-fixer.books
- the-soldier.his-side
- the-young-one.unmasked
- kiri.succession

### The mayor and the police
kind: thread
lane: city · order: 9 · entities: mayor, kurose-police, kurose, minkai, glamour, era
status: sketch · by: claude · source: D071, D068 · from: cb:weave.4
The city around the base: the mayor who backs the Directorate, and the police who work beside it on raids because the mayor makes them. Mostly still to place.

#### By Book
- I: The order naming the six (Episode Two) and the City Liaison Office's requests (Chapters 2 and 3), with the mayor unnamed; the police and the Directorate work together on raids, uneasily; Inspector Sumida is the police's face; the police break up demonstrations.
- II: Not placed.
- III: The heists are timed to draw the police away (Chapter 10); the police file on Hori, if they can be persuaded (Chapter 11).
- IV: Not placed.
- V: Not placed.

### The Watcher
kind: front
lane: watcher · order: 1 · entities: watcher, sap, lens, stray, generation-ship, mother, exotic-matter, second-rift, search-ship, shinobu
impulse: To observe, and so to grow, to observe more.
doom: A weapon it doesn't understand tears the sky over Kurose open, and it stays, still escalating, with no malice and no limit.
status: sketch · by: claude · source: D071 · from: cb:weave.0, cb:gaps.1
The generation ship's broken eyes, loose over Kurose. Each new generation of its children answers the party's last tactic, and what it learns is what they show it.

#### By Book
- I: Three strange, flowing children (Episode Two); children that hunt whatever moves (Chapter 2); Breakers that go for the same joint on every machine (Chapters 3 and 4); at the Square the party is there before they form. In Book I they form only where Sap was released.
- II: Seekers, then G4s: their machines, then their people; it watches the convoy (Chapter 8).
- III: The Directorate itself, then the Reel.
- IV: People-shaped; has taken the exotic matter, found gone in Chapter 13; feeds itself; builds a weapon (Chapter 14); Second Impact (Chapter 15).
- V: Still over Kurose, still escalating; its fate is open.

#### Clock · Generations
- watcher.g0
- watcher.g1
- watcher.g2
- watcher.g3
- watcher.g4
- watcher.g5
- watcher.g6
- watcher.g7
- watcher.g8

#### Clock · How it knows
- beat--recall-slip
- beat--against-the-plan
- beat--a-strangers-mouth
- beat--a-garbled-notification
- beat--the-reel
- beat--greeted-by-nickname

#### Clock · The horror, in three steps
- watcher.how-it-looks
- watcher.in-the-ground
- lens.flood

#### Clock · Second Impact
- second-rift.learns-the-worth
- second-rift.takes-the-matter
- second-rift.the-violet-knot
- second-rift.opens

## 8. Open questions (mysteries the story has not answered)

### Who was the woman filed as unidentified?
answer: aoi.manakos-wife
raised: in:chapter-11
answered: in:chapter-11
status: sketch · by: claude · source: D071 · from: cb:ch11.gm.3
Three roads to Aoi's name.

#### Roads
- core · testimony · beat--hori
- physical · kurose-police.the-file
- testimony · manako.the-circle · a surviving member of Manako's old circle

### Are the cultists summoning them?
answer: watcher.attention-first
misdirect: directorate.the-official-line
raised: in:episode-c1e2--first-contact
answered: in:episode-c4e2--the-square
status: sketch · by: claude · source: D085, D090
The Directorate says cultists summon the things that attack the city, and every contact in Book I is somewhere Cicada has been, so the evidence agrees. The players test it.

#### Roads
- core · physical · wataru-hirose.the-dogs-street
- testimony · cicada.cultists-never-call-it
- pattern · cicada.children-form-after-they-leave

### Can it be stopped?
answer: watcher.the-knot
raised: in:chapter-12
answered: in:chapter-15
status: sketch · by: claude · source: D071 · from: cb:questions.3
Book IV's question. Kill it, or kill him, says everyone. Neither works: it's spread across the whole sky, he's the only one who can steer it, soon it won't need anyone, and it's building a weapon it doesn't understand. Manako and Abraxas hold the pieces.

#### Roads
- core · testimony · manako.the-only-rope
- anomaly · watcher.the-runaway
- physical · second-rift.the-violet-knot

### How did First Impact happen?
answer: rift.cause
raised: in:chapter-11
answered: in:chapter-11
status: sketch · by: claude · source: D071, D029 · from: cb:roads.10
It was the founders' accident, and they never knew what came out of it.

#### Roads
- core · physical · shucks.kortos-survey
- testimony · mother.speaks-clearly
- testimony · founders.never-knew-the-watcher

### What do we do with it?
answer: watcher.fate
raised: in:chapter-15
answered: in:chapter-20
status: sketch · by: claude · source: D071, D041 · from: cb:questions.4
Book V's question. Destroy it, says everyone. The answer is open, and gets built as the ending gets closer; the home world holds it, and Mother's fragment is their proof.

#### Roads
- core · physical · mother.proof
- testimony · mitflit-home-world.the-answer

### What does "irregular" mean?
answer: directorate.the-marker
raised: in:episode-c1e1--intake-medicals
answered: in:episode-c4e1--what-irregular-means
status: sketch · by: claude · source: D071 · from: cb:plants.0
All six were told, alone, that their screen came back irregular.

#### Roads
- core · physical · directorate.section-nine
- pattern · directorate.no-track

### What is attacking the city?
answer: watcher.where-children-form
misdirect: directorate.the-official-line
raised: in:episode-c1e2--first-contact
answered: in:chapter-05
status: sketch · by: claude · source: D071 · from: cb:questions.0, cb:roads.0
Book I's question. Vetch holds the official line; Manako, at the tea house, the help.

#### Roads
- core · anomaly · watcher.no-sap-contact
- pattern · watcher.attention-first
- physical · stray.where-it-comes-from

### What is it?
answer: watcher.what-it-is
misdirect: cicada.it-is-a-god
raised: in:chapter-10
answered: in:chapter-11
status: sketch · by: claude · source: D071, D040 · from: cb:questions.2, cb:roads.5
Book III's question. A god, says Cicada; a monster, says the city. Hori, Rika, Rand's archive and the museum fragment each hold a piece, and nobody tells the party: they say it out loud themselves.

#### Roads
- core · physical · shucks.kortos-survey
- testimony · mother.speaks-clearly
- corroboration · mitflits.feel-the-watcher

### What is Sap?
answer: sap.what-it-is
raised: in:chapter-07
answered: in:chapter-09
status: sketch · by: claude · source: D071 · from: cb:roads.4
What the lenses are treated with, and what the children are made of.

#### Roads
- physical · sap.inert-12
- anomaly · shinobu.the-lorry
- core · physical · column.the-plant

### What is it building?
answer: second-rift.cause
raised: in:chapter-13
answered: in:chapter-14
status: sketch · by: claude · source: D071, D040 · from: cb:roads.9
Something violet is forming over the dig.

#### Roads
- physical · exotic-matter.convoy-carries
- core · anomaly · second-rift.the-violet-knot
- corroboration · rift.looked

### What really happened at the Envoy incident?
answer: envoy.the-meeting-in-the-street
misdirect: envoy.directorate-line
raised: in:chapter-02
answered: in:chapter-11
status: sketch · by: claude · source: D071, D035 · from: cb:roads.6
The Directorate's old file says a cultist was killed while someone summoned a monster. It was a greeting.

#### Roads
- core · testimony · beat--hori
- testimony · the-soldier.his-side
- testimony · manako.the-circle · Manako's own account

### What do the violet marks mean?
answer: cicada.stencils-mark-the-next
raised: in:episode-c1e1--way-in-tram
answered: in:chapter-04
status: sketch · by: claude · source: D071 · from: cb:plants.5
Always the same violet, always at head height.

#### Roads
- core · physical · cicada.violet-marks
- pattern · cicada.stencil-on-the-sea-wall

### What's under the tarp in Hangar Four?
answer: frames.gen-2
raised: in:episode-c1e2--familiarisation
answered: in:episode-c4e1--the-tarp
status: sketch · by: claude · source: D071, D044 · from: cb:plants.2
Something Frame-sized, glimpsed through a shutter.

#### Roads
- core · physical · frames.prototype-under-the-tarp

### Who is doing it?
answer: search-ship.still-calling
misdirect: cicada.it-is-a-god
raised: in:chapter-05
answered: in:chapter-08
status: sketch · by: claude · source: D071 · from: cb:questions.1
Book II's question. Nobody is doing it: the thing is following a call from a ship buried in the ground, and it's hungry. Kiri, the stray and Anabala, for the ships, each hold a piece.

#### Roads
- anomaly · watcher.no-sap-contact
- core · physical · watcher.in-the-ground
- corroboration · search-ship.digging-louder

### Who is Rand?
answer: shucks.rand
raised: in:episode-c1e1--flood-tunnel
answered: later
status: sketch · by: claude · source: D071, D034, D046 · from: cb:roads.8
Who countersigned their requisition, signed their roster and chalked the board? Nobody called Rand works in Medical.

#### Roads
- core · physical · shucks.rand-signature
- corroboration · shucks.old-handwriting
- physical · shucks.rand-the-override

### Who is the girl in the news?
answer: shinobu.who
raised: in:episode-c1e1--canteen
answered: in:chapter-06
status: sketch · by: claude · source: D071, D044 · from: cb:plants.9
A father on the canteen radio, trying not to shout.

#### Roads
- core · testimony · shinobu.the-phone-in
- anomaly · shinobu.the-lorry

### Who reads what they write?
answer: directorate.two-readers
raised: in:chapter-05
answered: in:chapter-08
status: sketch · by: claude · source: D071 · from: cb:roads.1
Something knows what they wrote. Two readers, not one, and neither knows about the other.

#### Roads
- core · anomaly · beat--against-the-plan
- anomaly · beat--a-strangers-mouth
- physical · directorate.reads-the-messages

### Who wrote Cicada?
answer: manako.cicada
raised: in:chapter-09
answered: in:chapter-12
status: sketch · by: claude · source: D071, D016, D017 · from: cb:roads.2, cb:roads.3
Two discoveries: that Cicada has an author, and who. Nothing in the fiction names him for them; a player has to say it.

#### Roads
- physical · the-fixer.books
- testimony · the-young-one.misquotes
- testimony · kiri.succession
- core · physical · manako.the-bill
- physical · manako.the-papers-are-his
- pattern · manako.revenge-list

### Why does it fight the way they do?
answer: watcher.the-mirror
raised: in:chapter-03
answered: in:chapter-11
status: sketch · by: claude · source: D071 · from: cb:roads.7
How they fight is what it becomes.

#### Roads
- core · anomaly · beat--the-reel
- pattern · watcher.generations
- physical · stray.raised

### Why do the dogs keep away?
answer: watcher.animals
raised: in:episode-c1e1--way-in-bicycle
answered: later
status: sketch · by: claude · source: D071, D043 · from: cb:plants.8
Dogs, birds and other animals go anywhere else.

#### Roads
- physical · watcher.the-dogs-street

### Why was the intake brought forward?
answer: directorate.why-brought-forward
raised: in:episode-c1e1--the-road-in
answered: in:episode-c2e1--the-detention-annex
status: sketch · by: claude · source: D071 · from: cb:plants.1
Every letter this year is stamped BROUGHT FORWARD.

#### Roads
- core · physical · directorate.brought-forward-stamp
- testimony · directorate.missing-pilot-search
- physical · nozomi.name-on-the-board

### Why does the lens mostly not work?
answer: lens.always-works
raised: in:chapter-06
answered: later
status: sketch · by: claude · source: D071 · from: cb:plants.12
It always works; what varies is whether the Watcher is there.

#### Roads
- physical · lens.what-it-shows

### Why do the cultists help strangers up?
answer: cicada.trail-and-origins
raised: in:chapter-02
answered: in:chapter-11
status: sketch · by: claude · source: D071, D068 · from: cb:plants.11
Arrested, the Faithful help strangers up off the ground.

#### Roads
- core · physical · cicada.faithful
- testimony · the-soldier.the-squad
- testimony · the-soldier.his-side

## 9. The cast (people in canon, most plot-important first)

Importance is Ingram's 1-10 rating where she has given one. Each file has the full public and private sides.

- **Manako** · importance 10 · `canon/world/manako.md`
- **Hulda Brack** · importance 3 · also called: Hulda, Brack · `canon/world/hulda-brack.md`
- **Abraxas** · `canon/world/abraxas.md`
- **Anabala** · `canon/world/anabala.md`
- **Aoi** · `canon/world/aoi.md`
- **Bobbin** · `canon/world/bobbin.md`
- **Captain Gen Hamazaki** · also called: Gen Hamazaki · `canon/world/gen-hamazaki.md`
- **Daichi Moriyama** · also called: Daichi, Moriyama · `canon/world/daichi-moriyama.md`
- **Doctor Rika** · also called: Rika · `canon/world/rika.md`
- **Dr. Kyoko Hirata** · also called: Kyoko Hirata, Kyoko, Hirata · `canon/world/kyoko-hirata.md`
- **Gorō Hanaoka** · also called: Gorō, Hanaoka · `canon/world/goro-hanaoka.md`
- **Hori** · `canon/world/hori.md`
- **Hyuck** · `canon/world/hyuck.md`
- **Inspector Sumida** · also called: Sumida · `canon/world/inspector-sumida.md`
- **Kiri** · `canon/world/kiri.md`
- **Kudo** · `canon/world/kudo.md`
- **Lieutenant Mizuno** · also called: Mizuno · `canon/world/lieutenant-mizuno.md`
- **Madame Kasa** · also called: Kasa · `canon/world/madame-kasa.md`
- **Mama Sabi** · also called: Sabi · `canon/world/mama-sabi.md`
- **Mother** · `canon/world/mother.md`
- **Mr. Fumio Aizawa** · also called: Fumio Aizawa, Fumio, Aizawa · `canon/world/fumio-aizawa.md`
- **Mr. Hideo Tanabe** · also called: Hideo Tanabe, Hideo, Tanabe · `canon/world/hideo-tanabe.md`
- **Mr. Kishimoto** · also called: Kishimoto · `canon/world/mr-kishimoto.md`
- **Mrs. Chieko Hanabusa** · also called: Chieko Hanabusa, Chieko · `canon/world/chieko-hanabusa.md`
- **Mrs. Etsuko Ando** · also called: Etsuko Ando, Etsuko, Ando · `canon/world/etsuko-ando.md`
- **Mrs. Okuda** · also called: Okuda · `canon/world/mrs-okuda.md`
- **Nao** · `canon/world/nao.md`
- **Nobu** · `canon/world/nobu.md`
- **Nozomi** · `canon/world/nozomi.md`
- **Pip** · `canon/world/pip.md`
- **Proctor Ito** · also called: Ito · `canon/world/proctor-ito.md`
- **Rin Okabe** · `canon/world/rin-okabe.md`
- **Rupiah** · `canon/world/rupiah.md`
- **Sergeant Noguchi** · also called: Noguchi · `canon/world/sergeant-noguchi.md`
- **Shinobu Kudo** · also called: Shinobu · `canon/world/shinobu.md`
- **Shucks Mordant** · also called: Shucks, Mordant, Doctor Mordant, Doctor Shucks Mordant, Dr. Mordant · `canon/world/shucks.md`
- **Soma Kitagawa** · also called: Soma, Kitagawa · `canon/world/soma-kitagawa.md`
- **Taka** · `canon/world/taka.md`
- **Tetsuya Kaneda** · also called: Tetsuya, Kaneda · `canon/world/tetsuya-kaneda.md`
- **The Caretaker** · also called: Caretaker · `canon/world/caretaker.md`
- **The civil defence instructor** · `canon/world/school-civil-defence-instructor.md`
- **The Commander** · also called: Commander · `canon/world/commander.md`
- **The Comms Officer** · also called: Wren Ashida, Wren, Ashida, Comms Officer · `canon/world/comms-officer.md`
- **The Deputy Director** · also called: Seiichi Takamine, Seiichi, Takamine, Deputy Director, Deputy Director Takamine · `canon/world/deputy-director.md`
- **The Fixer** · also called: Fixer · `canon/world/the-fixer.md`
- **The history teacher** · also called: Ota · `canon/world/school-history-teacher.md`
- **The instrument maker** · `canon/world/the-storekeeper.md`
- **The Mayor of Kurose** · also called: the mayor, Mayor · `canon/world/mayor.md`
- **The natural history teacher** · `canon/world/school-natural-history-teacher.md`
- **The noodle stand owner** · `canon/world/noodle-stand-owner.md`
- **The Section Officer** · also called: Vetch, Section Officer Vetch, Section Officer · `canon/world/section-officer.md`
- **The Soldier** · also called: Soldier · `canon/world/the-soldier.md`
- **The Transparency Advocate** · also called: Satoru, Transparency Advocate · `canon/world/transparency-advocate.md`
- **The Young One** · also called: Young One · `canon/world/the-young-one.md`
- **Wataru Hirose** · also called: Wataru, Hirose · `canon/world/wataru-hirose.md`
- **William Charles Baldwin** · also called: Baldwin · `canon/world/baldwin.md`

## 10. Where to research further

Everything in the repository is open to you. The most useful places:

- `canon/` is the one home of the story. `canon/README.md` explains its filing rules.
  - `canon/world/` · one file per person, place, group, thing and concept, with every fact and who knows it.
  - `canon/plan/chapter-NN.md` · the plan for each of the twenty chapters, scene by scene.
  - `canon/threads/`, `canon/questions/`, `canon/ideas/` · fronts and clocks, open mysteries, loose ideas.
  - `canon/book/` · the written scenes the GM actually runs (Episode One, Episode Two, the haunts).
  - `canon/decisions/D*.md` · every decision, with Ingram's words quoted.
  - `canon/sources/S002.md` · every message Ingram has typed in story talk, verbatim (long, the richest source of
    her taste).
- Commands (run from the repository root):
  - `node tools/story/story.mjs context <id>` · everything canon holds about one entity.
  - `node tools/story/story.mjs research <id> [<id>...]` · what an entity links to, her words naming it, what to read next.
  - `node tools/story/story.mjs show <id>`, `history`, `horizon --full`, `brief <chapter|scene>`.
- Craft: `design/craft-library.md` indexes sixteen craft documents on narrative, agency, TTRPG campaign design,
  quests, mysteries, pacing and dialogue. `design/research/giant-robo/` and `design/research/evangelion/` are
  close readings of two source works (the tone follows Giant Robo; read the Evangelion shelf's
  `tone-guardrail.md` first).
- Design principles: `design/campaign-arc.md`, `design/haunts.md`, `design/directorate-discipline.md`,
  `design/objectives.md`, `design/npc-social-intel.md`.
- Rules: `reference/srd/` (SF2E rules text), `reference/tables/`.
- Anything outside `canon/` that tells story is older material: fine to mine for ideas, but canon is newer.

