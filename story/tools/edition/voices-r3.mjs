// R3, the reaction pass after the rewrite (PROTOCOL section 12; the third sweep's voices.md medium, aa418704): every
// voice of Episodes One and Two asked again for both roads out of First Contact, since DEPTH.md now plays the table
// that obeyed as fully as the table that went. Where a voice's field differs by road it holds both halves, in
// DEPTH.md's own labels and, wherever DEPTH.md has them, its own words. A field that is the same on both roads stays
// one sentence. One line per field. Every voice it moves goes to as-of: R3. Then the one change to the story that the
// pass's objections asked for (the landlord's road, in The world answers), by section 10a.
import fs from 'node:fs';
import { ROOT, lf, writeSafe, edit } from './edlib.mjs';

const W = '*If they went:*';
const O = '*If they obeyed:*';
const S = '*If some of each:*';

const R3 = `## R3 · After the rewrite: both roads out of First Contact
when: 25 Nov 2026
covers: B1.C1.E1, B1.C1.E2, B1.C2.E3, B1.C2.E4
assumes: The two episodes as DEPTH.md now plays them, on both roads out of the third day: the six went against the order, or obeyed and withdrew while the waterfront was hit (facts.md 8.11 to 8.14). If some of each, every voice answers each recruit by name, by the half that recruit took, as the Hearing rules on each. The second sweep's fixes are in: the harbour mile's standing leave born within a week, and a machine on the waterfront seen from the garrison's steps (facts.md 8.33).
found: R1 and R2 had asked every voice about the table that went. Seventeen answer the table that obeyed differently, and now say both, nearly all in DEPTH.md's own words: the Deputy Director, the Lance, Vetch, Section Four, Wren, Brack, the Test Pilot, the garrison, the mayor, the papers, Bell Street, the Day Board, Dame Sabine, Mr. Kudo, Manako, the Young One and the landlord, with the Soldier's and the Test Pilot's stale words mended on the way. The rest answer the same on either road: what they saw (the bells, the grey, the fitter passed by, the Lance late) did not depend on it. On the table that obeyed, nobody thanks the six, Vetch is nearly pleased, and the city asks where the island was.
objections: Mr. Pell would not call six recruits who stood on the shore heroes; he says what the tug yard says of him, that the mayor would like the city to forgive them, and a raid is a good way to start, and The world answers now says so. The knight would not tell the hall that the six kept her company alive if they stood on the shore; on that road she speaks only of the drain. Mr. Kudo would not write to six recruits for the ferry's sake if they never went near it; he writes because they are the last people he has not written to. Captain Oshiro's never gave a reason that holds on one road only ("they did the Lance's work"); what she would not do is the same on both, so the reason goes.
wrote: B1.C2/the-world-answers`;

