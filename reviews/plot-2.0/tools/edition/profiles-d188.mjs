// The profiles (D188, from C125), 25 November 2026. Her words: "Should we include profiles in DEPTH.md for all the
// most plot important characters with their timeline / history at the start of that profile?", and "any that are plot
// critical or who are holding important private information that needs to be revealed only at the correct time".
//
// A new section at the end of Part One, The people: twenty-four profiles. The six she named (Baldwin, Evangeline and
// the four founders), then everybody who holds a secret, or is one, that comes out after the six first meet them
// (ledger/secrets.md), or never. Each opens with two blocks that `plot.mjs profiles` writes from the ledger (the life in
// dates; the secrets, with when the table, the six and the world learn each), then who they are and what they want,
// said here once, then a third built block, where the story tells them (the card's `told:`).
//
// The written part is moved, never copied: from The people of Book One (its row keeps the name and a short label, and
// points here) and from the gallery (its entry keeps where the six meet the person, the attitude and the numbers, and
// points here). Where DEPTH.md said nothing of what a person wants, the want is their voice's, which is already in the
// ledger; where nothing says it, "not decided yet". The cards gain their profile in `told:`; Ondine and Hinata, who
// had voices and secrets and no card, gain cards. D188; C125 closed. DEPTH.md's edition before it is archived first.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';
import { OPEN, CLOSE, refreshProfiles } from '../profiles.mjs';
import { loadLedger, depthSections } from '../lib.mjs';

const LABEL = {
  she: ['Who she is.', 'What she wants.'], he: ['Who he is.', 'What he wants.'],
  it: ['What it is.', 'What it wants.'], they: ['Who they are.', 'What they want.'],
};

