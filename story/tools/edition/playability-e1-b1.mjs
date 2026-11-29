// The playability pass, batch one (29 November 2026): Intake Medicals, Assembly and First Period. Her word, through
// the Boss: "run it and if need be you have permission to invent new aspects to scenes in order to find ways to add
// new opportunities for gameplay. Ideally we'd find appropriate things from across the whole SF2E ruleset so that it's
// a variety and it fits the feel of the task." From the Paizo Rules and Mechanics Agent's files, checked by the Boss
// (reviews/playability/E1/): the players' tries as Levers, the checks as mechanics lines with four results, landings
// named where they pay, and a hero point offered for something in each scene. What it invents is D195, marked ◇ in
// the ledger and never here (N054). Read first: the briefs of seki, mitsu, ren, lark, and the gallery entries of
// Mordant, Mitsu, Ren, Vetch, Wren, Brack and Evangeline Bright, and Rupiah's profile. Mended against DEPTH.md on the
// way in: the six cross to the city by the causeway train, not the ferry (The Train Back), so the route runs from the
// causeway; the third day has no check of the count, so knowing it cold pays as never rolling to read a count, and
// knowing on the third morning that a nought with one bell is the Dawnflower; the doctor's desk is beyond the screen,
// out of sight of the benches, so the pocketed note is seen by Mitsu as the first of Section Eight called behind it;
// the elf's cover is DEPTH's own, the administrator, who sees that the island is paid for (Rupiah's profile), and
// not its books. From the files as the Rules Agent updated them against Kingmaker and Murder in Metal City: the
// founders and Whale Night are common knowledge, easy (13), and the count game has a single flat check for a player
// who would rather not play it. Mr. Seki has no statblock yet: his DCs stand at 15 until the NPC Agent makes one. Nothing kept back
// is let out: the doctor still cannot be moved, the note's words and what irregular means are as they were, and
// Nozomi's name stays Taka's to tell at the Canteen. Intake Medicals, Assembly and First Period are sealed (C121).
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
let lines = lf(raw).split('\n');

