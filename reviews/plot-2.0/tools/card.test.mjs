// node --test reviews/plot-2.0/tools/card.test.mjs
// The mechanics card (SCENE-MECHANICS.md; D139, D143, D145): GM Core's numbers, the card read from plain Markdown,
// what the check finds missing, and the scene's Foundry content (its place, its picture, its statblocks).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, read, depthSections } from './lib.mjs';
import {
  DC_BY_LEVEL, DC_WORDS, CREATURE_XP, SIMPLE_HAZARD_XP, BUDGET, SF2E_SKILLS, dcFor, dcRange, dcWord, budgets,
  foundryBudgets, threatFor, xpFor, readDcs, readFoes, threatOf, personNames, parseCard, parseGallery, placesBySection,
  cardContext, findEntry, judgeCard, stillMissing, degreesOf,
} from './card.mjs';

const TABLES = path.resolve(ROOT, '..', '..', 'reference', 'tables');
const SRD = path.resolve(ROOT, '..', '..', 'reference', 'srd', 'player-core');

// The storm drain (Episode One, Scene 11) as SCENE-MECHANICS.md writes it out, with the results, Wins and Net that a
// finished card gives.
const STORM = `The storm drain's story.

**To run it.** About twenty minutes.

**The mechanics.** A fight with a clock, and two groups who would rather talk · level 1 · six players

- **Knows · Natural history.** Whoever sat in natural history this afternoon knows, with no roll, that the
  centipedes come at warmth and run from a hard light.
- **Check · The old panel.** Crafting or Thievery, hard for level 2 (18) ◇ · whoever was in the machine shop · in the open
  - **Critical success.** The sluice opens at once.
  - **Success.** One of the three successes the sluice needs.
  - **Failure and critical failure.** Nothing opens; on a critical failure the panel sparks.
- **Fight · The nest.** Six giant centipedes, level −1 (SF2E's compendium); the tide, a complex hazard of level 2
  ◇. Threat for six: 180 XP, severe, worked out by the check ◇.
  - **Ground.** The water is at the knee and rising, a step a round ◇; a brick pipe sends a shot back.
  - **Lever.** The old panel. Whoever was in the machine shop can work it: Crafting, hard for level 2 (18) ◇.
    Three successes open the sluice, each one costing the tide an action ◇, while somebody keeps the centipedes
    off.
  - **Tactics.** The centipedes come at warmth.
  - **Breaks.** A hard light sends them back.
  - **Wins.** The sluice opens, or the nest is driven off.
  - **Net.** The knight's freelances come up the outfall.
  - **Leaves.** The crates, with the lorry's stamp.
- **Person · Whistle Sanza and Nib, of the Salt Dogs.** They want to sit on the load until the tide goes out, and
  not to fight six uniforms.
  - **Opens.** They offer a share to forget it. Refused, they try for the outfall. They run the moment they are
    losing.
- **Clue · The bell was for this.** The crates carry the lorry's stamp.
  - **Roads.** One: whoever heard the Banker at the checkpoint this morning. The check would count it.
  - **Points to.** The first bell that anybody at the table solves.
- **Pays.** The six reach level 2.

**The six reach level 2.**
`;

const GALLERY = `**Person · Whistle Sanza.** A Salt Dog who sits on a load.

- **Wins.** A fair share.
- **Loses.** Uniforms.
- **Each step.** Friendly: he names the buyer. Hostile: he runs with the load.
- **Statblock.** Wanted: asked of the NPC Agent.

**Person · Nib.** The Salt Dogs' runner.

- **Card.** \`nib\`
- **Wins.** Being taken seriously.
- **Loses.** Being called a kid.
- **Each step.** Friendly: he shows the way out. Hostile: he warns the Dogs.
- **Statblock.** The NPC Agent's: nib.

**Foe · Giant centipede.** Level −1, with 8 Hit Points and AC 15. **Statblock.** SF2E's compendium: giant centipede.

**Hazard · The tide.** A complex hazard of level 2.

- **Statblock.** Wanted.
`;

const SCENE = 'B1.C1.E1.S11';
const sections = () => [
  { id: SCENE, title: 'Scene 11 · The storm drain', text: STORM },
  { id: 'B1/the-gallery', title: 'The gallery', text: GALLERY },
];
const card = (text) => {
  const c = parseCard(text);
  assert.ok(c, 'a card was found');
  return c;
};
const only = (findings, severity) => findings.filter((f) => f.severity === severity);
const codes = (findings, severity) => only(findings, severity).map((f) => f.code).sort();
const withPiece = (piece) => STORM.replace(/- \*\*Pays\.\*\*/, `${piece}\n- **Pays.**`);

