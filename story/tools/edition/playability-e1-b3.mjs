// The playability pass, batch three (30 November 2026): The Train Back, Canteen and Flood Tunnel Clearance, under her
// word of 29 November (C161), from the Paizo Rules and Mechanics Agent's files as updated against Kingmaker and Murder
// in Metal City (reviews/playability/E1/S9, S10, S11), checked by the Boss. Flood Tunnel's fight is untouched: only
// its walk there, its ladder head, its ledge and its bell get play. What it invents is D197, marked ◇ in the ledger
// and never here (N054). Read first: the three scenes whole; the people of Book One for Section Four and Lady Ladle;
// Hanae's brief, with The one who said no and The night tram; Sergeant Banba's sections, from the lorry to the
// cells; data/npcs/sanza.json (Deception +8). The Boss's two calls, decided: Hanae's timetable stays, because it is
// already the plot's own road to Nozomi (she keeps a tram timetable with one line marked, and the Tram Family
// background reads that line at a glance), and the check shows only that the night tram's page is worn soft, never
// where Nozomi is; the flat charm stays, because the Rock's drinking magic is already public (Intake Medicals tells a
// Detector why no room has magic), and the check reads only that it is the stone and not a ward, keeping why
// (S-second-ship). The police's first sight of the six, as a section on duty, is read at the stores audit, where
// Sergeant Banba next meets their side (they met him himself on the lorry). Mended on the way in: a quiet filing in
// the wrong tray still goes up tonight, because Flood Tunnel's ladder head needs the requisition back countersigned
// in green ink that night; the mess's name for them is chosen (the Spirit Levels); Section Four's regard is an
// Influence kept over Book One, its later rounds named at the range's wager and the fish market's quay. Reika and Lady
// Ladle have no statblock yet: their DCs stand at 15 until they have one. Nothing kept back is let out.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
let lines = lf(raw).split('\n');

// --- helpers (as in playability-e1-b1.mjs) ---------------------------------------------------------------------------
const X = (n) => 'X'.repeat(n);
const unitLines = (line) => {
  const m = /^(\s*)(- )?(.*)$/.exec(line);
  const ind = m[1].length;
  if (m[2]) return wrap(`${X(ind)}- ${m[3]}`, ' '.repeat(ind + 2)).replace(/^X+/, ' '.repeat(ind)).split('\n');
  return (ind ? wrap(`${X(ind)}${m[3]}`, ' '.repeat(ind)).replace(/^X+/, ' '.repeat(ind)) : wrap(m[3])).split('\n');
};
const render = (src) => src.replace(/^\n+/, '').trimEnd().split('\n').flatMap((l) => (l.trim() ? unitLines(l) : ['']));
const shape = (l) => { const m = /^(\s*)(- )?/.exec(l); return { ind: m[1].length, item: !!m[2] }; };
const sectionOf = (heading, next) => {
  const a = lines.indexOf(heading);
  const b = lines.indexOf(next, a + 1);
  if (a < 0 || b < a) { problems.push(`section not found: ${heading}`); return null; }
  return [a, b];
};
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
const asSource = (u, text) => `${' '.repeat(u[3])}${text}`;
const swap = (secName, start, from, to) => {
  const u = unit(sections[secName](), start); if (!u) return;
  const t = headText(u);
  if (t.split(from).length !== 2) { problems.push(`not once in "${start}": ${from}`); return; }
  lines.splice(u[0], u[1] - u[0], ...render(asSource(u, t.replace(from, to))));
};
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
  S9: () => sectionOf('### Scene 9 · The Train Back', '### Scene 10 · Canteen'),
  S10: () => sectionOf('### Scene 10 · Canteen', '### Scene 11 · Flood Tunnel Clearance'),
  S11: () => sectionOf('### Scene 11 · Flood Tunnel Clearance', '## Episode Two · Scheduled Exercise'),
};
const HERO = 'A hero point may also be offered for something in the scene (the page for the players, Hero points):';