// --- helpers --------------------------------------------------------------------------------------------------------
const X = (n) => 'X'.repeat(n);
const unitLines = (line) => {
  const m = /^(\s*)(- )?(.*)$/.exec(line);
  const ind = m[1].length;
  if (m[2]) return wrap(`${X(ind)}- ${m[3]}`, ' '.repeat(ind + 2)).replace(/^X+/, ' '.repeat(ind)).split('\n');
  return (ind ? wrap(`${X(ind)}${m[3]}`, ' '.repeat(ind)).replace(/^X+/, ' '.repeat(ind)) : wrap(m[3])).split('\n');
};
// one source line is one unit (a paragraph, or one list item at its indent); an empty line is a paragraph break
const render = (src) => src.replace(/^\n+/, '').trimEnd().split('\n').flatMap((l) => (l.trim() ? unitLines(l) : ['']));
const shape = (l) => { const m = /^(\s*)(- )?/.exec(l); return { ind: m[1].length, item: !!m[2] }; };
const sectionOf = (heading, next) => {
  const a = lines.indexOf(heading);
  const b = lines.indexOf(next, a + 1);
  if (a < 0 || b < a) { problems.push(`section not found: ${heading}`); return null; }
  return [a, b];
};
// a unit by its first words, within a section: [start, headEnd, end) where headEnd is where its children begin
const unit = (sec, start) => {
  if (!sec) return null;
  const hits = [];
  for (let i = sec[0]; i < sec[1]; i += 1) if (lines[i].trimStart().startsWith(start.trimStart())) hits.push(i);
  if (hits.length !== 1) { problems.push(`not found once (${hits.length}): ${start}`); return null; }
  const i = hits[0];
  const { ind, item } = shape(lines[i]);
  let j = i + 1;
  let head = null;
  while (j < lines.length && lines[j].trim()) {
    const s = shape(lines[j]);
    if (s.item && s.ind <= ind) break;
    if (!item && s.item) break;
    if (item && !s.item && s.ind <= ind) break;
    if (s.item && head === null) head = j;
    j += 1;
  }
  return [i, head ?? j, j, ind, item];
};
const headText = (u) => lines.slice(u[0], u[1]).join(' ').replace(/\s+/g, ' ').trim();
const asSource = (u, text) => `${' '.repeat(u[3])}${text.replace(/^- /, u[4] ? '- ' : '')}`;
// change words in a unit's own head, and rewrap it
const swap = (secName, start, from, to) => {
  const u = unit(sections[secName](), start); if (!u) return;
  const t = headText(u);
  if (t.split(from).length !== 2) { problems.push(`not once in "${start}": ${from}`); return; }
  lines.splice(u[0], u[1] - u[0], ...render(asSource(u, t.replace(from, to))));
};
// put new units after a unit and its children; a paragraph after a paragraph gets a blank line between
const after = (secName, start, src, { para = false } = {}) => {
  const u = unit(sections[secName](), start); if (!u) return;
  const rep = render(src);
  lines.splice(u[2], 0, ...(para ? ['', ...rep] : rep));
};
const replaceHead = (secName, start, src) => {
  const u = unit(sections[secName](), start); if (!u) return;
  lines.splice(u[0], u[1] - u[0], ...render(src));
};
const sections = {
  S3: () => sectionOf('### Scene 3 · Intake Medicals', '### Scene 4 · Assembly'),
  S4: () => sectionOf('### Scene 4 · Assembly', '### Scene 5 · First Period'),
  S5: () => sectionOf('### Scene 5 · First Period', '### Scene 6 · Kit Issue'),
  S8: () => sectionOf('### Scene 8 · The Errand', '### Scene 9 · The Train Back'),
};

// --- Intake Medicals ------------------------------------------------------------------------------------------------
after('S3', '(Ask each player, as their recruit fills in the form', `
(The hall, while they wait. The queue is the scene's clock: one recruit is behind the screen each round, and the other five are in the hall, each with one thing to try that round, so nobody sits out. At the counter, Mr. Seki reads each form as he stamps it, and his stamps are a language that every clerk in Kurose knows. A line he doubts gets the small blue *query* stamp: nothing happens today, and it is the first thing the island finds when it looks. A recruit who is kind to him gets the stamp with the little sun on it, and he remembers them. On the benches, Thunderclap Mitsu dares whoever sits nearest to take the needle without blinking, and stands on the bench to watch over the screen. Ren hides what he is writing, and shows one line of it to whoever asks kindly. It is terrible. Lark asks each of the six in turn whether they have ever met a Lance pilot, and writes down whoever says yes, true or not, as the first name in her book. The staff's whisper can be overheard, or asked about. And the six choose among themselves the order their forms go in, or let Mitsu's dare settle it, and Mr. Seki calls the names in that order. So they choose who goes last, and whoever goes last is behind the screen when the doctor writes the note.)`, { para: true });

swap('S3', '- **A recruit pockets the note.**', 'Write down who has the first one.',
  'Write down who has the first one. Whether Section Eight sees it is a roll: Mitsu is the first of them called, and comes round the screen just then (Check · Pocketing the note).');

replaceHead('S3', '- **Levers.** Ask about the cuff.', `
- **Levers.** Write the form true, or lie on it, and charm Mr. Seki at his counter. Take Mitsu's dare. Ask Ren what he is writing, and answer Lark. Listen to the whisper, or ask about it. Choose who goes last. Behind the screen, ask about the cuff, ask what irregular means, and watch the doctor as he answers. Read the note on the desk, or pocket it. Compare what each of them was told.`);

