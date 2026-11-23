// C74, D160 to D162: her four answers to the Induction's holes (23 November). Appends the records, marks D97
// superseded for "all six", and puts the ripples into the ledger first (secrets, cards, a voice, a plan beat). Every
// change must find its text exactly once, or nothing is written. Run once: node tools/edition/c74-ledger.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C74 = `## C74 · The Induction's holes: any people may be a recruit; the doctor tells a hidden recruit privately; families know only of the call; the Young One took Nozomi
when: 23 Nov 2026
where: her answers, pressed in the Boss Agent's question card, to four questions from the Plot Agent's narrative pass of E0 (H3 b and c, H5)
summary: She chose Any people, against the recommendation: a made recruit tests clean, at the end of Book One five of the six machines wake, and the made recruit's way into a Gen Two is the makers' medicine, later and at a price. She chose Tells them privately, against the recommendation: Doctor Mordant lets a hidden-people recruit know, quietly, that he has seen and will keep it. She chose Only of the call, and The Young One, as recommended. The Boss Agent reads her two departures as taste: the players' freedom first, and early trust.
words: 2026-11-23 · the Induction's holes: any people may be a recruit; the doctor tells a hidden recruit privately; families know only of the call; the Young One took Nozomi
did: D160, D161, D162, and D97 marked superseded where all of the six test positive. The ledger first: S-marker (a made recruit tests clean, and five in one section is luck too), S-gen-two (the made recruit's way in is the medicine), S-young-one (Nozomi now holds it), the cards of the six, Nozomi and the Young One (Nozomi's card already said that he lent her the lens; now he took her to the show), Mordant's voice, and the tarp's beat, where the sixth seat for a made recruit is, ◇ mine, their own machine from Hangar Two. The ripples reach DEPTH.md at the editions of the sections each decision names; E0's working file records the answers.
status: done
`;

const D160 = `## D160 · Any people may be a recruit, a made one included
says: Any people may be a recruit, including one that was made and not born: an android, an automaton, a poppet. A made recruit has no mother's line and so no marker. Their blood screen comes back clean, and at the end of Book One five of the six Gen Two machines wake for the others. The made recruit's way into a Gen Two is the makers' medicine, as Baldwin's was, offered later and at a price. This changes D97, where all of the six test positive; the rest of D97 stands. The end of Book One needs a seat for the made recruit.
topic: table
from: C74
in: E0, B1.C1.E1.S3, B1.C2.E3.S1, B1.C4/the-second-queue, B1.C4/what-irregular-means, B1.C4/the-tarp, B1/the-record-of-book-one
status: fixed
`;

const D161 = `## D161 · A hidden recruit is told privately by the doctor, and their family knows only of the call
says: A recruit of a hidden people, one of the peoples of the Starfinder books who hide who they are in Kurose, is told privately by Doctor Mordant at Intake Medicals that he has seen what the glamour hides and will keep it. The player gets a moment of trust at once, and the doctor is an early ally to that recruit. Telling anybody else stays the player's alone. Their family knows only of the call: that they came to Kurose because they heard a call, and nobody knows from what.
topic: table
from: C74
in: E0, B1.C1.E1.S3
status: fixed
`;

const D162 = `## D162 · The Young One took Nozomi to the show
says: The Young One took Nozomi to the magic show at which she was given a lens and looked up. The night tram's pairing of the two (Nozomi does not say who took her; the Young One gives no reason but the true one) is a deliberate breadcrumb, and his secret gains a holder: Nozomi, who keeps it for him.
topic: kurose
from: C74
in: E0, B1.C2.E4.S3, B1/the-night-tram, B3.C12/the-list
status: fixed
`;

// [file, exact old text, new text]: each old text must occur exactly once in its file
const SWAPS = [
  ['ledger/secrets.md',
    'Six in one section is luck, and nothing more.',
    'Six in one section, or five if one of them was made, is luck, and nothing more. A recruit who was made, not born (an android, an automaton, a poppet), has no mother\'s line and no marker, and tests clean (D160).'],
  ['ledger/secrets.md',
    'so can anybody with the marker: the six, the Young One, the fitter, and Baldwin, who is full of the makers\' medicine.',
    'so can anybody with the marker: the six who carry it, the Young One, the fitter, and Baldwin, who is full of the makers\' medicine. A recruit who was made has no marker, and their way into one is that medicine, offered later and at a price (D160).'],
  ['ledger/secrets.md',
    'holders: Manako\'s other lieutenants.',
    'holders: Manako\'s other lieutenants · Nozomi, whom he took to the show, and who keeps it for him (D162).'],
  ['ledger/cards.md',
    'six recruits whose blood screen came back irregular.',
    'six recruits whose blood screens came back irregular; a recruit who was made, not born, comes back clean (D160).'],
  ['ledger/cards.md',
    'She looked at the sky through a lens that the Young One lent her, handed in her brassard, and walked out.',
    'The Young One took her to one of Kiri\'s shows and put a lens in her hand (D162): she looked at the sky through it, handed in her brassard, and walked out.'],
  ['ledger/cards.md',
    'He is Cicada\'s source inside the island, and the masked young fighter of Book III.',
    'He is Cicada\'s source inside the island, and the masked young fighter of Book III. He took Nozomi to the show that turned her, and she keeps his secret (D162).'],
  ['ledger/voices.md',
    'knows: Six of six, on the first six people he ever screened.',
    'knows: Six of six, on the first six people he ever screened, or five of six if one of them was made, not born, because a made recruit tests clean (D160). And if one of them is of a hidden people, what they are: he has told that recruit, privately, that he has seen it and will keep it (D161).'],
  ['ledger/plan.md',
    'beat: Six machines of living flesh and metal, which have answered nobody but their builder, answer the six.',
    'beat: Six machines of living flesh and metal, which have answered nobody but their builder, answer the six who carry the marker. If one of the six was made, not born, the sixth stays dark for them: ◇ they fight in their own machine from Hangar Two, and their way into a Gen Two is the makers\' medicine, offered later and at a price (D160).'],
];

const SUPERSEDED = ['ledger/decisions.md', '## D97 · ',
  'superseded-by: D160, for all of the six testing positive (C74: any people may be a recruit, and a recruit who was made tests clean, so it can be five of six; the rest of D97 stands)'];

// read everything first, and check every change, before writing anything
const files = {};
const load = (rel) => (files[rel] ??= fs.readFileSync(path.join(ROOT, rel), 'utf8'));
for (const [rel, id] of [['ledger/notes.md', 'C74'], ['ledger/decisions.md', 'D160'], ['ledger/decisions.md', 'D161'], ['ledger/decisions.md', 'D162']]) {
  if (new RegExp(`^## ${id} `, 'm').test(load(rel))) throw new Error(`${id} is already in ${rel}: claim another number`);
}
for (const [rel, from, to] of SWAPS) {
  const text = load(rel);
  const count = text.split(from).length - 1;
  if (count !== 1) throw new Error(`${rel}: expected the text once, found it ${count} times: ${from.slice(0, 60)}...`);
  files[rel] = text.replace(from, () => to);
}
{
  const [rel, heading, line] = SUPERSEDED;
  const text = load(rel);
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(eol);
  const at = lines.findIndex((l) => l.startsWith(heading));
  if (at < 0) throw new Error(`${rel}: ${heading} not found`);
  let end = lines.findIndex((l, i) => i > at && l.startsWith('## '));
  if (end < 0) end = lines.length;
  if (lines.slice(at, end).some((l) => l.startsWith('superseded-by:'))) throw new Error(`${heading}: already superseded`);
  const status = lines.findIndex((l, i) => i > at && i < end && l.startsWith('status:'));
  if (status < 0) throw new Error(`${heading}: no status line`);
  lines.splice(status + 1, 0, line);
  files[rel] = lines.join(eol);
}
const add = (rel, record) => { files[rel] = `${files[rel]}${files[rel].endsWith('\n') ? '' : '\n'}\n${record}`; };
add('ledger/notes.md', C74);
add('ledger/decisions.md', D160);
add('ledger/decisions.md', D161);
add('ledger/decisions.md', D162);

for (const [rel, text] of Object.entries(files)) { fs.writeFileSync(path.join(ROOT, rel), text); console.log(`written: ${rel}`); }
