// node --test story/tools/profiles.test.mjs
// The profiles in DEPTH.md (D188, from C125): the three blocks the tools write from the ledger, a secret told whole
// once, the check's view of a stale block, and the tools that must not read a built block as the story's own words.
// Several were bugs found on the first real run, and are kept here so that they stay found.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLedger, read } from './lib.mjs';
import { refreshProfiles, profileBlocks, secretOwners, profileTests, withoutBuilt, isComment, OPEN, CLOSE, MARKER } from './profiles.mjs';
import { passages } from './ripple.mjs';
import { nameTest } from './ripple.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const empty = (marker) => [marker, '', OPEN('names'), CLOSE, '', OPEN('life'), CLOSE, '', OPEN('kept'), CLOSE, '', '**Who she is.** Written here.', '', OPEN('told'), CLOSE].join('\n');

// A small folder: a Part One with a numbered section and The people, a story, and a ledger that names its people.
function folder() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'profiles-test-'));
  const put = (rel, s) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), s); };
  put('ledger/cards.md', '# C\n\n## anna · Anna\nkind: person\nnames: Anna\nis: A person.\ntold: E0, P1.1\n\n'
    + '## bob · Bob\nkind: person\nnames: Bob\nis: Another.\ntold: E0\n');
  put('ledger/spine.md', '# S\n\n## E-a · Anna is born\nwhen: 4900 | 4900\nwhat: Anna is born\ntold: P1.1\n\n'
    + '## E-b · The pair meet\nwhen: 4910 | 4910\nwhat: The pair meet on the quay\ntold: P1.1\n\n'
    + '## E-c · Bob goes\nwhen: 4911 | spring 4911\nwhat: Bob goes away, and is gone a long time\nline: Bob goes away for good.\ntold: P1.1\n');
  put('ledger/secrets.md', '# S\n\n## S-heir · Anna is the heir, and Bob knows\ntruth: Anna is the heir\nholders: Bob\ntable: E0\nsix: E0\nworld: never\n\n'
    + '## S-shared · A shared thing\ntruth: It is shared.\nholders: Anna · Bob\ntable: E0\nsix: E0\nworld: E0\n\n'
    + '## S-pair · What the pair know\ntruth: The pair know it.\nholders: the pair\ntable: E0\nsix: never\nworld: never\n');
  const depth = (people) => `# The long read\n\n# Part One · The history\n\n## 1. The first age · 4900\n\nAnna is born in 4900.\n\n## The people\n\n${people}\n\n# Part Two · The story\n\n## Episode 0 · Induction\n\nIt is 4921.\n`;
  const both = `### Anna\n\n${empty('<!-- profile anna · she -->')}\n\n### Bob\n\n${empty('<!-- profile bob · he · also: the pair -->')}`;
  put('DEPTH.md', depth(both));
  return { dir, put, depth, both, L: () => loadLedger(dir), text: () => read(dir, 'DEPTH.md') };
}
const block = (text, heading, kind) => {
  const lines = text.split('\n');
  const at = lines.indexOf(`### ${heading}`);
  const a = lines.findIndex((l, i) => i > at && l.startsWith(`<!-- built: ${kind}`));
  const b = lines.findIndex((l, i) => i > a && l === CLOSE);
  return lines.slice(a + 1, b).join('\n');
};

test('every block is written from the ledger, and a second run finds nothing to write', () => {
  const f = folder();
  const first = refreshProfiles(f.text(), f.L());
  assert.deepEqual(first.problems, []);
  assert.deepEqual(first.stale, ['anna', 'bob']);
  assert.deepEqual(first.profiles.map((p) => [p.id, p.section]), [['anna', 'P1/anna'], ['bob', 'P1/bob']]);
  const again = refreshProfiles(first.text, f.L());
  assert.deepEqual(again.stale, []);
  assert.equal(again.text, first.text);
});

test('a block that grows never pushes the next out of its profile, nor a later profile into the wrong section (a bug of the first run)', () => {
  const f = folder();
  const r = refreshProfiles(f.text(), f.L());
  // every block of both found and filled, though each grew from two lines to many
  for (const heading of ['Anna', 'Bob']) for (const kind of ['life', 'kept', 'told']) assert.notEqual(block(r.text, heading, kind).trim(), '', `${heading}'s ${kind}`);
  // the written part stays where it was, between the secrets and where the story tells them
  const anna = r.text.slice(r.text.indexOf('### Anna'), r.text.indexOf('### Bob'));
  assert.ok(anna.indexOf('**Who she is.** Written here.') > anna.indexOf('<!-- built: kept') && anna.indexOf('**Who she is.**') < anna.indexOf('<!-- built: told'));
});

