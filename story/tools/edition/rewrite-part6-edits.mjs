// The rewrite, part 6 (25 November; REWRITE.md, C106): Part One, sections 12 to 15. The text was read whole against
// its sources (the spine's events told in P1.12 to P1.15; S-whale-night, S-gifts, S-lid, S-sleepers, S-gen-two,
// S-gift, S-marker, S-benefactor, S-hyuck, S-envoy, S-nineteen, S-bells-blind; D18, D64, D97, D103 to D106, D127,
// D138, D142; the briefs of Evangeline, Manako, Hyuck and Baldwin; ledger/facts.md). What held is kept; each change
// below is one finding of the sweep or of that reading. This script edits the working copy, rewrite-part6.md, which
// rewrite-part6.mjs then sets into DEPTH.md. Every change or none.
import { edit } from './edlib.mjs';

edit('tools/edition/rewrite-part6.md', [
  // Section 12.
  { name: 'L1081 sixty years: no anchor (facts.md section 4)',
    find: 'An open trial would ask whose guns the Council had been buying for sixty years, and what was under the crests.',
    to: 'An open trial would ask whose guns the Council had been keeping since the first Gifts came, and what was under the crests.' },
  { name: 'L1085 and L8694: the twenty churches are the hill\'s faiths',
    find: 'The churches that had rung together in 4721 shut their doors on him in a single day.',
    to: 'The twenty faiths of the hill, whose temples in Absalom had rung together in 4721, shut their doors on him in a single day.' },
  { name: 'the law by its name (E-six-changes)',
    find: 'became the gravest crime in Kurose. People call it Baldwin\'s Law.',
    to: 'became the gravest crime in Kurose, under the Calm Statute. People call it Baldwin\'s Law.' },

  // Section 13, the exile.
  { name: 'L1152 to L1319: twenty-four years with no Sap (facts.md section 8 #2)',
    find: 'He opened a steelworks, which won the island\'s contracts by lowest tender. And he waited for a way to reach those jars.',
    to: 'He opened a steelworks, which won the island\'s contracts by lowest tender. And he waited for a way to reach those jars. In the end the steelworks\' men on the island\'s contracts lifted a few of them, and nobody missed jars that the stores called useless. Rationed, they carried him for twenty years, and he grew a little older on them.' },

  // Section 13, the fitter.
  { name: 'the older story, without the echo',
    find: 'which her own people still told quietly among themselves:',
    to: 'which her own people still told among themselves:' },
  { name: 'L1179 and L1584: served last, without the echo or the absolute',
    find: 'She has been served last in every shop in Kurose for a hundred and fifty years.',
    to: 'She has been served last in Kurose\'s shops for as long as there have been shops in Kurose.' },
  { name: 'L1189: revenge with her two limits (her words, 16 November)',
    find: 'That last lesson is the only thing in her that is not her own. Mitflits do not feel revenge. She learned it from a man.',
    to: 'That last lesson is the only thing in her that is not her own. Revenge is not a thing mitflits usually feel or do, the schooled ones least of all. She learned it from a man.' },

  // Section 13, the chemist.
  { name: 'L1234: the Lid, introduced (S-lid, E-lid-built)',
    find: 'After ninety years the Council wanted proof that the Lid worked, and a test was being made ready.',
    to: 'The Directorate had a weapon of its own by then, its tenth: the Lid, built from study of the second vial, which fights a rift with a rift. It had been finished in 4786 and never fired, and after ninety years the Council wanted proof that it worked. A test was being made ready.' },
  { name: 'forty years: forty-two',
    find: 'He has spent forty years working out what he should have done.',
    to: 'He has spent more than forty years working out what he should have done.' },
  { name: 'L1240: the Lid\'s test',
    find: 'That autumn the Lid\'s test at sea took three technicians. One of them had shared his bench. The Directorate filed all three as dead in a boiler explosion.',
    to: 'That autumn the Lid was tested at sea, with a reduced charge. The rift it opened took three technicians, and the scar it left on the water never closed. One of them had shared his bench. The Directorate filed all three as dead in a boiler explosion.\n\n(The scar is the Glass Shoal. For the four it was their first door to the taken, and they could not close it gently (D168).)' },
  { name: 'L787 and L1321: the second order is the Council\'s leash (facts.md section 8 #1); L1323 the two not mages (D163)',
    find: 'It is smaller, it is paid from an account on the island, and it is collected by a porter who has never been told what it is. It feeds the machines in the blood of two very old mages. The doctor who signed Manako out of the Directorate has been his customer ever since.',
    to: 'It is smaller, it is paid from the island\'s own account, which is the Council\'s money, and it is collected by a porter who has never been told what it is. It feeds the machines in the blood of the two who came back, so the leash of section 9 holds: the feed is still the Council\'s to give. The doctor who signed Manako out of the Directorate placed it, and has been his customer ever since.' },
  { name: 'thirty years, without the echo (E-shigure-an, c. 4891)',
    find: 'Then came thirty quiet years above his sister\'s shop, which became a tea house.',
    to: 'Then came the long years above his sister\'s shop, which became a tea house.' },

  // Section 13, the machines nobody could wake.
  { name: 'how she came to build them, against her card',
    find: '(How she came to build them here. She had left the Directorate nearly ninety years before, and has never gone back onto its books. She built these as the Council\'s engineer, in hangars that she borrowed.)',
    to: '(How she came to build them here. She had not sat as a Director since the Ban, nearly ninety years before, and she has never been on the Directorate\'s books. She built these as the Council\'s engineer, in hangars that she borrowed.)' },
  { name: 'L1363: a bracket of notes, as prose',
    find: '(It really happened, the players can find it out, Anabala started the programme and ended it, and the fitter argued for mitflit pilots. What it does for the story:',
    to: '(This is a real event in the island\'s past, and the players can find it out: Anabala started the programme and ended it, and the fitter argued for mitflit pilots. What it does for the story:' },
  { name: 'L1376: a bracket of notes, as prose',
    find: '(Behind the picture: her fear of the Directorate, the secret, why mitflits are still thought primitive goblins two hundred years on, that the world must never blame them for First Impact, and that the Council knows. It gives the fitter\'s grievance a second author, and it is a founder.',
    to: '(What lies behind the picture is her fear of the Directorate, and it is why mitflits are still thought primitive goblins two hundred years on. She would rather that than have the world blame them for First Impact, and the Council knows it. It gives the fitter\'s grievance a second author, and it is a founder.' },
  { name: 'the grandmother, without the echo',
    find: 'Its blood says that it has been asking them in, quietly, for forty-six centuries.',
    to: 'Its blood says that it has been asking them in, unspoken, for forty-six centuries.' },
  { name: 'L1394: a bracket of notes, as prose',
    find: '(She tested them herself; the pilots had none of the right blood; the machines went dead, or dangerous; curiosity about why is where the screening comes from; and the screening is new. And there is nothing special about your six.',
    to: '(So the screening comes from one doctor\'s curiosity about why the machines went dead, and it is new. And there is nothing special about your six.' },

  // Section 14.
  { name: 'L1479: Hori\'s bell stays (facts.md section 6)',
    find: 'Anyone born in Kurose would have known the sound. If this is one turn of the screw too many, the bell can go and the rest stand: he was new, and nothing had rung.)',
    to: 'Anyone born in Kurose would have known the sound.)' },
  { name: 'weakened, without the echo',
    find: '**The Directorate was broken by it, quietly.**',
    to: '**The Directorate was weakened by it.**' },
  { name: 'the still since the autumn (E-column, Rova 4920)',
    find: 'which has poured Sap into the sky day and night for a year.',
    to: 'which has poured Sap into the sky day and night since the autumn.' },
  { name: 'L1526: young for the first time in two centuries (facts.md section 3)',
    find: '(His landlord is young for the first time in a century,',
    to: '(His landlord is young for the first time in two centuries,' },
  { name: 'D127: his lie, as his card says it',
    find: 'It is the kind of lie he tells: about people, to keep them out of a cell, and never about what is in the sky.)',
    to: 'It is the kind of lie he tells: about people, to keep them out of a cell. About what is in the sky he spreads nothing false.)' },
  { name: 'the span over the city, without the echo',
    find: 'has hung over nine hundred thousand people for a hundred and fifty years.',
    to: 'has hung over nine hundred thousand people since before there was a city.' },

  // Section 15.
  { name: 'the quiet, as the count',
    find: 'A year ago nineteen rang for nothing, and nobody has trusted the quiet since.',
    to: 'A year ago nineteen rang for nothing, and nobody has trusted a count of nought since.' },
  { name: 'other worlds, without the echo',
    find: 'People from other worlds live here too, quietly, under cheap glamours',
    to: 'People from other worlds live here too, without fuss, under cheap glamours' },
  { name: 'L1584: respected on the island',
    find: 'There is exactly one whom everybody respects. Evangeline Bright is the Certifying Fitter.',
    to: 'There is exactly one whom the island respects, whatever the shops think of her. Evangeline Bright is the Certifying Fitter.' },
]);

