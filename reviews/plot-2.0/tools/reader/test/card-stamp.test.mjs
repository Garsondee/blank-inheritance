// The mechanics card in the reader, and her stamp, ready to play (SCENE-MECHANICS.md; PROTOCOL section 15).
// What the card says is parsed by tools/card.mjs (the Paizo Rules and Mechanics Agent's); these tests hold what the
// reader does with the card as a whole: finds it, keeps its own fingerprint, draws it, hides or shows it, and shows
// her stamp.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildModel, sectionTexts, keyedOf } from '../model.mjs';
import { renderSection, renderPage } from '../render.mjs';
import { createReader } from '../server.mjs';
import { moveBookmark } from '../store.mjs';
import { depthSections, hash } from '../../lib.mjs';
import { norm } from '../../checks.mjs';
import { DEPTH, ART, CARDS, image, makeRoot } from './fixture.mjs';

const SCENE = 'B1.C1.E1.S8';
const AFTER = '- **Cannot happen.** Nobody opens a crate.\n';
const CARD = [
  '**The mechanics.** A fight with a clock, and two groups who would rather talk · level 1 · six players',
  '',
  '- **Knows · Natural history.** Whoever sat in natural history knows that the centipedes come at warmth.',
  '- **Fight · The nest.** Six giant centipedes, level −1.',
  '  - **Ground.** The water is at the knee and rising.',
  '  - **Lever.** The old panel: Crafting, hard.',
  '- **Pays.** The six reach level 2.',
  '',
].join('\n');

/** The fixture's Scene 8 with a mechanics card after its To run it card, as SCENE-MECHANICS.md places it. */
function withCard(card = CARD, depth = DEPTH) {
  assert.ok(depth.includes(AFTER), 'the fixture still has its To run it card');
  return depth.replace(AFTER, `${AFTER}\n${card}`);
}
const model = (depth) => buildModel({ depth, art: ART, cards: CARDS, image });
const sec = (m, id = SCENE) => m.sections.find((s) => s.id === id);

test('a mechanics card is a block of its own, after To run it, and each of its lines can be marked', () => {
  const s = sec(model(withCard()));
  const kinds = s.blocks.map((b) => b.t);
  assert.ok(kinds.indexOf('card') >= 0 && kinds.indexOf('card') < kinds.indexOf('mech'), kinds.join(' '));
  const m = s.blocks.find((b) => b.t === 'mech');
  assert.equal(m.label, 'The mechanics');
  assert.match(m.md, /level 1 · six players$/);
  assert.equal(m.items.length, 3);
  assert.equal(m.items[1].sub.length, 2, 'the fight keeps its ground and its lever under it');
  assert.equal(keyedOf(m).length, 4, 'its head and each piece have a key, as To run it does');
  assert.ok(kinds.includes('level'), 'the level line after the card is still a level line');
});

test('numbers coming in never mark a story already read as rewritten (rule 7)', () => {
  const before = sec(model(DEPTH));
  const after = sec(model(withCard()));
  assert.equal(after.hash, before.hash, "the story's fingerprint does not change when a card comes in");
  assert.equal(before.mechHash, '');
  assert.match(after.mechHash, /^[0-9a-f]{12}$/);
  assert.notEqual(after.fullHash, before.fullHash);
  const newNumbers = sec(model(withCard(CARD.replace('rising', 'falling'))));
  assert.equal(newNumbers.hash, after.hash, 'a change inside the card is not a change to the story');
  assert.notEqual(newNumbers.mechHash, after.mechHash);
  const newStory = sec(model(withCard(CARD, DEPTH.replace('Manako pours tea', 'Manako pours sake'))));
  assert.notEqual(newStory.hash, after.hash, 'a change to the story still shows');
  assert.equal(newStory.mechHash, after.mechHash);
});

test("a section's whole fingerprint is the one plot.mjs validate records, and without a card it is the story's", () => {
  for (const depth of [DEPTH, withCard()]) {
    const m = model(depth);
    for (const s of depthSections(depth)) assert.equal(sec(m, s.id).fullHash, hash(norm(s.text)), s.id);
  }
  for (const s of model(DEPTH).sections) assert.equal(s.hash, s.fullHash, s.id);
});

test('the story alone leaves the card out, so that what changed is shown as story', () => {
  const s = sec(model(withCard()));
  const all = sectionTexts(s);
  const story = sectionTexts(s, { storyOnly: true });
  assert.equal(all.length - story.length, 4);
  assert.ok(all.some((t) => /centipedes/.test(t.text)));
  assert.ok(!story.some((t) => /centipedes/.test(t.text)));
});

