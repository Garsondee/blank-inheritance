// node --test reviews/plot-2.0/tools/places.test.mjs
// Where each place stands on the map (C35): the record format, the commands that write it, and the check. On a stand-in
// map, so that nothing here depends on the real one; the last test reads the real map, and only reads it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { HEADER, PLACES_FILE, loadMap, parseStands, placesChecks, readPlaces, setPlace, upsertPlace, validPlace, whereIs } from './places.mjs';

const square = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
const fakeMap = {
  ok: true,
  buildings: new Map([
    ['aaaaaaaaaaaaaaaa', { id: 'aaaaaaaaaaaaaaaa', ring: square(0, 0, 10), x: 5, y: 5, area: 100, kind: 'yes' }],
    ['bbbbbbbbbbbbbbbb', { id: 'bbbbbbbbbbbbbbbb', ring: square(50, 50, 20), x: 60, y: 60, area: 400, kind: 'yes' }],
  ]),
  regions: new Map([['slope', { id: 'slope', name: 'The Slope', ring: square(-100, -100, 300) }]]),
  sites: [{ id: 'old-place', name: 'Old Place', ring: square(0, 0, 10) }],
};
const cards = [
  { id: 'tortoise-bath', fields: { kind: 'place', names: 'the Tortoise Bath' } },
  { id: 'night-tram', fields: { kind: 'place', names: 'the night tram' } },
  { id: 'anna', fields: { kind: 'person', names: 'Anna' } },
];
const scratch = () => fs.mkdtempSync(path.join(os.tmpdir(), 'plot-places-'));

test('stands: a building, a region, a point, off the map, and nothing else', () => {
  assert.deepEqual(parseStands('building aaaaaaaaaaaaaaaa'), { kind: 'building', id: 'aaaaaaaaaaaaaaaa' });
  assert.deepEqual(parseStands('region slope'), { kind: 'region', id: 'slope' });
  assert.deepEqual(parseStands('point 3651, 4644'), { kind: 'point', x: 3651, y: 4644 });
  assert.deepEqual(parseStands('off the map'), { kind: 'off' });
  assert.deepEqual(parseStands('not placed'), { kind: 'none' });
  assert.deepEqual(parseStands('box 10, 20, 110, 220'), { kind: 'box', x0: 10, y0: 20, x1: 110, y1: 220 });
  assert.equal(parseStands('box 110, 20, 10, 220'), null, 'a box the wrong way round');
  assert.deepEqual(parseStands('area 0,0; 40,0; 40,30'), { kind: 'area', points: [[0, 0], [40, 0], [40, 30]] });
  assert.equal(parseStands('area 0,0; 40,0'), null, 'an outline needs three points');
  assert.equal(whereIs('area 0,0; 40,0; 40,30; 0,30', fakeMap).area, 1200, 'an outline has an area');
  assert.deepEqual(whereIs('box 10, 10, 50, 50', fakeMap).region?.id, 'slope', 'an area is found in its region by its middle');
  for (const bad of ['', 'building 123', 'the Slope', 'point here', 'building AAAAAAAAAAAAAAAA']) assert.equal(parseStands(bad), null, bad);
});

