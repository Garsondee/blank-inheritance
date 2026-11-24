// node --test reviews/plot-2.0/tools/attribution.test.mjs
// Who wrote what is kept out of DEPTH.md (N054): the marks and labels are found, and her own words, quotations,
// code, people speaking, and a mine in the ground are not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { findAttribution, attributionBySection } from './attribution.mjs';

const kinds = (text) => findAttribution(text).map((h) => h.kind);

test('the marks and the labels are found', () => {
  assert.deepEqual(kinds('(Mine ◇: which glimpses.)'), ['◇', 'Mine']);
  assert.deepEqual(kinds('| Chief Marrow ★ | the shop |'), ['★']);
  assert.deepEqual(kinds('(Yours since 22 November (D138): the picture.)'), ['Yours']);
  assert.deepEqual(kinds('The catchphrase is yours.'), ['Yours']);
  assert.deepEqual(kinds('A guess, for you to strike.'), ['to strike']);
  assert.deepEqual(kinds('Which discovery is mine.'), ['is mine']);
  assert.deepEqual(kinds('It rang. Mine: the bell.'), ['Mine']);
});

test('her words, quotations, code, speech and a mine in the ground are left alone', () => {
  assert.deepEqual(kinds('> Yours to strike, she wrote. Mine ◇'), []);
  assert.deepEqual(kinds('She said "this is yours" twice.'), []);
  assert.deepEqual(kinds('The card `mine-yours` is named.'), []);
  assert.deepEqual(kinds('The mayor laughs: *not mine!* I am not brave enough, she says.'), []);
  assert.deepEqual(kinds("They dug a mine, and the family's mine grew."), []);
  assert.deepEqual(kinds('- **Nobu.** *That slip is mine. I would tell the doctor\nbefore a policeman.* He is grey.'), []);
  assert.deepEqual(kinds('**Yours.** That the rift takes.'), ['Yours']);
  assert.deepEqual(kinds('Brack tells them: they were diggers; now they\nare yours. Yours: the voice.'), ['Yours']);
});

test("a handout's own words are left alone, and the paragraph after it is read again", () => {
  const page = [
    '**Handout · The page for the players.** Read aloud.',
    '',
    '- **How deadly.** If yours would die, they drop out.',
    '  When the others find out is yours to decide.',
    '',
    '(Mine ◇, all of its words.)',
  ].join('\n');
  assert.deepEqual(kinds(page), ['◇', 'Mine']);
  assert.deepEqual(kinds('**Handout · The letter.** Its words (◇):'), ['◇']);
});

test('counted by section, with the section of her own words skipped (D174)', () => {
  const sections = [
    { id: 'P1.1', title: '1. The offer', line: 10, text: 'One.\n(Mine. Why.)\n(Yours: that.)' },
    { id: 'P3/kept', title: 'Kept for later: your words', line: 90, text: 'Yours, all of it ◇' },
    { id: 'P1.2', title: '2. Under the sea', line: 50, text: 'Nothing here.' },
  ];
  assert.deepEqual(attributionBySection(sections), [
    { id: 'P1.1', title: '1. The offer', line: 12, count: 2, kinds: { Mine: 1, Yours: 1 } },
  ]);
});