// id -> { field: new line value }. Only what moves by road, or a stale word met on the way.
const UPDATES = {
  'V-takamine': {
    knows: `Everything the Plot Room logged. ${W} that six recruits disobeyed. ${O} that six recruits obeyed him, and that the waterfront was hit. That the things stood up after the guns fired is in no report yet.`,
    says: `I have two boxes for a thing in the sky, and I ticked the smaller one, aloud, in front of the people it concerns. ${W} I will not punish six recruits for being right, and I will not reward them for disobeying. So I keep them busy, I keep them off a firing point, and I read what they write. ${O} I will not punish six recruits for obeying me, and the city will not forgive them for it. I can at least see that they are not wasted.`,
  },
  'V-lance': {
    never: 'Ask for the recruits to be broken.',
    says: `For twenty years I have trained for one morning. When it came, the count was nought, and I was ashore drinking tea, by order. ${W} I will not have those six punished: they did my work. I will have them in my ready room, and they will tell me how those things move. ${O} They did what I would have been ordered to do, and I would have hated it as much. They were closest. They will tell me how those things move.`,
  },
  'V-vetch': {
    knows: `That he gave a lawful order on an open net. ${W} that his section ignored it in front of the island. ${O} that his section obeyed it, and that nobody in the mess will say so.`,
    says: `${W} Every officer in the mess heard it. The Deputy Director has ruled, so I say nothing. But I can still work them until they are too tired to be heroes. I would confine them to the island, if every errand that takes them off it did not come from above me. ${O} My section obeyed a lawful order on an open net. Nobody in the mess will say so, but I will.`,
    next: `Reissues the roster, with additions. Gives them the registry's sack of letters to sort, because it came from above him. Hates every request for them that comes from above. ${O} is, for one fortnight, nearly pleased with them.`,
    sway: `No. ${W} he was overruled in front of the island, and nothing they say this fortnight mends it. ${O} nothing they say adds to what he gained.`,
  },
  'V-four': {
    says: `The officer says that her section obeyed, in good order, and that it was the right order: if recruits can do this by accident, second-years can do it by drill, and she asked for the duty before anybody else could. ${W} The leader says that they did nothing wrong, and nobody will ever say so. ${O} Kage says it for the whole mess: so Nine are as good at standing still as we are. Nobody in Section Four is jealous, and nobody is friendly either.`,
  },
  'V-wren': {
    says: `I will tell them what I can see. The day I tell them what to do, they stop looking. ${W} I asked for them. They are the only pilots who have been in front of one, and they heard me. ${O} They were closer than anybody, and they heard me. They will be closer next time.`,
    next: 'Keeps a contact log, and asks for them on either road. Reads the book aloud at the Point, and then says that she has nothing further.',
  },
  'V-brack': {
    knows: `${W} What six diggers look like after three of those things. ${O} That six machines came home whole, and not what those things do to a hull they have not touched.`,
    says: `${W} Six came home bent, and all six came home. Nothing of theirs walks for five days. They can have the shop while they wait. ${O} Six came home whole, and I do not know what those things do to a machine they have not touched. Nothing of anybody's goes out until I have looked.`,
    next: `Keeps the six on foot for the first week. Gives the machines back for the Point. ${O} every machine on the island goes through her shop that week, theirs first, so the first week is on foot either way.`,
    sway: `No. ${W} she mends what is bent, in the order that it was bent. ${O} she looks at every hull on the island, theirs first.`,
  },
  'V-test-pilot': {
    knows: `${W} The whole fight. He watched it from the far end of the range. ${O} The whole morning, from the far end of the range: he watched them withdraw on a lawful order while three things walked up the waterfront.`,
    says: `${W} Six pups in the island's leftovers fought three of whatever those are, and all six came home. I want to see them do it again, on purpose. ${O} Six pups did as they were told. I want to see whether they can do anything else.`,
    next: `Sits in their machines at night, while they are in the shop. Leaves claw marks. Teaches them in Chapter Three: ${W} as people who have already broken the rules once. ${O} the fall first, because it is the one the manual forbids most. ${S} the ones who went first, and the ones who obeyed hardest, and he tells them they were all right.`,
    sway: `${W} How they fought on the third day. It is why he has decided that they are worth teaching. ${O} How they stood back. He wants to see whether they can do anything else, and that is why he teaches them.`,
  },
  'V-arima': {
    knows: `That last spring the garrison sealed the city on the Directorate's word, for nothing. That this spring something came, and the Directorate calls it nothing. ${W} If one of the six put a machine on the waterfront, to lift the tram clear or stand in the street, he watched it from the garrison's steps. ${O} No machine of theirs left the island's shore.`,
    next: `Grants the standing leave for the harbour mile within the week, and renews it in person. ${W} If a machine stood on the waterfront and the six tell him so plainly, the leave is born of it; if they deny it, he writes the denial down, and the leave comes a week later, to the letter. Is at the Point with a notebook.`,
    at: 'B1.C1.E2.S9, B1.C2.E3.S8',
  },
  'V-mayor': {
    says: `This city lives on its harbour. ${W} Find me those six for a photograph, and find me something they can do about the gangs. ${O} Find me six recruits the city can forgive, and give them something to do about the gangs.`,
  },
  'V-papers': {
    says: `A cult made them. The island's own guns woke them. The prophecy has begun, and the gods have been silenced. And where was the Lance? ${O} And where was the island?`,
    next: `Reporters at the causeway gate. ${W} A name for the six: the Navvies. ${O} No name for them at all, which is worse, and a photograph of the waterfront after, with six machines standing on the island's shore.`,
    sway: `Spoke, the city has a face and a sentence for them. ${W} and the Slope likes them a step better. ${O} and what they say is read as an excuse, or as an apology, and printed as one.`,
  },
  'V-bell-street': {
    next: `A queue of lightermen in Bell Street, ten yards from a tram pole with flowers on it. ${O} The queue is longer and angrier: the waterfront was hit, and the uniforms in front of them stood on the shore.`,
  },
  'V-day-board': {
    knows: `${W} That thirty of them charged one, and that it followed them into a crowd. ${O} That they fought the waterfront's thing alone, while the island's machines stood on its shore, and that the hall has its own dead to count.`,
    says: `The hall-master says: triple rate, three clients, one job, and every sword in my hall has now seen what it came for. ${W} The knight says: they told me to hold my company back, and nobody in it died. The captain says: it came apart, and a thing that comes apart can be killed. ${O} The knight speaks only of the drain. The captain says that the island watched, and half the hall believes him.`,
    next: `Three companies take the same job. One arrests a seal. The knight says, to anybody, what the six did for her, or did to her. ${O} The quarrel is harder to end: one sentence will not do it, and a good speech must.`,
  },
  'V-sabine': {
    next: `Doubles the guard. Drills. Asks to lead whoever the hill sends to the next one. ${O} Asks the six, at her door, why the island's machines stood on the shore while her champions went down the steps with steel and nothing else, and listens to the answer.`,
  },
  'V-kudo': {
    knows: `Who kept that ferry afloat: he sold the tickets for it. ${W} Whether it was them, by the road they took. ${O} That it was not the island.`,
    says: `I sold the tickets for that ferry. I have written to everybody else about my daughter. I am going to write to them, and then I am going to stand at their gate.`,
  },
  'V-manako': {
    sway: `Whoever was given his number, and what they say to him at the tea house. An honest answer to his question earns an honest answer to theirs. ${W} He asks: No bell rang. You were there. Did it seem to you like something the gods ought to have warned us of? ${O} He asks: You were there, and you stood back. Did it seem to you like something that meant us harm?`,
  },
  'V-soldier': {
    says: 'They put first-years into old works machines with live rounds, and let them fire into the sea. Somebody is going to be killed, and it will be one of ours or one of my old pupils. I will not have either. Nobody of ours lets go of the grey near a crowd.',
  },
  'V-young-one': {
    says: `${W} They are not cruel. They did what the net told them to do. I am going to stay close to them, and find out whether they can be told. ${O} They did what the net told them to do, and that was to go. I want to know whether they would have fired.`,
  },
  'V-landlord': {
    says: `Every court in the world will have read about the third by the end of the week, and the order book knows it already. ${W} And the city has six new heroes, whom the mayor will lend to anybody with a tidy grievance. ${O} And the mayor has six recruits whom he would like the city to forgive, and a raid is a good way to start.`,
  },
};

