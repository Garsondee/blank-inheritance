// Tests for writeSafe (tools/edition/edlib.mjs): a write that Windows holds for a moment is tried again, and a real
// error is not. Regression: on 24 November two editions failed with "UNKNOWN: unknown error, open" on DEPTH.md.
// Run: node --test tools/edition/edlib.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { writeSafe } from './edlib.mjs';

const failing = (codes) => {
  const calls = [];
  const write = (file, text) => {
    calls.push(text);
    const code = codes.shift();
    if (code) throw Object.assign(new Error(code), { code });
  };
  return { calls, write };
};

test('a file held twice (UNKNOWN, EBUSY) is written on the third try', () => {
  const w = failing(['UNKNOWN', 'EBUSY']);
  writeSafe('DEPTH.md', 'text', { pauseMs: 0, write: w.write });
  assert.equal(w.calls.length, 3);
});

test('a file that stays held is given up after five tries, with the error', () => {
  const w = failing(['EPERM', 'EPERM', 'EPERM', 'EPERM', 'EPERM', 'EPERM']);
  assert.throws(() => writeSafe('DEPTH.md', 'text', { pauseMs: 0, write: w.write }), { code: 'EPERM' });
  assert.equal(w.calls.length, 5);
});

test('any other error is thrown at once', () => {
  const w = failing(['ENOENT']);
  assert.throws(() => writeSafe('DEPTH.md', 'text', { pauseMs: 0, write: w.write }), { code: 'ENOENT' });
  assert.equal(w.calls.length, 1);
});
