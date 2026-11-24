// The Road In's four people: their Statblock lines say where each statblock is (24 November). The NPC Agent made
// them as NPC Core reskins reworded for Kurose. Levels are provisional, as the mechanics pass set them with ◇.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './edlib.mjs';
const file = path.join(ROOT, 'DEPTH.md');
const lines = fs.readFileSync(file, 'utf8').split('\n');
const WANTED = '- **Statblock.** Wanted: asked of the NPC Agent.';
const BY = {
  '**Person · Saba.**': "- **Statblock.** The NPC Agent's, `data/npcs/saba.json`: NPC Core's Dockhand, level 0, reworded for Kurose (provisional, ◇).",
  '**Person · Sergeant Banba.**': "- **Statblock.** The NPC Agent's, `data/npcs/banba.json`: NPC Core's Watch Officer, weak, level 2, reworded for Kurose (provisional, ◇).",
  '**Person · Old Bragga.**': "- **Statblock.** The NPC Agent's, `data/npcs/bragga.json`: NPC Core's Infantry Soldier, weak, level 1, reworded for Kurose (provisional, ◇).",
  '**Person · The seasick knight.**': "- **Statblock.** The NPC Agent's, `data/npcs/seasick-knight.json`: NPC Core's Infantry Soldier, level 2, reworded for Kurose (provisional, ◇).",
};
let done = 0;
for (const [head, to] of Object.entries(BY)) {
  const at = lines.findIndex((l) => l.startsWith(head));
  if (at < 0) throw new Error(`not found: ${head}`);
  const w = lines.findIndex((l, i) => i > at && l === WANTED);
  const next = lines.findIndex((l, i) => i > at && /^\*\*[A-Z][a-z]+ · /.test(l));
  if (w < 0 || (next >= 0 && w > next)) throw new Error(`no Wanted line under ${head}`);
  lines[w] = to; done++;
}
fs.writeFileSync(file, lines.join('\n'));
console.log(`DEPTH.md: ${done} Statblock lines changed.`);