// [heading, card, pronoun, also, who, wants, where the words come from]
const PEOPLE = [
  ['William Charles Baldwin', 'baldwin', 'he', 'the Baldwins, the house of Baldwin',
    'Lord of a mining house on Kortos, and armourer to a frightened world. In Kurose he is Mr. Croglang, of Croglang Works, whose works supply the island\'s steel, and in Book One his face is Mr. Pell\'s.',
    'A place among the gods. Until then: the still, a frightened city, and everything that the gangs own.', 'want: his voice (V-landlord)'],
  ['Evangeline Bright', 'evangeline', 'she', null,
    'The Directorate\'s Certifying Fitter: a mitflit of the door-keepers\' line. She says the harsh truth about how the city treats mitflits, and keeps what she does to herself.',
    'To be asked. And something else.', 'who: the gallery; want: the people of Book One'],
  ['Hyuck, the Test Pilot', 'hyuck', 'he', 'the four, the founders',
    'A founder, though nobody says so: a gnoll, who talks to his ancestors. On the island he is the Test Pilot, in the worst machine on the island.',
    'Pilots who are harder to kill.', 'the people of Book One'],
  ['Rupiah, the administrator', 'rupiah', 'he', 'the four, the founders',
    'A founder: a whisper elf and an oracle. On the island he is the administrator, the elf at the end of the platform, and the stern one. At night, incognito, he plays his instrument in the city.',
    'The island still paid for next year.', 'the people of Book One'],
  ['Shucks, Doctor Mordant', 'shucks', 'he', 'the four, the founders',
    'A founder: a skeleton with a doctor\'s hands. On the island he is Doctor Mordant, head of Medical, under the name the island knows, and nobody on the island says so. He is a very honest man: what he may not say, he says he may not, and what the founders keep, he leaves unsaid.',
    'To keep six carriers together, and alive.', 'who: the gallery; want: the people of Book One'],
  ['Anabala', 'anabala', 'she', 'the four, the founders',
    'A founder: a mitflit, the Council\'s engineer, who designed the Frames.',
    '*Not decided yet.*', 'who: her card; want: nothing says it'],
  ['Manako', 'manako', 'he', null,
    'A kind old chemist, who keeps the corner table at Shigure-an, his tea house, and founded Cicada.',
    'To be asked a real question.', 'the people of Book One'],
  ['Kiri', 'kiri', 'she', null,
    'A stage magician, and one of Manako\'s four lieutenants: Cicada\'s shows.',
    'The whole city to look up, tonight.', 'the people of Book One'],
  ['The Soldier', 'soldier', 'he', null,
    'One of Manako\'s four lieutenants, and Cicada\'s armed wing: once a Directorate instructor called Kuze.',
    'Nobody dead, ever again.', 'the people of Book One'],
  ['The Anchor', 'anchor', 'he', null,
    'Genta, a hungerseed docker with a hook: one of Manako\'s four lieutenants, who runs Cicada\'s street crews.',
    'Every name on a list to answer.', 'the people of Book One'],
  ['Mr. Nezu, the Bookkeeper', 'fixer', 'he', null,
    'A ratfolk who was a bank clerk: one of Manako\'s four lieutenants, who keeps Cicada\'s money.',
    'The circle solvent, and not to look at who pays.', 'the people of Book One'],
  ['The Young One', 'young-one', 'he', null,
    'The youngest pilot of the Duty Lance, Lance Six, whom the papers call the Young One. His name is Sora.',
    'Nobody on the island to shoot at something innocent.', 'who: his card and the story; want: his voice (V-young-one)'],
  ['Nozomi', 'nozomi', 'she', null,
    'The pilot who said no: she walked out of Section Four, and conducts the night tram.',
    'Not to be made into a slogan.', 'the people of Book One'],
  ['Deputy Director Takamine', 'takamine', 'he', 'the senior staff, the senior Directorate',
    'The Deputy Director: a fair and careful man, standing in for four absent founders, in charge of an institution that is afraid of being wrong again. He answers the question he is asked as plainly as he can, and leaves unsaid what the island does not talk about.',
    'An answer he can file without lying.', 'who: the people of Book One and the gallery; want: the people of Book One'],
  ['Rand', 'rand', 'it', null,
    'Shucks\'s right hand, and Doctor Mordant\'s, with a life of its own. Gone rogue, it lives hidden in the city, under the roof of Sarenrae\'s temple, with the island\'s honest archive, and he does not know where.',
    'A goddess\'s arm, out of a rift, and pilots to fetch it.', 'the people of Book One'],
  ['Nobu', 'nobu', 'he', null,
    'The island\'s quartermaster, who is generous.',
    'To go on paying for something he saw at seventeen.', 'the people of Book One'],
  ['Mayor Okabe', 'mayor', 'he', null,
    'A tanuki, once a fish auctioneer: the mayor of Kurose. He and his secretary, Mr. Ibuki, are a tanuki and a kitsune, the two great tricksters of the old stories, and both of them are being played.',
    'Kurose open for business.', 'the people of Book One'],
  ['Mr. Ibuki', 'ibuki', 'he', null,
    'A kitsune: the mayor\'s secretary, who runs the Liaison Office. With the mayor he is city hall, the other of its two tricksters, and is being played as the mayor is.',
    'Kurose open for business, as the mayor does.', 'the people of Book One'],
  ['Mr. Pell', 'pell', 'he', null,
    'Company secretary of Croglang Works, in grey gloves: Baldwin\'s face in Book One.',
    'Whatever his employer wants, delivered with a gift.', 'the people of Book One'],
  ['Dry Jiro', 'jiro', 'he', null,
    'A catfolk who cannot swim, and the boss of the Salt Dogs: tugs, crates, and tickets for the last boat.',
    'The harbour left as it is, his tallies honoured on the day, and his name on nobody\'s list.', 'who: the people of Book One; want: his voice (V-jiro)'],
  ['Hori', 'hori', 'he', null,
    'The constable who fired in Bell Street, and now a night watchman.',
    'Somebody to ask him.', 'the people of Book One'],
  ['Ondine Ninebells', 'ondine', 'she', null,
    'A Fey of great power, from her part of the First World: the illusionist at Kamo-ya, and the Fey who cursed Mr. Ibuki.',
    'Her gnomes back, and to be thanked for what she gave them.', 'who: Kamo-ya and the ledger; want: her voice (V-ondine)'],
  ['Hinata', 'hinata', 'she', null,
    'The gnome at Kamo-ya, in the duck costume: the youngest of the family that ran from Ondine Ninebells\'s household in the First World.',
    'To stay hidden, and for the song to stop without anyone calling the Fey back.', 'who: Kamo-ya and the ledger; want: her voice (V-hinata)'],
  ['The keeper of the stone', 'keeper', 'it', null,
    'A living alghollthu, which can wear a human face: the keeper of the stone that the Baldwins read, still in the water off Kurose.',
    'That mitflits stay small. Part One, section 6, says why, and what the Baldwins are to it.', 'who: its card and section 6; want: section 6'],
];

