// The two knights are one (C121, D186), 25 November 2026. Her answer: "I don't mind if they are the same character,
// that's logical", and a seal "shouldn't be a barrier to making this sort of plot improvement". The shape is the
// Boss's, under her licence: Dame Ottoline Marsh keeps her year in Kurose; the first morning's ferry is her coming
// home from a job across the water that the Day Board found her, because three credits a day does not keep a knight.
// She is sick on every crossing, and on every crossing asks Saba which way the end of the world is, and he points
// her at the hiring hall: their joke. On the ferry she gives no name, and her card stays the seasick knight. At the
// tram stop she is met by name, and whoever was kind to her at the rail is the first face she knows.
//
// Where it goes: The Road In (sealed, live; its seal follows: the Book Agent's ferry page, then the Boss), the
// Errand's tram stop, the gallery (her entry, folded from the seasick knight's), the people of Book One, and the
// record of Book One. In the ledger: the seasick-knight card folded into marsh, D186, C121 closed. DEPTH.md's
// edition before it is archived first. Every change in a file or none.
import fs from 'node:fs';
import { edit, wrap, ROOT } from './edlib.mjs';

const before = `${ROOT}archive/editions/DEPTH.before-knights.md`;
if (!fs.existsSync(before)) fs.copyFileSync(`${ROOT}DEPTH.md`, before);

const para = (t, indent = '') => wrap(t, indent);
// A list item nested one level: wrapped as if its two leading spaces were there, then given them.
const sub = (t) => wrap(`XX${t}`, '    ').replace(/^XX/, '  ');

