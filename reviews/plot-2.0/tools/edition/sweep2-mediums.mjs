// The second sweep's fix round, part 1 (25 November; reviews/depth-sweep-2.md, 0f6775c7, by the QA Agent): its eleven
// mediums and its one low to medium, fixed where each mistake is, except the three it marks as hers (section 7: L1750,
// L1668, L1814 to L1821), which are left untouched until she answers. Each change names its finding's line. Every
// change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  // L91 to L97 (F4, A7, low to medium): the front page says the C107 proposal is written, and waits on her.
  { name: 'L91: the C107 proposal is written',
    find: `As Book Five stands, the gnoll goes to space, and so does Shucks's right hand, Rand, in a locker;
  Anabala rejoins the six for the Starstone (D136, D141, D142). When the rewrite reaches Book Four, it brings you
  a proposal from the four founders' whole stories, with the players' choice as one way.`,
    to: `Two things in it are yours already: Anabala goes with the six to Absalom for the Starstone
  (D136), and the fitter never takes her (D88). Books Four and Five are now written so that each of your ways
  works, and the proposal from the four founders' whole stories is written too (\`proposals/C107-the-rift.md\`),
  with the players' choice as one way. It waits on you.` },
  // L1149 (A4, medium): the three did know of each other, in part.
  { name: 'L1149: who knew of whom',
    find: 'And three people were making themselves ready, none of whom knew about the other two.',
    to: 'And three people were making themselves ready. The exile knew the other two, and paid for both. The fitter knew him, and knew the chemist only by his hand on an invoice. The chemist knew neither of them.' },
  // L1157 (C7 against D163, medium): the two who came back are their players' to make.
  { name: 'L1157: the third person',
    find: '(He was the third human to have it, and he has never known that.)',
    to: '(He was the third person to have it, and he has never known that.)' },
  // L3196 to L3197 and L3223 (B9, H1, medium): the crate on the lorry can be opened, under the drain's own guard.
  { name: 'The Road In: the crate can be opened',
    find: `- **A recruit on the lorry tries to open a crate.** The driver stops them: breaking the seal is a matter for the
  Harbour Court, and he is not losing his licence for a recruit. He says it once, and the lorry goes on.`,
    to: `- **A recruit on the lorry tries to open a crate.** The driver stops them: breaking the seal is a matter for the
  Harbour Court, and he is not losing his licence for a recruit. He says it once, and the lorry goes on. A recruit
  who insists, or comes back to the lorry at the causeway gate, may open one. Inside are chemicals in island stores
  packing, and in one of them a grey paste that nobody can name. The seal is broken, and that is now a matter for
  the Harbour Court: Sergeant Banba writes the recruit's name on his counterfoil beside the slip, and asks them
  about it when he crosses to the island.` },
  { name: 'The Road In: what cannot happen',
    find: '- **Cannot happen.** Nobody learns what a bell was for. Nobody opens a crate.',
    to: '- **Cannot happen.** Nobody learns what a bell was for. Nobody learns what the grey paste is.' },
  // L3929 to L3931 (H1, medium): a second road to Manako.
  { name: 'The Errand: a second road to the tea house',
    find: `what it held comes again: the Bell Office's back room in Chapter Two, the knight tonight in the drain. Plink
  always sends them on to Manako.`,
    to: `what it held comes again: the Bell Office's back room in Chapter Two, the knight tonight in the drain. Plink
  always sends them on to Manako. If they never reach Plink, or turn back once they see that the docket is a joke,
  there is a second road. Miss Tanuma, if she was calmed, or the knight, if she is a friend, tells them that the old
  man at Shigure-an has helped lost recruits with that docket for years. Or a shower comes over the Slope, and the
  nearest awning is his, and he asks them in.` },
  // L4449 to L4451 against L4237 to L4238 (H3, medium): Whistle Sanza, if the drain arrested him.
  { name: 'The Night Off: the collector, by the drain',
    find: 'This week it has gone up.',
    to: `This week it has gone up.

(If Whistle Sanza was arrested in the drain last night, he is in a cell, and the one in front is a younger Salt Dog
who has never collected alone, and whistles badly to make up for it. The room can see that the six's arrest cost the
Salt Dogs a man. If Sanza was let go, he owes them one answer, and he looks at them first.)` },
  { name: 'The Night Off: what cannot happen',
    find: 'living here. Whistle Sanza always gets out of the door.',
    to: 'living here. The collector always gets out of the door.' },
  // L4977 to L4980 (H3, A6, medium): the Hearing's answer to Arima, if a machine stood on the waterfront.
  { name: 'The Hearing: if a machine entered the city',
    find: `garrison's leave. They did not: the fight was on the island's own shore, and in the channel. But the next one will
not be, and everybody in that room knows it.`,
    to: `garrison's leave. If the six kept to the island's own shore and the channel, they did not. If one of them put a
machine on the waterfront, to lift the tram clear or stand in the street, it did, and he watched it from the
garrison's steps. Either way the next one will be in the city, and everybody in that room knows it.` },
  { name: 'The Hearing: the leave, by the answer',
    find: `(The lieutenant, and what comes of him. Within the week there is a standing leave for the harbour mile, and he
renews it himself.`,
    to: `(The lieutenant, and what comes of him. If a machine stood on the waterfront, and the six tell him so plainly,
the standing leave is born of it: he would rather sign a leave than watch the Bargain broken twice. If they deny it,
he writes the denial down, and the leave comes a week later, to the letter. Within the week, either way, there is a
standing leave for the harbour mile, and he renews it himself.` },
  // L9792 to L9794 (A3, medium): the hall of names, by the count.
  { name: 'The hall of names: the count',
    find: `names cut into black stone from the
floor to higher than a ladder reaches, more than anybody could read in a lifetime. In summer an honour guard reads
every one of them aloud, and it takes days.`,
    to: `about three thousand nine hundred
names cut into black stone from the floor to higher than a ladder reaches. In summer an honour guard reads every one
of them aloud, and it takes seventeen days, one for each day the rift ran.` },
  // L9833 (A1, medium): Saelith, widowed in 4721.
  { name: 'The hall of names: Saelith',
    find: 'The widow says that they were gone before her\ngrandmother\'s time.',
    to: 'The widow says that they were gone before she came.' },
]);
