// C137, step 1 (26 November 2026): the three Paizo studies move to story/references/ (git mv, before this script), and
// every live page, tool, decision and memory note that names them follows. Her word: she pressed "Yes, as proposed".
//
// In story/'s own pages a page is named from the folder's top, so a bare `GM-CORE.md` becomes `references/GM-CORE.md`;
// from the top of the repository, `story/GM-CORE.md` becomes `story/references/GM-CORE.md`. Headings keep their words, so
// no anchor changes. The five decisions that point at them by `doc:` are re-pointed and then re-locked under C137.
// Left as they are, as history: the ledger's notes, the archive and its editions, the edition scripts already run, the
// dated reviews, the board's snapshot, the Boss's log, and RECOMMENDATIONS.md, which goes to the attic next. The studies
// name each other bare, and sit side by side, so they are not changed.
import fs from 'node:fs';
import path from 'node:path';
import { writeSafe, ROOT, lf } from './edlib.mjs';

const REPO = path.resolve(ROOT, '..');
const MEMORY = 'C:/Users/Hivemind/.claude/projects/C--Users-Hivemind-Documents-Mythica-Machina-Business-Blank-Inheritance/memory';
const NAMES = '(GM-CORE|KINGMAKER|SF2E-ADVENTURE-COMPARISON)\\.md';
const fromTop = (s) => s.replace(new RegExp(`story/${NAMES}`, 'g'), 'story/references/$1.md');
const bare = (s, to) => s.replace(new RegExp(`(?<![\\w/.-])${NAMES}`, 'g'), `${to}$1.md`);
// a line at a time, so that a heading keeps its words
const each = (text, fn) => text.split('\n').map((l) => (/^#{1,6} /.test(l) ? l : fn(l))).join('\n');

const IN_STORY = ['DEPTH.md', 'FRAME-SCALE.md', 'HOW-WE-WRITE.md', 'PAIZO-CONTENT-COMPLETE.md', 'QUARTERMASTER.md', 'README.md',
  'REWRITE.md', 'SCENE-MECHANICS.md', 'scenes/E0.md', 'scenes/beetle-races.md', 'ledger/PROTOCOL.md', 'tools/card.mjs', 'tools/card.test.mjs'];
const FROM_TOP = [path.join(REPO, 'design/npc-agent.md')];
const MEMORY_NOTES = ['MEMORY.md', 'plot-2-gm-core-study.md', 'plot-2-kingmaker-yardstick.md', 'plot-2-paizo-pass.md', 'quartermaster-agent.md', 'paizo-rules-agent.md']
  .map((f) => path.join(MEMORY, f));
const DECISIONS = ['D129', 'D133', 'D134', 'D143', 'D147'];

const out = new Map();
const problems = [];
const load = (f) => { if (!fs.existsSync(f)) { problems.push(`${f}: not found`); return null; } return lf(fs.readFileSync(f, 'utf8')); };
for (const rel of ['references/GM-CORE.md', 'references/KINGMAKER.md', 'references/SF2E-ADVENTURE-COMPARISON.md']) if (!fs.existsSync(ROOT + rel)) problems.push(`${rel} is not there: git mv the studies first`);
for (const rel of IN_STORY) { const t = load(ROOT + rel); if (t !== null) out.set(ROOT + rel, each(t, (l) => bare(fromTop(l), 'references/'))); }
for (const f of FROM_TOP) { const t = load(f); if (t !== null) out.set(f, each(t, fromTop)); }
for (const f of MEMORY_NOTES) { const t = load(f); if (t !== null) out.set(f, each(t, (l) => bare(fromTop(l), 'story/references/'))); }

// the decisions' pointers: only their `in:` lines, and only these five
const decFile = `${ROOT}ledger/decisions.md`;
let dec = load(decFile);
if (dec !== null) {
  for (const id of DECISIONS) {
    const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?in: )([^\\n]*)\\n`);
    const m = re.exec(dec);
    if (!m) { problems.push(`${id}: no in: line`); continue; }
    const now = m[2].replace(new RegExp(`doc:${NAMES}`, 'g'), 'doc:references/$1.md');
    if (now === m[2]) problems.push(`${id}: its in: names none of the three`);
    dec = dec.replace(re, (all, head) => `${head}${now}\n`);
  }
  out.set(decFile, dec);
}
if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }

// DEPTH.md changes by edition: its old copy first
const depth = `${ROOT}DEPTH.md`;
const edition = `${ROOT}archive/editions/DEPTH.before-references-c137.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(depth, edition);
let changed = 0;
for (const [f, text] of out) {
  const before = lf(fs.readFileSync(f, 'utf8'));
  if (before === text) continue;
  const crlf = /\r\n/.test(fs.readFileSync(f, 'utf8'));
  writeSafe(f, crlf ? text.replace(/\n/g, '\r\n') : text);
  changed += 1;
  const n = before.split('\n').filter((l, i) => l !== text.split('\n')[i]).length;
  console.log(`  ${f.replace(REPO, '').replace(MEMORY, '~memory').replace(/^[\\/]/, '')} (${n} lines)`);
}
console.log(`${changed} files re-pointed. Now: node tools/plot.mjs lock --because "C137: ..."`);
