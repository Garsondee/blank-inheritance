// C143 (26 November 2026): "Yes, it rang". In Neth 4879, when Manako fed the Watcher by accident, saw an eye and struck
// at it, the Dawnflower rang, asking for calm. Told where it stands (Part One, section 13, The chemist), on the spine as
// an event of its own beside the night it belongs to, and as one more true record in the Bell Office: a quiet road back
// to Manako's past, kept in step with S-nobu, whose truth that night rests on. The table learns it at Book Three's
// audit (B3.C9), so the strip waits in the back room until then, and pays there. A bench fire is not one of the city's
// worst nights, so Calder's table is left alone. No sealed section is touched.
import fs from 'node:fs';
import path from 'node:path';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const problems = [];
const files = new Map();
const get = (f) => (files.has(f) ? files.get(f) : lf(fs.readFileSync(f, 'utf8')));

function find(file, anchor) {
  const text = get(file);
  const lines = text.split('\n');
  const hits = [...text.matchAll(wordsRe(anchor))];
  if (hits.length !== 1) { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" found ${hits.length} times`); return null; }
  const at = text.slice(0, hits[0].index).split('\n').length - 1;
  let a = at; while (a > 0 && lines[a - 1].trim()) a -= 1;
  let b = at + 1; while (b < lines.length && lines[b].trim()) b += 1;
  return { lines, a, b };
}
function swap(file, anchor, from, to) {
  const p = find(file, anchor); if (!p) return;
  const old = p.lines.slice(p.a, p.b).join(' ').replace(/\s+/g, ' ').trim();
  if (old.split(from).length !== 2) { problems.push(`${path.basename(file)}: "${from.slice(0, 60)}" is not once in its paragraph`); return; }
  p.lines.splice(p.a, p.b - p.a, ...wrap(old.replace(from, to)).split('\n'));
  files.set(file, p.lines.join('\n'));
}
function after(file, anchor, para) {
  const p = find(file, anchor); if (!p) return;
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...wrap(para).split('\n'));
  files.set(file, p.lines.join('\n'));
}
function field(file, id, name, from, to) {
  const t = get(file);
  const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?${name}: )([^\\n]*)\\n`);
  const m = re.exec(t);
  if (!m || m[2].split(from).length !== 2) { problems.push(`${id}: ${name}: "${from.slice(0, 50)}" not found once`); return; }
  files.set(file, t.replace(re, (all, head, was) => `${head}${was.replace(from, to)}\n`));
}
// a new record after the record with this id
function recordAfter(file, id, record) {
  const t = get(file);
  const at = t.indexOf(`\n## ${id} · `);
  const next = at < 0 ? -1 : t.indexOf('\n## ', at + 1);
  if (at < 0 || next < 0) { problems.push(`${path.basename(file)}: ${id} not found`); return; }
  files.set(file, `${t.slice(0, next)}\n${record}\n${t.slice(next)}`);
}

const DEPTH = `${ROOT}DEPTH.md`;
const SECRETS = `${ROOT}ledger/secrets.md`;
const SPINE = `${ROOT}ledger/spine.md`;

// Part One, section 13, The chemist
swap(DEPTH, '(What kind of accident it was. He is not a clumsy man', 'and the first human answer is fire.)',
  'and the first human answer is fire. And on the hill, as he reached for the burner, the Dawnflower rang, asking for calm, as it does whenever a frightened person is about to strike at something that means no harm. No counted bell rang, because the bells never ring for the Watcher. The Bell Office\'s recorder marked that one stroke in the column nobody reads, and the strip is still in its back room, waiting for whoever sets it beside the night of the bench fire. Book Three\'s audit is where your players can.)');

// Book Three, Chapter 9, The audit: the road pays
after(DEPTH, '(What the six learn at the audit, and no more.',
  '(One more true record, if they think to look. Once they know that the lab boy was Nobu, the night of the jar has a date: the registry\'s note that sent a junior chemist home for overwork, in Neth 4879, signed by a skeleton in a white coat, and the island\'s report of a bench fire, with its hour. The Bell Office keeps the strip of that night. At that hour there is one stroke, in the narrow column, and no counted bell: the Dawnflower. A table that reads it knows what the lab boy could never swear to: that the young chemist struck at something real, and that the one bell which asks for calm was asking him not to. Miss Tanuma, or Brother Calder, can find it in a minute. Nobody hands it to them, and it is the whole of the campaign\'s pattern on one strip of paper, forty-two years early.)');

// the spine: the stroke, beside the night it belongs to
recordAfter(SPINE, 'E-inert-12-opened', [
  '## E-inert-12-dawnflower · The Dawnflower rings for the chemist',
  'when: 4879-11 | Neth 4879',
  'what: As the young chemist reaches for the burner, one bell rings on the hill: the Dawnflower, asking for calm. No counted bell rings, because the bells never ring for the Watcher',
  'record: The recorder, in the column nobody reads',
  'told: P1.13/the-chemist, B3.C9/the-audit',
].join('\n'));

// S-nobu: the night it rests on has one more record
field(SECRETS, 'S-nobu', 'rests', 'E-inert-12-opened', 'E-inert-12-opened, E-inert-12-dawnflower');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-inert-12-c143.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles');