edit('DEPTH.md', [
  // ---- The people of Book One
  { name: 'The people of Book One: her row',
    find: '| Dame Ottoline Marsh | A knight with a tram stop |',
    to: '| Dame Ottoline Marsh | A knight with a tram stop, and the seasick knight on the morning ferry |' },

  // ---- The gallery: the seasick knight's entry becomes hers
  { name: 'The gallery: Dame Ottoline Marsh, folded from the seasick knight',
    find: "**Person · The seasick knight.** A freelance off the ferry, bound for the hiring hall (card `seasick-knight`). Starts indifferent. - **Wins.** Kindness to a seasick stranger. - **Loses.** Pulling rank, as the Day Board's freelances all feel it. - **Each step.** Friendly or better: at the Day Board she is a face who nods to them. Indifferent: a freelance like any other. Unfriendly or worse: she tells the hall about the uniforms who laughed. - **Level.** 2, a freelance knight, for her statblock. - **Statblock.** data/npcs/seasick-knight.json in the repository: NPC Core's Infantry Soldier, level 2, reworded for Kurose (provisional).",
    to: [
      para("**Person · Dame Ottoline Marsh.** Three-a-Day, a knight of the freelances, of the Second Dawn, who has guarded a tram stop for a year at three credits a day (card `marsh`). On the first morning's ferry she is the seasick knight, coming home from a job across the water, and she gives nobody her name (Scene 2). At the tram stop she is met by name (Scene 8). Starts indifferent."),
      '',
      para("- **Wins.** Kindness to a seasick stranger, on the ferry. At the tram stop, being treated as a knight: saluted, fought honestly, and her hand shaken afterwards.", '  '),
      para("- **Loses.** Pulling rank, as the Day Board's freelances all feel it: the uniform used as a weapon, an order, a threat of arrest, a name taken down.", '  '),
      para("- **Each step.** Friendly or better: at the Day Board she is a face who nods to them. Indifferent: a freelance like any other. Unfriendly or worse: she tells the hall about the uniforms who laughed.", '  '),
      para("- **Level.** 2, a freelance knight, better than any recruit, for her statblock.", '  '),
      para("- **Statblock.** data/npcs/seasick-knight.json in the repository: NPC Core's Infantry Soldier, level 2, reworded for Kurose (provisional). The file still has the ferry's name.", '  '),
    ].join('\n') },

  // ---- The Road In (sealed)
  { name: 'The Road In: who the knight is',
    find: 'From the third day on, he is afraid that somebody will trace them to his tug.)',
    after: `\n\n${para("(Who the knight is. She is Dame Ottoline Marsh, whom the six meet again this afternoon at a tram stop (Scene 8). She has lived in Kurose for a year, and she is coming home from a job across the water that the Day Board found her, because three credits a day does not keep a knight. She is sick on every crossing, and on every crossing she asks Saba which way the end of the world is, and he points her at the hiring hall. It is their joke. She is too busy being sick to give anybody her name, so on the ferry she is only the seasick knight.)")}` },
  { name: 'The Road In: nobody takes the ferry',
    find: "- **Nobody takes the ferry.** Nobody sees the tug, and nobody hears Saba name the Dreamer. The crates are still in the water, and the third day still finds them; the tug's captain is a stranger at the yard, and a Tug-Yard Hand still knows the tug by name when they see it.",
    to: para("- **Nobody takes the ferry.** Nobody sees the tug, and nobody hears Saba name the Dreamer. The crates are still in the water, and the third day still finds them; the tug's captain is a stranger at the yard, and a Tug-Yard Hand still knows the tug by name when they see it. The knight is met for the first time at the tram stop.", '  ') },
  { name: 'The Road In: on the stage, her card',
    find: "*On the stage* (D166). The ferry: Saba at the rail, and the seasick knight; the tug, far off, is a moment, with the woman at its wheel a small figure, never a card with a face. The lorry: Banba at the checkpoint, and the driver. The tram: the four who have not slept, as a few small cards, or felt; the empty stop. The train: Old Bragga, and the carriage felt by its noise. Home: somebody with an opinion, a card the player names. The moment that sells each road: the bell as the ferry clears the breakwater; the bell as the slip is read; the four stepping off; Bragga's séance; the letter on the mat.",
    to: para("*On the stage* (D166). The ferry: Saba at the rail, and the seasick knight, whose card keeps that name until she gives hers at the tram stop; the tug, far off, is a moment, with the woman at its wheel a small figure, never a card with a face. The lorry: Banba at the checkpoint, and the driver. The tram: the four who have not slept, as a few small cards, or felt; the empty stop. The train: Old Bragga, and the carriage felt by its noise. Home: somebody with an opinion, a card the player names. The moment that sells each road: the bell as the ferry clears the breakwater; the bell as the slip is read; the four stepping off; Bragga's séance; the letter on the mat.") },
  { name: 'The Road In: a landing, who was kind to the knight',
    find: "- **Landings.** *Who heard which bell.* The ferry heard the Dreamer, and the lorry heard the Banker. Whoever heard the Banker can solve it tonight, in a drain. *Who saw the tug.* It matters at Slack Water, on the third day, at the Salt Dogs' yard and at the Point. *Who reported it,* if anybody did: it is in the gate book on the third day. *Whose home is in Kurose.* That player is the table's ear for the bells, all Book long. If no recruit lives there, it is whoever answered the Mind's Eye's question about the bells from a Kurose upbringing, or a Temple-Hill Child, and failing those whoever chooses to learn.",
    to: para("- **Landings.** *Who heard which bell.* The ferry heard the Dreamer, and the lorry heard the Banker. Whoever heard the Banker can solve it tonight, in a drain. *Who saw the tug.* It matters at Slack Water, on the third day, at the Salt Dogs' yard and at the Point. *Who reported it,* if anybody did: it is in the gate book on the third day. *Who was kind to the knight,* or laughed at her: it matters at the tram stop this afternoon. *Whose home is in Kurose.* That player is the table's ear for the bells, all Book long. If no recruit lives there, it is whoever answered the Mind's Eye's question about the bells from a Kurose upbringing, or a Temple-Hill Child, and failing those whoever chooses to learn.", '  ') },
  { name: 'The Road In: the seasick knight, on the card',
    find: "- **Person · The seasick knight.** At the ferry's rail, she wants to know which way the end of the world is, and to be sick first. - **Asked.** Why she came: to be there when it ends, and to fight it, as every freelance on the ferry did. Where she is going: wherever Saba points her, the hiring hall.",
    to: [
      para("- **Person · The seasick knight.** At the ferry's rail, she wants to know which way the end of the world is, and to be sick first. She is Dame Ottoline Marsh, coming home (Scene 8).", '  '),
      sub("- **Asked.** Why she came: to be there when it ends, and to fight it, as every freelance on the ferry did; she came a year ago. Where she is going: wherever Saba points her, the hiring hall, to be paid for a job across the water, and then to her tram stop. Her name: she is too busy being sick to give it."),
      sub("- **Opens.** Kindness to a seasick stranger. Whoever showed it is the first face she knows at the tram stop this afternoon."),
    ].join('\n') },

  // ---- The Errand: the tram stop
  { name: 'The Errand: if they met her on the ferry',
    find: 'pull rank on her, is read again tonight, on the third day, and at Bell Street. It is the most important small choice in the episode.)',
    after: `\n\n${para("(If they met her on the ferry this morning. They know the plate before they reach the wall, and the sword too long for the pavement; she knows their faces. Whoever was kind to her at the rail is greeted first, and one sentence from them takes the blade out of it, as a Hiring-Hall Runner's does. Whoever laughed at her is the one she watches. Either way she gives her name now, and on the stage her card becomes Dame Ottoline Marsh.)")}` },

  // ---- The record of Book One
  { name: 'The record of Book One: the Road In row',
    find: '| The Road In | *Who heard which bell*; *who saw the tug*; *who reported it*; *whose home is in Kurose* | The drain; Slack Water; the tug yard; the Point; the gate book on the third day |',
    to: '| The Road In | *Who heard which bell*; *who saw the tug*; *who reported it*; *who was kind to the knight*; *whose home is in Kurose* | The drain; Slack Water; the tug yard; the Point; the gate book on the third day; the tram stop |' },
]);

