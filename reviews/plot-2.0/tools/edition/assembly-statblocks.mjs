// Assembly, stage 4 into the gallery (25 November): the NPC Agent's seven statblocks (39d15f43) are named on their
// gallery entries, as Mordant's was. Each entry is found by its Person lead, and its own Statblock line replaced, so
// that the four alike "Wanted" lines cannot be confused. Evangeline's level is the Rules Agent's to rule. Every
// change or none: worked out in memory, each entry and its line found exactly once, the file written once.
import fs from 'node:fs';
import { ROOT, lf, writeSafe } from './edlib.mjs';

const lines = {
  'Deputy Director Takamine': "The NPC Agent's, data/npcs/takamine.json in the repository: NPC Core's Advisor, level 5, reworded for Kurose, talk only (provisional).",
  'Wren': "The NPC Agent's, data/npcs/wren.json in the repository: NPC Core's Messenger, level 2, reworded for Kurose, talk only (provisional).",
  'Section Officer Vetch': "The NPC Agent's, data/npcs/vetch.json in the repository: NPC Core's Inspector, level 3, reworded for Kurose, talk only (provisional).",
  'Hulda Brack': "The NPC Agent's, data/npcs/brack.json in the repository: NPC Core's Guildmaster, level 8, reworded for Kurose, talk only (provisional).",
  'Thunderclap Mitsu': "The NPC Agent's, data/npcs/mitsu.json in the repository: NPC Core's Gnome Daredevil, level 1, reworded for Kurose and made orc-blooded, talk only (provisional); met again at the Canteen.",
  'Ren': "The NPC Agent's, data/npcs/ren.json in the repository: NPC Core's Astronomer, level 1, reworded for Kurose, talk only (provisional); met again at the Canteen.",
  'Evangeline Bright': "The NPC Agent's, data/npcs/evangeline.json in the repository: NPC Core's Gadgeteer, reworded for Kurose, for the fitter's look (her Perception); its level is to be ruled (provisional).",
};

const file = `${ROOT}DEPTH.md`;
let text = lf(fs.readFileSync(file, 'utf8'));
const problems = [];
const gallery = text.indexOf('### The gallery');
for (const [name, to] of Object.entries(lines)) {
  const end = text.indexOf('### How a scene is written here', gallery);
  const lead = `**Person · ${name}.**`;
  const at = text.indexOf(lead, gallery);
  if (at < 0 || at > end || text.indexOf(lead, at + 1) > -1 && text.indexOf(lead, at + 1) < end) { problems.push(`${name}: its gallery entry was not found once`); continue; }
  const next = text.indexOf('\n**', at + lead.length);
  const stop = next < 0 || next > end ? end : next;
  const block = text.slice(at, stop);
  const m = /- \*\*Statblock\.\*\* Wanted:[^\n]*(?:\n  [^\n-][^\n]*)*/.exec(block);
  if (!m) { problems.push(`${name}: no Wanted statblock line in its entry`); continue; }
  text = text.slice(0, at) + block.replace(m[0], `- **Statblock.** ${to}`) + text.slice(stop);
}
if (problems.length) { console.error(`STOPPED. DEPTH.md was not changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
writeSafe(file, text);
console.log(`DEPTH.md: ${Object.keys(lines).length} statblock lines named.`);
