// node --test story/tools/card-rooms.test.mjs
// R1: a scene's rooms table (its story) and its card's Place piece (its mechanics) agree (design/stagecraft/rooms.md
// §8.2, rooms-rules.md §2). A made-up house, keyed the way those pages write a place. R1 judges the form, never the
// story (C155), and only ever warns (her yes, C149).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCard, cardContext, judgeCard, readRoomsTables, readHidden, refsIn, floorsOf, ROOM_PARTS,
} from './card.mjs';

const HOUSE = `A test house's story.

| Room | Floor | What is there | Who is there | What happens | Leads to | To find | Starts |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **The shop** | Ground | A counter | The keeper | Nothing much | The stair | Nothing | discovered |
| **The stair** | Every floor | The one stair | Nobody | It burns | The shop; the loft; the cellar | Nothing | discovered |
| **The loft** | First | Boxes | Nobody | The smoke gathers | The stair | The box | found by going in |
| **The cellar** | Cellar | A press | Nobody | The heat rises | The stair; the yard, by the trapdoor (hidden) | The press | discovered |
| **The yard** | Outside | Barrels | Nobody | The way out | The cellar, by the trapdoor | Nothing | hidden |

**To run it.** Twenty minutes.

**The mechanics.** A search with a clock · level 1 · six players

- **Knows · The trapdoor.** Whoever worked the docks knows it.
- **Check · The press.** Crafting or Society, standard (15) · whoever investigates · in secret
  - **Critical success.** The whole story of the press.
  - **Success.** Its maker.
  - **Failure.** Nothing.
  - **Critical failure.** A false lead.
- **Fight · The blaze.** The fire, a complex hazard of level 1.
  - **Ground.** The house.
  - **Wins.** Everybody out.
- **Place · The test house.** Three floors and five rooms; a round is the fire's, about a minute.
  - **The shop.**
    - **Notice.** The keeper.
  - **The stair.** Nothing to find.
  - **The loft.** Nothing to find.
  - **The cellar.**
    - **Hidden.** The trapdoor: Perception, standard (15), found by searching; or Knows · The trapdoor.
    - **Investigate.** Check · The press.
    - **Environment.** Hazard · The fire, last of all.
  - **The yard.**
    - **Hidden.** The yard: found through the trapdoor; or Knows · The trapdoor.
`;

const GALLERY = `**Person · The keeper.** Keeps the shop.

- **Wins.** Custom.
- **Loses.** Fire.
- **Each step.** Friendly: a key. Hostile: the door shut.
- **Statblock.** Wanted.

**Person · The lodger.** Rents the loft.

- **Wins.** Quiet.
- **Loses.** Noise.
- **Each step.** Friendly: a word. Hostile: none.

**Group · The dockers.** The men on the quay.

**Hazard · The fire.** A complex hazard of level 1.

- **Statblock.** Wanted.
`;

const ctx = () => cardContext({ sections: [{ id: 'B9/the-gallery', title: 'The gallery', text: GALLERY }] });
const card = (text) => { const c = parseCard(text); assert.ok(c, 'a card was found'); return c; };
const r1 = (text, context = ctx()) => judgeCard(card(text), context, '').filter((f) => f.rule === 'R1');
const says = (text, re, code) => r1(text).some((f) => (!code || f.code === code) && re.test(f.msg));
const YARD_LINE = /  - \*\*The yard\.\*\*\n    - [^\n]*\n/;

test('R1 reads a rooms table: labels, floors, ways (hidden or not), what to find, and how each room starts', () => {
  const [t] = readRoomsTables(HOUSE);
  assert.deepEqual(t.rows.map((r) => r.label), ['The shop', 'The stair', 'The loft', 'The cellar', 'The yard']);
  assert.deepEqual(t.rows.map((r) => r.hidden), [false, false, false, false, true]);
  const way = t.rows[3].ways.find((w) => w.hidden);
  assert.deepEqual([way.to, way.by], ['the yard', 'the trapdoor']);
  assert.deepEqual(floorsOf(t.rows).sort(), ['cellar', 'first', 'ground'], '"Every floor" and "Outside" add no floor');
  const old = readRoomsTables([
    '| Room | What is there | Who is there | What happens | Connects to | What can be searched | Starts |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    '| **The back room** | A list | Nobody | A drawer | The floor; the back door | The list | hidden, *proposed* as glimpsed |',
  ].join('\n'));
  assert.equal(old[0].rows[0].label, 'The back room');
  assert.equal(old[0].rows[0].hidden, true, "C144's columns are read as Leads to and To find");
  assert.deepEqual(readRoomsTables('| Name | Level |\n| --- | --- |\n| A | 1 |\n'), [], 'a table not about rooms is no rooms table');
  assert.deepEqual(card(HOUSE).roomsTables.length, 1, 'the card carries the story\'s table');
});

