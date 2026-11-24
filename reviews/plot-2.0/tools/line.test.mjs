// node --test reviews/plot-2.0/tools/line.test.mjs
// The line's own check (TEAM.md, 24 November 2026): each scene's working file agrees with its seal, records every
// stage it calls done, keeps its stages in order, and only one scene is worked at a time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, SECTION_OF, readScene, currentStage, lineFindings, playOrder, loadLine, workingFile } from './line.mjs';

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

test('the real line: every working file agrees with its seal, and every sealed scene has its record', () => {
  const { scenes, validated } = loadLine();
  assert.ok(scenes.length >= 6, 'the scenes folder holds the line\'s working files');
  assert.deepEqual(lineFindings(scenes, validated), []);
  const sealedScenes = Object.keys(validated).filter((id) => /^(E0|B\d+\.C\d+\.E\d+)/.test(id));
  for (const id of sealedScenes) assert.ok(scenes.some((s) => s.id === id), `${id} is sealed, so its working file is kept`);
});
