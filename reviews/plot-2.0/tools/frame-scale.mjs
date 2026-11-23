// The damage model for Frame-scale combat (FRAME-SCALE.md, step 2; D151).
//
// How much of the six's own damage reaches a Frame-scale foe, under two ways of making that foe hard to hurt:
//   - resistance to physical damage, which only touches piercing, slashing and bludgeoning;
//   - toughness, a rule of our own: every hit from a personnel-scale source loses a set amount, whatever its type,
//     and a Frame's weapon (a Frame-scale source) loses nothing.
//
// SF2E's numbers, looked up on 22 November 2026:
//   - weapon grades (Player Core pg. 253): commercial, one damage die, no tracking; tactical at level 2, tracking +1;
//     advanced at level 4, two dice, tracking +1;
//   - GM Core's creature Armor Class and Hit Points by level (the SRD mirror's armour-class and hit-points articles,
//     as tools/reference-extract/output/creature-building-math.json holds them);
//   - degrees of success, with a natural 20 and a natural 1 each shifting one step (Player Core's checks);
//   - resistance is taken off after a critical hit is doubled;
//   - the damage types of sf2e's 177 weapons: 72 physical (piercing 31, slashing 30, bludgeoning 11), 105 not.
// The recruits' proficiency and attribute are ASSUMPTIONS (◇), to be checked against the classes in step 4.
//
// Pure: no file access. `node tools/frame-scale.mjs` prints the tables.

// ---------------------------------------------------------------- SF2E's numbers

/** GM Core's creature AC by level (moderate, high), levels 0 to 9. */
export const CREATURE_AC = {
  0: { moderate: 15, high: 16 }, 1: { moderate: 15, high: 16 }, 2: { moderate: 17, high: 18 }, 3: { moderate: 18, high: 19 },
  4: { moderate: 20, high: 21 }, 5: { moderate: 21, high: 22 }, 6: { moderate: 23, high: 24 }, 7: { moderate: 24, high: 25 },
  8: { moderate: 26, high: 27 }, 9: { moderate: 27, high: 28 }, 10: { moderate: 29, high: 30 },
};

/** GM Core's creature Hit Points by level (the middle of the moderate and high bands), levels 0 to 9. */
export const CREATURE_HP = {
  0: { moderate: 15, high: 18.5 }, 1: { moderate: 20, high: 25 }, 2: { moderate: 30, high: 38 }, 3: { moderate: 45, high: 56 },
  4: { moderate: 60, high: 75 }, 5: { moderate: 75, high: 94 }, 6: { moderate: 95, high: 119 }, 7: { moderate: 115, high: 144 },
  8: { moderate: 135, high: 169 }, 9: { moderate: 155, high: 194 }, 10: { moderate: 175, high: 219 },
};

/** Weapon grade by the party's level, 1 to 6 (Player Core pg. 253): damage dice and the tracking bonus to hit. */
export const GRADE = (level) => (level >= 4 ? { name: 'advanced', dice: 2, tracking: 1 }
  : level >= 2 ? { name: 'tactical', dice: 1, tracking: 1 } : { name: 'commercial', dice: 1, tracking: 0 });

/** Of sf2e's 177 weapons, the share that deals physical damage (72 of them). */
export const PHYSICAL_SHARE = 72 / 177;

/** ◇ ASSUMPTIONS, to check in step 4: key attribute +4 at levels 1 to 6; trained to level 4, expert from 5. */
export const ASSUMED = { attribute: 4, proficiency: (level) => level + (level >= 5 ? 4 : 2) };

// ---------------------------------------------------------------- dice and degrees

/** The distribution of NdX + k, as [value, probability] pairs. */
export function dice(n, die, k = 0) {
  let dist = new Map([[0, 1]]);
  for (let i = 0; i < n; i += 1) {
    const next = new Map();
    for (const [v, p] of dist) for (let f = 1; f <= die; f += 1) next.set(v + f, (next.get(v + f) || 0) + p / die);
    dist = next;
  }
  return [...dist].map(([v, p]) => [v + k, p]);
}

