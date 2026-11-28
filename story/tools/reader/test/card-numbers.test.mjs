// The numbers on a mechanics card in the reader, from the one parser the check uses (tools/card.mjs, the Paizo Rules
// and Mechanics Agent's), and the pictures of a row that serves two scenes (a fault that agent found, 22 November).
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildModel, parseArt, sceneIds, esc } from '../model.mjs';
import { renderSection } from '../render.mjs';
import { depthSections, parseRecords } from '../../lib.mjs';
import { parseCard, judgeCard, cardContext } from '../../card.mjs';
import { DEPTH, CARDS } from './fixture.mjs';

const SCENE = 'B1.C1.E1.S11';

// The storm drain, written as SCENE-MECHANICS.md writes it out, with its results, Wins and Net.
const STORM = `The water is at the knee.

**To run it.** About twenty minutes.

- **Levers.** The old panel.

**The mechanics.** A fight with a clock, and two groups who would rather talk · level 1 · six players

- **Knows · Natural history.** Whoever sat in natural history this afternoon knows, with no roll, that the
  centipedes come at warmth and run from a hard light.
- **Check · The old panel.** Crafting or Thievery, hard for level 2 (18) ◇ · whoever was in the machine shop · in the open
  - **Critical success.** The sluice opens at once.
  - **Success.** One of the three successes the sluice needs.
  - **Failure and critical failure.** Nothing opens; on a critical failure the panel sparks.
- **Fight · The nest.** Six giant centipedes, level −1 (SF2E's compendium); the tide, a complex hazard of level 2
  ◇.
  - **Ground.** The water is at the knee and rising, a step a round ◇; a brick pipe sends a shot back.
  - **Wins.** The sluice opens, or the nest is driven off.
  - **Net.** The knight's freelances come up the outfall.
- **Person · Whistle Sanza and Nib, of the Salt Dogs.** They want to sit on the load until the tide goes out.
  - **Opens.** They offer a share to forget it. Refused, they try for the outfall.
- **Clue · The bell was for this.** The crates carry the lorry's stamp.
  - **Roads.** One: whoever heard the Banker at the checkpoint this morning.
- **Pays.** The six reach level 2.
`;

const GALLERY = `**Person · Whistle Sanza.** A Salt Dog who sits on a load.

- **Wins.** A fair share.
- **Each step.** Friendly: he names the buyer. Hostile: he runs with the load.
- **Statblock.** Wanted: asked of the NPC Agent.

**Person · Nib.** The Salt Dogs' runner.

- **Statblock.** The NPC Agent's: nib.

**Foe · Giant centipede.** Level −1, with 8 Hit Points and AC 15. **Statblock.** SF2E's compendium: giant centipede.

**Hazard · The tide.** A complex hazard of level 2.

- **Statblock.** Wanted.
`;

const ART = `## 4. The selection

### Places

| What | File | Section | Status |
| --- | --- | --- | --- |
| The storm drain | \`place-the-drain.png\` | ${SCENE} | chosen |
`;

const PLACES = `# Places

## at-flood-tunnel · The drains under the old town
meant: The storm drain, at the knee (${SCENE}).
status: valid
`;

const depth = DEPTH.replace('### The people of Book One', `### The gallery\n\n${GALLERY}\n### The people of Book One`)
  + `\n### Scene 11 · The storm drain\n\n${STORM}`;
const model = () => buildModel({ depth, art: ART, cards: CARDS, places: PLACES });
const mechOf = (m) => m.sections.find((s) => s.id === SCENE).blocks.find((b) => b.t === 'mech');

test('a picture row that serves two scenes gives each of them its picture', () => {
  assert.deepEqual(sceneIds('E1 S5 First Period, E2 S2 The Lesson'), ['B1.C1.E1.S5', 'B1.C1.E2.S2']);
  assert.deepEqual(sceneIds("E1 S6 Kit Issue, S9's hatch"), ['B1.C1.E1.S6', 'B1.C1.E1.S9']);
  assert.deepEqual(sceneIds('E2 S4 The Night Off, S10 The Names Are Still Up'), ['B1.C1.E2.S4', 'B1.C1.E2.S10']);
  assert.deepEqual(sceneIds('E1 S8 The Errand'), ['B1.C1.E1.S8']);
  assert.deepEqual(sceneIds('The whole of Book One'), []);
  // a section named outright, in backticks, beside or instead of the E/S form
  assert.deepEqual(sceneIds('`E0` The Induction, the landing'), ['E0']);
  assert.deepEqual(sceneIds('E1 Cold open, First light `B1.C1.E1/cold-open-first-light`'), ['B1.C1.E1/cold-open-first-light']);
  assert.deepEqual(sceneIds('`B1.C1.E1/cold-open-first-light`, E1 S1 From Up Here'), ['B1.C1.E1/cold-open-first-light', 'B1.C1.E1.S1']);
  assert.deepEqual(sceneIds('`place-x.png` is a file, not a section'), []);
  const art = '## 4. The selection\n\n### Places\n\n| Scene | What | File | Status |\n| --- | --- | --- | --- |\n'
    + "| E1 S6 Kit Issue, S9's hatch | The stores | `place-the-stores.png` | chosen |\n";
  assert.deepEqual(parseArt(art)[0].sections, ['B1.C1.E1.S6', 'B1.C1.E1.S9']);
});

