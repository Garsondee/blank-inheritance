// The eleventh edition, step 4: names that matched the wrong card, names that were missing, the length in the
// header, and where D118 to D121 are carried out. All or nothing, file by file.
// Run: node tools/edition/eleventh-fixes.mjs
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'the length', find: '**It is long:** about 93,000 words', to: '**It is long:** about 103,000 words' },
  { name: 'Granny Kame is not the keeper of the stone', find: '| Granny Kame ★ | The keeper of the Tortoise Bath |', to: '| Granny Kame ★ | She runs the Tortoise Bath |' },
  { name: 'not the tug', find: 'nobody asks about the papers until the second helping.', to: 'nobody asks about the papers until the second bowl.' },
  { name: 'the hand is Rand', find: 'At muster, Vetch reads that order out. It is the Night Off\'s order, seen being written, by somebody who has just been asked by a hand to keep it to themselves.)', to: 'At muster, Vetch reads that order out. The hand is Rand, and this is the Night Off\'s order, seen being written by somebody who has just been asked by a hand to keep it to themselves.)' },
  { name: 'the tea house is Manako\'s', find: '**The tea house.** Shigure-an is open to anybody who has the old man\'s number, on any liberty.', to: '**The tea house.** Shigure-an, Manako\'s tea house, is open to anybody who has his number, on any liberty.' },
  { name: 'the frame: who it is', find: 'The film says that one of its machines was there for half of the fight. Nobody can see who is in it.)', to: 'The film says that one of its machines was there for half of the fight. Nobody watching it can see who is in that machine, or who was running. Both are Lance Six, the Young One, who was running for his machine before anybody else knew that there was anything to run from.)' },
  { name: 'the basin: what is seen', find: 'What the player sees through the lens is true.', to: 'What the player sees through the lens is true: it is the Watcher, attending to a room of people who came to look at it kindly.' },
]);

edit('ledger/cards.md', [
  { name: 'Granny Kame\'s line', find: 'is: The keeper of the Tortoise Bath, at the high desk between the two sides,', to: 'is: She runs the Tortoise Bath from the high desk between the two sides,' },
]);

edit('ledger/decisions.md', [
  { name: 'D118 carried out', find: 'with a note of what to do if there are more or fewer than expected. topic: table from: C23 in: pending', to: 'with a note of what to do if there are more or fewer than expected.\ntopic: table\nfrom: C23\nin: B1/liberty-and-the-haunts, B1/the-haunts-of-kurose, B1/the-engine, B1.C1.E1.S11, B1.C1.E2.S4' },
  { name: 'D119 carried out', find: 'or improve the attitude of someone, which makes scenes easier. topic: table from: C23 in: pending', to: 'or improve the attitude of someone, which makes scenes easier.\ntopic: table\nfrom: C23\nin: B1/liberty-and-the-haunts, B1/the-haunts-of-kurose' },
  { name: 'D120 carried out', find: 'and instead it becomes dangerous or they uncover real plot. topic: table from: C23 in: pending', to: 'and instead it becomes dangerous or they uncover real plot.\ntopic: table\nfrom: C23\nin: B1/liberty-and-the-haunts, B1/the-turns-in-order, B1.C2.E3, B1.C2.E4, B1.C3, B1.C4' },
  { name: 'D121 carried out', find: 'and see the Watcher, through it. topic: manako from: C23 in: pending', to: 'and see the Watcher, through it.\ntopic: manako\nfrom: C23\nin: B1/a-back-street-show, B1.C3/kiris-card-and-her-show' },
]);