/** The chance of each degree of success for d20 + bonus against a DC, with natural 20 and natural 1. */
export function degrees(bonus, dc) {
  const out = { criticalSuccess: 0, success: 0, failure: 0, criticalFailure: 0 };
  const order = ['criticalFailure', 'failure', 'success', 'criticalSuccess'];
  for (let roll = 1; roll <= 20; roll += 1) {
    const total = roll + bonus;
    let d = total >= dc + 10 ? 3 : total >= dc ? 2 : total <= dc - 10 ? 0 : 1;
    if (roll === 20) d = Math.min(3, d + 1);
    if (roll === 1) d = Math.max(0, d - 1);
    out[order[d]] += 1 / 20;
  }
  return out;
}

// ---------------------------------------------------------------- how a foe takes damage

/** No reduction at all. */
export const none = () => (dmg) => dmg;
/** Resistance to physical damage: only piercing, slashing and bludgeoning lose `r`. */
export const resistPhysical = (r) => (dmg, { physical }) => (physical ? Math.max(0, dmg - r) : dmg);
/**
 * Toughness (ours): every hit from a personnel-scale source loses `t`, whatever its type; a vehicle's mounted weapon
 * loses half of it (◇), rounded down; a Frame's weapon loses nothing.
 */
export const toughness = (t) => (dmg, { scale }) => (scale === 'frame' ? dmg
  : Math.max(0, dmg - (scale === 'vehicle' ? Math.floor(t / 2) : t)));

/** ◇ A Frame-scale foe's toughness, tied to the six's own weapons: 5 for each damage die their grade gives them. */
export const proposedToughness = (partyLevel) => 5 * GRADE(partyLevel).dice;

/**
 * The expected damage of one Strike against a foe: each degree's damage, doubled on a critical hit, then reduced
 * (resistance and toughness come off after the doubling).
 */
export function strike({ bonus, n, die, k = 0, physical = true, scale = 'personnel' }, { ac, reduce = none() }) {
  const p = degrees(bonus, ac);
  const dist = dice(n, die, k);
  let hit = 0;
  let crit = 0;
  for (const [v, q] of dist) {
    hit += q * reduce(Math.max(1, v), { physical, scale });
    crit += q * reduce(Math.max(1, v) * 2, { physical, scale });
  }
  return p.success * hit + p.criticalSuccess * crit;
}

// ---------------------------------------------------------------- the recruits and the foes

/** ◇ A recruit's Strike at a level: a melee weapon (d8, attribute to damage) or a gun (d10, no attribute). */
export function recruit(level, kind = 'melee', physical = true) {
  const g = GRADE(level);
  const bonus = level + (ASSUMED.proficiency(level) - level) + ASSUMED.attribute + g.tracking;
  return kind === 'melee'
    ? { bonus, n: g.dice, die: 8, k: ASSUMED.attribute, physical }
    : { bonus, n: g.dice, die: 10, k: 0, physical };
}

/** A Frame-scale foe at a level, with GM Core's AC and Hit Points for that level. */
export function foe(level, { ac = 'moderate', hp = 'high' } = {}) {
  return { level, ac: CREATURE_AC[level][ac], hp: CREATURE_HP[level][hp] };
}

/**
 * Six recruits on foot, each making two Strikes a turn (the second at −5), against a foe, with a share of the party's
 * weapons physical. Returns the expected damage a round and the rounds the foe lasts.
 */
export function sixOnFoot(level, target, reduce, { physicalShare = PHYSICAL_SHARE, kind = 'gun' } = {}) {
  let perRound = 0;
  for (const physical of [true, false]) {
    const share = physical ? physicalShare : 1 - physicalShare;
    const r = recruit(level, kind, physical);
    perRound += 6 * share * (strike(r, { ac: target.ac, reduce }) + strike({ ...r, bonus: r.bonus - 5 }, { ac: target.ac, reduce }));
  }
  return { perRound, rounds: perRound > 0 ? target.hp / perRound : Infinity };
}

/**
 * A squad against one foe: `members` is [{ scale, kind, count }], each member making two Strikes a turn (the second at
 * −5) with the pilot's own weapon and bonus at that scale (◇ the mirror: at Frame scale a fight runs on SF2E's own
 * numbers). Returns the expected damage a round and the rounds the foe lasts.
 */
