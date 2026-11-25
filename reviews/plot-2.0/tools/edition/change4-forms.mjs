// Step 3's change 4 (D183), the second part, 25 November 2026: where the forms are described. The card's "Cannot
// happen" is now an optional Kept back, the gallery's Never is Keeps to himself or herself, and the voices' never: is
// would-rather-not: (that header is in change4.mjs). Each edit is made inside its one block, and only that block is
// wrapped again. The studies (GM-CORE.md, KINGMAKER.md, SF2E-ADVENTURE-COMPARISON.md) and the records (REWRITE.md,
// READ-ALOUD.md) describe the card as it was when they were written, and are left as they are. Every change or none.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const norm = (s) => s.replace(/\s+/g, ' ').trim();
const wrapAt = (text, lead, hang) => wrap(`${'X'.repeat(lead.length)}${text}`, hang).replace(/^X*/, lead).split('\n');

function editBlocks(rel, edits) {
  const lines = lf(fs.readFileSync(ROOT + rel, 'utf8')).split('\n');
  const problems = [];
  const blocks = () => {
    const out = [];
    for (let i = 0; i < lines.length; i += 1) {
      const l = lines[i];
      if (!l.trim() || /^\s*(#|\|)/.test(l)) continue;
      const item = /^(\s*)(- |\d+\. )/.exec(l);
      if (!item && i > 0 && lines[i - 1].trim() && !/^\s*(#|\|)/.test(lines[i - 1])) continue;
      const lead = /^\s*/.exec(l)[0];
      const hang = item ? lead + ' '.repeat(item[2].length) : lead;
      let j = i + 1;
      while (j < lines.length && lines[j].trim() && !/^\s*(- |\d+\. |#|\|)/.test(lines[j])) j += 1;
      out.push({ from: i, to: j, lead, hang, text: norm(lines.slice(i, j).join(' ')) });
    }
    return out;
  };
  for (const e of edits) {
    const want = norm(e.find);
    const hits = blocks().filter((b) => b.text.includes(want));
    const total = hits.reduce((n, b) => n + b.text.split(want).length - 1, 0);
    if (total !== 1) { problems.push(`${e.name}: found ${total} times`); continue; }
    const b = hits[0];
    lines.splice(b.from, b.to - b.from, ...wrapAt(b.text.replace(want, e.to), b.lead, b.hang));
  }
  if (problems.length) { console.error(`STOPPED. ${rel} was not changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
  writeSafe(ROOT + rel, lines.join('\n'));
  console.log(`${rel}: ${edits.length} changes made.`);
}

editBlocks('ledger/PROTOCOL.md', [
  { name: 'Book One is written to be run: the card',
    find: 'Every scene in Book One ends with a card: Levers, Landings, and what Cannot happen.',
    to: 'Every scene in Book One ends with a card: Levers, Landings, and, where the scene has one, what is Kept back: a secret it must not let out, or a road the story truly closes, with its reason (D183).' },
]);

editBlocks('SCENE-MECHANICS.md', [
  { name: 'What it is for: the card To run it',
    find: 'with its levers, its landings, what cannot happen, and a time.',
    to: 'with its levers, its landings, what it keeps back (where it has something to), and a time.' },
  { name: 'The gallery: Knows, and what a person keeps to themselves',
    find: 'Knows (what they say freely, what they say when pressed, and what they never say);',
    to: 'Knows (what they say freely, what they say when pressed, and, where there is something, what they keep to themselves, written Keeps to himself or Keeps to herself: D183);' },
]);

editBlocks('HOUSE-STYLE.md', [
  { name: 'What follows for me: the card',
    find: 'So every scene in Book One ends with a card: what can be pulled, how it can end, and what cannot happen.',
    to: 'So every scene in Book One ends with a card: what can be pulled, how it can end, and what it keeps back.' },
]);

editBlocks('PAIZO-CONTENT-COMPLETE.md', [
  { name: 'What Book One already does better: the guard',
    find: 'Levers, landings and a guard (Cannot happen) on every scene\'s card,',
    to: 'Levers and landings on every scene\'s card, and a guard (Kept back) wherever a scene has a secret or a closed road,' },
]);
