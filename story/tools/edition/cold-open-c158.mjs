// The cold open, after her first live test of it (28 November 2026; C158, card bi-92s.1). Her four points on the
// story, and what this edition does with each:
//  1. "the 'Land' section has the same concept described three times ... All players must be there for the first
//     evening to be played, we'd cancel otherwise." What Steve adds is said once, where his lines are; the landing only
//     records it; the way it can go keeps only what the lines do not cover; both branches for an absent Steve go, and
//     the "On purpose" bracket, which said the "Why it opens here" bracket again, is folded into it.
//  2. "I CAN'T SEE what Steve is meant to be saying in my Book." His five lines stand in the GM's text as he is handed
//     them, as a list, with one sentence on what he says aloud.
//  3. "A sound like a river going over a weir... doesn't really reflect the churning maelstrom of energy." The rift is
//     told as what it was: a turning storm of light and wind, which the island's priests and wizards had to stand
//     close to in order to hold, and which dragged them in (her words of October: "a moving and rapidly evolving
//     vortex"; "they have to be close to apply their power").
//  4. "There isn't enough evocative introduction to the island of Kortos and the areas near Absolom." The read-aloud
//     opens on the island and its seventeen days, then the city, then the crater, in four short blocks before the six
//     on the rim, so the scene plays its five minutes. The names are kept back, for effect (the scene's own rule): the
//     old players will know the island by its look, and a bracket gives the GM the place and the day.
// The cold open is sealed (C121): the meaning holds, and the Boss re-seals it once the page follows.
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const problems = [];
const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
const lines = lf(raw).split('\n');
const a = lines.findIndex((l) => l === '### Cold open · First light');
const b = lines.findIndex((l) => l === '### Scene 1 · The Mind\'s Eye');
if (a < 0 || b < 0 || b < a) problems.push('the cold open not found');
const old = lines.slice(a, b).join('\n');

// paragraphs kept word for word are lifted from the file, so that nothing kept can drift
const keep = (start) => {
  const i = old.indexOf(start);
  if (i < 0) { problems.push(`kept paragraph not found: ${start.slice(0, 50)}`); return ''; }
  const j = old.indexOf('\n\n', i);
  return old.slice(i, j < 0 ? old.length : j);
};
const P = (text) => wrap(text);
const item = (text) => wrap(`- ${text}`, '  ');

