// Three holes the Quartermaster found while refreshing its plan (QUARTERMASTER.md, ee1eda86), and the rug struck from
// Book Four's Still to build (written in part 33), on the Boss's word of 25 November. Figures from QUARTERMASTER.md
// section 2 and GM-CORE.md direction 13's table, never from memory. Nothing in a sealed section: E0's own summary of
// gear (L1657) is left as it stands, and the players' page's "twenty to forty" is her question 3. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  // 1. Level 3's finds, where Chapter 3 states level 4's: at the head of its chapter.
  { name: "Chapter 2: level 3's finds",
    find: 'money (Rule · The allowance). It is one line on every liberty page, and never a scene.',
    to: `money (Rule · The allowance). It is one line on every liberty page, and never a scene.

**What there is to find this fortnight.** Level 3's finds come to about 480 credits a recruit across the fortnight
(Rule · Found and taken). Each scene says what it holds, and the Quartermaster prices it.` },
  // 2. The marks to levels 2 and 3 say what promotion brings, as the marks to 4, 5 and 6 do.
  { name: "The mark to level 2: promotion",
    find: 'have come over from the machine shop, on the shop\'s account.',
    to: 'have come over from the machine shop, on the shop\'s account. At the stores Nobu has their promotion ready (Rule · Promotion): the core step first, a tactical weapon, 350 credits\' worth, which the machine shop fits before the day\'s duties.' },
  { name: "The mark to level 3: promotion",
    find: '**The six reach level 3.**',
    to: `**The six reach level 3.**

In the morning, at the stores, Nobu has their promotion ready (Rule · Promotion): the core step first, a +1 skill
item, 600 credits' worth.` },
  // 3. The players' page names the three roads to gear. Its "twenty to forty" is left alone.
  { name: "The players' page: Gear",
    find: 'Nine is last in every queue. From your second level, each level brings promotion, and credits to spend at the stores. For something nobody stocks, ask the quartermaster.',
    to: 'Nine is last in every queue. Every day you draw kit money at the stores hatch. From your second level, each level brings promotion, and credits to spend at the stores. What you find, win or are given in the story is yours to use. For something nobody stocks, ask the quartermaster.' },
  // 4. The rug is written (part 33): its machines lock, and what the six can still do is said.
  { name: "Book Four's Still to build: the rug struck",
    find: `to write.
- **The rug.** Their machines lock for one scene. Say what they can still do while she speaks: answer her, plead
  with her, record it.
- **Waiting for you.**`,
    to: `to write.
- **Waiting for you.**` },
]);

// facts.md: one row, since the finds are now stated for every level of Book One.
edit('ledger/facts.md', [
  { name: "the finds by level",
    find: '| How Book One is built | Thirteen parts | plot | L1741, "Twelve short parts" |',
    after: '\n| Each recruit\'s finds, by level | About 50, 285, 480, 780, 1,235 and 1,850 credits, levels 1 to 6 | plot (Rule · Found and taken; the heads of Chapters 2 and 3; the marks to 5 and 6); QUARTERMASTER.md; GM-CORE.md, direction 13 | Level 3\'s was stated nowhere until the Quartermaster found it (ee1eda86) |' },
]);
