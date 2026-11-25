import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createReader } from '../server.mjs';
import { makeRoot } from './fixture.mjs';

async function withReader(fn) {
  const root = makeRoot();
  const reader = createReader({ root, quiet: true, warm: false });
  const port = await reader.listen(0);
  const base = `http://127.0.0.1:${port}`;
  const post = (p, body) => fetch(`${base}${p}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() }));
  try { await fn({ root, base, post }); } finally { await reader.close(); }
}

test('the page holds the whole story, its pictures and its contents', async () => {
  await withReader(async ({ base }) => {
    const html = await (await fetch(`${base}/`)).text();
    assert.match(html, /id="s-B1\.C1\.E1\.S8"/);
    assert.match(html, /data-k="B1\.C1\.E1\.S8#0"/);
    assert.match(html, /第一巻/);
    assert.match(html, /\/img\/place-bell-street\.png\?w=1600/);
    assert.match(html, /class="toc"/);
    assert.match(html, /gm gm-mine/);
    for (const p of ['/reader.css', '/reader.js', '/anchor.mjs']) assert.equal((await fetch(`${base}${p}`)).status, 200, p);
  });
});

test('the version an open page compares with changes when the words change, not when a file is only saved again', async () => {
  await withReader(async ({ root, base }) => {
    const version = async () => (await (await fetch(`${base}/api/ping`)).json()).version;
    const before = await version();
    const depth = path.join(root, 'DEPTH.md');
    const later = new Date(Date.now() + 5000);
    fs.utimesSync(depth, later, later);
    assert.equal(await version(), before);
    fs.appendFileSync(depth, '\nA new line.\n');
    assert.notEqual(await version(), before);
  });
});

test('pictures and fonts are served only by name, from their own folders', async () => {
  await withReader(async ({ base }) => {
    assert.equal((await fetch(`${base}/img/place-bell-street.png?full=1`)).status, 200);
    assert.equal((await fetch(`${base}/img/..%2F..%2FDEPTH.md`)).status, 404);
    assert.equal((await fetch(`${base}/img/missing.png`)).status, 404);
    assert.equal((await fetch(`${base}/fonts/..%2Fsecret.woff2`)).status, 404);
  });
});

test('a mark and a bookmark are saved; sections read are kept with their words; a change shows as a diff', async () => {
  await withReader(async ({ root, base, post }) => {
    const m = await post('/api/mark', { id: 'mark-0001', colour: 'green', sec: 'B1.C1.E1.S8', k: 'B1.C1.E1.S8#2', exact: 'Manako pours tea', prefix: '', suffix: '', note: 'Lovely' });
    assert.equal(m.status, 200);
    assert.equal(m.body.mark.n, 1);
    assert.equal((await post('/api/mark', { id: 'mark-0002', colour: 'purple', sec: 'x', exact: 'y' })).status, 400);
    const b = await post('/api/bookmark', { sec: 'P1.11/the-hill', k: 'P1.11/the-hill#0', text: 'The Hill of Twenty Temples' });
    assert.equal(b.status, 200);
    assert.ok(b.body.passed.includes('P1.1') && b.body.passed.includes('P1.11') && b.body.passed.includes('P1.11/the-hill'), b.body.passed.join(','));
    assert.ok(!b.body.passed.includes('B1.C1.E1.S8'));
    const state = (await (await fetch(`${base}/api/state`)).json()).state;
    assert.equal(state.bookmark.sec, 'P1.11/the-hill');
    assert.equal(state.bookmark.k, 'P1.11/the-hill#0');
    assert.equal(state.marks.length, 1);
    const depth = path.join(root, 'DEPTH.md');
    fs.writeFileSync(depth, fs.readFileSync(depth, 'utf8').replace('About ten thousand years ago a ship stepped into the sky.', 'Long ago a ship came out of the sky.'));
    const d = await (await fetch(`${base}/api/diff?sec=P1.1`)).json();
    assert.match(d.html, /<del>About ten thousand years <\/del><ins>Long <\/ins>/);
    const again = await post('/api/reread', { sec: 'P1.1' });
    const html = await (await fetch(`${base}/`)).text();
    const hash = /data-sec="P1\.1"[^>]*data-hash="(\w+)"/.exec(html)[1];
    assert.equal(again.body.state.read['P1.1'].hash, hash);
  });
});