swap('S3', '- **Landings.** *Who read the note.*', '*Who lied on the form,* and what: kept, to be paid later.',
  '*Who lied on the form,* and what, and whether Mr. Seki queried it: kept, to be paid later. A query is the first thing the archive beside the registry shows in Chapter Four, where anything taken goes in Mr. Seki\'s book. *Who got the sun stamp:* Mr. Seki likes them, and in the second queue, grey with worry, he comes to them first. *Who took Mitsu\'s dare,* and whether they blinked: at Assembly her dare is aimed at whoever did not. *Who Ren showed a line to:* he is friendly to them, and at Assembly his napkin comes to them first. *Who told Lark they had met a Lance pilot:* the first name in her book, read again when she becomes Section Nine\'s admirer, the week after the third day. *Who heard of Section Four:* at Assembly the gap in Section Four\'s row means something to them at once. *Who went last,* and saw the note written. *Who Mitsu saw at the desk,* if anybody: she says so when it suits her.');

swap('S3', '- **Kept back.** Each recruit\'s word, and who is hiding:', 'their player chooses (D161).',
  'their player chooses (D161). The pilot who walked out: the whisper never gives her name, or why she went, which are Taka\'s to tell at the Canteen.');

after('S3', '- **Knows · The form.** It asks for a mother\'s maiden name twice.', `
- **Knows · Mr. Seki.** At his grilled counter, he wants every form right, and hums while he stamps them. Asked what a line on the form means, he explains it, kindly and at length; what a stamp means is a registry matter. He stops humming when a line is wrong. He has no statblock yet, so his Perception DC and his Will DC stand at standard (15) until he has one.`);

after('S3', '  - **Tell.** He does everything left-handed.', `
  - **Read.** Sense Motive is not rolled on him: his Deception DC is far beyond a recruit's reach, so a roll could only fail, and he hides nothing about the cuff or about the rule. Whoever watches him closely, and says so, is told what they see (good RP is the roll). On the cuff: he is telling the truth, it amuses him, and he would like to be asked more often. On *irregular*: he is not allowed to say, and the not being allowed annoys him far more than the word worries him. Nothing in it is bad news for the recruit.`);