const section = [
  '### Cold open · First light',
  '',
  keep('*Five minutes · two hundred years before'),
  '',
  keep('The first evening begins on the From Up Here painting'),
  '',
  P('It is first light, on the longest day of the year. An island lies in a warm sea, green and gold, with a spine of hills and white roads between its villages. The roads are empty. In the fields the wheat lies flattened in long curves, as if a great hand had smoothed it the wrong way. Here and there a village has lost its roofs, and a church its tower.'),
  '',
  P('For seventeen days a storm has crossed this island under a clear sky. It was a wheel of light and wind as tall as a hill, turning on itself and roaring like a forge with its doors thrown open. It tore hedges out by the roots, and it changed its road without warning. The priests and wizards who tried to hold it had to stand close to do it, and it dragged them in, one after another. This morning the island is still.'),
  '',
  P('Across the fields stands a city so big that its walls run out of sight in both directions. Above the walls rise more towers than anybody could count, and on every one of them the bells are ringing, all at once. For seventeen days nobody could hear them over the storm.'),
  '',
  P('Under the walls, in the fields, there is a crater. Beside it a temple stands with its doors open and its garden burned black. The crater is still warm. The ground in it has turned to glass, smooth and dark, and the dawn lies on it like water.'),
  '',
  P('(Where and when, for you. It is the Isle of Kortos, on the twenty-first of Sarenith, 4721, and the city is Absalom; the temple is Sarenrae\'s, where she held the rift (Part One, section 8). Nobody says either name. The four old players knew this island in their own campaign, and may know it by its look: let them, and say nothing.)'),
  '',
  keep('Six people are standing on the rim.'),
  '',
  keep('(The two came out of the rift at noon the day before'),
  '',
  keep('The one in horsehide goes down into the crater alone.'),
  '',
  P('**Steve\'s five lines.** Steve, who played him in your old campaign, has been asked beforehand, and has five lines on a screen that nobody else can see (Handout · Steve\'s five lines). These are their words:'),
  '',
  item('Go down.'),
  item('Find what is left of it.'),
  item('Pick it up.'),
  item('Look back at your friends.'),
  item('Put it in your coat.'),
  '',
  P('Steve says aloud, in his own words, what the gnoll does at each line. That is all he is asked to say. He may play it however he likes and add one thing of his own, and whatever he adds is true from then on.'),
  '',
  keep('What is left is at the very bottom, in the glass:'),
  '',
  keep('Then the opening titles play, and Scene 1 begins:'),
  '',
  P('(Why it opens here. It is a cold open of pure mystery, told by you, which asks nothing of your two new players and nothing of anybody but Steve, who has his five lines in advance; everybody plays a recruit by the end of Scene 1 (D99). It ends on the discovery of something crucial, and then the story moves to Kurose. The bead is that discovery for four reasons (D167). It is a mystery to all six of your players, because your old table never played these days: their campaign ended before the last portal. It turns the first words of Scene 1 into a cover story, because the table has just watched one of the four heroes put the rift in his pocket. The two who stand apart are your two new players\' own characters from the past, shown to them most of a year before they know it. And it is the campaign\'s last picture as well as its first: that bead is the door that everybody comes home through.)'),
  '',
  keep('(What it is, for you. It is what was left when the flower was broken:'),
  '',
  keep('(Why the four kept it, even from the council (D167).'),
  '',
  '(Ways it can go, and what to do.',
  item('**Steve goes beyond the lines.** Whatever he adds, the bead ends in the coat, because it is in the coat for two hundred years. If the gnoll speaks, he names nobody, and says nothing of what the bead is.'),
  item('**An old player says a name aloud.** Four of your players will know their old characters by their shapes. It costs little: the founders are famous, and the mind\'s eye keeps their names back for effect, not as a secret. Ask your old players beforehand to keep the names to themselves if they can, and let it go if they cannot.'),
  item('**A new player asks who they are, or where this is.** The answer is: you will see.)'),
  '',
  keep('The opening titles come between this and Scene 1, kept, and made new (D165).'),
  '',
  '**To run it.** Five minutes.',
  '',
  item('**Levers.** None for the table. For one player: how a gnoll picks up the end of the world.'),
  item('**Landings.** *What Steve added,* if anything: write it down. It is read again in Flashback 8, and wherever the bead is next seen.'),
  keep('- **Kept back.** Names, the bead and the place:'),
  '',
  keep('**The mechanics.** An arrival, told by the GM'),
  '',
].join('\n');

// the mechanics card is kept whole: lift it from its heading to the section's end
const mech = old.indexOf('**The mechanics.** An arrival, told by the GM');
// what Steve adds is said once, in the text: the handout's line keeps only what the handout does
const card = mech < 0 ? '' : old.slice(mech).replace(/\n+$/, '')
  .replace('A key: the gnoll\'s few moments, which Steve plays, and what he adds is true from then on.', 'A key: the gnoll\'s few moments, which Steve plays.');
if (!card.includes('A key: the gnoll\'s few moments, which Steve plays.')) problems.push('the handout\'s line was not trimmed');
const built = section.replace(/\*\*The mechanics\.\*\* An arrival, told by the GM[^\n]*(\n(?!\n)[^\n]*)*\n$/, `${card}\n`);
if (!built.includes('- **Pays.** Nothing in the rules. The cold open pays wonder')) problems.push('the mechanics card was not carried whole');
for (const gone of ['weir', 'Steve is not at the table', '(On purpose.', 'in his way']) if (built.includes(gone)) problems.push(`still there: ${gone}`);
if (built.split('\n').some((l) => l.length > 114)) problems.push('a line over 114 characters');

if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
const edition = `${ROOT}archive/editions/DEPTH.before-cold-open-c158.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
lines.splice(a, b - a, ...built.split('\n'));
const text = lines.join('\n');
writeSafe(DEPTH, /\r\n/.test(raw) ? text.replace(/\n/g, '\r\n') : text);
console.log('  DEPTH.md');
console.log('Now: node tools/plot.mjs check');
