// Step 3's change 4 (D183), 25 November 2026: the forms that write people ask for what they are for.
//
// - The scene card's required "Cannot happen" becomes an optional "Kept back": a secret this scene must not let out,
//   or a road the story truly closes, with its reason.
// - The voices' never: becomes an optional would-rather-not: (the ledger's field names take hyphens, as as-of
//   does), a habit and not a law.
// - The gallery's "Knows ... Never" becomes "Keeps to himself" or "Keeps to herself", as the person is.
//
// Every existing line was read once. Where it guards a real secret or a real closed road, it is Kept back, with
// its reason (K). Where it states an absolute about a person, it becomes a habit (H), said where the person is.
// Where it only restates what the scene already says, it goes (G). see, change and sway are D101's, and untouched.
// The judgements are the tables below, one entry for each Cannot happen item in DEPTH.md's order; each entry checks
// the item's opening words, so that a wrong match stops the script. Every change in a file or none.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf, wordsRe } from './edlib.mjs';

// ---------------------------------------------------------------------------------------------------- the cards
// n: the item's place among DEPTH.md's Cannot happen items; starts: its opening words; kept: the Kept back text, or
// null when nothing is kept back; k, h, g: how many of its sentences were kept back, became a habit, or went.
const CARDS = [
  { n: 1, starts: 'Nothing on the page or in the terminal', k: 1, h: 0, g: 2,
    kept: 'The marker, the screen and the machines: nothing on the page or in the terminal says anything of them, since each is met in its own scene and the marker is told only in Book Two (S-marker).' },
  { n: 2, starts: 'Nobody is named. Nobody says what the bead is', k: 3, h: 0, g: 0,
    kept: 'Names, the bead and the place: nobody is named, nobody says what the bead is or where this is, and the two who stand apart are not explained. The cold open is a mystery to all six of your players (D99), and the bead waits for Flashback 8 (S-bead).' },
  { n: 3, starts: 'Nobody in a glimpse is named', k: 2, h: 0, g: 1,
    kept: 'Names: nobody in a glimpse is named, except the mayor, whom his market names for him, because a face is a stranger until it is met (Rule · What the table saw). How the rift began, and what the nineteen were for: a player who asks gets what any child in Kurose would say, nobody knows.' },
  { n: 4, starts: 'Nobody learns what a bell was for. Nobody learns what the grey paste is.', k: 0, h: 0, g: 2, kept: null },
  { n: 5, starts: 'He cannot be made to say what irregular means', k: 1, h: 0, g: 2,
    kept: 'Each recruit\'s word, and who is hiding: nobody hears another recruit\'s word unless that recruit tells it, and no roll tells the others that a recruit is hiding, because a hidden recruit comes out when their player chooses (D161).' },
  { n: 6, starts: 'The fitter gives nothing away. The elf does not speak.', k: 2, h: 0, g: 2,
    kept: 'What the nine crests are: nobody on the platform explains them, and a check reads only who gave which, because the Nine Gifts wait for Flashback 5 (S-gifts). The four, and what the rift left behind: nobody on the platform names the founders or says what the rift really left (S-founders, S-bead), and nobody teaches what First Period teaches, which is the next scene\'s.' },
  { n: 7, starts: 'Ota does not know what the founders really are', k: 1, h: 0, g: 0,
    kept: 'What the founders really are: Ota does not know it, so nothing he says leads there; the six learn it in Book Three (S-founders).' },
  { n: 8, starts: 'The fitter shows nothing more than a fitter\'s interest', k: 1, h: 1, g: 0,
    kept: 'Why the fitter looks twice at them: at Kit Issue she keeps it to a fitter\'s interest, as she has kept her watch on the island for thirty-six years (S-evangeline).' },
  { n: 9, starts: 'Nobody learns here who Croglang is.', k: 1, h: 0, g: 0,
    kept: 'Who Croglang is: not here; the table learns it on Founding Day, in Book Two (S-croglang).' },
  { n: 10, starts: 'Nobody tells them whose flowers those are.', k: 2, h: 0, g: 2,
    kept: 'Whose flowers those are: nobody tells them, and a sharp table joins the Thursdays up later (S-manako). The knight\'s life: she cannot be killed or crippled here, because she is the freelances\' face for the whole Book.' },
  { n: 11, starts: 'The fitter does not react.', k: 0, h: 0, g: 1, kept: null },
  { n: 12, starts: 'Taka does not boast, or clam up on them', k: 1, h: 0, g: 1,
    kept: 'Who the Young One is: nobody tells them more than the papers print; that waits for Book Three (S-young-one).' },
  { n: 13, starts: 'Nobody sees one of the little ones.', k: 2, h: 0, g: 1,
    kept: 'The little ones: nobody sees one; they are met in Chapter Three, at the wall trap (S-door-keepers). The knight\'s life: she leaves alive, even if she is carried, because she is the freelances\' face for the whole Book.' },
  { n: 14, starts: 'Vetch does not admit that the docket was a hazing.', k: 0, h: 0, g: 1, kept: null },
  { n: 15, starts: 'No teacher joins the pieces up for them.', k: 0, h: 0, g: 1, kept: null },
  { n: 16, starts: 'Nobody learns what was in the crate.', k: 1, h: 0, g: 1,
    kept: 'What was in the crate: nobody learns it here; it is empty but for its grey stain, and the table learns what the crates did in Episode Three (S-crates).' },
  { n: 17, starts: 'Nobody is knifed.', k: 3, h: 0, g: 0,
    kept: 'Knives, glamours and the collector: nobody is knifed, and no glamour is torn off in the brawl, because these people have to be able to go on living here; and the collector gets out of the door, because a collector would rather have the money than the fight.' },
  { n: 18, starts: 'Nobody learns what the Frames dug.', k: 0, h: 0, g: 2, kept: null },
  { n: 19, starts: 'Nobody names the gnoll.', k: 2, h: 0, g: 0,
    kept: 'Who the gnoll is: nobody names him; he is Hyuck, and the table learns it in Book Two, at the challenge (S-hyuck). The range: no machine fails on it, because the one that would have failed was held back in the hangar.' },
  { n: 20, starts: 'The scene does not push them to fight', k: 2, h: 0, g: 4,
    kept: 'The fitter is not hurt: the things pass her by, as they pass a mitflit, and her story runs to Book Four (S-evangeline). What the things are: nobody on the net says, past *hostile*, and what made them is Book Three\'s (S-sap).' },
  { n: 21, starts: 'The machines are not left on the apron as evidence.', k: 0, h: 0, g: 3, kept: null },
  { n: 22, starts: 'He does not reward the refusal', k: 0, h: 0, g: 3, kept: null },
  { n: 23, starts: 'Nobody finds out.', k: 0, h: 0, g: 1, kept: null },
  { n: 24, starts: 'Ondine does not find Hinata in Book One.', k: 1, h: 0, g: 3,
    kept: 'That Ondine cursed Mr. Ibuki, and why: nobody learns it here; it is for you alone (S-ibuki-curse).' },
  { n: 25, starts: 'Nobody upstairs shuts it down tonight.', k: 1, h: 0, g: 1,
    kept: 'The race: nobody upstairs shuts it down tonight, even if it is reported, because half of upstairs goes; there are races to come in Book Two.' },
  { n: 26, starts: 'Nobody learns what the screen is for. No machine of theirs', k: 0, h: 0, g: 2, kept: null },
  { n: 27, starts: 'Nobody on the hill, and nobody at the Bell Office', k: 1, h: 0, g: 1,
    kept: 'What the nineteen rang for: nobody on the hill or at the Bell Office can say, and the six never learn it (S-nineteen).' },
  { n: 28, starts: 'The Lance does not take the calls back.', k: 2, h: 0, g: 1,
    kept: 'The calls: the Lance does not take them back; it watches each one, with orders not to engage. What the answer means to the Young One: he keeps it out of his face, because he is Cicada\'s source on the island, and that waits for Book Three (S-young-one).' },
  { n: 29, starts: 'She does not thank anybody.', k: 1, h: 2, g: 1,
    kept: 'The quartermaster: on paper the audit finds nothing against him, because every item is where the books say or on a signed slip; what she has seen she lets lie, and his story is Book Three\'s audit (S-nobu).' },
  { n: 30, starts: 'The Deputy Director does not send for the old man.', k: 1, h: 0, g: 2,
    kept: 'The old man\'s letter: nothing in it mentions a circle, a lens or a cause, because who he is waits for Book Two (S-manako).' },
  { n: 31, starts: 'Nothing he tells them about the sky or the third day is false.', k: 1, h: 1, g: 1,
    kept: 'What he is: he gives no sign of it unless he is asked; he is found out by a question that he answers truthfully (S-manako).' },
  { n: 32, starts: 'Dry Jiro is not killed', k: 4, h: 0, g: 0,
    kept: 'Dry Jiro is not killed, and is not in prison for long: he is back on his hulk before the Book is out, with or without tugs, because he is met again. Who was calling the captain: nobody learns it; it is Book Two\'s (S-call). The mayor\'s lifeboat: nothing in the folder says what the tugs are for, and the mayor tells only those who have earned it (S-lifeboat). Mr. Ibuki says nothing untrue here: his curse would show it (S-ibuki-curse).' },
  { n: 33, starts: 'Nobody catches a Sprat', k: 2, h: 0, g: 0,
    kept: 'A Sprat: nobody catches one, or keeps a piece of one, because the table learns what they are at the fish market (S-unrung). What Sap is: nobody learns it, only that animals will not go near where it has been; it is Book Three\'s (S-sap).' },
  { n: 34, starts: 'Lucky Drago is not talked out of wanting a war.', k: 1, h: 2, g: 0,
    kept: 'Who is behind the booking office: nobody learns it here; it is Chapter Four\'s, at the booking office.' },
  { n: 35, starts: 'Nothing in the file says what the nineteen rang for', k: 1, h: 0, g: 0,
    kept: 'What the nineteen rang for: nothing in the file says, and nobody they ask can tell them; the sum is the table\'s to do (S-nineteen).' },
  { n: 36, starts: 'She does not name who took her.', k: 2, h: 0, g: 2,
    kept: 'A lens: she has none to give them, because she gave it back. Nozomi as a slogan: nobody makes one of her without her leave, which is hers to give, though Kiri would like to.' },
  { n: 37, starts: 'The statute is not struck down.', k: 2, h: 0, g: 0,
    kept: 'The Calm Statute is not struck down: a hearing cannot do that. What came out of the sea: the magistrate does not rule on it, because nobody can yet say what it was (S-unrung).' },
  { n: 38, starts: 'The Anchor is not taken tonight.', k: 1, h: 0, g: 1,
    kept: 'The Anchor is not taken tonight: his list is Book Three\'s (S-list).' },
  { n: 39, starts: 'Nobody is sent down.', k: 0, h: 0, g: 2, kept: null },
  { n: 40, starts: 'The six cannot save the first porter', k: 2, h: 0, g: 1,
    kept: 'The first porter: the six cannot save him, because he ran before anybody knew. Why stillness works: nobody learns it here; the Watcher is Book Three\'s (S-watcher).' },
  { n: 41, starts: 'He does not burn anything, and he does not file the guns.', k: 0, h: 0, g: 1, kept: null },
  { n: 42, starts: 'Nothing walks unsigned.', k: 1, h: 0, g: 2,
    kept: 'A different machine in the middle of a level: not unless one is wrecked beyond the shop\'s mending.' },
  { n: 43, starts: 'Nobody learns his name.', k: 1, h: 0, g: 1,
    kept: 'Nobody is badly hurt: he is reckless with machines and with paint, and careful with pilots.' },
  { n: 44, starts: 'He does not order them to lie', k: 0, h: 0, g: 2, kept: null },
  { n: 45, starts: 'The audience are not criminals', k: 5, h: 0, g: 0,
    kept: 'The audience are not criminals, and none of them is hurt by the six without the whole Slope hearing of it. The band is not hurt. Suzume is not held for long: half the city\'s magistrates owe her their Saturday nights. Kiri is not there tonight: she is met at her own show. The elf in the crowd: only the six\'s own eyes can unmask him, and he does not admit it, because who he is waits for Book Three (S-founders).' },
  { n: 46, starts: 'There is no monster, no lens and no crime in that room.', k: 2, h: 0, g: 1,
    kept: 'No crime: nothing in that room breaks a law. The old man\'s name: nobody says it, because who he is waits for Book Two (S-manako).' },
  { n: 47, starts: 'Nobody dies in the fire.', k: 3, h: 0, g: 2,
    kept: 'Nobody dies in the fire, Abacus included, whatever the six choose to save. Croglang\'s name: nothing in the building carries it, because who pays for the Slope is Book Two\'s (S-broom). Mr. Pell: nothing ties him to the fire but a seller\'s word and a pair of gloves, and no roll learns more than his intentions (S-broom).' },
  { n: 48, starts: 'She does not name anybody.', k: 1, h: 0, g: 1,
    kept: 'Fear: she is not frightened into answering, and Sumida does not let anybody try.' },
  { n: 49, starts: 'Pip is not caught, caged or tamed.', k: 1, h: 0, g: 1,
    kept: 'Pip is not caught, caged or tamed: Pip is met again at the scrapyard (S-door-keepers).' },
  { n: 50, starts: 'He does not kill, maim or rob.', k: 2, h: 0, g: 1,
    kept: 'He is not caught tonight, and does not say who sent him: who he is waits for Book Three (S-young-one).' },
  { n: 51, starts: 'The door does not open.', k: 3, h: 0, g: 0,
    kept: 'The door does not open, and nobody goes deeper than this level, and nobody learns who made the gallery: what is below is Book Two\'s (S-shaft).' },
  { n: 52, starts: 'Nobody is killed. The fitter does not change her ruling.', k: 1, h: 0, g: 2,
    kept: 'Nobody is killed: whatever goes wrong on a leg ends in a wreck, not a death.' },
  { n: 53, starts: 'Nobody learns what is under the tarpaulin', k: 3, h: 0, g: 0,
    kept: 'What is under the tarpaulin: a shape, for one breath, and no more; it is Book Four\'s (S-benefactor). Mr. Croglang is not there: who he is waits for Book Two (S-croglang). Nobody in Section Four is killed.' },
  { n: 54, starts: 'The Young One will not discuss the case', k: 0, h: 0, g: 2, kept: null },
  { n: 55, starts: 'Nothing in the archive says that he leads anything.', k: 1, h: 0, g: 1,
    kept: 'That he leads anything: nothing in the archive says it (S-manako).' },
  { n: 56, starts: 'Nobody in a cell knows who founded Cicada', k: 2, h: 0, g: 0,
    kept: 'Who founded Cicada, and who owns the steelworks: nobody in a cell knows (S-manako, S-croglang). Who took Nozomi to the show: she does not say (S-young-one).' },
  { n: 57, starts: 'No Scrap Sister is killed.', k: 2, h: 0, g: 1,
    kept: 'No Scrap Sister is killed: they want nobody dead either, and their yard is the island\'s own doing. What the script says: Pip does not say it, and the old hands who made the weapons are Book Two\'s (S-sleepers).' },
  { n: 58, starts: 'No glamour is shown to the crowd.', k: 2, h: 0, g: 0,
    kept: 'Glamours: none is shown to the crowd, and the one that slips does it for a second, for whoever is looking, because the twelve households have to be able to go on living here. The mayor is not made an enemy: he cannot afford one, and nor can they.' },
  { n: 59, starts: 'He is not taken. Nothing in the office names the old man.', k: 2, h: 0, g: 0,
    kept: 'The man with the hook is not taken: he is the Anchor, and his list is Book Three\'s (S-list). The old man: nothing in the office names him (S-manako).' },
  { n: 60, starts: 'Nobody learns what the screen is for. The doctor does not come out.', k: 3, h: 0, g: 0,
    kept: 'What the screen is for: nobody learns it, and the doctor does not come out to explain, because that is his talk, in What irregular means (S-marker). Nobody in the queue is sent home: the marker is common (S-marker).' },
  { n: 61, starts: 'He does not say what the marker is a trace of', k: 1, h: 0, g: 0,
    kept: 'What the marker is a trace of: he says that he may not; it is told in Book Two, at the Gathering (S-marker).' },
  { n: 62, starts: 'Nobody\'s family is harmed, threatened or taken in this Book. Nobody is told what the marker means.', k: 2, h: 0, g: 0,
    kept: 'Families: nobody\'s is harmed, threatened or taken in this Book, because home is always open (Home and the tea house). What the marker means: nobody is told; it is Book Two\'s (S-marker).' },
  { n: 63, starts: 'Nobody walks one tonight', k: 1, h: 0, g: 2,
    kept: 'Nobody walks one tonight: that is the first scene of Book Two.' },
  { n: 64, starts: 'The date does not move.', k: 3, h: 0, g: 0,
    kept: 'The date does not move: it is the night of Bell Street. Why the fitter signs them out: she does not explain, because she is Baldwin\'s eyes, which is Book Four\'s (S-evangeline). Nobody stops the lanterns being lit: the night comes.' },
  { n: 65, starts: 'The four things do not attack until they are struck.', k: 2, h: 0, g: 3,
    kept: 'The first blow: nothing forces it; if it is struck, somebody in the street chose to strike it. Nobody walks one of the machines from under the tarpaulin tonight, because the first walk is Book Two\'s.' },
  { n: 66, starts: 'The six are not broken, or sent home.', k: 1, h: 0, g: 2,
    kept: 'Vetch is not shamed for being right: he was right.' },
  { n: 67, starts: 'The splinter closes.', k: 1, h: 0, g: 4,
    kept: 'What the warmth was, what the lights were, and who the two were: nobody is told tonight (S-taken-live).' },
  { n: 68, starts: 'Nothing is ever caught in the trap', k: 2, h: 0, g: 0,
    kept: 'The little ones: nothing is caught in the trap, because they will not go near cold iron, and nobody sees one here (S-door-keepers). What was in the crates: Nobu says nothing of it, because he never opened one (S-nobu).' },
  { n: 69, starts: 'The doctor does not say what irregular means', k: 2, h: 0, g: 0,
    kept: 'What irregular means: the doctor does not say it before he is permitted to (S-marker). The hand writes nothing for them, and cannot be followed: Rand is Book Two\'s (S-arm).' },
  { n: 70, starts: 'Nobody can say whose names were cut out', k: 0, h: 0, g: 1, kept: null },
  { n: 71, starts: 'No glamour comes off in front of anybody', k: 1, h: 0, g: 2,
    kept: 'The collector gets out of the door: a collector would rather have the money than the fight.' },
  { n: 72, starts: 'Nobody is cut deeper than the first touch.', k: 1, h: 1, g: 1,
    kept: 'Who is behind the booking office: nobody learns it here; it is Chapter Four\'s, at the booking office.' },
  { n: 73, starts: 'Abacus never cheats a customer.', k: 2, h: 1, g: 0,
    kept: 'The clerk gives the six no name, because he is washing Cicada\'s money through the game. Croglang\'s name: nothing at the wager carries it (S-broom).' },
  { n: 74, starts: 'Nobody fights in the bath.', k: 1, h: 0, g: 1,
    kept: 'The Soldier is not taken there, and says nothing about whom he answers to (S-manako).' },
  { n: 75, starts: 'Nobody leaves with a lens.', k: 3, h: 0, g: 1,
    kept: 'What is in the sky: nobody explains it; the lens shows it, and the Watcher is Book Three\'s (S-watcher). The old man\'s name: nobody says it (S-manako). Kiri is not taken: she is met again at Bell Street.' },
  { n: 76, starts: 'Nozomi does not say who took her to the show. The Young One', k: 2, h: 0, g: 1,
    kept: 'Who took Nozomi to the show: she does not say (S-young-one). The Anchor is not taken: his list is Book Three\'s (S-list).' },
  { n: 77, starts: 'Nobody can tell from the film', k: 0, h: 0, g: 1, kept: null },
  { n: 78, starts: 'Nobody\'s family is harmed, threatened or taken in this Book. Nobody is told what the marker means. The old man', k: 3, h: 0, g: 0,
    kept: 'Families: nobody\'s is harmed, threatened or taken in this Book, because home is always open. What the marker means: nobody is told; it is Book Two\'s (S-marker). That the old man leads anything: he does not say it (S-manako).' },
];