// ---------------------------------------------------------------- GM Core's numbers

test("GM Core's numbers: DCs by level, the budget for six, and Foundry's different low threshold", () => {
  assert.equal(dcFor('standard', 1), 15);
  assert.equal(dcFor('hard', 2), 18);
  assert.equal(dcFor('very hard', 3), 23);
  assert.equal(dcFor('easy', 0), 12);
  assert.equal(dcFor('hard', 26), null);
  assert.equal(dcFor('tricky', 1), null);
  assert.deepEqual(dcRange(1), { min: 5, max: 25, standard: 15 });
  assert.equal(dcWord(18, 2), 'hard');
  assert.equal(dcWord(17, 2), null);
  assert.deepEqual(budgets(4), { trivial: 40, low: 60, moderate: 80, severe: 120, extreme: 160 });
  assert.deepEqual(budgets(6), { trivial: 60, low: 100, moderate: 120, severe: 180, extreme: 240 });
  assert.equal(foundryBudgets(6).low, 90, 'sf2e.mjs builds low as three quarters of moderate');
  assert.deepEqual(threatFor(180, 6), { xp: 180, players: 6, name: 'severe', budget: 180, over: false, foundry: null });
  const between = threatFor(95, 6);
  assert.equal(between.name, 'low');
  assert.equal(between.foundry, 'moderate', 'between 91 and 100 XP for six, Foundry says moderate and GM Core low');
  assert.equal(threatFor(250, 6).over, true);
  assert.deepEqual(xpFor(-1, 1), { xp: 20, outside: false });
  assert.deepEqual(xpFor(-6, 1), { xp: 10, outside: true });
  assert.deepEqual(xpFor(2, 1, 'simple'), { xp: 12, outside: false });
  assert.deepEqual(xpFor(2, 1, 'complex'), { xp: 60, outside: false });
});

test('the numbers are the SRD mirror\'s, wherever reference/tables is present', { skip: !fs.existsSync(path.join(TABLES, 'dc-and-check-math.json')) }, () => {
  const dc = JSON.parse(fs.readFileSync(path.join(TABLES, 'dc-and-check-math.json'), 'utf8')).dcTables;
  assert.deepEqual(DC_BY_LEVEL, Object.keys(dc.dcByLevel).map(Number).sort((a, b) => a - b).map((l) => dc.dcByLevel[l]));
  const adj = dc.difficultyAdjustments;
  const value = (v) => (typeof v === 'object' ? v.value : v);
  assert.deepEqual({ ...DC_WORDS }, { 'incredibly easy': value(adj.incrediblyEasy), 'very easy': value(adj.veryEasy),
    easy: value(adj.easy), standard: 0, hard: value(adj.hard), 'very hard': value(adj.veryHard), 'incredibly hard': value(adj.incrediblyHard) });
  const enc = JSON.parse(fs.readFileSync(path.join(TABLES, 'encounter-and-rewards-math.json'), 'utf8'));
  for (const d of [-4, -3, -2, -1, 0, 1, 2, 3, 4]) {
    assert.equal(CREATURE_XP[d], enc.creatureXpByRelativeLevel[d].xp, `creature XP at ${d}`);
    assert.equal(SIMPLE_HAZARD_XP[d], enc.hazardXpByRelativeLevel[d].simple, `simple hazard XP at ${d}`);
    assert.equal(CREATURE_XP[d], enc.hazardXpByRelativeLevel[d].complex, `complex hazard XP at ${d}`);
  }
  const th = enc.encounterDifficultyThresholds;
  for (const t of Object.keys(BUDGET)) assert.deepEqual(BUDGET[t], [th[t].xpBudget ?? th[t].xpBudgetMax, th[t].characterAdjustment], t);
});

test("SF2E's skills are the SRD mirror's nineteen skill articles", { skip: !fs.existsSync(SRD) }, () => {
  const names = fs.readdirSync(SRD).map((f) => /^skill-\d+-(.+)\.json$/.exec(f)?.[1]).filter(Boolean)
    .map((s) => s[0].toUpperCase() + s.slice(1)).sort();
  assert.deepEqual([...SF2E_SKILLS].sort(), names);
});

// ---------------------------------------------------------------- reading a card

