// Round 1b of the critique loop (28 November 2026; C156): her ideas, carried where they belong, from
// reviews/improve/round-1/SYNTHESIS.md, each answered where it stands, with its ripples.
//  A-21, B-18, C-8  what a beaten Child leaves (her idea of 28 November): First Contact's jar, the Point's Sprats and
//                   jars, the Works Yard's crust; "slick" keeps one meaning (a beaten Child's), and the Sap on the
//                   water is "a sheen".
//  A-3              her city that crushes the smallest monster, at the top of the storm drain's ladder.
//  A-22             the titles' choir under the Apron's chant.
//  A-27             Wren starts friendly, as she gave her to us.
//  B-7, D-4         the lies on the form read back in the morning queue and paid at Visiting Day; Visiting Day gives
//                   only the Saucer Family recruit the great-grandmother nobody talks about (D75).
//  B-19             the clean crates' chemicals, with a batch mark that turns up again in the Counting House.
//  B-13             Manako's drive, seen at his own table.
//  C-7, B-20        the Dawnflower did ring (Kiri's show); Sister Marit gives only the hill's saying.
//  B-2              the Deputy Director's second reason: the city is too big to know where to be.
//  E-25, E-21       the first people leaving; a first trace of the keeper, at the Works Yard.
//  C-10, E-16       the donors' demand: Abadar's banker in the delegation, then Rupiah's problem in Books Two and Three.
//  E-2, E-4, E-5    the front page: plan far ahead; what each colour means; the Young One and Pip.
//  A-4, A-6         the backgrounds' payoffs in As Discussed, the Train Back and Intake Medicals (SEALED: a note);
//                   hope and fear at each level mark of Book One.
//  E-15, E-22       Founding Day's thanks by the record; Saelith at the door.
//  D-17, D-6, D-12, D-20   her Baldwin in the okina mask at the warehouse; four plans the planning evening missed;
//                   the Anchor, Hori and the Soldier in Bell Street; the Proof's reason to test a petal.
// Kept for later marks each idea carried.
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
function rowSwap(file, first, from, to) {
  const t = get(file);
  const rows = t.split('\n').filter((l) => l.startsWith(`| ${first} |`) && l.includes(from));
  if (rows.length !== 1) { problems.push(`row "${first}" with "${from.slice(0, 40)}" found ${rows.length} times`); return; }
  files.set(file, t.replace(rows[0], rows[0].replace(from, to)));
}
const DEPTH = `${ROOT}DEPTH.md`;

// ================================================================ A-21, B-18, C-8 · what a beaten Child leaves
swap(DEPTH, '- *A jar of the slick,* if anybody scoops some up before it runs.',
  'It is a mystery in a jar, and the jar is the only proof that the slick was ever there.',
  'It is a mystery in a jar, and the jar is the only proof that the slick was ever there. (What it was, for you. A beaten Child leaves no body. The slick is the thing in the sky\'s own tiny machines, gone quiet and going home to it, every drop the same way, and no lid can hold them. Nothing on the island can keep one yet. In Book Two, keeping one becomes a job.)');
swap(DEPTH, '- **Kept back.** A Sprat: nobody catches one, or keeps a piece of one, because the table learns what they are at',
  'nobody catches one, or keeps a piece of one, because the table learns what they are at the fish market (S-unrung).',
  'nobody catches one, or keeps a piece of one, because a beaten Child leaves no body: whatever is struck comes apart into the slick, and every drop runs back the same way (Kept for later: What a beaten Child leaves). What they are, the table learns at the fish market (S-unrung).');
after(DEPTH, '- **They signal to the Sprats.** Each turns to look at whoever is signalling, for a breath.',
  '- **They try to bottle one.** Whatever is grabbed turns on whoever grabbed it, like anything struck. Whatever is caught comes apart as it is lifted, and the slick runs out of the jar and away across the mud, every drop the same way, though the lid is on.', '  ');
after(DEPTH, '(Whose order it is. The order the six were given for this tide is the green ink\'s',
  '(What the jars hold. Everybody this fortnight wants a piece of one: Medical\'s green ink, the Day Board\'s client, the Bookkeeper\'s bounty, Lucky Drago\'s bet. What anybody can bottle is the grey from where a thing formed, the Sap in the mud, or the mud where one drained away. Never the thing itself.)');
