// node --test story/tools/ripple.test.mjs
// The arrow (D183, step 3's change 2): a change in DEPTH.md lists the copies that name the same people and things.
// The stamp it replaced is retired (change 3). And the reaction pass's reminder (PROTOCOL section 12).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  passages, changedPassages, nameTest, ripple, readCopies, personLines, rippleSummary, lineNaming,
  lastPass, changedIn, passWarning, LEDGER_COPIES, gitHistory, FORMER_HOMES,
} from './ripple.mjs';
import { runChecks, oldFormLines } from './checks.mjs';
import { loadLedger } from './lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const card = (id, names, title = names.split(' | ')[0]) => ({ id, title, fields: { names } });

const DEPTH = `# Book One · Test

## Chapter 1

A paragraph about Anna,
wrapped over two lines.

- An item naming Bo.
- Another item.

| Who | What |
| --- | --- |
| Anna | a row |

> A quotation
> over two lines.

### Scene 1 · The bell

Old Salt rings.
`;

test('DEPTH.md is cut into passages: paragraphs, list items, table rows, quotations and headings, each with its section', () => {
  const ps = passages(DEPTH);
  assert.deepEqual(ps.map((p) => p.text), [
    '# Book One · Test', '## Chapter 1', 'A paragraph about Anna, wrapped over two lines.', '- An item naming Bo.',
    '- Another item.', '| Who | What |', '| --- | --- |', '| Anna | a row |', '> A quotation > over two lines.',
    '### Scene 1 · The bell', 'Old Salt rings.',
  ]);
  assert.deepEqual(ps.map((p) => p.section), ['B1', 'B1.C1', 'B1.C1', 'B1.C1', 'B1.C1', 'B1.C1', 'B1.C1', 'B1.C1', 'B1.C1', 'B1.C1.S1', 'B1.C1.S1']);
  assert.equal(ps[2].line, 5);
});

test('a reworded passage is a change; rewrapping or moving one is not', () => {
  assert.deepEqual(changedPassages(DEPTH, DEPTH.replace('Anna,\nwrapped', 'Anna, wrapped')), { added: [], removed: [] });
  assert.deepEqual(changedPassages(DEPTH, DEPTH.replace('- An item naming Bo.\n- Another item.', '- Another item.\n- An item naming Bo.')), { added: [], removed: [] });
  const { added, removed } = changedPassages(DEPTH, DEPTH.replace('Old Salt rings.', 'Old Salt rings twice.'));
  assert.deepEqual(added.map((p) => [p.text, p.section]), [['Old Salt rings twice.', 'B1.C1.S1']]);
  assert.deepEqual(removed.map((p) => p.text), ['Old Salt rings.']);
  const twice = changedPassages(DEPTH, `${DEPTH}\nOld Salt rings.\n`);
  assert.deepEqual([twice.added.length, twice.removed.length], [1, 0], 'a passage told twice where it was told once is one more');
});

test('a card\'s names are found in their own case after the first letter, across a line break, and by a made id', () => {
  const re = nameTest(card('fitter', 'Evangeline | the Certifying Fitter'));
  for (const yes of ['Evangeline', 'evangeline smiles', 'The Certifying Fitter', 'the Certifying\nFitter']) assert.ok(re.test(yes), yes);
  for (const no of ['the certifying fitter', 'Evangelines', 'xEvangeline']) assert.ok(!re.test(no), no);
  assert.ok(nameTest(card('young-one', 'Yo')).test('speaks: young-one'), 'a made id, as the ledger\'s fields name it');
  assert.equal(nameTest(card('bo', 'Bo')), null, 'a name under three letters is not looked for');
});

test('in a copy, the line that names somebody is their own record\'s heading if there is one, else the first mention', () => {
  const re = nameTest(card('anna', 'Anna'));
  assert.equal(lineNaming('x\nAnna said so.\n\n## anna · Anna\n', re), 4);
  assert.equal(lineNaming('x\ny\nAnna said so.\n', re), 3);
  assert.equal(lineNaming('nobody\n', re), null);
});

