// The line's own check (TEAM.md; the Boss Agent's, 24 November 2026).
//
// Every scene on the line has a working file, scenes/<id>.md, with a "Where it stands" table of its eight stages.
// On 24 November all four finished scenes still showed stages "waiting" that were long done, and a stamped scene
// looked unfinished. This holds each working file to its own record and to the seal in ledger/lock.json:
//
//   seal    a sealed scene shows stage 7 done, and a scene showing stage 7 done is sealed
//   record  a stage marked done has its section written, not only the line in brackets under the heading
//   order   no stage is done while a stage before it is not
//   one     one scene at a time: at most one unsealed scene is being worked; the rest are marked held
//   read    every file in scenes/ is read: its "Where it stands" table holds the eight stages, 0 to 7, or the file
//           says on a line of its own that it is **Not on the line.** (a record, such as how a scene was made).
//           Until 25 November a table that could not be read set its file aside in silence, and the check passed
//           without having read it (D183).
//
//   node tools/line.mjs                  where every scene on the line stands, and what the check finds
//   node tools/line.mjs --board          the same, beside each scene's card on the board (runs bd)
//   node tools/line.mjs open <id> <title>  makes a scene's working file, with the checklist at its head (stage 0)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROOT } from './lib.mjs';

export const STAGES = [
  ['0. Opened', 'Boss'],
  ['1. Narrative pass', 'Plot'],
  ['2. Mechanics pass', 'Paizo Rules and Mechanics'],
  ['3. Edition', 'Plot'],
  ['4. What it needs', 'Map, Midjourney, NPC, Combat Map; Stagecraft and Scene, with the Audio Technician (sound)'],
  ['5. Built', 'Book, with Stagecraft and Scene'],
  ['6. Proved', 'QA'],
  ['7. Live', 'Boss'],
];

// The section that records each stage (stages 0 and 3 are recorded in the table and the hand-overs).
export const SECTION_OF = { 1: 'Narrative pass', 2: 'Mechanics pass', 4: 'What it needs in Foundry', 5: 'Built', 6: 'Proved', 7: 'Live' };

const PLACEHOLDER = /^\*\(.*\)\*$/;
const TABLE = 'Where it stands';

/** A file in scenes/ that is a record and not a working file says so on a line of its own, and why. */
export const NOT_ON_THE_LINE = /^\*\*Not on the line\.\*\*/m;

/**
 * Reads a working file: its id and title, its stage rows, and which sections hold more than their placeholder. The
 * stage rows are read from the "Where it stands" table only, so that a numbered table elsewhere is not taken for it.
 */
