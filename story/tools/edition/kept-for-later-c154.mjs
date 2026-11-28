// Kept for later, by standing order (28 November 2026; C154, D194). Her answer to the gem list: she keeps the ideas,
// "either as drafts of future elements or as wholesale notes", and makes it a standing order to keep a record of them,
// organized and summarized, each with its depth, its implications and how it might shake up events. DEPTH.md's last
// section is rebuilt by subject from kept-for-later-c154/section.md: every idea of the gem list's lost and waiting
// piles, her new ones (what a beaten Child leaves, Mother on a museum shelf, Cheliax, the Lance in the mountains the
// first time), and the six entries that were there, moved word for word. Her answers to the four questions are
// carried: the Rock is black marble, "like obsidian" (Part One, sections 3 and 5, Book Two's ride down, D33 and its
// card), and Minkai stays isolationist (G-minkai). PROTOCOL's far-off idea gets the standing order's form.
// No sealed section is touched.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const problems = [];
const files = new Map();
const get = (f) => (files.has(f) ? files.get(f) : lf(fs.readFileSync(f, 'utf8')));
const starts = (l) => /^\s*(- |\d+\. )/.test(l);
function find(file, anchor) {
  const text = get(file);
  const lines = text.split('\n');
  const hits = [...text.matchAll(wordsRe(anchor))];
  if (hits.length !== 1) { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" found ${hits.length} times`); return null; }
  const at = text.slice(0, hits[0].index).split('\n').length - 1;
  let a = at; while (a > 0 && lines[a - 1].trim() && !starts(lines[a])) a -= 1;
  let b = at + 1; while (b < lines.length && lines[b].trim() && !starts(lines[b])) b += 1;
  return { lines, a, b };
}
function swap(file, anchor, from, to) {
  const p = find(file, anchor); if (!p) return;
  const { lines, a, b } = p;
  const old = lines.slice(a, b).join(' ').replace(/\s+/g, ' ').trim();
  if (old.split(from).length !== 2) { problems.push(`${path.basename(file)}: "${from.slice(0, 60)}" is not once in its paragraph`); return; }
  const item = /^(\s*)(- |\d+\. )/.exec(lines[a]);
  const hang = item ? item[1] + ' '.repeat(item[2].length) : '';
  const lead = item ? item[1] : '';
  const wrapped = wrap(`${'X'.repeat(lead.length)}${old.replace(from, to)}`, hang).replace(/^X*/, lead);
  lines.splice(a, b - a, ...wrapped.split('\n'));
  files.set(file, lines.join('\n'));
}
function after(file, anchor, para) {
  const p = find(file, anchor); if (!p) return;
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...wrap(para).split('\n'));
  files.set(file, p.lines.join('\n'));
}
// one exact text, once in the file, swapped where it stands
function once(file, from, to) {
  const t = get(file);
  const n = t.split(from).length - 1;
  if (n !== 1) { problems.push(`${path.basename(file)}: "${from.slice(0, 60)}" found ${n} times`); return; }
  files.set(file, t.split(from).join(to));
}
// inside one ledger record only
function inRecord(file, id, from, to) {
  const t = get(file);
  const a = t.indexOf(`\n## ${id} · `);
  const b = a < 0 ? -1 : t.indexOf('\n## ', a + 5);
  const rec = a < 0 ? '' : t.slice(a, b < 0 ? t.length : b);
  if (a < 0 || rec.split(from).length !== 2) { problems.push(`${path.basename(file)}: ${id}: "${from.slice(0, 50)}" not found once`); return; }
  files.set(file, t.slice(0, a) + rec.replace(from, to) + (b < 0 ? '' : t.slice(b)));
}
const DEPTH = `${ROOT}DEPTH.md`;

// ================================================================ the Rock is black marble, "like obsidian"
swap(DEPTH, 'The stone that the ship pushed aside had to go somewhere. It burst up out of the bay in a single violent eruption:',
  'a black island of volcanic glass, very hard and very tough, cold and dry, on which nothing would grow.',
  'a black island of marble, as dark and as glassy as obsidian, very hard and very tough, cold and dry, on which nothing would grow.');
after(DEPTH, 'The stone that the ship pushed aside had to go somewhere. It burst up out of the bay in a single violent eruption:',
  '(The stone. Black marble, as glassy as obsidian: no other stone on Golarion is quite like it. It is what the ship\'s coming made of the sea bed.)');
swap(DEPTH, 'Under the Rock the ship went on healing, as the makers\' things do, with nowhere to go.',
  'grew up through the black glass like roots looking for light.', 'grew up through the black marble like roots looking for light.');
swap(DEPTH, '(Whoever put a hand on the door at pump watch knows the black glass of the upper half',
  'the black glass of the upper half', 'the black marble of the upper half');