test("a picture waits for her only while it is hers to choose; D153's standing note holds nothing up", () => {
  const head = '## 4. The selection\n\n### Places\n\n| Scene | What | File | Status |\n| --- | --- | --- | --- |\n';
  const row = (status) => parseArt(`${head}| \`E0\` | A place | \`place-x.png\` | ${status} |\n`)[0].herCheck;
  assert.equal(row('chosen with the Boss (round 21, D153; her check before play): no person in it'), false);
  assert.equal(row('her pick wanted'), true);
  assert.equal(row('waiting for her'), true);
  assert.equal(row('her check: a crowd'), true);
  assert.equal(row('chosen'), false);
});

test('the reader and the check judge a card the same way: one parser, one context', () => {
  const raw = depthSections(depth);
  assert.ok(raw.some((s) => s.id === SCENE), 'the storm drain is its own scene');
  const ctx = cardContext({ sections: raw, art: parseArt(ART), places: PLACES, cards: parseRecords(CARDS, 'ledger/cards.md') });
  const expected = judgeCard(parseCard(raw.find((s) => s.id === SCENE).text), ctx, SCENE);
  const mech = mechOf(model());
  assert.deepEqual(mech.findings, expected);
  assert.match(mech.missing, /^Still missing: /);
});

test('each piece of the card keeps its parsed numbers beside its own words', () => {
  const mech = mechOf(model());
  assert.deepEqual(mech.items.map((it) => it.piece && it.piece.kind), ['Knows', 'Check', 'Fight', 'Person', 'Clue', 'Pays']);
  const fight = mech.items[2].piece;
  assert.equal(fight.threat.xp, 180);
  assert.equal(fight.threat.name, 'severe');
  assert.deepEqual(mech.items[3].entries.map((e) => e.name), ['Whistle Sanza', 'Nib']);
  assert.deepEqual(mech.items[2].entries.map((e) => `${e.kind} · ${e.name}`), ['Foe · Giant centipede', 'Hazard · The tide']);
});

test('the card shows the numbers worked out, the four results in colour, the gallery in place, and what it lacks', () => {
  const m = model();
  const html = renderSection(m.sections.find((s) => s.id === SCENE));
  assert.match(html, /<span class="chip skill">Crafting<\/span><span class="chip skill">Thievery<\/span><span class="chip dc">DC 18 · hard<\/span>/);
  assert.match(html, /<span class="chip">rolled in the open<\/span>/);
  assert.match(html, /<span class="chip threat threat-severe">180 XP · severe for six<\/span>/);
  assert.match(html, /<span class="chip">1 road to it<\/span>/, 'the roads are counted, and reading judges how many is enough');
  assert.match(html, /<span class="chips" data-ui>/, 'the chips are furniture, so no mark is anchored to them');
  for (const lead of ['critical-success', 'success', 'failure-and-critical-failure']) assert.match(html, new RegExp(`<li data-lead="${lead}">`));
  assert.match(html, /<details class="entry" data-ui><summary><span class="entry-kind">Person<\/span> Whistle Sanza<\/summary>/);
  assert.match(html, /<details class="entry" data-ui><summary><span class="entry-kind">Hazard<\/span> The tide<\/summary>/);
  const mech = mechOf(m);
  assert.ok(html.includes(`<details class="card-missing" data-ui><summary>${esc(mech.missing)}</summary>`));
  for (const f of mech.findings) assert.ok(html.includes(esc(f.msg)), f.msg);
  assert.match(html, /<span class="finding-tag">Waiting<\/span>/);
});

test('a card with nothing missing shows no line under it', () => {
  const html = renderSection({ ...model().sections.find((s) => s.id === SCENE), blocks: [{ ...mechOf(model()), findings: [], missing: '' }] });
  assert.doesNotMatch(html, /card-missing/);
});
