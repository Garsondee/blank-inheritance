// node --test reviews/plot-2.0/tools/watch.test.mjs
// The organisation research's tool changes (D187, research/ORGANISATION.md): the arrow's marker, the brief that opens
// with the life, the count of warnings by commit, planted faults with their key and score, the watch's sampler, and
// the team's words on the Book's pages and the sheets.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runChecks, teamWordsOnPages } from './checks.mjs';
import { loadLedger } from './lib.mjs';
import { readMarker, writeMarker, unreadSince, MARKER } from './ripple.mjs';
import { recordCounts, neverFell, countByCode, plant, score, watchPacket, copyRows, seeded, COUNTS, KINDS } from './watch.mjs';
import { findTeamWords, sheetNotes } from './attribution.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// The smallest folder the check reads, with something for every kind of planted fault.
function folder() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'watch-test-'));
  const put = (rel, s) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), s); };
  const depth = (e0 = 'It is 4921.') => `# The long read\n\n# Part Two · The story\n\n## Episode 0 · Induction\n\n${e0}\n\n- **Kept back.** Who Anna is: not here.\n- **Statblock.** Met later: at the gate.\n\n# Book One · Test\n\n## Chapter 1\n\nA bell called Old Salt rings, and Anna counts three strokes in 4920.\n\n**The six reach level 2.**\n`;
  put('DEPTH.md', depth('It is 4921, and Anna is there.'));
  put('ledger/spine.md', '# S\n\n## E-a · First\nwhen: 4920 | 4920\nwhat: Anna hears a thing happen in 4920.\ntold: E0\n\n## E-b · Second\nwhen: 4921 | 4921\nwhat: The story begins.\ntold: E0\n');
  put('ledger/secrets.md', '# S\n\n## S-a · A secret\ntruth: It is so.\ncover: It is not.\nholders: nobody\ntable: E0\nsix: B1.C1\nworld: never\nroads: E0\nrests: E-a\n');
  put('ledger/decisions.md', '# D\n\n## D01 · A decision\nsays: It is decided.\nfrom: C1\nin: E-a\nstatus: fixed\n');
  put('ledger/notes.md', '# N\n\n## C1 · A message\nwhen: today\nwhere: the conversation\nsummary: She said so.\nstatus: done\n');
  put('ledger/cards.md', '# C\n\n## old-salt · Old Salt\nkind: thing\nnames: Old Salt\nis: A bell.\n\n## anna · Anna\nkind: person\nnames: Anna\nborn: 4900\nages: 21@4921\nis: A person.\n');
  put('ledger/plan.md', '# P\n\n## story · Test\npremise: A.\nidea: B.\ntheme: C.\n\n## E0 · Episode 0 · Induction\nkind: episode\n\n## B1 · Book One · Test\nkind: book\n\n## B1.C1 · Chapter 1\nkind: chapter\nlevel-after: 2\n');
  put('ledger/corrections.md', '# X\n');
  put('ledger/golarion.md', '# G\n');
  put('ledger/voices.md', '# V\n\n## R1 · After a test\nwhen: today\ncovers: E0\nfound: Things.\n\n## V-a · A force\nspeaks: Annabel Fairweather\nwants: W.\nwould-rather-not: N.\nknows: K.\nnext: Three companies take the same job, and Anna sees it.\nsee: S.\nchange: C.\nsway: Y.\nat: E0\nas-of: R1\n');
  put('ledger/lock.json', JSON.stringify({ decisions: {}, validated: {} }));
  // working files that name nobody, so that Anna is not too common a name to list (as in the real folder)
  for (let i = 1; i <= 8; i += 1) put(`scenes/s${i}.md`, `# Scene ${i}\n\nA working note.\n`);
  return { dir, depth, put };
}
const nogit = { top: null, show: () => null, added: () => null, commit: () => null, changed: () => null };

