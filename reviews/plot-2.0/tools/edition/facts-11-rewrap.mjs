// facts.md section 8 #11: re-wrapped at three spaces, as #12 is (the Boss, 25 November). No word changes.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, writeSafe } from './edlib.mjs';

const p = path.join(ROOT, 'ledger/facts.md');
const lines = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n').split('\n');
const a = lines.findIndex((l) => l.startsWith("11. **First Contact's small fills**"));
const b = lines.findIndex((l, i) => i > a && /^\d+\. \*\*/.test(l));
if (a < 0 || b < 0) throw new Error('#11 not found');
const words = lines.slice(a, b).join(' ').replace(/^11\. /, '').split(/\s+/).filter(Boolean);
const out = [];
let cur = '11.';
for (const w of words) {
  if ((cur + ' ' + w).length > 120) { out.push(cur); cur = '   ' + w; } else cur += ' ' + w;
}
out.push(cur);
const before = lines.slice(a, b).join(' ').split(/\s+/).filter(Boolean).join(' ');
const after = out.join(' ').split(/\s+/).filter(Boolean).join(' ');
if (before !== after) throw new Error('words changed');
lines.splice(a, b - a, ...out);
writeSafe(p, lines.join('\n'));
console.log('ledger/facts.md: #11 re-wrapped,', out.length, 'lines');