test('the storm drain card is read whole: its kind, level, pieces, DCs and its threat for six', () => {
  const c = card(STORM);
  assert.equal(c.level, 1);
  assert.equal(c.players, 6);
  assert.equal(c.system, 'SF2E');
  assert.match(c.kind, /^A fight with a clock/);
  assert.deepEqual(c.pieces.map((p) => p.kind), ['Knows', 'Check', 'Fight', 'Person', 'Clue', 'Pays']);
  const check = c.pieces[1];
  assert.deepEqual(check.check.skills, ['Crafting', 'Thievery']);
  assert.equal(check.check.dc, 18);
  assert.equal(check.check.wrong, false);
  assert.equal(check.roll, 'open');
  assert.deepEqual(check.missingDegrees, []);
  const fight = c.pieces[2];
  assert.deepEqual(fight.foes.map((f) => [f.count, f.name, f.level, f.hazard]), [[6, 'giant centipedes', -1, null], [1, 'tide', 2, 'complex']]);
  assert.equal(fight.threat.xp, 180);
  assert.equal(fight.threat.name, 'severe');
  assert.deepEqual(fight.threat.lines.map((l) => l.xp), [120, 60]);
  assert.equal(fight.dcs.length, 1, 'the lever names its DC; "a hard light" is not one');
  assert.deepEqual(c.pieces[3].names, ['Whistle Sanza', 'Nib']);
  assert.equal(c.pieces[4].roads, 1);
  assert.deepEqual(c.pieces.flatMap((p) => p.problems), []);
});

test('a section with no mechanics card has none, and every section of the real DEPTH.md can be read', () => {
  assert.equal(parseCard('**To run it.** Five minutes.\n\n- **Levers.** None.\n'), null);
  for (const s of depthSections(read(ROOT, 'DEPTH.md'))) assert.doesNotThrow(() => parseCard(s.text), s.id);
});

test('results: each of the four, or said together; a lead-in that is not results is left alone', () => {
  assert.deepEqual(degreesOf('Critical success and success'), ['critical success', 'success']);
  assert.deepEqual(degreesOf('Failure, critical failure'), ['failure', 'critical failure']);
  assert.equal(degreesOf('Retry'), null);
  const c = card(withPiece('- **Check · The ledger.** Society, standard · anyone · in secret\n  - **Success.** The page.\n  - **Failure.** Nothing.'));
  const p = c.pieces.find((x) => x.label === 'Check · The ledger');
  assert.equal(p.roll, 'secret');
  assert.deepEqual(p.missingDegrees, ['critical success', 'critical failure']);
  const f = judgeCard(c, {}, '');
  assert.ok(only(f, 'error').some((x) => x.code === 'results' && /critical success and critical failure/.test(x.msg)));
});

test('a DC written beside its word must be GM Core\'s, and a bare one must be in range for the level', () => {
  const right = judgeCard(card(withPiece('- **Check · The door.** Athletics, hard (17) · anyone · in the open\n  - **Critical success, success, failure and critical failure.** As the door.')), {}, '');
  assert.equal(only(right, 'error').filter((x) => x.code === 'dc').length, 0, 'hard at level 1 is 15 + 2 = 17');
  const wrong = judgeCard(card(withPiece('- **Check · The door.** Athletics, hard (18) · anyone · in the open\n  - **Critical success, success, failure and critical failure.** As the door.')), {}, '');
  assert.ok(only(wrong, 'error').some((x) => x.code === 'dc' && /written as 18/.test(x.msg) && /level 1 is 17/.test(x.msg)));
  const far = judgeCard(card(withPiece('- **Check · The vault.** Thievery, DC 40 · anyone · in the open\n  - **Critical success, success, failure and critical failure.** As the vault.')), {}, '');
  assert.ok(only(far, 'error').some((x) => x.code === 'dc-range' && /5 to 25/.test(x.msg)));
  const fine = readDcs('Stealth, DC 16; Diplomacy or Deception, standard', { level: 1 });
  assert.deepEqual(fine.map((d) => [d.skills.join('/'), d.dc, d.word]), [['Stealth', 16, null], ['Diplomacy/Deception', 15, 'standard']]);
  assert.deepEqual(readDcs('She will, hard as it is, and Nature walks on.', { level: 1 }), [], 'prose is not a DC');
});

