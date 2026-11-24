// C93, a rider (24 November), from the Boss's two suggestions: the boy in the apron is paid through people and
// places the plot already has (her taste: a cast kept small, each face seen more than once), not a new recruiting
// office. He gets a name, a landing in Scene 8 (what the six told him), and returns at the fish market's auction
// (Episode Three, Scene 7) and on Visiting Day, where Kotone comes with her grandad. A Fish-Market Family recruit
// knows him by name. Matching ignores line wrapping, since DEPTH.md is wrapped at 116.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const file = path.join(ROOT, 'DEPTH.md');
let d = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
const swap = (from, to) => {
  const re = new RegExp(esc(from), 'g');
  const hits = d.match(re) || [];
  if (hits.length !== 1) throw new Error(`found ${hits.length} times: ${from.slice(0, 60)}`);
  d = d.replace(re, () => to);
};

swap('in the apron means it. The six will meet him again, and so will the recruiting office.)',
  'in the apron means it. He is Isamu, who carries ice at the auction, and a Fish-Market Family recruit knows him by name. The six will see him again in the fish market, and on Visiting Day.)');
swap('they told her, in a few words. She says it to everybody on the ferry home, as something a hero said.',
  'they told her, in a few words. She says it to everybody on the ferry home, as something a hero said. *The boy:* what they told Isamu: **sign up**, or **don\'t**. Either way he remembers it word for word, and it is paid on Visiting Day.');
swap('(Who else comes. Mr. Kudo, with Shinobu if she is free, to say thank you in person.',
  '(Who else comes. Mr. Kudo, with Shinobu if she is free, to say thank you in person. Kotone from the ferry, in two shoes, with the grandad who says that if it goes it goes everywhere; he has come to shake hands, and she has come to ask if they are still excited. Isamu, from the fish market, in a clean shirt. Told to sign up, he has tried: he was sent home for being sixteen, and his name is down for next year\'s intake, and he has come to say so, proudly. Told not to, he has come to ask why, and listens to the answer as if it were orders.');
swap('- **Levers.** Who comes. What is said, and what is not. A question about a grandmother.',
  '- **Levers.** Who comes. What is said, and what is not. A question about a grandmother. What to say to Isamu now.');

// Fish market: he is in the hall when it is attacked.
{
  const at = d.indexOf('**The hall, for you.**');
  if (at < 0 || d.indexOf('**The hall, for you.**', at + 1) >= 0) throw new Error('fish market hall not found once');
  const end = d.indexOf('\n\n', at);
  d = d.slice(0, end) + ' Isamu, the boy who asked on the Apron where you sign up, is on the ice by the auction ring, and does not run.' + d.slice(end);
}
fs.writeFileSync(file, d);

const nf = path.join(ROOT, 'ledger/notes.md');
const n = fs.readFileSync(nf, 'utf8');
const from = 'a face to recycle when a later scene needs a young volunteer).';
if (n.split(from).length !== 2) throw new Error('C93 did line not found');
fs.writeFileSync(nf, n.replace(from, () => from + ' Rider, from the Boss\'s suggestion (her taste: tie ideas together through the cast already there, so nobody is seen only once): no recruiting office. The boy is Isamu, who carries ice at the auction; a Fish-Market Family recruit knows him by name. Scene 8 gains a landing, what they told him, sign up or don\'t. He is on the ice by the auction ring when the fish market is attacked (Episode Three, Scene 7). On Visiting Day he comes in a clean shirt: told to sign up, he was sent home for being sixteen and is down for next year\'s intake; told not to, he asks why and listens. Kotone comes too, with her grandad, to ask if they are still excited. Mine, small: his name and the ice, the intake, both returns.'));
console.log('written: DEPTH.md, ledger/notes.md');
