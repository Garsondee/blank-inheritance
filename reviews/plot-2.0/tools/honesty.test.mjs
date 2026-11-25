// node --test reviews/plot-2.0/tools/honesty.test.mjs
// People are people (C103): "never lies" as a trait is refused, Mr. Ibuki's curse and quoted words are not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { findHonesty } from './honesty.mjs';

const found = (text) => findHonesty(text).map((h) => h.text);

test('a trait of not lying is found, in every form', () => {
  assert.deepEqual(found('A skeleton who never lies.'), ['never lies']);
  assert.deepEqual(found('Kiri does not lie to a room.'), ['does not lie']);
  assert.deepEqual(found('Nothing she says in this Book is a lie.'), ['Nothing she says in this Book is a lie']);
  assert.deepEqual(found('She has no Deception, and never uses the Lie action.'), ['the Lie action', 'no Deception']);
  assert.deepEqual(found('never: Lie: what he may not say, he says he may not.'), ['never: Lie:']);
  assert.deepEqual(found('never: Speak. Sign anything false.'), ['Sign anything false']);
  // the field's new name (D183) is read the same way: a habit cannot carry the trait either
  assert.deepEqual(found('would-rather-not: Lie: what he may not say, he says he may not.'), ['would-rather-not: Lie:']);
  assert.deepEqual(found('would-rather-not: Go over his head. Lie on a form.'), []);
});

test("Mr. Ibuki's curse, quotations and blockquotes are allowed", () => {
  assert.deepEqual(found('Ibuki, who cannot lie, writes it down.'), []);
  assert.deepEqual(found('He cannot lie: foxfire flickers at his ears.'), []);
  assert.deepEqual(found('She said "never lies" was wrong.'), []);
  assert.deepEqual(found('> If I ever said she didn\'t lie, it was this.'), []);
});

test('what is meant, said plainly, passes', () => {
  assert.deepEqual(found('He is very honest: what he may not say, he leaves unsaid.'), []);
  assert.deepEqual(found('Manako will lie to keep his people safe.'), []);
  assert.deepEqual(found('never: Go over his head. Lie on a form.'), []);
  assert.deepEqual(found('never: Say anything false about what he has seen.'), []);
});

test('the line is counted', () => {
  assert.deepEqual(findHonesty('One.\n\nTwo, who never lies.').map((h) => h.line), [3]);
});