test('a skill that SF2E does not have is named, and PF2E (a flashback) has no Computers', () => {
  const f = judgeCard(card(withPiece('- **Check · The terminal.** Computer, hard · anyone · in the open\n  - **Critical success, success, failure and critical failure.** As it says.')), {}, '');
  assert.ok(only(f, 'error').some((x) => x.code === 'check-dc' && /"Computer" is not a skill of SF2E/.test(x.msg)));
  const flash = STORM.replace('· level 1 · six players', '· level 1 · six players · PF2E').replace(/- \*\*Pays\.\*\*/, '- **Check · The terminal.** Computers, hard · anyone · in the open\n  - **Critical success, success, failure and critical failure.** As it says.\n- **Pays.**');
  const g = judgeCard(card(flash), {}, '');
  assert.ok(only(g, 'error').some((x) => x.code === 'check-dc' && /"Computers" is not a skill of PF2E/.test(x.msg)));
});

test('a fight: its threat is worked out, a typed threat that disagrees is an error, and an unread foe is named', () => {
  const typed = judgeCard(card(STORM.replace('180 XP, severe', '120 XP, moderate')), {}, '');
  assert.ok(only(typed, 'error').some((x) => x.code === 'threat-typed' && /180 XP, severe/.test(x.msg)));
  const { foes, unread } = readFoes('The queen, level 3, the face; two drones, level 0; a swarm of something');
  assert.deepEqual(foes.map((f) => [f.count, f.name, f.level, f.face]), [[1, 'queen', 3, true], [2, 'drones', 0, false]]);
  assert.deepEqual(unread, ['a swarm of something']);
  const t = threatOf(foes, 1, 6);
  assert.equal(t.xp, 80 + 60, 'the queen at +2 is 80; two drones at −1 are 30 each');
  assert.equal(t.name, 'severe');
  const bare = judgeCard(card(STORM.replace(/  - \*\*Net\.\*\*.*\n/, '').replace(/  - \*\*Ground\.\*\*.*\n/, '')), {}, '');
  assert.deepEqual(codes(bare, 'warning').filter((x) => ['ground', 'net'].includes(x)), ['ground', 'net']);
});

test('a clue counts its roads, a want needs Done and Gives, and a chase its points and two ways past', () => {
  const f = judgeCard(card(withPiece('- **Want · The lost cat.** Mrs Oda asks.\n  - **Done.** The cat is home.\n- **Chase · The tram.** The tram leaves the depot.\n  - **The crowd.** Athletics, DC 16.\n  - **The gate.** Thievery or Athletics, DC 16.')), {}, '');
  assert.ok(only(f, 'error').some((x) => x.code === 'want' && /Gives/.test(x.msg)));
  assert.ok(only(f, 'error').some((x) => x.code === 'points'));
  assert.ok(only(f, 'warning').some((x) => x.code === 'ways' && /The crowd has 1 way/.test(x.msg)));
  assert.ok(only(f, 'warning').some((x) => x.code === 'roads' && /1 road/.test(x.msg)));
  assert.deepEqual(personNames('Dame Ottoline Marsh, the knight from the tram stop'), ['Dame Ottoline Marsh']);
});

// ---------------------------------------------------------------- the gallery and the Foundry content (D145)

test('the gallery: each entry with its statblock, found by its name, a plural, or a name on its card', () => {
  const g = parseGallery(sections());
  assert.deepEqual(g.map((e) => [e.kind, e.name, e.wanted]), [['Person', 'Whistle Sanza', true], ['Person', 'Nib', false],
    ['Foe', 'Giant centipede', false], ['Hazard', 'The tide', true]]);
  assert.equal(g[2].statblock, "SF2E's compendium: giant centipede.");
  assert.equal(g[1].card, 'nib');
  const ctx = { gallery: g, cards: [{ id: 'nib', fields: { names: 'Nib | the runner' } }] };
  assert.equal(findEntry(ctx, 'giant centipedes', ['Foe'])?.name, 'Giant centipede');
  assert.equal(findEntry(ctx, 'tide', ['Hazard'])?.name, 'The tide');
  assert.equal(findEntry(ctx, 'the runner', ['Person'])?.name, 'Nib');
  assert.equal(findEntry(ctx, 'Nobody', ['Person']), null);
});

