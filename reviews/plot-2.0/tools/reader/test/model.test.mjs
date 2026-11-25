import test from 'node:test';
import assert from 'node:assert/strict';
import { buildModel, splitTitle, kanji, parseBlocks, asideOf, parseArt, inline, plain, positions, progress, findBlock, sectionTexts, namePattern } from '../model.mjs';
import { depthSections } from '../../lib.mjs';
import { DEPTH, ART, CARDS, image } from './fixture.mjs';

const model = () => buildModel({ depth: DEPTH, art: ART, cards: CARDS, image });
const sec = (m, id) => m.sections.find((s) => s.id === id);

test('the reader uses the ledger\'s own section ids, in the same order', () => {
  assert.deepEqual(model().sections.map((s) => s.id), depthSections(DEPTH).map((s) => s.id));
});

test('headings split into an eyebrow, a title and a date, with Japanese numbering for Books, episodes and chapters', () => {
  assert.deepEqual(splitTitle('Book One · Grunt Work'), { eyebrow: 'Book One', jp: '第一巻', main: 'Grunt Work', sub: '' });
  assert.equal(splitTitle('Episode Two · Scheduled Exercise').jp, '第二話');
  assert.equal(splitTitle('Chapter 12 · The Accusation, and the vault').jp, '第十二章');
  assert.equal(splitTitle('Chapters 18 and 19 · Landfall').jp, '第十八章・第十九章');
  assert.deepEqual(splitTitle('8. First Impact · 4 to 21 Sarenith, 4721'), { eyebrow: '§8', jp: '', main: 'First Impact', sub: '4 to 21 Sarenith, 4721' });
  assert.equal(splitTitle("The Plot Room's call · the fish market").main, "The Plot Room's call · the fish market", 'an unknown eyebrow is left whole');
  assert.equal(kanji(20), '二十');
  assert.equal(kanji(11), '十一');
});

test('blocks: paragraphs join their lines, lists keep their continuations, tables lose their rule row', () => {
  const b = parseBlocks('One line\nand the next.\n\n- An item\n  that goes on.\n- Another.\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n---\n');
  assert.deepEqual(b.map((x) => x.t), ['p', 'list', 'table', 'hr']);
  assert.equal(b[0].md, 'One line and the next.');
  assert.equal(b[1].items[0].md, 'An item that goes on.');
  assert.deepEqual(b[2].head, ['A', 'B']);
  assert.deepEqual(b[2].rows[0].cells, ['1', '2']);
});

test('a line that is only a comment shows nothing, and ends the paragraph or list before it (D188\'s profiles)', () => {
  const b = parseBlocks('<!-- profile anna · she -->\n\n<!-- built: life (plot.mjs profiles writes this from the ledger; do not edit it) -->\n**Her life, in dates.** From the spine.\n\n- **4900** · Anna is born.\n  She cries.\n<!-- /built -->\n\nA paragraph\n<!-- a note -->\nand another.\n');
  assert.deepEqual(b.map((x) => x.t), ['p', 'list', 'p', 'p']);
  assert.equal(b[0].md, '**Her life, in dates.** From the spine.');
  assert.equal(b[1].items.length, 1);
  assert.equal(b[1].items[0].md, '**4900** · Anna is born. She cries.');
  assert.equal(b[2].md, 'A paragraph');
  assert.equal(b[3].md, 'and another.');
  assert.ok(!b.some((x) => /<!--/.test(x.md || '') || (x.items || []).some((it) => /<!--/.test(it.md))), 'no comment reaches the page');
});

test('a paragraph in brackets is an aside for the GM, labelled by its first phrase and by whose it is', () => {
  assert.deepEqual(asideOf('(Mine. A beacon.)'), { label: 'Mine', body: 'A beacon.', kind: 'mine' });
  assert.equal(asideOf('(Yours: the gods were divided.)').kind, 'yours');
  assert.equal(asideOf('(Who he is. A founder.)').label, 'Who he is');
  assert.equal(asideOf('(If you take the offer in section 8, it was strong enough within sixteen days.)').label, 'For you');
  assert.equal(asideOf('(One) and (two'), null, 'brackets that do not close on the paragraph are not an aside');
});