swap(DEPTH, '**What can be found, given or taken.** *The hamper,* and *a letter each,* from W. Croglang.',
  '*What the things leave,* a crust of grey on the crane track, which the Day Board\'s bounty still pays for, the island\'s laboratory wants, and the police would like to see.',
  '*What the things leave:* nothing of themselves. Each one, beaten or gone, comes apart into the slick, which runs one way, into the canal and away. What is left on the crane track is only a crust of the grey it was made from, which the Day Board\'s bounty still pays for, the island\'s laboratory wants and is disappointed in, and the police would like to see.');
// "slick" keeps one meaning: the Sap on the water is a sheen
swap(DEPTH, 'Under the old growth they find a violet stencil. In the rocks, a split crate.',
  'On the water, a slick that the gulls will not land on.', 'On the water, a grey sheen that the gulls will not land on.');
swap(DEPTH, '(What they have found, in order. The stencil is Cicada\'s.', 'The slick is that Sap,', 'The sheen is that Sap,');
swap(DEPTH, 'This is the water where three things stood up. Three crates lie in the mud:',
  'the slick round them is the Sap that leaked', 'the sheen round them is the Sap that leaked');
swap(DEPTH, 'This is the water where three things stood up. Three crates lie in the mud:',
  'Round them is a slick that the gulls still will not land on.', 'Round them is a sheen that the gulls still will not land on.');
swap(DEPTH, 'where the slick ends.)', 'where the slick ends.)', 'where the sheen ends.)');

// ================================================================ A-3 · the city that crushes the smallest monster
after(DEPTH, 'And the machinery wakes a nest of giant centipedes, between the two groups.',
  '(And at the top of the ladder, when it is over. The three-bell night has come to see what the noise was: the ward patrol with its pick handles, a constable with a lamp and a whistle from the outfall road, and the procession from the hill with its hand bells, all for one noise in a drain, and six recruits in waders who have already dealt with it. Everybody is very serious about it. Play it straight. It is the city that crushes the smallest monster, in small, and whoever calms the patrol and talks to the constable is the police\'s first sight of the six.)');

// ================================================================ A-22 · the choir under the chant
swap(DEPTH, 'Somebody at the front shouts it: *Heroes!* The line takes it up, and',
  'it becomes a chant.', 'it becomes a chant. Under it, for the first time, the choir from the opening titles plays alone, and nobody on the quay can hear it but your table.');

// ================================================================ A-27 · Wren starts friendly
swap(DEPTH, '**Person · Wren.** The comms officer, the voice in the six\'s ear,',
  'Starts indifferent.', 'Starts friendly: she is a good person and a helpful one, and starts with a good attitude towards the six.');

// ================================================================ B-7, D-4 · the lies on the form, and the grandmother
after(DEPTH, '- **They refuse the needle,** today or again. The doctor writes *deferred*,',
  '- **A recruit wrote something untrue on their Intake form.** As they reach the door, the doctor reads that line back to them from the form, and writes something beside it. Nothing comes of it yet. The player now knows that the island keeps its paper.', '  ');
swap(DEPTH, 'The first is small. Since this week each of the six who carries the marker knows that it is in their blood, and',
  'What they are told is theirs to decide. What every one of them notices is the same. Somewhere up their mother\'s side there is a grandmother, or a great-grandmother, whom the family does not talk about, and the conversation moves on a little too smoothly.',
  'What they are told is theirs to decide: the player says what comes back. For a Saucer Family recruit it is always the same thing. Somewhere up their mother\'s side there is a great-grandmother whom the family does not talk about, and the conversation moves on a little too smoothly.');
swap(DEPTH, '- **A made recruit\'s maker comes,** or whoever stands for family.',
  'and the made recruit is the only one of the six with nothing smooth to notice.)',
  'and there is nothing about a mother to ask at home.');
after(DEPTH, '- **A made recruit\'s maker comes,** or whoever stands for family.',
  '- **A recruit lied on their Intake form.** Their family at the tea tent does not match it, and Vetch is standing next to them with the section\'s files under his arm. What the recruit says is theirs. What Vetch writes down is the island\'s, and it is paid later.)', '  ');