export function readScene(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const [id, ...rest] = (lines[0] || '').replace(/^#\s+/, '').split(' · ');
  const rows = [];
  const from = lines.findIndex((l) => l.trim() === `## ${TABLE}`);
  const to = from < 0 ? from : lines.findIndex((l, i) => i > from && /^## /.test(l));
  for (const l of from < 0 ? [] : lines.slice(from + 1, to < 0 ? lines.length : to)) {
    const m = /^\|\s*(\d)\.\s+([^|]+?)\s*\|\s*([^|]*?)\s*\|\s*(.*?)\s*\|\s*$/.exec(l);
    if (!m) continue;
    const state = m[4];
    rows.push({ n: Number(m[1]), stage: `${m[1]}. ${m[2]}`, owner: m[3], state,
      done: /^(done|not needed)\b/i.test(state), held: /^held\b/i.test(state) });
  }
  const filled = {};
  for (let i = 0; i < lines.length; i++) {
    const h = /^## (.+)$/.exec(lines[i]);
    if (!h) continue;
    let j = i + 1, body = [];
    for (; j < lines.length && !/^## /.test(lines[j]); j++) body.push(lines[j]);
    const real = body.filter((l) => l.trim());
    if (real.length && PLACEHOLDER.test(real[0].trim())) real.shift();
    filled[h[1].trim()] = real.length > 0;
  }
  return { id: id.trim(), title: rest.join(' · ').trim(), rows, filled, table: from >= 0 };
}

/** Why the line cannot read a working file, or null when its table holds the eight stages, 0 to 7, in order. */
export function tableProblem(scene) {
  if (!scene.table) return `has no "## ${TABLE}" table`;
  const ns = scene.rows.map((r) => r.n);
  if (ns.length === STAGES.length && ns.every((n, i) => n === i)) return null;
  return `has ${ns.length} stage row${ns.length === 1 ? '' : 's'} in its "${TABLE}" table (${ns.join(', ') || 'none'}), not the eight stages 0 to 7 in order`;
}

/** The first stage not yet done, or null when all eight are. */
export const currentStage = (scene) => scene.rows.find((r) => !r.done) || null;

/** What the check finds, for scenes read by readScene and the seals of ledger/lock.json (its `validated`). */
export function lineFindings(scenes, validated = {}) {
  const out = [];
  const say = (rule, id, text) => out.push({ rule, id, text });
  for (const s of scenes) {
    const live = s.rows.find((r) => r.n === 7);
    const sealed = Boolean(validated[s.id]);
    if (sealed && !live?.done) say('seal', s.id, 'is sealed in lock.json, but its table does not show stage 7 done');
    if (!sealed && live?.done) say('seal', s.id, 'shows stage 7 done, but is not sealed in lock.json');
    for (const r of s.rows) {
      const section = SECTION_OF[r.n];
      if (r.done && section && !s.filled[section]) say('record', s.id, `shows "${r.stage}" done, but its section "${section}" is empty`);
      const before = s.rows.find((b) => b.n < r.n && !b.done);
      if (r.done && before) say('order', s.id, `shows "${r.stage}" done while "${before.stage}" is not`);
    }
  }
  const working = scenes.filter((s) => !validated[s.id] && s.rows.some((r) => r.done) && currentStage(s) && !currentStage(s).held);
  if (working.length > 1) {
    say('one', working.map((s) => s.id).join(', '), 'are all being worked at once: one scene at a time, so mark all but one "held" (TEAM.md)');
  }
  return out;
}

/** Orders scene ids as they are played: E0, then each Book, Chapter and Episode, its cold open, then its scenes. */
export function playOrder(id) {
  if (/^E0\b/.test(id)) return [0];
  const m = /^B(\d+)\.C(\d+)\.E(\d+)(?:\.S(\d+)|\/.*)?$/.exec(id);
  return m ? [1, +m[1], +m[2], +m[3], m[4] ? +m[4] : 0] : [9, id];
}
const byPlay = (a, b) => {
  const x = playOrder(a.id), y = playOrder(b.id);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    if (x[i] === undefined) return -1;
    if (y[i] === undefined) return 1;
    return x[i] < y[i] ? -1 : 1;
  }
  return 0;
};

/**
 * Every working file on the line. A file that says it is **Not on the line.** is a record, and set aside; any other
 * file whose table cannot be read is `unread`, with the reason, and fails the check (lineReport).
 */
export function loadLine(root = ROOT) {
  const dir = path.join(root, 'scenes');
  const scenes = [], aside = [], unread = [];
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const s = { file: f, ...readScene(text) };
    if (NOT_ON_THE_LINE.test(text)) { aside.push(s); continue; }
    const why = tableProblem(s);
    if (why) unread.push({ file: f, why });
    else scenes.push(s);
  }
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'ledger', 'lock.json'), 'utf8'));
  return { scenes: scenes.sort(byPlay), aside, unread, validated: lock.validated || {} };
}

/** The line's whole check for a folder: a finding for each file it cannot read, then what lineFindings finds. */
export function lineReport(root = ROOT) {
  const { scenes, aside, unread, validated } = loadLine(root);
  const findings = [
    ...unread.map((u) => ({ rule: 'read', id: `scenes/${u.file}`,
      text: `${u.why}, so the line cannot read it. Mend the table; or, if the file is a record, say so on a line of its own that begins **Not on the line.**` })),
    ...lineFindings(scenes, validated),
  ];
  return { scenes, aside, validated, findings };
}