test('the text a reader sees is exactly the rendered text', () => {
  const md = 'A **bold** and *italic* word, a `code`, and ◇ mine & yours <here>.';
  assert.equal(plain(md), inline(md).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'));
  assert.equal(plain(md), 'A bold and italic word, a code, and ◇ mine & yours <here>.');
});

test('kickers, level lines, scene cards and asides are recognised', () => {
  const m = model();
  assert.equal(sec(m, 'B1').kicker, 'Chapters 1 to 4 · levels 1 to 6');
  const s8 = sec(m, 'B1.C1.E1.S8');
  const kinds = s8.blocks.map((b) => b.t);
  assert.ok(kinds.includes('card') && kinds.includes('level'));
  const card = s8.blocks.find((b) => b.t === 'card');
  assert.equal(card.items.length, 3);
  assert.equal(s8.blocks.find((b) => b.t === 'level').n, 2);
  assert.deepEqual(sec(m, 'P1.1').blocks.filter((b) => b.t === 'aside').map((b) => b.kind), ['mine', 'yours']);
});

test('ART.md: rows of section 4 become pictures with their sections; a picture still to draw is left out', () => {
  const art = parseArt(ART);
  assert.equal(art.find((a) => a.file === 'place-bell-street.png').sections[0], 'B1.C1.E1.S8');
  assert.equal(art.find((a) => a.file === 'person-vetch.png').sections[0], 'B1/the-people-of-book-one');
  assert.ok(art.find((a) => a.file === 'place-nothing.png').dropped);
  assert.ok(!art.some((a) => /Not a table/.test(a.caption)));
});

test('pictures go where the story arrives at them', () => {
  const m = model();
  const at = (file) => { for (const s of m.sections) for (const f of s.figures) if (f.images.some((i) => i.file === file)) return `${s.id}|${f.after}`; return null; };
  assert.equal(at('history-the-offer.png'), 'P1.1|null', 'one picture in a section with no parts: at its head');
  assert.equal(at('place-twenty-temples.png'), 'P1.11/the-hill|null', 'a part whose title carries a name from the caption');
  assert.equal(at('place-bell-street.png'), 'B1.C1.E1.S8|B1.C1.E1.S8#0', 'after the paragraph that opens with it');
  assert.equal(at('place-the-tram-stop.png'), 'B1.C1.E1.S8|B1.C1.E1.S8#1');
  assert.equal(at('person-anabala.png'), 'B1/the-people-of-book-one|end', 'a portrait no row names is shown at the end');
  assert.deepEqual(m.unplaced, []);
});

test('the people table carries each person\'s portrait, and a scene shows the faces of who it names, in order', () => {
  const m = model();
  const rows = sec(m, 'B1/the-people-of-book-one').blocks.find((b) => b.t === 'table').rows;
  assert.deepEqual(rows.map((r) => r.portraits.map((p) => p.file)), [['person-vetch.png'], ['person-manako.png']]);
  assert.deepEqual(sec(m, 'B1.C1.E1.S8').faces.map((f) => f.name), ['Vetch', 'Manako']);
  const re = namePattern(['Taka', 'the Soldier']);
  assert.ok(!re.test('Takamine said') && re.test('Taka said') && re.test('The Soldier came') && !re.test('the soldier came'));
});

test('progress counts the words before a block; a bookmark is found again after its words move', () => {
  const m = model();
  const keys = [...positions(m).keys()];
  const first = progress(m, keys[0]);
  const last = progress(m, keys[keys.length - 1]);
  assert.ok(last.every((u) => u.pct === 100));
  assert.ok(first.find((u) => u.id === 'B1').pct === 0);
  const s8 = sec(m, 'B1.C1.E1.S8');
  const tram = sectionTexts(s8).find((t) => t.text.startsWith('The tram stop'));
  const moved = buildModel({ depth: DEPTH.replace('Bell Street. A short', 'A new opening paragraph.\n\nBell Street. A short'), art: ART, cards: CARDS, image });
  const again = findBlock(moved, { sec: s8.id, k: tram.k, text: tram.text });
  assert.ok(sectionTexts(sec(moved, s8.id)).find((t) => t.k === again).text.startsWith('The tram stop'));
});
