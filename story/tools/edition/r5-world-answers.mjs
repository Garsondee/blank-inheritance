// R5 (28 November 2026, C144 step 5): the world answers Episodes Five and Six, as Chapter 4's opening, built as R4 was
// (PROTOCOL section 12), and written on her C150: the Directorate keeps the Lance at five minutes for the Rock, for
// the city's size and for fear of what lies under the island, and the city asks why. Ledger first: forty-two voices
// move to R5, each knows: kept and the refit week added under "After the refit week" (cumulative, as in R4), and the
// pass gets its R record. Then DEPTH.md: Chapter 4's Meanwhile becomes The world answers (its text is
// r5-world-answers.md beside this script), and The engine says that Chapter 4 opens with the third set of answers.
// No sealed section is touched.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const problems = [];
const files = new Map();
const get = (f) => (files.has(f) ? files.get(f) : lf(fs.readFileSync(f, 'utf8')));
const DEPTH = `${ROOT}DEPTH.md`;
const VOICES = `${ROOT}ledger/voices.md`;
const W = 'B1.C4/the-world-answers';

const R5 = {
  'V-takamine': {
    knows: 'That three things came out of nothing inside his own mile and went for a store; and what lies under the Rock, under the founders\' warning (Part One, section 11).',
    next: 'Keeps the Lance on the Rock, at five minutes for the island and never for the city, and says why to nobody below the Council; in public, the island comes first. Gives Section Nine the brassard in Section Four\'s place. Wants an answer before the anniversary. *If the six gave the true account,* the budget is cut before Book Two.',
    see: 'The order of the day that keeps the Lance home, read at muster; the brassard.',
    change: 'No: the Lance stays on the Rock this week.',
    sway: 'What they bring him before the anniversary goes into his own drawer, and is read.',
    at: `${W}, B1.C4/the-ready-room, B1.C4/getting-there-first` },
  'V-hesk': {
    knows: 'That he has his rule in writing at last.',
    next: 'The standing order over the Commander\'s signature: no Frame leaves the gate unarmed, and hostiles in a crowd are to be engaged. He gives it as Plot on the night of Bell Street.',
    see: 'The standing order, read at muster and pinned in the Duty Section\'s bay.',
    change: 'No: the Commander has signed it.',
    sway: 'What they do when he calls is theirs; his request quoted them, if they spoke for stillness at the market.',
    at: `${W}, B1.C4/bell-street` },
  'V-lance': {
    knows: 'That it is ordered to stay on the Rock, at five minutes for the island and never for the city. What Oshiro wrote in her notebook on the range.',
    next: 'Oshiro asks to take what she learned into the city at the next call, and is refused. She gives the six her maps of the old town and the night-call drill instead. On the night of Bell Street the Lance waits on the island, engines warm, one machine short.',
    see: 'Six pegs at the end of the Lance\'s row; Oshiro\'s maps, drill and notebook, for the asking.',
    change: 'No: the order is the Deputy Director\'s.',
    sway: 'What Oshiro took away on Tuesday is what the Lance does if it walks into Bell Street.',
    at: `${W}, B1.C4/the-ready-room, B1.C4/bell-street` },
  'V-vetch': {
    knows: 'That his section is Duty Section, and that he has lost the right to say where they go when the Plot Room\'s bell rings.',
    next: 'Signs their leave, their punishments and their walking orders, and refuses any plan of theirs that needs his initials.',
    see: 'His initials on every walk, and his refusal of their plan.',
    change: 'No: nothing of theirs walks without his initials, unless the fitter signs it out.',
    sway: 'Obeying him is a lawful choice, and on the night it keeps them on the island.',
    at: `${W}, B1.C4/getting-there-first` },
  'V-four': {
    knows: 'The crane track at the Works Yard, and how the six got them out, or did not.',
    next: 'Stood down, with two machines in Brack\'s shop; clears the Duty Section\'s bay for the six. *If Nozomi was turned in,* her court martial is set for the week after the anniversary. On the night Section Four is sent to the small square.',
    see: 'The bay, its key, and what Reika hands over with it; Kage\'s line.',
    change: 'No: the brassard is the Deputy Director\'s to give.',
    sway: 'What Reika hands them, and how she stands in the small square, is what the six did for her section.',
    at: `${W}, B1.C4/the-ready-room, B1.C4/the-second-queue, B1.C4/getting-there-first` },
  'V-wren': {
    knows: 'The logs side by side, and that the six described themselves when they told her what the things had changed.',
    next: 'Plans the anniversary with them, if they ask, and does not choose for them. At dusk on the day, if nobody else has told them the count, says it on the net.',
    see: 'Her plan, in her own hand, and her voice at dusk.',
    change: 'No: she tells the truth, and never chooses.',
    sway: 'Whether they ask her to plan with them.',
    at: `${W}, B1.C4/getting-there-first` },
  'V-brack': {
    knows: 'Two of Section Four\'s machines sat down in a crane track, and are on her floor with the plates off.',
    next: 'Stands Section Four down until they are mended. Fits the six\'s promotion, the tactical armour, overnight.',
    see: 'Her shop, and Four\'s two machines in it.',
    change: 'No: nobody walks Four\'s machines until she says.',
    sway: 'Machines brought home whole, and credit shared.',
    at: `${W}, B1.C4/the-ready-room` },
  'V-mordant': {
    knows: 'That he is allowed to say what the screen is for, at last.',
    next: 'Calls people back all week for a second needle, and tells the six first.',
    see: 'The second queue, and the talk in his room.',
    change: 'No: what the marker means waits for Book Two.',
    sway: 'Every question they ask is written down, and answered in Book Two in order.',
    at: `${W}, B1.C4/the-second-queue, B1.C4/what-irregular-means` },
  'V-rand': {
    knows: 'An old paper in the archive, filed as discredited.',
    next: 'Leaves a reference to it on the six\'s desk, in green ink.',
    see: 'The green ink.',
    change: 'No: nobody on the island knows where it lives.',
    sway: 'Whoever asked about the doctor\'s cuff knows its ink at a glance.',
    at: `${W}, B1.C4/the-discredited-papers` },
  'V-fitter': {
    knows: 'Every refit of theirs, and the plan they will lay on her bench.',
    next: 'Reads the plan, and signs six machines out for a training walk, with live rounds behind it.',
    see: 'Her signature on the walk.',
    change: 'No: the walk is hers to sign.',
    sway: 'Whoever she signed at night is in a part of her memory that her patron has no key to.',
    at: `${W}, B1.C4/getting-there-first, B1.C4/the-tarp` },
  'V-nobu': {
    knows: '*If he promised:* that he has kept it, and that the doctor knows whose crates they were.',
    next: 'Pays a hundred a day at the hatch.',
    see: 'The hatch, and a quartermaster who sleeps a little better.',
    change: 'No: his story is Book Three\'s.',
    sway: 'The promise, already kept or not.',
    at: `${W}, B1.C4/the-discredited-papers` },
  'V-test-pilot': {
    knows: 'That his tricks were used on the Lance, and perhaps on the Soldier.',
    next: 'Says nothing about the far hangar, and laughs when he is asked.',
    see: 'The Laughing Stock, parked where it should not be.',
    change: 'No: what is under the tarpaulin is not his to show.',
    sway: 'Whether they ask him, and how.',
    at: `${W}, B1.C4/the-tarp` },
  'V-taka': {
    knows: 'What Duty Section means, and that nobody on the island has had it in their first term.',
    next: 'Tells them, if they ask anybody.',
    see: 'Supper, and his awe.',
    change: 'No: he tells, and does not decide.',
    sway: 'Whether anybody asks him to their own table on Visiting Day, when nobody comes for him.',
    at: `${W}, B1.C4/the-ready-room, B1.C4/visiting-day` },
  'V-elf': {
    knows: 'What the six told the delegation, and what it cost or kept.',
    next: '*If they gave the clean account,* owes them a favour, honoured to the letter. *If the true one,* never doubts their word again.',
    see: 'His favour, or his trust; the flute player at the Blue Pigeon, if it still stands.',
    change: 'No: the delegation\'s answer is the people who pay\'s.',
    sway: 'What they told the delegation.',
    at: `${W}, B1.C4/getting-there-first` },
  'V-school': {
    knows: 'The term\'s end, and Visiting Day on its last Sunday.',
    next: 'Visiting Day: a band, a tea tent and a tour. Advocate Kagami has a client in the cells.',
    see: 'Visiting Day, and who comes for each of them.',
    change: 'No: Visiting Day comes.',
    sway: 'What they say, and do not say, to whoever comes.',
    at: `${W}, B1.C4/visiting-day` },
  'V-sumida': {
    knows: 'Ashes and a press at the Counting House, a seller who remembers a pair of gloves, and a date every constable remembers.',
    next: 'Plans for the anniversary. *If the six have been plain with him,* asks what they think.',
    see: 'His questions, and his file for the plain.',
    change: 'The cordon he puts in Bell Street depends on what he is told.',
    sway: 'Being plain with him.',
    at: `${W}, B1.C4/getting-there-first, B1.C4/bell-street` },
  'V-banba': {
    knows: 'How the island says stores are written off, word for word.',
    next: 'Keeps his counterfoil, and the city\'s cells open to a Duty Section\'s questions.',
    see: 'The city\'s cells.',
    change: 'No: his doubt is his own.',
    sway: 'A look at a stores slip, for a look at his file.',
    at: `${W}, B1.C4/the-cells` },
  'V-arima': {
    knows: 'Whether a machine crossed the shore road at the Works Yard with his leave, or without it.',
    next: 'Renews the harbour mile for the fifth time. Stands at the head of the flats lane at the scrapyard, and at the tram depot on the anniversary.',
    see: 'He is at the edge of the mile whenever their machines are near it.',
    change: 'What they do there is what he writes.',
    sway: 'Asking leave.',
    at: `${W}, B1.C4/the-scrapyard, B1.C4/bell-street` },
  'V-mayor': {
    knows: 'That the island keeps its Lance at home, and does not say why.',
    next: 'Reopens the fish market with a band; *if it ran in the fortnight,* brings the date forward over the porters\' heads. Hires three companies of freelances as stewards, paid by a public-spirited steelworks. Asks on the radio why the island keeps its Lance at home.',
    see: 'The ribbon, the band, the hired crowd, and his question on the radio.',
    change: 'No: the market reopens.',
    sway: 'How the six share his square with Kiri, if they do.',
    at: `${W}, B1.C4/the-reopening-rally` },
  'V-papers': {
    knows: 'The Works Yard, Sports Day and the Counting House in ashes; and that the Lance never came.',
    next: 'Every paper asks where the Lance was, and why the island keeps its best at home.',
    see: 'Reporters at the gate, and the question in print.',
    change: 'Whether the six speak, against the order.',
    sway: 'Whatever they say is the city\'s sentence for them.',
    at: `${W}, B1.C4/the-reopening-rally` },
  'V-bell-street': {
    knows: 'That no bell rang for the Works Yard either: no count, no claim.',
    next: 'The nightly wager goes on under the Tally Men\'s name, or under a brass plate in the same street.',
    see: 'The queue, the wager, and the plate.',
    change: 'No: the count is the hill\'s.',
    sway: 'What became of Abacus and his book.',
    at: W },
  'V-bell-office': {
    knows: 'That the anniversary is a week away, and that the city asks her every day what the count will be.',
    next: 'Telephones the count at dusk on the day to whoever has been kind to her.',
    see: 'The hatch, the strips, and her call at dusk.',
    change: 'No: the count is the recorder\'s.',
    sway: 'Whoever was kind to her has the call.',
    at: `${W}, B1.C4/getting-there-first` },
  'V-day-board': {
    knows: 'That three companies are hired as stewards, and a steelworks is paying.',
    next: 'Lucky Drago is happier than anybody has seen him: the first honest war he has been offered.',
    see: 'The hall, and Drago\'s pride, for whoever asks who pays.',
    change: 'No: the hire is signed.',
    sway: 'Treating them as people who came to help.',
    at: `${W}, B1.C4/getting-there-first, B1.C4/bell-street` },
  'V-marit': {
    knows: 'That no bell rang for the steelworks.',
    next: 'The conclave resolves to send its own people to the next one.',
    see: 'The conclave\'s choice, carried down by Brother Calder.',
    change: 'No: the conclave is the hill\'s.',
    sway: 'What the six told her, which decides whether its first feeling is fear or curiosity.',
    at: `${W}, B1.C4/bell-street` },
  'V-sabine': {
    knows: 'That she will lead the hill\'s people to the next one.',
    next: 'Drills the temple guards for a street.',
    see: "At Iomedae's door.",
    change: 'No: the conclave has decided.',
    sway: 'Whether she listens to one of them for the length of a sentence on the night.',
    at: `${W}, B1.C4/bell-street` },
  'V-readers': {
    knows: 'Three things and no counted bell, three times in a month.',
    next: 'Brother Calder adds a line to his table.',
    see: 'His table, and the night tram.',
    change: 'No: his seniors file his memorandum.',
    sway: 'Showing him the narrow column.',
    at: `${W}, B1/the-night-tram` },
  'V-momo': {
    knows: 'That the market reopens with a hired crowd, and who in it lives under a glamour.',
    next: '*If she is a friend,* answers a straight question: who else, and the laundress\'s book.',
    see: 'Her quay, and the laundress.',
    change: 'Only a straight question opens the book.',
    sway: 'Speaking up for people who have no papers.',
    at: `${W}, B1.C4/the-reopening-rally` },
  'V-curtain': {
    knows: 'That half of the Paper Lantern\'s people will be in the mayor\'s hired crowd, under glamours bought on the high street.',
    next: 'Keeps its twelve households out of sight.',
    see: 'The Paper Lantern, and a glamour that slips for a second at the rally.',
    change: 'No: the households have to go on living here.',
    sway: 'Which households the six call on, and how.',
    at: `${W}, B1.C4/the-reopening-rally` },
  'V-jiro': {
    knows: '*If Whistle Sanza was taken:* that Sanza knows who paid the Salt Dogs to move grey crates.',
    next: 'Leaves Sanza to his word to the magistrate.',
    see: 'The cells, and Sanza\'s price.',
    change: 'No: what Sanza says is Sanza\'s.',
    sway: 'A word to the magistrate.',
    at: `${W}, B1.C4/the-cells` },
  'V-kudo': {
    knows: 'Whether Shinobu stayed home, or was taken again at Kiri\'s show.',
    next: '*If she was taken again,* he is at the causeway gate, and Kagami has her case.',
    see: 'The radio, and the gate.',
    change: 'Kagami has her home within the week.',
    sway: 'What the six did at Kiri\'s show.',
    at: `${W}, B1.C4/the-cells` },
  'V-little-ones': {
    knows: '*If Pip is a friend:* that the six asked, and gave, with nothing asked back.',
    next: 'Things in the hangar are mended, and the saucers are empty in the morning again. Pip is at the breaker\'s yard on the mud flats, where some very small weapons are for sale.',
    see: 'Pip, again, at the scrapyard.',
    change: 'A gift with nothing asked; a thrown spanner, stopped or not.',
    sway: 'Whether Pip is shown the weapon.',
    at: `${W}, B1.C4/the-scrapyard` },
  'V-manako': {
    knows: 'That it is a year on the fourteenth.',
    next: 'Sends one kind message, to whoever answered his question honestly: keep away from a certain street on a certain evening. Sits at his window on the night.',
    see: 'The message, if they have his number; his hand in the margins of an old paper.',
    change: 'No: the memorial will not be cancelled.',
    sway: 'Whether they warn him, and how; he hopes they will come.',
    at: `${W}, B1.C4/the-discredited-papers, B1.C4/getting-there-first, B1.C4/bell-street` },
  'V-kiri': {
    knows: 'Who said yes at her show, and who argued or reported.',
    next: 'Wants a crowd, and children, as there were that night. *If one of the six said yes,* a programme, and the basin at a back-street show.',
    see: 'The walls, the programme, and Bell Street.',
    change: 'No: the memorial is the circle\'s.',
    sway: 'What they did at her show.',
    at: `${W}, B1/a-back-street-show, B1.C4/bell-street` },
  'V-soldier': {
    knows: 'That there will be too many guns in that street, and that the old man will not call it off.',
    next: 'Comes for the six once more, in the last week, in the lanes of the Slope, to tell them in the only way he knows to keep their guns off the Slope on the fourteenth (the Soldier\'s word, Episode Eight).',
    see: 'The Soldier\'s word.',
    change: 'A life put in his way ends any fight with him.',
    sway: 'What they carry, and what they say, in the lane.',
    at: `${W}, B1.C4/getting-there-first, B1.C4/bell-street` },
  'V-anchor': {
    knows: 'That one man in particular will be in Bell Street, and his name is at the top of the list in his desk.',
    next: 'Keeps the booking office over the tram stop, with a calendar on its wall.',
    see: 'The booking office, and the calendar.',
    change: 'His list is his.',
    sway: 'What they did with the boy.',
    at: `${W}, B1.C4/the-booking-office, B1.C4/bell-street` },
  'V-bookkeeper': {
    knows: 'That the landlord burns what he cannot buy.',
    next: 'Fills a warehouse across the city, by the South Grid pier, with a year\'s supply of what the still runs on.',
    see: 'Carts unloading drums after dark by the South Grid pier, and a small grey clerk counting them in.',
    change: 'Saved on the night, the warehouse keeps Cicada its own.',
    sway: 'Helped out of the fire and not searched, he owes them, and tells them from the roof which doors to hold.',
    at: `${W}, B1.C4/getting-there-first, B1.C4/bell-street` },
  'V-dawn-circle': {
    knows: 'Whether Doctor Hirata is free, or held.',
    next: '*If free,* she sends her notebook of the nights to whoever released her. *If held,* she has had time to think.',
    see: 'The cells, and Hirata\'s new thought.',
    change: 'Released on the six\'s word.',
    sway: 'Whether they released her.',
    at: `${W}, B1.C4/the-cells, B1.C4/getting-there-first` },
  'V-young-one': {
    knows: 'That the Lance stays home, and that the six are Duty Section.',
    next: 'Asks the six one thing over Kessel\'s round: what would they do if the thing in front of them were not doing anything at all? Tells the old man. On the night, reports a fault that no fitter can find.',
    see: 'A lens case on his locker shelf, and his answer: a friend at a tea house on the Slope.',
    change: 'No: he tells the old man.',
    sway: 'What they answer him.',
    at: `${W}, B1.C4/the-ready-room, B1.C4/bell-street` },
  'V-landlord': {
    knows: '*If the six saw into the east shed:* that they did, by the next lunch.',
    next: 'The stewards paid for; a crew of loader rigs hired for one night; a warehouse across the city to be emptied while every eye is elsewhere. *If they saw the shed,* two policemen on the works\' gate.',
    see: 'Brass plates, a public-spirited steelworks on the radio, and two policemen at a gate.',
    change: 'No: nothing ties the warehouse to him but the rigs\' hire.',
    sway: 'Whether anybody asks who is paying for the stewards.',
    at: `${W}, B1.C4/getting-there-first, B1.C4/bell-street` },
  'V-watcher': {
    knows: 'That machines matter, and how these six fight.',
    next: 'Attends to what one old man is attending to; on the fourteenth his whole mind is on one stone.',
    see: 'The dogs leave the streets round Bell Street in the last week, and a radio hisses there, for whoever has the method.',
    change: 'No: it attends to what he attends to.',
    sway: 'What happens in Bell Street, which it watches.',
    at: `${W}, B1.C4/bell-street` },
  'V-bells': {
    knows: 'Nothing of what rose at the Works Yard.',
    next: 'On the anniversary the count is nought.',
    see: 'The count on the radio, and Miss Tanuma\'s call at dusk.',
    change: 'No: the bells ring for what the gods can see.',
    sway: 'No: nothing the six do rings a bell.',
    at: `${W}, B1.C4/getting-there-first` },
  'V-benefactors': {
    knows: 'What the six told their delegation.',
    next: '*If the true account,* a letter: the budget is cut before Book Two. *If the clean one,* another year paid for.',
    see: 'The letter on the Deputy Director\'s desk.',
    change: 'No: the people who pay decide.',
    sway: 'What the six told the delegation.',
    at: W },
};
const ORDER = ['knows', 'next', 'see', 'change', 'sway', 'at', 'as-of'];
{
  let t = get(VOICES);
  for (const [id, f] of Object.entries(R5)) {
    const at = t.indexOf(`\n## ${id} · `);
    if (at < 0) { problems.push(`${id}: not in voices.md`); continue; }
    const end = (() => { const n = t.indexOf('\n#', at + 1); return n < 0 ? t.length : n; })();
    let rec = t.slice(at, end);
    for (const name of ORDER) {
      let value = name === 'as-of' ? 'R5' : f[name];
      if (name === 'knows') {
        const old = /\nknows: ([^\n]*)/.exec(rec);
        if (!old) { problems.push(`${id}: no knows to add to`); continue; }
        value = `${old[1]} *After the refit week:* ${value}`;
      }
      if (value === undefined) { problems.push(`${id}: no ${name}`); continue; }
      if (/\n/.test(value)) { problems.push(`${id}: ${name} has a newline`); continue; }
      const re = new RegExp(`\\n${name}: [^\\n]*`);
      if (re.test(rec)) rec = rec.replace(re, () => `\n${name}: ${value}`);
      else rec = `${rec.replace(/\n+$/, '')}\n${name}: ${value}\n`;
    }
    t = `${t.slice(0, at)}${rec}${t.slice(end)}`;
  }
  const pass = [
    '## R5 · After Episodes Five and Six',
    'when: 28 Nov 2026',
    'covers: B1.C3.E5, B1.C3.E6',
    'assumes: The two episodes of the refit week as DEPTH.md now writes them, on every road their landings allow: the refits signed by day, at night or refused; Playing the enemy as soldiers, as monsters or as the things really are; the delegation\'s clean account, true one or the elf\'s; the Blue Pigeon and the Counting House broken, spared or third; Kiri\'s show argued, joined or reported; the ambush\'s evidence kept or taken; Sports Day won, placed or wrecked, and the quay held still if Dreng\'s drill was run; the Works Yard\'s workers all out or not, the shed held or breached, and the shore road crossed with leave or without. The roads of the third day and the fortnight still run underneath. Written on her C150: the Directorate keeps the Lance at five minutes for the Rock.',
    'found: Every scene of Chapter Four gained somebody who caused it. The Lance\'s absence now has its reasons (C150): the city\'s size, and the fear of an attack on the Rock, where the second vial lies, which the city does not know; the city asks why the island keeps its best at home. One scene is new: the Soldier\'s word, in which the Soldier comes for the six in the last week to keep their guns off the Slope (written in Episode Eight). Chapter Four\'s Meanwhile is gone: every line of it is now an answer. Five windows were opened: the order of the day that keeps the Lance home, the city\'s question in every paper, Oshiro\'s notebook and maps, the carts by the South Grid pier, and the dogs and the radio round Bell Street.',
    'objections: The Deputy Director would not send the Lance into the city. Captain Oshiro would not let what she learned sit in a notebook. The Soldier would not let the six walk guns into the memorial without telling them himself. Mr. Nezu would not keep Cicada\'s stock where the landlord can reach it. Kiri would not hold the memorial small. The hill would not stand on its steps again. Hulda Brack would not let Section Four walk on two unmended machines.',
    `wrote: ${W}, B1.C4, B1/the-engine`,
  ].join('\n');
  const island = t.indexOf('\n# The island');
  if (t.includes('\n## R5 · ')) problems.push('R5 is already in voices.md');
  else if (island < 0) problems.push('voices.md: "# The island" not found');
  else t = `${t.slice(0, island).replace(/\n+$/, '')}\n\n${pass}\n${t.slice(island)}`;
  files.set(VOICES, t);
}
// the plan: a record for the new section
{
  const PLAN = `${ROOT}ledger/plan.md`;
  const t = get(PLAN);
  const ch = '\n## B1.C4 · Chapter 4 · Irregular\nkind: chapter\n';
  if (t.includes('\n## B1.C4/the-world-answers · ')) problems.push('plan.md: the record is already there');
  else if (t.split(ch).length !== 2) problems.push("plan.md: Chapter 4's record was not found once");
  else files.set(PLAN, t.replace(ch, `${ch}\n## B1.C4/the-world-answers · The world answers\nkind: note\nkey: yes\nbeat: What every power in the city saw of the refit week, what each makes of it, and what each does next, in its own voice. The Lance stays at the Rock, and the city asks why. The last week is built from the answers, and one scene in it is new: the Soldier's word.\n`));
}
// DEPTH.md: Chapter 4's Meanwhile becomes The world answers
const block = (() => {
  const src = lf(fs.readFileSync(path.join(HERE, 'r5-world-answers.md'), 'utf8')).trimEnd().split('\n');
  const out = [];
  for (const l of src) {
    if (!l.trim() || /^(#|\|)/.test(l)) out.push(l);
    else if (/^- /.test(l)) out.push(...wrap(l, '  ').split('\n'));
    else out.push(...wrap(l).split('\n'));
  }
  return out.join('\n');
})();
{
  const t = get(DEPTH);
  const ch4 = t.indexOf('\n## Chapter 4 · Irregular\n');
  const ready = t.indexOf('\n### The ready room\n');
  const meanwhile = t.indexOf('\n**Meanwhile, this week.**\n', ch4);
  if (ch4 < 0 || ready < 0 || meanwhile < 0 || !(ch4 < meanwhile && meanwhile < ready)) problems.push("DEPTH.md: Chapter 4's Meanwhile was not found where expected");
  else {
    const removed = t.slice(meanwhile, ready);
    for (const m of ['Section Four is stood down', 'The Bookkeeper fills a warehouse', 'attends to what one old man is attending to']) if (!removed.includes(m)) problems.push(`the Meanwhile removed does not hold "${m}"`);
    files.set(DEPTH, `${t.slice(0, meanwhile)}\n${block}\n${t.slice(ready)}`);
  }
}
// The engine: Chapter 4 now opens with the third set of answers
{
  const from = 'Chapter 3 opens with the second set, the answers to Chapter 2. Chapter 4 still opens with a short list called **Meanwhile**, which is the same thing in outline.';
  const to = 'Chapter 3 opens with the second set, the answers to Chapter 2, and Chapter 4 with the third, the answers to Chapter 3.';
  const t = get(DEPTH);
  const hits = [...t.matchAll(wordsRe('Under those five there is a sixth, which your players never see: the world answers.'))];
  if (hits.length !== 1) problems.push('The engine: its paragraph was not found once');
  else {
    const lines = t.split('\n');
    const at = t.slice(0, hits[0].index).split('\n').length - 1;
    let a = at; while (a > 0 && lines[a - 1].trim()) a -= 1;
    let b = at + 1; while (b < lines.length && lines[b].trim()) b += 1;
    const old = lines.slice(a, b).join(' ').replace(/\s+/g, ' ').trim();
    if (old.split(from).length !== 2) problems.push('The engine: the Meanwhile sentence is not once in its paragraph');
    else { lines.splice(a, b - a, ...wrap(old.replace(from, to)).split('\n')); files.set(DEPTH, lines.join('\n')); }
  }
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-r5-world-answers.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log(`R5: ${Object.keys(R5).length} voices moved. Now: node tools/plot.mjs check`);