after('S3', '- **Check · The screen.** Medicine, standard (15)', `
- **Check · The form's lie.** Deception, standard (15) · whoever writes something untrue on the form · in secret. The DC is Mr. Seki's Perception DC, which stands at 15 until his statblock is made. A written lie is ruled by the nearest action, Lie (Player Core pg. 198; GM Core pg. 15). Another recruit may Aid, helping to word it: the helper rolls Deception against 15 first, for +1 on a success, or +2 on a critical success (Player Core pg. 408).
  - **Critical success.** Stamped *passed* without a glance, and the lie is in the registry as fact.
  - **Success.** Stamped. The lie stands, and is kept, to be paid later.
  - **Failure.** He stops humming, reads the line twice, and stamps it with the small blue *query* stamp. Nothing happens today. The query is in the registry, and it is what the island finds first when it looks.
  - **Critical failure.** As a failure, and he asks about the line aloud, kindly, across the counter, and the benches hear the answer.
- **Check · Mr. Seki's stamps.** Diplomacy, standard (15) · whoever talks with him for a minute at the counter while their form is stamped · in the open. It is Make an Impression, against his Will DC, which stands at 15 until his statblock is made (Player Core pg. 199).
  - **Critical success.** As a success, and he tells them which stamp is which, so that they read the registry's stamps from now on with no roll.
  - **Success.** He is a step warmer, and changes stamps in the middle of the form, to the one with the little sun on it.
  - **Failure.** He hums on, and the form gets the stamp it would have had.
  - **Critical failure.** He is a step colder, and stamps the form *noted*.
- **Check · Reading the stamps.** Society, easy (13), or Kurose Lore, very easy (10) · whoever watches the counter · in the open. The registry's stamps are a language every clerk in Kurose knows.
  - **Critical success.** As a success, and what a *query* means: that line will be looked at again one day.
  - **Success.** Which mood each form got: the sun for a kindness, *noted* for a rudeness, *query* for a line he doubts.
  - **Failure.** A stamp is a stamp.
  - **Critical failure.** As a failure; nothing false is learned.
- **Check · The needle dare.** Fortitude, standard (15) · whoever takes Mitsu's dare, when their turn behind the screen comes · in the open. A needle is a body's test. A player who plays it well is given the success (good RP is the roll).
  - **Critical success.** As a success, and Mitsu says so to the whole hall, loudly: a recruit of Nine who did not blink.
  - **Success.** They do not blink. Mitsu is a step warmer, and at Assembly her dare is aimed at that recruit.
  - **Failure.** They blink, and Mitsu laughs. It costs nothing else.
  - **Critical failure.** As a failure.
- **Check · The whisper.** Perception, standard (15), to overhear it, or Diplomacy, standard (15), to Gather Information from a staffer outright · whoever listens, or asks · in secret (Player Core pg. 199). One may ask while another listens, and Aid them: the helper rolls against 15 first, for +1 on a success, or +2 on a critical success (Player Core pg. 408).
  - **Critical success.** As a success, and when: a week or two ago, just before the letters were brought forward.
  - **Success.** The pilot was of Section Four, the best section on the island. Nobody says her name.
  - **Failure.** A pilot walked out, and the staff go quiet when they see a recruit listening.
  - **Critical failure.** A false lead: a pilot was *walked out*, dismissed for something, and the island hushed it up. It is not true, and Taka puts it right at the Canteen.
- **Check · Pocketing the note.** Thievery, standard (15) · whoever pockets the note on the doctor's desk · in secret. It is Palm an Object, against Mitsu's Perception DC, 15 (Player Core pg. 209). The doctor always sees it, with no roll, and asks for it back. The roll is whether Section Eight sees: Mitsu, the first of them called behind the screen, comes round it just then.
  - **Critical success.** Mitsu sees nothing, and the doctor asks for it back so quietly that nobody on the benches knows he asked.
  - **Success.** Mitsu sees nothing. The doctor asks for it back, as he always does.
  - **Failure.** Mitsu saw a recruit of Nine take a paper off the doctor's desk, and she will say so when it suits her.
  - **Critical failure.** As a failure, and she says so at once, to the whole hall.
- **Knows · Section Eight.** On the benches. Society, easy (13), on any of the three, gives what the island says of them: Thunderclap Mitsu, Section Eight's loudest recruit; Ren, its mathematician; Lark, Kage's little cousin, who collects the Lance's cigarette cards.`);

swap('S3', '  - **The intake hall.** Nothing to find:', 'Nothing to find: the form and the whisper are everybody\'s, with no roll.',
  'The form is everybody\'s, with no roll, and so is the fact of the whisper.');
after('S3', '  - **The intake hall.** The form is everybody\'s', `
    - **Investigate.** Check · The whisper.`);

swap('S3', '- **Pays.** Nothing in the rules. The scene pays knowledge', 'and, to a hidden recruit, an ally.',
  'and, to a hidden recruit, an ally. A hero point may also be offered for something in the scene (the page for the players, Hero points): a nurse in the queue staff from the recruit\'s own home town, who lets slip one thing (the whisper\'s success, with no roll), or holds the queue so that their recruit goes last.');

// --- Assembly -------------------------------------------------------------------------------------------------------
swap('S4', '- **A recruit walks over to the fitter\'s crate.**', 'Vetch writes the name.',
  'Vetch writes the name, unless they slip along the wall unseen (Check · The walk along the wall).');
swap('S4', '- **A recruit speaks to the elf.**', 'Vetch writes the name.',
  'Vetch writes the name, unless they slip along the wall unseen (Check · The walk along the wall).');