// --- The Train Back -------------------------------------------------------------------------------------------------
after('S9', 'A slow ride across the causeway at dusk,', `
(The card game. Three of the staff going back early are playing for small stakes in the next seat, and one of them has a lucky charm pinned to her lapel. Halfway across, the charm goes flat with every other charm on the train, and her luck goes with it: she loses the next hand to whoever is playing, with no roll, and laughs about it. So the table sees the causeway drink luck, in a game, before anybody tells them why.)`, { para: true });

replaceHead('S9', '- **Levers.** How to hand in the paper.', `
- **Levers.** Sit in on the staff's card game, or work out what the causeway does to a charm. How to hand in the paper: quietly, aloud, to Vetch, or copied out in their own hand.`);
swap('S9', '- **Landings.** **Filed quietly:**', 'the bubble is a joke on them, as it is on everybody.',
  'the bubble is a joke on them, as it is on everybody. *Who played the staff,* and what they won or lost: the staff remember who sat in. *The mess\'s name for them,* if they filed it aloud so well that the mess gave them one: *the Spirit Levels*. *The wrong tray,* if a quiet filing went astray: Vetch knows whose it was.');
after('S9', '- **Landings.** **Filed quietly:**', `
- **Kept back.** Why the Rock drinks magic: a check on the causeway reads only that it is the stone itself, and not a ward (S-second-ship).`);

after('S9', '- **Kept back.** Why the Rock drinks magic:', `
**The mechanics.** A ride, a game and a paper · level 1 · six players

- **Check · The card game.** Games Lore, easy (13), or Deception, standard (15), to bluff · whoever sits in with the staff · in the open. The stakes are a few credits, the Quartermaster's to set.
  - **Critical success.** They win the pot, and the staff ask them to sit in again.
  - **Success.** They win a little.
  - **Failure.** They lose a little.
  - **Critical failure.** They lose their stake.
  - **A single roll.** A player who would rather not play the hands makes one flat check instead, DC 11, and wins or loses a few credits.
  - **Cheating.** Thievery, to Palm a card against the dealer's Perception DC, standard (15) (Player Core pg. 209). It works the same on the causeway as anywhere: the causeway takes luck, not skill.
- **Check · What the causeway does.** Arcana, Occultism or Religion, standard (15) · whoever works out why the charms went flat · in the open. It is Recall Knowledge. The commuter says the plain version to anybody.
  - **Critical success.** As a success, and that whatever keeps a charm working is simply gone, as if something drank it.
  - **Success.** It is the stone itself, not a ward, and nothing is being cast here.
  - **Failure.** Luck goes flat on the causeway, as the commuter says.
  - **Critical failure.** A false lead: a ward on the causeway, for the island's safety.
- **Check · Filed quietly.** Society, standard (15) · whoever files the requisition at the hatch without a fuss · in the open. It is Recall Knowledge of the island's forms: which tray, at which hatch, for a requisition that must go above Vetch's desk (Player Core pg. 206).
  - **Critical success.** As a success, and the hatch clerk stamps it before the queue has seen it.
  - **Success.** The right tray, with nobody the wiser.
  - **Failure.** The wrong tray. The hatch clerk carries it up tonight all the same, and tells Vetch whose it was.
  - **Critical failure.** As a failure.
- **Check · Filed aloud.** Performance or Diplomacy, standard (15) · whoever files it so that the whole queue hears · in the open. It is Perform, or a speech, to make the queue hear it as a story (Player Core pg. 203).
  - **Critical success.** As a success, and by the morning the mess calls them *the Spirit Levels*.
  - **Success.** By supper it is the mess's favourite story.
  - **Failure.** The queue hears a section showing off.
  - **Critical failure.** As a failure, and Vetch hears it from the queue before they reach him.
- **Knows · The fitter at her bench.** Nothing is rolled on her: her face shows nothing, and her Perception DC is 35. Play her exactly as the scene has her.
- **Pays.** Nothing: it is a ride. ${HERO} they knew where the island's officers ride, and sat with them, and one officer of your choice remembers their face. A Tram Family recruit knows the carriage with no roll, as the scene says.`, { para: true });