test('places: a scene is set where a record names its whole id, valid or off the map', () => {
  const m = placesBySection('# Places\n\n## at-drain · The storm drain\nmeant: Under the old town (B1.C1.E1.S11; Part One section 11).\nstatus: valid\n\n## at-x · X\nmeant: Somewhere\n(B1.C2.E3.S10, B1 the shape).\nstatus: off the map\n');
  assert.deepEqual(m.get('B1.C1.E1.S11'), [{ id: 'at-drain', title: 'The storm drain', status: 'valid' }]);
  assert.equal(m.get('B1.C2.E3.S10')[0].status, 'off the map');
  assert.equal(m.has('B1.C2.E3.S1'), false, 'S1 is not S10');
  assert.equal(m.has('Part One section 11'), false);
});

test('a finished card with its Foundry content open: open tasks for the NPC, Map and Midjourney Agents', () => {
  const ctx = cardContext({ sections: sections(), art: [], places: '', cards: [] });
  const f = judgeCard(card(STORM), ctx, SCENE);
  assert.deepEqual(only(f, 'error'), []);
  assert.deepEqual(codes(f, 'warning'), ['roads']);
  assert.deepEqual(only(f, 'open').map((x) => [x.code, x.agent]), [['statblock', 'NPC Agent'], ['statblock', 'NPC Agent'],
    ['place', 'Map Agent'], ['picture', 'Midjourney Agent']]);
  assert.equal(stillMissing(f), 'Still missing: 2 statblocks (the NPC Agent), its place (the Map Agent) and its picture (the Midjourney Agent).');
});

test('with its place, its picture and every statblock, nothing is open; a picture still waiting is', () => {
  const done = sections().map((s) => (s.id === 'B1/the-gallery' ? { ...s, text: s.text.replace(/Wanted[^\n]*/g, "The NPC Agent's: made.") } : s));
  const art = [{ file: 'place-the-flood-tunnel.png', sections: [SCENE], status: 'chosen', dropped: false, herCheck: false, toRedo: false }];
  const places = `# P\n\n## at-drain · The storm drain\nmeant: Under the old town (${SCENE}).\nstatus: valid\n`;
  const f = judgeCard(card(STORM), cardContext({ sections: done, art, places }), SCENE);
  assert.deepEqual(only(f, 'open'), []);
  assert.equal(stillMissing(f), '');
  const waiting = judgeCard(card(STORM), cardContext({ sections: done, art: [{ ...art[0], herCheck: true, status: 'her check' }], places }), SCENE);
  assert.deepEqual(only(waiting, 'open').map((x) => x.code), ['picture']);
});

test('a name with no gallery entry is an error, and so is an entry with no Statblock line', () => {
  const g = sections().map((s) => (s.id === 'B1/the-gallery' ? { ...s, text: s.text.replace(/\*\*Person · Nib\.\*\*[\s\S]*?(?=\*\*Foe)/, '').replace('**Statblock.** SF2E', 'SF2E') } : s));
  const f = judgeCard(card(STORM), cardContext({ sections: g }), '');
  assert.ok(only(f, 'error').some((x) => x.code === 'gallery' && /"Nib"/.test(x.msg)));
  assert.ok(only(f, 'error').some((x) => x.code === 'statblock' && /Giant centipede/.test(x.msg)));
});

test('a scene never pays XP: the six level by milestone only (D147)', () => {
  assert.equal(judgeCard(card(STORM), {}, '').filter((x) => x.code === 'xp').length, 0, 'a level at its milestone is fine');
  const f = judgeCard(card(STORM.replace('- **Pays.** The six reach level 2.', '- **Pays.** 30 XP each, and a hero point.')), {}, '');
  assert.ok(only(f, 'error').some((x) => x.code === 'xp' && /milestone only/.test(x.msg)));
});

test("a person's entry says what moves them and what each step gives (core 3), once however often they are named", () => {
  const g = sections().map((s) => (s.id === 'B1/the-gallery' ? { ...s, text: s.text.replace('- **Loses.** Uniforms.\n', '').replace(/- \*\*Each step\.\*\* Friendly: he names[^\n]*\n/, '') } : s));
  const twice = STORM.replace(/- \*\*Pays\.\*\*/, '- **Person · Whistle Sanza.** He wants it back.\n- **Pays.**');
  const f = judgeCard(card(twice), cardContext({ sections: g }), '');
  const att = only(f, 'error').filter((x) => x.code === 'attitude');
  assert.equal(att.length, 1);
  assert.match(att[0].msg, /Whistle Sanza has no Loses and Each step/);
});

// ---------------------------------------------------------------- across a level (bi-a67.68)