replaceHead('S4', '- **Levers.** Which face each player watches.', `
- **Levers.** Which face each player watches, and what they read of it. The five breaks: the crests, Mitsu's dare, the radio check, Brack's catch (or throwing it back), and the one question. Slipping along the wall to the fitter's crate, or to the elf. Good RP is the roll at every one of them.`);
swap('S4', '- **Landings.** *Each player\'s face.*', 'the doctor, Brack, Wren, Vetch, the elf, or the fitter.',
  'the doctor, Brack, Wren, Vetch, the elf, or the fitter. The player keeps the fact they read of that face.');
swap('S4', '- **Landings.** *Each player\'s face.*', 'a walk to the crate or the elf,', 'a walk to the crate or the elf that he saw,');
swap('S4', '- **Kept back.** What the nine crests are:', 'which is the next scene\'s.',
  'which is the next scene\'s. Who the elf is: a check on him reads only what the island says, that he is its administrator (S-founders).');

after('S4', '- **Knows · The face each player watches.**', `
- **Check · The face.** Each face's own Known by, easy (13): the doctor by Medicine or Society; Brack and the fitter by Crafting or Society; Wren and Vetch by Society; the elf by Society, hard (17) · whoever watches that face, once · in the open.
  - **Critical success.** As a success, and the face notices being watched, and does not mind.
  - **Success.** What the island says of them. The doctor: head of Medical, plain-spoken, who does everything left-handed. Brack: the machine shop, Whale Night's nineteen burst guns, the plate. Wren: the voice on the net, who calls herself Wren. Vetch: a section officer of long standing, who knows every form on the island. The fitter: the Certifying Fitter, whose plate is on every machine. The elf: the island's administrator, who sees that it is paid for, and never speaks at assemblies.
  - **Failure.** A face, and a name the hall is not sure of.
  - **Critical failure.** As a failure; nothing false is learned, except of the elf: a false lead, that he is the Council's auditor from Absalom.`);

after('S4', '  - **Ren\'s poem.** No roll.', `
  - **Whose seat.** Mitsu whispers her bet to the nearest of the six, or, if one of them did not blink at the needle at Intake Medicals, to that recruit.`);
after('S4', '  - **Critical failure.** As a failure, with a squeal of feedback', `
  - **Aid.** The recruit beside the handset can whisper the net's words: Society against 15 first, for +1 on a success, or +2 on a critical success (Player Core pg. 408).`);
after('S4', '  - **Critical failure.** As a failure, and it lands on a boot:', `
  - **Throwing it back.** Athletics, standard (15), for a recruit who catches it and throws it back. A success lands it in her hand: Brack grins for the first time this morning, and that recruit is a name to her, as on a critical success. A failure lands it short, and Chief Marrow says *gremlins* anyway.`);
after('S4', '- **Check · B5, the read of the room.**', `
- **Check · The walk along the wall.** Stealth, DC 25 · whoever walks to the fitter's crate or to the elf while the hall watches the lectern · in secret. It is Sneak, against Vetch's Perception DC while he watches the rows with his book (Player Core pg. 207; his statblock: +12, and +15 to Seek). It is hard on purpose: Vetch is the one person in the hall whose job is to see it. Mitsu sees it whatever the roll. What the fitter says is the same either way.
  - **Critical success.** As a success, and nobody on the platform turns a head; only Mitsu saw, and she grins.
  - **Success.** They reach the crate, or the elf, and back, and are not in Vetch's book.
  - **Failure.** Vetch writes the name, as the scene has it.
  - **Critical failure.** As a failure, and he says it aloud as well: *Recruit, your row.*`);

swap('S4', '  - **Roads.** Three: seeing it with no roll, as the scene\'s picture of Section Four gives it;',
  'Three: seeing it with no roll, as the scene\'s picture of Section Four gives it; B5, which ties it to the brought-forward date; and asking Takamine who sat there.',
  'Four: seeing it with no roll, as the scene\'s picture of Section Four gives it; B5, which ties it to the brought-forward date; asking Takamine who sat there; and the whisper at Intake Medicals, for whoever heard of Section Four, to whom it means something at once.');

