// node --test reviews/plot-2.0/tools/frame-scale.test.mjs
// The damage model of Frame-scale combat (FRAME-SCALE.md, step 2): its dice, its degrees of success, the order in
// which a critical hit and a reduction apply, and SF2E's numbers as the SRD mirror and GM Core give them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';
import {
  CREATURE_AC, CREATURE_HP, CREATURE_STRIKE, GRADE, ARMOUR, dice, degrees, none, resistPhysical, toughness,
  proposedToughness, strike, recruit, foe, sixOnFoot, squad, mix, splitFight, parseDice, machineDefence, lasts, tables,
} from './frame-scale.mjs';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);
const mean = (dist) => dist.reduce((s, [v, p]) => s + v * p, 0);
const BANDS = path.resolve(ROOT, '..', '..', 'tools', 'reference-extract', 'output', 'creature-building-math.json');

test('dice: a distribution that sums to one, with the right mean', () => {
  near(dice(1, 8).reduce((s, [, p]) => s + p, 0), 1);
  near(mean(dice(1, 8)), 4.5);
  near(mean(dice(2, 10)), 11);
  near(mean(dice(1, 8, 4)), 8.5);
});

test('degrees of success, with a natural 20 and a natural 1 each moving one step', () => {
  const d = degrees(7, 15);
  near(d.criticalFailure, 0.05);
  near(d.failure, 0.3);
  near(d.success, 0.5);
  near(d.criticalSuccess, 0.15);
  const easy = degrees(100, 0);
  near(easy.criticalSuccess, 0.95);
  near(easy.success, 0.05, 1e-9);
});

test('a reduction is taken off after a critical hit is doubled', () => {
  const always10 = { bonus: 100, n: 1, die: 1, k: 9 };
  near(strike(always10, { ac: 0 }), 20 * 0.95 + 10 * 0.05);
  near(strike(always10, { ac: 0, reduce: toughness(5) }), 15 * 0.95 + 5 * 0.05, 1e-9);
});

test('physical resistance leaves energy alone; toughness leaves a Frame alone', () => {
  const r = recruit(1, 'gun', false);
  near(strike(r, { ac: 15, reduce: resistPhysical(10) }), strike(r, { ac: 15, reduce: none() }));
  const frame = { ...recruit(1, 'gun'), scale: 'frame' };
  near(strike(frame, { ac: 15, reduce: toughness(10) }), strike(frame, { ac: 15 }));
  assert.ok(strike(recruit(1, 'gun'), { ac: 15, reduce: toughness(10) }) < strike(recruit(1, 'gun'), { ac: 15 }));
});

test("weapon grades by level, as Player Core's table gives them", () => {
  assert.deepEqual(GRADE(1), { name: 'commercial', dice: 1, tracking: 0 });
  assert.deepEqual(GRADE(2), { name: 'tactical', dice: 1, tracking: 1 });
  assert.deepEqual(GRADE(4), { name: 'advanced', dice: 2, tracking: 1 });
  assert.deepEqual(GRADE(6), { name: 'advanced', dice: 2, tracking: 1 });
});

test("the creature numbers are GM Core's, wherever the extracted bands are present", { skip: !fs.existsSync(BANDS) }, () => {
  const b = JSON.parse(fs.readFileSync(BANDS, 'utf8'));
  const mid = (x) => (typeof x === 'number' ? x : (x.min + x.max) / 2);
  for (let L = 0; L <= 10; L += 1) {
    assert.equal(CREATURE_AC[L].moderate, b.armorClass.byLevel[L].moderate, `AC moderate at ${L}`);
    assert.equal(CREATURE_AC[L].high, b.armorClass.byLevel[L].high, `AC high at ${L}`);
    assert.equal(CREATURE_HP[L].moderate, mid(b.hitPoints.byLevel[L].moderate), `HP moderate at ${L}`);
    assert.equal(CREATURE_HP[L].high, mid(b.hitPoints.byLevel[L].high), `HP high at ${L}`);
    if (L >= 1) {
      assert.equal(CREATURE_STRIKE[L].bonus, b.strikeAttackBonus.byLevel[L].high, `Strike bonus at ${L}`);
      assert.equal(CREATURE_STRIKE[L].dmg, b.strikeDamage.byLevel[L].high.dice, `Strike damage at ${L}`);
    }
  }
});

