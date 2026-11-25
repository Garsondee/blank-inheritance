import test from 'node:test';
import assert from 'node:assert/strict';
import { describe, locate } from '../anchor.mjs';
import { diff, diffHtml, tokens, phrases } from '../diff.mjs';

test('a mark is found by its words, and its surroundings choose between repeats', () => {
  const text = 'the bell rang. Then the bell rang again, and the bell stopped.';
  const second = text.indexOf('the bell', 10);
  const sel = describe(text, second, second + 'the bell'.length);
  assert.deepEqual(locate(text, sel), { start: second, end: second + 8, exact: true });
  const edited = `A new first sentence. ${text}`;
  assert.equal(locate(edited, sel).start, edited.indexOf('the bell', 30));
});

test('a mark survives a rewrap, and is lost when its words are gone', () => {
  const sel = describe('one two three four', 4, 13);
  assert.equal(sel.exact, 'two three');
  const rewrapped = 'one two\nthree four';
  const hit = locate(rewrapped, sel);
  assert.equal(rewrapped.slice(hit.start, hit.end), 'two\nthree');
  assert.equal(locate('one four', sel), null);
});

test('the diff turns the old words into the new', () => {
  const a = tokens('Long ago a ship came out of the sky.');
  const b = tokens('About ten thousand years ago a ship stepped into the sky.');
  const ops = diff(a, b);
  assert.deepEqual(ops.filter((o) => o.op !== '-').map((o) => o.t).join(''), b.join(''));
  assert.deepEqual(ops.filter((o) => o.op !== '+').map((o) => o.t).join(''), a.join(''));
});

test('changes read as phrases, and nothing changed says so', () => {
  const r = diffHtml('a ship came out of the sky', 'a ship stepped into the sky');
  assert.match(r.html, /<del>came out of <\/del><ins>stepped into <\/ins>/);
  assert.equal(r.removed, 3);
  assert.equal(r.added, 2);
  assert.ok(diffHtml('same words\n\nhere', 'same words\n\nhere').same);
  const runs = phrases([{ op: '-', t: ['a'] }, { op: '=', t: [' '] }, { op: '-', t: ['b'] }, { op: '+', t: ['c'] }]);
  assert.deepEqual(runs, [{ op: '-', t: ['a', ' ', 'b'] }, { op: '+', t: [' ', 'c'] }]);
});

test('a rewrite too large to diff is shown old and new, whole', () => {
  const a = Array.from({ length: 4000 }, (_, i) => `old${i}`).join(' ');
  const b = Array.from({ length: 4000 }, (_, i) => `new${i}`).join(' ');
  assert.ok(diffHtml(a, b).whole);
});