// --- Canteen --------------------------------------------------------------------------------------------------------
swap('S10', '(Mitsu\'s dare, from Assembly.', 'If she won, she comes to collect, loudly.)',
  'If she won, she comes to collect, loudly. And the count game, from First Period: if Section Eight won it, she collects on that too, and if it was a draw, she demands her rematch.)');

replaceHead('S10', '- **Levers.** Ask Taka anything:', `
- **Levers.** Ask Taka anything: he gives three true answers, and then says that he has to live here. Keep the hall's silence about the father on the radio, or break it, and work out why he is still waiting. Go over to the Lance's table, or to Section Four's, and win their first regard. Read the hall. Look at Hanae's timetable. Fake a little homesickness at the hatch. Trade Bonfire's card to Lark. Take Mitsu's rematch, if First Period was a draw.`);
swap('S10', '- **Landings.** *What they asked Taka:*', '*The Lance\'s table,* if they went.',
  '*The Lance\'s table,* if they went. *Section Four\'s regard,* its first points: kept over Book One, and read again at the range\'s wager, on the quay at the fish market, and on the net. *What the hall said,* to whoever read it. *Who traded with Lark,* and what she owes them. *Who won the rematch,* if there was one.');
swap('S10', '- **Kept back.** Who the Young One is:', '(S-young-one).',
  '(S-young-one). Where Nozomi is, and why a line of Hanae\'s timetable is marked: The one who said no, in Chapter Two.');

after('S10', '- **Kept back.** Who the Young One is:', `
**The mechanics.** A hall, a rival section and a radio · level 1 · six players

- **Influence · Section Four's regard.** 6 Influence points, kept over Book One (GM Core pg. 209; Victory Points may be gathered over a whole campaign, pg. 206). Tonight, at their table, is its first round: whoever goes over makes one try.
  - **Discovery.** Perception or Society, standard (15), at their table: what each of them wants. Reika, fair and by the book; Kage, who says what everybody thinks; Oto, who likes everybody; Hanae, who reads timetables (Taka's own answers).
  - **Influence.** Diplomacy, to answer Reika's cold question with grace (Make an Impression, against her Will DC, standard (15) until her statblock is made); Society, standard (15), to address her by her family's style; Performance, standard (15), to make Oto laugh; or Deception, standard (15), to say something worse back to Kage.
  - **Points.** A critical success is 2, a success 1, a failure none, and a critical failure takes 1 away, and Reika looks away.
  - **At 2.** Reika looks at them.
  - **At 4.** A seat at Section Four's table, any night.
  - **At 6.** Reika's help on the net, which is always lawful, because she would rather not disobey on the net.
  - **Rounds.** Each later meeting of the two sections is one more round, by the same skills: the range's wager, in Episode Two, and the quay at the fish market, in Chapter Two.
- **Check · Reading the hall.** Diplomacy, standard (15) · whoever works the tables for one true thing beyond Taka's three · in the open. It is Gather Information (Player Core pg. 199).
  - **Critical success.** As a success, and that the provost has a notice out with a small reward on it, for the empty chair.
  - **Success.** The night's postings before they are read: Section Four has harbour patrol in real machines.
  - **Failure.** Gossip, and nothing in it they can use.
  - **Critical failure.** A false lead: Section Nine is being posted to the drain as a punishment. It is the tradition, not a punishment.
- **Check · Hanae's timetable.** Perception, hard (17) · whoever looks at what she is reading · in the open. A Tram Family recruit reads its marked line at a glance, with no roll (their background).
  - **Critical success.** As a success, and one line on it is marked.
  - **Success.** It is the night tram's page, read so often that it has gone soft.
  - **Failure.** A tram timetable.
  - **Critical failure.** As a failure.
- **Check · The father on the radio.** Society, hard (17) · whoever works out why Shinobu is still waiting · in the open. A Constable's Child knows with no roll, as the scene says. Saying her name aloud is a choice, with no roll, and its hero point.
  - **Critical success.** As a success, and that the island could attest tonight, and has not.
  - **Success.** Three weeks without a hearing under Baldwin's Law is lawful, and her hearing waits on somebody from the Directorate to attest to what the siren is.
  - **Failure.** It is not right, and nobody here will say so.
  - **Critical failure.** A false lead: she must have done something worse than a siren.
- **Check · A second bowl.** Deception, standard (15) · a recruit who is not homesick, and pretends · in the open. It is Lie, against Lady Ladle's Perception DC, which stands at 15 until her statblock is made (Player Core pg. 198). She gives the bowl either way.
  - **Critical success.** As a success, and a third bowl, for the road.
  - **Success.** Nobody is the wiser.
  - **Failure.** She says so, kindly, in front of the queue.
  - **Critical failure.** As a failure, and the queue laughs, kindly too.
- **Check · Bonfire's card, traded to Lark.** Diplomacy, standard (15) · whoever has Bonfire Kessel's signed card · in the open.
  - **Critical success.** As a success, and Lark decides that Section Nine is the most interesting section on the island, a week before she becomes its admirer.
  - **Success.** The best of the deal, and Lark owes them a favour.
  - **Failure.** A fair trade, and nothing owed.
  - **Critical failure.** Lark gets the best of it, and tells Kage.
- **Check · Mitsu's rematch.** Perception, standard (15) · each of the six, if First Period's count game was a draw · in the open. Mitsu rings a spoon on three glasses, the radio's three bells as near as she can make them, and the six must name them before she does.
  - **Critical success.** As a success, and named before she has finished ringing.
  - **Success.** Named first: the first success wins the rematch, and Mitsu pays up, loudly.
  - **Failure.** Not yet; another of the six may still name them first.
  - **Critical failure.** As a failure, and Mitsu names them, and crows.
- **Pays.** The second bowl, and Bonfire's card. A hero point, as the scene has it, for whoever says Shinobu's name aloud in that hall. ${HERO} somebody they know at another table, as the scene's bend allows, and they come back with whatever that table is saying: a success at Reading the hall, with no roll.`, { para: true });

