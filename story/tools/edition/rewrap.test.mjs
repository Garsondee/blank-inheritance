// Tests for the story's rewrap (tools/edition/rewrap.mjs): it wraps paragraphs and list items, keeps a card's nested
// items as their own lines, and never changes a word. Run: node --test tools/edition/rewrap.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { rewrapText } from './rewrap.mjs';

const words = (s) => s.split(/\s+/).filter(Boolean).join(' ');
const long = (n) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ');

test('a nested item keeps its own line, under its parent, and wraps four spaces in', () => {
  const before = [
    `- **Handout · The page.** ${long(30)}`,
    `  - **What it does.** ${long(30)}`,
    `- **Pays.** A short one.`,
  ].join('\n');
  const { out } = rewrapText(before);
  const lines = out.split('\n');
  assert.ok(lines[0].startsWith('- **Handout · The page.**'));
  const nestedAt = lines.findIndex((l) => l.startsWith('  - **What it does.**'));
  assert.ok(nestedAt > 0, 'the nested item still opens its own line');
  assert.ok(lines.slice(1, nestedAt).every((l) => l.startsWith('  ') && !l.startsWith('  - ')), "the parent's continuation is two in");
  const pays = lines.findIndex((l) => l.startsWith('- **Pays.**'));
  assert.ok(lines.slice(nestedAt + 1, pays).every((l) => l.startsWith('    ')), "the nested item's continuation is four in");
  assert.ok(lines.every((l) => l.length <= 114), 'no line is wider than the story');
  assert.equal(words(out), words(before));
});

test('a nested item that was folded into its parent by the old rewrap is not folded again', () => {
  const before = `- **Handout · The letter.** At the end.\n  - **What it does.** A key.`;
  assert.equal(rewrapText(before).out, before);
});

test('a paragraph is wrapped at the width, and a table is left alone', () => {
  const para = long(40);
  const table = '| A | B |\n| --- | --- |\n| one | two |';
  const { out } = rewrapText(`${para}\n\n${table}`);
  const [p, t] = out.split('\n\n');
  assert.ok(p.split('\n').length > 1 && p.split('\n').every((l) => l.length <= 114));
  assert.equal(t, table);
});

test('a list nested deeper than one level is left exactly as it is', () => {
  const before = '- one\n  - two\n    - three';
  const { out, skipped } = rewrapText(before);
  assert.equal(out, before);
  assert.equal(skipped, 1);
});