import {
  TREASURE, PERMANENT_PRICE, CONSUMABLE_PRICE, CHARACTER_WEALTH, ROADS, treasureFor, gearFor, itemValue, familyOf,
  scaled, scenesByLevel, readShape, countLevels,
} from './card.mjs';

const GM_CORE = path.resolve(ROOT, '..', '..', 'reference', 'srd', 'gm-core');

test("GM Core's treasure, prices and starting wealth are the SRD mirror's, wherever reference/ is present", { skip: !fs.existsSync(path.join(TABLES, 'encounter-and-rewards-math.json')) }, () => {
  const t = JSON.parse(fs.readFileSync(path.join(TABLES, 'encounter-and-rewards-math.json'), 'utf8'));
  for (const [lv, [total, cur, each]] of Object.entries(TREASURE)) {
    const r = t.partyTreasureByLevel[lv];
    assert.deepEqual([total, cur, each], [r.totalValue, r.currency, r.currencyPerAdditionalPC], `treasure at level ${lv}`);
  }
  for (const [lv, sum] of Object.entries(CHARACTER_WEALTH)) assert.equal(sum, t.characterStartingWealthByLevel[lv].lumpSum, `wealth at level ${lv}`);
  const items = path.join(GM_CORE, '1038-building-items.json');
  if (!fs.existsSync(items)) return;
  const text = JSON.parse(fs.readFileSync(items, 'utf8')).text;
  const table = (from, to) => {
    const part = text.slice(text.indexOf(from), to ? text.indexOf(to, text.indexOf(from)) : undefined);
    return Object.fromEntries([...part.matchAll(/^(\d+)\t([\d,]+)\D+([\d,]+) credits/gm)]
      .map((m) => [m[1], [Number(m[2].replace(/,/g, '')), Number(m[3].replace(/,/g, ''))]]));
  };
  const perm = table('Permanent Item Price', 'Consumables');
  const cons = table('Consumable Price');
  for (const [lv, r] of Object.entries(PERMANENT_PRICE)) assert.deepEqual(r, perm[lv], `permanent price at level ${lv}`);
  for (const [lv, r] of Object.entries(CONSUMABLE_PRICE)) assert.deepEqual(r, cons[lv], `consumable price at level ${lv}`);
});

test('the treasure for six, and its three roads, are the figures of the ruling (GM-CORE.md, direction 13)', () => {
  const shares = [1, 2, 3, 4, 5].map((l) => treasureFor(l).share);
  assert.deepEqual(shares, [438, 750, 1250, 2125, 3375]);
  assert.deepEqual([1, 2, 3, 4, 5].map((l) => treasureFor(l).roads.finds), [166, 287, 481, 781, 1238]);
  assert.deepEqual([1, 2, 3, 4, 5].map((l) => treasureFor(l).roads.allowance), [100, 177, 300, 500, 800]);
  assert.equal(treasureFor(1).total, 2625);
  assert.equal(treasureFor(2).currency, 1060);
  assert.equal(treasureFor(1, 4).currency, 400, 'four players add nothing');
  assert.equal(treasureFor(30), null);
  assert.deepEqual(Object.values(ROADS.promotion), [440, 350, 600, 800, 1600, 1900]);
  const one = gearFor(1, 300);
  assert.deepEqual([one.promotion, one.allowance, one.finds, one.findsTarget, one.total], [440, 25, 50, 50, 515]);
  const three = gearFor(3, 6 * 480);
  assert.deepEqual([three.allowance, three.findsTarget, three.total], [350, 481, 1430]);
});

test('an Item piece is priced from its first line, case-blind, and an unpriced one is work to finish', () => {
  assert.equal(itemValue('Two medpatches (commercial), level 1, 30 credits each.').value, 60);
  assert.equal(itemValue('Two medpatches (commercial), Level 1, 30 credits each.').level, 1);
  assert.equal(itemValue('A purse of 1,200 credits, currency.').value, 1200);
  assert.equal(itemValue('A purse of 1,200 credits, currency.').currency, true);
  assert.equal(itemValue('Six pairs of waders, level 1, 20 credits each').value, 120);
  assert.equal(itemValue('Six pairs of waders, level 1, 120 credits').value, 120, 'no "each": the price is the whole line\'s');
  assert.equal(itemValue('An old crossbow, level 2, 300 credits (counted at half)').value, 150);
  assert.equal(itemValue('A strange key').value, null);
  const priced = withPiece('- **Item · A first-aid tin.** Two medpatches (commercial), level 1, 30 credits each.\n  - **Later.** The drain.');
  assert.equal(card(priced).pieces.find((p) => p.kind === 'Item').item.value, 60);
  assert.ok(!judgeCard(card(priced), {}, '').some((f) => f.code === 'item-price'));
  const bare = withPiece('- **Item · A strange key.** It opens something.');
  assert.ok(only(judgeCard(card(bare), {}, ''), 'error').some((f) => f.code === 'item-price'));
});

