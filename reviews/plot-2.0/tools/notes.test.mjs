// node --test reviews/plot-2.0/tools/notes.test.mjs
// Closing a record of the notes (found with C36). A harvested N record has an empty did line to fill. A C record written
// by hand has none, and `notes close` used to set its status and drop the words it was given, without a sound. Both now
// keep what was done, exactly as it was written.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeRecordBlock, parseRecords } from './lib.mjs';

const fields = (block) => parseRecords(block)[0].fields;

test('an N record: its empty did line is filled, and its status set', () => {
  const block = '## N050 · The whole plot on one page\nwhen: 22 Nov 2026\n> her words\ndid:\nstatus: open\n';
  const out = closeRecordBlock(block, 'Applied in two sections.', 'done');
  assert.equal(fields(out).did, 'Applied in two sections.');
  assert.equal(fields(out).status, 'done');
  assert.equal(out.match(/^did:/gm).length, 1, 'still one did line');
  assert.ok(out.includes('> her words'), 'her words are untouched');
});

test('a C record with no did line: one is added just above its status, and nothing else changes', () => {
  const block = '## C36 · A question\nwhen: 22 Nov 2026\nsummary: What she asked.\nwords: 2026-11-22 · a title\nstatus: open\n';
  const out = closeRecordBlock(block, 'Answered in the conversation.', 'done');
  assert.equal(fields(out).did, 'Answered in the conversation.', 'the words are not dropped');
  assert.equal(fields(out).status, 'done');
  assert.equal(out, block.replace('status: open', 'did: Answered in the conversation.\nstatus: done'));
});

test('the words go in exactly, dollar signs and all', () => {
  const did = 'Cost $&, then $1 and $$ more.';
  for (const block of ['## N1 · x\ndid:\nstatus: open\n', '## C1 · x\nstatus: open\n']) {
    assert.equal(fields(closeRecordBlock(block, did, 'done')).did, did);
  }
});

test('a record with neither line gets both, and keeps one blank line before the next record', () => {
  const block = '## C2 · x\nsummary: s\n';
  const out = closeRecordBlock(block, 'Did it.', 'declined');
  assert.deepEqual([fields(out).did, fields(out).status], ['Did it.', 'declined']);
  assert.ok(out.endsWith('status: declined\n'), 'ends on one newline, as a record between others does');
});

test('closing twice replaces what was done, and never adds a second did line', () => {
  const once = closeRecordBlock('## C3 · x\nstatus: open\n', 'First.', 'done');
  const twice = closeRecordBlock(once, 'Second.', 'done');
  assert.equal(fields(twice).did, 'Second.');
  assert.equal(twice.match(/^did:/gm).length, 1);
});