swap(DEPTH, '- **Landings.** *The visitors,* by name. *The question:* **asked at home**, and what came back.',
  '*The question:* **asked at home**, and what came back.',
  '*The question:* **asked at home**, and what came back. *The form:* whose lie met their family, and what Vetch wrote down.');
rowSwap(DEPTH, 'Visiting Day', '*the question:* **asked at home**;', '*the question:* **asked at home**; *the form*;');
rowSwap(DEPTH, 'Intake Medicals', '*who lied on the form*', '*who lied on the form*, read back in the morning queue and met at Visiting Day');

// ================================================================ B-19 · the clean crates
swap(DEPTH, '**What can be found, given or taken.** *The two clean crates,* which are only chemicals,',
  '*The two clean crates,* which are only chemicals, and go to the stores on a slip.',
  '*The two clean crates,* which are only chemicals: drums of a solvent in a chemist\'s own careful packing, each with a batch mark brushed on the lid, three numbers and four short slanting strokes like rain. No supplier on the island uses it. They go to the stores on a slip, and the same mark turns up again under the press in the Counting House\'s cellar. It points at nobody yet.');
swap(DEPTH, '(What is in the building. The Tally Men forge Cicada\'s permits,',
  'Beside the press is a shelf of inks and a tray of powders that no printer in Kurose sells,',
  'Beside the press is a shelf of inks and a tray of powders that no printer in Kurose sells, and a drum under it with a batch mark like four strokes of rain, which the six may have seen before, on the shoal at the Point,');

// ================================================================ B-13 · Manako's drive, at his own table
swap(DEPTH, 'He asked how it went, so somebody goes to tell him. There is warmth, and tea, and fresh flowers on the shrine.',
  'There is warmth, and tea, and fresh flowers on the shrine.',
  'There is warmth, and tea, and fresh flowers on the shrine. His corner table is covered with a week of figures in his own hand, the third day\'s times and tides, and he clears them away courteously as they sit.');

// ================================================================ C-7, B-20 · the Dawnflower did ring, and the hill's saying
after(DEPTH, '- **They argue, and win the room.** Some of the forty go home doubting.',
  '- **They say the Dawnflower rang.** Kiri knows, and has her answer ready: the one god who rang said that somebody could still be saved, recruit, and saved from whom? It half wins the room. The other half is Doctor Hirata\'s three times, if the six have them: last spring that bell rang at nineteen forty-one, a minute before the shot. Whoever sets that beside Kiri\'s argument has the rest.', '  ');
swap(DEPTH, '(What the one bell means, and how they can learn it.',
  'Sister Marit will tell anyone who asks that Sarenrae\'s bell asks for calm, when someone can still be saved;',
  'Sister Marit will tell anyone who asks the hill\'s own saying: that Sarenrae\'s bell rings when someone can still be saved, and has never once said who;');
swap(DEPTH, '- **Sister Marit.** *Our bell rang at the market too, and nobody counted it.',
  'Whoever asks her what the Dawnflower rings for is told plainly.',
  'Whoever asks her what the Dawnflower rings for is told the hill\'s saying, plainly: when someone can still be saved.');

// ================================================================ B-2 · the Deputy Director's second reason
swap(DEPTH, 'In public the Lance stays home because the island comes first. The true reason is what lies under the Rock',
  'onto his own range beach without a minute\'s warning.',
  'onto his own range beach without a minute\'s warning. And the city is too big to know where to be: a call can come from any street, and the Lance cannot stand in all of them.');

// ================================================================ E-25, E-21 · the city thins; the keeper glimpsed
swap(DEPTH, '**How to run it.** What irregular means is the doctor\'s talk on Thursday, with the six first.',
  'Every evening until then ends with liberty.',
  'Every evening until then ends with liberty, and on liberty this week the city has one new rumour, which is true: the ferry office has sold more one-way tickets this month than in all of last year.');
