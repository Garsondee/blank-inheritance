// C92 (24 November): her note on Kurose's strange hearts. After First Contact the ferry's people cheer the six,
// and a very young child asks them, breathless, whether they are excited: it is starting, here, and we are here.
// Episode One, Scene 8. Her words are in the rants archive; DEPTH.md carries the moment, the ledger the record.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';
import { edit } from './edlib.mjs';

const MOMENT = `she is the only ship left in the harbour.)

Then the ferry's people are walked up past the hangars to the mess for blankets, two hundred of them in a long wet line, and they see the six machines going in. Somebody at the front starts the chant that the whole city knows, the one every school sings for the four on Founding Day: *Heroes. Heroes.* The line takes it up. Across the channel, faint over the water, the waterfront answers. For the first time anybody can remember, Kurose is singing it for somebody else.

Out of the line comes a girl of about eight, wet to the knees and down to one shoe. An hour ago a tug's captain lifted her over a rail. She goes straight to the nearest of the six, out of breath, and asks: *Are you excited?*

If anybody asks her what for, she looks at them as if they were being slow. *It's starting. It's really starting, and it's here, and we're here.* She is not frightened. She is shining. *Grandad says if it goes, it goes everywhere, so you might as well have a good seat.*

Nobody hushes her. A woman with a blanket round her shoulders is laughing and crying at once. Two dockers shake hands as if a strike had ended. All down the wet line people wear the same smile, the one on a platform when a train that is very late comes in at last. Then the chant comes round again and covers whatever the six say back. If they ask, her name is Kotone.

(What it is. Your note, and your moment: the strange heart of Kurose, shown once, early. A whole city came to live where the end of the world was foretold, and everybody in it was told so on the first day. The ones who stayed decided that if the rift opens here and spreads, it ends Golarion too, so there is no further away to run to. They have lived all their lives with a bag packed by the door. This morning something came out of the sea, and what goes through the city is not fear. It is relief. The waiting is over. They cheer the six for the fight, and they cheer because it has begun.)

(How to play her. She is not sad, and she is not wise beyond her years. Play a child on the morning of a festival, quick and loud, and keep your own voice bright. The weight lands on the players, never in her. Do not explain her, and let nobody near her explain her. The chant ends it.)

(What you know and she does not. The count was nought. This is not the rift. It is the Watcher, made to look by six guns that fired first. She is wrong this morning. By evening the papers are saying what she said, in longer words.)

**To run it.** About twenty minutes.`;

edit('DEPTH.md', [
  { name: 'Scene 8: the chant, and the girl who asks if they are excited',
    find: 'she is the only ship left in the harbour.)\n\n**To run it.** About twenty minutes.',
    to: MOMENT },
  { name: 'Scene 8 levers: answer her',
    find: '- **Levers.** Give the things a name. Say one sentence at the quay. Ask a pilot about his feeling.',
    to: '- **Levers.** Give the things a name. Say one sentence at the quay. Ask a pilot about his feeling. Answer the\n  girl.' },
  { name: 'Scene 8 landings: what they told her',
    find: '  Spoke, Captain Momo is a friend from this minute, and the harbour\'s standing rises with her.',
    to: '  Spoke, Captain Momo is a friend from this minute, and the harbour\'s standing rises with her. *The girl:* what\n  they told her, in a few words. She says it to everybody on the ferry home, as something a hero said.' },
  { name: 'Scene 8 cannot happen: nobody hushes her',
    find: '- **Cannot happen.** The machines are not left on the apron as evidence. Vetch does not thank them.',
    to: '- **Cannot happen.** The machines are not left on the apron as evidence. Vetch does not thank them; the city\n  does. Nobody hushes the girl, and nobody but the six can tell her she is wrong.' },
]);

const file = path.join(ROOT, 'ledger/notes.md');
const text = fs.readFileSync(file, 'utf8');
if (/^## C92 /m.test(text)) throw new Error('C92 taken');
fs.appendFileSync(file, `
## C92 · Are you excited? The city's strange heart, on the morning it begins
when: 24 Nov 2026
where: a note to the Plot Agent, unprompted
summary: Kurose is a city of people who chose to live where they were told the world might end. When the six beat the three things from the water and the crowd chants for them, someone very young comes up and asks them breathlessly if they are excited: it is the end of the world, it is starting, it is happening here, and we get to be there. It sounds fatalistic but is delivered with relief and excitement; the tension of a lifetime's waiting lets go and shows the city's strange hearts. Some of them understand that a second rift that spreads would destroy Golarion, not just the city, so why be further away. It must be got right, and delivered to the choir of city people cheering the six.
words: 2026-11-24 · Plot Agent session
did: Episode One, Scene 8 (The Apron), after the quay: the ferry's two hundred are walked past the hangars to the mess and start the city's chant for the four, Heroes, sung for somebody else for the first time; the waterfront answers across the channel. A girl of about eight from the ferry, lifted over the rail by Captain Momo, asks the nearest of the six if they are excited, says it is starting and it is here, and that her grandad says if it goes it goes everywhere, so you might as well have a good seat. Nobody hushes her; the crowd's smile is a late train come in. How to play her (bright, a festival morning, never explained), and what the GM knows (the count was nought; it is the Watcher, made to look by the six's guns). Lever, landing (what they told her, repeated on the ferry home as something a hero said) and two cannot-happens. Mine, small: her name, Kotone; her age; the grandad's line; the chant being the Founding Day song for the four, which she may correct; the papers echoing her by evening. Ripples: none break. It is placed so that it happens whether or not the six went to the quay. The Hearing's Sister Marit and the papers' "Heroes" row of the reaction table agree with it.
status: done
`);
console.log('ledger/notes.md: C92 appended');