const COPIES = [
  { rel: 'canon/book/b1/01.md', text: 'Old Salt is a bell the six hear.\n' },
  { rel: 'ledger/voices.md', text: '# V\nAnna wants it.\n' },
  { rel: 'ledger/cards.md', text: '# C\n\n## anna · Anna\nnames: Anna\n\n## salt · Old Salt\nnames: Old Salt\nis: Anna rings it.\n' },
  { rel: 'f1', text: 'the six\n' },
  { rel: 'f2', text: 'the six\n' },
];
const CARDS = [card('anna', 'Anna'), card('salt', 'Old Salt'), card('six', 'the six', 'The six'), card('bo', 'Bo Rook')];

test('the ripple: who is named where DEPTH.md changed, and every copy that names them, one line each', () => {
  const r = ripple({ before: DEPTH, after: DEPTH.replace('Old Salt rings.', 'Old Salt rings twice for Anna and the six.'), cards: CARDS, copies: COPIES });
  assert.equal(r.passages, 1, 'a reworded passage counts once');
  assert.deepEqual(r.sections, ['B1.C1.S1']);
  assert.deepEqual(r.people.map((p) => p.card.id), ['anna', 'salt'], 'Bo is not in what changed');
  assert.deepEqual(r.people[0].files, [{ rel: 'ledger/voices.md', line: 2 }, { rel: 'ledger/cards.md', line: 3 }]);
  assert.deepEqual(r.people[1].files, [{ rel: 'canon/book/b1/01.md', line: 1 }, { rel: 'ledger/cards.md', line: 6 }]);
  assert.deepEqual(r.everywhere.map((e) => [e.card.id, e.files.length]), [['six', 3]], 'named in half the copies or more: counted, not listed');
  assert.deepEqual(personLines(r.people[0]), ['Anna (anna), in 1 changed passage of B1.C1.S1:', '  ledger/voices.md:2', '  ledger/cards.md:3']);
  assert.deepEqual(personLines(r.people[0], { shown: 1 }), ['Anna (anna), in 1 changed passage of B1.C1.S1:', '  ledger/voices.md:2', '  ... and 1 more']);
  const summary = rippleSummary(r, 'its last commit');
  assert.match(summary, /^DEPTH\.md has changed since its last commit in 1 passage of 1 section \(B1\.C1\.S1\)\. 2 people and things named there have copies to look at \(D183\)\./);
  assert.match(summary, /so not listed: The six \(3 of 5\)\.$/);
  assert.equal(rippleSummary(ripple({ before: DEPTH, after: DEPTH, cards: CARDS, copies: COPIES }), 'HEAD'), 'DEPTH.md has not changed since HEAD.');
});

test('a passage taken out still tells the copies of the people it named', () => {
  const r = ripple({ before: DEPTH, after: DEPTH.replace('| Anna | a row |\n', ''), cards: CARDS, copies: COPIES });
  assert.deepEqual(r.people.map((p) => [p.card.id, p.passages, p.sections]), [['anna', 1, ['B1.C1']]]);
});

test('the copies: the Book\'s pages, her edits and the sheets first, then the ledger and the working files; a built file is left out', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ripple-copies-'));
  try {
    const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true }); fs.writeFileSync(path.join(tmp, rel), text); };
    for (const f of ['ledger/cards.md', 'ledger/voices.md', 'ledger/notes.md', 'ledger/decisions.md', 'scenes/a.md']) put(`plot/${f}`, 'x\n');
    put('repo/canon/book/e0/01.md', 'x\n');
    put('repo/data/book/e0.json', '{\n  "$comment": "Built by tools/book/build.mjs from canon/book; never edit by hand."\n}\n');
    put('repo/data/book/edits.json', '{ "entries": {} }\n');
    put('repo/data/npcs/anna.json', '{ "name": "Anna" }\n');
    const rels = readCopies(path.join(tmp, 'plot'), path.join(tmp, 'repo')).map((c) => c.rel);
    assert.deepEqual(rels, ['canon/book/e0/01.md', 'data/book/edits.json', 'data/npcs/anna.json', 'ledger/voices.md', 'ledger/cards.md', 'scenes/a.md']);
    assert.ok(!rels.includes('ledger/notes.md') && !rels.includes('ledger/decisions.md'), 'her notes and decisions are records, not copies');
    assert.deepEqual(readCopies(path.join(tmp, 'plot'), null).map((c) => c.rel), ['ledger/voices.md', 'ledger/cards.md', 'scenes/a.md'], 'without the repository, the folder\'s own');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