test('toughness slows six recruits on foot more than physical resistance of the same size, at every level', () => {
  for (let L = 1; L <= 6; L += 1) {
    const t = foe(L + 2);
    const phys = sixOnFoot(L, t, resistPhysical(10)).rounds;
    const tough = sixOnFoot(L, t, toughness(10)).rounds;
    assert.ok(tough > phys, `level ${L}: toughness ${tough} against physical ${phys}`);
  }
  assert.match(tables(), /^A\. /);
});

test("a vehicle's weapon loses half the toughness, and the proposal is 5 a damage die", () => {
  const always10 = { bonus: 100, n: 1, die: 1, k: 9 };
  near(strike({ ...always10, scale: 'vehicle' }, { ac: 0, reduce: toughness(5) }), (20 - 2) * 0.95 + (10 - 2) * 0.05, 1e-9);
  assert.equal(proposedToughness(1), 5);
  assert.equal(proposedToughness(3), 5);
  assert.equal(proposedToughness(4), 10);
});

test('a severe fight for six: Frames beat vehicles, and vehicles beat the six on foot, at every level', () => {
  for (let L = 1; L <= 6; L += 1) {
    const t = foe(L + 4);
    const red = toughness(proposedToughness(L));
    const rounds = [mix(6, 0), mix(3, 3), mix(0, 6), mix(0, 0, 6)].map((m) => squad(L, t, red, m).rounds);
    for (let i = 1; i < rounds.length; i += 1) assert.ok(rounds[i] > rounds[i - 1], `level ${L}: ${rounds.join(', ')}`);
  }
  near(squad(1, foe(5), none(), mix(6, 0)).perRound, 2 * squad(1, foe(5), none(), mix(3, 0)).perRound, 1e-9);
});

test('the other way: on foot falls first, then a vehicle, then a Frame; the proposed Frame lasts the fight from level 2', () => {
  assert.deepEqual(parseDice('2d8+7'), { n: 2, die: 8, k: 7 });
  assert.deepEqual(parseDice('1d6'), { n: 1, die: 6, k: 0 });
  assert.equal(ARMOUR(4), 0);
  assert.equal(ARMOUR(5), 1);
  for (let L = 1; L <= 6; L += 1) {
    const r = [machineDefence(L, 'recruit'), machineDefence(L, 'vehicle'), machineDefence(L, 'frame', { hpTimes: 2, hardness: 0 }),
      machineDefence(L, 'frame')].map((t) => lasts(L + 4, t).rounds);
    for (let i = 1; i < r.length; i += 1) assert.ok(r[i] > r[i - 1], `level ${L}: ${r.map((x) => x.toFixed(1)).join(', ')}`);
    assert.ok(r[0] < 1.5, `level ${L}: a recruit on foot lasts about a round`);
    if (L >= 2) assert.ok(r[3] >= 3, `level ${L}: the proposed Frame lasts ${r[3].toFixed(1)} rounds, the length of the fight`);
  }
});

test('First Contact (FRAME-SCALE.md step 8): one level above the party, a pair cannot kill its thing fast, and a Frame outlasts it', () => {
  const L = 2;
  const red = toughness(proposedToughness(L));
  const thing = foe(3, { hp: 'moderate' });
  const pair = squad(L, thing, red, mix(1, 1)).rounds;
  assert.ok(pair > 3 && pair < 5, `a Frame and a vehicle take ${pair.toFixed(1)} rounds`);
  assert.ok(squad(L, { ...thing, ac: thing.ac - 2 }, red, mix(1, 1)).rounds < pair, 'a spotter shortens it');
  assert.ok(lasts(3, machineDefence(L, 'vehicle')).rounds < 3, 'a vehicle falls in two or three rounds');
  assert.ok(lasts(3, machineDefence(L, 'frame')).rounds > 10, 'a Frame lasts far longer');
  assert.ok(squad(L, foe(1, { hp: 'moderate' }), red, mix(1, 1)).rounds < 1.5, 'one level below the party is no fight');
});

test("the vehicles' help and moderate Hit Points each shorten the split party's fight, and together most of all", () => {
  for (let L = 1; L <= 6; L += 1) {
    const [shoot, help, moderate, both] = splitFight(L);
    assert.ok(help < shoot && moderate < shoot && both < help && both < moderate, `level ${L}`);
    assert.ok(both >= 3 && both <= 5, `level ${L}: with both, ${both.toFixed(1)} rounds, an ordinary fight's length`);
  }
});