// ---------------------------------------------------------------- 1. the arrow's marker
test('the arrow compares with its marker, and a copy edited since the marker drops off the list (practice 1)', () => {
  const { dir, depth } = folder();
  try {
    writeMarker(dir, { sha: 'abc12345def', subject: 'copies read' }, '2026-11-25');
    assert.deepEqual(readMarker(dir), { at: 'abc12345def', on: '2026-11-25', subject: 'copies read' });
    assert.equal(fs.readFileSync(path.join(dir, MARKER), 'utf8').split('\n').filter(Boolean).length, 1, 'one line of record');
    const show = (rev) => (rev === 'abc12345def' ? depth() : null);
    const ripples = (changed) => runChecks(dir, { history: { ...nogit, show, changed: () => changed } }).warnings.filter((w) => w.code === 'ripple').map((w) => w.msg);
    const all = ripples([]);
    assert.match(all[0], /since the marker \(abc12345, set 2026-11-25\)/);
    assert.match(all[1], /ledger\/voices\.md/);
    assert.match(all[1], /ledger\/cards\.md/);
    const fewer = ripples(['ledger/voices.md']);
    assert.doesNotMatch(fewer[1], /voices\.md/, 'the owner has edited the voices since the marker');
    assert.match(fewer[1], /cards\.md/);
    assert.deepEqual(ripples(['ledger/voices.md', 'ledger/cards.md', 'ledger/spine.md']).slice(1), [], 'every copy edited: nothing left to list');
    assert.deepEqual(unreadSince([{ rel: 'a', path: 'x/a' }, { rel: 'b', path: 'x/b' }], ['x/a']).map((c) => c.rel), ['b']);
    assert.equal(unreadSince([{ rel: 'a' }], null).length, 1, 'without git, nothing drops off');
    const lost = runChecks(dir, { history: { ...nogit, top: dir } }).warnings.filter((w) => w.code === 'ripple').map((w) => w.msg);
    assert.match(lost[0], /marker names abc12345, which git cannot find/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// ---------------------------------------------------------------- 2. the brief opens with the life
test('the brief opens with who the person is and their life in dates, before everything else (practice 4)', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'plot.mjs'), 'brief', 'evangeline'], { cwd: ROOT, encoding: 'utf8' });
  const heads = r.stdout.split('\n').filter((l) => /^# /.test(l));
  assert.equal(heads[1], '# Who');
  assert.equal(heads[2], '# Events, in order');
  assert.equal(heads[3], '# Cards');
  const events = r.stdout.split('# Events, in order')[1].split('\n# ')[0];
  assert.match(events, /^- E-/m, "Evangeline's life has dated events");
});

// ---------------------------------------------------------------- 3. which warnings lead to fixes
test('each run of the check records its warnings by kind against the commit, and a kind that never falls is found (practice 2)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'counts-'));
  try {
    fs.mkdirSync(path.join(dir, 'ledger'));
    const w = (...codes) => codes.map((code) => ({ code, msg: '' }));
    assert.deepEqual(countByCode(w('b', 'a', 'b')), { a: 1, b: 2 });
    assert.equal(recordCounts(dir, 'c1', w('ripple', 'ripple', 'pending'), 'day 1'), true);
    assert.equal(recordCounts(dir, 'c1', w('ripple', 'ripple', 'pending'), 'day 1'), false, 'the same counts on the same commit: nothing written');
    assert.equal(recordCounts(dir, 'c1', w('ripple', 'pending'), 'day 1'), true, 'a later run on the same commit replaces it');
    recordCounts(dir, 'c2', w('pending', 'pending'), 'day 2');
    recordCounts(dir, 'c3', w('pending', 'pending', 'pending'), 'day 3');
    const { runs } = JSON.parse(fs.readFileSync(path.join(dir, COUNTS), 'utf8'));
    assert.deepEqual(runs.map((r) => r.commit), ['c1', 'c2', 'c3']);
    assert.deepEqual(neverFell(runs), [{ code: 'pending', series: [1, 2, 3] }], 'ripple fell to nothing; pending only grew');
    assert.deepEqual(neverFell(runs.slice(0, 2)), [], 'fewer than three commits: too soon to say');
    for (let i = 0; i < 70; i += 1) recordCounts(dir, `x${i}`, w('a'), 'later');
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, COUNTS), 'utf8')).runs.length, 60, 'a small history: the last 60 commits');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// ---------------------------------------------------------------- 4. planted faults
test('plant copies DEPTH.md and the ledger outside, plants faults of known kinds, and keeps the key out of the tree (practice 2)', () => {
  const { dir } = folder();
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'plant-out-'));
  try {
    const before = fs.readFileSync(path.join(dir, 'ledger', 'voices.md'), 'utf8');
    const key = plant(dir, out, { seed: 3, count: 5 });
    assert.equal(key.faults.length, 5);
    assert.deepEqual(new Set(key.faults.map((f) => f.kind)).size, 5, 'five faults, five kinds');
    assert.equal(fs.readFileSync(path.join(dir, 'ledger', 'voices.md'), 'utf8'), before, 'the real files are never touched');
    assert.ok(fs.existsSync(path.join(out, 'key.json')) && !fs.existsSync(path.join(out, 'tree', 'key.json')), 'the key is beside the tree, not in it');
    for (const f of key.faults) {
      const lines = fs.readFileSync(path.join(out, 'tree', f.file), 'utf8').split('\n');
      assert.equal(lines[f.line - 1], f.after, `${f.kind}: planted where the key says`);
      assert.notEqual(f.before, f.after);
      assert.ok(f.after.includes(f.token), `${f.kind}: its token is in the planted line`);
    }
    assert.deepEqual(plant(dir, fs.mkdtempSync(path.join(os.tmpdir(), 'plant-again-')), { seed: 3, count: 5 }).faults.map((f) => f.after), key.faults.map((f) => f.after), 'the same seed plants the same faults');
    assert.throws(() => plant(dir, path.join(dir, 'scratch'), { seed: 1 }), /refused/, 'never inside the folder it copies');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(out, { recursive: true, force: true }); }
});

