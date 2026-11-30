// The playability pass, batch two (30 November 2026): Kit Issue, Second Period and The Errand, under her word of
// 29 November (C161), from the Paizo Rules and Mechanics Agent's files as updated against Kingmaker and Murder in
// Metal City (reviews/playability/E1/S6, S7, S8), checked by the Boss. Each scene gains its tries as Levers, a
// mechanics card with every check's four results, its landings, and a hero point offered for something in the scene.
// What it invents is D196, marked ◇ in the ledger and never here (N054). Read first: Kit Issue, Second Period, The
// Errand and Flood Tunnel Clearance whole; the gallery entries of Evangeline Bright, Nobu, Vetch, Brack and Dame
// Ottoline Marsh; data/npcs/seasick-knight.json (AC 18, 20 with her shield raised; Perception +8, Reflex +6, Will
// +6, so DCs 18, 16 and 16) and evangeline.json (Perception +25). Mended against DEPTH.md on the way in: the bluff at
// the fitter's bench is not rolled, and a player told of her eye who bluffs anyway still gets nothing, as the scene
// says; at the Errand, the three always rings at Shigure-an, so the way back is on foot unless a tram is found, and
// when the Daylight is gone it is time to go, and a stop past it makes them late with no roll; the machine shop's
// critical success is paid where the drain's own lever is written (Fight · The nest), and so is its
// failure-proof answer. Shigure-an keeps no roll. Nothing kept back is let out: Nobu's reason, the fitter's watch,
// Croglang, the flowers' owner and the knight's life are as they were.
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
  S6: () => sectionOf('### Scene 6 · Kit Issue', '### Scene 7 · Second Period'),
  S7: () => sectionOf('### Scene 7 · Second Period', '### Scene 8 · The Errand'),
  S8: () => sectionOf('### Scene 8 · The Errand', '### Scene 9 · The Train Back'),
  S11: () => sectionOf('### Scene 11 · Flood Tunnel Clearance', '## Episode Two · Scheduled Exercise'),
};
const HERO = 'A hero point may also be offered for something in the scene (the page for the players, Hero points):';

// --- Kit Issue ------------------------------------------------------------------------------------------------------
after('S6', '- **A recruit bluffs her twice.**', `
- **A recruit whispers the answer to another.** She hears it. It is a bluff for the one who used it, and an honest answer for the one who whispered it, whom she signs for.`);

replaceHead('S6', '- **Levers.** Ask Nobu properly for something extra.', `
- **Levers.** Ask Nobu properly for something extra. Answer the fitter straight, or bluff, or show her they know their kit. Answer Vetch back, or stand and take it. See through the docket.`);
swap('S6', '- **Landings.** One for each player. *Straight,* or *bluffed:*', 'in Chapter Three her second answer to a refit depends on it.',
  'in Chapter Three her second answer to a refit depends on it. *Straight, and knew it,* for whoever showed her they knew their kit: at the refit her second answer to them is a step better again. A recruit who was whispered an answer is *bluffed*, and the one who whispered it is *straight*.');