test('a record is added at the end, or replaced in place, and every other record is left exactly as it was', () => {
  let text = upsertPlace('', 'at-a', 'A', { meant: 'One.', stands: 'off the map', status: 'off the map' });
  assert.ok(text.startsWith(HEADER), 'a new file starts with the header');
  text = upsertPlace(text, 'at-b', 'B', { meant: 'Two.', stands: 'region slope', status: 'to check' });
  text = upsertPlace(text, 'at-c', 'C', { meant: 'Three.', stands: 'region slope', status: 'to check' });
  const before = text;
  text = upsertPlace(text, 'at-b', 'B', { meant: 'Two, mended.', stands: 'region slope', status: 'valid', checked: 'today · looked' });
  assert.equal(text.split('## at-a · A')[1].split('## at-b')[0], before.split('## at-a · A')[1].split('## at-b')[0], 'the record before is untouched');
  assert.equal(text.split('## at-c · C')[1], before.split('## at-c · C')[1], 'the record after is untouched');
  assert.match(text, /## at-b · B\nmeant: Two, mended\.\nstands: region slope\nchecked: today · looked\nstatus: valid\n\n## at-c/);
  assert.doesNotMatch(text, /\n{3}/, 'never two blank lines');
});

test('set works out where a building is and what the live map has there; valid says what was checked', () => {
  const root = scratch();
  try {
    const done = setPlace(root, 'at-tortoise-bath', { title: 'The Tortoise Bath', card: 'tortoise-bath', stands: 'building aaaaaaaaaaaaaaaa', meant: 'A public bath on the Slope.', about: 'Steam, and a tortoise.' }, { cards, map: fakeMap });
    assert.equal(done.fields.status, 'to check');
    assert.match(fs.readFileSync(path.join(root, PLACES_FILE), 'utf8'), /\nmeant: A public bath on the Slope\.\nabout: Steam, and a tortoise\.\nstands: building aaaaaaaaaaaaaaaa\n/, 'its character comes after what it is meant to be, and before where it stands');
    assert.equal(done.fields.at, '5, 5 · in the map region slope (The Slope)');
    assert.equal(done.fields.map, "old-place (Old Place), the live map's place there");
    assert.throws(() => setPlace(root, 'at-x', { title: 'X', stands: 'building cccccccccccccccc', meant: 'M' }, { cards, map: fakeMap }), /no building/);
    assert.throws(() => setPlace(root, 'at-y', { stands: 'region slope' }, { cards, map: fakeMap }), /give it a --title/);
    assert.throws(() => setPlace(root, 'at-z', { title: 'Z', card: 'nobody', stands: 'off the map', meant: 'M' }, { cards, map: fakeMap }), /no card nobody/);
    const valid = validPlace(root, 'at-tortoise-bath', 'the right size, on the Slope', { date: '2026-11-22' });
    assert.equal(valid.fields.status, 'valid');
    assert.equal(valid.fields.checked, '2026-11-22 · the right size, on the Slope');
    const moved = setPlace(root, 'at-tortoise-bath', { stands: 'building bbbbbbbbbbbbbbbb' }, { cards, map: fakeMap });
    assert.equal(moved.fields.status, 'to check', 'moved onto another building, it must be checked again');
    assert.equal(moved.fields.checked, '');
    assert.equal(moved.fields.map, '', 'no live place on the new building');
    const off = setPlace(root, 'at-kortos', { title: 'Kortos', stands: 'off the map', meant: 'An island far away.' }, { cards, map: fakeMap });
    assert.equal(off.fields.status, 'off the map');
    const unplaced = setPlace(root, 'at-hangar-two', { title: 'Hangar Two', stands: 'not placed', meant: 'Where the six machines live.' }, { cards, map: fakeMap });
    assert.equal(unplaced.fields.status, 'to place');
    assert.throws(() => validPlace(root, 'at-hangar-two', 'looked'), /not placed yet/);
    assert.deepEqual(readPlaces(root).map((r) => r.id), ['at-tortoise-bath', 'at-kortos', 'at-hangar-two']);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('the check: a building the map lacks, a card that is not one, two places on one building, valid with nothing checked', () => {
  const root = scratch();
  try {
    const put = (records) => { fs.mkdirSync(path.join(root, 'ledger'), { recursive: true }); fs.writeFileSync(path.join(root, PLACES_FILE), `${HEADER}\n${records}`); };
    put('## at-a · A\ncard: tortoise-bath\nmeant: M.\nstands: building aaaaaaaaaaaaaaaa\nchecked: today · looked\nstatus: valid\n');
    let r = placesChecks(root, cards, fakeMap);
    assert.deepEqual(r.errors, [], JSON.stringify(r.errors));
    assert.deepEqual(r.warnings.map((w) => w.code), ['place-missing'], 'the night tram has no record');
    assert.match(r.warnings[0].msg, /night-tram/);
    const codes = (records) => { put(records); return placesChecks(root, cards, fakeMap).errors.map((e) => e.code); };
    assert.deepEqual(codes('## at-a · A\nmeant: M.\nstands: building cccccccccccccccc\nstatus: to check\n'), ['place-stands']);
    assert.deepEqual(codes('## at-a · A\nmeant: M.\nstands: region nowhere\nstatus: to check\n'), ['place-stands']);
    assert.deepEqual(codes('## at-a · A\ncard: anna-k\nmeant: M.\nstands: off the map\nstatus: off the map\n'), ['place-card']);
    assert.deepEqual(codes('## at-a · A\nmeant: M.\nstands: building aaaaaaaaaaaaaaaa\nstatus: to check\n\n## at-b · B\nmeant: M.\nstands: building aaaaaaaaaaaaaaaa\nstatus: to check\n'), ['place-twice']);
    assert.deepEqual(codes('## at-a · A\nmeant: M.\nstands: building aaaaaaaaaaaaaaaa\nstatus: valid\n'), ['place-checked']);
    assert.deepEqual(codes('## at-a · A\nmeant: M.\nstands: building aaaaaaaaaaaaaaaa\nstatus: done\n'), ['place-status']);
    assert.deepEqual(codes('## at-a · A\nstands: off the map\nstatus: off the map\n'), ['required']);
    assert.deepEqual(codes('## at-a · A\nmeant: M.\nstands: not placed\nstatus: to place\n'), [], 'a place still to find a building for');
    assert.deepEqual(codes('## at-a · A\nmeant: M.\nstands: not placed\nstatus: to check\n'), ['place-status'], 'nothing to check until it stands somewhere');
    assert.deepEqual(codes('## at-a · A\nmeant: M.\nstands: region slope\nstatus: to place\n'), ['place-status']);
    put('## at-a · A\nmeant: M.\nstands: region slope\nstatus: to check\n');
    assert.deepEqual(placesChecks(root, [], fakeMap).warnings.map((w) => w.code), ['place-unchecked']);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('the real map: its buildings and regions are read, and a building is found in its region', { skip: !fs.existsSync(path.join(loadMap().repo, 'data/map/buildings-index.json')) && 'the map has not been exported here' }, () => {
  const map = loadMap();
  assert.ok(map.buildings.size > 10000, `${map.buildings.size} buildings`);
  assert.ok(map.regions.has('slope'));
  const w = whereIs('building 9bf861332c86d28b', map);
  assert.equal(w.region?.id, 'slope', 'the Tortoise Bath is on the Slope');
  assert.equal(w.live?.id, 'the-tortoise-bath', 'and the live map has it there');
});
