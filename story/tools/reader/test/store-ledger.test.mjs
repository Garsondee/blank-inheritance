import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { openStore, upsertMark, moveBookmark } from '../store.mjs';
import { harvestMarks, answerMark, describeMarks, readingSummary } from '../ledger.mjs';
import { parseRecords } from '../../lib.mjs';
import { makeRoot } from './fixture.mjs';

const mark = (over = {}) => ({ id: `m-${Math.random().toString(36).slice(2, 10)}`, colour: 'yellow', sec: 'B1.C1.E1.S8', k: 'B1.C1.E1.S8#2',
  exact: 'Manako pours tea', prefix: 'Vetch is not there. ', suffix: ', and the bell', sectionTitle: 'The Errand', ...over });

test('a mark is kept with a number, changed only in what is hers, and every change is logged', () => {
  const root = makeRoot();
  const store = openStore(root);
  let first;
  store.update((s) => { const r = upsertMark(s, mark({ note: 'Why tea?' })); first = r.m; return r.entry; });
  store.update((s) => upsertMark(s, mark({ colour: 'green' })).entry);
  assert.deepEqual(store.load().marks.map((m) => m.n), [1, 2]);
  store.update((s) => upsertMark(s, { id: first.id, colour: 'red', note: 'A problem', status: 'done', did: 'forged' }).entry);
  const m = store.load().marks[0];
  assert.equal(m.colour, 'red');
  assert.equal(m.note, 'A problem');
  assert.equal(m.status, 'open', 'the page cannot answer its own mark');
  assert.equal(m.did, '');
  assert.throws(() => store.update((s) => upsertMark(s, mark({ colour: 'blue' })).entry), /no such pen/);
  assert.throws(() => store.update((s) => upsertMark(s, { id: 'x' }).entry), /needs an id/);
  const log = fs.readFileSync(path.join(root, 'ledger', 'reader-log.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(log.map((l) => l.op), ['mark', 'mark', 'change']);
});

test('the furthest point read only moves forward; the bookmark goes wherever she puts it', () => {
  const state = { bookmark: null, furthest: null, history: [], read: {}, marks: [] };
  const order = (w) => ({ a: 1, b: 5, c: 3 })[w.k];
  moveBookmark(state, { sec: 's', k: 'b' }, { order, passed: [{ id: 's1', hash: 'h1' }] });
  moveBookmark(state, { sec: 's', k: 'c' }, { order, passed: [] });
  assert.equal(state.bookmark.k, 'c');
  assert.equal(state.furthest.k, 'b');
  assert.deepEqual(state.read.s1.hash, 'h1');
});

test('harvest numbers each mark as a note of hers, word for word, once; a change is recorded with what it was', () => {
  const root = makeRoot();
  const store = openStore(root);
  let id;
  store.update((s) => { const r = upsertMark(s, mark({ note: 'Is the tea a clue?\nAsk me.' })); id = r.m.id; return r.entry; });
  store.update((s) => upsertMark(s, mark({ colour: 'green', figure: 'place-bell-street.png', exact: '' })).entry);
  const first = harvestMarks(root, { next: 2, today: '21 Nov 2026' });
  assert.equal(first.added, 2);
  let notes = parseRecords(fs.readFileSync(path.join(root, 'ledger', 'notes.md'), 'utf8'));
  const n = notes.find((r) => r.fields.mark && r.fields.mark.startsWith(id));
  assert.equal(n.id, 'N002');
  assert.deepEqual(n.quote, ['Is the tea a clue?', 'Ask me.']);
  assert.match(n.fields.where, /yellow \(Discuss\) on "…Manako pours tea…"/);
  assert.equal(n.fields.status, 'open');
  assert.match(notes.find((r) => r.id === 'N003').fields.summary, /without a note/);
  assert.equal(harvestMarks(root, { next: 2 }).added, 0, 'harvesting again adds nothing');
  store.update((s) => upsertMark(s, { id, note: 'No: it is a red herring.' }).entry);
  assert.equal(harvestMarks(root, { today: '22 Nov 2026' }).changed, 1);
  notes = parseRecords(fs.readFileSync(path.join(root, 'ledger', 'notes.md'), 'utf8'));
  const changed = notes.find((r) => r.id === 'N002');
  assert.deepEqual(changed.quote, ['No: it is a red herring.']);
  assert.match(changed.fields.was, /22 Nov 2026, yellow: "Is the tea a clue\? Ask me\."/);
});

test('an answer reaches the reader, and the marks list shows her words in their place', () => {
  const root = makeRoot();
  const store = openStore(root);
  let id;
  store.update((s) => { const r = upsertMark(s, mark({ colour: 'red', note: 'Too easy.' })); id = r.m.id; return r.entry; });
  harvestMarks(root, {});
  const text = describeMarks(root);
  assert.match(text, /## Problem \(red\): 1/);
  assert.match(text, /»Manako pours tea«/);
  assert.match(text, /DEPTH\.md:\d+/);
  assert.match(text, /her note: Too easy\./);
  answerMark(root, id, { status: 'done', did: 'The tea is now a choice.' });
  const m = store.load().marks[0];
  assert.equal(m.status, 'done');
  assert.equal(m.did, 'The tea is now a choice.');
  assert.doesNotMatch(describeMarks(root), /Too easy/, 'an answered mark leaves the open list');
  assert.match(readingSummary(root).join('\n'), /No bookmark yet/);
});
