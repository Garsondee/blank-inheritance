// C141 and C142 (26 November 2026): Bell Street and the Dawnflower, and the notes that say where a choice is deliberate.
//
// A. Bell Street (C141). She kept the twist. The officers Hori served with told him that the bells ring for danger, and
//    that people near Bell Street listen for one, so a little knowledge put him on edge at the worst moment. Part One's
//    two brackets are tied: the Dawnflower's early ring is the bell he heard, and no paradox. The breadcrumb is what was
//    already there, made to say its meaning: the strip and the police file show that while the first Child of the
//    Watcher stood in the street one bell rang, and only one; Sister Marit and Brother Calder's table can say what that
//    bell rings for. The Dawnflower becomes a source of truth about the city's history where its record can tell it,
//    from the history already written: Part One says so once, Whale Night's strip at the bell-post reads by its times,
//    Calder's table is said in full, and Bell Street counts the strip among the times they met the bell. Her name for
//    the thing in Bell Street, the first Child of the Watcher (C130), where it fits. S-envoy and S-bells-blind's roads
//    brought up to date, and the spine's Hori. In passing: Kit Issue's Nobu, "paying for a still", as S-nobu now says.
// B. Deliberate choices (C142). A bracket that opens "(On purpose." where a choice might read as a weakness: the cold
//    open, the Mind's Eye, Intake Medicals, Assembly and Kit Issue's docket; and the front matter says what the GM's
//    book is, how a secret's lines read, and what the bracket means. The front matter's retired stamp becomes the seal.
//
// Sealed sections this touches: B1.C1.E1/cold-open-first-light, B1.C1.E1.S1 and B1.C1.E1.S3, each by one new bracket
// and no other word. The Boss has the Book Agent confirm their pages and seal them again.
import fs from 'node:fs';
import path from 'node:path';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const problems = [];
const files = new Map();
const get = (f) => (files.has(f) ? files.get(f) : lf(fs.readFileSync(f, 'utf8')));
const starts = (l) => /^\s*(- |\d+\. )/.test(l);

// the paragraph or list item that holds the anchor: [first line, line after the last]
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
// within one paragraph: replace words, and wrap it again (a list item keeps its hang)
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
// a new paragraph after the one that holds the anchor
function after(file, anchor, para) {
  const p = find(file, anchor); if (!p) return;
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...wrap(para).split('\n'));
  files.set(file, p.lines.join('\n'));
}
// new list items after the item that holds the anchor
function afterItem(file, anchor, ...items) {
  const p = find(file, anchor); if (!p) return;
  if (!/^- /.test(p.lines[p.a])) { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not a list item`); return; }
  p.lines.splice(p.b, 0, ...items.flatMap((t) => wrap(`- ${t}`, '  ').split('\n')));
  files.set(file, p.lines.join('\n'));
}
// one field of one ledger record
function field(file, id, name, from, to) {
  const t = get(file);
  const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?${name}: )([^\\n]*)\\n`);
  const m = re.exec(t);
  if (!m || m[2].split(from).length !== 2) { problems.push(`${id}: ${name}: "${from.slice(0, 50)}" not found once`); return; }
  files.set(file, t.replace(re, (all, head, was) => `${head}${was.replace(from, to)}\n`));
}

const DEPTH = `${ROOT}DEPTH.md`;
const SECRETS = `${ROOT}ledger/secrets.md`;
const SPINE = `${ROOT}ledger/spine.md`;
const CARDS = `${ROOT}ledger/cards.md`;
const CHILD = 'the first Child of the Watcher';

// ---------------------------------------------------------------- A. Part One, section 14: Bell Street
swap(DEPTH, 'What lurched out between the trestles', 'What lurched out between the trestles was something like a broken doll.',
  `What lurched out between the trestles was something like a broken doll: ${CHILD}.`);
swap(DEPTH, 'A constable called Hori had come down the street',
  "He had been told one thing about Kurose's bells: when they ring, something is coming. He heard a bell begin.",
  'The officers he served with had told him what everybody near the hill knows, and it is true as far as it goes: the bells ring for danger, and in Bell Street, under the hill, people keep an ear out for one. So he came down the street listening. He heard a bell begin.');
swap(DEPTH, '(What Hori heard: one bell.', 'and because he was new and did not know which bell it was, it helped him pull the trigger.',
  'and because he knew what his station had told him, and not which bell it was, it helped him pull the trigger. A little knowledge put him on edge at the worst possible moment.');
swap(DEPTH, '(What really happened, for you alone.', 'said: this man can still be saved.)',
  'said: this man can still be saved. The one a minute before is the bell Hori heard, and it is not a paradox. The gods see what people are about to do, and she saw it a minute before the rest: a frightened constable about to fire at something that had done no harm, and the widower it would make. So she rang, as she always does, asking for calm, and to a man who knew only that the bells ring for danger, her asking sounded like the warning he had been told to listen for.)');
