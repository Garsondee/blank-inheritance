// node --test reviews/plot-2.0/tools/art-sizes.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { pngSize, isLow, kindOf, render, splice, START, END } from './art-sizes.mjs';

function fakePng(w, h) {
  const b = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
}

test('reads width and height from a PNG header', () => {
  assert.deepEqual(pngSize(fakePng(1536, 768)), { w: 1536, h: 768 });
});

test('refuses anything that is not a PNG', () => {
  assert.throws(() => pngSize(Buffer.from('GIF89a and some padding bytes')));
});

test("Midjourney's base sizes are low, an upscale is not", () => {
  assert.equal(isLow({ w: 1536, h: 768 }), true);
  assert.equal(isLow({ w: 896, h: 1344 }), true);
  assert.equal(isLow({ w: 1024, h: 1024 }), true);
  assert.equal(isLow({ w: 3072, h: 1536 }), false);
  assert.equal(isLow({ w: 1792, h: 2688 }), false);
});

test('kinds come from the first word of the file name', () => {
  assert.equal(kindOf('person-vetch.png'), 'People');
  assert.equal(kindOf('place-the-canteen.png'), 'Places');
  assert.equal(kindOf('baldwin-pair-masked.png'), 'Pairs');
  assert.equal(kindOf('mystery.png'), 'Other');
});

test('the block lists only the low pictures, grouped, with counts', () => {
  const block = render([
    { file: 'person-a.png', w: 896, h: 1344 },
    { file: 'person-b.png', w: 1792, h: 2688 },
    { file: 'place-c.png', w: 1536, h: 768 },
  ]);
  assert.ok(block.startsWith(START) && block.endsWith(END));
  assert.match(block, /2 of 3 chosen pictures/);
  assert.match(block, /`person-a`/);
  assert.doesNotMatch(block, /person-b/);
  assert.match(block, /\| Places \| 1536 x 768 \| `place-c` \|/);
});

test('splice replaces the block in place, or adds it at the end', () => {
  const block = `${START}\nnew\n${END}`;
  const doc = `# A\n\n${START}\nold\n${END}\n\n## B\n`;
  assert.equal(splice(doc, block), `# A\n\n${block}\n\n## B\n`);
  assert.equal(splice('# A\n', block), `# A\n\n${block}\n`);
});
