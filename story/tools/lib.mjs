// Shared code for the Plot 2.0 tools. No dependencies: Node's standard library only.
//
// The LEDGER is a folder of Markdown files of RECORDS. A record is:
//
//     ## <id> · <title>
//     key: value            (a value may wrap onto following lines; a blank line ends it)
//     > quoted lines        (kept word for word, as the record's "quote")
//
// Any other heading ends the record before it.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { snapshotBeforeWrite } from './snapshot.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// `voices` holds every power in the story that acts for itself: what it wants, what it would never do, what it
// knows now and what it does next. It is rewritten by each reaction pass (PROTOCOL section 12, D100).
export const LEDGER = ['spine', 'secrets', 'decisions', 'notes', 'cards', 'plan', 'corrections', 'golarion', 'voices'];
export const VIEWS = ['DEPTH.md'];
// The files she writes IB notes into. A note in any of them is numbered by `notes harvest`, and the check fails
// while one is unnumbered. Since 21 November (C30) DEPTH.md is the one document of the story: OVERVIEW.md,
// ONE-PAGE.md and RED-TEAM.md were folded into it and moved to archive/retired-2026-11-21/.
export const NOTED = [...VIEWS, 'HOUSE-STYLE.md'];

export const lf = (s) => s.replace(/\r\n/g, '\n');
export const exists = (root, rel) => fs.existsSync(path.join(root, rel));
export const read = (root, rel) => lf(fs.readFileSync(path.join(root, rel), 'utf8'));
export const write = (root, rel, text) => {
  const file = path.join(root, rel);
  // DEPTH.md itself is snapshotted inside git before it is written (snapshot.mjs, C162); any other file is passed over.
  snapshotBeforeWrite(file);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, 'utf8');
};
export const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
export const list = (value) => (value || '').split(/[,;]/).map((s) => s.trim()).filter(Boolean);
export const alternatives = (value) => (value || '').split(' | ').map((s) => s.trim()).filter(Boolean);

/** Every file under a folder, as paths relative to root, with forward slashes. */
export function walk(root, rel = '') {
  const dir = path.join(root, rel);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const child = rel ? `${rel}/${e.name}` : e.name;
    if (e.name.startsWith('.')) return [];
    return e.isDirectory() ? walk(root, child) : [child];
  });
}

// ---------------------------------------------------------------- records

