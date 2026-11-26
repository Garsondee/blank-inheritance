// C137, step 2 (26 November 2026): RECOMMENDATIONS.md goes to the attic (git mv to attic/story/, before this script),
// with a row in attic/README.md. Her word: she pressed "Yes, as proposed".
//
// Its first list, written on 22 November, was carried out (D148 to D150 in E0 and the gallery; D151 is FRAME-SCALE's).
// But the checklist still sent what no single scene can carry "into RECOMMENDATIONS.md". That step now sends it to
// DEPTH.md's How Book One is built, the plot's one home (D124): a change of where, not of what, which goes to her
// through the Boss for her word. The four decisions that point at the page by doc: follow it into the attic. The rest
// of its readers are re-pointed; the study that told its making (references/SF2E-ADVENTURE-COMPARISON.md) and the
// ledger's notes are history, and are left.
import fs from 'node:fs';
import path from 'node:path';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const REPO = path.resolve(ROOT, '..');
const MEMORY = 'C:/Users/Hivemind/.claude/projects/C--Users-Hivemind-Documents-Mythica-Machina-Business-Blank-Inheritance/memory';
const ATTIC = 'attic/story/RECOMMENDATIONS.md';
const problems = [];
const out = new Map();
const get = (f) => (out.has(f) ? out.get(f) : lf(fs.readFileSync(f, 'utf8')));

// replace words inside one paragraph or list item, and wrap that block again as it was wrapped
function inBlock(file, needle, to) {
  const lines = get(file).split('\n');
  const at = lines.findIndex((l) => l.includes(needle.split('\n')[0]));
  if (at < 0) { problems.push(`${path.basename(file)}: "${needle.slice(0, 50)}" not found`); return; }
  let a = at; while (a > 0 && lines[a - 1].trim() && !/^\s*(\d+\.|-) /.test(lines[a])) a -= 1;
  let b = at + 1; while (b < lines.length && lines[b].trim() && !/^\s*(\d+\.|-) /.test(lines[b])) b += 1;
  const block = lines.slice(a, b).join(' ').replace(/\s+/g, ' ');
  if (block.split(needle).length !== 2) { problems.push(`${path.basename(file)}: "${needle.slice(0, 50)}" is in its block ${block.split(needle).length - 1} times`); return; }
  const item = /^(\s*)((?:\d+\.|-) )/.exec(lines[a]);
  const hang = item ? item[1] + ' '.repeat(item[2].length) : '';
  const text = block.replace(needle, to).trim();
  const lead = item ? item[1] : '';
  const wrapped = wrap(`${'X'.repeat(lead.length)}${text}`, hang).replace(/^X*/, lead);
  lines.splice(a, b - a, ...wrapped.split('\n'));
  out.set(file, lines.join('\n'));
}
const simple = (file, from, to, times) => {
  const t = get(file);
  const n = t.split(from).length - 1;
  if (n !== times) { problems.push(`${path.basename(file)}: "${from.slice(0, 50)}" found ${n} times, wanted ${times}`); return; }
  out.set(file, t.split(from).join(to));
};

if (!fs.existsSync(path.join(REPO, ATTIC)) || fs.existsSync(`${ROOT}RECOMMENDATIONS.md`)) problems.push(`git mv story/RECOMMENDATIONS.md ${ATTIC} first`);

// the procedure: where Book-wide findings go now
const PCC = `${ROOT}PAIZO-CONTENT-COMPLETE.md`;
inBlock(PCC, 'single scene can carry goes into `RECOMMENDATIONS.md`.', 'single scene can carry goes into How Book One is built, in `DEPTH.md` (the first such list, of 22 November, is in the attic: `attic/story/RECOMMENDATIONS.md`).');
inBlock(PCC, 'written into `RECOMMENDATIONS.md`.', 'written into How Book One is built, in `DEPTH.md`.');
inBlock(`${ROOT}ledger/PROTOCOL.md`, '`RECOMMENDATIONS.md` holds what belongs to the whole Book and to', '`RECOMMENDATIONS.md`, now in the attic (`attic/story/RECOMMENDATIONS.md`, C137), held what belongs to the whole Book and to');
// pointers to the page, as a record of where it is
simple(`${ROOT}README.md`, '- `RECOMMENDATIONS.md` holds', '- `attic/story/RECOMMENDATIONS.md` (in the attic since C137) holds', 1);
simple(`${ROOT}scenes/E0.md`, '`RECOMMENDATIONS.md`', '`attic/story/RECOMMENDATIONS.md`', 5);
for (const f of ['book-agent.md', 'boss-agent.md', 'plot-2-paizo-pass.md']) {
  const file = path.join(MEMORY, f);
  out.set(file, get(file).replace(/(?<![\w/.-])RECOMMENDATIONS\.md/g, ATTIC));
}
// the four decisions
const decFile = `${ROOT}ledger/decisions.md`;
for (const id of ['D148', 'D149', 'D150', 'D151']) {
  const t = get(decFile);
  const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?in: )([^\\n]*)\\n`);
  const m = re.exec(t);
  if (!m || !m[2].includes('doc:RECOMMENDATIONS.md')) { problems.push(`${id}: in: does not name doc:RECOMMENDATIONS.md`); continue; }
  out.set(decFile, t.replace(re, (all, head, was) => `${head}${was.replace('doc:RECOMMENDATIONS.md', `doc:../${ATTIC}`)}\n`));
}
// the attic's index: a section for C137, which RIFTS and FOUNDERS join in step 3
const index = path.join(REPO, 'attic/README.md');
simple(index, '## Deleted for good, 26 November 2026', `## story/'s tidy, 26 November 2026, at her word (C137)

| Old path | What it was | Why it left |
| --- | --- | --- |
| \`story/RECOMMENDATIONS.md\` (first \`reviews/plot-2.0/RECOMMENDATIONS.md\`) | The Paizo pass's last document (22 November): what belongs to the whole of Book One and to no single scene, with her four decisions folded in (D148 to D151) | Done: D148 to D150 are carried into E0 and the gallery, and D151 is FRAME-SCALE.md's. What no scene carries now goes into DEPTH.md's How Book One is built (C137) |

## Deleted for good, 26 November 2026`, 1);

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
for (const [f, text] of out) {
  const raw = fs.readFileSync(f, 'utf8');
  if (lf(raw) === text) continue;
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${f.replace(REPO, '').replace(MEMORY, '~memory').replace(/^[\\/]/, '')}`);
}