// A habit said where the person is, in the scene's own words (H), when the scene has no line that already shows it.
const HABITS = [
  { n: 8, name: 'Kit Issue: Vetch is not cruel about it',
    find: 'Their section officer inspects them and finds fault.',
    to: 'Their section officer inspects them and finds fault, though he is not cruel about it.' },
  { n: 29, name: 'The audit: the fitter is not one for thanks',
    find: 'She counts faster than the six together, and talks only about the work.',
    to: 'She counts faster than the six together, and talks only about the work. She is not one for thanks, and she keeps her temper.' },
  { n: 31, name: 'Shigure-an: it is not his way to ask for a secret',
    find: '(How he answers (D127). He would rather say a true thing that names nobody than tell a lie.',
    to: '(How he answers (D127). He would rather say a true thing that names nobody than tell a lie, and it is not his way to ask anybody to keep a secret for him.' },
  { n: 34, name: 'The Day Board: Drago\'s war',
    find: '**The Red Sashes** are Lucky Drago\'s: professionals, who came for a paid war, and are betting on the bells in the meantime.',
    to: '**The Red Sashes** are Lucky Drago\'s: professionals, who came for a paid war, and are betting on the bells in the meantime. The six can talk Drago out of this fight, and not out of wanting a war.' },
  { n: 72, name: 'The Day Board after hours: Drago still wants his war',
    find: '*Lucky Drago,* of the Red Sashes, who buys the first round for anybody in a uniform, to hear what they will say.',
    to: '*Lucky Drago,* of the Red Sashes, who still wants his war, and buys the first round for anybody in a uniform, to hear what they will say.' },
  { n: 73, name: 'The count book: Abacus deals fairly',
    find: 'Abacus keeps the book from a high stool, in a waistcoat, and has never once lost count of anything.',
    to: 'Abacus keeps the book from a high stool, in a waistcoat, and has never once lost count of anything. He deals fairly with every customer.' },
];

