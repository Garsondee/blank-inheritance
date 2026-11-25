// The third sweep's closing re-check (reviews/depth-sweep-3-documents.md, section 8, be1d3ed6): its three new lows,
// weighed. Two are slips and are mended here. The third, Captain Momo as the only ship left, holds and is named:
// Book Four's tug has her by name in its bracket ("If the six ever asked Captain Momo what the part was"), so no
// line is added. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: "L11378: Book Three's answers are eight",
    find: 'command and the first night: nine answers in three levels.',
    to: 'command and the first night: eight answers in three levels.' },
  { name: 'L9322: the heroes are the stewards, about a hundred',
    find: 'somebody has to stop ninety people who crossed the world for this.',
    to: 'somebody has to stop about a hundred people who crossed the world for this.' },
]);
