// Intake Medicals, stage 3: its edition (24 November), from scenes/B1.C1.E1.S3.md: H1 to H7, the cards (D166),
// D161 behind the screen, the Rules Agent's card, Doctor Mordant and the note in the gallery, and the Boss's two
// questions settled (H8 "never lies", by HOUSE-STYLE rule 17; H9 Mordant's level), with H10 (the screen folded after
// the six, so that Section Eight on the benches are not screened today). Texts in medicals-texts.md.
// The ledger first (cards.md, voices.md), then DEPTH.md. Every change or none, in each file.
// Archive DEPTH.md first. Run once, then node tools/edition/rewrap.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const src = fs.readFileSync(path.join(ROOT, 'tools/edition/medicals-texts.md'), 'utf8').replace(/\r\n/g, '\n');
const [, card, gallery] = src.split(/^=== (?:CARD|GALLERY)\n/m).map((s) => (s || '').replace(/\s+$/, ''));
if (!card || !gallery) throw new Error('medicals-texts.md: two blocks expected');

// The ledger first.
edit('ledger/cards.md', [
  { name: 'shucks: never lies (H8)',
    find: "He takes the six's blood, and never lies.",
    to: "He takes the six's blood, and tells them the truth about it, or that he may not say." },
]);
edit('ledger/voices.md', [
  { name: 'V-mordant: never (H8)',
    find: 'never: Lie. Say what the screen is for before he is permitted.',
    to: 'never: Lie to a patient about their own blood: what he may not say, he says he may not. Say what the screen is for before he is permitted.' },
]);

const scene3 = 'The staff are whispering about a pilot who has not turned up.';
edit('DEPTH.md', [
  // Book One's people: where the clerk and Section Eight are met.
  { name: 'Mr. Seki at the counter',
    find: 'wheels the sack over himself. He carries the marker too.',
    to: 'wheels the sack over himself. He stamps the intake forms at Intake Medicals. He carries the marker too.' },
  { name: 'Section Eight at Intake Medicals',
    find: 'They are in the Canteen, the lessons, the Board,',
    to: 'They are at Intake Medicals, in the Canteen, the lessons, the Board,' },
  // The gallery.
  { name: 'the gallery: Doctor Mordant and the note',
    find: '### How a scene is written here',
    before: `${gallery}\n\n` },
  // Scene 3.
  { name: 'H5 and the cards: the counter, the benches, the pilot who walked out',
    find: scene3,
    to: 'A clerk stamps it at a grilled counter: Mr. Seki, from the registry, who hums, and has a rubber stamp for every mood. On the benches, waiting their turn, sit the other first-years, Section Eight: Thunderclap Mitsu, loudly; Ren, writing on something; and Lark. The staff are whispering about a pilot who walked out.' },
  { name: 'H8: he does not lie to them',
    find: 'He thinks the rule is stupid, says so, and keeps it. He never lies.',
    to: 'He thinks the rule is stupid, says so, and keeps it. He does not lie to them about their blood: what he may not say, he says he may not. That is how he keeps a rule, and not a vow: he has kept the founders\' secrets for two hundred years, and he lies, when he must, to keep them.' },
  { name: 'H4: the marker',
    find: 'he suspects that the trace runs through mothers.',
    to: 'he suspects that the marker runs through mothers.' },
  { name: 'H10 and H6: the screen folded after the six; T. and S.',
    find: 'and six of six is why his note is so short.)',
    to: 'and six of six is why his note is so short. A new screen that says yes six times running is either broken or looking at something, so he folds it away after the six, and Section Eight, behind them on the benches, get the ordinary medical: the scales, a chest, a light in the eyes. T. is Takamine, the Deputy Director, who stands in for the four. S. is the doctor\'s own initial, from a name the island has forgotten. A sharp table may wonder whose initial it is, and nothing in the room tells them.)' },
  { name: 'H1, H2, H3: a made recruit; D161: a hidden recruit',
    find: '(And the hand. His right hand came off long ago',
    before: "(A made recruit. A recruit who was made, not born, has no mother's maiden name to write, and leaves the line blank, or writes their maker's. The doctor reads that line first, and is not surprised by what comes back: he tells that recruit alone, as he tells each of them, *clean, nothing to worry about*. If the six compare their words, one of them heard a different one, and nobody can say why. And the note on his desk says *T. Five of six. The sixth is made. Keep them together. Talk to me before anyone talks to them. S.* His screen said yes five times running, and the sixth was as clean as he expected.)\n\n(A hidden recruit. If one of the six is of a people that is hiding, he sees it with no roll (D161). Behind the screen, with the needle in, he says it plainly and once: that he has seen what they hide, and that it stays with him. He says nothing more about it, then or later, unless the recruit raises it. He knows what it is to be looked at: he is a skeleton in a white coat. From then on he is that recruit's friend.)\n\n" },
  { name: 'H7: Rand reads the count',
    find: 'and decide that six carriers in one section must be kept together at any cost.',
    to: 'and decide that the carriers in one section, six of six or five, must be kept together at any cost.' },
  { name: 'levers: compare the words',
    find: '- **Levers.** Ask about the cuff. Read the note on the desk. Ask what irregular means.',
    to: '- **Levers.** Ask about the cuff. Read the note on the desk. Ask what irregular means. Compare what each of them was told.' },
  { name: 'landings: who heard clean; who was told privately',
    find: 'From now on that player\n  sees the green ink first.',
    to: 'From now on that player sees the green ink first. *Who heard clean.* If one of the six was made, and the six compare their words, one heard a different word; nobody can say why, and it is a road to what irregular means. *Who was told privately.* A hidden recruit has the doctor for a friend, and he keeps their secret always.' },
  { name: 'cannot happen: each word is told alone',
    find: 'and he does not lie to get out of it. He says\n  that he is not allowed to say.',
    to: 'and he does not lie to get out of it. He says that he is not allowed to say. Nobody hears another recruit\'s word unless that recruit tells it, and no roll tells the others that a recruit is hiding.' + `

${card}` },
  // The regulars, where the same absolute stood (H8).
  { name: 'the regulars: never lies (H8)',
    find: 'works one-handed, and never lies.',
    to: 'works one-handed, and tells a patient the truth, or that he may not say.' },
]);