const EPISODES = `# Book One · Test

## Chapter 1

## Episode One · First

### Scene 1 · A

Anna rings the bell.

## Episode Two · Second

### Scene 1 · B

Bo listens.

## Chapter 2

Later.
`;

test('the reaction pass: its last pass is the highest R, and it is older than an episode it covers that changed since', () => {
  const voices = [{ id: 'R2', fields: {} }, { id: 'R10', fields: {} }, { id: 'V-a', fields: {} }, { id: 'R9', fields: {} }];
  assert.equal(lastPass(voices).id, 'R10', 'by number, not by spelling');
  assert.equal(lastPass([{ id: 'V-a', fields: {} }]), null);
  const pass = { id: 'R3', fields: { when: '25 Nov 2026', covers: 'B1.C1.E1, B1.C1.E2' } };
  const changed = changedIn(['B1.C1.E1', 'B1.C1.E2'], EPISODES, EPISODES.replace('Anna rings the bell.', 'Anna rings the bell twice.'));
  assert.deepEqual(changed, { sections: ['B1.C1.E1.S1'], episodes: ['B1.C1.E1'] });
  assert.equal(passWarning(pass, changed), "R3 (25 Nov 2026), the voices' last reaction pass, is older than 1 of the 2 episodes it covers: DEPTH.md has changed since in 1 section of B1.C1.E1. The pass runs again once an episode is written (PROTOCOL section 12).");
  const both = changedIn(['B1.C1.E1', 'B1.C1.E2'], EPISODES, EPISODES.replace('Anna rings the bell.', 'Anna rang.').replace('Bo listens.', 'Bo listened.'));
  assert.match(passWarning(pass, both), /is older than all 2 episodes it covers: DEPTH\.md has changed since in 2 sections of B1\.C1\.E1 and B1\.C1\.E2\./);
  const later = changedIn(['B1.C1.E1', 'B1.C1.E2'], EPISODES, EPISODES.replace('Later.', 'Later still.'));
  assert.deepEqual(later, { sections: [], episodes: [] }, 'a change outside the episodes it covers is not its business');
  assert.equal(passWarning(pass, later), null);
});

// The smallest folder the check reads (as plot.mjs selftest builds it), with a stamps file the check must ignore.
function folder() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ripple-check-'));
  const put = (rel, s) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), s); };
  const depth = (e0 = 'It is 4921.') => `# The long read\n\n# Part Two · The story\n\n## Episode 0 · Induction\n\n${e0}\n\n# Book One · Test\n\n## Chapter 1\n\nA bell called Old Salt rings.\n\n**The six reach level 2.**\n`;
  put('DEPTH.md', depth('It is 4921, and Anna is there.'));
  put('ledger/spine.md', '# S\n\n## E-a · First\nwhen: 4920 | 4920\nwhat: A thing happens in 4920.\ntold: E0\n\n## E-b · Second\nwhen: 4921 | 4921\nwhat: The story begins.\ntold: E0\n');
  put('ledger/secrets.md', '# S\n\n## S-a · A secret\ntruth: It is so.\ncover: It is not.\nholders: nobody\ntable: E0\nsix: B1.C1\nworld: never\nroads: E0\nrests: E-a\n');
  put('ledger/decisions.md', '# D\n\n## D01 · A decision\nsays: It is decided.\nfrom: C1\nin: E-a\nstatus: fixed\n');
  put('ledger/notes.md', '# N\n\n## C1 · A message\nwhen: today\nwhere: the conversation\nsummary: She said so.\nstatus: done\n');
  put('ledger/cards.md', '# C\n\n## old-salt · Old Salt\nkind: thing\nnames: Old Salt\nis: A bell.\n\n## anna · Anna\nkind: person\nnames: Anna\nborn: 4900\nages: 21@4921\nis: A person.\n');
  put('ledger/plan.md', '# P\n\n## story · Test\npremise: A.\nidea: B.\ntheme: C.\n\n## E0 · Episode 0 · Induction\nkind: episode\n\n## B1 · Book One · Test\nkind: book\n\n## B1.C1 · Chapter 1\nkind: chapter\nlevel-after: 2\n');
  put('ledger/corrections.md', '# X\n');
  put('ledger/golarion.md', '# G\n');
  put('ledger/voices.md', '# V\n\n## R1 · After a test\nwhen: today\ncovers: E0\nfound: Things.\n\n## V-a · A force\nspeaks: Anna\nwants: W.\nwould-rather-not: N.\nknows: K.\nnext: X.\nsee: S.\nchange: C.\nsway: Y.\nat: E0\nas-of: R1\n');
  put('ledger/lock.json', JSON.stringify({ decisions: {}, validated: {} }));
  put('ledger/stamps.json', JSON.stringify({ E0: { refs: { 'E-a': 'not-the-hash' }, on: 'today', how: 're-read' } }));
  return { dir, depth };
}