test('the families of skill, and a shorter level scaled by its evenings', () => {
  assert.equal(familyOf('Athletics'), 'body');
  assert.equal(familyOf('Sailing Lore'), 'knowledge');
  assert.equal(familyOf('Fortitude'), null);
  assert.deepEqual(scaled([5, 6], 1), [5, 6]);
  assert.deepEqual(scaled([5, 6], 0.3), [2, 2]);
  assert.deepEqual(scaled([1, null], 0.3), [1, null]);
  assert.deepEqual(scaled([25, 35], 0.3), [8, 11]);
});

const SHAPE = `| | In the story | Level | What the six are | Evenings, at most |
| --- | --- | --- | --- | --- |
| Episode One | The first day | 1 | Recruits | 3 |
| Episode Two | The second day | 2 | Recruits | 3 |

- **Level 2,** after the storm drain. Somebody chalks a 9 on the hatch.
- **Level 3,** after the third day.
`;

// A made-up book: the Induction, a quiet scene with an item, the storm drain (a severe fight that ends level 1), and
// at level 2 a severe fight straight after it, a card that says the wrong level, and a scene with no card.
const book = () => [
  { id: 'E0', title: 'Episode 0', text: '**The mechanics.** A talk · level 1 · six players\n\n- **Check · The welcome.** Diplomacy, standard (15) · anyone · in the open\n  - **Success, critical success.** A friend.\n  - **Failure and critical failure.** Nothing changes.\n' },
  { id: 'B1/the-gallery', title: 'The gallery', text: GALLERY },
  { id: 'B1.C1.E1.S1', title: 'Scene 1', text: '**The mechanics.** A rest · level 1 · six players\n\n- **Check · The wall.** Athletics, standard (15) · anyone · in the open\n  - **Success, critical success.** Over.\n  - **Failure and critical failure.** Not over.\n- **Item · A first-aid tin.** Two medpatches (commercial), level 1, 30 credits each.\n' },
  { id: 'B1.C1.E1.S11', title: 'Scene 11 · The storm drain', text: STORM, levelAfter: 2 },
  { id: 'B1.C1.E2.S1', title: 'Scene 1 · Again', text: STORM.replace('level 1 · six players', 'level 2 · six players').replace('**The six reach level 2.**', '').replace('- **Pays.** The six reach level 2.', '- **Person · Saba.** She wants her lorry.') },
  { id: 'B1.C1.E2.S2', title: 'Scene 2 · Wrong', text: '**The mechanics.** A talk · level 1 · six players\n\n- **Knows · Something.** Everybody.\n' },
  { id: 'B1.C1.E2.S3', title: 'Scene 3 · Not yet', text: 'No card yet.' },
];

test('scenes by level: the Induction and the chapters, a level ending where the six reach the next', () => {
  const s = scenesByLevel(book());
  assert.deepEqual(s.map((x) => [x.section.id, x.level]), [['E0', 1], ['B1.C1.E1.S1', 1], ['B1.C1.E1.S11', 1],
    ['B1.C1.E2.S1', 2], ['B1.C1.E2.S2', 2], ['B1.C1.E2.S3', 2]]);
  const shape = readShape(SHAPE);
  assert.deepEqual(shape.evenings, { 1: 3, 2: 3 });
  assert.match(shape.marks[2], /chalks a 9/);
});