// ---------------------------------------------------------------------------------------- the gallery's Knows
// "Never" becomes "Keeps to himself" or "Keeps to herself", as the person is (H). The Deputy Director's was not a
// keeping but a thing he does not know himself, so it is said plainly, inside Pressed (G).
const GALLERY = [
  { who: 'Doctor Mordant', h: 1, g: 0,
    find: 'Never: what it means, or whose initial the S. is.',
    to: 'Keeps to himself: what it means, or whose initial the S. is.' },
  { who: 'the Deputy Director', h: 0, g: 1,
    find: 'Pressed: *operational requirements*. Never: what he does not know himself, the Council\'s sealed record of 4721.',
    to: 'Pressed: *operational requirements*. The Council\'s sealed record of 4721 he does not know himself.' },
  { who: 'Wren', h: 1, g: 0,
    find: 'Never: an opinion on what they should do.',
    to: 'Keeps to herself: an opinion on what they should do.' },
  { who: 'Hulda Brack', h: 1, g: 1,
    find: 'Never, before the third morning: which machines will be theirs, and what each one is like. She keeps that for Hangar Two.',
    to: 'Keeps to herself, until Hangar Two on the third morning: which machines will be theirs, and what each one is like.' },
];

// ------------------------------------------------------------------------------------------------ the voices
// never: becomes would-rather-not:, a habit, in its own words (H). A clause that is a fact and not a habit goes (G),
// and where nothing is left the field goes with it. The Watcher's "Understand why" is kept, as a thing it knows.
const VOICE_CHANGES = {
  'V-rand': { to: 'Trust anybody. Sign with any name but its own.', g: 1, note: 'Speak: a hand has no voice; it writes' },
  'V-bell-office': { to: 'Let a strip leave the building.', g: 1, note: 'Say what a bell was for: she cannot; nobody at the Bell Office can (DEPTH.md)' },
  'V-jiro': { to: 'Sell a tally that he does not mean to honour. Sell a secret: he sells silence, not secrets. Get into the water, until the day.', g: 0 },
  'V-watcher': { to: null, g: 2, note: 'Mean harm: DEPTH.md says it means no harm; Understand why: moved into its knows',
    knows: ['It was struck where it was thickest. It made bodies, to look. They were struck too.', 'It was struck where it was thickest. It made bodies, to look. They were struck too, and it does not understand why.'] },
  'V-bells': { to: null, g: 1, note: 'See the makers\' work: they cannot, and DEPTH.md says why' },
};

