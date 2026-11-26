// The 2.0 siting rule (places-check.mjs): a scene sited on the live map stands at a place the plot has checked for it.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sitingChecks, sectionOfEntry, cites, mapIdOf } from './places-check.mjs';
import { ROOT } from './lib.mjs';

const record = (id, title, { meant, map, status }) => [`## ${id} · ${title}`, `meant: ${meant}`, 'stands: building 0000000000000000', ...(map ? [`map: ${map}`] : []), 'checked: 2026-11-26 · a test', `status: ${status}`, ''].join('\n');

/** A repository in miniature: story/ledger/places.md, data/locations and data/campaign/scene-set.json. Returns the plot's folder. */
function repo({ records, locations, scenes }) {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), 'plot-siting-'));
  fs.mkdirSync(path.join(top, 'story', 'ledger'), { recursive: true });
  fs.mkdirSync(path.join(top, 'data', 'locations'), { recursive: true });
  fs.mkdirSync(path.join(top, 'data', 'campaign'), { recursive: true });
  fs.writeFileSync(path.join(top, 'story', 'ledger', 'places.md'), ['# Places', '', ...records].join('\n'));
  for (const id of locations) fs.writeFileSync(path.join(top, 'data', 'locations', `${id}.json`), '{}\n');
  fs.writeFileSync(path.join(top, 'data', 'campaign', 'scene-set.json'), JSON.stringify({ scenes }));
  return path.join(top, 'story');
}
const done = (root) => fs.rmSync(path.resolve(root, '..'), { recursive: true, force: true });

const RECORDS = [
  record('at-ferry-terminal', 'The ferry terminal', { meant: 'Where the ferry comes in (B1.C1.E1.S2, B1.C1.E1.S11).', map: 'the-ferry-terminal (The ferry terminal), the live map\'s place there', status: 'valid' }),
  record('at-city-station', 'The city station', { meant: 'Where the train comes in (B1.C1.E1.S21).', map: 'the-city-station (The city station)', status: 'valid' }),
  record('at-old-pier', 'The old pier', { meant: 'A pier (B1.C1.E1.S2).', map: 'the-old-pier (The old pier)', status: 'to check' }),
  record('at-lobby', 'The lobby', { meant: 'Before the game (B1.C1.E1.S2).', map: null, status: 'off the map' }),
];
const LOCATIONS = ['the-ferry-terminal', 'the-city-station', 'the-old-pier', 'the-unchecked-yard'];

test('an entry belongs to the section its id begins with, and a citation is the whole section, never a longer one', () => {
  assert.equal(sectionOfEntry('b1c1e1s2-ferry'), 'B1.C1.E1.S2');
  assert.equal(sectionOfEntry('b2c10e3s14'), 'B2.C10.E3.S14');
  assert.equal(sectionOfEntry('haunt-the-paper-lantern'), null, 'an entry of no 2.0 scene');
  assert.equal(sectionOfEntry('b1c1e1s2x'), null);
  assert.ok(cites('(B1.C1.E1.S2, B1.C1.E1.S11)', 'B1.C1.E1.S2'));
  assert.ok(!cites('(B1.C1.E1.S21)', 'B1.C1.E1.S2'), 'S21 is not S2');
  assert.ok(!cites('(B11.C1.E1.S2)', 'B1.C1.E1.S2'), 'B11 is not B1');
  assert.equal(mapIdOf({ fields: { map: 'the-ferry-terminal (The ferry terminal), the live map\'s place there' } }), 'the-ferry-terminal');
  assert.equal(mapIdOf({ fields: {} }), null);
});

test('a scene sited at an adopted place whose record cites it and is valid passes', () => {
  const root = repo({ records: RECORDS, locations: LOCATIONS, scenes: [{ id: 'b1c1e1s2-ferry', locationRef: 'the-ferry-terminal' }] });
  try { assert.deepEqual(sitingChecks(root), { errors: [], warnings: [] }); } finally { done(root); }
});

test('a scene sited at a place that is not valid fails, and says the status', () => {
  const root = repo({ records: RECORDS, locations: LOCATIONS, scenes: [{ id: 'b1c1e1s2-pier', locationRef: 'the-old-pier' }] });
  try {
    const { errors } = sitingChecks(root);
    assert.equal(errors.length, 1);
    assert.equal(errors[0].code, 'siting');
    assert.match(errors[0].msg, /b1c1e1s2-pier \(B1\.C1\.E1\.S2\) is sited at the-old-pier, but at-old-pier is "to check", not valid or off the map/);
  } finally { done(root); }
});

test('a scene sited at a place checked for another scene fails: S21 does not stand for S2', () => {
  const root = repo({ records: RECORDS, locations: LOCATIONS, scenes: [{ id: 'b1c1e1s2-train', locationRef: 'the-city-station' }] });
  try { assert.match(sitingChecks(root).errors[0].msg, /at-city-station does not cite B1\.C1\.E1\.S2/); } finally { done(root); }
});

test('a scene sited at a place with no record fails, and one sited at a place the live map does not have fails', () => {
  const root = repo({ records: RECORDS, locations: LOCATIONS, scenes: [
    { id: 'b1c1e1s2-yard', locationRef: 'the-unchecked-yard' },
    { id: 'b1c1e1s2-nowhere', locationRef: 'nowhere-at-all' },
  ] });
  try {
    const { errors } = sitingChecks(root);
    assert.equal(errors.length, 2);
    assert.match(errors[0].msg, /the-unchecked-yard, but no record of ledger\/places\.md names the-unchecked-yard on its map: line/);
    assert.match(errors[1].msg, /nowhere-at-all, which the live map does not have/);
  } finally { done(root); }
});

test('entries of no 2.0 scene and entries sited off the map are left alone; a 2.0 entry sited nowhere is a warning', () => {
  const root = repo({ records: RECORDS, locations: LOCATIONS, scenes: [
    { id: 'haunt-the-paper-lantern', locationRef: 'the-unchecked-yard' },
    { id: 'b1c1e1s2-home', offMap: { reason: 'players-choose' } },
    { id: 'b1c1e1s3-intake' },
  ] });
  try {
    const { errors, warnings } = sitingChecks(root);
    assert.deepEqual(errors, []);
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0].code, 'siting-none');
    assert.match(warnings[0].msg, /b1c1e1s3-intake \(B1\.C1\.E1\.S3\)/);
  } finally { done(root); }
});

test('a map: line must name a place the live map has', () => {
  const root = repo({ records: [record('at-gone', 'Gone', { meant: 'x (B1.C1.E1.S2).', map: 'the-gone-place (Gone)', status: 'valid' })], locations: [], scenes: [] });
  try {
    const { errors } = sitingChecks(root);
    assert.equal(errors.length, 1);
    assert.equal(errors[0].code, 'place-map');
    assert.match(errors[0].msg, /at-gone: its map: line names the-gone-place, which the live map does not have/);
  } finally { done(root); }
});

test('the plot as it stands: every 2.0 scene sited on the live map stands at a place checked for it', () => {
  assert.deepEqual(sitingChecks(ROOT).errors, []);
});