test('the count of a level: the eleven things, each ok, thin, over or to be read, and it never throws', () => {
  const [one, two] = countLevels(book(), { shape: readShape(SHAPE) });
  assert.equal(one.measures.length, 11);
  const at = (lv, key) => lv.measures.find((x) => x.key === key);
  assert.equal(at(one, 'deed').status, 'ok');
  assert.equal(at(two, 'deed').status, 'thin', 'nothing ends level 2');
  assert.deepEqual([at(one, 'fights').count, at(one, 'fights').want, at(one, 'fights').status], [1, [2, 2], 'thin']);
  assert.ok(at(one, 'people').detail.some((d) => /Whistle Sanza/.test(d)));
  assert.ok(!at(two, 'people').detail.some((d) => /Whistle Sanza/.test(d)), 'a person met before is not new');
  assert.ok(at(two, 'people').detail.some((d) => /Saba/.test(d)));
  assert.equal(at(one, 'rest').status, 'ok', 'the drain comes after a scene with no fight');
  assert.equal(at(two, 'rest').status, 'thin', 'the second peak follows the drain with no rest');
  const gear = at(one, 'gear');
  assert.equal(gear.status, 'thin');
  assert.ok(gear.detail.some((d) => /finds 10 placed of 50/.test(d)));
  assert.ok(at(one, 'checks').detail[0].startsWith('1 of them talk only'));
  assert.match(at(one, 'families').detail[0], /none for/);
  assert.deepEqual(two.uncarded, ['B1.C1.E2.S3']);
  assert.ok(two.mismatched.some((m) => /B1\.C1\.E2\.S2's card says level 1/.test(m)));
  assert.equal(one.scale, 0.3);
});

test('the real DEPTH.md is counted level by level, from level 1', () => {
  const secs = depthSections(read(ROOT, 'DEPTH.md'));
  const shape = readShape(secs.find((s) => s.id === 'B1/the-shape')?.text);
  assert.equal(shape.evenings[1], 3);
  const levels = countLevels(secs, { shape });
  assert.equal(levels[0].level, 1);
  assert.ok(levels.length >= 5);
  for (const l of levels) assert.equal(l.measures.length, 11);
  assert.equal(levels[0].measures.find((x) => x.key === 'deed').status, 'ok');
});

// ---------------------------------------------------------------- a race in machines is not a fight (bi-a67.70)

import { isFight } from './card.mjs';

const machines = (kind, piece) => `**The mechanics.** ${kind} · level 1 · six players

${piece}
  - **Seats.** Each tool's role action.
  - **Wins.** Over the line first.
  - **Net.** The marshals.
`;

test('a race in machines is a contest, and the rest before a peak; a machine fight with foes is a fight, with its threat (bi-a67.70)', () => {
  const relay = card(machines('A race in machines, on Sports Day', '- **Machines · The relay.** The six machines, three laps of the harbour.'));
  assert.equal(relay.pieces[0].machineKind, 'contest');
  assert.equal(isFight(relay.pieces[0]), false);
  const named = card(machines('A day out', '- **Machines · The harbour race.** The six machines against Section Eight\'s.'));
  assert.equal(named.pieces[0].machineKind, 'contest', 'the word in its own name is enough');
  const rigs = card(machines('A fight in machines', '- **Machines · The canal.** Two hired rigs, level 3; the six machines.'));
  assert.equal(rigs.pieces[0].machineKind, 'fight');
  assert.equal(rigs.pieces[0].threat.xp, 160, 'two creatures of level +2 for six');
  const plain = card(machines('A night in machines', '- **Machines · The patrol.** The six machines, out past the breakwater.'));
  assert.equal(plain.pieces[0].machineKind, 'fight', 'with nothing to say otherwise, it stays a fight, so none is hidden');
  assert.equal(isFight(card(STORM).pieces.find((p) => p.kind === 'Fight')), true);

  // Sports Day's shape: a peak, the relay, then another peak. The relay is the rest between them.
  const peak = (id) => ({ id, title: id, text: STORM.replace('- **Pays.** The six reach level 2.', '').replace('**The six reach level 2.**', '') });
  const secs = [
    peak('B1.C3.E5.S1'),
    { id: 'B1.C3.E5.S2', title: 'Sports Day', text: machines('A race in machines, on Sports Day', '- **Machines · The relay.** The six machines, three laps of the harbour.') },
    peak('B1.C3.E5.S3'),
  ];
  const [one] = countLevels(secs, { shape: { evenings: { 1: 10 }, marks: {} } });
  const at = (key) => one.measures.find((x) => x.key === key);
  assert.equal(at('rest').status, 'ok', 'the relay is a scene with no fight');
  assert.equal(at('fights').count, 2, 'the relay is not counted as a fight');
  assert.ok(at('contest').detail.some((d) => /The relay/.test(d)), 'it is counted as a contest');
  const noRelay = countLevels([secs[0], secs[2]], { shape: { evenings: { 1: 10 }, marks: {} } })[0];
  assert.equal(noRelay.measures.find((x) => x.key === 'rest').status, 'thin', 'with no scene between, the second peak has no rest');
});