// --- Flood Tunnel Clearance: the walk there, the ladder head, the ledge, the bell -----------------------------------
swap('S11', '(And at the top of the ladder, when it is over.', 'whoever calms the patrol and talks to the constable is the police\'s first sight of the six.)',
  'whoever calms the patrol and talks to the constable is the police\'s first sight of the six as a section on duty. Each obstacle that followed one of them down from the walk is in that crowd, so every failure on the walk makes it harder to calm.)');

replaceHead('S11', '- **Levers.** What to leave on the ledge.', `
- **Levers.** What gets in each player's way on the walk there, and how they get past it. What to leave on the ledge, and whether to look at its tools. What to do with two smugglers. One sentence to the knight, or none. The panel, the lamps, the pipe. Who is carried out first. What to say to the crowd at the top of the ladder.`);
swap('S11', '- **Landings.** *The ledge:* **what was left**,', '*The drain:* **cleared**, or **left**.',
  '*The drain:* **cleared**, or **left**. *The walk:* what followed each of them, and what any of them brought. *The police\'s first sight of the six,* as a section on duty: **a good word**, **names only**, or **a story at the station**. It is read at the stores audit, where Sergeant Banba has the constable\'s note in his book.');

after('S11', '- **Check · The crates.** Society or Crafting, standard (15)', `
- **Check · The walk there.** Diplomacy, Intimidation, Society, Deception, Athletics, Acrobatics, Piloting, Stealth, Religion or Nature, standard (15), or Tramway Lore, easy (13) · each player, past the obstacle they named · in the open. Each player names what is in their way, or takes one of the scene's six, and says how their recruit gets past it; you name the skill from what they say. Aid works: a recruit already past may help one who is not (Player Core pg. 408).
  - **The ward patrol.** Diplomacy to send them home, or Intimidation.
  - **The drunk freelances.** Society to show the right papers, Deception to show the wrong ones, or Athletics to walk on.
  - **The tram across the junction.** Athletics to climb over, Acrobatics to go under, Piloting to move it, or Tramway Lore.
  - **The procession.** Religion to fall in and walk with it, or Stealth to slip past.
  - **The boy who whistles.** Stealth past him, or Diplomacy and a coin for his silence.
  - **The dog.** Nature, to Command an Animal (Player Core pg. 202), or a biscuit, and good RP is the roll.
  - **Critical success.** Past, and they bring something useful down the ladder: a lamp from the procession, a coil of rope from the tram, or one of the patrol, now on their side at the end.
  - **Success.** Past, and nothing follows.
  - **Failure.** Past, but it follows them: it is in the crowd at the top of the ladder when it is over (Check · The ladder head).
  - **Critical failure.** As a failure.
  - **Intimidation.** It works, and it costs: past, and that obstacle's people are at the ladder head at the end, unfriendly.
- **Check · The ladder head.** Diplomacy or Society, standard (15), and 1 harder for each failure on the walk · whoever calms the crowd and talks to the constable, when it is over · in the open.
  - **Critical success.** The constable shakes hands, and gives them a name to ask for at the station.
  - **Success.** The crowd goes home, and the constable writes down six names and a good word.
  - **Failure.** They go home grumbling, and the constable writes down six names.
  - **Critical failure.** The constable takes them for the smugglers' friends until Vetch arrives with the requisition, and it is a story at the station by morning.
- **Check · The tools on the ledge.** Crafting, standard (15) · whoever looks at the tools without taking one · in the open. It is Recall Knowledge. A mitflit recruit knows with no roll (D182), as the scene says. Taking a tool is never rolled: nobody is watching, so it always works, and the little ones' standing falls a step, as the scene says.
  - **Critical success.** As a success, and each tool is worn to the same small grip.
  - **Success.** A working set, laid out in the order a bench is laid out for very small hands.
  - **Failure.** Small tools, in a row.
  - **Critical failure.** As a failure.
- **Check · The Banker's bell.** Religion or Society, hard (17) · whoever did not hear the Banker at the checkpoint this morning, on seeing the lorry's stamp on the crates · in the open. Tonight's radio named the Banker in the count. Whoever heard it at the checkpoint says it with no roll, and so does a Temple-Hill Child.
  - **Critical success.** As a success, and that it was the Banker rung for this very slip.
  - **Success.** The Banker is Abadar's bell, and it rings for a fraud: they can say it aloud too.
  - **Failure.** A bell, and a crate.
  - **Critical failure.** As a failure.`);