test('the check: a change since the last commit lists its copies, the reminder comes once, and the stamp is gone', () => {
  const { dir, depth } = folder();
  try {
    const history = { top: null, show: (rev) => (rev === 'HEAD' || rev === 'abc' ? depth() : null), added: (rel, id) => (id === 'R1' ? 'abc' : null) };
    const r = runChecks(dir, { history });
    const by = (code) => r.warnings.filter((w) => w.code === code).map((w) => w.msg);
    const ripples = by('ripple');
    assert.equal(ripples.length, 2, 'what changed, then one entry for Anna');
    assert.match(ripples[0], /^DEPTH\.md has changed since its last commit in 1 passage of 1 section \(E0\)\. 1 person or thing named there has copies/);
    assert.equal(ripples[1], 'Anna (anna), in 1 changed passage of E0:\n      ledger/voices.md:9\n      ledger/cards.md:8');
    assert.equal(by('reaction-pass').length, 1, 'one line, not one per section');
    assert.equal(by('reaction-pass')[0], "R1 (today), the voices' last reaction pass, is older than the episode it covers: DEPTH.md has changed since in 1 section of E0. The pass runs again once an episode is written (PROTOCOL section 12).");
    assert.deepEqual(r.warnings.filter((w) => w.code === 'stale' || w.code === 'unstamped'), [], 'the stamp is retired (D183)');
    assert.ok(!('stale' in r), 'the check no longer returns stale sections');
    const none = runChecks(dir, { history: { top: null, show: () => null, added: () => null } });
    assert.deepEqual(none.warnings.filter((w) => w.code === 'ripple' || w.code === 'reaction-pass'), [], 'without git, neither is given');
    const clean = runChecks(dir, { history: { top: null, show: () => depth('It is 4921, and Anna is there.'), added: () => 'abc' } });
    assert.deepEqual(clean.warnings.filter((w) => w.code === 'ripple' || w.code === 'reaction-pass'), [], 'nothing changed since: nothing to say');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a card\'s told: names the sections of DEPTH.md that tell its story, and the check holds it there (D183, change 1)', () => {
  const { dir } = folder();
  try {
    const cards = path.join(dir, 'ledger', 'cards.md');
    const none = { history: { top: null, show: () => null, added: () => null } };
    fs.writeFileSync(cards, fs.readFileSync(cards, 'utf8').replace('is: A person.', 'is: A person.\ntold: E0, B1.C1'));
    assert.deepEqual(runChecks(dir, none).errors.filter((e) => e.code === 'ref'), [], 'sections that exist pass');
    fs.writeFileSync(cards, fs.readFileSync(cards, 'utf8').replace('told: E0, B1.C1', 'told: E0, B9.C99'));
    assert.deepEqual(runChecks(dir, none).errors.filter((e) => e.code === 'ref').map((e) => e.msg), ['anna: "told" names B9.C99, which is not a section of DEPTH.md']);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('the real cards: every one says who or what it is in a line, and points at where DEPTH.md tells it', () => {
  const cards = loadLedger(ROOT).byFile.cards;
  assert.ok(cards.length > 150);
  for (const c of cards) {
    assert.ok(c.fields.told, `${c.id} has a told: line`);
    assert.ok(c.fields.is.split(/\s+/).length <= 30, `${c.id}'s is: line is short (${c.fields.is.split(/\s+/).length} words): the story is in DEPTH.md`);
  }
});

test('the real voices keep what DEPTH.md cannot hold: each knows and does next, and none carries its words (D183, change 1)', () => {
  const voices = loadLedger(ROOT).byFile.voices.filter((v) => v.id.startsWith('V-'));
  assert.ok(voices.length > 40);
  for (const v of voices) {
    assert.ok(v.fields.knows && v.fields.next, `${v.id} keeps what it knows and what it does next`);
    assert.equal(v.fields.says, undefined, `${v.id}: what it says is in DEPTH.md, in The world answers or its scene`);
  }
});

test('the forms ask for what they are for: no Cannot happen, no never:, no Knows that says Never (D183, change 4)', () => {
  const depth = fs.readFileSync(path.join(ROOT, 'DEPTH.md'), 'utf8');
  assert.deepEqual(oldFormLines(depth), [], 'a card keeps back what it must, as Kept back, and nothing says Cannot happen');
  assert.ok((depth.match(/\*\*Kept back\.\*\*/g) || []).length > 40, 'the cards that guard a secret or a closed road say so, as Kept back');
  const voices = loadLedger(ROOT).byFile.voices.filter((v) => v.id.startsWith('V-'));
  for (const v of voices) assert.equal(v.fields.never, undefined, `${v.id}: a habit is would-rather-not:`);
  assert.ok(voices.filter((v) => v.fields['would-rather-not']).length > 30);
  const { errors } = runChecks(ROOT);
  assert.deepEqual(errors.filter((e) => e.code === 'renamed').map((e) => e.msg), []);
});

test('the old form is found in any words, as a field or in a sentence, but not inside her quotations (D183, change 4)', () => {
  assert.deepEqual(oldFormLines('- **Levers.** A.\n- **Cannot happen.** Nobody opens a crate.'), [{ line: 2 }]);
  // the kind of sentence that slipped past the first test: prose that explains the old guard
  assert.deepEqual(oldFormLines('Every scene ends with a card of three lines:\nlevers, landings and what cannot\nhappen.'), [{ line: 2 }]);
  assert.deepEqual(oldFormLines('A guard that says what Cannot Happen.'), [{ line: 1 }]);
  assert.deepEqual(oldFormLines('She wrote: "nothing else cannot happen here", and meant it.'), []);
  assert.deepEqual(oldFormLines('> I said cannot happen once.'), []);
  assert.deepEqual(oldFormLines('- **Kept back.** Who Croglang is: not here (S-croglang).'), []);
});

test('each in-depth description kept in a working file points to its scene in DEPTH.md (D183, change 1, step D)', () => {
  const dir = path.join(ROOT, 'scenes');
  let seen = 0;
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.md'))) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n');
    const at = text.indexOf('### The in-depth description');
    if (at < 0) continue;
    seen += 1;
    const next = text.indexOf('\n### ', at + 1);
    const body = text.slice(at, next < 0 ? undefined : next).replace(/\s+/g, ' ');
    assert.match(body, /\*\*[^*\n]+:\*\* in `DEPTH\.md`, /, `${f}: the description says where its scene is in DEPTH.md`);
    assert.match(body, /only what `DEPTH\.md` does not hold/, `${f}: the description keeps only what DEPTH.md does not hold`);
  }
  assert.ok(seen >= 5, 'the five live scenes each keep a description');
});

const run = (...args) => spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' });

test('the stamp command is retired, and says what to use instead', () => {
  const out = run('tools/plot.mjs', 'stamp', 'B1.C2', '--how', 're-read');
  assert.equal(out.status, 1);
  assert.match(out.stdout, /retired on 25 November \(D183\).*ripple/s);
  assert.ok(!fs.existsSync(path.join(ROOT, 'ledger', 'stamps.json')), 'ledger/stamps.json is in the archive');
});

test('the table of facts and the run log are in the archive, and the arrow reads neither (D183, change 1)', () => {
  for (const f of ['facts.md', 'RUN-LOG.md']) {
    assert.ok(!fs.existsSync(path.join(ROOT, 'ledger', f)), `ledger/${f} is retired`);
    assert.ok(fs.existsSync(path.join(ROOT, 'archive', 'retired-2026-11-25', f)), `archive/retired-2026-11-25/${f} keeps it as it was`);
  }
  assert.ok(!LEDGER_COPIES.some((f) => /facts|RUN-LOG/.test(f)), 'no retired file is listed as a copy');
});

test('the real folder: the check says what a pass proves, and the ripple command reads git', () => {
  const check = run('tools/plot.mjs', 'check');
  assert.match(check.stdout, /\n(PASSED \(form only: dates, names, references, locks and seals agree; it does not read the story\)|FAILED): \d+ errors, \d+ warnings\n/);
  assert.doesNotMatch(check.stdout, /warning · (stale|unstamped)/);
  // with the arrow's marker (D187), plain ripple reads from it; --since HEAD reads from the last commit, as before
  const rip = run('tools/plot.mjs', 'ripple');
  assert.equal(rip.status, 0, rip.stderr);
  const marked = fs.existsSync(path.join(ROOT, 'ledger', 'arrow.json'));
  assert.match(rip.stdout, marked ? /^DEPTH\.md has (not )?changed since the marker \([0-9a-f]{8}, set [\d-]+\)/ : /^DEPTH\.md has (not )?changed since its last commit/);
  const head = run('tools/plot.mjs', 'ripple', '--since', 'HEAD');
  assert.equal(head.status, 0, head.stderr);
  assert.match(head.stdout, /^DEPTH\.md has (not )?changed since its last commit/);
});

test('git is read across the folder\'s move (D189): an old edition, when a record was written, and what changed since', () => {
  assert.deepEqual(FORMER_HOMES, ['reviews/plot-2.0']);
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'ripple-move-'));
  const git = (...args) => {
    const r = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'core.autocrlf=false', ...args], { cwd: repo, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  const put = (rel, s) => { fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true }); fs.writeFileSync(path.join(repo, rel), s); };
  git('init', '-q');
  put('reviews/plot-2.0/DEPTH.md', '# The story\n\nThe first edition.\n');
  put('reviews/plot-2.0/ledger/voices.md', '# V\n\n## R1 · A pass\nwhen: today\n');
  put('reviews/plot-2.0/ledger/plan.md', '# P\n\nA plan.\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'first');
  const first = git('rev-parse', 'HEAD');
  // the move, staged as git mv leaves it, and then committed; one file edited after
  git('mv', 'reviews/plot-2.0', 'story');
  const root = path.join(repo, 'story');
  for (const stage of ['staged', 'committed']) {
    if (stage === 'committed') git('commit', '-q', '-m', 'the move');
    const h = gitHistory(root);
    assert.equal(h.show(first, 'DEPTH.md'), '# The story\n\nThe first edition.\n', `${stage}: an old edition, found at the old path`);
    assert.equal(h.added('ledger/voices.md', 'R1'), first, `${stage}: the record was written in the first commit, not by the move`);
    assert.deepEqual(h.changed(first), [], `${stage}: a file that only moved is not changed`);
  }
  put('story/ledger/plan.md', '# P\n\nA plan, edited.\n');
  assert.deepEqual(gitHistory(root).changed(first), ['story/ledger/plan.md'], 'a file moved and edited is changed, under its new path');
  assert.equal(gitHistory(root).show('HEAD', 'DEPTH.md'), '# The story\n\nThe first edition.\n', 'and a commit after the move is read where the file is now');
});