// --------------------------------------------------------------------------------------------------- apply
const problems = [];
const norm = (s) => s.replace(/\s+/g, ' ').trim();

// DEPTH.md: the cards, the habits, the gallery
const depthFile = `${ROOT}DEPTH.md`;
const depthBefore = lf(fs.readFileSync(depthFile, 'utf8'));
let lines = depthBefore.split('\n');
const found = [];
for (let i = 0; i < lines.length; i += 1) {
  const m = /^(\s*)- \*\*Cannot happen\.\*\*\s*(.*)$/.exec(lines[i]);
  if (!m) continue;
  const indent = m[1];
  let text = m[2];
  let j = i + 1;
  while (j < lines.length && lines[j].trim() && /^\s*/.exec(lines[j])[0].length > indent.length && !/^\s*- /.test(lines[j])) { text += ` ${lines[j].trim()}`; j += 1; }
  found.push({ from: i, to: j, indent, text: norm(text) });
}
if (found.length !== CARDS.length) problems.push(`DEPTH.md has ${found.length} Cannot happen items, and the table judges ${CARDS.length}`);
CARDS.forEach((c, idx) => {
  if (c.n !== idx + 1) problems.push(`the table's entry ${idx + 1} is numbered ${c.n}`);
  const f = found[idx];
  if (f && !f.text.startsWith(norm(c.starts))) problems.push(`item ${c.n} begins "${f.text.slice(0, 60)}", not "${c.starts}"`);
});
// Wrap a block to the story's width with its first line at `lead` and the rest at `hang`: the first line is wrapped
// as if its lead were there (a placeholder of the same length), then given it.
const wrapAt = (text, lead, hang) => wrap(`${'X'.repeat(lead.length)}${text}`, hang).replace(/^X*/, lead).split('\n');
for (let idx = found.length - 1; idx >= 0 && !problems.length; idx -= 1) {
  const f = found[idx];
  const c = CARDS[idx];
  lines.splice(f.from, f.to - f.from, ...(c.kept ? wrapAt(`- **Kept back.** ${c.kept}`, f.indent, `${f.indent}  `) : []));
}

