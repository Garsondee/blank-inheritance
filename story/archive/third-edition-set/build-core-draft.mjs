// Builds core-draft.md: Ingram's Core, copied word for word from canon/core.md (read only),
// with proposed additions set apart under each section. Run:  node build-core-draft.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const core = fs.readFileSync(path.join(here, '..', '..', '..', 'canon', 'core.md'), 'utf8').replace(/\r\n/g, '\n');

// Split her Core into its sections, untouched.
const sections = {};
let current = null;
for (const line of core.split('\n')) {
  const m = line.match(/^## (.+)$/);
  if (m) { current = m[1].trim(); sections[current] = []; continue; }
  if (current) sections[current].push(line);
}
const hers = name => {
  if (!sections[name]) throw new Error('The Core has no section called "' + name + '"');
  return sections[name].join('\n').trim();
};

const P = (title, lines) => `\n\n### Proposed${title ? (title.startsWith('(') ? ' ' : ': ') + title : ''}\n\n` + lines.map(l => '- ▸ ' + l).join('\n');

const out = [];
out.push(`# The Core · a draft for you to judge

*From Fable 5.2, with Plot 2.0, 14 to 16 November 2026. \`canon/core.md\` itself is untouched.*

**How to read this.** Every section below starts with your own Core, copied word for word by a script, so not one
of your lines has been changed, cut or reworded. My suggestions sit apart under a **Proposed** heading, and each
line of mine starts with ▸. Lines marked *(Plot 2.0)* only belong here if you accept that part of the design. The
one section I propose to replace is "Working together"; your original is printed beneath my version so you can
compare them. The last section lists what I changed and why.

**The short version of what I am suggesting.** Your Core is strong on what the story is. It is thinner on three
things that would have made this pass easier: the one idea that joins the factions together; a few rules for how
choices are handled, so the campaign does not drift into a corridor; and a clear picture of how you and a model
work on something big.`);

out.push(`## What this is\n\n${hers('What this is')}` + P('', [
  'A model reads this page first. Then it reads what canon holds about whatever it is about to touch, including the idea files in `canon/ideas/`, which are easy to miss and hold many of your best unplaced ideas.',
  'When a line on this page seems wrong, say so and propose a fix. Never work round it quietly.',
  'This page stays short. When a section grows past a screen, some of it belongs in canon.',
]));

out.push(`## The story in brief\n\n${hers('The story in brief')}` + P('the idea that joins it (Plot 2.0)', [
  'Everything in this story becomes what it is mistaken for. The Directorate will mistake the Watcher for the Event, and that mistake is how the Event happens. The players\' task is to see accurately.',
  'Everyone is trying to prevent the same disaster, and each is carrying one ingredient of it to the same place: the call (the dig), the listener (the Watcher), the fuel (the second vial), the food (Sap), and the lessons (every siren and every fight).',
  'The mitflits are the lost ship\'s hands, the fragment of Mother is its mind, and the Watcher is its eyes. Getting the mitflits home, and settling the Watcher without destroying it, are the same ending.',
]));

out.push(`## How we handle the plot\n\n${hers('How we handle the plot')}` + P('how choices are handled', [
  'Remember always, branch rarely. Every scene acknowledges something the players did, and lets it change who is present and what is possible. The story truly divides only at a short list of named forks.',
  'Every scene opens with a state read: two or three lines saying what it checks in the record, and what changes.',
  'The record holds five needles (Heat, Mass, the Mirror, the Nerve, Posture), every attitude, who holds each thing that matters, and debts and promises by name. A needle moves only on a real cause, never on a schedule.',
  'Each force asks one standing question of any event. A slow force is slow because it has no form for the event, never because the plot needs it to be.',
  'A recurring villain\'s escape is seen the first time it is used; its failing condition is written down before they appear; every appearance costs them something the players can see and gives the players something; and damage the players did stays done.',
  'Every Book finishes something: at least one arc ended, one big villain moment, and a clear change in where the six stand.',
  'Every chapter has one lesson and one breather. No run of three dark beats. Name each session\'s peak, and choose its ending on purpose.',
]));

out.push(`## Secrets and mystery\n\n${hers('Secrets and mystery')}` + P('', [
  'Two pasts, two rules. The founders\' past is played, in flashbacks that have fixed points and blanks the table fills. Manako\'s past is never played: it is told by witnesses who each colour it, and the players decide whom to believe.',
  'A history lesson may be wrong on purpose. GM text never corrects it. A later lesson does, or a flashback.',
  'Baldwin\'s name is public history: the Counterfeiter, who was banished in 4808 and died in exile. That he is alive is the secret.',
]));

out.push(`## How we write\n\n${hers('How we write')}` + P('', [
  'A report to Ingram reads the way a trusted GM assistant would say it across a table: the idea first, why her players will enjoy it, and what it costs. Plain, warm and specific.',
  'When a model proposes changes to her work, it lists them: kept, grown, changed or dropped, each with what it would cost to rewrite and when it has to be settled.',
]));

out.push(`## The cast\n\n${hers('The cast')}` + P('', [
  'Every recurring person has a ladder: the meetings, in order, that each change something. A meeting that moves nothing is cut.',
  'Everyone wants something from the six. A person who wants nothing from the players is scenery.',
  'Every Book has someone the players love to hate, and someone they like who is in danger.',
  'Everyone who matters across more than one Book has a profile in three parts: what is set in stone, what was prepared before the adventure, and what has happened at the table. It is read before writing for them, and its third part is written after every evening and outranks the other two.',
]));

out.push(`## The world\n\n${hers('The world')}` + P('(Plot 2.0)', [
  'The Directorate\'s working word for the rift it waits for is the Event.',
  'The Lid. Round a measured grain of the second vial the Directorate built a last resort that fights a rift with a rift. It was tested once, at sea, in 4879: three technicians were taken, and the place is still called the Glass Shoal. Nobody has fired it at a real rift.',
  'Second Impact is a way through, opened by the Watcher with nobody to steer it, and held open at its far end. That is why it cannot be closed from Golarion.',
  'The Reserve Battery: nine weapons sent by the worst rulers of Golarion, behind nine doors under the Rock. Each makes somebody other than its target pay. Three are the work of Baldwin\'s captive mitflits, with his stamp hidden under the donor\'s crest. The four found out, and kept them.',
  'The False Impact, 4797, which the city calls Whale Night: the one time the doors opened. Baldwin counterfeited the Event to sell guns and to rob the deepest vault. He was a lawful merchant of war until the four proved it, in 4808. It is why Kurose punishes anyone who frightens it, and why the Directorate\'s first thought is *hoax*.',
  'The rift takes; it does not kill. Those it swallowed are alive, somewhere nobody can see. A rift closed gently gives back what it took. Since 4721, when two strangers fell out of a splinter of it, a very few have known: the four, a council and a goddess. They agreed to tell nobody.',
  'Sarenrae stood in the first rift\'s way at her own temple door, and it cost her an arm. Every god saw it. Fear, not kindness, is why the world paid for the Directorate.',
  'Kurose is the most protected city on Golarion. Every god keeps a temple there, listening. The smallest monster is treated as an emergency and crushed.',
  'The Rock is ancient: a shaft cut by survivors of the first crash, under one great sealed door, who ran out of power far short of the ship and switched themselves off. About three thousand of them sleep in Cold Storage. Only the lower half of the Shaft is the work of the Directorate.',
  'The world keeps its magic: less of it loose in the air, more of it in artefacts, batteries and people.',
  'Kurose is filling with people who came to save the world, and who take adventurous work for money. They are a fifth force, and nobody commands them.',
  'The alghollthu made the world despise mitflits, because they fear them. It is a story, never a law: in Kurose they have never been treated as vermin.',
  'Baldwin read an alghollthu stone long before the old adventure. He believed that weapons from the stars had killed two gods, and that owning them would make him one. He has collected mitflits ever since, as weaponsmiths. The stone was prepared for his family by its keeper, a living alghollthu, which has used the house as its puppet for generations.',
  'Concord Hill is the gods\' warning system. Twenty bells ring by themselves when trouble is coming, and the count says how bad. No bell has ever rung for the Watcher.',
  '*(This one would change a line of yours above.)* The generation ship fell about ten thousand years ago, in what was really first contact. It had offered its technology freely, evenly and never too fast. The gods could not agree. One god stole from it, alone, and another struck without knowing why. A warning shot, turned aside, sank Azlant. Its weapons hold and do not kill, so the two have been held ever since. The alghollthu took the credit. The search ship came a thousand years later; a faction of the gods buried it, and the rest kept quiet. Your line says "tens of thousands of years ago". Section 2.2 of `01-history.md` gives the case for the change, and for leaving it.',
]));

out.push(`## Manako, Aoi, Hori and Cicada\n\n${hers('Manako, Aoi, Hori and Cicada')}` + P('(Plot 2.0)', [
  'Manako\'s apocalypse is the day the Directorate meets the Watcher by surprise and reaches for the Lid. His method is inoculation: let the city see it gently, a little at a time. His audience is the city, not the Directorate. His deadline is the day the six first fly the new Frames.',
  'For most of a year his releases harmed nobody and nothing formed. The first children rose after a Directorate section fired first. He has believed ever since that the harm comes from the response, and he is half right.',
  'The Envoy came to an open evening in Bell Street, held with a proper permit. It wore a face made from Aoi\'s. The city remembers it as the Bell Street séance.',
]));

out.push(`## The people who matter now\n\n${hers('The people who matter now')}` + P('(Plot 2.0)', [
  '**Inspector Sumida**: the police\'s face, and the sergeant who left Hori alone for two minutes.',
  '**Kudo**: the lawyer on the radio; he defended Manako\'s circle, and his daughter is Shinobu.',
  '**Section Two**: the favoured section, with the Young One as its lead pilot; the rivals of the six\'s own age.',
  '**Pip**: the first mitflit they free.',
  '**Evangeline Bright**: the Certifying Fitter, and the first mitflit they meet. She carries the common knowledge about her people. She is also Baldwin\'s spy, by her own choice, his second in command for operations, and his chosen successor: likeable first, built slowly, and in Book IV she steals the ship, to save Golarion herself and to make the gods answer for the first night. She is defeated very late, and can be saved by empathy. Nothing a player can read hints at it.',
  '**Captain Momo**: a tug captain from another world, who came because somebody was calling for help. She has a small ship.',
  '**Dame Ottoline Marsh**: a knight who came to save the world and was given a tram stop.',
  '**Assessor Reitz**: Abadar\'s bank on the island. Its help has a price: what is judged safe must be studied and shared.',
]));

out.push(`## The shape of the story\n\n${hers('The shape of the story')}` + P('(Plot 2.0)', [
  '**Book I** has a shape: they are sent, they are noticed, they get there first. It ends in Bell Street on the anniversary of the Envoy, where somebody can stop the first shot.',
  '**The ending:** the ship needs eyes, and a piece of the Watcher that someone raised can become them. The last scene is asking it to call the rest home.',
  '**Three homecomings in one ending:** the mitflits go home, the Watcher is called home, and everyone the first rift took comes home.',
  '**What causes the Second Impact:** Baldwin holds the gods to ransom with fuel his spy took from the vault, loaded into a gun the founders kept. He does not mean to fire. The Watcher finishes it.',
  '**How Book IV ends:** the great ship is stolen from under the six by the fitter they trusted. They climb back out through everything they disturbed, and leave in a tug. Book V begins small.',
  '**A goddess on their side:** Rand, Shucks\'s hand, has been looking for Sarenrae\'s arm. The players can win it back in Book III, and she then helps them, within limits.',
]));

out.push(`## How we work together

*This replaces "Working together". Your original is printed underneath.*

- ▸ **Roles.** Ingram directs and decides, because she is the one who runs it. Models think boldly, propose, draft and keep canon tidy. Nothing that shapes the story is settled without her.
- ▸ **Three ways of working, and when to use each.**
  - *Talking it through:* for one scene or one decision. The model arrives informed, talks in story terms, and listens.
  - *A report:* for anything big. A free pass, written outside canon in a folder of its own, with a list of every change and its cost. Nothing in canon moves until she chooses. It runs on the strongest model at its highest effort, and the first line of the report says which model and effort actually ran.
  - *Filing:* what she says about the story is filed the same turn, word for word.
- ▸ **Bringing her a decision.** Say what the thing is before asking about it. Say what is fixed, why it matters now, each option played out in the short and long run, how each survives the players doing something else, and a recommendation. No more than ten at a time, the easiest first.
- ▸ **Leave her the lines that are hers.** When a decision is a word, a name or a sentence only she should write, leave the space, say what to weigh, and offer candidates.
- ▸ **What a model may do without asking:** write in pencil; draft scenes; merge duplicates and review its own merges; fix a file that disagrees with this page; recommend an answer to an open question, marked as a recommendation.
- ▸ **What always waits for her:** anything in ink; anyone she has rated seven or higher; when a secret is revealed; anything the players will hear that touches a secret; dropping an idea of hers.
- ▸ **When her words and a model's idea disagree,** the model says so, shows both, recommends one, and she decides. A line of hers is never replaced silently and never worked round.
- ▸ **Research before proposing.** Read the idea files as well as the plans. (The first Plot 2.0 draft skipped them, reinvented three things she already had, and broke two of her rules.)
- ▸ **After every evening at the table:** the debrief, then the Watcher's between-session steps, then the next evening's preparation.
- ▸ Her seal, on the Book page or in chat, approves a page.

### The section this replaces, word for word

${hers('Working together')}`);

out.push(`## Still open\n\n${hers('Still open')}` + P('', [
  'The decisions in `07-decisions.md`, beginning with what Evangeline wants with the ship.',
]));

out.push(`## What I changed, and why

1. **Nothing of yours was reworded.** Every section opens with your text, copied by a script.
2. **Added: the idea that joins the story** (three lines). The Core says what each faction is. It did not say what makes them one plot.
3. **Added: seven rules for handling choices.** They are the difference between a wide world and a corridor, and they come from your own craft library and idea files.
4. **Added: the two-pasts rule.** It protects your biggest secret, and it settles which history is played and which is told.
5. **Added: how a report to you should read,** and that every proposal comes with a change list and its cost.
6. **Added: three rules for the cast.** Ladders, wants, and someone to love to hate.
7. **Replaced: "Working together",** with a fuller picture of how we work: three ways of working, how a decision is brought to you, what a model may do alone, what always waits for you, and the lesson of this pass, which is to read the idea files first.
8. **Marked: everything that depends on Plot 2.0,** so you can take the process changes without taking the story changes, or the other way round.
9. **One thing I would trim, and did not:** "The people who matter now" and parts of "The world" are detail that canon already holds. If the page ever feels long, those are the first to move.
10. **From your notes of 14 November:** three proposed lines. One rule under "The cast" (three-part profiles), and two facts under "The world" (the Reserve Battery, and the False Impact). The history behind them is in \`01-history.md\`.
11. **From your notes of 15 November:** the two facts above are corrected (three guns, not six; a lawful merchant until exposed), and ten lines are added across "The world", "Secrets and mystery", "The people who matter now" and "The shape of the story". One of them would change a line of yours: how long ago the ships fell.
12. **From your notes of the evening of 15 November:** first contact as a theft; the stolen ship; Baldwin and the stone; the people who came to save the world; and two new people.`);

fs.writeFileSync(path.join(here, 'core-draft.md'), out.join('\n\n') + '\n');
console.log('core-draft.md written:', out.join('\n\n').length, 'characters;', Object.keys(sections).length, 'sections of the Core copied');