test("R1 reads a room's Hidden part thing by thing, an \"or\" carrying on the thing before, and the pieces it names", () => {
  assert.deepEqual(readHidden('The coal door: Perception, standard (18), found by searching; or Knows · The coal door; the slip: Thievery, hard (17).'), [
    { name: 'The coal door', finder: 'Perception, standard (18), found by searching; or Knows · The coal door' },
    { name: 'the slip', finder: 'Thievery, hard (17)' },
  ]);
  assert.deepEqual(refsIn('Seen by Person · Mr. Nezu, or Hazard · The fire.'),
    [{ kind: 'Person', name: 'Mr. Nezu' }, { kind: 'Hazard', name: 'The fire' }]);
  assert.deepEqual(ROOM_PARTS, ['Hidden', 'Investigate', 'Magic', 'Environment', 'Notice']);
});

test('R1: a rooms table and a Place piece that agree give no warning', () => {
  assert.deepEqual(r1(HOUSE), []);
  const place = card(HOUSE).pieces.find((p) => p.kind === 'Place');
  assert.deepEqual([place.rooms.said, place.rooms.floors, place.round, place.danger], [5, 3, "the fire's, about a minute", 'fire']);
});

test('R1 test 1: the same rooms, with the same labels, in the same order, and the counts the first line gives', () => {
  assert.ok(says(HOUSE.replace(YARD_LINE, ''), /does not key "The yard"/, 'rooms'));
  const renamed = HOUSE.replace('  - **The loft.** Nothing to find.', '  - **The attic.** Nothing to find.');
  assert.ok(says(renamed, /does not key "The loft"/));
  assert.ok(says(renamed, /keys "The attic", which the rooms table does not have/));
  const swapped = HOUSE.replace('  - **The stair.** Nothing to find.\n  - **The loft.** Nothing to find.',
    '  - **The loft.** Nothing to find.\n  - **The stair.** Nothing to find.');
  assert.ok(says(swapped, /in another order/));
  assert.ok(says(HOUSE.replace('Three floors', 'Four floors'), /says 4 floors, and the rooms table stands on 3/));
  assert.ok(says(HOUSE.replace('  - **The loft.** Nothing to find.', '  - **The loft.**'), /The loft gives nothing/));
  assert.ok(says(HOUSE.replace('    - **Environment.**', '    - **Search.**'), /"Search", which is not one of a room's parts/));
  assert.ok(says(HOUSE.replace(/\| Room[\s\S]*?\n\n/, ''), /the scene's story has no rooms table/));
  assert.ok(says(HOUSE.replace(/- \*\*Place · [\s\S]*$/, ''), /its card no Place piece/));
});

test('R1 test 2: every room that starts hidden, and every hidden way, has a Hidden entry that says what finds it', () => {
  assert.ok(says(HOUSE.replace(/    - \*\*Hidden\.\*\* The trapdoor[^\n]*\n/, ''),
    /The cellar's way to the yard, by the trapdoor, is hidden/, 'rooms-hidden'));
  assert.ok(says(HOUSE.replace(/    - \*\*Hidden\.\*\* The yard[^\n]*\n/, ''), /The yard starts hidden, and no Hidden entry says what finds it/));
  const FINDER = 'The trapdoor: Perception, standard (15), found by searching; or Knows · The trapdoor.';
  assert.ok(says(HOUSE.replace(FINDER, 'The trapdoor: behind the press.'), /The cellar's The trapdoor does not say what finds it/));
  assert.ok(says(HOUSE.replace('or Knows · The trapdoor.\n    - **Investigate', 'or Knows · The old map.\n    - **Investigate'),
    /Knows · The old map, which the card does not have/));
  const hider = HOUSE.replace(FINDER, "The trapdoor: Person · The keeper, the hider's Stealth DC.");
  assert.ok(!says(hider, /does not say what finds it/), "a hider's Stealth DC is a finder");
  assert.ok(says(HOUSE.replace(FINDER, "The trapdoor: Person · Mrs. Hara, the hider's Stealth DC."), /Person · Mrs. Hara, which the gallery does not have/));
  assert.ok(says(HOUSE.replace('The trapdoor: Perception', 'The wine rack: Perception'), /The wine rack is not named in the rooms table's The cellar/));
});

test("R1 test 3: a Hidden DC is judged against GM Core like every other DC, by the check's own rule", () => {
  const wrong = judgeCard(card(HOUSE.replace('Perception, standard (15), found', 'Perception, standard (18), found')), ctx(), '');
  assert.ok(wrong.some((x) => x.severity === 'error' && x.code === 'dc' && x.piece === 'Place · The test house'));
  const far = judgeCard(card(HOUSE.replace('Perception, standard (15), found', 'Perception, DC 30, found')), ctx(), '');
  assert.ok(far.some((x) => x.severity === 'error' && x.code === 'dc-range' && x.piece === 'Place · The test house'));
});

test('R1 test 4: every Investigate is a Check of this card, rolled in secret', () => {
  assert.ok(says(HOUSE.replace('whoever investigates · in secret', 'whoever investigates · in the open'), /not rolled in secret/, 'rooms-investigate'));
  assert.ok(says(HOUSE.replace('**Investigate.** Check · The press.', '**Investigate.** Check · The safe.'), /Check · The safe, which the card does not have/));
  assert.ok(says(HOUSE.replace('**Investigate.** Check · The press.', '**Investigate.** The press.'), /names no Check/));
});

test('R1 test 5: every name under Notice is a Person or Foe with a Statblock line', () => {
  const notice = (to, context) => r1(HOUSE.replace('**Notice.** The keeper.', to), context).filter((f) => f.code === 'rooms-notice').map((f) => f.msg).join('\n');
  assert.match(notice('**Notice.** The keeper and Mrs. Hara.'), /"Mrs. Hara", and the gallery has no Person or Foe/);
  assert.match(notice('**Notice.** The lodger.'), /The lodger, who has no Statblock line/);
  assert.match(notice('**Notice.** The dockers; a crowd.'), /The dockers, a Group/);
  assert.equal(notice('**Notice.** The keeper; a crowd.'), '', '"a crowd" is a mark, not a name');
  assert.equal(notice('**Notice.** The keeper (asleep, and so unconscious: −4 to Perception).'), '', 'a remark in brackets is not a name');
  assert.equal(notice('**Notice.** Mrs. Hara.', {}), '', 'with no gallery to judge by, names are not judged');
});

test('R1 test 6: the first line says what a round is, and a danger round names something the card has', () => {
  assert.ok(says(HOUSE.replace("; a round is the fire's, about a minute", ''), /does not say what a round is/, 'rooms-round'));
  assert.ok(says(HOUSE.replace("a round is the fire's", "a round is the flood's"), /no Hazard, fight hazard or subsystem called "flood"/));
  assert.deepEqual(r1(HOUSE.replace("a round is the fire's, about a minute", 'a round is ten minutes')).filter((f) => f.code === 'rooms-round'), []);
});

test("R1 test 7: the rooms table holds no skill with a DC: that is the card's", () => {
  assert.ok(says(HOUSE.replace('| The press | discovered |', '| The press, Crafting, DC 16 | discovered |'),
    /The cellar has "Crafting, DC 16" in To find/, 'rooms-story'));
});

test('R1 only ever warns (C149): nothing it finds stops a scene being stamped', () => {
  const broken = HOUSE.replace(YARD_LINE, '').replace("; a round is the fire's, about a minute", '')
    .replace('**Investigate.** Check · The press.', '**Investigate.** The press.')
    .replace('| The press | discovered |', '| The press, Crafting, DC 16 | discovered |');
  const f = r1(broken);
  assert.ok(f.length >= 4, `${f.length} warnings`);
  assert.ok(f.every((x) => x.severity === 'warning'));
});