test('the card is drawn as a mechanics card, each piece tagged with its kind', () => {
  const s = sec(model(withCard()));
  const html = renderSection(s);
  assert.match(html, /<div class="card mech">/);
  assert.match(html, /<span class="card-label" data-ui>The mechanics<\/span>/);
  for (const piece of ['knows', 'fight', 'pays']) assert.match(html, new RegExp(`data-piece="${piece}"`));
  assert.match(html, /<strong><span class="piece-kind">Fight<\/span> · <span class="piece-name">The nest\.<\/span><\/strong>/);
  assert.match(html, /<strong><span class="piece-kind">Pays\.<\/span><\/strong>/, 'a piece with no name is all kind');
  const words = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  // The words up to the furniture (the chips of numbers, which the page's text walker skips as data-ui).
  const fight = /<li class="bk"[^>]*data-piece="fight">([\s\S]*?)(?:<span class="chips"|<ul>)/.exec(html)[1];
  assert.equal(words(fight), 'Fight · The nest. Six giant centipedes, level −1.', 'the words are the same, so marks still hold');
  assert.match(html, new RegExp(`data-mech="${s.mechHash}"`));
  assert.doesNotMatch(renderSection(sec(model(DEPTH))), /data-mech=/, 'a scene with no card carries no mechanics fingerprint');
});

test('her stamp shows as a seal under the title, and says so if the words have changed since', () => {
  const s = sec(model(DEPTH));
  const fresh = renderSection(s, { stamp: { text: s.fullHash, note: 'N060', on: '2026-11-22' } });
  assert.match(fresh, /<div class="seal" data-ui>/, 'the seal is furniture, so no mark is anchored to it');
  assert.match(fresh, /<b>Ready to play<\/b><span>22 November 2026 · N060<\/span>/);
  assert.doesNotMatch(fresh, /seal-stale/);
  const stale = renderSection(s, { stamp: { text: 'not-the-hash', note: 'N060', on: '2026-11-22' } });
  assert.match(stale, /class="seal seal-stale"/);
  assert.match(stale, /Its words have changed since you stamped it\./);
  assert.doesNotMatch(renderSection(s), /class="seal/, 'no stamp, no seal');
});

test('the switch between the story and its mechanics is on the page only once a scene has a card', () => {
  assert.doesNotMatch(renderPage(model(DEPTH)), /id="views"/);
  const page = renderPage(model(withCard()));
  assert.match(page, /id="views"/);
  for (const view of ['story', 'both', 'mech']) assert.match(page, new RegExp(`data-view="${view}"`));
  assert.match(page, /data-view="both" title="The story and its mechanics" aria-pressed="true"/);
});

test('moving the bookmark past a scene keeps both its fingerprints; a scene with no card is kept as it always was', () => {
  const state = { marks: [], bookmark: null, furthest: null, read: {}, history: [] };
  moveBookmark(state, { sec: SCENE, k: `${SCENE}#0`, text: '' }, { order: () => 0, now: 'then',
    passed: [{ id: SCENE, hash: 'a', mech: 'b' }, { id: 'P1.1', hash: 'c', mech: '' }] });
  assert.deepEqual(state.read[SCENE], { hash: 'a', mech: 'b', at: 'then' });
  assert.deepEqual(state.read['P1.1'], { hash: 'c', at: 'then' });
});

test('the page shows her stamps from ledger/lock.json, and reading a scene again keeps its mechanics fingerprint', async () => {
  const root = makeRoot();
  const depth = withCard();
  const s = sec(model(depth));
  fs.writeFileSync(path.join(root, 'DEPTH.md'), depth);
  fs.writeFileSync(path.join(root, 'ledger', 'lock.json'),
    JSON.stringify({ decisions: {}, validated: { [SCENE]: { text: s.fullHash, note: 'N060', on: '2026-11-22' } } }));
  const reader = createReader({ root, quiet: true, warm: false });
  const port = await reader.listen(0);
  const base = `http://127.0.0.1:${port}`;
  try {
    const html = await (await fetch(`${base}/`)).text();
    assert.match(html, /Ready to play/);
    assert.match(html, /"validated":\["B1\.C1\.E1\.S8"\]/, 'the contents still marks it with its seal');
    assert.match(html, /class="card mech"/);
    const r = await fetch(`${base}/api/reread`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sec: SCENE }) });
    const body = await r.json();
    assert.equal(body.state.read[SCENE].hash, s.hash);
    assert.equal(body.state.read[SCENE].mech, s.mechHash);
  } finally {
    await reader.close();
  }
});
