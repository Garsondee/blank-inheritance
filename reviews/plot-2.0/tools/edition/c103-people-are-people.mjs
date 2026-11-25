// C103 (25 November): people are people. Her words: "Can we not just assume that characters have internal
// motivations, things they don't want to speak about or things that they are covering up? If I ever said she didn't
// lie it was specifically in that she tells the players the truth which is that the few Mitflits in the city are
// treated like vermin." So no person carries "never lies" or "does not lie" as a trait. Each line says instead what
// the person tells truly, to whom, what they keep back, and why. Doctor Mordant and Takamine keep her C102 meaning,
// very honest, said plainly with what each leaves unsaid. Manako's lines (he lies to keep his people safe) and
// Mr. Ibuki's curse (C83) stand. Two lines are in Scene 3, which is sealed, and is re-validated with this note.
// Every change or none, in each file. Archive DEPTH.md first, then node tools/edition/rewrap.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const pairs = (list) => list.map(([find, to], i) => ({ name: `#${i + 1}`, find, to }));

edit('DEPTH.md', pairs([
  // Evangeline: Part One, the gallery, Assembly, the audit, the turn.
  ['She never lies. She simply never mentions it, and the most outspoken person on the island is never asked what she has left out.)',
    'What she says plainly is the harsh truth about how the few mitflits in the city are treated, which is like vermin, even when it makes the room uncomfortable. What she does, she never mentions, and when covering it needs a lie she tells one without a flicker. The most outspoken person on the island is never asked what she has left out.)'],
  ['Nothing she says in this Book is a lie. At Assembly she does not speak.', 'She says the harsh truth about how the city treats mitflits, and keeps what she does to herself. At Assembly she does not speak.'],
  ['None of that shows, and nothing she says in this Book is a lie.)', 'None of that shows.)'],
  ['She does not thank anybody. She does not lose her temper. Nothing she says is false.', 'She does not thank anybody. She does not lose her temper. She certifies only what is true.'],
  ['She does not gloat, and she does not lie.', 'She does not gloat, and this time she tells them the whole truth.'],
  // Doctor Mordant: the gallery, its Known by, Scene 3 (sealed), the second queue, the regulars.
  ['who never lies: what he may not say, he says he may not.', "a very honest man: what he may not say, he says he may not, and what the founders keep, he leaves unsaid."],
  ['(head of Medical, never lies, does everything left-handed)', '(head of Medical, plain-spoken, does everything left-handed)'],
  ["He never lies: what he may not say, he says he may not, or leaves unsaid. That is how he has kept the founders' secrets for two hundred years.",
    "He is a very honest man: what he may not say, he says he may not, and the founders' secrets, which he has kept for two hundred years, he leaves unsaid."],
  ['He cannot be made to say what irregular means, and he does not lie to get out of it. He says that he is not allowed to say.',
    'He cannot be made to say what irregular means: he says that he is not allowed to say.'],
  ['He does not say what the marker is a trace of. He does not lie about it.', 'He does not say what the marker is a trace of: he says that he may not.'],
  ['works one-handed, and never lies.', 'works one-handed, and is very honest.'],
  // Takamine: the gallery, Assembly.
  ['the question he is asked, and never lies. Starts indifferent to the six.', 'the question he is asked as plainly as he can, and leaves unsaid what the island does not talk about. Starts indifferent to the six.'],
  ['(What each of them leaves out. Takamine never lies, and he still gives a modified truth.', '(What each of them leaves out. Takamine is a very honest man, and he still gives a modified truth.'],
  // Taka, Kiri, the Young One: kept only as the scene needs them, with the motive.
  ['Taka does not lie, boast, or go quiet on them.', 'Taka does not boast, or go quiet on them: he likes them, and tells them what he knows.'],
  ['Kiri does not lie to them. Nobody', 'Kiri tells them plainly what Cicada believes, because she wants them to look up, and a lie would spoil it. Nobody'],
  ['Kiri does not lie to a room. She says that', 'Kiri wants the room to trust what it is about to see, so she tells it the truth: she says that'],
  ['The Young One says nothing false about the case: it is for his eyes.', 'The Young One will not discuss the case: it is for his eyes.'],
]));

edit('ledger/cards.md', pairs([
  ["He takes the six's blood, and never lies.", "He takes the six's blood. He is very honest: what he may not say, he says he may not, and the founders' secrets he leaves unsaid."],
  ['She talks with very little filter, never lies, and uses the harsh word when it is the true one.',
    'She talks with very little filter, and uses the harsh word when it is the true one: above all the truth about how the few mitflits in the city are treated, like vermin. She lies when she needs to, as a spy does.'],
]));

