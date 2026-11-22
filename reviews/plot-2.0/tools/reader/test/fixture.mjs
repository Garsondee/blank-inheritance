// A small story, its art and its cards, shaped like the real DEPTH.md, ART.md and ledger/cards.md (C32).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const DEPTH = `# The whole story, in depth

*Plot 2.0 · a test edition*

## Before you pour

This is the whole plan.

# Part One · Before the story

## 1. The offer · the year −5293

About ten thousand years ago a ship stepped into the sky.

(Mine. Why a people that clever came the slow way: a beacon.)

(Yours: the gods were divided.)

## 11. Kurose · 4771 to 4797

The Rock rises out of the bay.

### The hill

The Hill of Twenty Temples stands above the harbour, and every bell rings before trouble.

# Part Two · The story

## Episode 0 · Induction

*Before play · the six are made · level 1*

The six are made.

# Book One · Grunt Work

*Chapters 1 to 4 · levels 1 to 6*

## How Book One is built

### The people of Book One

**The island**

| Who | What they are |
| --- | --- |
| Section Officer Vetch | Petty, and never right |
| Manako | A kind old chemist |

## Chapter 1

## Episode One · Mother's Maiden Name

### Scene 8 · The Errand

Bell Street. A short street of shops selling ear plugs, charms and incense.

The tram stop. Further up, a violet paint mark on a tram-stop wall.

Vetch is not there. Manako pours tea, and the bell is laughed at.

**To run it.** About an hour.

- **Levers.** Ask about the bell.
- **Landings.** *Who asked.* Manako remembers it.
- **Cannot happen.** Nobody opens a crate.

**The six reach level 2.**
`;

export const ART = `# Art

## 4. The selection

### People of Book One (\`B1/the-people-of-book-one\`)

| Who | File | Status | Note |
| --- | --- | --- | --- |
| Section Officer Vetch | \`person-vetch.png\` | chosen | Edited meaner |
| Manako | \`person-manako.png\` | chosen | |
| Anabala | \`person-anabala.png\` | chosen | |

### Places

| What | File | Section | Status |
| --- | --- | --- | --- |
| Bell Street | \`place-bell-street.png\` | B1.C1.E1.S8 | chosen |
| The tram stop with the violet mark | \`place-the-tram-stop.png\` | B1.C1.E1.S8 | chosen |
| The offer: the ship waits in the sky | \`history-the-offer.png\` | P1.1 | chosen |
| The Hill of Twenty Temples | \`place-twenty-temples.png\` | P1.11 | her pick |
| A place not drawn | \`place-nothing.png\` | P1.1 | to draw |

## 5. The illustrated plan

Not a table.
`;

export const CARDS = `# The cards

## vetch · Section Officer Vetch
kind: person
names: Vetch

## manako · Manako
kind: person
names: Manako

## anabala · Anabala
kind: person
names: Anabala
`;

export const NOTES = `# Notes

## N001 · An old note
when: 16 Nov 2026
where: DEPTH.md · 1. The offer
> **IB: An old note.**
did: done
status: done
`;

const SIZES = { 'person-vetch.png': [896, 1344], 'person-manako.png': [896, 1344], 'person-anabala.png': [896, 1344],
  'place-bell-street.png': [1536, 768], 'place-the-tram-stop.png': [1536, 768], 'history-the-offer.png': [1536, 768], 'place-twenty-temples.png': [1536, 768] };

/** The sizes of the pictures that "exist". */
export const image = (f) => (SIZES[f] ? { width: SIZES[f][0], height: SIZES[f][1] } : null);

/** A PNG that is only a header: enough for its size to be read. */
export function pngHeader(w, h) {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
}

/** A whole Plot 2.0 folder in a temporary directory. */
export function makeRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plot-reader-'));
  fs.mkdirSync(path.join(root, 'ledger'), { recursive: true });
  fs.mkdirSync(path.join(root, 'art', 'images'), { recursive: true });
  fs.writeFileSync(path.join(root, 'DEPTH.md'), DEPTH);
  fs.writeFileSync(path.join(root, 'ART.md'), ART);
  fs.writeFileSync(path.join(root, 'ledger', 'cards.md'), CARDS);
  fs.writeFileSync(path.join(root, 'ledger', 'notes.md'), NOTES);
  fs.writeFileSync(path.join(root, 'ledger', 'lock.json'), JSON.stringify({ decisions: {}, validated: {} }));
  for (const [f, [w, h]] of Object.entries(SIZES)) fs.writeFileSync(path.join(root, 'art', 'images', f), pngHeader(w, h));
  return root;
}