/** A new working file, with the checklist at its head and every section's placeholder. */
export function workingFile(id, title, date) {
  const row = ([stage, owner], i) => `| ${stage} | ${owner} | ${i === 0 ? `done, ${date}` : i === 1 ? 'next' : 'waiting'} |`;
  return [
    `# ${id} · ${title}`, '',
    `*The scene's working file, by the line in TEAM.md. Opened on ${date}, at the Boss's word.`,
    'Kept when the scene is done: it is the record of why the scene is ready.*', '',
    '## Where it stands', '', '| Stage | Owner | State |', '| --- | --- | --- |', ...STAGES.map(row), '',
    '## What is already known', '', '*(At the table; her decisions that land here; its places; its picture.)*', '',
    '## Hand-overs', '', '*(Each hand-over as it is made: the day, who to whom, and what is wanted.)*', '',
    '## Narrative pass', '', '*(The Plot Agent: the story. Is it a good story, and does it hang together? The checklist\'s questions on the story, and the hunt for holes.)*', '',
    '## Holes', '', '*(Every possible plot hole anyone finds in this scene, by TEAM.md\'s rule (C71, D157): who found it, small or big, and what was changed, or what was put to Ingram and what she decided.)*', '',
    '## Mechanics pass', '', '*(The Paizo Rules and Mechanics Agent writes here: the card, and the gallery entries it needs.)*', '',
    '## What it needs in Foundry', '', '*(Place, picture, statblocks, top-down map, sound: each with who was asked, and when.)*', '',
    '## Built', '', '*(The Book Agent and the Stagecraft and Scene Agent: the page and its words, the stage and its life, the sound.)*', '',
    '## Proved', '', '*(The QA Agent\'s findings, who fixed each, and the re-check.)*', '',
    '## Live', '', '*(The Boss: what was seen on the live server, the in-depth description, the stamp, the commit.)*', '',
  ].join('\n');
}

function board() {
  try {
    const raw = execFileSync('bd', ['list', '--all', '--json', '-n', '0', '--label-pattern', 'scene:*'], { encoding: 'utf8' });
    return JSON.parse(raw);
  } catch (e) {
    console.error(`bd could not be read (${e.message.split('\n')[0]}); the board is left out.`);
    return null;
  }
}

function main(argv) {
  if (argv[0] === 'open') {
    const [, id, ...words] = argv;
    if (!id || !words.length) throw new Error('usage: node tools/line.mjs open <section id> "<Scene N · Title>"');
    const file = path.join(ROOT, 'scenes', `${id.replace(/\//g, '-')}.md`);
    if (fs.existsSync(file)) throw new Error(`${path.relative(ROOT, file)} exists already`);
    const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    fs.writeFileSync(file, workingFile(id, words.join(' '), date));
    console.log(`Made ${path.relative(ROOT, file)}: stage 0 done, stage 1 next. Claim its card on the board.`);
    return 0;
  }
  const { scenes, aside, validated, findings } = lineReport();
  const cards = argv.includes('--board') ? board() : null;
  for (const s of scenes) {
    const now = currentStage(s);
    const where = now ? `${now.stage}: ${now.state}` : `live${validated[s.id] ? ', sealed' : ''}`;
    console.log(`${s.id.padEnd(32)} ${where}`);
    if (!cards) continue;
    const mine = cards.filter((c) => (c.labels || []).includes(`scene:${s.id}`));
    const own = mine.find((c) => / down the line$/.test(c.title || ''));
    const stage = own && (own.labels || []).map((l) => /^stage:(\d)$/.exec(l)).filter(Boolean).map((m) => +m[1]);
    if (!own) console.log('    the board: no card of its own');
    else {
      const closed = own.status === 'closed';
      if (closed && now) console.log(`    the board: ${own.id} is closed, but the file is at ${now.stage}`);
      if (!closed && !now) console.log(`    the board: ${own.id} is still ${own.status}, but the file shows the scene live`);
      if (!closed && now && stage?.length && !stage.includes(now.n)) console.log(`    the board: ${own.id} says stage ${stage.join(', ')}, the file ${now.n}`);
    }
    const open = mine.filter((c) => c !== own && c.status !== 'closed');
    if (open.length) console.log(`    still open: ${open.map((c) => `${c.id} (P${c.priority})`).join(', ')}`);
  }
  if (aside.length) console.log(`\nRecorded, not on the line: ${aside.map((s) => s.file).join(', ')}`);
  console.log(findings.length ? `\n${findings.length} finding(s):`
    : '\nThe line\'s check passes (form only: every working file was read, and each table agrees with its seal, its records and its order; it does not read the scenes).');
  for (const f of findings) console.log(`  ${f.rule}: ${f.id} ${f.text}`);
  return findings.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 2; }
}
