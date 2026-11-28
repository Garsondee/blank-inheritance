// The Place pieces of three scenes, for rooms mode (28 November 2026; card bi-lh3), from the Paizo Rules and Mechanics
// Agent's proposal (story/proposals/bi-lh3-place-pieces.md, be47b34a), put into DEPTH.md with its open points decided:
//  - Check · The screen stays. It gives the room behind the screen a roll while the queue turns, and it says only
//    what the scene already says (the screen is new this spring); it is a crumb, not a fourth road to what irregular
//    means, so the clue's three roads stand.
//  - The sheen and the survey marks stop at what can be seen, with the rest only on a critical success: what is seen
//    (the gulls keep off; the pier has risen) is never the secret (what gathers over the Sap; the ship under the Rock).
//  - No Knows ties the sea wall crate's grey stain to the drain's paste: a player who saw both can say so, and that is
//    good roleplay, not a roll.
//  - Nothing reveals what was in the crate, or a little one: confirmed, as the scenes keep them back.
//  - The sheen's Environment line no longer names "the gauges", which are the fitter's, for mooring rings.
// Intake Medicals is sealed (C121): its card gains the two pieces before its Pays, and nothing else in it changes.
import fs from 'node:fs';
import path from 'node:path';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
let lines = lf(raw).split('\n');

const prop = lf(fs.readFileSync(`${ROOT}proposals/bi-lh3-place-pieces.md`, 'utf8'));
const blocks = [...prop.matchAll(/```md\n([\s\S]*?)\n```/g)].map((m) => m[1]
  .replace(/ ◇/g, '').replace(/◇ ?/g, '')
  .split('\n'));
if (blocks.length !== 3) problems.push(`the proposal has ${blocks.length} md blocks, not 3`);
const [intake, flood, slack] = blocks;
const swapIn = (block, from, to) => {
  const i = block.findIndex((l) => l.includes(from));
  if (i < 0) { problems.push(`not in the block: ${from}`); return; }
  block[i] = block[i].replace(from, to);
};
if (slack) swapIn(slack, 'The sheen: the gauges find nothing wrong with the water or the air.',
  'The sheen: nothing wrong with the water or the air that anybody');
if (slack) {
  const i = slack.findIndex((l) => l.includes('nothing wrong with the water or the air that anybody'));
  if (i >= 0) slack.splice(i + 1, 0, '      can measure.');
}

// the proposal is wrapped at 116; DEPTH.md at 114: rewrap each list item under its own indent
const rewrap = (block) => {
  const out = []; let cur = null;
  const flush = () => { if (cur) out.push(...wrap(`${'X'.repeat(cur.lead.length)}${cur.text}`, cur.hang).replace(/^X*/, cur.lead).split('\n')); cur = null; };
  for (const l of block) {
    const m = /^(\s*)(- )(.*)$/.exec(l);
    if (m) { flush(); cur = { lead: m[1], hang: m[1] + '  ', text: `- ${m[3]}` }; }
    else if (cur && l.trim()) cur.text += ` ${l.trim()}`;
    else { flush(); out.push(l); }
  }
  flush();
  return out;
};
for (const b of [intake, flood, slack]) if (b) b.splice(0, b.length, ...rewrap(b));
const at = (pred, what) => { const i = lines.findIndex(pred); if (i < 0) problems.push(`not found: ${what}`); return i; };
const count = (pred) => lines.filter(pred).length;

// Intake Medicals: the two pieces, before its Pays
{
  const pays = (l) => l === '- **Pays.** Nothing in the rules. The scene pays knowledge, and, to a hidden recruit, an ally.';
  if (count(pays) !== 1) problems.push(`Intake Medicals' Pays found ${count(pays)} times`);
  const i = at(pays, 'Intake Medicals\' Pays');
  if (i >= 0 && intake) lines.splice(i, 0, ...intake);
}
// Flood Tunnel Clearance: its card, after To run it, before the level mark
{
  const mark = (l) => l === '**The six reach level 2.**';
  const i = at(mark, 'the level 2 mark');
  if (i >= 0 && flood) {
    if (lines[i - 1] !== '' || !lines[i - 2].includes('face for the whole Book.')) problems.push('the drain\'s Kept back is not just above the level 2 mark');
    else lines.splice(i, 0, ...flood, '');
  }
}
// Slack Water: its card, after To run it, before the Night Off
{
  const next = (l) => l === '### Scene 4 · The Night Off';
  const i = at(next, 'the Night Off');
  if (i >= 0 && slack) {
    if (lines[i - 1] !== '' || !lines[i - 2].includes('(S-crates).')) problems.push('Slack Water\'s Kept back is not just above the Night Off');
    else lines.splice(i, 0, ...slack, '');
  }
}
const long = lines.filter((l) => l.length > 118 && !l.startsWith('|'));
if ([intake, flood, slack].some((b) => b && b.some((l) => l.length > 114))) problems.push('a piece has a line over 114 characters');
if (/◇/.test([intake, flood, slack].flat().join('\n'))) problems.push('a ◇ is left in a piece');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-rooms-e1-e2-place.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
const text = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
console.log(`  DEPTH.md (${long.length} long lines outside tables)`);
console.log('Now: node tools/plot.mjs check; node tools/plot.mjs card <section>');