const profile = ([heading, id, pronoun, also, who, wants]) => [
  `### ${heading}`, '',
  `<!-- profile ${id} · ${pronoun}${also ? ` · also: ${also}` : ''} -->`, '',
  OPEN('life'), CLOSE, '',
  OPEN('kept'), CLOSE, '',
  wrap(`**${LABEL[pronoun][0]}** ${who}`), '',
  wrap(`**${LABEL[pronoun][1]}** ${wants}`), '',
  OPEN('told'), CLOSE, '',
].join('\n');

const SECTION = [
  '## The people', '',
  wrap('The people who carry the story, one profile each. A profile opens with the person\'s life in dates and the secrets they hold, or are, with when each comes out. The tools write both from the ledger (`plot.mjs profiles`), so that they are always as it stands, and the check fails when they are not. Then who they are and what they want, said here and nowhere else. Each ends with where the story tells them: their history in this part, and their deeds in the Books. A profile points there, and does not tell it again (D188).'), '',
  wrap('They come in this order: Baldwin, the fitter and the four founders; Cicada, and the people round it; the island; the city; Kamo-ya; and the keeper of the stone, in the deep.'), '',
  ...PEOPLE.map(profile),
].join('\n');

// ---------------------------------------------------------------- the edits elsewhere in DEPTH.md
const ROWS = [
  ['| Takamine, the Deputy Director | A fair and careful man, in charge of an institution that is afraid of being wrong again | An answer he can file without lying |',
    '| Takamine, the Deputy Director | The Deputy Director · profile: The people | In the profile |'],
  ['| Rupiah | A founder: the elf at the end of the platform. The administrator, and the stern one. At night, incognito, he plays his instrument in the city | The island still paid for next year |',
    '| Rupiah | The administrator, the elf at the end of the platform · profile: The people | In the profile |'],
  ['| Doctor Mordant | A founder, the head of Medical | To keep six carriers together, and alive |',
    '| Doctor Mordant | The head of Medical · profile: The people, as Shucks | In the profile |'],
  ['| Rand | His right hand, gone rogue: it lives hidden somewhere in the city, and he does not know where | A goddess\'s arm, out of a rift, and pilots to fetch it |',
    '| Rand | Doctor Mordant\'s right hand, gone rogue · profile: The people | In the profile |'],
  ['| The Test Pilot | A founder, though nobody says so: a gnoll in the worst machine on the island | Pilots who are harder to kill |',
    '| The Test Pilot | A gnoll in the worst machine on the island · profile: The people, as Hyuck | In the profile |'],
  ['| Nobu | The quartermaster, who is generous | To go on paying for something he saw at seventeen |',
    '| Nobu | The quartermaster · profile: The people | In the profile |'],
  ['| Evangeline Bright | The Certifying Fitter | To be asked. And something else |',
    '| Evangeline Bright | The Certifying Fitter · profile: The people | In the profile |'],
  ['| The Duty Lance: Captain Oshiro, Bonfire Kessel, the Young One, and Silver Heron, Iron Plum, Gale and Thimble | The film stars | A fight worth twenty years of waiting. One of them wants something else |',
    '| The Duty Lance: Captain Oshiro, Bonfire Kessel, the Young One, and Silver Heron, Iron Plum, Gale and Thimble | The film stars | A fight worth twenty years of waiting. One of them wants something else: the Young One\'s profile, in The people |'],
  ['| Manako | A kind old chemist with a tea house | To be asked a real question |',
    '| Manako | A chemist with a tea house · profile: The people | In the profile |'],
  ['| Mayor Okabe, and Mr. Ibuki | City hall: a tanuki and a kitsune, the two great tricksters of the old stories, and both of them are being played | Kurose open for business |',
    '| Mayor Okabe, and Mr. Ibuki | City hall: a tanuki and a kitsune · profiles: The people | In the profiles |'],
  ['| Nozomi | The pilot who said no | Not to be made into a slogan |',
    '| Nozomi | The pilot who said no · profile: The people | In the profile |'],
  ['| Hori | A night watchman, who was a constable | Somebody to ask him |',
    '| Hori | A night watchman · profile: The people | In the profile |'],
  ['| Kiri | Stage magician. Cicada\'s shows | The whole city to look up, tonight |',
    '| Kiri | Stage magician · profile: The people | In the profile |'],
  ['| The Soldier | Once an instructor called Kuze. Cicada\'s armed wing | Nobody dead, ever again |',
    '| The Soldier | Cicada\'s armed wing · profile: The people | In the profile |'],
  ['| The Anchor | Genta, a hungerseed docker with a hook. Cicada\'s street crews | Every name on a list to answer |',
    '| The Anchor | Cicada\'s street crews · profile: The people | In the profile |'],
  ['| Mr. Nezu, the Bookkeeper | A ratfolk who was a bank clerk. Cicada\'s money | The circle solvent, and not to look at who pays |',
    '| Mr. Nezu, the Bookkeeper | Cicada\'s money · profile: The people | In the profile |'],
  ['| Dry Jiro, and Whistle Sanza | The Salt Dogs: tugs, crates, and tickets for the last boat. A catfolk who cannot swim, and an orc who whistles through his tusks | The harbour left as it is |',
    '| Dry Jiro, and Whistle Sanza | The Salt Dogs: tugs, crates, and tickets for the last boat. Dry Jiro\'s profile is in The people; Whistle Sanza is an orc who whistles through his tusks | The harbour left as it is |'],
  ['| Mr. Pell | Company secretary of Croglang Works. Grey gloves | Whatever his employer wants, delivered with a gift |',
    '| Mr. Pell | Company secretary of Croglang Works · profile: The people | In the profile |'],
];

