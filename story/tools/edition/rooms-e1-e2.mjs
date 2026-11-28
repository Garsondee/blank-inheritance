// Rooms tables for three scenes of Episodes One and Two (28 November 2026; card bi-lh3), so that rooms mode can be
// tested on scenes she knows: "a feature turned off by default ends up being forgotten about". The story layer only,
// in the form agreed with the Rules Agent (design/stagecraft/rooms.md 8.2): Room, Floor, What is there, Who is there,
// What happens, Leads to, To find, Starts; no skill, DC or degree. Every room is one the scene already holds.
//  - B1.C1.E1.S3 Intake Medicals (SEALED, C121: a note): the intake hall, behind the screen, the doctor's desk.
//  - B1.C1.E1.S11 Flood Tunnel Clearance: the ladder head (on its own picture), the panel, the sluice, the nest, the
//    outfall.
//  - B1.C1.E2.S3 Slack Water, chosen for Episode Two: the wall, the rocks, the waterline, the end pier.
import fs from 'node:fs';
import path from 'node:path';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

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
const md = (lines) => lines.flatMap((l) => (!l.trim() || /^(#|\|)/.test(l) ? [l] : wrap(l).split('\n')));
function afterBlock(file, anchor, lines) {
  const p = find(file, anchor); if (!p) return;
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...md(lines));
  files.set(file, p.lines.join('\n'));
}
const HEAD = '| Room | Floor | What is there | Who is there | What happens | Leads to | To find | Starts |\n| --- | --- | --- | --- | --- | --- | --- | --- |';
const row = (cells) => `| ${cells.join(' | ')} |`;
const DEPTH = `${ROOT}DEPTH.md`;

// ================================================================ Intake Medicals (SEALED)
afterBlock(DEPTH, '(Where it bends for the six you have. A Night-Ward Orderly knows the drill of a medical queue from the inside,', [
  '**The rooms,** at Medical (`at-medical`), for rooms mode: one floor, and three rooms. The screen stands at the end of the hall, as the scene\'s picture shows it, and the doctor\'s desk is beyond it.',
  '',
  HEAD,
  row(['The intake hall', 'Ground', 'A grilled counter of forms and stamps; school benches; the form, which asks for mother\'s maiden name twice', 'Mr. Seki, at the counter; Section Eight on the benches: Thunderclap Mitsu, Ren and Lark; the staff, whispering', 'The forms are filled in, and each player is asked whether their recruit writes anything on it that is not true. The six wait to be called, one at a time. The staff whisper about a pilot who walked out', 'Behind the screen; the island, by the door (out)', 'The form; the whisper about the pilot who walked out', 'discovered']),
  row(['Behind the screen', 'Ground', 'The doctor\'s screen, a chair, and the needle', 'Doctor Mordant, and one recruit at a time', 'Each recruit is bled alone and told alone: irregular, nothing to worry about, or, to a made recruit, clean. A hidden recruit is told privately that he has seen, and that it stays with him. A recruit who refuses is told *then not today*, and may go', 'The intake hall; the doctor\'s desk', 'The word; the cuff', 'found by going in']),
  row(['The doctor\'s desk', 'Ground', 'His desk, beyond the screen, and on it, after the sixth needle, the note, face up', 'Nobody, while the doctor is behind the screen', 'Whoever looks can read the note. Whoever pockets it is asked for it back', 'Behind the screen', 'The note on the desk', 'found by going in']),
]);

// ================================================================ Flood Tunnel Clearance
afterBlock(DEPTH, '**Room to show off.** All of it, at once: the room each of them took this afternoon is the tool they have now,', [
  '**The rooms,** in the drains under the old town (`at-flood-tunnel`), for rooms mode: the street and the drain, and five rooms. The ladder head is on its own picture; the drain is on the flood tunnel\'s. The fight with the centipedes and the freelances is played on the grid, and the rooms are the way to it and round it.',
  '',
  HEAD,
  row(['The ladder head', 'Outside', 'The grating by the stream, and a ladder down; the old town on a three-bell night, its shutters down and a tram left across the junction', 'On the walk there, whatever gets in each player\'s way. At the end, Vetch with their requisition, and the ward patrol, a constable and the hill\'s procession', 'The walk there is a three-bell night, and each player says what gets in their way. At the end the street has turned out for a noise in a drain, and it is played straight. On its own picture', 'The panel, by the ladder', 'The requisition, countersigned in green ink, if they filed one', 'discovered']),
  row(['The panel', 'Cellar', 'The old control panel, kept alive with new fuses of no pattern the Directorate issues; a ledge at knee height, with small tools on it in order of size; a footprint in the silt the length of a thumb', 'Nobody to be seen', 'Whoever was in the machine shop can read the panel, and can open the sluice if somebody keeps the centipedes off for three breaths. Whatever a player leaves on the ledge is written down exactly', 'The ladder head, by the ladder; the sluice', 'The fuses; the tools on the ledge; the footprint', 'discovered']),
  row(['The sluice', 'Cellar', 'The stack of smuggled crates that jams the sluice, with the lorry\'s stamp on them; a lamp turned low; the water at the knee, and rising', 'Whistle Sanza and Nib, asleep on the stack', 'The two would much rather not fight six uniforms. They offer a share to forget it, or try for the outfall. The tide is making, and the room is on a clock', 'The panel; the nest', 'The crates; the stores slip; the grey paste in one crate', 'discovered']),
  row(['The nest', 'Cellar', 'Old machinery, and a nest of giant centipedes in it', 'The centipedes, asleep until the machinery wakes them', 'They wake between the six and the freelances. They come at warmth, and run from a hard light', 'The sluice; the outfall', 'Nothing', 'hidden: the machinery wakes it, when the sluice is worked or the water rises']),
  row(['The outfall', 'Cellar', 'The drain\'s mouth to the sea', 'The freelances\' company, the knight from the tram stop among them, when they come up from the sea', 'They find lamps, uniforms in waders and a stack of contraband, and take the six for smugglers, with their blood up. If the knight is a friend, one sentence is enough', 'The nest; the sea (out)', 'Nothing', 'found by going in']),
]);

// ================================================================ Slack Water (Episode Two's pick)
afterBlock(DEPTH, '**Room to show off.** Work done well, a sharp eye for the marks, a word with the fitter.', [
  '**The rooms,** at the stretch of sea wall (`at-sea-wall`), for rooms mode: one level, all of it outside, and four rooms. It is the episode\'s one search: four finds along a wall, and a job to finish before the tide turns, so the six split to cover it and come back together for Vetch\'s thumbnail.',
  '',
  HEAD,
  row(['The wall', 'Ground', 'The stretch to scrape and repaint, green with weed down to the tide line, with mooring rings every few yards; under the old growth, a violet stencil', 'The fitter, walking it with her gauge, certifying mooring rings', 'The six scrape and paint it as a section, before the tide turns. Asked off the record, the fitter says exactly where Vetch\'s thumbnail will go. Vetch inspects it when the work is done', 'The rocks; the waterline; the end pier', 'The violet stencil', 'discovered']),
  row(['The rocks', 'Ground', 'The rocks at the wall\'s foot, and in them a split crate, empty but for a grey stain in its seams that smells of nothing', 'Nobody', 'Opened, the crate goes to the stores with the job sheet, and nobody there knows what it was', 'The wall; the waterline', 'The split crate; a stave with the Salt Dogs\' chalk on it', 'found by going in']),
  row(['The waterline', 'Ground', 'Where the bottom course of the wall ends and the island itself shows, black, cold and dry, with no weed on it; on the water, a grey sheen that the gulls will not land on', 'Nobody, and no gulls', 'Paint will not take on the Rock, and a charm held against it goes out. The job sheet says: do not paint the Rock', 'The wall; the rocks', 'The Rock; the sheen', 'found by going in']),
  row(['The end pier', 'Ground', 'A column of survey marks cut into the pier, each with a year, each a hand\'s breadth lower than the last, and the oldest above their heads', 'Nobody', 'Put in the report, the marks come back with two words in green ink: *Known. R.*', 'The wall', 'The survey marks', 'discovered']),
]);

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-rooms-e1-e2.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs check');