export function parseRecords(text, file = '') {
  const records = [];
  let cur = null;
  let field = null;
  let group = '';
  lf(text).split('\n').forEach((line, i) => {
    const top = /^# (.+)$/.exec(line);
    if (top) group = top[1].trim();
    const head = /^## (\S+) · (.+)$/.exec(line);
    if (head) {
      cur = { id: head[1], title: head[2].trim(), fields: {}, dups: [], quote: [], file, line: i + 1, group };
      records.push(cur);
      field = null;
      return;
    }
    if (/^#{1,6} /.test(line)) { cur = null; field = null; return; }
    if (!cur) return;
    if (line.startsWith('>')) { cur.quote.push(line.replace(/^> ?/, '')); field = null; return; }
    const f = /^([a-z][a-z-]*): ?(.*)$/.exec(line);
    if (f) {
      field = f[1];
      if (field in cur.fields) cur.dups.push(field);
      cur.fields[field] = f[2].trim();
      return;
    }
    if (line.trim() === '') { field = null; return; }
    if (field) cur.fields[field] = `${cur.fields[field]} ${line.trim()}`.trim();
  });
  return records;
}

/** The fingerprint of a decision of hers: its title, its words and its status. Where it is carried out may change freely. */
export function decisionHash(rec) {
  return hash([rec.id, rec.title, rec.fields.says || '', rec.fields.status || ''].join('\n'));
}

/**
 * Writes what was done, and the status, into one record of ledger/notes.md. A harvested N record has an empty did line to
 * fill. A C record written by hand has none, and until C36 its words were dropped without a sound, so it gets one, just
 * above its status line. The words go in exactly as given: the replacements are functions, so a $ in them is only a $.
 */
export function closeRecordBlock(block, did, status) {
  const trimmed = (s) => s.replace(/\s*$/, '');
  let out;
  if (/^did:/m.test(block)) out = block.replace(/^did:.*$/m, () => `did: ${did}`);
  else if (/^status:/m.test(block)) out = block.replace(/^status:/m, () => `did: ${did}\nstatus:`);
  else out = `${trimmed(block)}\ndid: ${did}\n`;
  if (/^status:/m.test(out)) return out.replace(/^status:.*$/m, () => `status: ${status}`);
  return `${trimmed(out)}\nstatus: ${status}\n`;
}

/** A stable fingerprint of what a record says. */
export function recordHash(rec) {
  const keys = Object.keys(rec.fields).sort();
  return hash([rec.id, rec.title, ...keys.map((k) => `${k}=${rec.fields[k]}`), rec.quote.join('\n')].join('\n'));
}

export function loadLedger(root) {
  const out = { all: new Map(), byFile: {}, problems: [] };
  for (const name of LEDGER) {
    const rel = `ledger/${name}.md`;
    if (!exists(root, rel)) { out.problems.push(`missing ledger file: ${rel}`); out.byFile[name] = []; continue; }
    const recs = parseRecords(read(root, rel), rel);
    out.byFile[name] = recs;
    for (const r of recs) {
      if (out.all.has(r.id)) out.problems.push(`duplicate id ${r.id}: ${rel}:${r.line} and ${out.all.get(r.id).file}:${out.all.get(r.id).line}`);
      else out.all.set(r.id, r);
    }
  }
  return out;
}

// ---------------------------------------------------------------- dates

export const MONTHS = ['Abadius', 'Calistril', 'Pharast', 'Gozran', 'Desnus', 'Sarenith', 'Erastus', 'Arodus', 'Rova',
  'Lamashan', 'Neth', 'Kuthona'];

/** "4721-06-20T12:00" -> a number that sorts in time order. Null when it cannot be read. */
function point(s) {
  const m = /^(-?\d{1,5})(?:-(\d{2})(?:-(\d{2})(?:T(\d{2}):(\d{2}))?)?)?(~?)$/.exec(s.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = m[2] ? Number(m[2]) : 0;
  const day = m[3] ? Number(m[3]) : 0;
  const mins = m[4] ? Number(m[4]) * 60 + Number(m[5]) : 0;
  if (month > 12 || day > 31) return null;
  const frac = month ? ((month - 1) + (day ? (day - 1 + mins / 1440) / 31 : 0)) / 12 : 0;
  return { key: year + frac, year, circa: m[6] === '~' };
}

/** A "when:" value is `<start>[..<end>] | words for people`. The end may be left open: `4772..`. */
export function parseWhen(value) {
  if (!value) return null;
  const [machine, ...rest] = value.split(' | ');
  const words = rest.join(' | ').trim();
  const [a, b] = machine.trim().split('..');
  const start = point(a);
  if (!start) return null;
  let end = null;
  if (b !== undefined && b.trim() !== '') { end = point(b); if (!end) return null; }
  return { start, end, open: b !== undefined && b.trim() === '', words, years: [start.year, ...(end ? [end.year] : [])] };
}

/**
 * Every year-like number in a piece of text: 3000 to 4999, and −9999 to −1000 (either minus sign).
 * A year below 1000 is a year only when the words say so: "the year 62". Since the ship rose with Kortos in
 * the year 1 (D79), the story has such years, and they are checked like any other.
 */
export function yearsIn(text) {
  const found = [];
  const re = /(?<![\w.,:/])([−-]?)(\d{4})(?![\w]|\.\d|,\d)/g;
  let m;
  while ((m = re.exec(text))) {
    const n = Number(m[2]);
    if (m[1]) { if (n >= 1000) found.push({ year: -n, index: m.index }); }
    else if (n >= 3000 && n <= 4999) found.push({ year: n, index: m.index });
  }
  const early = /\bthe\s+year\s+(\d{1,3})(?![\w]|[.,]\d)/gi;
  while ((m = early.exec(text))) found.push({ year: Number(m[1]), index: m.index });
  return found.sort((a, b) => a.index - b.index);
}

// ---------------------------------------------------------------- the depth view

const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
export const slug = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Split DEPTH.md into sections, one for each heading, and give each a stable id worked out from the headings
 * alone. A section's own text runs to the next heading of any level.
 */
export function depthSections(text) {
  const lines = lf(text).split('\n');
  const sections = [];
  let part = 'P0';      // P0 front matter, P1 history, P2 story, P3 afterwards
  let book = null;      // B1 to B5, inside the story
  let chap = null;      // the last "Chapter N" id, which episodes and Bell Street belong to
  let parent = 'P0';    // the id that level-three headings hang from
  lines.forEach((line, i) => {
    const h = /^(#{1,3}) (.+)$/.exec(line);
    if (!h) return;
    const level = h[1].length;
    const title = h[2].trim();
    const flash = /^Flashback (\d+)\b/.exec(title);
    let id;
    if (level === 1) {
      const b = /^Book (\w+)\b/.exec(title);
      const p = /^Part (\w+)\b/.exec(title);
      if (b) { book = `B${WORDS[b[1].toLowerCase()]}`; id = book; }
      else if (p) { part = `P${WORDS[p[1].toLowerCase()]}`; id = part; book = null; }
      else { part = 'P0'; id = 'P0'; book = null; }
      chap = null;
      parent = id;
    } else if (level === 2) {
      const num = /^(\d+)\. /.exec(title);
      const ch = /^Chapters? (\d+)(?: and (\d+))?\b/.exec(title);
      const ep = /^Episode (\w+)\b/.exec(title);
      if (flash) { id = `F${flash[1]}`; parent = id; }
      else if (part === 'P1' && num) { id = `P1.${num[1]}`; parent = id; }
      else if (ch) { id = `${book}.C${ch[1]}${ch[2] ? `-${ch[2]}` : ''}`; chap = id; parent = id; }
      else if (ep && /^(0|zero)$/i.test(ep[1])) { id = 'E0'; parent = id; }
      else if (ep) { id = `${chap}.E${WORDS[ep[1].toLowerCase()]}`; parent = id; }
      else if (chap && title === 'Bell Street') { id = `${chap}/bell-street`; parent = chap; }
      else { id = `${book || part}/${slug(title)}`; parent = book || part; }
    } else {
      const sc = /^Scene (\d+)\b/.exec(title);
      if (flash) id = `F${flash[1]}`;
      else id = sc ? `${parent}.S${sc[1]}` : `${parent}/${slug(title)}`;
    }
    sections.push({ id, level, title, line: i + 1, start: i });
  });
  sections.forEach((s, n) => {
    const end = n + 1 < sections.length ? sections[n + 1].start : lines.length;
    s.text = lines.slice(s.start + 1, end).join('\n');
    const lv = /\*\*The six reach level (\d+)(?:, and then level (\d+))?\.\*\*/.exec(s.text);
    if (lv) s.levelAfter = Number(lv[2] || lv[1]);
  });
  return sections;
}

// ---------------------------------------------------------------- notes left in a view

/** Paragraphs that are notes of hers: they begin with "IB:" (bold, quoted or plain). */
export function findNotes(text) {
  const lines = lf(text).split('\n');
  const notes = [];
  let heading = '';
  for (let i = 0; i < lines.length; i += 1) {
    const h = /^#{1,6} (.+)$/.exec(lines[i]);
    if (h) { heading = h[1].trim(); continue; }
    if (!/^\s*(?:>\s*)?(?:\*\*)?\s*IB\s*:/.test(lines[i])) continue;
    let j = i;
    while (j + 1 < lines.length && lines[j + 1].trim() !== '' && !/^#{1,6} /.test(lines[j + 1])) j += 1;
    const raw = lines.slice(i, j + 1).join('\n');
    let before = '';
    for (let k = i - 1; k >= 0; k -= 1) { if (lines[k].trim() !== '') { before = lines[k].trim(); break; } }
    notes.push({ heading, raw, from: i, to: j, before: before.slice(-90) });
    i = j;
  }
  return notes;
}