test('the life: the spine\'s events that name them, by their names or their marker\'s also: words, dated, each a sentence', () => {
  const f = folder();
  const r = refreshProfiles(f.text(), f.L());
  assert.equal(block(r.text, 'Anna', 'life'), '**Her life, in dates.** From the spine, as it stands.\n\n- **4900** · Anna is born.\n');
  const bob = block(r.text, 'Bob', 'life');
  assert.match(bob, /^\*\*His life, in dates\.\*\*/);
  assert.match(bob, /- \*\*4910\*\* · The pair meet on the quay\./, 'found by "the pair", the marker\'s also: words');
  assert.match(bob, /- \*\*spring 4911\*\* · Bob goes away for good\./, 'the line, where an event has one, and the words a person reads for its date');
});

test('a secret is told whole once, in the profile of the person its title names first; the others point there', () => {
  const f = folder();
  const r = refreshProfiles(f.text(), f.L());
  const anna = block(r.text, 'Anna', 'kept');
  const bob = block(r.text, 'Bob', 'kept');
  assert.match(anna, /\*\*Anna is the heir, and Bob knows\*\* \(S-heir\)\. Anna is the heir\./, 'told whole where the title names her first, with its full stop');
  assert.match(bob, /\*\*Anna is the heir, and Bob knows\*\* \(S-heir\)\. Told whole in the profile of Anna\./);
  assert.doesNotMatch(bob, /S-heir\)\. Anna is the heir/);
  // a secret of a group (the marker's also: words) is nobody's alone: listed by its title, told whole by no one
  assert.match(bob, /\*\*What the pair know\*\* \(S-pair\)\. \*The table learns it:\*/);
  assert.doesNotMatch(r.text, /The pair know it/);
});

test('when the table, the six and the world learn it is said once where they agree', () => {
  const f = folder();
  const r = refreshProfiles(f.text(), f.L());
  const anna = block(r.text, 'Anna', 'kept').replace(/\n {2}/g, ' ');
  assert.match(anna, /\(S-shared\)\. \*The table, the six and the world learn it:\* Episode 0\./);
  assert.match(anna, /\(S-heir\)\. Anna is the heir\. \*The table and the six learn it:\* Episode 0\. \*The world:\* never\./);
  const bob = block(r.text, 'Bob', 'kept').replace(/\n {2}/g, ' ');
  assert.match(bob, /\(S-pair\)\. \*The table learns it:\* Episode 0\. \*The six and the world:\* never\./);
});

test('where the story tells them: the card\'s told:, in the order of DEPTH.md, without the profile itself', () => {
  const f = folder();
  f.put('ledger/cards.md', read(f.dir, 'ledger/cards.md').replace('told: E0, P1.1', 'told: E0, P1.1, P1/anna'));
  const r = refreshProfiles(f.text(), f.L());
  assert.equal(block(r.text, 'Anna', 'told'), '**Where the story tells it.**\n\n- 1. The first age · 4900 (Part One)\n- Episode 0\n');
});

test('a change in the ledger leaves the profile stale until it is written fresh', () => {
  const f = folder();
  const fresh = refreshProfiles(f.text(), f.L()).text;
  f.put('DEPTH.md', fresh);
  f.put('ledger/spine.md', `${read(f.dir, 'ledger/spine.md')}\n## E-d · Anna sails\nwhen: 4920 | 4920\nwhat: Anna sails\ntold: P1.1\n`);
  const r = refreshProfiles(f.text(), f.L());
  assert.deepEqual(r.stale, ['anna']);
  assert.match(block(r.text, 'Anna', 'life'), /- \*\*4920\*\* · Anna sails\./);
});

test('what cannot be built is a problem, by line: a card the ledger does not have, a block that is missing, a second profile', () => {
  const f = folder();
  f.put('DEPTH.md', f.depth(`### Anna\n\n${empty('<!-- profile anna · she -->')}\n\n### Nobody\n\n${empty('<!-- profile nobody · he -->')}\n\n### Bob\n\n<!-- profile bob · he -->\n\n${OPEN('life')}\n${CLOSE}\n\n### Anna again\n\n${empty('<!-- profile anna · she -->')}`));
  const { problems } = refreshProfiles(f.text(), f.L());
  assert.equal(problems.length, 5);
  assert.match(problems[0], /the profile names the card `nobody`, which ledger\/cards\.md does not have/);
  assert.match(problems[1], /the profile of bob has no built names block/);
  assert.match(problems[2], /the profile of bob has no built kept block/);
  assert.match(problems[3], /the profile of bob has no built told block/);
  assert.match(problems[4], /a second profile of anna; the first is at line \d+/);
});

