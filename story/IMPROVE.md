# Improving the story: the critique loop

*Ingram, 28 November 2026 (C156): "a process of story improvement involving researching and iterative critiques in
passes to get to the best version." It works on the story layer of `DEPTH.md`. The scene-by-scene line (`TEAM.md`)
still takes each scene to the live server; this loop is how a part of the story gets better before and between
those passes. Narrative is judged by reading, never by a code test (C155).*

## The idea

A panel of readers, each with one lens, gives candid notes on a part of the story. The writer decides how to answer
each note, and the next round reads the result. It is the shape of Pixar's Braintrust: notes, not prescriptions,
and the pen stays with the writer, who here is the Plot Agent.

## One round

1. **Research.** Before any critic writes a note, each reads:
   - the part itself;
   - the whole story of each person in it (`plot.mjs brief`);
   - her words on it (the rants archive, `sources/S002.md`, `ledger/notes.md`, Kept for later);
   - the secrets it touches, and when each comes out;
   - the world's answers around it;
   - the Paizo references where they bear on it (`references/`).
2. **The panel.** Fresh readers, one lens each, every note tied to its line:
   - **The players' journey.** What the six do, decide and feel here. Whether every player gets a moment, and where
     the evening drags or rushes.
   - **Logic.** Whether every event has a cause, and the timeline and the secrets' timing hold. The holes.
   - **People.** Whether each person acts from their own story and wants something, and whether the people in a
     scene spark off each other.
   - **Her ideas and her taste.** Which of her ideas this part could carry, where it drifts from her tone, theme or
     taste file, and whether an idea was replaced when it could have been added.
   - **Clarity.** Anything ambiguous ("the worse crime"), anything weird, and whether the GM's truth is plain.

   When the part is too long for one reader to hold, the panel is split by text instead. Each reader takes a stretch
   of it and reads it with every lens, and one more reader takes the arc across the whole. Book One is about 145,000
   words, so round 1 was split this way (`../reviews/improve/round-1/BRIEF.md`).
3. **Attack.** Each note is argued against the text before it is kept. A note the text already answers is dropped,
   with the line that answers it.
4. **Synthesis.** The Boss ranks the notes that survive:
   - small or manageable ones go to the Plot Agent as a round;
   - anything that changes her story goes to her, in conversation with the Plot Agent, or as questions;
   - lessons about bad writing go to `HOUSE-STYLE.md`.
5. **Revision.** One `DEPTH.md` round at a time, by the Plot Agent, read back and gated as every round is.
6. **Again.** The panel reads the revision. The loop stops when a round finds little worth changing.
7. **Report.** What changed and why, and what is still hers to decide.

## Where it is kept

Each round's notes and verdicts live in `../reviews/improve/round-<n>/`, one file per lens or per part, and the
commit that answers them names the notes it closed.