swap(DEPTH, '(Why nobody has seen it. Everybody in Kurose',
  'Anyone who did would see that every bell rang after the thing was already gone. That is left for your players to find.)',
  'Anyone who did would see that while the thing stood in the street one bell was ringing, and only one, and that the nineteen rang after it was already gone. That is left for your players to find. Chapter Two puts the strip and the file within their reach, and Sister Marit and Brother Calder can tell them what the one bell rings for.)');

// ---------------------------------------------------------------- A. Part One, section 12: the record that tells the truth
swap(DEPTH, '(Why the least respected bell is the one to watch.', 'Remember that when a bell rings in a tea house in Episode One,',
  'And because the Bell Office records it, though it does not count it, the narrow column at the edge of every strip since 4790 is the city\'s one honest witness to its own worst nights: set beside any other record, it says where the harm really came from. Book One puts it in front of your players at the bell-post and in Bell Street by daylight, and Brother Calder keeps its table. Remember that when a bell rings in a tea house in Episode One,');

// ---------------------------------------------------------------- A. Chapter Two: the bell-post
after(DEPTH, 'The ninth of Rova, 4797: seven, the Banker first, the Dawnflower last.',
  '(What the first find holds, for you. Read by its times, the strip of Whale Night is the whole night. The Banker rang an hour before anything appeared, for a fraud: the beast was Baldwin\'s, as the city learned eleven years later. The Dawnflower began as the town started for the road, and rang until dawn, longer than any bell on the strip. It was not ringing for the thing in the bay. It was asking a running town to stand still, and the panic was the weapon (S-whale-night). Nobody in the back room reads it that way, and nobody tells them. A table that wonders about it has a road to Flashback 7, and at Flashback 5 knows which bell it is listening to.)');
swap(DEPTH, 'before the fortnight is out he sends them a table as well', 'he sends them a table as well: the Dawnflower has rung at every one of these.',
  'he sends them a table as well: the narrow column set beside the city\'s worst nights since the strips began. The Dawnflower has rung at every one of them, longest on Whale Night, and on each it began before the worst of the harm was done.');

// ---------------------------------------------------------------- A. Episode Four: Bell Street by daylight
swap(DEPTH, 'He is not hard to find. He is the night watchman at the tram depot',
  'He had been told that when the bells ring, something is coming. And he heard a bell begin.',
  'The officers at his station had told him, in his first week, that the bells ring for danger, and that in Bell Street people keep an ear out for one. So he went down the street listening, and he heard a bell begin.');
after(DEPTH, '(The file gives a time for the shot: nineteen forty-two.',
  `(What the one bell means, and how they can learn it. When ${CHILD} stood in Bell Street, one bell was ringing, and only one: the Dawnflower. What it rings for is no secret on the hill. Sister Marit will tell anyone who asks that Sarenrae's bell asks for calm, when someone can still be saved; and Brother Calder's table, if they have it, shows it ringing on each of the city's worst nights, before the worst of the harm. A table that sets those beside the sum holds what nobody in Kurose has said aloud: the hill gave no warning of the thing at all, and the one bell that rang was asking the street not to strike. Let them say it. Why the hill could not see it waits for Bell Street (S-bells-blind).)`);
swap(DEPTH, '**Levers.** The public record. The police file, by Sumida or by Banba.', 'The night watchman.',
  'The night watchman. Sister Marit, or Calder\'s table, for what the one bell rings for.');
swap(DEPTH, '*The sum:* **done**, or not: a bell at forty-one', '*Hori:* **asked**,',
  '*The one bell:* **read**, by Sister Marit or Calder\'s table, or not. *Hori:* **asked**,');

// ---------------------------------------------------------------- A. Chapter Four: Bell Street
swap(DEPTH, '(Why the Dawnflower. It is ringing for the same reason', 'and found in a ledger. Tonight is the first time',
  `and found in a ledger; and a table that did the sum in Episode Four knows it as the one bell that rang when ${CHILD} stood in this street. Tonight is the first time`);

// ---------------------------------------------------------------- in passing: Kit Issue's Nobu, as S-nobu now says
swap(DEPTH, '(Nobu was the boy washing glassware in 4879.', 'by paying for a still.)', 'by paying a still\'s way on the island.)');

