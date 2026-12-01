// Tests for snapshot.mjs (C162): snapshots of DEPTH.md and the ledger, kept inside git, out of every search, and
// restorable byte for byte. Each test works in a scratch git repository of its own; the real one is only read.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  takeSnapshot, listSnapshots, findSnapshot, restoreSnapshot, snapshotBeforeWrite, nameFor, filesToKeep, PREFIX, REPO,
} from './snapshot.mjs';
import { writeSafe } from './edition/edlib.mjs';
import { write } from './lib.mjs';

const ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@localhost', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@localhost',
};
const git = (repo, ...args) => {
  const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', env: ENV });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
};
// DEPTH.md with Windows line endings and the story's own characters, so that "byte for byte" means something.
const DEPTH_TEXT = '# The plot\r\n\r\nThe Dawnflower · recorded, and not counted ◇ "quoted" — ‘curly’\r\n';
const NOTES_TEXT = '## C1 · A note\nwhen: 1 Dec 2026\n';

// Every scratch folder is removed when the tests end.
const scratch = [];
const tempDir = (prefix) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix)); scratch.push(d); return d; };
after(() => { for (const d of scratch) fs.rmSync(d, { recursive: true, force: true, maxRetries: 3 }); });

function scratchRepo() {
  const repo = tempDir('depth-snapshot-test-');
  git(repo, 'init', '-q');
  fs.mkdirSync(path.join(repo, 'story', 'ledger'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'story', 'DEPTH.md'), DEPTH_TEXT);
  fs.writeFileSync(path.join(repo, 'story', 'ledger', 'notes.md'), NOTES_TEXT);
  fs.writeFileSync(path.join(repo, 'story', 'ledger', 'lock.json'), '{}\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'start');
  return repo;
}
const state = (repo) => ({
  status: git(repo, 'status', '--porcelain'),
  head: git(repo, 'rev-parse', 'HEAD'),
  branches: git(repo, 'branch', '--list'),
  tags: git(repo, 'tag', '--list'),
});
const bytes = (repo, rel) => fs.readFileSync(path.join(repo, rel));

test('a snapshot holds DEPTH.md and the ledger byte for byte, under refs/snapshots/depth/, and changes nothing else', () => {
  const repo = scratchRepo();
  fs.writeFileSync(path.join(repo, 'story', 'DEPTH.md'), `${DEPTH_TEXT}Not yet committed.\r\n`);
  const before = state(repo);
  const s = takeSnapshot({ label: 'Before the API rewrite!', repo, when: new Date(2026, 11, 1, 17, 12, 5) });
  assert.equal(s.skipped, false);
  assert.equal(s.name, '2026-12-01-171205-before-the-api-rewrite');
  assert.deepEqual(s.files, ['story/DEPTH.md', 'story/ledger/lock.json', 'story/ledger/notes.md']);
  assert.equal(git(repo, 'rev-parse', `${PREFIX}${s.name}`), s.commit);
  const kept = spawnSync('git', ['cat-file', 'blob', `${s.commit}:story/DEPTH.md`], { cwd: repo });
  assert.deepEqual(kept.stdout, bytes(repo, 'story/DEPTH.md'), 'the uncommitted DEPTH.md, exactly');
  assert.deepEqual(state(repo), before, 'no change to the working tree, the index, HEAD, the branches or the tags');
  assert.equal(listSnapshots({ repo })[0].label, 'Before the API rewrite!');
});

test('an automatic snapshot is skipped when nothing has changed; a named one is taken anyway, under a name of its own', () => {
  const repo = scratchRepo();
  const when = new Date(2026, 11, 1, 9, 0, 0);
  const a = takeSnapshot({ label: 'before x', auto: true, repo, when });
  const b = takeSnapshot({ label: 'before y', auto: true, repo, when });
  assert.equal(a.skipped, false);
  assert.equal(b.skipped, true);
  assert.equal(b.name, a.name);
  const c = takeSnapshot({ label: 'before x', repo, when });
  assert.equal(c.skipped, false);
  assert.equal(c.name, `${a.name}-2`, 'the same label in the same second does not overwrite the first');
  fs.appendFileSync(path.join(repo, 'story', 'ledger', 'notes.md'), 'did: something\n');
  assert.equal(takeSnapshot({ label: 'after a ledger change', auto: true, repo }).skipped, false, 'a ledger change counts');
  assert.equal(listSnapshots({ repo }).length, 3);
});

test('a restore brings DEPTH.md back byte for byte, and keeps what was there first, so that it can be undone', () => {
  const repo = scratchRepo();
  const good = takeSnapshot({ label: 'good', repo, when: new Date(2026, 11, 1, 10, 0, 0) });
  const garbage = 'white hot garbage\n';
  fs.writeFileSync(path.join(repo, 'story', 'DEPTH.md'), garbage);
  const r = restoreSnapshot(good.name, { repo });
  assert.equal(r.file, 'story/DEPTH.md');
  assert.deepEqual(bytes(repo, 'story/DEPTH.md'), Buffer.from(DEPTH_TEXT));
  assert.equal(r.safety.skipped, false);
  restoreSnapshot(r.safety.name, { repo });
  assert.equal(fs.readFileSync(path.join(repo, 'story', 'DEPTH.md'), 'utf8'), garbage, 'the restore was undone');
});

test('a restore of one ledger file leaves DEPTH.md as it is', () => {
  const repo = scratchRepo();
  const s = takeSnapshot({ label: 'one', repo });
  fs.writeFileSync(path.join(repo, 'story', 'ledger', 'notes.md'), 'lost\n');
  fs.writeFileSync(path.join(repo, 'story', 'DEPTH.md'), 'newer, and wanted\n');
  restoreSnapshot(s.name, { repo, file: 'story/ledger/notes.md' });
  assert.equal(fs.readFileSync(path.join(repo, 'story', 'ledger', 'notes.md'), 'utf8'), NOTES_TEXT);
  assert.equal(fs.readFileSync(path.join(repo, 'story', 'DEPTH.md'), 'utf8'), 'newer, and wanted\n');
  assert.throws(() => restoreSnapshot(s.name, { repo, file: 'story/HOUSE-STYLE.md' }), /does not hold/);
});

test('a snapshot is found by its name, a unique start of it, or "latest"; never by a guess', () => {
  const repo = scratchRepo();
  assert.throws(() => findSnapshot('latest', { repo }), /no snapshots yet/);
  const a = takeSnapshot({ label: 'alpha', repo, when: new Date(2026, 10, 30, 8, 0, 0) });
  fs.appendFileSync(path.join(repo, 'story', 'DEPTH.md'), 'more\n');
  const b = takeSnapshot({ label: 'beta', repo, when: new Date(2026, 11, 1, 8, 0, 0) });
  assert.equal(findSnapshot('latest', { repo }).name, b.name);
  assert.equal(findSnapshot('2026-11-30', { repo }).name, a.name);
  assert.equal(findSnapshot(a.name, { repo }).commit, a.commit);
  assert.throws(() => findSnapshot('2026-', { repo }), /could be any of 2/);
  assert.throws(() => findSnapshot('1999', { repo }), /No snapshot is called/);
});

test('names sort by time and are safe as git refs', () => {
  assert.equal(nameFor('Before the whole-script rewrite: Episode One', new Date(2026, 0, 2, 3, 4, 5)),
    '2026-01-02-030405-before-the-whole-script-rewrite-episode-one');
  assert.equal(nameFor('', new Date(2026, 0, 2, 3, 4, 5)), '2026-01-02-030405-snapshot');
  assert.equal(nameFor('◇◇◇', new Date(2026, 0, 2, 3, 4, 5)), '2026-01-02-030405-snapshot');
});

test('only a write of DEPTH.md itself takes a snapshot, and one that cannot be taken stops the write', () => {
  const repo = scratchRepo();
  assert.equal(snapshotBeforeWrite(path.join(repo, 'story', 'ledger', 'notes.md'), { repo }), null);
  assert.equal(snapshotBeforeWrite(path.join(repo, 'DEPTH.md'), { repo }), null, 'a DEPTH.md elsewhere is not the plot');
  const s = snapshotBeforeWrite(path.join(repo, 'story', 'DEPTH.md'), { repo, label: 'before an edition' });
  assert.equal(s.skipped, false);
  assert.match(s.name, /-before-an-edition$/);
  const plain = tempDir('depth-snapshot-nogit-');
  fs.mkdirSync(path.join(plain, 'story'));
  fs.writeFileSync(path.join(plain, 'story', 'DEPTH.md'), 'x\n');
  assert.throws(() => snapshotBeforeWrite(path.join(plain, 'story', 'DEPTH.md'), { repo: plain }), /STOPPED\. DEPTH\.md was not written/);
});

test('edlib\'s writeSafe snapshots before it writes, and a stand-in write takes no snapshot of its own', () => {
  const dir = tempDir('depth-snapshot-writesafe-');
  const file = path.join(dir, 'DEPTH.md');
  const order = [];
  writeSafe(file, 'text', { pauseMs: 0, snapshot: (f) => order.push(['snapshot', f]), write: (f) => order.push(['write', f]) });
  assert.deepEqual(order, [['snapshot', file], ['write', file]]);
  const calls = [];
  writeSafe(file, 'text', { pauseMs: 0, write: (f) => calls.push(f) });
  assert.deepEqual(calls, [file], 'the tests\' stand-in writes run as before');
});

test('the tools\' own write leaves the real repository\'s snapshots alone when it writes anywhere but the real DEPTH.md', () => {
  const before = listSnapshots({ repo: REPO }).length;
  const dir = tempDir('depth-snapshot-libwrite-');
  write(dir, 'DEPTH.md', 'a scratch plot\n');
  write(dir, 'ledger/notes.md', 'a scratch note\n');
  assert.equal(listSnapshots({ repo: REPO }).length, before);
  assert.ok(filesToKeep(REPO).includes('story/DEPTH.md'), 'the real repository has the plot where the tool looks for it');
});
