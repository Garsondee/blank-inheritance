// The drain's fights and people, and the fitter on the wall (28 November 2026; card bi-lh3), from the Paizo Rules and
// Mechanics Agent's proposal (story/proposals/bi-lh3-fight-and-people.md, 79f76d0d), put into DEPTH.md with its open
// points decided:
//  - Nib stays at level 0: a goblin of fifteen with a boat-hook, below the six, and Sanza at 1.
//  - The hard light that holds one centipede stays: the scene's own fact ("run from a hard light") as one sentence of
//    rule, and one light for one centipede, so that it is a lever for one recruit and not the whole answer.
//  - The missed shot that comes back in the pipe stays: it is what the range's recruit "can say before a freelance
//    finds out", made playable, and it is rolled once, against the nearest in its line.
//  - The proposal's other open points stay as written: the water's difficult terrain, the tide's step every three
//    rounds, the centipede that goes up into the machinery below half, the sleepers' break, the gallery's wins and
//    losses, and the fitter keeping to herself what is not on her sheet.
//  - The freelances stay in the Net, unstatted: the scene's fight is the centipedes, and a fight with the company is its
//    bad way, in a flooding room, on the first night; an extreme fight there for six recruits at level 1 is not the
//    evening the scene is built for. If the table makes it, the Net ends it.
// The gallery's "Statblock. Wanted" lines name what is wanted, and not who makes it (N054).
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
const lines = lf(raw).split('\n');

const prop = lf(fs.readFileSync(`${ROOT}proposals/bi-lh3-fight-and-people.md`, 'utf8'));
const blocks = [...prop.matchAll(/```md\n([\s\S]*?)\n```/g)].map((m) => m[1].replace(/ ◇/g, '').replace(/◇ ?/g, '').split('\n'));
if (blocks.length !== 3) problems.push(`the proposal has ${blocks.length} md blocks, not 3`);
const [flood, gallery, slack] = blocks;

// no team words in DEPTH.md (N054)
const fixLine = (block, from, to) => {
  const i = block.findIndex((l) => l.includes(from));
  if (i < 0) { problems.push(`not in the block: ${from}`); return; }
  block[i] = block[i].replace(from, to);
};
if (gallery) {
  fixLine(gallery, 'Wanted: asked of the NPC Agent (an orc with a club, level 1).', 'Wanted: an orc with a club, level 1.');
  fixLine(gallery, 'Wanted: asked of the NPC Agent (a goblin with a boat-hook, level 0).', 'Wanted: a goblin with a boat-hook, level 0.');
}

// the proposal is wrapped at 116; DEPTH.md at 114: rewrap every paragraph and list item under its own indent
const rewrap = (block) => {
  const out = []; let cur = null;
  const flush = () => { if (cur) out.push(...wrap(`${'X'.repeat(cur.lead.length)}${cur.text}`, cur.hang).replace(/^X*/, cur.lead).split('\n')); cur = null; };
  for (const l of block) {
    const m = /^(\s*)(- )(.*)$/.exec(l);
    if (m) { flush(); cur = { lead: m[1], hang: m[1] + '  ', text: `- ${m[3]}` }; }
    else if (!l.trim()) { flush(); out.push(l); }
    else if (cur) cur.text += ` ${l.trim()}`;
    else cur = { lead: '', hang: '', text: l.trim() };
  }
  flush();
  return out;
};
for (const b of [flood, gallery, slack]) if (b) b.splice(0, b.length, ...rewrap(b));

const at = (pred, what) => {
  const hits = lines.map((l, i) => (pred(l) ? i : -1)).filter((i) => i >= 0);
  if (hits.length !== 1) { problems.push(`${what}: found ${hits.length} times`); return -1; }
  return hits[0];
};
// Flood Tunnel Clearance: the pieces, before its Place piece
{
  const i = at((l) => l.startsWith('- **Place · The drains under the old town.**'), 'the drain\'s Place piece');
  if (i >= 0 && flood) lines.splice(i, 0, ...flood);
}
// Slack Water: the fitter, before its Place piece
{
  const i = at((l) => l.startsWith('- **Place · The stretch of sea wall.**'), 'the sea wall\'s Place piece');
  if (i >= 0 && slack) lines.splice(i, 0, ...slack);
}
// The gallery: Whistle Sanza, Nib and the giant centipede, after Dame Ottoline Marsh
{
  const i = at((l) => l.startsWith('**Person · Doctor Mordant.** The island\'s head of Medical'), 'the gallery\'s Doctor Mordant');
  if (i >= 0 && gallery) {
    if (lines[i - 1] !== '') problems.push('no blank line before Doctor Mordant\'s entry');
    else lines.splice(i, 0, ...gallery, '');
  }
}
if ([flood, gallery, slack].some((b) => b && b.some((l) => l.length > 114))) problems.push('a piece has a line over 114 characters');
if (/◇|NPC Agent|Rules Agent|Plot Agent/.test([flood, gallery, slack].flat().join('\n'))) problems.push('a mark or a team word is left in a piece');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-rooms-e1-e2-fight.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
const text = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
console.log('  DEPTH.md');
console.log('Now: node tools/plot.mjs check; node tools/plot.mjs card <section>');
