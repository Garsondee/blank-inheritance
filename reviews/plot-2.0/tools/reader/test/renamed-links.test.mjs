// Her read state survives a renamed section, a change she has not seen stays shown until she says she has read it,
// and the pointers to the profiles are links (the Boss, 25 November 2026). Every server test runs on a temporary root
// (fixture.mjs), never on her ledger/reader.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createReader } from '../server.mjs';
import { carryRenamed, overlap, ENOUGH } from '../renamed.mjs';
import { buildModel, inline, plain, parseBlocks, LINK } from '../model.mjs';
import { makeRoot } from './fixture.mjs';

async function withReader(fn) {
  const root = makeRoot();
  const reader = createReader({ root, quiet: true, warm: false });
  const port = await reader.listen(0);
  const base = `http://127.0.0.1:${port}`;
  const post = (p, body) => fetch(`${base}${p}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() }));
  const state = async () => (await (await fetch(`${base}/api/state`)).json()).state;
  try { await fn({ root, base, post, state }); } finally { await reader.close(); }
}

// ---------------------------------------------------------------- a renamed section

const words = 'This is the whole plan as a story, start to finish, and the one place where it is kept. When the plot changes, it changes here.';
const snap = { h1: `Before you pour\n\n${words}`, h2: 'Something else\n\nNothing like it at all, about ships and bells.' };

test('a record under an old id is carried to the section it became: the same part, mostly the same words, unread', () => {
  const sections = [{ id: 'P0', text: 'The whole story' }, { id: 'P0/before-you-read', text: `Before you read\n\n${words} And a new sentence.` }, { id: 'P1.1', text: words }];
  const read = { P0: { hash: 'h0', at: 't' }, 'P0/before-you-pour': { hash: 'h1', at: 't1' } };
  const out = carryRenamed(read, sections, (h) => snap[h] || null);
  assert.deepEqual(out['P0/before-you-read'], { hash: 'h1', at: 't1', renamedFrom: 'P0/before-you-pour' });
  assert.equal(out.P0.hash, 'h0');
  assert.ok(!('P1.1' in out), 'never into another part, however alike');
  assert.deepEqual(read, { P0: { hash: 'h0', at: 't' }, 'P0/before-you-pour': { hash: 'h1', at: 't1' } }, 'her record itself is not changed');
});

test('nothing is carried when no section is clearly it: too unlike, already read, a tie, or no words kept', () => {
  const like = `Before you read\n\n${words}`;
  const snapshot = (h) => snap[h] || null;
  assert.ok(overlap(words, 'Nothing like it at all, about ships and bells.') < ENOUGH);
  assert.ok(!('P0/x' in carryRenamed({ 'P0/old': { hash: 'h2' } }, [{ id: 'P0/x', text: like }], snapshot)), 'too unlike');
  const read = { 'P0/before-you-pour': { hash: 'h1' }, 'P0/before-you-read': { hash: 'new' } };
  assert.equal(carryRenamed(read, [{ id: 'P0/before-you-read', text: like }], snapshot)['P0/before-you-read'].hash, 'new', 'already read');
  const tie = carryRenamed({ 'P0/before-you-pour': { hash: 'h1' } }, [{ id: 'P0/a', text: like }, { id: 'P0/b', text: like }], snapshot);
  assert.ok(!('P0/a' in tie) && !('P0/b' in tie), 'a tie');
  assert.ok(!('P0/a' in carryRenamed({ 'P0/old': { hash: 'gone' } }, [{ id: 'P0/a', text: like }], snapshot)), 'no snapshot');
});

test('the server: a renamed section she read shows its change, as a diff, until she reads it again; her file is not rewritten by it', async () => {
  await withReader(async ({ root, base, post, state }) => {
    // a section of a real length, as hers is
    const depth = path.join(root, 'DEPTH.md');
    fs.writeFileSync(depth, fs.readFileSync(depth, 'utf8').replace('This is the whole plan.', `${words} It is long, so it opens with the whole plot on one page, which is all you need to hold.`));
    // she reads "Before you pour" (the bookmark goes past it)
    const b = await post('/api/bookmark', { sec: 'P1.1', k: 'P1.1#0', text: '' });
    assert.ok(b.body.passed.includes('P0/before-you-pour'), b.body.passed.join(','));
    // the heading is renamed, and a sentence added
    fs.writeFileSync(depth, fs.readFileSync(depth, 'utf8').replace('## Before you pour', '## Before you read').replace(/(## Before you read\n\n[^\n]+)/, '$1 And a new sentence, for her.'));
    const file = path.join(root, 'ledger', 'reader.json');
    const onDisk = fs.readFileSync(file, 'utf8');
    const s = await state();
    assert.equal(s.read['P0/before-you-read'].renamedFrom, 'P0/before-you-pour');
    const html = await (await fetch(`${base}/`)).text();
    const now = /data-sec="P0\/before-you-read"[^>]*data-hash="(\w+)"/.exec(html)[1];
    assert.notEqual(s.read['P0/before-you-read'].hash, now, 'so the page shows it as changed');
    const d = await (await fetch(`${base}/api/diff?sec=P0/before-you-read`)).json();
    assert.match(d.html, /<ins>[^<]*new sentence/);
    assert.equal(fs.readFileSync(file, 'utf8'), onDisk, 'showing it wrote nothing');
    // the bookmark moving on does not stamp it read: it stays changed
    const on = await post('/api/bookmark', { sec: 'P1.11', k: 'P1.11#0', text: '' });
    assert.ok(!on.body.passed.includes('P0/before-you-read'));
    assert.equal((await state()).read['P0/before-you-read'].hash, s.read['P0/before-you-read'].hash);
    // her "I have read it again" writes it under the new id
    const again = await post('/api/reread', { sec: 'P0/before-you-read' });
    assert.equal(again.body.state.read['P0/before-you-read'].hash, now);
    assert.ok(!again.body.state.read['P0/before-you-read'].renamedFrom);
  });
});

test('a section she read that changed is not stamped read again by the bookmark passing it (a change behind her stays shown)', async () => {
  await withReader(async ({ root, post, state }) => {
    await post('/api/bookmark', { sec: 'P1.11', k: 'P1.11#0', text: '' });
    const first = (await state()).read['P1.1'].hash;
    const depth = path.join(root, 'DEPTH.md');
    fs.writeFileSync(depth, fs.readFileSync(depth, 'utf8').replace('About ten thousand years ago a ship stepped into the sky.', 'Long ago a ship came out of the sky.'));
    const b = await post('/api/bookmark', { sec: 'P1.11', k: 'P1.11#1', text: '' });
    assert.ok(!b.body.passed.includes('P1.1'));
    assert.equal((await state()).read['P1.1'].hash, first);
  });
});

// ---------------------------------------------------------------- links to the profiles

const DEPTH = `# Part One · The history

## The people

### Mr. Ibuki

<!-- profile ibuki · he -->

**Who he is.** A kitsune.

### Mayor Okabe

<!-- profile mayor · he -->

**Who he is.** A tanuki.

### Evangeline Bright

<!-- profile evangeline · she -->

- **A secret** (S-x). Told whole in the profile of Mr. Ibuki. *The table learns it:* never.

# Book One · Test

## The people of Book One

| Who | What they are | What they want |
| --- | --- | --- |
| Evangeline Bright | The Certifying Fitter · profile: The people | In the profile |
| Mayor Okabe, and Mr. Ibuki | City hall · profiles: The people | In the profiles |
| Doctor Mordant | Medical · profile: The people, as Mr. Ibuki | In the profile |
| Taka | A friend | Nothing. He likes them |

**Person · Evangeline Bright.** On her crate. Who she is: her profile, in The people. And Mr. Ibuki's profile too.
`;
const CARDS = `# C

## ibuki · Mr. Ibuki
kind: person
names: Mr. Ibuki | Ibuki

## mayor · Mayor Okabe
kind: person
names: Mayor Okabe | the mayor

## evangeline · Evangeline Bright
kind: person
names: Evangeline Bright | Evangeline
`;

test('the pointers to a profile are links to it, with the words exactly as DEPTH.md has them', () => {
  const m = buildModel({ depth: DEPTH, cards: CARDS });
  const sec = (id) => m.sections.find((s) => s.id === id);
  const rows = sec('B1/the-people-of-book-one').blocks.find((b) => b.t === 'table').rows;
  const html = (md) => inline(md);
  assert.match(html(rows[0].cells[1]), /profile: <a class="to-profile" href="#s-P1\/evangeline-bright" data-sec="P1\/evangeline-bright">The people<\/a>/);
  assert.match(html(rows[0].cells[2]), /<a class="to-profile" href="#s-P1\/evangeline-bright"[^>]*>In the profile<\/a>/);
  // two people with a profile in one row: each name links to its own, and the pointer to the first
  assert.match(html(rows[1].cells[0]), /<a[^>]*#s-P1\/mayor-okabe[^>]*>Mayor Okabe<\/a>, and <a[^>]*#s-P1\/mr-ibuki[^>]*>Mr\. Ibuki<\/a>/);
  assert.match(html(rows[1].cells[1]), /#s-P1\/mayor-okabe[^>]*>The people<\/a>/);
  assert.match(html(rows[1].cells[2]), /In the profiles<\/a>/);
  // ", as NAME" points to that name's profile
  assert.match(html(rows[2].cells[1]), /#s-P1\/mr-ibuki/);
  assert.equal(rows[3].cells.join('|'), 'Taka|A friend|Nothing. He likes them', 'a row without a profile is left alone');
  // "Told whole in the profile of Mr. Ibuki." (a name with a full stop inside it)
  const item = sec('P1/evangeline-bright').blocks.find((b) => b.t === 'list').items[0];
  assert.match(html(item.md), /Told whole in the profile of <a[^>]*#s-P1\/mr-ibuki[^>]*>Mr\. Ibuki<\/a>\./);
  // a gallery entry's "her profile", and "NAME's profile"
  const entry = sec('B1/the-people-of-book-one').blocks.find((b) => b.t === 'p').md;
  assert.match(html(entry), /<a[^>]*#s-P1\/evangeline-bright[^>]*>her profile<\/a>/);
  assert.match(html(entry), /<a[^>]*#s-P1\/mr-ibuki[^>]*>Mr\. Ibuki's profile<\/a>/);
  // the words a reader sees, and so her marks and her word counts, are unchanged
  assert.equal(plain(entry), plain(parseBlocks(DEPTH.split('\n').slice(-2).join('\n'))[0].md));
  assert.equal(plain(LINK('The people', 'P1/x')), 'The people');
});