swap(DEPTH, '(Who else comes. Mr. Kudo, with Shinobu if she is free,',
  'And nobody at all for Taka,',
  'Mr. Seki\'s wife, who has come across to say goodbye before she takes the children to her sister\'s in the hills; he is staying, because somebody has to keep the registry. And nobody at all for Taka,');
after(DEPTH, 'The sign over the gate reads CROGLANG WORKS · CLEAN STEEL.',
  '(Something to notice at the gate, and it takes a second look. As the six come in, a gentleman with perfect manners and a small case of pearls is being shown out to a motor car, and he does not hurry, though there are monsters in the yard. Write down who noticed him. Nobody explains him, and nobody will for three Books: he is the pearl merchant, the keeper of the stone, calling on the firm as his house has called on its owner for a long time (Part One).)');
swap(DEPTH, '- **The keeper of the stone** has one scene. It leaves no trace in Kurose before then, and has no plan of its own.',
  'It leaves no trace in Kurose before then, and has no plan of its own.',
  'Its one trace in Kurose before then is a pearl merchant at the Works Yard\'s gate, in Book One, and it has no plan of its own yet.');

// ================================================================ C-10, E-16 · the donors' demand
swap(DEPTH, '**The delegation.** A quarter of an hour in the officers\' mess, with tea that nobody drinks.',
  'The others want to know whether the recruits sleep well.',
  'The others want to know whether the recruits sleep well. The seven come from the powers whose crests hang in the drill hall, and the one who asks the exact questions is Abadar\'s banker: the church that banks the island at a price, that whatever is judged safe must be studied, and the knowledge released (Part One, section 4). At the end the banker asks to be shown what the island keeps, a Frame up close and the far hangar, is told no, courteously, and writes that down too.');
swap(DEPTH, '(Where it bends for the six you have. A Temple-Hill Child answers the exact questions about the bells better than',
  'and hears everything they say to each other on the way out.)',
  'and hears everything they say to each other on the way out: *They will not show us,* says the banker, and another answers, *Then next year we shall not pay to be shown nothing.*)');
swap(DEPTH, '"finally the funding of the Directorate is slipping and donators are asking to see alien technology in order to',
  'and so why the great shot is possible at all.',
  'and so why the great shot is possible at all. It is Rupiah\'s problem: the administrator who needs the island paid for next year is the one who must answer the demand, and each risk the island takes to answer it is his to ask of the six. The account they gave the delegation sets how he asks, and whether they kept his secret at the Blue Pigeon sets whether he trusts them. Its first face is Abadar\'s banker, in the delegation.');
after(DEPTH, '- **The landlord\'s broom.** Count the six targets.',
  '- **The donors\' demand.** The delegation\'s question grows into a demand to be shown what the makers left: Rupiah\'s to answer, and his to ask of the six (`Kept for later`: The donors want to see alien technology).', '  ');

// ================================================================ E-2, E-4, E-5 · the front page
swap(DEPTH, '**Where it stands.** Book One is written to be run: scenes in order, a card on each, and a record of every choice.',
  'and each is written in depth when your table is a few weeks away from it, never sooner.',
  'and each is written in depth as your table approaches it, with several weeks in hand (D95); its arcs are planned as far ahead as is useful.');
swap(DEPTH, '**How to mark it up.** Read it in the reader, and mark any passage green, yellow or red,',
  'mark any passage green, yellow or red, with a note if you like;',
  'mark any passage green, yellow or red, with a note if you like: green for plot you like and want more of, yellow for something to come back to and discuss, and red for a problem;');
after(DEPTH, '- **Taka.** The friend a year ahead, who tells the six what nobody official will.',
  '- **The Young One,** Lance Six. The best young pilot on the island, who has seen the sky and works against the six from inside. Book Three.', '  ');
after(DEPTH, '- **The Young One,** Lance Six. The best young pilot on the island, who has seen the sky',
  '- **Pip.** A furious young mitflit of the hills, the smallest person in the campaign, who opens the way out in Book Four.', '  ');

// ================================================================ A-4 · the backgrounds' payoffs
after(DEPTH, '- **The requisition came back.** If they filed it, the vial is on his desk, in its case,',
  '(Where it bends for the six you have. A Hiring-Hall Runner knows who wrote the hall\'s notice, and what it means when the hall names a section: the companies will ask for them by name now, or never.)');