test('the marker names the card and the word for them; secretOwners goes by a title\'s first name', () => {
  assert.deepEqual(MARKER.exec('<!-- profile hyuck · he -->').slice(1, 4), ['hyuck', 'he', undefined]);
  assert.deepEqual(MARKER.exec('<!-- profile founders · they · also: the four -->').slice(1, 4), ['founders', 'they', 'the four']);
  assert.equal(MARKER.exec('<!-- profile hyuck · him -->'), null);
  const card = (id, names) => ({ id, title: id, fields: { names } });
  const people = [{ id: 'bob', title: 'Bob', tests: [nameTest(card('bob', 'Bob'))] }, { id: 'anna', title: 'Anna', tests: [nameTest(card('anna', 'Anna'))] }];
  const owners = secretOwners([{ id: 'S-1', title: 'Anna is Bob\'s spy' }, { id: 'S-2', title: 'Whose broom' }], people);
  assert.equal(owners.get('S-1').id, 'anna');
  assert.equal(owners.has('S-2'), false);
  assert.equal(profileTests(card('anna', 'Anna'), ['the pair']).length, 2);
});

test('a built block is not the story\'s own words: blanked line for line, and left out of the arrow\'s passages', () => {
  const text = `# Part One · The history\n\n## The people\n\n### Anna\n\n<!-- profile anna · she -->\n\n${OPEN('life')}\n- **4900** · Anna is born.\n${CLOSE}\n\n**Who she is.** A person.\n`;
  const blank = withoutBuilt(text);
  assert.equal(blank.split('\n').length, text.split('\n').length);
  assert.doesNotMatch(blank, /4900|built/);
  assert.match(blank, /\*\*Who she is\.\*\* A person\./);
  // the arrow compares passages: the written part is one, the built block and the marker are not (a bug of the first
  // run: every name in every built block came up as changed, 560 passages where 100 had)
  assert.deepEqual(passages(text).map((p) => p.text), ['# Part One · The history', '## The people', '### Anna', '**Who she is.** A person.']);
  assert.ok(isComment('<!-- profile anna · she -->') && isComment('  <!-- /built -->  ') && !isComment('Text <!-- and a note -->'));
});

test('profileBlocks on its own, without the owners, tells whole a secret whose title names them', () => {
  const f = folder();
  const L = f.L();
  const b = profileBlocks({ card: L.byFile.cards.find((c) => c.id === 'anna'), pronoun: 'she', L, sections: [], selfId: null });
  assert.match(b.kept.join(' '), /\(S-heir\)\. Anna is the heir\./);
  assert.equal(b.life[0], '**Her life, in dates.** From the spine, as it stands.');
});

test('the real DEPTH.md: every profile is as the ledger stands, and every block can be built', () => {
  const r = refreshProfiles(read(ROOT, 'DEPTH.md'), loadLedger(ROOT));
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.stale, [], 'write them fresh: node tools/plot.mjs profiles');
  assert.ok(r.profiles.length >= 25, `${r.profiles.length} profiles`);
  for (const id of ['baldwin', 'evangeline', 'founders', 'hyuck', 'rupiah', 'shucks', 'anabala']) assert.ok(r.profiles.some((p) => p.id === id), `the six she named: ${id}`);
});

test('Also known as (C128): every other name and description the card gives, so that a search for any lands on the profile', () => {
  const f = folder();
  f.put('ledger/cards.md', read(f.dir, 'ledger/cards.md').replace('names: Bob', 'names: Bob | Robert | the ferryman'));
  const r = refreshProfiles(f.text(), f.L());
  assert.equal(block(r.text, 'Bob', 'names'), '**Also known as.** Robert and the ferryman.\n', 'not the name the heading gives');
  assert.equal(block(r.text, 'Anna', 'names'), '**Also known as.** No other name in the ledger.\n');
  f.put('ledger/cards.md', read(f.dir, 'ledger/cards.md').replace('names: Anna', 'names: Anna | the heir'));
  const s = refreshProfiles(f.text(), f.L());
  assert.equal(block(s.text, 'Anna', 'names'), '**Also known as.** The heir.\n', 'a list that opens with "the" opens with a capital');
});
