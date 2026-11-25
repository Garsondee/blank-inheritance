import { edit } from 'file:///C:/Users/Hivemind/Documents/Mythica%20Machina%20Business/Blank%20Inheritance/reviews/plot-2.0/tools/edition/edlib.mjs';

const before = (scene, at, text) => ({ name: `${scene}: things, showing off, a hero point`, find: at, before: text + '\n\n' });

edit('tools/edition/rewrite-part11.md', [
  before('First Period', '**To run it.** About fifteen minutes.\n\n- **Levers.** Name the founders.',
    `**What can be found, given or taken.**
- *A little hand bell: the Dawnflower's.* Ota has twenty, tuned to the real ones, and the Dawnflower's is the one
  nobody wants to ring. He gives it to whoever asked why it is not counted, because they were the only one who
  asked. It is a toy, and it rings true: whoever carries it can make a room hear the Dawnflower when nobody on the
  hill is ringing it.
- *A postcard of the approved picture,* from a stack on his desk, for anybody who wants one. The tail is not on it.

**Room to show off.** A quick ear wins the count game, a historian knows Whale Night before Ota tells it, and a
wit gets the room laughing at the tail. A hero point, if you give one, is for whoever asks why the Dawnflower is not
counted, in a room that is groaning at it.`),

  before('Kit Issue', '**To run it.** About twenty minutes.\n\n- **Levers.** Ask Nobu properly',
    `**What can be found, given or taken.**
- *Their issue kit,* from what is left on the docket (Rule · Promotion): the Directorate's, signed for.
- *Something extra, off the books,* from Nobu, for whoever asks him properly: something the docket does not have,
  and which that recruit will want before the week is out. Write down what it was. It is on no slip.
- *One true thing about their own kit,* from the fitter, for an honest answer: knowledge, not a thing, and it is
  worth a check later.
- *The docket,* for a compound levelling bubble, quantity one, in Vetch's hand: the scene's paper, and the Errand's
  key.

**Room to show off.** Honesty wins the fitter, charm wins Nobu, and nerve, or patience, gets them past Vetch. A
recruit who knows their kit can show it at her bench.`),

  before('Second Period', '**To run it.** About twenty minutes.\n\n- **Levers.** Choose a room.',
    `**What can be found, given or taken.**
- *A screwdriver from the machine shop,* stamped with the fitter's plate and a small C.W., which Brack lets each of
  her class keep, because safe hands start with their own tools. It is a good screwdriver, and it is also the first
  thing in the six's hands with Croglang's mark on it.
- *A spare lamp lens, of the hard white kind,* from natural history, where the centipedes are kept dark: the master
  hands one to whoever asks what a centipede runs from.
- *Three spent cases from the range,* if anybody picks them up, from a brick pipe where the range officer has been
  showing what a shot does there.

**Room to show off.** Hands. Each room has one thing to try, and a recruit who is good at it can show it to a
teacher who notices.`),

  before('The Errand', '**To run it.** An hour, or a whole evening if they like the walk.',
    `**What can be found, given or taken.**
- *The requisition,* on the back of their own docket, in Manako's careful hand: the scene's prize, and evidence of
  who taught it.
- *Manako's telephone number,* for whoever asks for it.
- *A glass levelling vial,* from Madam Plink, who gives one away to every section that comes in with that docket,
  because it is funny: a real vial with a real bubble in it, and nothing else. A thing to measure with, and to
  laugh at.
- *A carbon of last month's strip,* with the pencilled question mark beside the two, from Miss Tanuma, if they
  calmed her crowd and ask what the two was: she would like somebody to tell her.
- *A ribbon of the Second Dawn,* Dame Ottoline's company, for whoever treated her as a knight.
- *From the shops of Bell Street, for their own money:* ear plugs, a charm against the count, and a policy against
  it, with the small print.

**Small wants, met here.** Manako's: *tell me how it went*, which a recruit who comes back to the tea house can
give him. Miss Tanuma's: somebody to tell her what the two was for. Dame Ottoline's: to have crossed the world for
something.

**Room to show off.** Every kind of recruit gets a stop: a calm voice at the Bell Office, a blade or a joke at the
tram stop, a clever reading of the docket, a good walker who knows the trams. A hero point, if you give one, is for
whoever calms the crowd at the Bell Office, or treats Dame Ottoline as a knight in front of the people who pay her.`),

  before('Canteen', '**To run it.** About twenty minutes.\n\n- **Levers.** Ask Taka anything',
    `**What can be found, given or taken.**
- *A second bowl,* from Lady Ladle, for anybody who looks homesick.
- *A signed cigarette card* of Bonfire Kessel, if they go to the Lance's table: he sells them. Lark collects them,
  and would trade almost anything for one.

**Room to show off.** Talk: with Taka, with a rival section, with a hall that has agreed not to notice. A hero
point, if you give one, is for whoever says Shinobu's name aloud in that hall.`),

  before('Flood Tunnel Clearance', '**To run it.** About an hour.\n\n- **Levers.** What to leave on the ledge.',
    `**What can be found, given or taken.**
- *The crates,* and what is in them, which is evidence and goes to the police under its stores slip (Rule · The
  record of the six: the finder's issue is the Quartermaster's to rule). They are the Banker's answer.
- *The Salt Dogs' share,* if they take it: money, and a debt the Salt Dogs think runs the other way.
- *Sanza's club and Nib's boat-hook,* if the two are arrested and the six keep what they were carrying. Nib wants
  the boat-hook back more than he wants to be let go.
- *Nothing from the ledge.* The small tools on it are the little ones'. If somebody takes one, write it down: the
  little ones' standing falls a step, as a thrown spanner's does, and what comes back in Chapter Three does not.
- *By morning: six pairs of proper waders,* from the machine shop, on the shop's account, the level's gift (GM Core's
  touchstone: a memento of the adventure that earned it). What they do in water is the Quartermaster's to make.

**Room to show off.** All of it, at once: the room each of them took this afternoon is the tool they have now, and
the knight's word, the panel, the light and the pipe each need a different recruit. A hero point, if you give one,
is for bringing every freelance up the ladder.`),
]);