swap(DEPTH, '(Where it bends for the six you have. A hidden recruit\'s glamour itches on the causeway',
  '(Where it bends for the six you have.',
  '(Where it bends for the six you have. A Tram Family recruit knows the late train\'s timetable and its guards, and which carriage the island\'s officers ride in, and so where to sit to be seen, or not.');
after(DEPTH, '- **The six press him together, or a recruit tries to trick or threaten an answer out of him.**',
  '(Where it bends for the six you have. A Night-Ward Orderly knows the drill of a medical queue from the inside, finds the doctor\'s desk without being shown, and is the one he talks to as one of the trade.)');

// ================================================================ A-6 · hope and fear at each level mark
after(DEPTH, '**The six reach level 2.**',
  '(Hope and fear. Ask each player again what their recruit hopes for here, and what they are afraid of, as the Induction promised. Then look for one place in Episode Two to put each in front of them: First Contact\'s three roads, and the cheering on the Apron, are the natural ones.)');
after(DEPTH, '**The six reach level 3.**', '(Hope and fear, again. Ask each player once more, and write down what has changed since the Induction.)');
after(DEPTH, '**The six reach level 4.**', '(Hope and fear, again: ask each player, as the Induction promised.)');
after(DEPTH, '**The six reach level 5.**', '(Hope and fear, again: ask each player, as the Induction promised.)');
after(DEPTH, '**The six reach level 6.**', '(Hope and fear, again: ask each player, as the Induction promised, and keep the answers for Book Two.)');

// ================================================================ E-15, E-22
swap(DEPTH, 'The benefactors\' delegation is chaired this year by a charming industrialist, Mr. Croglang,',
  'who thanks the six warmly for a ferry and a steel yard.',
  'who thanks the six warmly, by name, for whatever the record of Book One says they saved. If they saved nothing, he thanks them all the same, warmly and in detail, as a man who has read everything about them, which is worse.');
swap(DEPTH, 'And when a ship with its crew, its Memory and its eyes opens gently what has been held, everyone comes home.',
  'whose names have been read aloud every summer for two hundred years.',
  'whose names have been read aloud every summer for two hundred years: at the door an elf widow from the Slope is still waiting, and the name she has read aloud every evening walks out to her.');

// ================================================================ D-17 · her Baldwin, masked, at the warehouse
swap(DEPTH, '- **The warehouse.** If nobody went, it is empty by morning.',
  'with Mr. Pell watching from a motor car with the hood up.',
  'with Mr. Pell watching from a motor car with the hood up. Beside him in the back is a man in a smiling okina mask, who never speaks: the landlord, seen once by whoever holds the doors, and gone by the time they hold.');
swap(DEPTH, 'okina mask. In Book One his criminal mode is only the landlord, who never speaks: Mr. Pell speaks for him.',
  'In Book One his criminal mode is only the landlord, who never speaks: Mr. Pell speaks for him.',
  'In Book One his criminal mode is only the landlord, who never speaks: Mr. Pell speaks for him, and he is seen once, masked, in the back of Mr. Pell\'s motor car at the warehouse on the night of Bell Street.');

// ================================================================ D-6 · four plans the planning evening missed
swap(DEPTH, '- **They warn the old man.** He thanks them, and says that it is a memorial, and that it will not be cancelled,',
  'Why he hopes it is in Bell Street, beside the lamp oil.)', 'Why he hopes it is in Bell Street, beside the lamp oil.');
after(DEPTH, '- **They warn the old man.** He thanks them, and says that it is a memorial, and that it will not be cancelled,',
  '- **They ask Lieutenant Arima\'s leave beforehand.** Asking leave is what wins him. If the garrison is friendly, he gives it for that street and that hour, and writes *exercise* in his notebook before anything has happened, so the mile is not among the charges at the hearing. If it is not, he refuses, correctly, and is at the depot on the night all the same.', '  ');
after(DEPTH, '- **They ask Lieutenant Arima\'s leave beforehand.**',
  '- **They go to the Day Board first.** Knowing who pays the stewards, they can tell the companies what they are being paid for. Auntie Chalk listens, the Day Board\'s standing rises a step, and on the night one company fewer is in the side streets.', '  ');
