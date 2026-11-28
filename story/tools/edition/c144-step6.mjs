// C144 step 6 (28 November 2026): Chapter 4 is cut into Episodes Seven and Eight, and Episode Seven is deepened.
// The whole chapter is cut at once, because an episode heading re-parents every heading after it, and with one rename:
// Getting there first takes its final number, Scene 6, so that the Soldier's word goes in as Scene 5 in step 7 and no
// id changes twice. Episode Eight's scenes are numbered under their own heading now, and deepened in step 7.
// Episode Seven: the ready room; the cells; the second queue; the discredited papers; the reopening rally; the
// scrapyard. Each gains its cause from R5 and the windows R5 opened (the order of the day, Oshiro's notebook, the
// mayor's question, the method read round Bell Street); the minor cast met twice or more a moment of their own (the
// Lance's four, Kage, Banba, Kagami, Mr. Seki, Mitsu); the routes and holes found. The discredited papers run as GM
// Core's research (decided by the Boss, 26 November), the crucial clue at the first threshold, its numbers the line's.
// Two holes mended: Bell Street's "Shimazu refused the hire" had no hire behind it, so Mr. Pell's letter is in the
// scrapyard; and a table that lost at the scrapyard had no road at the warehouse, so it has one. The cells' and the
// scrapyard's levers name their rooms; the rooms follow in a round of their own once their form is agreed (C145).
// No sealed section is touched.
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
// a block of paragraphs and lists after the paragraph that holds the anchor
const md = (lines) => lines.flatMap((l) => {
  if (!l.trim() || /^(#|\|)/.test(l)) return [l];
  const item = /^(- |\d+\. )/.exec(l);
  return wrap(l, item ? ' '.repeat(item[1].length) : '').split('\n');
}).join('\n');
function afterBlock(file, anchor, lines) {
  const p = find(file, anchor); if (!p) return;
  if (p.lines[p.b] !== '') { problems.push(`${path.basename(file)}: "${anchor.slice(0, 60)}" is not followed by a blank line`); return; }
  p.lines.splice(p.b, 0, '', ...md(lines).split('\n'));
  files.set(file, p.lines.join('\n'));
}
function rowSwap(file, first, from, to) {
  const t = get(file);
  const rows = t.split('\n').filter((l) => l.startsWith(`| ${first} |`) && l.includes(from));
  if (rows.length !== 1) { problems.push(`row "${first}" with "${from.slice(0, 40)}" found ${rows.length} times`); return; }
  files.set(file, t.replace(rows[0], rows[0].replace(from, to)));
}
const DEPTH = `${ROOT}DEPTH.md`;

// ================================================================ Chapter 4's opening, now two episodes
swap(DEPTH, '*Up to seven evenings, and then Bell Street · level 5 · they get there first*', '*Up to seven evenings, and then Bell Street · level 5 · they get there first*',
  '*Two episodes, up to seven evenings, and then Bell Street · level 5 · they get there first*');
swap(DEPTH, '**How to deal it.** The week ends on a fixed evening, which is an anniversary.',
  '**How to deal it.** The week ends on a fixed evening, which is an anniversary. Before it there is a deck of ten. The ready room opens the week, and Getting there first closes it.',
  '**How it is cut.** The week is two episodes, and it ends on a fixed evening, which is an anniversary: the fourteenth, the Monday after Visiting Day. Episode Seven, Monday to Wednesday, opens with the ready room and ends with the scrapyard. Episode Eight, Thursday to the fourteenth, has Visiting Day on the last Sunday of term, and ends with Getting there first. Each says how its scenes are dealt.');
rowSwap(DEPTH, 'Chapter 4, which becomes Episodes Seven and Eight', '| Chapter 4, which becomes Episodes Seven and Eight | One week | 5 | Duty Section | 7 |',
  '| Episode Seven | Monday to Wednesday of the last week | 5 | Duty Section | 3 |\n| Episode Eight | The rest of that week, to the fourteenth | 5 | Duty Section | 4 |');

// ================================================================ Scene 1 · The ready room
after(DEPTH, '(A crumb: the case. And if they ask anybody what Duty Section really means, it is Taka who tells them,',
  'The pegs go up after muster on Monday, where the order of the day is read out to every section at once. Section Nine is Duty Section, in Section Four\'s place, until further orders. The Duty Lance remains on the island, at five minutes for the Rock, whatever the count. Nobody on the parade ground says anything. Kage Ibuse looks at the sea.');
after(DEPTH, 'The pegs go up after muster on Monday, where the order of the day is read out to every section at once.',
  '(Why now. The Deputy Director gave Section Nine the brassard on Sunday night, because two of Section Four\'s machines are in Brack\'s shop with the plates off, and Hulda Brack will not let Four walk on them. The pegs are Captain Oshiro\'s doing. Her Lance may not go into the city, and the Duty Section goes nowhere else, so she has given it the next best thing she has: a place in the Lance\'s own room, among its maps and its drills, where whatever the Lance knows is within reach.)');
after(DEPTH, '(Why the Lance is still in its ready room. The order of the day keeps it on the island whatever the count,',
  '(The rest of the Lance, in their own room. *Silver Heron* is first into it every morning, and has been for as long as anybody can remember. If one of the six told him on Tuesday that he always is, he comes in second this week, a minute behind one of them, and says nothing about it; Kessel notices, and for once says nothing either. *Iron Plum* has never found a tea bowl that suits Kessel, though he has been trying for years, and he asks the six to choose one. *Gale* has a photographer from the papers in to take the six\'s names going up on the board, and poses beside it. Kage, carrying Section Four\'s lockers past the door, does not look, and then does. And *Thimble*, who has not said a word since Tuesday, leaves a signed cigarette card on the shelf above the peg of whoever answered his question on the net. If nobody answered it, he does not look at them.)');
after(DEPTH, '- **They ask the Lance for something.** Oshiro gives them what she can: the Lance\'s maps of the old town,',
  '- **They ask Oshiro what she wrote on Tuesday.** She shows them the page. If they played the things as they really are, it says that the things turn only on whoever strikes them, and under it, in another ink: *Asked to take this into the city. Refused.* She says nothing about that, and does not need to.', '  ');
after(DEPTH, '- **They ask Oshiro what she wrote on Tuesday.** She shows them the page.',
  '- **Nozomi was never turned in.** The provost\'s notice for her is on the Duty Section\'s board when they move in, with its small reward, and Hanae watches them read it. What serving it does is in the cells.', '  ');
swap(DEPTH, '- **Levers.** How to take over somebody else\'s bay. What to say to Kage.',
  'Whether to ask the Lance for anything. What to answer the Young One.',
  'Whether to ask the Lance for anything: its maps, its drill, Oshiro\'s notebook. A tea bowl for Kessel. What to answer the Young One. The notice on the board, if Nozomi was never taken.');
swap(DEPTH, '- **Landings.** *Section Four:* **allies**, or **rivals**. Allies, they hold the small square',
  '*His answer:* **asked which tea house**, or not.', '*His answer:* **asked which tea house**, or not. *Oshiro\'s notebook:* **read**, or not.');
rowSwap(DEPTH, 'The ready room', '*his answer:* **asked which tea house** | The small square; the tea house, on liberty; Book Two |',
  '*his answer:* **asked which tea house**; *Oshiro\'s notebook* | The small square; the tea house, on liberty; Bell Street, when the Lance walks; Book Two |');

// ================================================================ Scene 2 · The cells
after(DEPTH, 'A Duty Section may question detainees, in two places. The city\'s cells, under the Harbour Court,',
  '(Why now. The brassard came with the right to question, and this week the city\'s cells are fuller than they have been since last summer. Sergeant Banba asked to be the one who signs a Duty Section in, the first time, and nobody else wanted the job. He has followed one delivery slip since the morning of the lorry, and been told very politely how the island writes off its stores. He would like to hear what the island\'s own people ask, and of whom.)');
after(DEPTH, '- **One of the forty,** if Kiri\'s show was reported: a schoolteacher, who asks them, quite calmly,',
  '**At the custody desk.** Sergeant Banba signs them in, and reads them a Duty Section\'s rules below the Harbour Court from a card, slowly: they may ask, they may not promise, and what they are told is the court\'s before it is the island\'s. Then he asks for something in return, mildly, as he asks for everything. Whatever anybody down here knows about who paid for grey crates to move on the island\'s own slips, he would like to know too.');
after(DEPTH, '**At the custody desk.** Sergeant Banba signs them in, and reads them a Duty Section\'s rules',
  '(The price is real. Whistle Sanza\'s word is a quartermaster\'s runner, paid in cash, every month, for years, and the runner is Nobu\'s: the lorry, in Episode One, says why. Told to Banba, it takes the police one step up the paper, to the island\'s own stores. Kept from him, it stays the six\'s, and Nobu has a little longer. Neither is wrong. Banba never forgets who kept something from him, and never holds it against them either.)');
after(DEPTH, '(The price is real. Whistle Sanza\'s word is a quartermaster\'s runner, paid in cash,',
  'On the bench in the corridor Advocate Kagami is waiting to see a client, as he is most days now: Doctor Hirata, if she is held, or the schoolteacher, if Kiri\'s show was reported. He does not object to a Duty Section. He asks only to be in the room. If he is not asked, he stops the six on their way out, and asks them the question that nobody in this building has answered for him: under which section of the Statute is a prayer an alarm? He writes down whatever they say.');
swap(DEPTH, '- **Nozomi,** if she was turned in, waiting for her court martial. She will not talk to them about anything.',
  'waiting for her court martial.', 'waiting for her court martial, which is set for the week after the anniversary, before officers senior to her own (D181).');
after(DEPTH, '- **They offer Whistle Sanza his word to the magistrate.** He keeps his side.',
  '- **They tell Banba what Sanza said, or keep it.** Told, he writes it down, thanks them, and is one step warmer to the six from then on, and one step nearer the island\'s stores. Kept, he does not ask twice.', '  ');
swap(DEPTH, '- **Levers.** Whom to ask, and what to offer. A Duty Section can recommend a release,',
  'Whom to ask, and what to offer. A Duty Section can recommend a release, and the magistrate usually agrees. The visitors\' book. The notice on their board.',
  'The custody desk, Sergeant Banba\'s rules, and what he asks in return. Whom to ask, at which cell, and what to offer: Sanza\'s, Yuu\'s, Shinobu\'s, Hirata\'s, the doorman\'s and the teacher\'s, as the record fills them. Advocate Kagami on the bench in the corridor. A Duty Section can recommend a release, and the magistrate usually agrees. The provost\'s desk and its visitors\' book, and Nozomi\'s cell. The notice on their board.');
swap(DEPTH, '- **Landings.** For each: **released on their word**, or left. *What was learned:*',
  'or, if she was never taken, the notice **served**, **left**, or **taken down**.',
  'or, if she was never taken, the notice **served**, **left**, or **taken down**. *Banba:* **told** what Sanza said, or not.');
rowSwap(DEPTH, 'The cells', 'or the notice **served**, **left**, or **taken down** |', 'or the notice **served**, **left**, or **taken down**; *Banba:* **told**, or not |');

// ================================================================ Scene 3 · The second queue
after(DEPTH, 'All week Medical calls people back, a dozen at a time, for a second needle and a longer one.',
  '(Why now. Doctor Mordant has been allowed at last to say what his screen is for. Before he says it to anybody, he wants to know how many on the island carry what the six carry, so all week Medical calls back everybody whose first blood said yes. He will tell the six first, on Thursday, in his own room (What irregular means). Until then nobody in the queue is told anything.)');
swap(DEPTH, 'The six pass the queue, or are sent to carry its paperwork. They know some of the faces.',
  'Thunderclap Mitsu and Ren, of Section Eight, holding hands, and for once Mitsu says nothing at all.',
  'Thunderclap Mitsu and Ren, of Section Eight, holding hands, and for once Mitsu says nothing at all, except one thing: if one of the six caught Ren\'s digger on the quay at Sports Day, she tells the whole queue who it was, at the top of her voice.');

// ================================================================ Scene 4 · The discredited papers
after(DEPTH, 'A reference is left on their desk, in green ink. It leads to a forty-year-old paper in the archive,',
  '(Why now. On its nights on the island the hand has read the six\'s report, the fitter\'s two books, and this paper, and it has laid the three side by side. It leaves the reference on the Duty Section\'s desk because the six are the only people on the island who go where a reference leads. What it has begun to suspect of the fitter, it does not write down.)');
afterBlock(DEPTH, '(The green ink is the hand\'s, as it was at the Point. Whoever asked about the doctor\'s cuff on the first day knows', [
  '**How it runs: as research.** The fourteenth is coming, so the paper is run as GM Core\'s research, with these five places as its library. Each round is an afternoon, and each place gives only so much:',
  '- **The archive beside the registry,** where the paper is, filed as discredited. Anything taken out of it goes in Mr. Seki\'s book. If one of the six told him the truth in the second queue, he finds it for them himself, humming, and stamps the slip without looking up.',
  '- **The margins,** in the author\'s own hand, set against whatever the six carry from the old man\'s tea house.',
  '- **The instrument makers\' counter,** where Madam Plink remembers who borrowed a recorder forty years ago.',
  '- **A name looked up on the first day,** wherever it was looked up: a chemist, a congress and a disgrace, in 4882.',
  '- **The doctor,** if the quartermaster kept his promise: a slip a month, for crates that he never opened.',
  '',
  'What it gives, in order:',
  '1. **The method,** and its table against the strips: on every night that it found something, the count was nought. It is the crucial clue, so it comes at the first threshold, and the trail is never behind a roll.',
  '2. **The means to try it:** a pocket barometer and a crystal set, from the instrument makers, and how to read the animals, the glass and the radio together.',
  '3. **The author,** by any two of the roads.',
  '4. **The afternoon,** for whoever goes to the tea house to ask him about his own paper.',
  '',
  '(The research\'s checks, its caps and its thresholds are set at the mechanics pass. Anything the six say about the paper in the ready room reaches a corner table on the Slope by evening, and the old man learns that somebody is reading it at last. It makes him very happy.)',
]);
after(DEPTH, '- **They try the method at once.** It works, roughly, on the first night:',
  '- **They try it again in the last week.** Round Bell Street the dogs have left the streets, the glass falls, and a radio hisses in a shop where it is tuned to nothing. Getting there first says what that gives them.', '  ');
swap(DEPTH, '- **Levers.** Follow the green ink to the archive. Three roads to the author:',
  'Follow the green ink to the archive. Three roads to the author: a bill, a recorder, a name looked up on the first day. A fourth, if the quartermaster promised. Go and ask him.',
  'Follow the green ink to the archive beside the registry, and Mr. Seki\'s book. Three roads to the author: a bill, a recorder, a name looked up on the first day. A fourth, if the quartermaster promised. Try the method, now and in the last week. Go and ask him.');

// ================================================================ Scene 5 · The reopening rally
after(DEPTH, 'The mayor reopens the fish market with a ribbon, a band and a hired crowd. Cicada has booked the same square',
  '(Why now. The mayor promised the porters their market back, and with the date that is coming he wants it open, cheering and photographed before the fourteenth; if the market ran in the fortnight, he has brought the day forward over the porters\' heads. Kiri means to hold the memorial in front of the whole city, and the whole city will be at the fish market at noon on Tuesday, so she has booked the same square, to be seen there first. And half of O-Riku\'s regulars are in the hired crowd, because cheering on cue pays, under glamours bought cheap on the high street. A cheap glamour slips.)');
after(DEPTH, '**The square.** The fish market\'s forecourt, with bunting, a brass band and a ribbon.',
  '**The speech.** It is short, funny and on the wireless, and it ends with the question he has asked every day this week: the island has the finest machines in the world, and keeps them at home, and the city would like to know why. Three hundred hired voices cheer it. The six are standing behind him in the island\'s uniform, and every camera in the square turns round to look at them.');
after(DEPTH, '- **They ask who is paying for the stewards.** Mr. Ibuki tells them at once, proudly:',
  '- **A reporter asks the six why the Lance stays home.** The order not to speak to the papers still stands, and all they know is the island\'s answer, that the island comes first. Whatever they say is printed, and the island reads it.', '  ');
swap(DEPTH, '- **Levers.** A forged permit. A hired crowd. A glamour that slips.',
  'A tug captain who can be asked a straight question.', 'A tug captain who can be asked a straight question. The mayor\'s question, and every camera in the square.');
swap(DEPTH, '- **Landings.** *The square:* **cleared**, **shared**, or **spoiled for the mayor**.',
  '*The stewards:* whether anybody asked who is paying for them.',
  '*The stewards:* whether anybody asked who is paying for them. *The mayor\'s question:* what the six said to it, which is printed.');
rowSwap(DEPTH, 'The reopening rally', '*the book:* **opened**; *the stewards* |', '*the book:* **opened**; *the stewards*; *the mayor\'s question* |');

// ================================================================ Scene 6 · The scrapyard
after(DEPTH, 'Mr. Ibuki\'s third request. A breaker\'s yard on the mud flats is running unlicensed loader rigs,',
  '(Why now. The request is true: the rigs are unlicensed, and the yard sells arms. Mr. Ibuki brings it with a bow, as he brought the first two, and does not wonder why a gentleman from the steelworks mentioned the yard to him over lunch. Mr. Pell has written to Big Sister Shimazu for four loader rigs and their drivers, for one night next week, with no questions and very good money, and, as everything from Mr. Pell comes, the letter came with a gift: a drum of good oil for her rigs. She has not answered it. A raid sells her rigs as scrap to an agent, and Mr. Pell has them anyway.)');
swap(DEPTH, '**Three ways it goes.** A **raid** done to the letter takes the yard, the stock and the customers\' book,',
  'Hulda Brack will say it, if she is asked.',
  'Hulda Brack will say it, if she is asked. And then Shimazu shows them a letter that she has not answered, with a drum of oil beside it: four rigs and their drivers wanted for one night next week, signed for a steelworks by a Mr. Pell.');
swap(DEPTH, '- **They lose the fight.** They are put in the mud, and sent the bill, which Vetch pays and does not forget.',
  'to come back when they can drive.',
  'to come back when they can drive. Then she answers Mr. Pell\'s letter, and takes his money, and on the fourteenth the rigs at the warehouse are hers, with the Sisters in them (Bell Street).');
after(DEPTH, '- **They show Pip the weapon.** Pip goes very still, and then asks to hold it,',
  '- **Pip is a friend.** Pip is at the landward gate before them, having come alone the night before to see what very small weapons were for sale on the mud flats, and been chased off by the magnet before seeing any.', '  ');
swap(DEPTH, '- **Levers.** Four rigs, a magnet, and mud. What to do about a woman who is right to be angry.',
  'Four rigs, a magnet, and mud. What to do about a woman who is right to be angry. Three weapons. Whether to check a signature. A rig on the flats lane, and a lieutenant at the end of it.',
  'The landward gate, and who is brought to it. The wreck field, where four rigs come out to meet them. The gantry and its magnet. The mud, and the tide. Shimazu\'s shop among the wrecks, its shelves and its customers\' book. A rig on the flats lane, and a lieutenant at the end of it. What to do about a woman who is right to be angry, and a letter she has not answered. Three weapons. Whether to check a signature.');
swap(DEPTH, '- **Landings.** *The yard:* **broken**, or **third**. *The weapons:* **one kept**,',
  '*The yard:* **broken**, or **third**.', '*The yard:* **broken**, **third**, or **untouched**, if they lost.');
swap(DEPTH, '*The weapons:* **one kept**, and whether Pip was shown it. *The fitter:* **checked**, or trusted.',
  '*The garrison:* **asked** at the head of the lane, **crossed without leave**, or the rig **let go**.',
  '*The garrison:* **asked** at the head of the lane, **crossed without leave**, or the rig **let go**. *The hire:* **refused**, on the third answer, and the six have seen the letter; **taken**, if they lost and the yard stands; or **sold with the yard**, if it was broken. Each decides whose rigs are at the warehouse on the fourteenth (Bell Street).');
rowSwap(DEPTH, 'The scrapyard', '*The yard:* **broken**, or **third**;', '*The yard:* **broken**, **third**, or **untouched**;');
rowSwap(DEPTH, 'The scrapyard', '*the garrison:* **asked**, **crossed without leave**, or **let go** |',
  '*the garrison:* **asked**, **crossed without leave**, or **let go**; *the hire:* **refused**, **taken**, or **sold with the yard** |');
// Bell Street: the road of a table that lost at the scrapyard
swap(DEPTH, '(Whose rigs they are. If the scrapyard was raided, the four old diggers it lost were sold to an agent as scrap,',
  'and she told them which night a cart delivers, which is not this one.)',
  'and she told them which night a cart delivers, which is not this one. If the six lost at the scrapyard, she took Mr. Pell\'s money, and the rigs are her own, with the Sisters in them: they know the six\'s machines already, and they want nobody dead.)');

// ================================================================ the cut: Chapter 4 into Episodes Seven and Eight
const E7 = md([
  '## Episode Seven · Duty Section', '',
  '*Monday to Wednesday of the last week · level 5 · six scenes*', '',
  'The brassard is theirs, and for three days the bell is Section Nine\'s to answer. The job comes with things that nobody on the island has handed them before: a bay that somebody else wanted, pegs in the Duty Lance\'s own ready room, the right to question whoever is in a cell, and a mayor who asks for them by name. And everybody in the city is getting ready for the same evening, each in their own way.', '',
  '**The episode\'s question:** who is getting ready for the fourteenth?', '',
  '(The answer, for you. Everybody, and no two of them are planning the same evening. The mayor hires a crowd to cheer and stewards to keep order, and a steelworks pays for both. Kiri books his square with a forged permit, to be seen. Mr. Pell wants four loader rigs for one night. Inspector Sumida plans a cordon. And forty years ago an old man worked out how to tell where the things will come, and the paper that says so is in the island\'s own archive, filed as discredited. A Duty Section is the one office in Kurose that goes everywhere, so only the six can see all of it.)', '',
  '**How to run it.** The order of the day is read at muster on Monday morning, and the ready room follows it. The second queue runs all week, and is met on whichever morning the six pass Medical. The cells fall on any day the six go down to them, ten minutes a cell. The discredited papers start whenever they read the green ink, and run across the days as research. The reopening rally is at noon on Tuesday, on the mayor\'s date. The scrapyard is the city\'s third request, and its raid on Wednesday evening ends the episode. Every evening ends with liberty.', '']);
const E8 = md([
  '## Episode Eight · Next of Kin', '',
  '*Thursday to the fourteenth · level 5*', '',
  'The doctor says at last what his screen is for, and the six learn what their blood has in common with a cook\'s. A man with a hook keeps a calendar with Bell Street written on it. On the last Sunday of term the families come across the causeway, and that evening six machines under a tarpaulin wake for the six who carry the marker. Then it is the fourteenth, and they must be in Bell Street before anybody else.', '',
  '**The episode\'s question:** whose are we?', '',
  '(The answer, for you. Their families\', who come on Sunday and are not told what their children do. The island\'s, which sorts its people by their blood and tells them a little of why. And, in the blood, the makers\': about one in five of the recruits born round this bay carry the marker that six living machines answer, so the six are not chosen, only first. On the fourteenth, in Bell Street, they decide whose orders they keep.)', '',
  '**How to run it.** What irregular means is the doctor\'s talk on Thursday, with the six first. The booking office comes whenever its trail leads there: the bounty traced, the boy\'s brush, or the calendar\'s own. Visiting Day is the last Sunday of term, and the tarp is that evening, once the families have gone home. Getting there first is the fourteenth, the Monday after, and ends the episode, and Bell Street is that night. Every evening until then ends with liberty.', '']);
const ORDER = [
  // [old heading, new heading, old id, new id]
  ['The ready room', 'Scene 1 · The ready room', 'B1.C4/the-ready-room', 'B1.C4.E7.S1'],
  ['The cells', 'Scene 2 · The cells', 'B1.C4/the-cells', 'B1.C4.E7.S2'],
  ['The second queue', 'Scene 3 · The second queue', 'B1.C4/the-second-queue', 'B1.C4.E7.S3'],
  ['The discredited papers', 'Scene 4 · The discredited papers', 'B1.C4/the-discredited-papers', 'B1.C4.E7.S4'],
  ['The reopening rally', 'Scene 5 · The reopening rally', 'B1.C4/the-reopening-rally', 'B1.C4.E7.S5'],
  ['The scrapyard', 'Scene 6 · The scrapyard', 'B1.C4/the-scrapyard', 'B1.C4.E7.S6'],
  ['What irregular means', 'Scene 1 · What irregular means', 'B1.C4/what-irregular-means', 'B1.C4.E8.S1'],
  ['The booking office', 'Scene 2 · The booking office', 'B1.C4/the-booking-office', 'B1.C4.E8.S2'],
  ['Visiting Day', 'Scene 3 · Visiting Day', 'B1.C4/visiting-day', 'B1.C4.E8.S3'],
  ['The tarp', 'Scene 4 · The tarp', 'B1.C4/the-tarp', 'B1.C4.E8.S4'],
  // Scene 5 is the Soldier's word, written in step 7 (D193)
  ['Getting there first', 'Scene 6 · Getting there first', 'B1.C4/getting-there-first', 'B1.C4.E8.S6'],
];
if (!problems.length) {
  const t = get(DEPTH);
  const a = t.indexOf('\n### The ready room\n');
  const b = t.indexOf('\n## Bell Street\n');
  if (a < 0 || b < 0 || b < a) problems.push('Chapter 4: its deck was not found');
  else {
    const region = t.slice(a + 1, b + 1); // from "### The ready room" to just before "## Bell Street"
    const parts = region.split(/^(?=### )/m);
    const byTitle = new Map(parts.map((p) => [p.split('\n')[0].replace(/^### /, ''), p.slice(p.indexOf('\n') + 1)]));
    const want = ORDER.map((o) => o[0]);
    if (byTitle.size !== want.length || want.some((w) => !byTitle.has(w))) problems.push(`Chapter 4's deck is not the eleven expected: ${[...byTitle.keys()].join(' | ')}`);
    else {
      const body = (o) => `### ${o[1]}\n${byTitle.get(o[0])}`;
      const e7 = ORDER.slice(0, 6).map(body).join('');
      const e8 = ORDER.slice(6).map(body).join('');
      files.set(DEPTH, `${t.slice(0, a + 1)}${E7}\n${e7}${E8}\n${e8}${t.slice(b + 1)}`);
    }
  }
}

// ================================================================ the ledger
const RENAME = ORDER.map((o) => [o[2], o[3]]);
const renameIn = (text) => RENAME.reduce((s, [from, to]) => s.replace(new RegExp(`${from.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(?![a-z0-9-])`, 'g'), to), text);
const LEDGER = fs.readdirSync(`${ROOT}ledger`).filter((f) => f.endsWith('.md')).map((f) => `${ROOT}ledger/${f}`);
for (const f of [...LEDGER, `${ROOT}ART.md`]) {
  if (f.endsWith('plan.md')) continue;
  const t = get(f);
  const r = renameIn(t);
  if (r !== t) files.set(f, r);
}
// the plan: Chapter 4's records, renamed, retitled and put in the episodes' order, with the two episodes' records
{
  const PLAN = `${ROOT}ledger/plan.md`;
  const t = get(PLAN);
  const a = t.indexOf('\n## B1.C4 · Chapter 4 · Irregular\n');
  const b = t.indexOf('\n## B1.C4/bell-street · ');
  if (a < 0 || b < 0 || b < a) problems.push('plan.md: Chapter 4 not found');
  else {
    const block = t.slice(a + 1, b + 1);
    const recs = block.split(/^(?=## )/m);
    const byId = new Map(recs.map((r) => [r.split(' · ')[0].replace(/^## /, ''), r]));
    if (byId.size !== 13) problems.push(`plan.md: Chapter 4 has ${byId.size} records before Bell Street, not 13`);
    const fields = (id) => { const r = byId.get(id); if (!r) { problems.push(`plan.md: no record ${id}`); return ''; } return r.slice(r.indexOf('\n') + 1).replace(/\n+$/, ''); };
    const out = [(byId.get('B1.C4') || '').replace(/\n+$/, ''), (byId.get('B1.C4/the-world-answers') || '').replace(/\n+$/, ''), '## B1.C4.E7 · Episode Seven · Duty Section\nkind: episode'];
    for (const o of ORDER) {
      if (o[3] === 'B1.C4.E8.S1') out.push('## B1.C4.E8 · Episode Eight · Next of Kin\nkind: episode');
      out.push(`## ${o[3]} · ${o[1]}\n${fields(o[2])}`);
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
  for (const id of ['silver-heron', 'iron-plum', 'gale', 'thimble', 'kage', 'kessel', 'oshiro', 'hanae']) add(id, 'B1.C4.E7.S1');
  for (const id of ['banba', 'kagami', 'nobu']) add(id, 'B1.C4.E7.S2');
  for (const id of ['mitsu', 'ren', 'shucks']) add(id, 'B1.C4.E7.S3');
  for (const id of ['seki', 'rand']) add(id, 'B1.C4.E7.S4');
  for (const id of ['mayor', 'kiri', 'riku']) add(id, 'B1.C4.E7.S5');
  for (const id of ['pell', 'ibuki', 'pip', 'shimazu']) add(id, 'B1.C4.E7.S6');
  files.set(CARDS, t);
}
// voices: the landlord's letter and stewards, and Kiri's lanterns, are seen in Episode Seven
{
  const V = `${ROOT}ledger/voices.md`;
  const vfield = (id, name, from, to) => {
    const t = get(V);
    const re = new RegExp(`(\\n## ${id} · [^\\n]*\\n(?:[a-z-]+: [^\\n]*\\n)*?${name}: )([^\\n]*)\\n`);
    const m = re.exec(t);
    if (!m || m[2].split(from).length !== 2) { problems.push(`voices: ${id} ${name}: "${from.slice(0, 50)}" not found once`); return; }
    files.set(V, t.replace(re, (all, head, was) => `${head}${was.replace(from, to)}\n`));
  };
  vfield('V-landlord', 'see', 'and two policemen at a gate.', 'two policemen at a gate, and a letter on a scrapyard\'s shelf with a drum of oil beside it.');
  vfield('V-landlord', 'at', 'B1.C4/the-world-answers, B1.C4.E8.S6, B1.C4/bell-street', 'B1.C4/the-world-answers, B1.C4.E7.S5, B1.C4.E7.S6, B1.C4.E8.S6, B1.C4/bell-street');
  vfield('V-kiri', 'see', 'the programme, and Bell Street.', 'the programme, her lanterns in the mayor\'s square, and Bell Street.');
  vfield('V-kiri', 'at', 'B1/a-back-street-show, B1.C4/bell-street', 'B1/a-back-street-show, B1.C4.E7.S5, B1.C4/bell-street');
}

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-c144-step6.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
