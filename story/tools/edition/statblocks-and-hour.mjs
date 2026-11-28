// Two small things (28 November 2026): the gallery's Statblock lines for Whistle Sanza and Nib point at the
// statblocks the NPC Agent drafted (data/npcs/sanza.json and nib.json, 61652070), in the gallery's own form; and
// Slack Water is given its hour, for the Book Agent's page clock: the afternoon of the second day, with the tide
// turning at half past four (high water about ten on the first night, "at the top of the tide").
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
let t = lf(raw);
const once = (from, to) => { if (t.split(from).length !== 2) problems.push(`not once: ${from.slice(0, 60)}`); else t = t.replace(from, to); };

once('- **Statblock.** Wanted: an orc with a club, level 1.',
  wrap('- **Statblock.** data/npcs/sanza.json in the repository: NPC Core\'s Ruffian, weak, level 1, reworded for Kurose (provisional).', '  '));
once('- **Statblock.** Wanted: a goblin with a boat-hook, level 0.',
  wrap('- **Statblock.** data/npcs/nib.json in the repository: NPC Core\'s Dockhand, level 0, made small, reworded for Kurose (provisional).', '  '));

// Slack Water's first paragraph, rewrapped with its hour
{
  const from = 'Vetch\'s first job: scrape and repaint a stretch of the sea wall before the tide turns. It makes six strangers work\nas a section.';
  if (t.split(from).length !== 2) problems.push('Slack Water\'s first paragraph is not as expected');
  else t = t.replace(from, wrap('Vetch\'s first job, on the afternoon of the second day: scrape and repaint a stretch of the sea wall before the tide turns, at about half past four. It makes six strangers work as a section.'));
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-statblocks-and-hour.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
writeSafe(DEPTH, /\r\n/.test(raw) ? t.replace(/\n/g, '\r\n') : t);
console.log('  DEPTH.md');