after(DEPTH, '- **They go to the Day Board first.**',
  '- **They try to stop the grey.** They can ask Kiri to fill the lanterns with plain oil. She refuses: the memorial is the circle\'s, and the circle lights for Aoi as it always has. Oil taken is oil replaced, and the night comes all the same.', '  ');
after(DEPTH, '- **They try to stop the grey.**',
  '- **They want the living machines.** The doctor keeps the far hangar\'s key, and his leave was to show the machines, not to walk them. Nobody walks one before Book Two.)', '  ');
swap(DEPTH, 'There is a hearing first, because the six walked machines out of the gate against their officer\'s refusal, and',
  'outside the mile, and because,', 'outside the mile (unless Arima gave his leave beforehand), and because,');

// ================================================================ D-12 · the Anchor, Hori and the Soldier
swap(DEPTH, '- **The Slope,** in the street itself: sixty people on their knees, Kiri among the children,',
  'and when it goes wrong the Anchor goes for Hori.',
  'and when it goes wrong the Anchor goes for Hori: not to kill him, because he is not a killer, but to take him off the street to answer for that night. Only the one word he will take from the six stops him, if they gave the boy back.');
swap(DEPTH, 'If somebody fires, it is a fight in a narrow street with a tram in it and sixty people underfoot.',
  'The Soldier\'s squad comes out of the alleys and fires on the things beside the six, because his count is nought and he means to keep it. Hori walks into the street to pull people out.',
  'The Soldier\'s squad comes out of the alleys with staves and nets, as always, and nothing that fires, because his count is nought and he means to keep it. Hori walks into the street to pull people out, and the Soldier pulls them out beside him: the two men who stood in this street a year ago, side by side, without a word.');
swap(DEPTH, 'It has rung on the hill at every violent misunderstanding in this city for a hundred and twenty-four years, and',
  'hears it stop, with nobody dead.',
  'hears it stop, with nobody dead. And at the far end of the street the Soldier walks to where Hori is standing, and stands beside him, and neither of them says anything.');

// ================================================================ D-20 · the Proof's reason to test a petal
after(DEPTH, '- **The four argue about the petal.** Let them.',
  '- **They want a reason.** Offer one, and never impose it: test one petal on something small, before staking a city on a flower nobody has ever used. Then the evening proves two things, the flower and the taken.', '  ');

// ================================================================ Kept for later: what was carried
swap(DEPTH, '**What a beaten Child leaves** (28 November). For the Children everywhere, and for a job at the six\'s own scale in',
  'The ledger holds it: C154.',
  'The ledger holds it: C154. Its first sights in Book One: the jar at First Contact, the Sprats at the Point, and the crust at the Works Yard.');
swap(DEPTH, '"if a sea monster bites someone on the shore you can bet the Directorate will want to know."',
  'but not the picture itself. The centipedes in the storm drain are its natural home: four armed parties arrive for one small monster, and the six have to keep them off each other.',
  'and the picture itself in small, at the top of the storm drain\'s ladder (Episode One, Flood Tunnel Clearance). The fuller version, four armed parties reaching one small monster together, and the six keeping them off each other, is still waiting for its scene.');
swap(DEPTH, '"The choir on it\'s own will play in the aftermath of the first Frame scale combat,',
  'and no cue plays the choir yet.', 'and the choir now plays under it, alone, for the first time.');
swap(DEPTH, 'Each Book\'s world answers count who has gone and who stays, and each Book has a job or two of the exodus in it.',
  'The rich go first, by magic, as Kamo\'s letter shows in Book One.',
  'The rich go first, by magic, as Kamo\'s letter shows in Book One, and the last week of Book One has one true rumour of one-way tickets, and Mr. Seki\'s wife on Visiting Day, come to say goodbye.');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-improve-r1b.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
for (const [f, text] of files) {
  const raw = fs.readFileSync(f, 'utf8');
  writeSafe(f, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
  console.log(`  ${path.relative(ROOT, f)}`);
}
console.log('Now: node tools/plot.mjs profiles; node tools/plot.mjs check');