// The habits and the gallery: each edit is made inside the one block (a paragraph, or a list item with its
// continuation lines) that holds it, and only that block is wrapped again, at its own indent.
const blocks = () => {
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const l = lines[i];
    if (!l.trim() || /^\s*(#|\|)/.test(l)) continue;
    const item = /^(\s*)(- |\d+\. )/.exec(l);
    const startsBlock = item || i === 0 || !lines[i - 1].trim() || /^\s*(#|\|)/.test(lines[i - 1]) || out.length === 0;
    if (!startsBlock) continue;
    const lead = /^\s*/.exec(l)[0];
    const hang = item ? lead + ' '.repeat(item[2].length) : lead;
    let j = i + 1;
    while (j < lines.length && lines[j].trim() && !/^\s*(- |\d+\. |#|\|)/.test(lines[j])) j += 1;
    out.push({ from: i, to: j, lead, hang, text: norm(lines.slice(i, j).join(' ')) });
  }
  return out;
};
for (const e of [...HABITS, ...GALLERY]) {
  const want = norm(e.find);
  const hits = blocks().filter((b) => b.text.includes(want));
  const total = hits.reduce((n, b) => n + b.text.split(want).length - 1, 0);
  if (total !== 1) { problems.push(`${e.name || e.who}: found ${total} times: "${e.find.slice(0, 60)}"`); continue; }
  const b = hits[0];
  lines.splice(b.from, b.to - b.from, ...wrapAt(b.text.replace(want, e.to), b.lead, b.hang));
}
const depth = lines.join('\n');
if (/\*\*Cannot happen\.\*\*/.test(depth)) problems.push('a Cannot happen is still in DEPTH.md');

// ledger/voices.md
const voicesFile = `${ROOT}ledger/voices.md`;
const voicesBefore = lf(fs.readFileSync(voicesFile, 'utf8'));
let current = null;
const seen = new Set();
const vlines = [];
let habitLines = 0;
for (const line of voicesBefore.split('\n')) {
  const head = /^## (\S+) · /.exec(line);
  if (head) current = head[1];
  const nv = /^never: (.*)$/.exec(line);
  if (nv && current?.startsWith('V-')) {
    seen.add(current);
    const ch = VOICE_CHANGES[current];
    const to = ch ? ch.to : nv[1];
    if (to) { vlines.push(`would-rather-not: ${to}`); habitLines += 1; }
    continue;
  }
  const kn = /^knows: (.*)$/.exec(line);
  if (kn && VOICE_CHANGES[current]?.knows) {
    const [was, now] = VOICE_CHANGES[current].knows;
    if (kn[1] !== was) problems.push(`${current}: its knows is not "${was.slice(0, 40)}..."`);
    vlines.push(`knows: ${now}`);
    continue;
  }
  vlines.push(line);
}
for (const id of Object.keys(VOICE_CHANGES)) if (!seen.has(id)) problems.push(`${id} has no never: line`);
let voices = vlines.join('\n');
const OLD_HEAD = '`speaks` is whoever talks for it. `wants`, `fears` and `never` hardly ever change: `never` is what it would not\ndo, whatever the plot would like. `knows` and `next` are rewritten by every reaction pass (the protocol, section\n12), and `as-of` names the pass. What the force says, in its own words, is in `DEPTH.md`, in The world answers or\nits scene, and not here (D183): a voice keeps what `DEPTH.md` cannot hold, what the force knows and will do next.';
if (!voices.includes(OLD_HEAD)) problems.push('the voices header was not found');
voices = voices.replace(OLD_HEAD, wrap('`speaks` is whoever talks for it. `wants` and `fears` hardly ever change. `would-rather-not`, where a force has one, is a habit and not a law: what it would sooner not do, and may do all the same if it is pressed hard enough (D183). `knows` and `next` are rewritten by every reaction pass (the protocol, section 12), and `as-of` names the pass. What the force says, in its own words, is in `DEPTH.md`, in The world answers or its scene, and not here (D183): a voice keeps what `DEPTH.md` cannot hold, what the force knows and will do next.'));

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-change4.md`;
if (!fs.existsSync(edition)) fs.writeFileSync(edition, depthBefore);
writeSafe(depthFile, depth);
writeSafe(voicesFile, voices);

// the counts
const sum = (k) => CARDS.reduce((n, c) => n + c[k], 0);
console.log(`DEPTH.md: ${CARDS.length} Cannot happen items read; ${CARDS.filter((c) => c.kept).length} are now Kept back, ${CARDS.filter((c) => !c.kept).length} went.`);
console.log(`  their sentences: ${sum('k')} kept back, ${sum('h')} became a habit (${HABITS.length} said where the person is), ${sum('g')} went.`);
console.log(`  the gallery's Knows: ${GALLERY.reduce((n, g) => n + g.h, 0)} now Keeps to himself or herself; ${GALLERY.reduce((n, g) => n + g.g, 0)} clauses went.`);
const gone = Object.values(VOICE_CHANGES).reduce((n, v) => n + v.g, 0);
console.log(`ledger/voices.md: ${seen.size ? 44 : 0} never: lines read; ${habitLines} are now would-rather-not:, ${44 - habitLines} went (${gone} clauses in all, ${Object.keys(VOICE_CHANGES).filter((k) => VOICE_CHANGES[k].g).length} voices).`);