edit('ledger/cards.md', [
  { name: 'The seasick knight\'s card, folded into hers',
    find: "## seasick-knight · The seasick knight\nkind: person\nnames: the seasick knight\nis: A freelance knight, seasick on the first morning's ferry.\ntold: B1/the-gallery, B1.C1.E1.S2\n\n## saba · Saba",
    to: '## saba · Saba' },
  { name: 'Dame Ottoline Marsh: her card',
    find: "names: Dame Ottoline Marsh | Ottoline Marsh | Three-a-Day\nis: A knight of the freelances, of the Second Dawn.\ntold: B1/the-people-of-book-one, B1.C1.E1.S8",
    to: "names: Dame Ottoline Marsh | Ottoline Marsh | Three-a-Day | the seasick knight\nis: A knight of the freelances, of the Second Dawn; the seasick knight on the first morning's ferry, coming home (D186).\ntold: B1/the-people-of-book-one, B1/the-gallery, B1.C1.E1.S2, B1.C1.E1.S8" },
]);

edit('ledger/decisions.md', [
  { name: 'D186',
    find: 'from: C118\nin: P1.6, B3.C10/the-strike\nstatus: fixed',
    after: "\n\n## D186 · The seasick knight on the ferry is Dame Ottoline Marsh, coming home\n"
      + "says: The seasick knight on the first morning's ferry and Dame Ottoline Marsh, Three-a-Day, are one person. She keeps her year in Kurose: the ferry is her coming home from a job across the water that the Day Board found her, because three credits a day does not keep a knight. She is sick on every crossing, and on every crossing she asks Saba which way the end of the world is, and he points her at the hiring hall: it is their joke. On the ferry she gives no name, and her card is the seasick knight; at the tram stop she is met by name, and whoever was kind to her at the rail is the first face she knows. She did not mind it (\"that's logical\"), and a seal is no barrier to it; the shape is the Boss Agent's, under her licence\n"
      + 'topic: kurose\n'
      + 'from: C121\n'
      + 'in: B1.C1.E1.S2, B1.C1.E1.S8, B1/the-gallery, B1/the-people-of-book-one, B1/the-record-of-book-one\n'
      + 'status: fixed' },
]);

edit('ledger/notes.md', [
  { name: 'C121 closed',
    find: "status: open\ndid: To the Plot Agent, as a small round of its own after change 1's step D: one person, with a D record; the ferry's scene may change if that makes it better, and is re-sealed after (the Book Agent updates its page, the Boss seals); the sheet and the Book pages to their owners.",
    to: "status: done\ndid: D186, carried into DEPTH.md: The Road In (who the knight is, her card on the stage, a landing for who was kind to her, her Opens, and nobody on the ferry); the Errand's tram stop (if they met her on the ferry); the gallery (her entry, folded from the seasick knight's); the people of Book One; the record of Book One. The seasick-knight card folded into marsh. The Road In's seal follows: the Book Agent's ferry page, then the Boss. The sheet, the stage and the portrait's words to their owners." },
]);