// the gallery: the person goes to the profile; where the six meet them, the attitude and the numbers stay
const GALLERY = [
  ['**Person · Evangeline Bright.** The Certifying Fitter, on her crate by the stores door, measuring the recruits. The crate is cold iron, and she touches it only with the tongs she keeps on its lid (Rule · Cold iron). She says the harsh truth about how the city treats mitflits, and keeps what she does to herself. At Assembly she does not speak. Starts indifferent.',
    '**Person · Evangeline Bright.** The Certifying Fitter, on her crate by the stores door, measuring the recruits. The crate is cold iron, and she touches it only with the tongs she keeps on its lid (Rule · Cold iron). At Assembly she does not speak. Starts indifferent. Who she is: her profile, in The people.'],
  ['**Person · Doctor Mordant.** The island\'s head of Medical, a skeleton in a white coat, a very honest man: what he may not say, he says he may not, and what the founders keep, he leaves unsaid. Starts indifferent to the six, and friendly to a hidden recruit once he has told them (D161). He is the founder Shucks Mord, under the name the island knows, and nobody on the island says so.',
    '**Person · Doctor Mordant.** The island\'s head of Medical, a skeleton in a white coat. Starts indifferent to the six, and friendly to a hidden recruit once he has told them (D161). Who he is: his profile, as the founder Shucks, in The people.'],
  ['**Person · Deputy Director Takamine.** A fair and careful man, standing in for four absent founders, who answers the question he is asked as plainly as he can, and leaves unsaid what the island does not talk about. Starts indifferent to the six.',
    '**Person · Deputy Director Takamine.** Starts indifferent to the six. Who he is: his profile, in The people.'],
];

