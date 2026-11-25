// The rewrite, part 33 (25 November; REWRITE.md, C106): Book Four's Chapter 15, Second Impact, written whole and fresh,
// to its outline depth (D95), from its sources (S-evangeline, at the rug, read whole; S-azlant held; C107, open, and
// facts.md section 9 item 1; D18, D88, D130, D132, D136, D141, D142; Book Five's outline as it stands; the records of
// Books One to Three; facts.md section 3, Whale Night's count in 4922), in rewrite-part33.md, by route (C110). The rift
// is written for each of her ways and settles nothing; the proposal for her is in proposals/C107-the-rift.md. Every
// change or none.
import fs from 'node:fs';
import path from 'node:path';
import { edit, ROOT } from './edlib.mjs';

edit('tools/edition/rewrite-part33.md', [
  { name: 'no echo', find: '(She saw the rift coming and kept quiet about it.', to: '(She saw the rift coming and said nothing about it.' },
]);
const text = fs.readFileSync(path.join(ROOT, 'tools/edition/rewrite-part33.md'), 'utf8').replace(/\r\n/g, '\n');
if (!text.startsWith('## Chapter 15 · Second Impact\n')) throw new Error('rewrite-part33.md: not Chapter 15');
edit('DEPTH.md', [
  { name: 'Chapter 15, whole', between: ['## Chapter 15 · Second Impact', '# Book Five · The Long Way Home'], with: text.replace(/\s+$/, '\n\n') },
]);
edit('ledger/facts.md', [
  { name: 'section 8 #31: Chapter 15\'s small fills',
    find: 'The Ban is a hundred and fourteen years\n   back in the spring of 4922.',
    after: `
31. **Chapter 15's small fills** (part 33). ◇ all, and none changes a secret. The Benefactor's promise is said by a
   mitflit recruit, Pip, the tall worker or the four; Manako stops the feed from wherever the list's fork left him. Who
   holds the rift is written for each of her ways (C107), bounded by D136 and by Book Five's tug and the bead. Arima
   opens the road on a friendly standing. The tugs are at the quay unless the yard was broken. The knight holds a tram
   stop again. With the machines locked at the rug, the six can answer, plead or record, and the fitter names a mitflit
   recruit last; if Bell Street did not hold, she does not mention it. A mitflit recruit leads the run back out. The
   very small mechanic is Pip, an old hand who stayed, or Bobbin.` },
]);