swap('S4', '- **Pays.** Nothing in the rules beyond each break\'s results;', 'is the kind of play it rewards.',
  'is the kind of play it rewards. A hero point may also be offered for something in the scene (the page for the players, Hero points): the face a player watches catches their eye across the hall, and nods, and that person\'s first word to them, whenever it comes, is a step warmer.');

// --- First Period ---------------------------------------------------------------------------------------------------
after('S5', '(Why a game. Your players have to know the count', `
(The game, against Section Eight. Section Eight are in the same lesson, being the same year, and Ota plays the two sections against each other for three rounds, scored in Bells. Mitsu means to beat Section Nine at everything, so it is her first real contest with them, a scene before the Canteen. Whoever answers best learns the count well enough never to need a roll for it again.)

(The wall map. Ota teaches the city so that your players can cross it this afternoon, and they can plan the walk on his map: which tram, and the short way back. It is read again at The Errand's clock.)`, { para: true });

swap('S5', '- **Levers.** Name the founders. Play the count.', 'Name the founders. Play the count. Ask about Whale Night. Ask why the Dawnflower is not counted.',
  'Plan the afternoon\'s walk on the wall map. Name the founders, and get the room laughing at the tail. Play the count, against Section Eight. Ask about Whale Night. Ask why the Dawnflower is not counted.');
swap('S5', '- **Landings.** *Who groaned.*', 'They are the first to wonder.',
  'They are the first to wonder. *Who won the count game:* read at the Canteen, where Mitsu pays or collects. *Who knows the count cold:* every player who scored a critical success in the game; from now on they never roll to read a count, and on the third morning they know, before the Plot Room\'s pause is over, that a nought with one bell ringing is only the Dawnflower, so that by the island\'s own rule this cannot be the Event. *Who planned the route:* read at The Errand\'s clock.');