after('S11', '  - **Tell.** Sanza whistles through his tusks when he is thinking of hitting somebody.', `
  - **Read.** Sense Motive on his offer: Perception against his Deception DC, 18 (his statblock: +8; Player Core pg. 409). A success, and the share is real, and so is the debt the Salt Dogs will think it buys.`);
after('S11', '- **Place · The drains under the old town.**', `
- **Pays.** What can be found, given or taken, above, and the waders by morning. A hero point, as the scene has it, for bringing every freelance up the ladder. ${HERO} one obstacle from the walk turns into help at the drain, the player's choice and your word: the drunk freelances sober enough to hold the ladder, say, or the procession's hand bells drowning the centipedes' chitter.`);

// --- checks ---------------------------------------------------------------------------------------------------------
{
  const before = new Set(lf(raw).split('\n').filter((l) => l.length > 114));
  const long = lines.filter((l) => l.length > 114 && !before.has(l));
  if (long.length) problems.push(`a new line over 114 characters:\n    ${long.join('\n    ')}`);
}
if ((lines.join('\n').match(/◇/g) || []).length !== (lf(raw).match(/◇/g) || []).length) problems.push('a ◇ mark came in');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-playability-e1-b3.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
const out = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? out.replace(/\n/g, '\r\n') : out);
console.log('  DEPTH.md');