after('S6', '- **Kept back.** Why the fitter looks twice at them:', `
**The mechanics.** A queue, and three tests of character · level 1 · six players

- **Check · Knowing their kit.** Crafting, standard (15), or the Lore of their trade, easy (13) · whoever answers the fitter's question about a thing they know · in the open. It is Recall Knowledge (Player Core pg. 196). An honest answer needs no roll, as the scene says: this is for a recruit who would show her they know it.
  - **Critical success.** She signs, tells them two true things, and remembers the name: *straight, and knew it*.
  - **Success.** The signature and the one true thing, and she says *correct*, which is the most she says.
  - **Failure.** An honest answer that was wrong, so it counts as straight: the signature and the one true thing. Wrong is not a bluff.
  - **Critical failure.** As a failure, and the true thing she tells them is the correction.
- **Knows · A bluff at her bench.** It is not rolled. A bluff is Lie, against her Perception DC, 35 (her statblock: +25), which no recruit can reach. Tell the player once, plainly, that she has a fitter's eye. A recruit who bluffs anyway gets nothing until they come back and answer straight, as the scene says.
- **Check · Asking Nobu.** Diplomacy, standard (15) · a player who would rather roll than ask him properly · in the open. It is Request (Player Core pg. 199). Asked properly, it needs no roll, and a Night-Ward Orderly or a Tug-Yard Hand knows how.
  - **Critical success.** As a success, and he asks what else they will need this week, and is right.
  - **Success.** The something extra, off the books.
  - **Failure.** The shelf is empty today, and not tomorrow.
  - **Critical failure.** The improper ask: he is sorry, and the shelf is empty.
- **Check · Vetch's inspection.** Will or Society, standard (15) · whoever he finds fault with · in the open. Will is patience: standing and taking it, eyes front (GM Core pg. 15). Society is nerve: Recall Knowledge of the dress regulations, to say that it is to pattern, and which pattern (Player Core pg. 206).
  - **Critical success.** By patience, as a success. By nerve, they say it so politely that he does not write the name.
  - **Success.** By patience, he moves on and writes nothing. By nerve, he cannot fault it on the merits, and writes the name anyway, for the manner, unless the fitter has already signed it.
  - **Failure.** By patience, their face says what they think, and it goes in his book. By nerve, they cannot say which pattern, and he writes the name.
  - **Critical failure.** As a failure, and he reads the fault out to the queue.
- **Check · The docket.** Crafting or Society, easy (13) · whoever reads the docket · in the open. It is Recall Knowledge of what every shop and every second-year knows.
  - **Critical success.** As a success, and that the trick is old enough that somebody in the city will know what to do with it.
  - **Success.** A compound levelling bubble is the bubble in a spirit level, and every new section is sent for one.
  - **Failure.** An odd part, and they go.
  - **Critical failure.** As a failure.
- **Pays.** Their issue kit, Nobu's something extra, and one true thing about their kit. ${HERO} of everything left on the docket, one piece that is exactly what that recruit would have chosen, still second-hand and commercial grade (Rule · Promotion), and priced as the docket's.`, { para: true });

// --- Second Period --------------------------------------------------------------------------------------------------
after('S7', 'Every tool on the island carries two marks:', `
(The tries. In natural history the master has them hold a giant centipede's jar to the hard lamp, or tap the glass where it is warm. In the machine shop Brack puts a dead panel on the bench and asks them to bring it back. On the range each recruit has three shots at the plank whale. Whatever the roll, the room's answer is theirs: choosing the room is what pays off in the drain. The roll decides what else they carry down tonight.)`, { para: true });

swap('S7', '- **Two or three choose the same room.**', 'They share what it teaches, and tonight each of them can use it.',
  'They share what it teaches, and tonight each of them can use it. The one best at the try leads it, and the others Follow the Expert, and each still learns the room\'s answer.');
swap('S7', '(If somebody goes to the library about that name,', 'and one of the four old players will, this is what is there.',
  'and one of the four old players will, this is what is there, found with Check · The library.');

replaceHead('S7', '- **Levers.** Choose a room.', `
- **Levers.** Choose a room, and try its thing with their hands: the jar in natural history, the dead panel in the machine shop, three shots at the plank whale on the range. Ask about the C.W. mark. Go to the library about the name.`);
swap('S7', '- **Landings.** *Who took which room.*', 'The range knows what a shot does in a brick pipe.',
  'The range knows what a shot does in a brick pipe. *What each try won,* read in the drain: the hard lens, or +1 against the venom; the old panel opened in two actions; a name chalked on the butts.');