const BEFORE = ['- **Part One is the history,** in order, with years on every heading. Every date in it is kept in `ledger/spine.md`, where a script checks it against this text.',
  '- **Part One is the history,** in order, with years on every heading. Every date in it is kept in `ledger/spine.md`, where a script checks it against this text. It ends with the people: a profile for each person who carries the story, opening with their life in dates and the secrets they keep, which the tools write from the ledger.'];

// ---------------------------------------------------------------- apply
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const wrapAt = (text, lead, hang) => wrap(`${'X'.repeat(lead.length)}${text}`, hang).replace(/^X*/, lead).split('\n');
const problems = [];

function editBlock(lines, find, to, name) {
  const want = norm(find);
  const hits = [];
  for (let i = 0; i < lines.length; i += 1) {
    const l = lines[i];
    if (!l.trim() || /^\s*(#|\|)/.test(l)) continue;
    const item = /^(\s*)(- |\d+\. )/.exec(l);
    if (!item && i > 0 && lines[i - 1].trim() && !/^\s*(#|\|)/.test(lines[i - 1])) continue;
    let j = i + 1;
    while (j < lines.length && lines[j].trim() && !/^\s*(- |\d+\. |#|\|)/.test(lines[j])) j += 1;
    const text = norm(lines.slice(i, j).join(' '));
    if (text === want) hits.push({ i, j, lead: /^\s*/.exec(l)[0], hang: item ? /^\s*/.exec(l)[0] + ' '.repeat(item[2].length) : /^\s*/.exec(l)[0] });
  }
  if (hits.length !== 1) { problems.push(`${name}: found ${hits.length} times`); return; }
  const h = hits[0];
  lines.splice(h.i, h.j - h.i, ...wrapAt(norm(to), h.lead, h.hang));
}

const depthFile = `${ROOT}DEPTH.md`;
const depthBefore = lf(fs.readFileSync(depthFile, 'utf8'));
const lines = depthBefore.split('\n');
for (const [find, to] of ROWS) {
  const at = lines.flatMap((l, i) => (l === find ? [i] : []));
  if (at.length !== 1) problems.push(`the people of Book One: the row "${find.slice(0, 50)}" found ${at.length} times`);
  else lines[at[0]] = to;
}
GALLERY.forEach(([find, to], k) => editBlock(lines, find, to, `the gallery, entry ${k + 1}`));
editBlock(lines, BEFORE[0], BEFORE[1], 'Before you read');
const part2 = lines.findIndex((l) => l === '# Part Two · The story');
if (part2 < 2 || lines[part2 - 2] !== '---') problems.push('the end of Part One was not found');
else lines.splice(part2 - 2, 0, ...SECTION.split('\n'), '');
let depth = lines.join('\n');

// each profile's section id, for its card's told:
const sections = depthSections(depth);
const dl = depth.split('\n');
const profileId = new Map();
dl.forEach((l, i) => {
  const m = /^<!-- profile ([\w-]+) · /.exec(l);
  if (m) profileId.set(m[1], sections.filter((s) => s.start < i).pop().id);
});
if (profileId.size !== PEOPLE.length) problems.push(`${profileId.size} profiles found, ${PEOPLE.length} written`);

// the cards
const cardsFile = `${ROOT}ledger/cards.md`;
const cardsBefore = lf(fs.readFileSync(cardsFile, 'utf8'));
let cards = cardsBefore;
const NEW_CARDS = {
  ondine: 'kind: person\nnames: Ondine Ninebells | Ondine\nis: A Fey of great power from the First World: the illusionist at Kamo-ya, who cursed Mr. Ibuki.\ntold: B1.C2/liberty-in-the-fortnight-kamo-ya',
  hinata: 'kind: person\nnames: Hinata\nis: The gnome at Kamo-ya: the youngest of the family that ran from Ondine\'s household.\ntold: B1.C2/liberty-in-the-fortnight-kamo-ya',
};
const titles = { ondine: 'Ondine Ninebells', hinata: 'Hinata' };
if (!cards.includes('\n## pell · Mr. Pell\n')) problems.push('the cards: Mr. Pell\'s card was not found, to put the new cards before it');
else cards = cards.replace('\n## pell · Mr. Pell\n', `\n## ondine · ${titles.ondine}\n${NEW_CARDS.ondine}\n\n## hinata · ${titles.hinata}\n${NEW_CARDS.hinata}\n\n## pell · Mr. Pell\n`);
for (const [, id] of PEOPLE) {
  const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?)told: ([^\\n]*)\\n`);
  const m = re.exec(cards);
  if (!m) { problems.push(`the cards: ${id} has no told: line`); continue; }
  cards = cards.replace(re, (all, head, told) => `${head}told: ${told}, ${profileId.get(id)}\n`);
}

// her decision, and her note closed
const decFile = `${ROOT}ledger/decisions.md`;
const decBefore = lf(fs.readFileSync(decFile, 'utf8'));
const D188 = '\n\n## D188 · Profiles in DEPTH.md for the people who carry the story, each opening with their life in dates\n'
  + 'says: Every plot-critical person, and everyone who holds a secret, or is one, that comes out after the six first meet them, has a profile in DEPTH.md, at the end of Part One: The people. Each opens with their dated events and the secrets they hold or are, with when the table, the six and the world learn each, written from the ledger by plot.mjs profiles so that they cannot drift, and the check fails when they are stale. Then who they are and what they want, said once, moved there from The people of Book One and the gallery, which point to it. Then where the story tells them. Twenty-four at first: Baldwin, Evangeline and the four founders, and eighteen more by that test.\n'
  + 'topic: method\nfrom: C125\nin: P1/the-people, B1/the-people-of-book-one, B1/the-gallery, P0/before-you-read\nstatus: fixed';
const anchor = 'from: C123\nin: pending\nstatus: fixed';
if (decBefore.split(anchor).length !== 2) problems.push('decisions: D187 was not found once');
const dec = decBefore.replace(anchor, `${anchor}${D188}`);
const notesFile = `${ROOT}ledger/notes.md`;
const notesBefore = lf(fs.readFileSync(notesFile, 'utf8'));
const c125 = /(## C125 · [^\n]*\n(?:[a-z-]+: [^\n]*\n)*?)status: open\ndid: [^\n]*/;
if (!c125.test(notesBefore)) problems.push('notes: C125 was not found open');
const notes = notesBefore.replace(c125, (all, head) => `${head}status: done\ndid: The .ignore file (a68ed787). D188: twenty-four profiles in DEPTH.md's The people, at the end of Part One. Each opens with the person's dated events and the secrets they hold or are, written from the ledger by plot.mjs profiles, then who they are and what they want, moved from The people of Book One and the gallery, which point to them, then where the story tells them. Ondine and Hinata gained cards.`);

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }

// write the ledger, then fill the built blocks from it; put everything back if that fails
const edition = `${ROOT}archive/editions/DEPTH.before-profiles.md`;
if (!fs.existsSync(edition)) fs.writeFileSync(edition, depthBefore);
writeSafe(cardsFile, cards);
writeSafe(decFile, dec);
writeSafe(notesFile, notes);
const r = refreshProfiles(depth, loadLedger(ROOT));
if (r.problems.length) {
  writeSafe(cardsFile, cardsBefore); writeSafe(decFile, decBefore); writeSafe(notesFile, notesBefore);
  console.error(`STOPPED, and the ledger put back. The profiles could not be built:\n  ${r.problems.join('\n  ')}`);
  process.exit(1);
}
depth = r.text;
writeSafe(depthFile, depth);
console.log(`DEPTH.md: The people, ${PEOPLE.length} profiles, at the end of Part One; ${ROWS.length} rows of The people of Book One and ${GALLERY.length} gallery entries now point to them; Before you read says so.`);
console.log(`ledger: two new cards (ondine, hinata); ${PEOPLE.length} cards told of their profile; D188; C125 closed.`);
for (const [heading, id, , , , , src] of PEOPLE) console.log(`  ${profileId.get(id)} · ${heading} (${src})`);
