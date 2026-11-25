// C107 (25 November): who stays at the rift in Book Four. Not decided: her two messages (the first, then her
// clarification) open the question wider, with three ways and a lean, and the front page's Waiting for you and
// facts.md section 9 now say so in her words. Nothing in Books Four and Five changes on it yet: when the rewrite
// reaches Book Four, it brings her a proposal from the four founders' whole stories. And the front page's heading
// "Before you pour", an idiom that trips (her rule 18), becomes "Before you read". Every change or none, in each file.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const notes = path.join(ROOT, 'ledger/notes.md');
if (/^## C107 /m.test(fs.readFileSync(notes, 'utf8'))) throw new Error('C107 taken');
fs.appendFileSync(notes, `
## C107 · Who stays at the rift in Book Four: three ways, and perhaps at least one founder goes to space
when: 25 Nov 2026
where: her answer, through the Boss Agent, to "In Book Four, are the two founders who walk to the rift's edge Rupiah and Shucks?" (the front page's Waiting for you; facts.md section 9), and her clarification soon after
summary: Not decided. If it is a choice of which founders stay to stop the Second Impact from spreading, her ways are examples: the four old players decide for their founders; or the founders most fitting for the job stay; or those least likely to do good in space stay behind. Maybe none of the founders goes to space, but perhaps at least one should.
words: 2026-11-25 · "We could let the players decide, the four original players could make a choice for their NPC counterparts."; "I should be more clear, what I was trying to say was if it's a choice about which Founders would stay to stop the Second Impact from expanding then we could let the original players decide who? Or just pick the most fitting characters for the job, or leave behind the characters which are least likely to have a good effect if they were brought into space with the group. All examples, maybe none of the Founders come to space, but perhaps at least one should."
status: open
did: The question stays with her, reframed in her words, on the front page's Waiting for you and in facts.md section 9. When the rewrite reaches Book Four it brings her a proposal from the four founders' whole stories: who is fittest to hold a rift, and who does most good in space, with the players' choice as one option.
`);
console.log('ledger/notes.md: C107 appended');

edit('DEPTH.md', [
  { name: 'heading', find: '## Before you pour', to: '## Before you read' },
  { name: 'Waiting for you: who stays at the rift',
    find: '- **Two founders at the rift, before Book Four is written in depth.** When a rift opens over the city in Book Four, two of the founders walk to its edge. Book Five has the gnoll aboard the tug when the six leave, and Anabala with them at the Test. That leaves Rupiah and Shucks. Is that so?',
    to: '- **Who stays at the rift, before Book Four is written in depth.** When a rift opens over the city in Book Four, founders stay to stop it spreading, and the six go into space. Who stays is still open, and your ways are examples: the four old players choose for their founders; the founders most fitting for the job stay; or those least likely to do good in space stay behind. Maybe none of them goes to space, "but perhaps at least one should". As Book Five stands, the gnoll goes to space, and so does Shucks\'s right hand, Rand, in a locker; Anabala rejoins the six for the Starstone (D136, D141, D142). When the rewrite reaches Book Four, it brings you a proposal from the four founders\' whole stories, with the players\' choice as one way.' },
]);

edit('ledger/facts.md', [
  { name: 'section 9: who stays at the rift',
    find: '2. **Which two founders walk to the edge of the rift in Book Four** (L8516). Book Five has a gnoll aboard the tug,\n   too large for the ship, who gives up the bead (Hyuck), and Anabala at the Test, which leaves Rupiah and Shucks. Is\n   that so?',
    to: '2. **Who stays at the rift in Book Four** (L8516; C107, not decided). Her ways, as examples: the four old players\n   choose for their founders; the founders most fitting for the job stay; or those least likely to do good in space\n   stay behind. Maybe none goes to space, "but perhaps at least one should". As Book Five stands, Hyuck goes to space,\n   so does Rand, in a locker, and Anabala rejoins the six for the Starstone (D136, D141, D142). The rewrite brings her\n   a proposal at Book Four, from the four founders\' whole stories.' },
]);
