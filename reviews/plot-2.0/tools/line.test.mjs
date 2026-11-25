// node --test reviews/plot-2.0/tools/line.test.mjs
// The line's own check (TEAM.md, 24 November 2026): each scene's working file agrees with its seal, records every
// stage it calls done, keeps its stages in order, and only one scene is worked at a time.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  STAGES, SECTION_OF, readScene, currentStage, lineFindings, playOrder, loadLine, lineReport, workingFile, tableProblem,
} from './line.mjs';

// A working file, with its stages' states and the sections that hold a record.
const scene = (id, states, written = []) => {
  const rows = STAGES.map(([stage, owner], i) => `| ${stage} | ${owner} | ${states[i] ?? 'waiting'} |`);
  const sections = ['Narrative pass', 'Mechanics pass', 'What it needs in Foundry', 'Built', 'Proved', 'Live']
    .flatMap((h) => [`## ${h}`, '', '*(placeholder)*', ...(written.includes(h) ? ['', 'What was done.'] : []), '']);
  return readScene([`# ${id} · Scene · Title`, '', '## Where it stands', '', '| Stage | Owner | State |', '| --- | --- | --- |',
    ...rows, '', ...sections].join('\n'));
};
const ALL = ['Narrative pass', 'Mechanics pass', 'What it needs in Foundry', 'Built', 'Proved', 'Live'];
const DONE = Array(8).fill('done, 23 November');

test('a working file is read: its id, its eight stages, which are done or held, and which sections hold a record', () => {
  const s = scene('B1.C1.E1.S3', ['done, 23 November', 'done', 'held until Scene 2 is live'], ['Narrative pass']);
  assert.equal(s.id, 'B1.C1.E1.S3');
  assert.equal(s.rows.length, 8);
  assert.deepEqual(s.rows.map((r) => r.done), [true, true, false, false, false, false, false, false]);
  assert.equal(currentStage(s).n, 2);
  assert.equal(currentStage(s).held, true);
  assert.equal(s.filled['Narrative pass'], true);
  assert.equal(s.filled['Mechanics pass'], false, 'the line in brackets under a heading is not a record');
  assert.equal(currentStage(scene('E0', DONE, ALL)), null);
});

test('the seal: a sealed scene shows stage 7 done, and a scene showing stage 7 done is sealed', () => {
  // The fault found on 24 November: four stamped scenes whose tables still said "waiting".
  const stale = scene('B1.C1.E1.S1', ['done', 'done', 'done', 'done'], ALL);
  assert.deepEqual(lineFindings([stale], { 'B1.C1.E1.S1': { note: 'C67' } }).map((f) => f.rule), ['seal']);
  assert.deepEqual(lineFindings([scene('B1.C1.E1.S1', DONE, ALL)], {}).map((f) => f.rule), ['seal']);
  assert.deepEqual(lineFindings([scene('B1.C1.E1.S1', DONE, ALL)], { 'B1.C1.E1.S1': {} }), []);
});