after('S7', '- **Kept back.** Who Croglang is:', `
**The mechanics.** Three rooms, and a try in each · level 1 · six players

- **Check · The jar.** Nature, standard (15) · whoever is in natural history · in the open. It is Recall Knowledge of an animal (Player Core pg. 202; GM Core pg. 54). Whatever the roll, they know what a centipede runs from (Knows · Natural history, in the drain).
  - **Critical success.** As a success, and its venom: a bite poisons, and a strong constitution shrugs it off. In the drain, that recruit's first Fortitude save against the venom has a +1 circumstance bonus.
  - **Success.** They come at warmth and run from a hard light, and the master hands over the spare hard lens unasked.
  - **Failure.** The room's answer all the same, from the master, and no lens unless they ask for it.
  - **Critical failure.** The lid comes off. Nobody is bitten, the class spends the period finding it, and the master remembers whose jar it was.
- **Check · The dead panel.** Crafting, standard (15) · whoever is in the machine shop · in the open. It is Repair, as a lesson and not a real repair (Player Core pg. 196). Whatever the roll, they can read an old panel (Knows · The machine shop, in the drain).
  - **Critical success.** As a success, and they read panels fast: in the drain, the old panel's sluice takes them two actions, not three (Fight · The nest).
  - **Success.** It lights, and Brack says *Bring it back* to them, which is her approval.
  - **Failure.** It does not light, and Brack shows them why, slowly. They can still read a panel, and she remembers them as slow.
  - **Critical failure.** It sparks. Brack sighs, and tells the class what nineteen burst guns sounded like.
- **Knows · The plank whale.** Each recruit on the range has three shots: a ranged Strike against AC 15, a target with no statblock set at the level's standard DC (GM Core pg. 15). Whatever the roll, they know what a shot does in a brick pipe (Knows · The range, in the drain).
  - **Critical success.** As a success, and the whale's eye, which nobody has hit in years: the range officer chalks their name on the butts.
  - **Success.** A hit, and the range officer shows them what a shot does in a brick pipe: it comes back.
  - **Failure.** A miss, and the lesson in the pipe all the same, aimed at them: they learn it the hard way, with no harm.
  - **Critical failure.** A wild shot goes into the brick pipe and comes back past their ear. They know what a shot does in a brick pipe better than anybody.
- **Check · The library.** Society, standard (15) · whoever goes to the library about Croglang · in the open. It is a search of the island's tender file, or Decipher Writing on it (Player Core pg. 206).
  - **Critical success.** As a success, and the one small thing a sharp table can hold: nobody they ask has ever seen two of the three Mr. Croglangs in the same room.
  - **Success.** The brochure, and everything public and true: the hold, the ruined ironworkers' son, three generations of Mr. W. Croglang, and never a failed inspection.
  - **Failure.** The tender file is out, and back tomorrow.
  - **Critical failure.** As a failure.
- **Pays.** The screwdriver for each of Brack's class, the hard lens and the spent cases. ${HERO} the teacher keeps them after, and gives them the room's thing to take away: the lens, a spare fuse, or three spent cases. Brack's spare fuse, held up beside the drain's panel, shows that its fuses are no pattern she issues.`, { para: true });

// the drain pays the machine shop's critical success where its lever is written
swap('S11', '  - **Lever.** The old panel. Whoever was in the machine shop opens the sluice with three actions in one turn,',
  'Whoever was in the machine shop opens the sluice with three actions in one turn,',
  'Whoever was in the machine shop opens the sluice with three actions in one turn (two, for whoever brought Brack\'s dead panel back with a critical success at Second Period),');

// --- The Errand -----------------------------------------------------------------------------------------------------
after('S8', 'This is the biggest scene of the day, and it is a walk.', `
(The clock. The afternoon is counted in Daylight, six of it when they leave the stores, and the players can see it. Each stop costs 1, and Shigure-an costs 2, because nobody leaves Manako's table quickly. The tram up costs 1, and the tram back would cost 1, but the three rings while they sit at Shigure-an, and on a three the trams stop at dusk, so the way back after it is on foot, for 2. That leaves room for one or two stops besides the tea house, so where they spend the afternoon is a real choice. When the Daylight is gone, it is time to go, and they run for it.)`, { para: true });

