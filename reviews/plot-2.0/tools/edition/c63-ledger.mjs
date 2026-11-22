// C63 and D146: her note that fights are played on Foundry's top-down grid after a Stagecraft introduction, as
// standard practice, and that the maps are few. Appended, so that nothing another session wrote is overwritten.
// Refuses to run if either number is already taken. Run once: node tools/edition/c63-ledger.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C63 = `## C63 · The sewer fight is a top-down battle after a Stagecraft introduction; fights on the grid from now on; the maps are few
when: 22 Nov 2026
where: the Plot Agent's conversation, answering its closing note that the storm drain fight (B1.C1.E1.S11) overlapped the Stagecraft and Scene Agent and the new SF2E Combat / Encounter Map Agent, since the old Episode One staged it side-view
summary: She asked that this only be noted for now. The overlap is real: the sewer fight in Episode One will be a top-down battle, with an introduction in Stagecraft. Both are used: the scene is introduced in Stagecraft, and the view changes to the top-down grid when the fight begins. This is standard practice from now on: SF2E works best with fights on top-down grid squares, so the campaign will not fight the system. Exploration and social play before a fight may be in Stagecraft, or top-down if a location is complex, with many things to investigate in separate rooms. The big limitation is a limited collection of maps: the plot or descriptions may have to be adjusted to fit the top-down map, and the Stagecraft pictures may have to be remade to fit the maps picked. She will give a big list of top-down battlemaps later.
words: 2026-11-22 · the sewer fight: Stagecraft for the way in, the top-down grid for the fight
did: Noted, as she asked: her words in the archive, a line in the taste file, D146, and the Stagecraft and Scene Agent and the SF2E Combat / Encounter Map Agent told. Nothing in DEPTH.md changes until her list of battlemaps comes.
status: done
`;

const D146 = `## D146 · Fights are played on Foundry's top-down grid, introduced in Stagecraft; plots and pictures bend to the maps there are
says: The sewer fight in Episode One is a top-down battle with an introduction on the Stagecraft stage: the scene opens in Stagecraft, and the view changes to the top-down grid when the fight begins. This is standard practice from now on, because SF2E works best with fights on top-down grid squares, and the campaign does not fight the system. Exploration and social play before a fight may stay in Stagecraft, or go top-down too where a location is complex, with many things to investigate in separate rooms. The top-down maps are a limited collection: a scene's plot or description may be adjusted to fit the map chosen for it, and its Stagecraft picture may be remade to match. She will give a big list of top-down battlemaps later.
topic: method
from: C63
in: pending
status: fixed
`;

for (const [rel, id, record] of [['ledger/notes.md', 'C63', C63], ['ledger/decisions.md', 'D146', D146]]) {
  const file = path.join(ROOT, rel);
  const text = fs.readFileSync(file, 'utf8');
  if (new RegExp(`^## ${id} `, 'm').test(text)) throw new Error(`${id} is already in ${rel}: claim another number`);
  fs.appendFileSync(file, `${text.endsWith('\n') ? '' : '\n'}\n${record}`);
  console.log(`${rel}: ${id} appended`);
}
