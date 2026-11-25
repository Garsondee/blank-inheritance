#!/usr/bin/env node
// Checks that every quotation in a document is really in one of its sources.
//
//   node tools/quotes.mjs RED-TEAM.md
//
// A review of the story may not misquote it, and may not put words in her mouth. The sources are the story
// itself, the ledger, and her own words: her notes, the rants archive, and her story talk (canon/sources/S002.md).
// Her words outside this folder are only ever read. Nothing is written anywhere.
//
// Spelling is not meaning (D94). She has said that her spelling may be corrected when she is quoted: "the meaning
// is obvious". So a quotation passes if its words are found with the spelling tidied: a letter or two different,
// or a space moved ("set up" for "setup"). Those are listed, so that they can be looked at, and they are not
// errors. A quotation with words added, dropped or changed is NOT FOUND, and the command exits 1.
// Something in double quotation marks that is not a quotation should not be in quotation marks.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, exists, read } from './lib.mjs';

const outside = {
  'her rants archive': path.join(os.homedir(), '.claude', 'rants', 'Blank Inheritance.md'),
  'her story talk (canon/sources/S002.md)': path.resolve(ROOT, '..', '..', 'canon', 'sources', 'S002.md'),
};
// A review quotes the edition it read. Earlier editions of DEPTH.md are kept in archive/editions/ for exactly
// this, and for nothing else: they are searched for quotations, and never read for facts.
const editions = exists(ROOT, 'archive/editions') ? fs.readdirSync(path.join(ROOT, 'archive/editions')).filter((f) => f.endsWith('.md')).sort().map((f) => `archive/editions/${f}`) : [];
const inside = ['DEPTH.md', ...editions, 'ledger/notes.md', 'ledger/decisions.md', 'ledger/golarion.md'];

// Quotation marks, emphasis and line breaks are not part of the words.
export const norm = (s) => s.replace(/\r/g, '').replace(/^\s*>\s?/gm, '').replace(/[*_`]/g, '').replace(/\s+/g, ' ').toLowerCase();
// Letters and digits only: spacing, hyphens and punctuation are not spelling.
export const skeleton = (s) => norm(s).replace(/[^a-z0-9]/g, '');
// How many letters may differ before a quotation stops being "the same words, spelt differently".
export const allowance = (letters) => (letters < 12 ? 0 : Math.min(6, Math.max(1, Math.round(letters * 0.04))));

// The fewest edits (a letter changed, added or dropped) with which `p` is found anywhere inside `text`.
// Sellers' algorithm: one row per letter of the text. Once a match within `k` is found it reads a few letters
// further, because the best place for the match to end is at most `k` letters beyond the first good one.
export function nearest(text, p, k) {
  const m = p.length;
  let prev = new Uint16Array(m + 1);
  let cur = new Uint16Array(m + 1);
  for (let j = 0; j <= m; j += 1) prev[j] = j;
  let best = m;
  let stopAt = Infinity;
  for (let i = 0; i < text.length && i <= stopAt; i += 1) {
    const c = text.charCodeAt(i);
    cur[0] = 0;
    for (let j = 1; j <= m; j += 1) {
      const sub = prev[j - 1] + (p.charCodeAt(j - 1) === c ? 0 : 1);
      const del = prev[j] + 1;
      const ins = cur[j - 1] + 1;
      cur[j] = sub < del ? (sub < ins ? sub : ins) : (del < ins ? del : ins);
    }
    if (cur[m] < best) {
      best = cur[m];
      if (best === 0) return 0;
      if (best <= k && stopAt === Infinity) stopAt = i + k + 1;
    }
    const t = prev; prev = cur; cur = t;
  }
  return best;
}

// Is every piece of a quotation in this one source? Returns null, or how many letters had to be tidied.
export function foundIn(source, parts) {
  let tidied = 0;
  for (const part of parts) {
    if (source.text.includes(part)) continue;
    const p = skeleton(part);
    if (!p) continue;
    if (source.skel.includes(p)) continue;                    // only spacing or punctuation differs
    const k = allowance(p.length);
    if (!k) return null;
    const d = nearest(source.skel, p, k);
    if (d > k) return null;
    tidied += d;
  }
  return tidied;
}

export function piecesOf(quotation) {
  // "first part... second part" is two pieces of one source, with words left out between them
  return norm(quotation).split(/\.\.\.|…/).map((p) => p.replace(/^[\s.,;:!?]+|[\s.,;:!?]+$/g, '')).filter((p) => p.length >= 3);
}

function main() {
  const file = process.argv[2];
  if (!file || !exists(ROOT, file)) { console.log('usage: node tools/quotes.mjs <a file in this folder>'); process.exit(1); }
  const sources = [];
  const add = (name, raw) => sources.push({ name, text: norm(raw), skel: skeleton(raw) });
  for (const f of inside) if (exists(ROOT, f)) add(f, read(ROOT, f));
  for (const [name, f] of Object.entries(outside)) if (fs.existsSync(f)) add(name, fs.readFileSync(f, 'utf8'));

  const flat = read(ROOT, file).replace(/\s+/g, ' ');
  const quotations = [...flat.matchAll(/"([^"]{2,400}?)"/g)].map((m) => m[1]);
  const from = new Map();
  const tidy = [];
  const missing = [];
  for (const q of quotations) {
    const parts = piecesOf(q);
    if (!parts.length) continue;
    let hit = sources.find((s) => parts.every((p) => s.text.includes(p)));     // word for word, first
    let letters = 0;
    if (!hit) {
      for (const s of sources) { const d = foundIn(s, parts); if (d !== null) { hit = s; letters = d; break; } }
      if (hit) tidy.push([q, hit.name, letters]);
    }
    if (hit) from.set(hit.name, (from.get(hit.name) || 0) + 1); else missing.push(q);
  }
  for (const q of missing) console.log(`NOT FOUND: "${q}"`);
  for (const [q, name, n] of tidy) console.log(`spelling tidied (${n ? `${n} letter${n === 1 ? '' : 's'}` : 'spacing only'}), in ${name}: "${q}"`);
  console.log(`${file}: ${quotations.length} quotations. ${missing.length} not found. ${tidy.length} found with the spelling tidied. (Found means word for word in a source; it does not judge how a quotation is used.)`);
  for (const [k, n] of from) console.log(`  ${String(n).padStart(4)} found first in ${k}`);
  if (missing.length) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