export function squad(level, target, reduce, members, { physicalShare = PHYSICAL_SHARE } = {}) {
  let perRound = 0;
  for (const m of members) {
    for (const physical of [true, false]) {
      const share = physical ? physicalShare : 1 - physicalShare;
      const s = { ...recruit(level, m.kind, physical), scale: m.scale };
      perRound += m.count * share * (strike(s, { ac: target.ac, reduce }) + strike({ ...s, bonus: s.bonus - 5 }, { ac: target.ac, reduce }));
    }
  }
  return { perRound, rounds: perRound > 0 ? target.hp / perRound : Infinity };
}

/** A squad of `frames` Frames (half with guns, half with melee weapons), `vehicles` vehicles and `onFoot` recruits. */
export const mix = (frames, vehicles, onFoot = 0) => [
  ...(frames ? [{ scale: 'frame', kind: 'gun', count: frames / 2 }, { scale: 'frame', kind: 'melee', count: frames / 2 }] : []),
  ...(vehicles ? [{ scale: 'vehicle', kind: 'gun', count: vehicles }] : []),
  ...(onFoot ? [{ scale: 'personnel', kind: 'gun', count: onFoot }] : []),
];

/**
 * Three Frames and three vehicles against one foe four levels above (a severe fight for six): the rounds it lasts when
 * the vehicles only shoot, when a vehicle's ability leaves the foe off-guard (−2 AC, ◇), when the foe has GM Core's
 * moderate Hit Points rather than high, and with both.
 */
export function splitFight(level) {
  const red = toughness(proposedToughness(level));
  const high = foe(level + 4);
  const moderate = foe(level + 4, { hp: 'moderate' });
  const r = (t) => squad(level, t, red, mix(3, 3)).rounds;
  return [r(high), r({ ...high, ac: high.ac - 2 }), r(moderate), r({ ...moderate, ac: moderate.ac - 2 })];
}

// ---------------------------------------------------------------- the other direction: the foes' blows

/** GM Core's creature Strike attack bonus by level (high), and Strike damage (high), levels 1 to 10. */
export const CREATURE_STRIKE = {
  1: { bonus: 9, dmg: '1d6+3' }, 2: { bonus: 11, dmg: '1d10+4' }, 3: { bonus: 12, dmg: '1d10+6' }, 4: { bonus: 14, dmg: '2d8+5' },
  5: { bonus: 15, dmg: '2d8+7' }, 6: { bonus: 17, dmg: '2d8+9' }, 7: { bonus: 18, dmg: '2d10+9' }, 8: { bonus: 20, dmg: '2d10+11' },
  9: { bonus: 21, dmg: '2d10+13' }, 10: { bonus: 23, dmg: '2d12+13' },
};

/** "2d8+7" -> { n: 2, die: 8, k: 7 }. */
export function parseDice(s) {
  const m = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(String(s).trim());
  if (!m) throw new Error(`cannot read the dice "${s}"`);
  return { n: Number(m[1]), die: Number(m[2]), k: Number(m[3] || 0) };
}

/** Armour grade by level (Player Core's armour table): commercial +0, tactical +1 AC from level 5. */
export const ARMOUR = (level) => (level >= 5 ? 1 : 0);

/**
 * ◇ ASSUMPTIONS, to check in step 4: a recruit's AC is 10 + 5 (armour and Dexterity) + trained proficiency + the
 * armour's grade (18 at level 1), and their Hit Points 8 from ancestry and 12 a level from class and Constitution.
 */
export function recruitDefence(level) {
  return { ac: 10 + 5 + level + 2 + ARMOUR(level), hp: 8 + 12 * level };
}

/**
 * ◇ Proposals for the six's machines, to test, not rules: a vehicle is quick and fragile (its pilot's Hit Points, AC 2
 * higher); a Frame is big and tough, by default three times its pilot's Hit Points, AC 2 higher and hardness 5 (step 2,
 * part 3, chose that over twice the Hit Points, which falls in two or three rounds).
 */
export function machineDefence(level, kind, { hpTimes = 3, hardness = 5 } = {}) {
  const r = recruitDefence(level);
  if (kind === 'vehicle') return { ac: r.ac + 2, hp: r.hp, hardness: 0 };
  if (kind === 'frame') return { ac: r.ac + 2, hp: hpTimes * r.hp, hardness };
  return { ...r, hardness: 0 };
}

