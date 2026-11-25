// The Baldwins' cold iron (C118, D185), 25 November 2026. Her answer to the Plot Agent's question about her old
// table's materials ledger (two hundred pounds of cold iron, 4710, the delivery hurried): yes, with full support. The
// house used cold iron nails in every outside door and cold iron in the bars on the windows, told its mitflits it kept
// intrusive, dangerous fey out, and so kept them caged, because they would rather invent, or make a weapon, than tamper
// with what stood in the way of their freedom.
//
// Where it goes: the spine (E-cold-iron, 4710), so that DEPTH.md may print the year; section 6, after Baldwin's
// parenthesis, with the ledger page marked as from her old table's records (PROTOCOL 2, in DEPTH.md's own form, since
// N054 keeps ◇ out of it); and Book Three's strike, where it is why Croglang's benches do not strike, and what it means
// for the fitter. It squares D40 and D102: no chain, no lock and no cage to see. Every change or none.
import { edit } from './edlib.mjs';

edit('ledger/spine.md', [
  { name: 'Spine: the house buys cold iron, 4710',
    find: 'leaves: Your old party took him for a man who hunted small people for sport. He hunted gnolls for sport. The mitflits he was collecting, as weaponsmiths\nmark: ◆ · ◆ D102, D108\ntold: P1.6',
    after: '\n\n## E-cold-iron · The house buys cold iron\n'
      + 'when: 4710-01-22 | 22 Abadius 4710\n'
      + 'what: The house of Baldwin buys two hundred pounds of cold iron for its foundry, and asks for it early, in the years the workshops fill with the weaponsmiths he is collecting. It goes into nails in every outside door of the manor and its works, and into the bars on every window. The clan is told that it keeps intrusive, dangerous fey out of its home. It keeps the clan in, because they will not pass it, and would rather invent, or make a weapon, than tamper with what stands between them and their freedom\n'
      + 'leaves: A cage that nobody calls one. The same iron, and the same story, at Croglang Works in Kurose\n'
      + 'mark: ● the order, from the old table\'s records · ◆ what it was for (C118) · ◇ the years the workshops filled\n'
      + 'told: P1.6, B3.C10/the-strike' },
]);

edit('DEPTH.md', [
  // ---- section 6: how the house kept its mitflits in
  { name: 'Section 6: the cold iron in the doors',
    find: 'redeemable person in this story: he has chosen his own power and profit over every other consideration, and he always will.)',
    after: '\n\nThe house took no chances all the same. Every outside door of the manor and its works had cold iron nails in it, and every window had cold iron in its bars. The clan was told that the iron kept intrusive, dangerous fey out of its home, and believed it, because that is what any frightened people would want. It kept them in. The clan would not pass cold iron (section 4 says why, and why it cannot hurt them), and a mitflit would rather tinker with an invention, or make a weapon, than tamper with whatever stands between it and its freedom. So there was no chain, no lock and no cage to see. The house never chained a mitflit. It hung cold iron over the doors they were not to pass, and the fear did the rest.\n\n'
      + '(From your old table\'s own records: the house\'s materials ledger for the first months of 4710, written for your table, shows two hundred pounds of cold iron bought for the foundry, and the delivery hurried. Those were the years the workshops filled with the weaponsmiths he was collecting. Your old players may remember the page. Book Three, The strike, shows them the same iron again.)' },

  // ---- Book Three, Chapter 10: the strike
  { name: 'The strike: why Croglang\'s benches do not strike',
    find: '(If one of the six is a mitflit, the strikers ask them to sit down beside Bobbin, and the fitter asks them to keep working. Whichever they choose is the first thing either side says to them for a week.)',
    after: '\n\n(Why Croglang\'s benches do not strike. Every outside door of the works has cold iron nails in it, and every window has cold iron in its bars: to keep out the fey, its mitflits have been told. It is the house\'s old method, with the house\'s old story (section 6). A table that goes to the works this week can see it, and Pip, or a Saucer Family recruit, knows at once what it means. Your old players will know the house.)\n\n'
      + '(What it means for the fitter. She has walked through those doors for thirty-six years. The man who took the cold iron out of her head is the man who nails it into her people\'s doors: he keeps the fear in the many, and took it out of the one he needed, who would get even. She calls it management. A table that makes her look at the nails, as what they say about her people and so about her, is on one of the roads by which she can be saved (D18).)' },
]);