// ================================================================ Kept for later, rebuilt by subject
{
  const t = get(DEPTH);
  const H = '\n## Kept for later: your words, waiting for their scenes\n';
  const at = t.indexOf(H);
  if (at < 0 || t.indexOf(H, at + 1) >= 0) problems.push('DEPTH.md: Kept for later not found once');
  else {
    const lines = t.slice(at + 1).replace(/\n+$/, '').split('\n');
    const entries = new Map();
    let cur = null;
    for (let i = 1; i < lines.length; i += 1) {
      const l = lines[i];
      if (l.startsWith('**') && lines[i - 1] === '') { cur = []; entries.set(/^\*\*(.+?)\*\*/.exec(l)[1], cur); }
      if (cur) cur.push(l);
    }
    const tpl = lf(fs.readFileSync(path.join(HERE, 'kept-for-later-c154', 'section.md'), 'utf8')).replace(/\n+$/, '').split('\n');
    const used = new Set();
    const out = [];
    for (const l of tpl) {
      const m = /^\{\{entry: (.+)\}\}$/.exec(l);
      if (m) {
        const e = entries.get(m[1]);
        if (!e) { problems.push(`Kept for later: no entry "${m[1]}"`); continue; }
        while (e.length && e[e.length - 1] === '') e.pop();
        out.push(...e); used.add(m[1]);
      } else if (!l.trim() || /^#/.test(l)) out.push(l);
      else out.push(...wrap(l).split('\n'));
    }
    for (const k of entries.keys()) if (!used.has(k)) problems.push(`Kept for later: the entry "${k}" was not placed`);
    if (entries.size !== 6) problems.push(`Kept for later: ${entries.size} entries found, not 6`);
    files.set(DEPTH, `${t.slice(0, at + 1)}${out.join('\n')}\n`);
  }
}

// ================================================================ the ledger
const CARDS = `${ROOT}ledger/cards.md`;
once(CARDS, 'is: The black island of volcanic glass at Kurose, over the second ship.\n', 'is: The black island of marble, as glassy as obsidian, at Kurose, over the second ship.\n');
once(CARDS, 'told: P1.3, P1.5\nnot: black marble\n', 'told: P1.3, P1.5\n');
const DEC = `${ROOT}ledger/decisions.md`;
inRecord(DEC, 'D33', 'eruption of black volcanic glass.', 'eruption of black marble, as glassy as obsidian: an unusual stone, and effectively fictional (C154).');
inRecord(DEC, 'D33', '\nfrom: N036\n', '\nfrom: N036, C154\n');
{
  const t = get(DEC);
  if (t.includes('\n## D194 ')) problems.push('D194 is already in decisions.md');
  else files.set(DEC, `${t.replace(/\n+$/, '')}\n\n## D194 · Her ideas are kept by standing order, organized, summarized, and with their depth\nsays: A standing order: her story ideas are kept as a record, organized and summarized, so that it stays logically ordered and does not grow too big, and each is written to preserve the idea's depth and complexity, its implications, and how it might shake up events, so that it can be rebuilt later without losing anything important. Where its place in the story is certain, it goes in as a scene; otherwise it is kept as a note. The record is DEPTH.md's last section, Kept for later (D174), grouped by subject, with her words quoted where they matter and checked; her full words stay in the rants archive and her story talk.\ntopic: method\nfrom: C154\nin: doc:DEPTH.md, doc:ledger/PROTOCOL.md\nstatus: fixed\n`);
}
inRecord(`${ROOT}ledger/golarion.md`, 'G-minkai', 'The Empress\'s bell on the hill is Shizuru\'s.',
  'The Empress\'s bell on the hill is Shizuru\'s. Minkai is isolationist, and the Directorate is a thorn in its side: it was allowed the Rock only because it told the court the truth, that Kurose would be the site of the next eruption of exotic matter (C154). Minkai\'s fey and kami live inside its society, and are treated with more respect than elsewhere, so tensions are low, except where industry wounds the edge of the First World (C148).');
swap(`${ROOT}ledger/PROTOCOL.md`, '9. **A far-off idea** (D174): if it belongs to a scene that will not be written for a long time,',
  '**A far-off idea** (D174): if it belongs to a scene that will not be written for a long time, copy her words into DEPTH.md\'s last section, Kept for later, by script from the rants archive and never retyped, with where it will go and what the ledger holds of it. When the scene is written, mark the entry done.',
  '**A far-off idea** (D174, D194): if it belongs to a scene that will not be written for a long time, it goes into DEPTH.md\'s last section, Kept for later, by script, under its subject. Its entry says what the idea is, in her words where they matter (quoted word for word, and checked with `tools/quotes.mjs`), what it would change and set going, where it will go, and what the ledger holds of it. Entries are summarized, so that the section stays in order and does not grow too big, and never thinned: the idea\'s depth, its implications and its open questions stay. Where its place in the story is certain, write it as a scene instead. When the scene is written, mark the entry done.');
{
  const N = `${ROOT}ledger/notes.md`;
  const t = get(N);
  if (t.includes('\n## C154 ')) problems.push('C154 is already in notes.md');
  else files.set(N, `${t.replace(/\n+$/, '')}\n\n${[
    '## C154 · Her answer to the gem list: the ideas kept, a standing order to keep them, and old ideas that stand after all',
    'when: 28 Nov 2026',
    'where: two messages of hers to the Plot Agent, answering the gem list (proposals/gems-2026-11-28.md): her reply to six of its stale ideas and to its thought about Cheliax, with a standing order between them; and, mid-turn, her answers to the four questions that closed its reply',
    'summary: She keeps the ideas: "take as much as possible from the good ideas I had and the ones you feel more confident address gaps in the DEPTH.md and add them to the file, either as drafts of future elements or as wholesale notes somewhere", and makes it a standing order (D194) to keep a record of them, organized and summarized by the Plot Agent, with each idea\'s depth, implications and effect on events. Two ideas called stale stand after all: the Lance\'s mountain exercise is its excuse the first time, beside the count and her two reasons ("It doesn\'t have to be one or the other, it can be an additional idea on top or alongside. We need to bear that in mind during future narrative ripple edits."), and the six eclipse the founders while working with them. Claimants, and Anabala running Gen Two, stay stale. New: a beaten Child falls apart into inactive nanomachines swept back into the Watcher, so there is never a body to study, and taking one with a stasis-like spell becomes a goal at the six\'s own scale; Mother\'s processor, pulled out by a looter after the First Impact, wakes on a museum shelf beside a battery, and the museum thinks it is haunted; and Cheliax\'s undead troopers arrive with Baldwin\'s fingerprints on them ("absolutely perfect"), which she took further with the Boss the same day (C153): they are his agents, sent to weaken the island. Her answers to the four: Manako is kind and driven at once; Minkai stays isolationist; the Rock is black marble, "like obsidian. Unusual and effectively fictional."; and the trail of chemicals back to Manako stays. "Yes to everything else."',
    'words: 2026-11-28 · word for word in the rants archive under that date, the fifth and sixth entries; the story talk also in sources/S002.md, the third and fourth entries of that date',
    'status: open',
    'did: Her words archived and filed, and her taste file updated (her ideas kept by standing order; an older idea is not stale because a newer one came; the founders eclipsed and allies; Cheliax; what a beaten Child leaves; Minkai closed; the Rock black marble; Manako kind and driven). Kept for later is rebuilt by subject under D194 (tools/edition/kept-for-later-c154.mjs), with every idea of the gem list\'s lost and waiting piles and her new ones, and its six entries kept word for word. The Rock is black marble in Part One, sections 3 and 5, Book Two\'s ride down, D33 and its card. G-minkai is isolationist, with its fey. PROTOCOL\'s far-off idea has the standing order\'s form. Open until the Book One rounds carry the Lance in the mountains with D169, Manako\'s fire with his chemistry and Cicada\'s hard core, and the lies on the forms; the rest wait in Kept for later for their scenes.',
  ].join('\n')}\n`);
}
// the C144 plan's "Where I am": step 6 committed, and what comes before step 7
{
  const F = `${ROOT}proposals/C144-chapters-3-and-4.md`;
  const lines = get(F).split('\n');
  const a = lines.findIndex((l) => l.startsWith('**Where I am.**'));
  const end = lines.findIndex((l, i) => i > a && l.startsWith('If the weekly limit stops me'));
  if (a < 0 || end < 0) problems.push('C144 plan: "Where I am" not found');
  else {
    const one = '**Where I am.** Approved by the Boss (9a8ca80a), who ruled that step 5 and both new fights stand. Steps 1 to 6 are done: step 1 (7e0fdd8d), step 2, R4 (e61b3291), step 3 (e2ad825c), step 4 (c5c64d14), step 5, R5 (0414499e), and step 6 (1961fe28), with round A between 5 and 6, out of her C150 and C151 (bfdcfa6d). Episode Eight\'s Scene 5 is left for the Soldier\'s word (D193, granted), so that step 7 renames nothing.';
    const two = 'Before step 7 come her answers to the gem list (C154), one round each, by the Boss\'s order: Kept for later, rebuilt by subject under her standing order (D194, `tools/edition/kept-for-later-c154.mjs`); then a round in Episode Two, for D169 and the Lance in the mountains on the third day; then Manako\'s round. Step 7 then deepens Episode Eight and writes the Soldier\'s word. Each keyed scene\'s rooms follow in a round of their own once the rooms\' form (C145) is agreed.';
    lines.splice(a, end - a, ...wrap(one).split('\n'), ...wrap(two).split('\n'));
    files.set(F, lines.join('\n'));
  }
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-kept-for-later-c154.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