edit('ledger/voices.md', pairs([
  ['never: Lie: what he may not say, he says he may not, or leaves unsaid. Say what the screen is for before he is permitted.', 'never: Say what the screen is for before he is permitted. Tell what the founders keep.'],
  ['never: Speak. Trust anybody. Sign anything false.', 'never: Speak. Trust anybody. Sign with any name but its own.'],
  ['never: Sign for something unsafe. Say anything false. Let her face tell anybody anything.', 'never: Sign for something unsafe. Let her face tell anybody anything.'],
  ['never: Lie to them. Betray them. Turn on his own section either.', 'never: Betray them. Turn on his own section either.'],
  ['never: Wait for a letter to be answered. Lie to a room.', 'never: Wait for a letter to be answered. Ask a room to look without telling it why.'],
]));

edit('ledger/secrets.md', pairs([
  ["cover: A brisk, exact craftswoman, and the six's friend. Everything she says in Book I is true.", "cover: A brisk, exact craftswoman, and the six's friend, who says the harsh truth about how the city treats mitflits."],
]));

edit('FOUNDERS.md', pairs([
  ['(yours: he never lies)', '(yours: he is very honest)'],
  ['Rand signs nothing false.', 'Rand signs everything with its own name.'],
]));

edit('ledger/RUN-LOG.md', pairs([
  ['never lies; your own words for her (C17) support it, so it stands unless you say otherwise.',
    'never lies; your own words for her (C17) support it, so it stands unless you say otherwise. *Corrected 25 November (C103): she never said it. Her words for her were that she speaks the harsh truth, which is that the few mitflits in the city are treated like vermin, and the line is gone.*'],
]));

edit('HOUSE-STYLE.md', pairs([
  ['But "never lies" is not wrong in itself: "Saying someone never lies should just mean they are very honest. It means they can effectively choose not to share things they\'d be forced to lie about." (C102.) It is right for anybody who truly does not lie, Doctor Mordant, Takamine and Evangeline among them, and wrong only for somebody who does, as Manako does. So before changing it, I search the plot for a place where the person lies outright, and change it only if there is one.',
    'And it went wrong three more times in four days, each time a "never lies" read as if the person were a robot (Mordant, Takamine, Evangeline). Her default since 25 November: "Can we not just assume that characters have internal motivations, things they don\'t want to speak about or things that they are covering up?" (C103.) So every person has inner motives, things they will not speak about, and things they cover up, and can lie. I never write "never lies" or "does not lie" as a trait. I write what is meant: what the person tells truly, to whom, what they keep back, and why. Where she means "very honest" (C102: "Saying someone never lies should just mean they are very honest"), I say very honest, and what that person leaves unsaid. A statblock never loses Deception or the Lie action for a line like this. `plot.mjs check` refuses the phrase (`honesty`, `tools/honesty.mjs`), except for Mr. Ibuki\'s curse (C83).'],
]));

const file = path.join(ROOT, 'ledger/notes.md');
const t = fs.readFileSync(file, 'utf8');
if (/^## C103 /m.test(t)) throw new Error('C103 taken');
fs.appendFileSync(file, `
## C103 · People are people: inner motives, things kept back and covered up, and they can lie
when: 25 Nov 2026
where: the Boss Agent's report on Evangeline's statblock (built with no Deception, "since she never lies"), and its question whether to keep the phrase
summary: Characters have inner motives, things they do not want to speak about, and things they cover up, and they can lie. "Never lies" was read literally, as if the person were a robot, for the third time. Her only statement about Evangeline's honesty was that she tells the players the truth that the few mitflits in the city are treated like vermin. From now on no person carries "never lies" or "does not lie" as a trait; each line says what the person tells truly, to whom, what they keep back, and why.
words: 2026-11-25 · "Is this the third time you've read "This character tells no lies" and assumed it was literal?"; "Are we saying this about anyone else?"; "Can we not just assume that characters have internal motivations, things they don't want to speak about or things that they are covering up?"; "If I ever said she didn't lie it was specifically in that she tells the players the truth which is that the few Mitflits in the city are treated like vermin."
did: The sweep she asked for ("Are we saying this about anyone else?"), by tools/edition/c103-people-are-people.mjs. DEPTH.md, seventeen lines: Evangeline five (Part One's The fitter, the gallery, Assembly, the audit, the turn), Doctor Mordant six (the gallery and its Known by, Scene 3 twice, the second queue, the regulars), Takamine two (the gallery, Assembly), Taka one, Kiri two, the Young One one. Each says what is meant: Evangeline tells the harsh truth about how the city treats mitflits, and lies when she needs to; Mordant and Takamine are very honest (C102), with what each leaves unsaid; Taka, Kiri and the Young One by their motive. Manako (he lies to keep his people safe) and Mr. Ibuki's curse (C83) stand. The ledger: Mordant's and Evangeline's cards; V-mordant, V-rand (it signs Medical's orders with its own name), V-fitter, V-taka and V-kiri; S-evangeline's cover; FOUNDERS.md's two lines; RUN-LOG's line, marked corrected. HOUSE-STYLE.md rule 17 rewritten to her default. A new error in the plot check, honesty (tools/honesty.mjs, with tests), refuses the phrase in DEPTH.md, voices.md and cards.md, Ibuki's curse allowed. Scene 3 is sealed, and is re-validated with this note.
status: done
`);
console.log('ledger/notes.md: C103 appended');