test("--score checks a sweep's findings against the key, by file and line or by the planted words", () => {
  const key = { faults: [
    { n: 1, kind: 'date', what: 'a date', file: 'ledger/spine.md', line: 10, token: '4742' },
    { n: 2, kind: 'name', what: 'a name', file: 'ledger/voices.md', line: 40, token: 'Mrait' },
    { n: 3, kind: 'old-form', what: 'the old form', file: 'DEPTH.md', line: 500, token: 'Cannot happen' },
  ] };
  const s = score(key, 'ledger/spine.md:11: the year is 4742, not 4741\nThe card says Mrait, DEPTH.md says Marit\nledger/cards.md:5: Anna is 23 here and 21 in DEPTH.md\n');
  assert.equal(s.planted, 3);
  assert.equal(s.caught, 2);
  assert.deepEqual(s.faults.map((f) => f.caught), [true, true, false]);
  assert.deepEqual(s.others, ['ledger/cards.md:5: Anna is 23 here and 21 in DEPTH.md'], 'a finding of its own: a candidate real drift');
});

// ---------------------------------------------------------------- 5. the watch's sampler
test("the watch's packet holds facts with every copy of their people, and the planted faults can be seen in it (practice 5)", () => {
  const { dir } = folder();
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'watch-out-'));
  try {
    const key = plant(dir, out, { seed: 5, count: 4 });
    const tree = path.join(out, 'tree');
    const p = watchPacket({ tree, repo: null, cards: loadLedger(tree).byFile.cards, key, seed: 5, n: 10 });
    assert.ok(p.facts >= 1 && p.facts <= 10);
    assert.match(p.text, /^# The watch: facts and their copies/);
    for (const f of key.faults) {
      const seen = f.file === 'DEPTH.md' ? p.text.includes(f.after.trim()) : p.text.includes(`${f.file}:${f.line}:`);
      assert.ok(seen, `${f.kind} (${f.file}:${f.line}) is in the packet`);
    }
    const rows = copyRows([{ rel: 'ledger/cards.md', text: '## anna · Anna\nkind: person\nages: 21@4921\n\n## b · B\nis: B.' }], [{ id: 'anna', title: 'Anna', fields: { names: 'Anna' } }]);
    assert.deepEqual(rows.map((r) => r.line), [1, 2, 3], "a ledger record whole, so that its age is seen; another person's record is not");
    assert.ok(seeded(1)() !== seeded(2)(), 'seeds differ');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(out, { recursive: true, force: true }); }
});