swap('S8', '- **They split up across the stops.**', 'whoever is not back by seven is late.',
  'whoever is not back by seven is late. Each keeps their own Daylight from the moment they part.');

replaceHead('S8', '- **Levers.** At each stop, how long to stay.', `
- **Levers.** Where to spend the afternoon's Daylight, and how long to stay at each stop. What to say to a frightened crowd. Ask along Bell Street. How to come at the wall: talk, a salute, a bout to the first touch, a feint, the tram pole, tram-stop law, or a joke. Whether to take a telephone number. When to run for it.`);
swap('S8', '- **Landings.** *The Bell Office:* **calmed**',
  'Whoever planned the route on Ota\'s wall map at First Period has the time of one more stop, and a false lead there costs one.',
  'Whoever planned the route on Ota\'s wall map at First Period has 1 Daylight more, and a false lead there costs 1.');

after('S8', '- **Kept back.** Whose flowers those are:', `
**The mechanics.** A walk of five stops, against the clock · level 1 · six players

- **Victory points · Daylight.** 6 Daylight points, counted down from the stores (GM Core pg. 206). It ends when they are back at the stores hatch, or when the Daylight is gone and they run for it.
  - **Each stop.** 1 Daylight, and Shigure-an 2.
  - **The tram.** 1 up. 1 back, until the three rings at Shigure-an; after it the trams stop at dusk, and the way back is on foot, for 2.
  - **The wall map.** Whoever planned the route at First Period gets 1 Daylight back; a false lead there costs 1.
  - **The last tram.** Tramway Lore, or a Tram Family recruit, knows the last tram before a three's dusk: once, with no roll, the way back costs 1, not 2.
  - **Split up.** Each keeps their own Daylight from the moment they part.
  - **At 0.** It is time to go: Check · The run back. A stop made after it makes them late, with no roll.
- **Check · The run back.** Athletics, standard (15) · each recruit not yet back when the Daylight is gone · in the open. It is a Hustle across the Slope (Player Core pg. 193). A recruit who is already fast can Aid a slower one: the helper rolls Athletics against 15 first, for +1 on a success, or +2 on a critical success (Player Core pg. 408).
  - **Critical success.** As a success, with breath to spare.
  - **Success.** Back by seven.
  - **Failure.** Late: Vetch has them on a charge before their boots are unlaced.
  - **Critical failure.** As a failure.
- **Check · The Bell Office's crowd.** Diplomacy or Society, standard (15) · a player who would rather roll than say what their recruit says · in the open. Anything that would calm a real crowd works with no roll, as the scene says. Intimidation sends the crowd home too, frightened. Miss Tanuma remembers who said what, either way.
  - **Critical success.** As a success, and the crowd go home saying the Directorate's words to each other.
  - **Success.** **Calmed.**
  - **Failure.** Uneasy, and going home: for the landing, **walked on**.
  - **Critical failure.** **Frightened**, read again on the Slope.
- **Check · Bell Street's gossip.** Diplomacy, easy (13) · whoever asks along the shops · in the open. It is Gather Information (Player Core pg. 199). A Temple-Hill Child knows the Thursdays with no roll.
  - **Critical success.** As a success, and that the flowers at the tram pole are fresh every Thursday. Not why.
  - **Success.** Most of the bells were cast in this street, and a woman died here last spring.
  - **Failure.** Shops, and charms, and insurance against the count.
  - **Critical failure.** As a failure.
- **Knows · Tram-stop law: the bout.** If a blade comes out, it is a bout in encounter mode, on the stage or a small grid, ended by the first Strike that hits; no damage is rolled. Dame Ottoline fights fair, and better than any recruit: AC 18, or 20 with her shield raised. What wins her, whatever the score, is a salute, a fair bout and a handshake after, and losing well wins her too. What loses her is the uniform used as a weapon: a Demoralize or a Coerce here is that weapon, and **bad blood** however it rolls. She cannot be killed or crippled here.
- **Check · Talking it down.** Diplomacy, DC 16 · whoever speaks to her before steel is drawn · in the open. It is Make an Impression, against her Will DC (Player Core pg. 199). One sentence from a Hiring-Hall Runner, or from whoever was kind to her at the ferry's rail, needs no roll.
  - **Critical success.** As a success, and she salutes them first.
  - **Success.** No blade, and **a friend**.
  - **Failure.** The blade comes out, and the bout is on, fairly.
  - **Critical failure.** As a failure.
- **Check · A feint.** Deception, DC 18 · a recruit in the bout · in the open. It is Feint, against her Perception DC (Player Core pg. 198).
  - **Critical success.** She is off-guard against their Strikes until the end of their next turn.
  - **Success.** She is off-guard against their next Strike.
  - **Failure.** Nothing changes.
  - **Critical failure.** They are off-guard to her next Strike.
- **Check · By the tram pole.** Acrobatics, DC 16 · a recruit in the bout · in the open. It is Tumble Through, against her Reflex DC, past the sword too long for the pavement (Player Core pg. 192).
  - **Critical success.** As a success.
  - **Success.** They are behind her, and the steward calls it a touch on the shoulder.
  - **Failure.** She blocks the way.
  - **Critical failure.** As a failure, and they fall prone at the foot of the pole.
- **Check · Tram-stop law.** Society, standard (15) · a recruit who calls a point of the custom she has broken, a boot over the kerb · in the open. A Constable's Child needs no roll.
  - **Critical success.** As a success, and the steward rings his bell for them.
  - **Success.** The steward stops the bout and calls it a draw.
  - **Failure.** The steward says it was a fair boot.
  - **Critical failure.** As a failure, and the street laughs at the recruit, not at her.
- **Check · Making her laugh.** Performance, DC 16 · a recruit in the bout, or before it · in the open. It is Perform, against her Will DC (Player Core pg. 203).
  - **Critical success.** As a success, and she laughs until she has to sit down on the kerb.
  - **Success.** She lowers the blade, and salutes. The bout is over, and she is **a friend**.
  - **Failure.** She smiles, and the bout goes on.
  - **Critical failure.** She hears it as one more laugh at her on this corner: a step colder.
- **Check · The recorder.** Crafting, standard (15) · whoever looks at Madam Plink's bench · in the open. It is Recall Knowledge. Nothing hangs on it either way.
  - **Critical success.** As a success, and that it is in for its yearly service, so the clerks count by hand until the third day.
  - **Success.** The Bell Office's recorder: twenty pens for twenty bells.
  - **Failure.** A brass drum with pens.
  - **Critical failure.** As a failure.
- **Knows · Shigure-an.** No roll at all, no Sense Motive and no pause: a roll against Manako would be a hint. The play there is the table's own: whether to ask about the shrine, whether to take his number, and whether to pay him.
- **Pays.** What can be found, given or taken, above. A hero point, as the scene has it, for calming the Bell Office or treating Dame Ottoline as a knight before the people who pay her. ${HERO} a tram driver who knows their family runs one more car after the three, and the way back costs 1 Daylight, not 2.`, { para: true });

// --- checks ---------------------------------------------------------------------------------------------------------
{
  const before = new Set(lf(raw).split('\n').filter((l) => l.length > 114));
  const long = lines.filter((l) => l.length > 114 && !before.has(l));
  if (long.length) problems.push(`a new line over 114 characters:\n    ${long.join('\n    ')}`);
}
if ((lines.join('\n').match(/◇/g) || []).length !== (lf(raw).match(/◇/g) || []).length) problems.push('a ◇ mark came in');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-playability-e1-b2.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
const out = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? out.replace(/\n/g, '\r\n') : out);
console.log('  DEPTH.md');