const file = `${ROOT}ledger/voices.md`;
const lines = lf(fs.readFileSync(file, 'utf8')).split('\n');
const done = new Set();
let cur = null;
for (let i = 0; i < lines.length; i++) {
  const h = lines[i].match(/^## (V-[a-z-]+) · /);
  if (h) { cur = UPDATES[h[1]] ? h[1] : null; continue; }
  if (/^#/.test(lines[i])) { cur = null; continue; }
  if (!cur) continue;
  const m = lines[i].match(/^([a-z-]+): /);
  if (!m) continue;
  const field = m[1];
  if (field in UPDATES[cur]) { lines[i] = `${field}: ${UPDATES[cur][field]}`; done.add(`${cur}.${field}`); }
  if (field === 'as-of') { if (lines[i] !== 'as-of: R2') throw new Error(`${cur}: as-of is ${lines[i]}`); lines[i] = 'as-of: R3'; done.add(`${cur}.as-of`); }
}
const want = Object.entries(UPDATES).flatMap(([id, f]) => [...Object.keys(f), 'as-of'].map((k) => `${id}.${k}`));
const missing = want.filter((k) => !done.has(k));
if (missing.length) throw new Error(`not found, nothing written: ${missing.join(', ')}`);
let text = lines.join('\n');
const anchor = '\n\n# The island\n';
if (!text.includes(anchor) || text.includes('## R3 ·')) throw new Error('R3 anchor missing, or R3 already there');
text = text.replace(anchor, `\n\n${R3}${anchor}`);
writeSafe(file, text);
console.log(`ledger/voices.md: ${Object.keys(UPDATES).length} voices moved to R3, ${done.size} fields set, and the R3 record written.`);

// The story, by section 10a: the objection that changed the plan.
edit('DEPTH.md', [
  { name: "The world answers: the landlord's road",
    find: 'And the city has six new heroes, whom the mayor will lend to anybody with a tidy grievance.*',
    to: "And the city has six new heroes, whom the mayor will lend to anybody with a tidy grievance.* *If they obeyed:* *And the mayor has six recruits whom he would like the city to forgive, and a raid is a good way to start.*" },
]);
