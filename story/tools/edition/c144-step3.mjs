// C144 step 3 (26 November 2026): Chapter 3 is cut into Episodes Five and Six, and Episode Five is deepened.
// The whole chapter is cut at once, because an episode heading re-parents every heading after it: Episode Six's scenes
// are put in order and numbered under their own heading now, and deepened in step 4. One rename map carries the
// twelve old ids to their new ones across the ledger and ART.md.
// Episode Five: the refit; the test pilot's school; the wall trap; the interview; Playing the enemy (new, D192); the
// people who pay; the Blue Pigeon. Each gains its cause from R4, the minor cast met twice or more a moment of their own
// where they appear (bi-dkb: the Lance's four, Kanbara, Vetch, Kagami), and the routes and holes found. The interview
// is aligned to R4: on the road where the dozen went home, Doctor Hirata walks into the Harbour Court herself. The Blue
// Pigeon's levers name its rooms; its rooms follow in a round of their own once their form is agreed (C145).
// No sealed section is touched.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const problems = [];
const files = new Map();
const get = (f) => (files.has(f) ? files.get(f) : lf(fs.readFileSync(f, 'utf8')));
const starts = (l) => /^\s*(- |\d+\. )/.test(l);
function find(file, anchor) {
  const text = get(file);
  const lines = text.split('\n');
  const hits = [...text.matchAll(wordsRe(anchor))];
  if (hits.length !== 1) { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" found ${hits.length} times`); return null; }
  const at = text.slice(0, hits[0].index).split('\n').length - 1;
  let a = at; while (a > 0 && lines[a - 1].trim() && !starts(lines[a])) a -= 1;
  let b = at + 1; while (b < lines.length && lines[b].trim() && !starts(lines[b])) b += 1;
  return { lines, a, b };
}
function swap(file, anchor, from, to) {
  const p = find(file, anchor); if (!p) return;
  const { lines, a, b } = p;
  const old = lines.slice(a, b).join(' ').replace(/\s+/g, ' ').trim();
  if (old.split(from).length !== 2) { problems.push(`${path.basename(file)}: "${from.slice(0, 60)}" is not once in its paragraph`); return; }
  const item = /^(\s*)(- |\d+\. )/.exec(lines[a]);
  const hang = item ? item[1] + ' '.repeat(item[2].length) : '';
  const lead = item ? item[1] : '';
  const wrapped = wrap(`${'X'.repeat(lead.length)}${old.replace(from, to)}`, hang).replace(/^X*/, lead);
  lines.splice(a, b - a, ...wrapped.split('\n'));
  files.set(file, lines.join('\n'));
}
function after(file, anchor, para, hang = '') {
  const p = find(file, anchor); if (!p) return;
  if (hang) { p.lines.splice(p.b, 0, ...wrap(para, hang).split('\n')); files.set(file, p.lines.join('\n')); return; }
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...wrap(para).split('\n'));
  files.set(file, p.lines.join('\n'));
}
function rowSwap(file, first, from, to) {
  const t = get(file);
  const rows = t.split('\n').filter((l) => l.startsWith(`| ${first} |`) && l.includes(from));
  if (rows.length !== 1) { problems.push(`row "${first}" with "${from.slice(0, 40)}" found ${rows.length} times`); return; }
  files.set(file, t.replace(rows[0], rows[0].replace(from, to)));
}
const md = (lines) => lines.flatMap((l) => (!l.trim() || /^(#|\|)/.test(l) ? [l] : (/^- /.test(l) ? wrap(l, '  ') : wrap(l)).split('\n'))).join('\n');

const DEPTH = `${ROOT}DEPTH.md`;

// ================================================================ the additions, scene by scene
// --- the refit
after(DEPTH, 'Each player rebuilds a machine. It is the refit that comes with every level mark:',
  '(Why this week, and why by Tuesday. A refit comes with every level, through Hulda Brack\'s shop. This one has a date on it as well: the Duty Lance has asked for the six\'s machines on the range on Tuesday afternoon, and Brack will not send a machine half-built to anybody\'s exercise. So whatever the fitter has signed by Tuesday noon is on the machine for Playing the enemy, and whatever she has not waits.)');
swap(DEPTH, '(What nobody knows yet. Every choice made in this shop is a tactic,', 'will go straight for whatever these six have come to lean on.)',
  'will go straight for whatever these six have come to lean on. And every refit she signs is on Mr. Pell\'s desk at the steelworks within the day, by a road nobody on the island has seen.)');
after(DEPTH, '**A player builds something that only fights.** She signs it, and asks the week\'s question herself:',
  '- **A player builds for Tuesday.** A refit made to beat the Lance on the range is a refit like any other, and she signs it on its merits. Afterwards she asks, as always, what it is for.', '  ');
swap(DEPTH, '**Levers.** What to build. Whether to change machines. How to get it past her:', 'What to ask the Young One.',
  'What to ask the Young One. What it has to do on Tuesday, against the Lance.');
// --- the test pilot's school
after(DEPTH, 'At dawn, before the range officer is up, something enormous and badly painted is waiting',
  '(Why now. He has watched them on the third day, on the shoal and in a market that stood still, and he has decided that they have something worth bending at last. He has also heard about Tuesday\'s exercise against the Lance, and he thinks it is the funniest thing on the island.)');
after(DEPTH, '**They tell Vetch.** Vetch forbids it again, in writing. The Test Pilot reads the order aloud on the range,',
  '- **They use one of his tricks on the Lance on Tuesday.** It works once, because nobody in the Lance has seen it done. He hears of it by supper, and is unbearable about it for a week.', '  ');
// --- the wall trap
after(DEPTH, 'A drain on the waterfront has backed up, and the harbour patrol is sent to find out why.',
  '(Why now. The little ones have stayed below since the third day, because they saw big people hit the eyes, and at the fish market a crew chief threw a spanner at one of them. The saucers have been full for a fortnight. So Pip has been doing the work of six, alone, and this is the first drain that Pip could not reach in time.)');
swap(DEPTH, '**Chief Marrow is there, with a spanner.** One of the six can stop his arm.', 'Write down who.',
  'Write down who. It was Marrow who threw one in the fish market, and Pip knows his face.');
// --- the interview
swap(DEPTH, '(How she came here. If the six spoke for the kneeling dozen at the fish market,',
  'she went home that day, and was arrested this week at a demonstration.',
  'she went home that day. When she heard that Sergeant Banba had a warrant for the woman who leads them, she walked into the Harbour Court herself, with her knitting, before he could serve it. He stands by the door now with the warrant in his pocket, and says nothing.');
after(DEPTH, '**The room.** A police interview room, with a window that does not open.',
  '(Who sits beside her. A detainee under the Calm Statute is entitled to an advocate, and hers is Advocate Kagami, who teaches the six civics two mornings a week and spends the rest defending people held under this statute. He says nothing for the first twenty minutes, and watches. Then he asks the inspector one question, mildly: under which section of the Statute is a prayer an alarm? Nobody in the room can answer it, and he writes that down. If Shinobu went home with her father, he nods to the six as he sits down, and they are the only people in the room he nods to.)');
// --- the people who pay
after(DEPTH, 'On Wednesday a launch brings seven people in good coats across the harbour.',
  '(Why now. A wire came the week the fortnight ended: last spring, four minutes of bells, and nothing; this spring, no bells, and something, twice; what are we paying for? The Deputy Director handed it, and the delegation, to the one man on the island who reads everything before he answers.)');
after(DEPTH, '**The fish market held, by stillness.** The exact questioner asks how a crowd was made to stand still.',
  '- **They played the enemy yesterday.** The exact questioner has heard of it, and asks who won, and then the better question: whether the Lance fired.', '  ');
// --- the Blue Pigeon
after(DEPTH, 'The city\'s second request: a jazz club on the Slope is storing instruments too heavy to be instruments.',
  '(Why now. Over lunch a gentleman from the steelworks mentioned a jazz club to the mayor\'s secretary, and a singer who cannot be bought. The mayor signed the request, because the city must be seen to do something about the gangs, and Mr. Ibuki brings it with a bow. Everything he says about it is true.)');
swap(DEPTH, '**Levers.** Come in uniform, or as customers. During the set, or after closing. The back room.',
  'Come in uniform, or as customers. During the set, or after closing. The back room.',
  'Come in uniform, or as customers, down the pawnshop\'s stair. During the set, or after closing. The cloakroom, the floor and the stage, what is under the stage, the back room, and the back door to the alley.');

// ================================================================ the Book's own pages, where the cut changes them
rowSwap(DEPTH, 'Chapter 3, which becomes Episodes Five and Six', '| Chapter 3, which becomes Episodes Five and Six | One week | 4 | The section that gets noticed | 10 |',
  '| Episode Five | Monday to Wednesday of the refit week | 4 | The section that gets noticed | 5 |\n| Episode Six | The rest of that week | 4, then 5 | The section that gets noticed | 5 |');
rowSwap(DEPTH, '4', '| 4 | The Works Yard |', '| 4 | The Works Yard, and Playing the enemy |');
rowSwap(DEPTH, 'The Works Yard', 'That machines matter, and how these six fight |', 'That machines matter, and how these six fight, which it watched on the range |');
swap(DEPTH, '**The Lance walks.** It arrives one machine short, and Captain Oshiro asks on the net, once,',
  'A true answer from the six stops her at the end of the street.',
  'A true answer from the six stops her at the end of the street. If they played the enemy as the things really are, she has asked before the Lance is in sight of the street. If they played monsters, she does not ask, and the Lance comes in with its guns out.');
{
  const t = get(DEPTH);
  const rows = t.split('\n').filter((l) => l.startsWith('| The refit |'));
  if (rows.length !== 1) problems.push(`the record's refit row found ${rows.length} times`);
  else files.set(DEPTH, t.replace(rows[0], `${rows[0]}\n| Playing the enemy | *The exercise:* **won**, **lost with honour**, or **no contact**; *how they played it:* **as soldiers**, **as monsters**, or **as the things really are**; *Oshiro's notebook*; *the one who never fired*; *Thimble's question*; *Kanbara's slip* | The Works Yard; Bell Street, when the Lance walks |`));
}
// Chapter 3's opening: it is two episodes now
swap(DEPTH, '*Up to ten evenings · level 4 · they are noticed*', '*Up to ten evenings · level 4 · they are noticed*', '*Two episodes, up to ten evenings · level 4 · they are noticed*');
swap(DEPTH, '**How to deal it.** The week has two fixed points. Sports Day is on the Saturday,',
  '**How to deal it.** The week has two fixed points. Sports Day is on the Saturday, in front of the people who pay for the island. The Plot Room\'s call comes after it, and ends the chapter. The refit opens the week, because it comes with the level. Everything else is a deck of nine, in any order: the test pilot\'s school, the people who pay, the Blue Pigeon, Kiri\'s card, the Counting House, the interview, the wall trap, the ambush and pump watch. The ambush comes only when the six are carrying something worth taking back. Pump watch comes only when Vetch has a reason.',
  '**How it is cut.** The week is two episodes. Episode Five, Monday to Wednesday, opens with the refit, which comes with the level, and ends with the Blue Pigeon. Episode Six, Thursday to Sunday, has Sports Day on the Saturday, in front of the people who pay for the island, and ends with the Plot Room\'s call. Each says how its scenes are dealt.');

// ================================================================ the cut: Chapter 3 into Episodes Five and Six
const E5 = md([
  '## Episode Five · Fit for Service', '',
  '*Monday to Wednesday of the refit week · level 4 · seven scenes*', '',
  'The week begins in Hulda Brack\'s shop, with a level\'s refit owed on every machine, and for three days the people the six have been looking at look back: a gnoll at dawn, a sergeant with a warrant, the best pilots on the island, seven people in good coats, and a singer who cannot be bought.', '',
  '**The episode\'s question:** who is watching us?', '',
  '(The answer, for you. Everybody who matters, each for a reason of their own. The elf from the end of the platform has read their report. The Lance wants to learn from them. The people who pay want to know what their money bought. A young pilot knows the streets they grew up in. And the thing in the sky is watching them fight, and learning what each machine leans on. Only the last of them can never be asked.)', '',
  '**How to run it.** The refit opens the week, and its work runs all three days: whatever the fitter has signed by Tuesday noon is on the machine for Scene 5. The Test Pilot\'s school is at dawn on any morning, and its other lessons can be dealt on the mornings after. Scenes 3 and 4 fall on any day. Scene 5 is Tuesday afternoon, Scene 6 is Wednesday, and Scene 7, the Blue Pigeon, is Wednesday night and ends the episode. Every evening ends with liberty.', '']);
const E6 = md([
  '## Episode Six · Engage on Sight', '',
  '*Thursday to Sunday of the refit week · level 4, and then 5 · six scenes*', '',
  'The people the six have been investigating answer back. A magician sends a card, a counting house burns, a man takes back what names his people, and on Saturday the whole island races in front of seven people in good coats. Then the Plot Room calls.', '',
  '**The episode\'s question:** who wants it left unsolved?', '',
  '(The answer, for you. Mr. Pell, who burns a building rather than let the police read its ledgers. The Soldier, who takes back whatever names his people, and hurts nobody doing it. And a works manager who wants a shed kept shut, and has never been inside it. Only the first of them knows what he is hiding.)', '',
  '**How to run it.** Kiri\'s card comes after the Blue Pigeon. The Counting House burns on the night before the police\'s dawn raid. The ambush comes only when the six hold something worth taking back, and pump watch only when Vetch\'s book gives him a reason. Sports Day is on the Saturday. The Plot Room\'s call comes after it, whatever they chose, and ends the chapter.', '']);
const S5 = md(lf(fs.readFileSync(path.join(HERE, 'c144-step3', 's5-playing-the-enemy.md'), 'utf8')).trimEnd().split('\n'));
const ORDER = [
  // [old heading, new heading, old id, new id]
  ['The refit', 'Scene 1 · The refit', 'B1.C3/the-refit', 'B1.C3.E5.S1'],
  ['The test pilot\'s school', 'Scene 2 · The test pilot\'s school', 'B1.C3/the-test-pilots-school', 'B1.C3.E5.S2'],
  ['The wall trap', 'Scene 3 · The wall trap', 'B1.C3/the-wall-trap', 'B1.C3.E5.S3'],
  ['The interview', 'Scene 4 · The interview', 'B1.C3/the-interview', 'B1.C3.E5.S4'],
  [null, 'Scene 5 · Playing the enemy', null, 'B1.C3.E5.S5'],
  ['The people who pay', 'Scene 6 · The people who pay', 'B1.C3/the-people-who-pay', 'B1.C3.E5.S6'],
  ['The Blue Pigeon', 'Scene 7 · The Blue Pigeon', 'B1.C3/the-blue-pigeon', 'B1.C3.E5.S7'],
  ['Kiri\'s card, and her show', 'Scene 1 · Kiri\'s card, and her show', 'B1.C3/kiris-card-and-her-show', 'B1.C3.E6.S1'],
  ['The Counting House', 'Scene 2 · The Counting House', 'B1.C3/the-counting-house', 'B1.C3.E6.S2'],
  ['The ambush', 'Scene 3 · The ambush', 'B1.C3/the-ambush', 'B1.C3.E6.S3'],
  ['Pump watch', 'Scene 4 · Pump watch', 'B1.C3/pump-watch', 'B1.C3.E6.S4'],
  ['Sports Day', 'Scene 5 · Sports Day', 'B1.C3/sports-day', 'B1.C3.E6.S5'],
  ['The Plot Room\'s call · the Works Yard', 'Scene 6 · The Plot Room\'s call · the Works Yard', 'B1.C3/the-plot-rooms-call-the-works-yard', 'B1.C3.E6.S6'],
];
if (!problems.length) {
  const t = get(DEPTH);
  const a = t.indexOf('\n### The refit\n');
  const b = t.indexOf('\n## Chapter 4 · Irregular\n');
  if (a < 0 || b < 0 || b < a) problems.push('Chapter 3: its deck was not found');
  else {
    const region = t.slice(a + 1, b + 1); // from "### The refit" to just before "## Chapter 4"
    const parts = region.split(/^(?=### )/m);
    const byTitle = new Map(parts.map((p) => [p.split('\n')[0].replace(/^### /, ''), p.slice(p.indexOf('\n') + 1)]));
    const want = ORDER.filter((o) => o[0]).map((o) => o[0]);
    if (byTitle.size !== want.length || want.some((w) => !byTitle.has(w))) problems.push(`Chapter 3's deck is not the twelve expected: ${[...byTitle.keys()].join(' | ')}`);
    else {
      const body = (o) => (o[0] ? `### ${o[1]}\n${byTitle.get(o[0])}` : `${S5}\n\n`);
      const e5 = ORDER.slice(0, 7).map(body).join('');
      const e6 = ORDER.slice(7).map(body).join('');
      files.set(DEPTH, `${t.slice(0, a + 1)}${E5}\n${e5}${E6}\n${e6}${t.slice(b + 1)}`);
    }
  }
}

// ================================================================ the ledger
const RENAME = ORDER.filter((o) => o[2]).map((o) => [o[2], o[3]]);
const renameIn = (text) => RENAME.reduce((s, [from, to]) => s.replace(new RegExp(`${from.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(?![a-z0-9-])`, 'g'), to), text);
const LEDGER = fs.readdirSync(`${ROOT}ledger`).filter((f) => f.endsWith('.md')).map((f) => `${ROOT}ledger/${f}`);
for (const f of [...LEDGER, `${ROOT}ART.md`]) {
  if (f.endsWith('plan.md')) continue;
  const t = get(f);
  const r = renameIn(t);
  if (r !== t) files.set(f, r);
}
// the plan: Chapter 3's records, renamed, retitled and put in the episodes' order, with three new records
{
  const PLAN = `${ROOT}ledger/plan.md`;
  const t = get(PLAN);
  const a = t.indexOf('\n## B1.C3 · Chapter 3 · Retrofit\n');
  const b = t.indexOf('\n## B1.C4 · ');
  if (a < 0 || b < 0) problems.push('plan.md: Chapter 3 not found');
  else {
    const block = t.slice(a + 1, b + 1);
    const recs = block.split(/^(?=## )/m);
    const byId = new Map(recs.map((r) => [r.split(' · ')[0].replace(/^## /, ''), r]));
    const fields = (id) => { const r = byId.get(id); if (!r) { problems.push(`plan.md: no record ${id}`); return ''; } return r.slice(r.indexOf('\n') + 1).replace(/\n+$/, ''); };
    const out = [byId.get('B1.C3').replace(/\n+$/, ''), byId.get('B1.C3/the-world-answers').replace(/\n+$/, ''), '## B1.C3.E5 · Episode Five · Fit for Service\nkind: episode'];
    for (const o of ORDER) {
      if (o[3] === 'B1.C3.E6.S1') out.push('## B1.C3.E6 · Episode Six · Engage on Sight\nkind: episode');
      if (!o[2]) out.push(`## ${o[3]} · ${o[1]}\nkind: scene\nkey: yes\nbeat: Section Nine plays the hostiles against the Duty Lance on the range, with practice rounds, and the thing in the sky watches. What the Captain writes down is what the Lance does at Bell Street (D192).`);
      else out.push(`## ${o[3]} · ${o[1]}\n${fields(o[2])}`);
    }
    files.set(PLAN, `${t.slice(0, a + 1)}${out.join('\n\n')}\n\n${t.slice(b + 1)}`);
  }
}
// cards: where the story now tells each of them
{
  const CARDS = `${ROOT}ledger/cards.md`;
  let t = get(CARDS);
  const add = (id, sec) => {
    const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?told: )([^\\n]*)`);
    if (!re.test(t)) { problems.push(`cards: ${id} has no told`); return; }
    t = t.replace(re, (all, head, told) => (told.split(', ').includes(sec) ? all : `${head}${told}, ${sec}`));
  };
  for (const id of ['oshiro', 'kessel', 'silver-heron', 'iron-plum', 'gale', 'thimble', 'young-one', 'duty-lance', 'kanbara', 'vetch']) add(id, 'B1.C3.E5.S5');
  add('kagami', 'B1.C3.E5.S4');
  files.set(CARDS, t);
}
// voices: the Lance's window is the exercise now; the Young One and the thing in the sky are seen there
{
  const V = `${ROOT}ledger/voices.md`;
  let t = files.get(V) ?? get(V);
  const from = 'at: B1.C3/the-world-answers, B1.C3, B1.C4/bell-street';
  if (t.split(from).length !== 2) problems.push('voices: the Lance\'s at was not found once');
  else t = t.replace(from, 'at: B1.C3/the-world-answers, B1.C3.E5.S5, B1.C4/bell-street');
  for (const id of ['V-young-one', 'V-watcher']) {
    const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?at: )([^\\n]*)`);
    if (!re.test(t)) problems.push(`voices: ${id} has no at`);
    else t = t.replace(re, (all, head, at) => `${head}${at}, B1.C3.E5.S5`);
  }
  files.set(V, t);
}
// secrets: the roads through the exercise
{
  const S = `${ROOT}ledger/secrets.md`;
  let t = files.get(S) ?? get(S);
  for (const id of ['S-young-one', 'S-watcher']) {
    const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?roads: )([^\\n]*)`);
    if (!re.test(t)) problems.push(`secrets: ${id} has no roads`);
    else t = t.replace(re, (all, head, roads) => `${head}${roads}, B1.C3.E5.S5`);
  }
  files.set(S, t);
}
// D192
{
  const D = `${ROOT}ledger/decisions.md`;
  const t = files.get(D) ?? get(D);
  if (t.includes('\n## D192 ')) problems.push('D192 is already in decisions.md');
  else files.set(D, `${t.replace(/\n+$/, '')}\n\n## D192 · Playing the enemy: Section Nine plays the hostiles against the Duty Lance\nsays: In Episode Five, at Captain Oshiro's request, the Duty Lance holds an exercise on the range at low water with practice rounds, and Section Nine plays the hostiles: as soldiers, as monsters, or as the things really are. What the Captain writes down is how the Lance behaves when it walks at Bell Street. It is also where the thing in the sky watches the six fight with their refits, which the Works Yard's things then go for. A new fight at level 4, plot-critical, under her C144 ("Add a few, each plot-critical"); the Boss ruled that it stands, and she may strike it.\ntopic: kurose\nfrom: C144\nin: B1.C3.E5.S5, B1.C3/the-world-answers, B1.C4/bell-street\nstatus: fixed\n`);
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-c144-step3.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