/** The rounds a target lasts against a foe of a level making two Strikes a round (the second at −5), all on it. */
export function lasts(foeLevel, target) {
  const s = CREATURE_STRIKE[foeLevel];
  const d = parseDice(s.dmg);
  const reduce = (dmg) => Math.max(0, dmg - (target.hardness || 0));
  const per = strike({ bonus: s.bonus, ...d }, { ac: target.ac, reduce }) + strike({ bonus: s.bonus - 5, ...d }, { ac: target.ac, reduce });
  return { perRound: per, rounds: per > 0 ? target.hp / per : Infinity };
}

// ---------------------------------------------------------------- the tables

const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : 'never');

export function tables() {
  const lines = [];
  lines.push('A. A recruit\'s Strike at their own level, against a moderate foe of the same level (◇ assumptions)');
  lines.push('level | grade | bonus | gun: per Strike | melee: per Strike');
  for (let L = 1; L <= 6; L += 1) {
    const ac = CREATURE_AC[L].moderate;
    const g = recruit(L, 'gun');
    const m = recruit(L, 'melee');
    lines.push(`${L} | ${GRADE(L).name} | +${g.bonus} | ${f1(strike(g, { ac }))} | ${f1(strike(m, { ac }))}`);
  }
  lines.push('');
  lines.push('B. Six recruits on foot against a Frame-scale foe two levels above them (moderate AC, high HP): rounds it lasts');
  lines.push('level | foe HP | no reduction | physical resistance 5 | 10 | toughness 5 | toughness 10 | toughness 15');
  for (let L = 1; L <= 6; L += 1) {
    const t = foe(L + 2);
    const row = [none(), resistPhysical(5), resistPhysical(10), toughness(5), toughness(10), toughness(15)].map((r) => f1(sixOnFoot(L, t, r).rounds));
    lines.push(`${L} | ${t.hp} | ${row.join(' | ')}`);
  }
  lines.push('');
  lines.push('C. A severe fight for six: one foe four levels above (moderate AC, high HP), ◇ toughness 5 a damage die: rounds');
  lines.push('level | the foe | toughness | six on foot | six vehicles | 3 Frames, 3 vehicles | 4 Frames, 2 vehicles | six Frames');
  for (let L = 1; L <= 6; L += 1) {
    const t = foe(L + 4);
    const T = proposedToughness(L);
    const row = [mix(0, 0, 6), mix(0, 6), mix(3, 3), mix(4, 2), mix(6, 0)].map((m) => f1(squad(L, t, toughness(T), m).rounds));
    lines.push(`${L} | level ${L + 4}, AC ${t.ac}, HP ${t.hp} | ${T} | ${row.join(' | ')}`);
  }
  lines.push('');
  lines.push('D. Three Frames and three vehicles against the same foe: what the vehicles\' help and the foe\'s Hit Points change');
  lines.push('level | they only shoot | ◇ a vehicle leaves it off-guard (−2 AC) | the foe has moderate HP | both');
  for (let L = 1; L <= 6; L += 1) lines.push(`${L} | ${splitFight(L).map(f1).join(' | ')}`);
  lines.push('');
  lines.push('E. The other way: the same foe (four levels above, GM Core\'s high attack and damage), two Strikes a round, all');
  lines.push('on one target. How many rounds each lasts (◇ assumptions for the recruit, proposals for the machines)');
  lines.push('level | the foe hits | a recruit on foot | a vehicle | a Frame, twice the HP | ◇ a Frame, three times, hardness 5');
  for (let L = 1; L <= 6; L += 1) {
    const s = CREATURE_STRIKE[L + 4];
    const row = [machineDefence(L, 'recruit'), machineDefence(L, 'vehicle'), machineDefence(L, 'frame', { hpTimes: 2, hardness: 0 }),
      machineDefence(L, 'frame')].map((t) => f1(lasts(L + 4, t).rounds));
    lines.push(`${L} | +${s.bonus}, ${s.dmg} | ${row.join(' | ')}`);
  }
  return lines.join('\n');
}

if (process.argv[1] && process.argv[1].endsWith('frame-scale.mjs')) console.log(tables());
