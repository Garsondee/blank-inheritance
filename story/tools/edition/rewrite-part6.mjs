// The rewrite, part 6 (25 November; REWRITE.md, C106): sets Part One, sections 12 to 15, from rewrite-part6.md into
// DEPTH.md. The working copy was taken from DEPTH.md and changed by rewrite-part6-edits.mjs, one named change per
// finding. Every change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part6.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## 12. Whale Night, and the Ban · 4797 to 4808\n')) throw new Error('rewrite-part6.md: not sections 12 to 15');
edit('DEPTH.md', [
  { name: 'Part One, sections 12 to 15, whole', between: ['## 12. Whale Night, and the Ban', '# Part Two · The story'], with: text.replace(/\s+$/, '\n\n') },
]);
