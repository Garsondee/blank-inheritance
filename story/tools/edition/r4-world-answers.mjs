// R4 (26 November 2026, C144 step 2): the world answers Episodes Three and Four, as Chapter 2 opens with the answers
// to Chapter 1 (PROTOCOL section 12). Ledger first: forty-two voices move to R4 (Ondine and Hinata do not move), and
// the pass gets its R record. Then DEPTH.md: Chapter 3's Meanwhile list becomes The world answers, whose text is
// r4-world-answers.md beside this script, wrapped here to the story's width; and The engine's line that said Chapters
// 3 and 4 open with a Meanwhile now says Chapter 3 opens with the second set of answers. No sealed section is touched.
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

// ---------------------------------------------------------------- the ledger: each voice that moved
const W = 'B1.C3/the-world-answers';
const R4 = {
  'V-takamine': {
    knows: "The fortnight's reports: the Point's log, the fish market's count of the hurt, and the six's report, kept in his drawer whatever it says. The wire from the people who pay.",
    next: "Hands the wire and the delegation to the administrator, and lets Section Nine meet it on Wednesday. Approves Dreng's drill if the Board asked for it. Agrees to the Lance's exercise. Keeps the official line.",
    see: 'The wire, face up on his desk when the report was handed in. The delegation, which he sends them to.',
    change: 'No: the official line stands this week.',
    sway: 'What they say to the delegation is what he answers the wire with.',
    at: `${W}, B1.C3/the-people-who-pay` },
  'V-hesk': {
    knows: 'The fish market, minute by minute: on a nought, three things in a hall of four hundred, and the book telling a constable to shout run. What the six said on the net.',
    next: 'Asks the Commander for a standing order for hostiles in a crowd: signed in Chapter Four, and not the rule the six would have written. Calls both sections to the next call.',
    see: "On the net at every call. His written request quotes the six's words on the net.",
    change: "No: the order he gets is the Commander's.",
    sway: 'What they said on the net at the market goes into his request, word for word.',
    at: `${W}, B1.C3/the-plot-rooms-call-the-works-yard` },
  'V-lance': {
    knows: 'That its watching machine stood at the edge of the Point and of the market with its guns housed, while six recruits did what the Lance has trained twenty years to do. What the six told it in the ready room.',
    next: 'Captain Oshiro asks for an exercise on the range: Section Nine plays the hostiles, against the Duty Lance, with practice rounds (C144). The Young One keeps the watching machine at every call.',
    see: 'The order for the exercise, through Vetch; the exercise itself; the open hatch at every call.',
    change: 'They can play it by the book, as soldiers, or play the things as they really are.',
    sway: 'What Oshiro takes away from the exercise is what the Lance does when it walks, at Bell Street.',
    at: `${W}, B1.C3, B1.C4/bell-street` },
  'V-vetch': {
    knows: 'That his section spent the fortnight on the hill, in a court, on the roofs and in the papers, on errands from above him. What is in his book.',
    next: "Pump watch, on the first night his book gives him a reason. Signs the Lance's form for the exercise with bad grace. *If they obeyed:* is still, just, pleased with them, and his book is thinner.",
    see: 'The roster read at muster, and his book in his hand.',
    change: 'A week with nothing new in his book is a week without pump watch.',
    sway: 'Whatever goes into his book: a defiance at the school, a refusal, insolence before the delegation.',
    at: `${W}, B1.C3/pump-watch, B1.C3/the-test-pilots-school` },
  'V-four': {
    knows: 'The quay at the fish market, held by the book. Whether the six told Reika Asano to stand her machines still, and whether the hall held.',
    next: "Stays the Duty Section, at five minutes, and is first through the gate at the Works Yard. *If Nozomi was turned in:* walks past the island's cells every morning, and does not look.",
    see: "Taka's account; Section Four in front of them at the next call.",
    change: 'No: they are the Duty Section until Chapter Four.',
    sway: 'How Reika meets them at the Works Yard is what they said to her on the quay, and whether a letter was carried for her.',
    at: `${W}, B1.C3/the-plot-rooms-call-the-works-yard, B1.C3/sports-day` },
  'V-wren': {
    knows: 'Two contact logs and the market: left alone, the herons did nothing; struck, they turned; held still, a hall lived. What the six said on the net.',
    next: 'Asks Major Hesk to call Section Nine to every call. Lays the logs side by side at the end of Chapter Three, and asks the six what changed.',
    see: 'The logs, which she gives them if they ask.',
    change: 'No: she reports, and never chooses for them.',
    sway: 'The newest line of each log is in their words.',
    at: `${W}, B1.C3/the-plot-rooms-call-the-works-yard` },
  'V-brack': {
    knows: 'Six machines back from the Point, mud to the hatches, and a refit owed at the level.',
    next: 'The refit week, with nothing walking without the plate. For the Lance\'s exercise: practice rounds, or nothing, and the Lance pays for the paint.',
    see: 'Her shop, open all week.',
    change: 'What each refit is, is theirs to choose.',
    sway: 'Machines brought home whole, and credit shared.',
    at: `${W}, B1.C3/the-refit` },
  'V-mordant': {
    knows: 'The island\'s blood: the screen is not broken, and it is looking at something in a great many people.',
    next: 'Says nothing yet. In Chapter Four he calls people back, and is allowed to tell the six.',
    see: 'His door, and the trays of blood behind it.',
    change: 'No: he may not say until he is told he may.',
    sway: 'Every question they ask is written down, and answered in Chapter Four.',
    at: `${W}, B1.C4/the-second-queue, B1.C4/what-irregular-means` },
  'V-rand': {
    knows: "The six's report, and the doctor's sheets of the island's blood.",
    next: "Leaves a reference in green ink on the six's desk in Chapter Four.",
    see: "The green ink; a child's kite tied off under Sarenrae's eaves.",
    change: 'No: nobody on the island knows where it lives.',
    sway: "Whoever asked about the doctor's cuff knows its ink at a glance.",
    at: `${W}, B1.C4/the-discredited-papers` },
  'V-fitter': {
    knows: "The refits she is asked to sign. Who stood up for her at the chandler's.",
    next: 'Signs, or does not; signs at night for somebody she rates. Every refit she signs is on her patron\'s desk within the day. Begins to feed a stray.',
    see: 'Her bench and her signature. Whoever watches her write sees two books.',
    change: 'No: who reads the second book stays hidden.',
    sway: 'A refit shown working, argued or wagered on goes through, and whoever she rates is signed at night.',
    at: `${W}, B1.C3/the-refit, B1.C3/the-wall-trap` },
  'V-nobu': {
    knows: 'That the slip on the crates is his, and that the fitter knows. Whether he promised one of the six to see the doctor.',
    next: 'Pays sixty a day at the hatch. *If he promised:* keeps it in Chapter Four.',
    see: 'His grey face at the hatch.',
    change: 'Only the promise, which they had to ask for in the first week.',
    sway: 'A friend is told it is nothing.',
    at: `${W}, B1.C4/the-discredited-papers` },
  'V-test-pilot': {
    knows: 'The third day, the shoal and the market. That the six have something worth bending.',
    next: "Waits at the end of the range at dawn, before the range officer is up, with the Laughing Stock's hatch open.",
    see: 'The Laughing Stock at the end of the range.',
    change: "Turning up is theirs, and it goes into Vetch's book.",
    sway: 'Whether they bring Section Four.',
    at: `${W}, B1.C3/the-test-pilots-school` },
  'V-taka': {
    knows: 'What the mess says, table by table, about the plumbers and the market.',
    next: 'Runs the book on Sports Day. Tells them what Duty Section means, in Chapter Four.',
    see: 'Supper.',
    change: 'No: he tells, and does not decide.',
    sway: 'Whether anybody asks him to their own table.',
    at: `${W}, B1.C3/sports-day, B1.C4/the-ready-room` },
  'V-elf': {
    knows: "Six files, the six's report, the wire, and the Deputy Director's drawer.",
    next: 'Takes charge of the delegation on Wednesday, and sends for Section Nine. Plays the flute at the Blue Pigeon at night.',
    see: 'The pencil line on their carbon; the summons; a tall flute player in a hat at the Blue Pigeon.',
    change: 'No: the delegation is his to manage.',
    sway: 'The clean account, the true one, or his: each earns something different from him.',
    at: `${W}, B1.C3/the-people-who-pay, B1.C3/the-blue-pigeon` },
  'V-school': {
    knows: 'What the first-years said at the Board.',
    next: "*If most told the truth, or both:* Dreng's drill on Thursday. The relay on Sports Day, for the delegation. Advocate Kagami a friend, if Shinobu went home.",
    see: 'The drill, the relay, and a nod in the corridor.',
    change: 'The drill can be theirs to run, if they ask.',
    sway: 'What they said at the Board.',
    at: `${W}, B1.C3/sports-day` },
  'V-sumida': {
    knows: 'The market: everybody who kept still was passed over, and the kneeling dozen were not touched. Whether the six spoke for the dozen.',
    next: "Asks the six to sit in on Doctor Hirata's interview. Sets a dawn raid on the Tally Men, once the Blue Pigeon's permits lead there.",
    see: 'His summons; his file, for the plain.',
    change: "Released on the six's word, Hirata goes home.",
    sway: "Whether they answer Hirata's question in front of him.",
    at: `${W}, B1.C3/the-interview, B1.C3/the-counting-house` },
  'V-banba': {
    knows: 'The perfect books, the bell for fraud, and the dozen who knelt and were not touched.',
    next: 'A warrant for the woman who leads the dozen. *If the dozen were taken:* she is in the cells already. Crosses again with his counterfoil, and asks how stores are written off.',
    see: 'His counterfoil at the causeway gate.',
    change: 'No: his warrant is his.',
    sway: 'He trades a look at his file for a look at a stores slip.',
    at: `${W}, B1.C3/the-interview` },
  'V-arima': {
    knows: 'What his notebook says of the Point: the herons left alone, or struck. Every renewal of the harbour mile.',
    next: "Renews the mile again, in person, with his chop. Stands at the edge of the mile whenever the island's machines are near it.",
    see: 'He is at the edge of the mile, with his notebook, whenever their machines come near it.',
    change: 'What they do there is what he writes.',
    sway: 'Asking leave.',
    at: `${W}, B1.C3/the-plot-rooms-call-the-works-yard` },
  'V-mayor': {
    knows: 'That the market held, or ran, and that the porter carried out was a friend of twenty years. *If the tug yard was broken:* that his tugs are gone.',
    next: "Sets a date to reopen the market: soon if it held, a month off if it ran. Signs the city's second request, the Blue Pigeon, which Mr. Ibuki brings.",
    see: 'Mr. Ibuki and a folder; the radio, and the date.',
    change: 'No: the date is his.',
    sway: 'Asked well about the tugs, he says only that he needed them.',
    at: `${W}, B1.C3/the-blue-pigeon` },
  'V-papers': {
    knows: "The market, its count of the hurt, the porter's name and the mayor's photograph. *If the dozen were taken:* twelve summoners.",
    next: 'Reporters at the gate again. All three want the six for Sports Day.',
    see: 'Reporters at the gate.',
    change: 'Whether the six speak, against the order.',
    sway: "Whatever they say is the city's sentence for them.",
    at: `${W}, B1.C3/sports-day` },
  'V-bell-street': {
    knows: 'That the market was a nought as well: no count, no claim.',
    next: "A longer queue. The bookmaker's nightly wager on tomorrow's count is the busiest it has been.",
    see: "The queue; the evening's wager at the count book.",
    change: "No: the count is the hill's.",
    sway: 'What the six told the queue.',
    at: `${W}, B1/the-count-book, B1.C3/the-counting-house` },
  'V-bell-office': {
    knows: 'Nought at the market, and the narrow column. *If the refusal came down:* a twentieth line on her form, in her own hand.',
    next: "Pins the market's strip above her desk. A friend at the hatch, for whoever was kind to her.",
    see: 'The hatch, and the strips.',
    change: "No: what is on the strips is the recorder's.",
    sway: 'Whether the six carried the refusal down.',
    at: W },
  'V-day-board': {
    knows: 'Who ended the quarrel. *If one shout grounded a company at the market:* that too. Lucky Drago, if he was stopped at the door, is sulking.',
    next: "The Unrung still pay triple. The freelances enter a team for Sports Day, on foot, with the knight's tram-stop sign for a standard.",
    see: "The hall, the knight and Auntie Chalk's board.",
    change: 'One shout still stops a company, if the Board is theirs.',
    sway: 'Treating them as people who came to help.',
    at: `${W}, B1.C3/sports-day, B1/the-day-board-after-hours` },
  'V-marit': {
    knows: 'That the Dawnflower rang at the market too, and was not counted. Whether her refusal is on a form now.',
    next: 'The conclave leans to curiosity or to fear, by what the six told her in the waiting room.',
    see: 'Her temple door.',
    change: "No: the conclave is the hill's.",
    sway: 'Whoever asks her what the Dawnflower rings for is told plainly.',
    at: `${W}, B1.C2.E4.S2` },
  'V-sabine': {
    knows: 'That nothing answered her on the third, and nothing at the market.',
    next: "Doubles the guard, drills twice a day, and asks the conclave to let her lead the hill's people to the next one. It is decided in Chapter Four.",
    see: "At Iomedae's door.",
    change: 'No: the conclave decides.',
    sway: 'What they say to her moves the hill.',
    at: `${W}, B1.C4/bell-street` },
  'V-readers': {
    knows: 'A nought, three things and a bell, twice in a fortnight.',
    next: 'Brother Calder posts his table, if the six showed him the column, and rides the night tram at midnight with a slide rule.',
    see: 'His table; the night tram.',
    change: 'No: his seniors file his memorandum in a drawer.',
    sway: 'Showing him the narrow column.',
    at: `${W}, B1/the-night-tram` },
  'V-momo': {
    knows: 'Whether the six spoke for her at the counter.',
    next: '*If they did:* runs the refreshments at Sports Day with six hands. *If not:* still chained to the quay, with the mothers\' soup.',
    see: 'Her quay.',
    change: 'One word at the counter, if it was not said.',
    sway: "A straight question opens the laundress's book in Chapter Four.",
    at: `${W}, B1.C3/sports-day, B1.C4/the-reopening-rally` },
  'V-curtain': {
    knows: 'What became of the tug yard.',
    next: '*If spared:* the price of silence up again, and the shutters half down. *If broken:* a new house flag that charges more. *If third:* the shutters up.',
    see: 'The Paper Lantern.',
    change: "No: the tug yard's landing is made.",
    sway: "The captain's account of it.",
    at: `${W}, B1/the-paper-lantern` },
  'V-jiro': {
    knows: 'What became of his yard, and of his tug.',
    next: "*If broken:* back on his hulk with nothing, and the landlord's plate on his yard. *If third:* pays his debts in brass. *If his tug was reported:* the police have his tugs.",
    see: 'His hulk; his tallies.',
    change: "No: the yard's landing is made.",
    sway: 'Six brass tallies, if they found the third answer.',
    at: W },
  'V-kudo': {
    knows: 'Whether Shinobu went home.',
    next: "*If she did:* thanks the six on the radio, and she is in Kiri's back room this week, the one who vouches for them. *If not:* on the radio again, and her name on the walls.",
    see: 'The radio; the causeway gate.',
    change: 'A hearing still, if nobody went.',
    sway: 'Whatever they said in court.',
    at: `${W}, B1.C3/kiris-card-and-her-show` },
  'V-little-ones': {
    knows: 'That the big people hit the eyes, and that a crew chief threw a spanner at one of them in the market.',
    next: 'Stay below, and the saucers stay full. One goes into a drain alone after a brass hinge, and is caught in an eel trap.',
    see: 'The full saucers; the trap; the drain backing up.',
    change: 'Freeing the one in the trap, with nothing asked.',
    sway: 'A gift, with nothing asked; a thrown spanner, stopped or not.',
    at: `${W}, B1.C3/the-wall-trap` },
  'V-manako': {
    knows: 'That a market stood still, and that nobody who kept still was taken. Whether his letter was read, and whether his question was answered honestly.',
    next: 'Lets Kiri send her card. *If his question was answered honestly:* thinks of that player at his window, and sends a kind message before Bell Street.',
    see: 'The tea house, on any day, and Thursdays.',
    change: 'No: what he is, he answers only if asked.',
    sway: 'His question, answered honestly or turned aside.',
    at: `${W}, B1.C4/getting-there-first` },
  'V-kiri': {
    knows: 'Twenty gods, a market, and not one bell. Who spoke for the dozen.',
    next: 'Sends a card to one of the six, inviting them to a show: to whoever spoke for the dozen, if anybody did. NO BELL RANG beside every violet mark.',
    see: 'The card; the walls; the show.',
    change: 'Reporting her show gets forty people arrested.',
    sway: 'Who says yes, argues, or reports.',
    at: `${W}, B1.C3/kiris-card-and-her-show` },
  'V-soldier': {
    knows: 'That a dozen of his knelt in a market the day before, against his word, and did not think he meant a prayer.',
    next: "Takes back whatever the six carry out of the week with Cicada's people's names in it, and hurts nobody doing it.",
    see: '*We were told not to*, heard at the market; a man in the cold pool at the Tortoise Bath; the ambush.',
    change: 'Forethought keeps the evidence.',
    sway: 'A life put in his way ends any fight with him.',
    at: `${W}, B1.C3/the-ambush, B1/the-tortoise-bath` },
  'V-anchor': {
    knows: 'All six names. Whether the painter was given back, turned or handed in.',
    next: 'His crews repaint the marks. In Chapter Four he offers the door first to whoever gave the boy back.',
    see: 'The boy with the brush, or his absence.',
    change: 'No: his list is his.',
    sway: 'What they did with the boy.',
    at: `${W}, B1.C4/the-booking-office` },
  'V-bookkeeper': {
    knows: "That the police have followed the permits to the Tally Men, and that Cicada's accounts are in that building.",
    next: 'Fetches them out on the night it burns: on the stair, coughing, with a deed box.',
    see: 'The clerk who pays for grey at the Day Board after hours; the stair.',
    change: "Searching his box takes Cicada's accounts.",
    sway: 'Helped out, and not searched, he remembers it in Book Three.',
    at: `${W}, B1.C3/the-counting-house` },
  'V-dawn-circle': {
    knows: 'That they were told not to, and did not think he meant a prayer. Whether they went home, or to the cells.',
    next: '*If they went home:* Doctor Hirata walks into the Harbour Court herself, before the warrant is served. *If taken:* the city\'s cells.',
    see: 'Doctor Hirata on the steps of the Harbour Court; the interview.',
    change: "Released on the six's word, she goes home.",
    sway: 'Whether the six spoke for the dozen.',
    at: `${W}, B1.C3/the-interview, B1.C4/the-cells` },
  'V-young-one': {
    knows: 'That at the market the six held a hall still. What they said to him in the ready room.',
    next: "Volunteers for the Lance's exercise, and never fires in it. *If Nozomi was turned in:* visits her cell every evening, and signs the book. Takes the last corner wide at Sports Day.",
    see: 'The open hatch; the one pilot at the exercise who never fires; the last corner at Sports Day.',
    change: 'Nobody can stop him telling the old man.',
    sway: 'What they say to him is what the old man hears.',
    at: `${W}, B1.C3/sports-day, B1.C4/the-cells` },
  'V-landlord': {
    knows: "*If the tug yard was broken:* that he has the tugs, and the mayor's way out with them. Every refit the fitter signs.",
    next: "Mentions the Blue Pigeon over lunch with Mr. Ibuki. Burns the Counting House on the night before the police raid it. Sends a hamper to the delegation, with Mr. Croglang's regrets.",
    see: 'A gentleman in grey gloves at a newspaper stall; brass plates; a hamper.',
    change: "No: nothing ties him to the fire but a seller's word and a pair of gloves.",
    sway: 'Whether they ask the seller, and wait at the stall.',
    at: `${W}, B1.C3/the-counting-house, B1.C3/the-people-who-pay` },
  'V-watcher': {
    knows: 'That things which move are alive, that things which come at it strike it, and that some things stand still.',
    next: 'Watches what the six do with their machines: the refits, the exercise and the race. Forms nothing until the Works Yard.',
    see: 'The gulls leave the range on the morning of the exercise, and on Sports Day, and a set in the hangar hisses.',
    change: 'No: it learns from whatever they do.',
    sway: "What they do in front of it is what the Works Yard's things have learned.",
    at: `${W}, B1.C3/the-plot-rooms-call-the-works-yard` },
  'V-bells': {
    knows: "Nothing of the market's things, and everything about the people round them.",
    next: 'Old Salt rings once on Sports Day, and it rains.',
    see: 'The count on the radio, with the weather.',
    change: 'No: the bells ring for what the gods can see.',
    sway: 'No: nothing the six do rings a bell.',
    at: `${W}, B1.C3/sports-day` },
  'V-benefactors': {
    knows: "The papers on the market, and the six's report, at second hand.",
    next: 'A delegation on Wednesday: seven people in good coats, one of whom asks exact questions about the bells.',
    see: "The delegation, in the officers' mess.",
    change: 'The true account cuts the budget, and the clean one keeps it.',
    sway: 'What the six tell the delegation.',
    at: `${W}, B1.C3/the-people-who-pay` },
};
const ORDER = ['knows', 'next', 'see', 'change', 'sway', 'at', 'as-of'];
// What a force knows is cumulative: the fortnight is added to what it knew, under "After the fortnight", except where
// the new line already holds the old one. next, see, change, sway and at are the coming week's, and replace.
const KNOWS_REPLACED = new Set(['V-nobu', 'V-taka', 'V-elf', 'V-anchor', 'V-bells', 'V-sabine', 'V-kiri']);
{
  let t = get(VOICES);
  for (const [id, f] of Object.entries(R4)) {
    const at = t.indexOf(`\n## ${id} · `);
    if (at < 0) { problems.push(`${id}: not in voices.md`); continue; }
    const end = (() => { const n = t.indexOf('\n#', at + 1); return n < 0 ? t.length : n; })();
    let rec = t.slice(at, end);
    for (const name of ORDER) {
      let value = name === 'as-of' ? 'R4' : f[name];
      if (name === 'knows' && !KNOWS_REPLACED.has(id)) {
        const old = /\nknows: ([^\n]*)/.exec(rec);
        if (!old) { problems.push(`${id}: no knows to add to`); continue; }
        value = `${old[1]} *After the fortnight:* ${value}`;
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
    '## R4 · After Episodes Three and Four',
    'when: 26 Nov 2026',
    'covers: B1.C2.E3, B1.C2.E4, B1.C2/liberty-in-the-fortnight-kamo-ya, B1.C2/liberty-in-the-fortnight-the-beetle-race',
    "assumes: The two episodes as DEPTH.md now writes them, on every road their landings allow: the tug yard broken, spared or third; the Point's herons left or struck, and whose tug learned; Nozomi turned in or not; Shinobu freed, adjourned or never visited; the painter handed in, given back or turned; the Board's book or truth; the fish market held or ran, by blows or by stillness, and the dozen spoken for or taken; and the report's lines. Both roads out of the third day still run underneath. Where a landing turns an answer, the answer says so, under If.",
    "found: Every scene of Chapter Three gained somebody who caused it. One scene is new: the Lance's exercise, which Captain Oshiro asked for, with Section Nine playing the hostiles (C144's Playing the enemy, written in Episode Five). The interview now happens on both roads out of the fish market, because Doctor Hirata walks into the Harbour Court herself. Chapter Three's Meanwhile is gone: every line of it is now an answer, with what the six can see, change and sway. Five windows were opened: the gulls that leave the range when the thing in the sky is watching, Hesk's written request quoting the six, Hirata on the court's steps, the exercise, and Lieutenant Arima at the edge of the mile.",
    "objections: Captain Oshiro would not take a third call on trust. Doctor Hirata would not hide while the police looked for the dozen's leader. Mr. Pell would not let the police take the Tally Men's ledgers. Mr. Nezu would not leave Cicada's accounts in a building the police mean to raid. The Soldier would not leave the six holding anything that names the dozen, nor hurt anybody taking it back. Major Hesk would not face another crowd without an order in writing. Hulda Brack would not lend her machines to the Lance's game with live rounds.",
    `wrote: ${W}, B1.C3, B1/the-engine`,
  ].join('\n');
  const island = t.indexOf('\n# The island');
  if (t.includes('\n## R4 · ')) problems.push('R4 is already in voices.md');
  else if (island < 0) problems.push('voices.md: "# The island" not found');
  else t = `${t.slice(0, island).replace(/\n+$/, '')}\n\n${pass}\n${t.slice(island)}`;
  files.set(VOICES, t);
}

// ---------------------------------------------------------------- the plan: a record for the new section
{
  const PLAN = `${ROOT}ledger/plan.md`;
  const t = get(PLAN);
  const ch = '\n## B1.C3 · Chapter 3 · Retrofit\nkind: chapter\n';
  if (t.includes('\n## B1.C3/the-world-answers · ')) problems.push('plan.md: the record is already there');
  else if (t.split(ch).length !== 2) problems.push("plan.md: Chapter 3's record was not found once");
  else files.set(PLAN, t.replace(ch, `${ch}\n## B1.C3/the-world-answers · The world answers\nkind: note\nkey: yes\nbeat: What every power in the city saw of the fortnight, what each makes of it, and what each does next, in its own voice. The refit week is built from the answers, and one scene in it is new: the Lance's exercise.\n`));
}

// ---------------------------------------------------------------- DEPTH.md: Chapter 3's Meanwhile becomes The world answers
const block = (() => {
  const src = lf(fs.readFileSync(path.join(HERE, 'r4-world-answers.md'), 'utf8')).trimEnd().split('\n');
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
  const ch3 = t.indexOf('\n## Chapter 3 · Retrofit\n');
  const refit = t.indexOf('\n### The refit\n');
  const meanwhile = t.indexOf('\n**Meanwhile, this week.**\n', ch3);
  if (ch3 < 0 || refit < 0 || meanwhile < 0 || !(ch3 < meanwhile && meanwhile < refit)) problems.push("DEPTH.md: Chapter 3's Meanwhile was not found where expected");
  else if (t.slice(meanwhile, refit).split('\n**Meanwhile').length !== 2) problems.push('DEPTH.md: more than one Meanwhile in Chapter 3');
  else {
    const removed = t.slice(meanwhile, refit);
    const must = ['benefactors\' delegation arrives', 'Mr. Pell mentions a jazz club', 'The thing in the sky** watches Sports Day'];
    for (const m of must) if (!removed.includes(m)) problems.push(`the Meanwhile removed does not hold "${m}"`);
    files.set(DEPTH, `${t.slice(0, meanwhile)}\n${block}\n${t.slice(refit)}`);
  }
}
// The engine: Chapter 3 now opens with the second set of answers
{
  const from = 'Chapters 3 and 4 still open with a short list called **Meanwhile**, which is the same thing in outline.';
  const to = 'Chapter 3 opens with the second set, the answers to Chapter 2. Chapter 4 still opens with a short list called **Meanwhile**, which is the same thing in outline.';
  const t = get(DEPTH);
  const hits = [...t.matchAll(wordsRe('Under those five there is a sixth, which your players never see: the world answers.'))];
  if (hits.length !== 1) problems.push('The engine: its paragraph was not found once');
  else {
    const lines = t.split('\n');
    const at = t.slice(0, hits[0].index).split('\n').length - 1;
    let a = at; while (a > 0 && lines[a - 1].trim()) a -= 1;
    let b = at + 1; while (b < lines.length && lines[b].trim()) b += 1;
    const old = lines.slice(a, b).join(' ').replace(/\s+/g, ' ').trim();
    if (old.split(from).length !== 2) problems.push("The engine: the Meanwhile sentence is not once in its paragraph");
    else { lines.splice(a, b - a, ...wrap(old.replace(from, to)).split('\n')); files.set(DEPTH, lines.join('\n')); }
  }
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-r4-world-answers.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log(`R4: ${Object.keys(R4).length} voices moved. Now: node tools/plot.mjs check`);