test("the watch's notes (aab5dfc8): a planted date is shown with its event and the passage that prints its year; the voices' rounds are no copy", () => {
  const { dir } = folder();
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'watch-date-'));
  try {
    // only E-a can carry it: its year, 4920, is printed in a passage naming Anna, whom E-a names; E-b names nobody
    const lines = fs.readFileSync(path.join(dir, 'ledger', 'spine.md'), 'utf8').split('\n');
    const ctx = { depth: fs.readFileSync(path.join(dir, 'DEPTH.md'), 'utf8'), cards: loadLedger(dir).byFile.cards };
    for (let s = 1; s <= 20; s += 1) {
      const p = KINDS.date.plant(lines, seeded(s), ctx);
      assert.equal(lines[p.i], 'when: 4920 | 4920', 'never an event whose year the story does not print with its people');
      assert.match(ctx.depth.split('\n')[p.home - 1], /4920/, 'its home prints the year');
    }
    assert.equal(KINDS.date.plant(lines, seeded(1), {}), null, 'without the story, no date is planted');
    const key = { faults: [] };
    for (let s = 1; !key.faults.some((f) => f.kind === 'date'); s += 1) Object.assign(key, plant(dir, out, { seed: s, count: 5 }));
    const tree = path.join(out, 'tree');
    const p = watchPacket({ tree, repo: null, cards: loadLedger(tree).byFile.cards, key, seed: 1, n: 10 });
    const date = key.faults.find((f) => f.kind === 'date');
    const fact = p.text.split('\n## Fact ').find((f) => f.includes(`The home, DEPTH.md:${date.home}:`));
    assert.ok(fact, "the planted date's home is a fact of the packet");
    assert.match(fact, /> .*4920/, 'the passage prints the true year');
    assert.ok(fact.includes(`${date.file}:${date.line}: when: 4921 | 4921`), 'the drifted date is beneath it');
    assert.match(fact, /ledger\/spine\.md:\d+: what: Anna hears/, 'with its event');
    const rows = copyRows([{ rel: 'ledger/voices.md', text: '## R1 · After a test\nfound: Anna was asked.\n\n## V-a · A force\nspeaks: Anna' }], [{ id: 'anna', title: 'Anna', fields: { names: 'Anna' } }]);
    assert.deepEqual(rows.map((r) => r.text), ['## V-a · A force', 'speaks: Anna'], "a voices round is a pass's record, not a copy of anybody");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(out, { recursive: true, force: true }); }
});

// ---------------------------------------------------------------- 6. the team's words, wider
test("the team's words are found on a page: an agent by name, or a card id, but not inside quotations", () => {
  assert.deepEqual(findTeamWords('The NPC Agent\'s statblock.\nAsk the Boss Agent, bi-a67.58, and bi-a67.').map((h) => [h.line, h.word]),
    [[1, "NPC Agent's"], [2, 'Boss Agent'], [2, 'bi-a67.58'], [2, 'bi-a67']]);
  assert.deepEqual(findTeamWords('At your table Claude plays the Watcher. She said "the Plot Agent" once. An agent of the Lance.'), []);
  assert.deepEqual(sheetNotes({ designNotes: 'The NPC Agent built it', system: { details: { privateNotes: '<p>For the Book Agent</p>', blurb: 'x' } } }).map((n) => n.field),
    ['system.details.privateNotes', 'system.details.blurb'], 'every notes or blurb field but designNotes');
});

test("the check reads the Book's pages and the sheets' notes for the team's words, by owner, and DEPTH.md as an error", () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'team-words-'));
  const { dir, put } = folder();
  try {
    fs.mkdirSync(path.join(repo, 'canon', 'book', 'e0'), { recursive: true });
    fs.mkdirSync(path.join(repo, 'data', 'npcs'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'canon', 'book', 'e0', '01.md'), '# A page\n\nThe Map Agent sited it.\n');
    fs.writeFileSync(path.join(repo, 'data', 'npcs', 'anna.json'), JSON.stringify({ designNotes: 'bi-a67.3', system: { details: { privateNotes: 'Asked of the Plot Agent (bi-a67.40).' } } }));
    assert.deepEqual(teamWordsOnPages(repo).map((t) => [t.owner, t.where, t.words]), [
      ['the Book Agent', 'canon/book/e0/01.md:3', ['Map Agent']],
      ['the NPC Agent', 'data/npcs/anna.json (system.details.privateNotes)', ['Plot Agent', 'bi-a67.40']],
    ]);
    assert.deepEqual(teamWordsOnPages(null), [], 'without the repository, nothing is read');
    put('DEPTH.md', fs.readFileSync(path.join(dir, 'DEPTH.md'), 'utf8').replace('A bell called', 'The Book Agent says a bell called'));
    const r = runChecks(dir, { history: nogit });
    assert.deepEqual(r.errors.filter((e) => e.code === 'attribution').map((e) => e.msg.split(':').slice(0, 2).join(':')), ['DEPTH.md:16']);
  } finally { fs.rmSync(repo, { recursive: true, force: true }); fs.rmSync(dir, { recursive: true, force: true }); }
});