// ---------------------------------------------------------------- B. the front matter
afterItem(DEPTH, '**Brackets are for you alone.**',
  '**It is your book, and it tells you every secret.** Part One tells the whole history, the parts your players will never learn as well as the rest. Each secret says when it comes out: *the table learns it* is when your players do, *the six* when their characters do, and *the world* when Kurose does. A secret marked *never* is never told, and can still be played: its `pays:` line in `ledger/secrets.md` says how. A secret learned over several scenes is dated by the first.',
  '**(On purpose.** A bracket that opens with these words marks a choice that may look like a weakness to a reader, and says why it was made.');
swap(DEPTH, '**How to mark it up.**',
  'A scene that is live and checked is stamped ready to play, and from then on its words change only with a note from you, or a finding from your own reading of it.',
  'A scene that has been seen working on the live server is sealed. Its words can still change to make the story better, but only with a note, and it is sealed again afterwards.');

swap(DEPTH, '**Where it stands.** Book One is written to be run', 'and is stamped ready to play once it is live and checked (D153).',
  'and is sealed once it has been seen working on the live server (D153).');

// ---------------------------------------------------------------- B. Episode One's choices
after(DEPTH, '(Why it opens here. It is a cold open of pure mystery',
  '(On purpose. Five of your players watch while one old player acts. It is five minutes, told by you as a mystery, and it asks nothing of anybody but Steve, who has his five lines in advance; everybody plays a recruit by the end of Scene 1 (D167, D99).)');
after(DEPTH, '(Why this scene exists. Your players need the city\'s common knowledge',
  '(On purpose. Twenty minutes of watching, with much told and little for the players to do, is chosen. This version of Golarion and this city are new to everybody at the table, and a long opening is how they are brought in: every surprise after it needs what it shows (C141).)');
after(DEPTH, '(And the hand. His right hand came off long ago',
  '(On purpose. The doctor will not say what irregular means, and nothing the six try moves him. The scene\'s clue does not rest on him. It has three roads: the note on his desk, the six comparing their words, and his refusal itself, which answers everything he may not say. What irregular means is answered later in Book One, in Chapter Four (What irregular means).)');
after(DEPTH, '(Why it is all said aloud. The excuse is in the story\'s own facts',
  '(On purpose. Thirty minutes of speeches, on the same first evening as the Mind\'s Eye\'s twenty, is chosen and kept. The island has one morning to say what it usually teaches in a fortnight, and the five breaks give the players something to do wherever a speech would sag (C141).)');
after(DEPTH, 'Then he hands them a docket, and sends them into the city',
  '(On purpose. The docket is a joke, and a recruit may see through it: every new section is sent for a compound levelling bubble, a recruit who refuses it is answered below, and either way it is what sends the six into the city for the Errand.)');

// ---------------------------------------------------------------- the ledger
field(SECRETS, 'S-envoy', 'truth', "The thing that stood in Bell Street was the Watcher's first attempt to come as a guest, at one of Aoi's open evenings. Constable Hori, three weeks in the city, heard one bell and fired.",
  `The thing that stood in Bell Street, ${CHILD}, was the Watcher's first attempt to come as a guest, at one of Aoi's open evenings. Constable Hori, three weeks in the city, had been told by the officers he served with that the bells ring for danger, and that people near Bell Street listen for one. He heard one bell, the Dawnflower, asking for calm, and fired.`);
field(SECRETS, 'S-envoy', 'roads', 'B1.C2.E4.S2, B1.C4/the-booking-office', 'B1.C2.E4.S2, B1/the-night-tram, B1.C4/the-booking-office');
field(SECRETS, 'S-envoy', 'mark', '◆ D56 · ◇ that Hori heard the Dawnflower', '◆ D56, C141 (that Hori heard the Dawnflower)');
field(SECRETS, 'S-bells-blind', 'roads', 'B1.C2.E3.S2, B1.C3/kiris-card-and-her-show', 'B1.C2.E3.S2, B1.C2.E4.S2, B1/the-night-tram, B1.C3/kiris-card-and-her-show');
field(SPINE, 'E-envoy', 'line', 'The Envoy: on a day of no bells', `The Envoy, ${CHILD}: on a day of no bells`);
field(SPINE, 'E-envoy-doll', 'what', 'Something shaped like a broken doll lurches out', `Something shaped like a broken doll, ${CHILD}, lurches out`);
field(SPINE, 'E-envoy-shot', 'what', 'Where he comes from, a bell means alarm.',
  'The officers he serves with have told him that the bells ring for danger, and that near Bell Street people keep an ear out for one.');
field(CARDS, 'hori', 'told', 'P1.14, B1/the-people-of-book-one,', 'P1.14, B1/the-people-of-book-one, B1.C2.E4.S2,');
field(CARDS, 'unrung', 'names', 'the Unrung | hostiles', 'the Unrung | hostiles | the Children of the Watcher');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-bell-street-c141.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles');