after('S5', '- **Kept back.** What the founders really are:', `
**The mechanics.** A lesson, and a game · level 1 · six players

- **Check · The route.** Society, standard (15), or Kurose Lore or Tramway Lore, easy (13) · whoever studies the wall map · in the open. It is Recall Knowledge of a place they are about to go.
  - **Critical success.** As a success, and the short way back down from Bell Street to the causeway, which saves the time of a whole stop.
  - **Success.** The way up from the causeway to Bell Street, by tram, without asking.
  - **Failure.** They know where it is, and not how to get there.
  - **Critical failure.** A false lead: a tram that does not go there. They find out at the stop.
- **Check · The founders.** Society, easy (13) · whoever Ota asks to name the four · in the open. It is Recall Knowledge of what everybody knows, so it is easy.
  - **Critical success.** As a success, and the year of the charter, 4726.
  - **Success.** All four, by the names history keeps.
  - **Failure.** Two of them, and the class helps with the rest.
  - **Critical failure.** As a failure. Nothing true about the four is learned either way: the picture is the Absalom picture, and nobody painted them from life.
- **Check · The tail.** Performance, standard (15), to Perform · whoever wants the room laughing at the tail on the picture · in the open (Player Core pg. 203).
  - **Critical success.** As a success, and Ota laughs too, and leaves the tail on.
  - **Success.** The class laughs.
  - **Failure.** A few laugh.
  - **Critical failure.** Nobody laughs, and Ota moves on, mildly.
- **Check · The count game.** Perception, Religion or Society, standard (15), or Temple Hill Lore, very easy (10) · each player, in each of three rounds, answering one of Ota's three questions by their choice · in the open. A contest of Bells, Section Nine against Section Eight (GM Core's Victory Points, pg. 206).
  - **How many.** Perception: a listening test.
  - **Which.** Religion, or Temple Hill Lore: each bell is a temple's, and each temple is a god's.
  - **What do you do.** Society: the drill for each count, as the island teaches it.
  - **Critical success.** 2 Bells.
  - **Success.** 1 Bell.
  - **Failure.** No Bell.
  - **Critical failure.** A wrong answer shouted out loud, and 1 Bell taken away.
  - **A single roll.** A player who would rather not answer Ota's questions makes one flat check a round instead, DC 11, and scores 1 Bell on a success.
  - **Section Eight.** They score 4 Bells a round: Mitsu shouts, Ren counts, and Lark gets the god of every bell wrong.
  - **The Dawnflower.** Rung last in round three, and the class groans. A player who answers *which* on it rightly scores the Bell, and the groan.
  - **Section Nine wins,** on 13 Bells or more against Section Eight's 12. Ota gives them the last round of the next lesson to ring themselves, and Mitsu is a step warmer to whoever scored most: she respects being beaten fairly.
  - **A tie,** at 12. Ota calls it a draw, and Mitsu demands a rematch, which is the Canteen's to give.
  - **Section Eight wins.** Mitsu crows, and the Canteen opens with her collecting on it.
  - **Why 12.** Six recruits at level 1, most of them +4 to +7, against 15, succeed a little over half the time, so they come to about 11 or 12 Bells over three rounds. It is a close race by design, and Aid, a Lore or a critical success tips it.
  - **Knows the count cold.** Every player who scored a critical success in the game. They never roll to read a count again, and on the third morning they know at once that a nought with one bell ringing is only the Dawnflower, so that by the island's own rule this cannot be the Event.
  - **Aid.** On *which*, from a Temple-Hill Child or anybody with Temple Hill Lore: the helper rolls against 15 first, for +1 on a success, or +2 on a critical success (Player Core pg. 408).
- **Check · Whale Night.** Society, easy (13) · whoever knows it before Ota tells it · in the open. It is Recall Knowledge of what every child in Kurose is told.
  - **Critical success.** As a success, and that the beast was a sham, eleven years later. Ota is delighted, and lets them tell the rest.
  - **Success.** The beast in the bay, seven bells, and the Nine fired for the only time.
  - **Failure.** A parade, and a half day.
  - **Critical failure.** As a failure. Whatever is rolled, four of your players hear *Baldwin* said aloud as a dead man.
- **Knows · Why the Dawnflower is not counted.** No roll: it is a question, and a roll would only make it harder to ask. Whoever asks it gets the year the rule was made, and the little hand bell.
- **Pays.** The little hand bell, and the postcard. A hero point, if you give one, is for whoever asks why the Dawnflower is not counted. One may also be offered for something in the scene (the page for the players, Hero points): Ota rings that recruit's own temple's bell in round two, and they know it at once, so their *which* that round is a critical success, and the bell is theirs to ask him about after.`, { para: true });

// --- The Errand: the route pays at the clock -------------------------------------------------------------------------
swap('S8', '- **Landings.** *The Bell Office:* **calmed**', '*The clock:* **back by seven**, or **late**.',
  '*The clock:* **back by seven**, or **late**. Whoever planned the route on Ota\'s wall map at First Period has the time of one more stop, and a false lead there costs one.');

// --- checks ---------------------------------------------------------------------------------------------------------
{
  const before = new Set(lf(raw).split('\n').filter((l) => l.length > 114));
  const long = lines.filter((l) => l.length > 114 && !before.has(l));
  if (long.length) problems.push(`a new line over 114 characters:\n    ${long.join('\n    ')}`);
}
if (lines.join('\n').includes('◇')) {
  const was = (lf(raw).match(/◇/g) || []).length; const now = (lines.join('\n').match(/◇/g) || []).length;
  if (now !== was) problems.push('a ◇ mark came in');
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-playability-e1-b1.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
const out = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? out.replace(/\n/g, '\r\n') : out);
console.log('  DEPTH.md');
