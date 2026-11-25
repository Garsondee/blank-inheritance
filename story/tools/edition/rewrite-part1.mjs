// The rewrite, part 1 (25 November; REWRITE.md, C106): the front page, written whole and fresh from its sources (the
// line's board, lock.json's seals, ledger/facts.md, her decisions, and the sweep's findings on L3, L13 to L17, L71 to
// L77 and L82 to L89), in rewrite-part1.md. It replaces everything above Part One. Every change or none.
// Archive DEPTH.md first (archive/editions/DEPTH.before-rewrite.md holds the rewrite's starting edition).
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part1.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('# The whole story, in depth\n') || !text.trimEnd().endsWith('---')) throw new Error('rewrite-part1.md: not the whole front page');
edit('DEPTH.md', [
  { name: 'the front page, whole', between: ['# The whole story, in depth', '# Part One · Before the story'], with: text.replace(/\s+$/, '\n\n') },
]);
