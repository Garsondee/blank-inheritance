// Cold iron (C116, D184), 25 November 2026. Her idea: cold iron does not hurt mitflits the way it hurts other fey,
// but they are shown reacting badly to it at first, because they grew up among fey whom it did burn; it is all in
// their heads, and even those who know still treat it with something near fear. And Evangeline speaks of the cold
// iron some mitflits carry in their heads, which keeps them civil when they should be furious. The Rules Agent's
// ruling (MITFLIT-ANCESTRY.md, Cold iron): no mitflit takes the weakness; the fear is played, with no rule.
//
// Where it goes: the reason in the history (section 4); the rule in the gallery, and a line in the fitter's entry;
// the first sighting at the stores audit (the crate she sits on is cold iron, and she counts it with tongs); Chief
// Marrow's horseshoe in his gremlin trap at the Spoil Heap; Pip under Marrow's horseshoe at the hangar door, and the
// rest of the fitter's answer, at the wall trap; and in Book Four the woken tall ones, who were never small, take
// the horseshoe down bare-handed. Nothing in a sealed section. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  // ---- the history: why (section 4)
  { name: 'Section 4: the fear learned among the fey',
    find: 'the least of races, exactly as the alghollthu had said. The lie had made itself true.',
    after: '\n\n(And it made itself true in a second way. Away from the ship the small ones lived where Golarion\'s small fey live, at the edge of every village, among gremlins and the other little fey whom cold iron really burns, and they took on their neighbours\' ways, the fear of cold iron first. It does nothing to a mitflit, whatever the world calls them: they are not fey, but a people from the stars. But a people seen to flinch from a horseshoe as gremlins do was called gremlins, and came to believe it. The door-keepers\' children learned the same fear from the small fey of the hills behind the bay. So most of the small mitflits your players meet are afraid of cold iron, and those who know that it cannot hurt them still handle it with tongs. It is the old kind they fear, a horseshoe or a nail forged cold, and never the iron of a pump or the steel of a machine, which they mend every night. Your table first sees it at the stores audit, in Chapter Two, and learns why only in pieces. Rule · Cold iron has it at the table.)' },

  // ---- the gallery: the rule, and the fitter's crate
  { name: 'Gallery: Rule · Cold iron',
    find: '**Rule · The adventure\'s own backgrounds.**',
    before: '**Rule · Cold iron.** D184, as the Rules Agent ruled it (`MITFLIT-ANCESTRY.md`, Cold iron).\n\n'
      + '- **It does not hurt a mitflit.** No mitflit takes cold iron weakness, on a person\'s sheet or on a player\'s, though Paizo\'s own mitflits carry it. The fear is real, and the harm is not (section 4).\n'
      + '- **The fear is played, with no rule.** A mitflit who believes it flinches, steps back, goes quiet, and will not touch it bare-handed. One who knows better still uses tongs or a glove, and does not joke about it. There is no condition, no penalty and no bonus.\n'
      + '- **Using it.** A nail held up to a frightened mitflit is Intimidation, as any threat is, and Rule · Good RP is the roll for doing it well. It is never a bonus of its own.\n'
      + '- **A mitflit recruit** (D182) takes cold iron however their player decides. The GM never sets it, and the page for the players says nothing of it.\n'
      + '- **What it is.** Old iron forged cold: a horseshoe, a nail, a grandmother\'s knife, the pins in a crate. The island\'s steel and the pumps\' cast iron are not it. Nothing in sf2e\'s catalogue is sold in it.\n'
      + '- **Known by.** A mitflit is recalled with Society. Nature, at a hard DC for their level, gives the world\'s story instead: a fey, who fears iron.\n\n' },
  { name: 'Gallery: the fitter\'s crate',
    find: '**Person · Evangeline Bright.** The Certifying Fitter, on her crate by the stores door, measuring the recruits.',
    to: '**Person · Evangeline Bright.** The Certifying Fitter, on her crate by the stores door, measuring the recruits. The crate is cold iron, and she touches it only with the tongs she keeps on its lid (Rule · Cold iron).' },

  // ---- the stores audit: the first sighting (B1.C2.E3.S4)
  { name: 'Stores audit: the crate she sits on',
    find: 'She counts faster than the six together, and talks only about the work. Then a part is short,',
    to: 'She counts faster than the six together, and talks only about the work. One crate she counts from a step back, with a pair of tongs, and has one of the six tip it out for her: the crate she sits on by the stores door. It holds cold-forged pins for the first diggers\' winches, which is to say cold iron, kept because nothing in the stores is ever thrown away, and she does not touch a pin of it with her hand. Then a part is short,' },
  { name: 'Stores audit: what the table thinks, and the truth',
    find: 'By the Harbour Office door there is a hand-lettered notice asking the public to report mitflits,',
    before: '(Your players will think they know why. Every bestiary on Golarion says that a mitflit cannot bear cold iron, and so do the ones your players own. Let them think it. If one of them asks, she answers plainly, as she answers everything: it cannot hurt her, and she does not touch it. It is the truth, and it sounds exactly like a lie. She sits on that crate every working day because it cannot hurt her, and keeps the tongs on its lid because she was taught to fear it before she was taught to read. The rest of her answer waits for the wall trap, in Chapter Three. Rule · Cold iron has what is true at the table.)\n\n' },
  { name: 'Stores audit: a mitflit recruit and the crate',
    find: 'Madam Asano looks at that recruit for a long time, and leaves a saucer out that night that is fuller than usual.',
    after: ' If she asks that recruit to tip out her crate, the player decides how their recruit takes the cold iron, and she watches which, and says nothing.' },
  { name: 'Stores audit: the lever',
    find: 'Ask the quartermaster what the matter is. Watch what she writes.',
    to: 'Ask the quartermaster what the matter is. Watch what she writes. Ask about the tongs.' },
  { name: 'Stores audit: the landing',
    find: '*The promise:* **asked for**, or not.\n- **Cannot happen.** She does not thank anybody.',
    to: '*The promise:* **asked for**, or not. *The tongs:* **asked about**, or not.\n- **Cannot happen.** She does not thank anybody.' },

  // ---- the wall trap: Pip under the horseshoe, and the rest of her answer (B1.C3/the-wall-trap)
  { name: 'Wall trap: Marrow\'s horseshoe over the hangar door',
    find: 'They have the same ancestry and nothing else in common, and each plainly thinks the other is what is wrong with their people.',
    after: '\n\nOnce things begin to be mended, Chief Marrow blames the gremlins, and nails an old horseshoe over the hangar door. If Pip is a friend by then, Pip stops under it, grey and swearing, and will not come in. The fitter fetches the tongs from her crate, takes the horseshoe down, and drops it off the end of the slip. It cannot hurt you, she tells Pip. Pip does not believe her, and comes in by the window. Chief Marrow does not argue with the fitter.\n\n'
      + '(If one of the six asked about her tongs at the stores audit, or asks now, she finishes the answer. Her people\'s grandmothers lived beside fey whom cold iron burns, she says, and learned to be afraid of it from them, and her people have kept that fear longer than they have kept anything but the drains. Most of them carry a piece of it in their heads as well. It holds them back, and keeps them civil when they should be furious. Then she looks at Pip. This one has none in the head, she says. Only in the hands.)\n\n'
      + '(What the fitter has herself. Her patron took the cold iron out of her head and put getting even in its place, so her stillness at the chandler\'s was a choice, not a fear. The table cannot know that yet. It is the most dangerous thing about her, and the one thing in her that her own people would not recognise. Only the tongs are left.)' },
  { name: 'Wall trap: the lever',
    find: 'What to do when things begin to be mended. Whether to tell Chief Marrow.',
    to: 'What to do when things begin to be mended. Whether to tell Chief Marrow. The horseshoe over the hangar door.' },
  { name: 'Wall trap: a mitflit recruit under the horseshoe',
    find: 'Pip says *eyes* only to them.',
    to: 'Pip says *eyes* only to them. Under Marrow\'s horseshoe, the player decides how their recruit takes it, and Pip watches.' },

  // ---- the record of Book One: the audit's new landing, read again at the wall trap
  { name: 'Record of Book One: the stores audit',
    find: '| The stores audit | *The chandler\'s:* **stood up for her**, or **said nothing**; *the forty-one*; *Nobu*; *the promise:* **asked for**, or not | The scrapyard; the night she takes the ship; the end of the bench; the discredited papers |',
    to: '| The stores audit | *The chandler\'s:* **stood up for her**, or **said nothing**; *the forty-one*; *Nobu*; *the promise:* **asked for**, or not; *the tongs:* **asked about**, or not | The scrapyard; the night she takes the ship; the end of the bench; the discredited papers; the wall trap |' },

  // ---- the Spoil Heap: the gremlin trap (B1/the-spoil-heap)
  { name: 'Spoil Heap: the horseshoe in the trap',
    find: '- *The gremlin trap.* Marrow is building a trap for whatever takes his spanners. Help him, laugh at him, or spring it empty when he is not looking. (If somebody leaves a biscuit in it, the biscuit is gone by morning, and nothing else goes missing that week.)',
    to: '- *The gremlin trap.* Marrow is building a trap for whatever takes his spanners, with an old horseshoe of cold iron nailed inside, because everybody knows that a gremlin cannot abide iron. Help him, laugh at him, or spring it empty when he is not looking. (A biscuit left beside the horseshoe is still there in the morning. Take the horseshoe out, and the biscuit is gone by morning, and nothing else goes missing that week. It could not have hurt the little ones, and they would not go near it: Rule · Cold iron.)' },
  { name: 'Spoil Heap: the landing',
    find: '*The trap:* what was left in it.',
    to: '*The trap:* what was left in it, and whether anybody took the horseshoe out.' },

  // ---- Book Four: the tall ones, who were never small (B4.C14/the-waking)
  { name: 'The Waking: the horseshoe over the door',
    find: 'Nobody looked after us, says the fitter. She helps with every waking. She is very good with them.',
    after: '\n\nChief Marrow has nailed a horseshoe over the door of the waking hall, against whatever is down there. The small mitflits who come to look go round by the other door. The watch officer, the first of the tall ones to walk out, takes it down with a bare hand to see what it is, turns it over, and hangs it back up crooked. Then she asks why everybody has gone quiet.\n\n'
      + '(The tall ones were never small, and never lived beside the fey. Nobody taught them to be afraid of cold iron, and they are not. It is the plainest proof your table will have that the fear was learned. The fitter says nothing, and keeps her tongs in her pocket.)' },
]);