test('the record: a stage called done has its section written', () => {
  // The fault found on 24 November: E0 and the cold open called stage 4 done with nothing under "What it needs".
  const f = lineFindings([scene('E0', DONE, ['Narrative pass', 'Mechanics pass', 'Proved', 'Live'])], { E0: {} });
  assert.deepEqual(f.map((x) => x.text.match(/"([^"]+)" is empty/)[1]), ['What it needs in Foundry', 'Built']);
});

test('the order: no stage is done while one before it is not', () => {
  const f = lineFindings([scene('B1.C1.E1.S5', ['done', 'done', 'waiting', 'done'], ALL)]);
  assert.deepEqual(f.map((x) => x.rule), ['order']);
});

test('one scene at a time: two scenes worked at once are found, and a held one is not counted', () => {
  const s3 = scene('B1.C1.E1.S3', ['done', 'done', 'next'], ['Narrative pass']);
  const s4 = scene('B1.C1.E1.S4', ['done', 'done', 'next'], ['Narrative pass']);
  assert.deepEqual(lineFindings([s3, s4]).map((x) => x.rule), ['one']);
  const held = scene('B1.C1.E1.S4', ['done', 'done', 'held until Scene 3 is live'], ['Narrative pass']);
  assert.deepEqual(lineFindings([s3, held]), []);
  const unopened = scene('B1.C1.E1.S5', ['waiting']);
  assert.deepEqual(lineFindings([s3, unopened]), [], 'a scene not yet opened is not being worked');
});

test('a new working file has the checklist at its head, stage 0 done and stage 1 next, and passes the check', () => {
  const s = readScene(workingFile('B1.C1.E1.S5', 'Scene 5 · First Period', '24 November'));
  assert.equal(s.id, 'B1.C1.E1.S5');
  assert.equal(s.title, 'Scene 5 · First Period');
  assert.deepEqual(s.rows.map((r) => r.state.split(',')[0]), ['done', 'next', 'waiting', 'waiting', 'waiting', 'waiting', 'waiting', 'waiting']);
  assert.match(s.rows[4].owner, /Audio Technician/, 'sound is part of stage 4 (TEAM.md, 24 November)');
  assert.deepEqual(Object.values(SECTION_OF).filter((h) => s.filled[h]), [], 'no stage is recorded yet');
  assert.deepEqual(lineFindings([s]), []);
});

test('scenes sort in play order: the Induction, each cold open, then its scenes by number', () => {
  const ids = ['B1.C1.E2.S1', 'B1.C1.E1.S10', 'B1.C1.E1.S2', 'B1.C1.E1/cold-open-first-light', 'E0'];
  const order = (a, b) => {
    const x = playOrder(a), y = playOrder(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) return (x[i] ?? -1) < (y[i] ?? -1) ? -1 : 1;
    return 0;
  };
  assert.deepEqual([...ids].sort(order), ['E0', 'B1.C1.E1/cold-open-first-light', 'B1.C1.E1.S2', 'B1.C1.E1.S10', 'B1.C1.E2.S1']);
});

test('a file the line cannot read fails the check and is named; only a file marked Not on the line is set aside', () => {
  // The fault found on 25 November (D183): a table that was not exactly eight rows set its file aside in silence, and
  // the line reported a pass without having read it.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'line-read-'));
  try {
    const put = (f, text) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), text); };
    put('ledger/lock.json', JSON.stringify({ decisions: {}, validated: {} }));
    const good = workingFile('B1.C1.E1.S5', 'Scene 5 · First Period', '24 November');
    put('scenes/B1.C1.E1.S5.md', good);
    const nine = good.replace('| 7. Live | Boss | waiting |', '| 7. Live | Boss | waiting |\n| 7. Live | Boss | waiting |');
    put('scenes/B1.C1.E1.S6.md', nine.replace('B1.C1.E1.S5', 'B1.C1.E1.S6'));
    put('scenes/no-table.md', '# B1.C1.E1.S7 · Scene 7 · A file with no table\n\nSome notes.\n');
    put('scenes/kamo-ya.md', '# Kamo-ya\n\n**Not on the line.** A record of how the errand was made.\n\nNotes.\n');
    // A numbered table in another section is not the stage table, and does not spoil it.
    put('scenes/B1.C1.E1.S8.md', `${good.replace('B1.C1.E1.S5', 'B1.C1.E1.S8')}\n## Findings\n\n| No. | Finding |\n| --- | --- |\n| 1. One | a |\n| 2. Two | b |\n`);
    const { scenes, aside, unread } = loadLine(root);
    assert.deepEqual(scenes.map((s) => s.id), ['B1.C1.E1.S5', 'B1.C1.E1.S8']);
    assert.deepEqual(aside.map((s) => s.file), ['kamo-ya.md']);
    assert.deepEqual(unread.map((u) => u.file), ['B1.C1.E1.S6.md', 'no-table.md']);
    const { findings } = lineReport(root);
    const read = findings.filter((f) => f.rule === 'read');
    assert.equal(read.length, 2, 'each file the line cannot read is a finding, so the check fails');
    assert.equal(read[0].id, 'scenes/B1.C1.E1.S6.md');
    assert.match(read[0].text, /has 9 stage rows .*\(0, 1, 2, 3, 4, 5, 6, 7, 7\), not the eight stages 0 to 7 in order/);
    assert.match(read[1].text, /^has no "## Where it stands" table/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('a stage table out of order, or missing a stage, cannot be read', () => {
  const table = (ns) => ({ table: true, rows: ns.map((n) => ({ n })) });
  assert.equal(tableProblem(table([0, 1, 2, 3, 4, 5, 6, 7])), null);
  assert.match(tableProblem(table([0, 1, 2, 4, 3, 5, 6, 7])), /^has 8 stage rows/);
  assert.match(tableProblem(table([0, 1, 2, 3, 4, 5, 6])), /^has 7 stage rows/);
  assert.match(tableProblem({ table: false, rows: [] }), /no "## Where it stands" table/);
});

test('the real line: every working file is read, agrees with its seal, and every sealed scene has its record', () => {
  const { scenes, validated, unread } = loadLine();
  assert.ok(scenes.length >= 6, 'the scenes folder holds the line\'s working files');
  assert.deepEqual(unread, [], 'every working file in scenes/ can be read by the line');
  assert.deepEqual(lineFindings(scenes, validated), []);
  const sealedScenes = Object.keys(validated).filter((id) => /^(E0|B\d+\.C\d+\.E\d+)/.test(id));
  for (const id of sealedScenes) assert.ok(scenes.some((s) => s.id === id), `${id} is sealed, so its working file is kept`);
});
