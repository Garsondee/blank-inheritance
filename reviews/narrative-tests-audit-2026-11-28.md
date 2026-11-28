# Narrative tests and checks: an audit (28 November 2026)

*Ingram asked: are we writing programming tests for narrative concepts, which only a reader can judge by reading the
context and attacking the idea? If so, remove them, and keep only tests of Foundry VTT and other tool code. A
read-only search agent read every test file and every check; the Boss spot-checked its findings and adjusted three.
Nothing has been removed yet.*

## The answer

Yes, a share of them. `npm test` runs 530 test files (roots: `test/`, `module/stagecraft/test/`, `story/tools/`;
the 61 battle-simulator files only with `--all`).

| | Test files | What they are |
| --- | --- | --- |
| **A, tool or Foundry code** | about 486 | parsers, renderers, the Book builder, deploy, sync, Stagecraft, the reader app, even where they feed real story files in |
| **B, form and integrity** | about 20 | ids resolve, references exist, schemas, locks and seals, dates |
| **C, narrative judged by code** | 9 | story quality or content as a pass/fail |
| **Boundary** | 15 | part code or data, part narrative |

The checks have the same split. Most of the plot check's kinds are B, but 4 are narrative and 8 are on the
boundary. Ten of the eleven measures in `plot.mjs level` (fights, wants, new people and checks per level, against
Kingmaker) are narrative. All five read-aloud rules in `tools/book/aloud.mjs` are narrative, and so are two rules in
the Book's validator.

## To remove (C: narrative judged by code)

- **Read-aloud style as a test:** test/book/aloud.test.mjs:63 runs the whole Book against sentence length, brackets,
  dashes and stock words, and `tools/book/aloud.mjs`'s five rules go with it. Its `--lines` listing of every spoken
  line stays, as a reading aid for the read-aloud pass.
- **Scene content pinned as tests:** test/book/cold-open, minds-eye, road-in, rewrite-live-pages, sweep-3-lows and
  intake-medicals. These include "every person has wants and a first line" (intake-medicals:11), the formula she
  called the opposite error on 25 November. The few tests in them that exercise the validator (cold-open:57,
  intake-medicals:25 and :50) move to a validator test first.
- **Word caps on scenes:** read-aloud at most 420 words (corpus.test:46), at most 520 or 1,500 (validate.mjs:138,
  :273), and "only one way for this scene to land" (validate.mjs:150).
- **The honesty rule:** test/npc-honesty, story/tools/honesty.test, the `honesty` warning (checks.mjs:427) and
  `check:npc-agent`'s honesty hits. "Never lies is never literal" is a reading matter (her taste, 24 and 25 November).
- **Level counts as quality targets:** `plot.mjs level`'s ten narrative measures (card.mjs:585-863). The one sum of
  gear against GM Core's treasure is kept.
- **The agency measure:** tier2-scene-agency-shape:82, which has no code behind it.

## To turn into questions for the reading pass

These rules hold good questions, but a reader should ask them, not a test:
- `shut`, a voice that shows the six nothing: an error today, and it becomes a reaction-pass question;
- a clue with one road, or an obstacle with one way past (card.mjs:537, :541);
- `reveal-order`, where the six learn something before the table does;
- every choice has an option that sets something (corpus.test:36);
- a severe fight's Net (card.mjs:515);
- a player's line naming dice (validate.mjs:165).

## To keep (the Boss's adjustments marked)

- **All of A and B.**
- **The record shapes:** required fields on voices and cards, and a fight's `stakes:` as a field.
- **The team-words and attribution checks:** they keep DEPTH.md free of team jargon and "Mine/Yours", which is a
  form rule of hers.
- **The `banned` corrections that are facts.** Four that are taste are pruned (X-her-pen, X-hold-back,
  X-dawnflower-plain, X-manako-never-lies).
- **The screen's own limits:** levers, people and landings a page can show, and a line's length on screen.
- **The handouts' provenance check,** without the pinned count of papers.
- **Spoiler words in player text.**
- **The reading-load caps (an adjustment):** HOW-WE-WRITE.md under 2,500 words, and CLAUDE.md's cap
  (reading-budget.test:34, :39). The agent marked them narrative, but they guard what every agent must read before
  a job, which is a cost of the tools, not a judgment of the story.
- **The Book's clock times kept equal to DEPTH.md's (an adjustment):** clock.test:50 is a consistency check between
  two documents, so it is B.

## The rules that ask for narrative tests, to change

- **CLAUDE.md:75,** "every bug found becomes a regression test". This is how the scene pins began. It gains "a bug
  in code; a story finding is fixed where it is and judged by reading, never pinned by a test".
- **TEAM.md:141 and READ-ALOUD.md:171** (the aloud rules fail the suite).
- **TEAM.md:157 and PROTOCOL.md:112-117, :436** (a level counted against the checklist).
- **PROTOCOL.md:276** (the check refuses a voice that shows nothing).
- **HOUSE-STYLE.md:208**, "write it into the check, and run it over everything already done", which becomes "add it
  to the reading pass's questions".
- **design/npc-agent.md:140** (the honesty warnings).

## Who would do it, if she says yes

One owner per part, within the two-agent limit:
- the Book Agent: test/book, validate.mjs, aloud.mjs and READ-ALOUD.md;
- the NPC Agent: tools/npc-agent's honesty and its design note;
- the Rules Agent: card.mjs's level measures and roads, with its R1 still to build;
- the Plot Agent: checks.mjs, plot.mjs level, TEAM.md, PROTOCOL.md and HOUSE-STYLE.md;
- the Boss: CLAUDE.md.
Every removal names what becomes dead code and takes it too (the agent's list: aloud.mjs, honesty.mjs bar `mask`,
the level code, the shut and reveal-order code, and their selftest cases).

## What was done (28 November)

- She chose to remove the reading-load caps too, so both went with the rest. The check on the rule files in
  `.claude/rules/` stays: it is about what Claude Code loads, not about the story.
- One helper agent made the whole removal, rather than each owner, to stay inside the two-agent limit. The Boss read
  it against this page and gated it. `npm test`: 463 files, 0 failures.
- Left for the Plot Agent, who holds the ledger: PROTOCOL.md (:109-118, :275-276, :436), the six reading-pass
  questions above, and the four corrections to prune.