edit('ledger/spine.md', [
  { name: 'E-column: two centuries (facts.md section 3)', find: 'leaves: Baldwin is young for the first time in a century', to: 'leaves: Baldwin is young for the first time in two centuries' },
]);

edit('ledger/facts.md', [
  { name: 'section 8 #2: how the jars were reached',
    find: 'The few jars he came east for, from the\n   Directorate\'s stores, carried him, rationed, and he aged a little in those years.',
    to: 'The few jars he came east for, from the\n   Directorate\'s stores, carried him, rationed, and he aged a little in those years. The steelworks\' men on the island\'s\n   contracts lifted them, and nobody missed jars that the stores called useless ◇ (Part One, section 13).' },
]);

// Two more, found on the scan for echoes after the first pass: the congress's eleven minutes, an unmeant echo of the
// Dawnflower's on the third day (L1297), and "the quietest day".
edit('tools/edition/rewrite-part6.md', [
  { name: 'L1297: eleven minutes, an unmeant echo of the Dawnflower', find: 'For eleven minutes the whole hall saw it.', to: 'For nearly a quarter of an hour the whole hall saw it.' },
  { name: 'the calmest day', find: 'It was the quietest day of the spring, and everybody was easy.', to: 'It was the calmest day of the spring, and everybody was easy.' },
]);

// Two more, found on the re-read of every changed paragraph as set (applied to the working copy and to DEPTH.md).
edit('tools/edition/rewrite-part6.md', [
  { name: 'the Lid: one "Directorate" too many', find: 'It needed many that year. The Directorate had a weapon of its own by then, its tenth:', to: 'It needed many that year. The island had a weapon of its own by then, its tenth:' },
  { name: 'behind the picture, said plainly',
    find: '(What lies behind the picture is her fear of the Directorate, and it is why mitflits are still thought primitive goblins two hundred years on. She would rather that than have the world blame them for First Impact, and the Council knows it.',
    to: '(Behind the picture is her fear of the Directorate. It is why mitflits are still thought primitive goblins two hundred years on: she would rather that than have the world blame them for First Impact. The Council knows the truth, and keeps it.' },
]);
