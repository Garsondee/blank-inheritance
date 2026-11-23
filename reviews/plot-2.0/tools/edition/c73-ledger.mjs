// C73 and D159: her note that the From Up Here painting is the landing scene and still opens the adventure; and Q17
// and Q18 brought up to date by the cold open's narrative pass (23 November). Appends the two records, rewrites the
// two questions' asks, options and recommend lines, and refuses if anything is not exactly where it should be.
// Run once: node tools/edition/c73-ledger.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

const C73 = `## C73 · The landing scene shows the From Up Here picture, which also opens the adventure
when: 23 Nov 2026
where: written to the Boss Agent while it moved the line on, after it had chosen a plain module lobby as the landing scene; relayed to the Plot Agent
summary: She would like the landing scene to be the graphic used for From Up Here, which is still the scene used at the very start of the adventure too. It shows the whole city and the artificial island, it is pleasant to look at, and it will be fine as a landing page.
words: 2026-11-23 · the landing scene shows the From Up Here picture, which also opens the adventure
did: D159. Squared with D140 in the cold open's narrative pass (scenes/B1.C1.E1-cold-open-first-light.md): what D140 cut was the long speech, never the picture, and DEPTH.md already begins the Mind's Eye from very high up over the From Up Here painting, her own hand-painted version (ART.md). So the table gathers on the painting (the landing, which is the Stagecraft and Scene Agent's); the cold open leaves Kurose for five minutes, at a meta place; and the Mind's Eye begins from very high up over the same painting, now the story's first picture of Kurose, and drops into its glimpses. DEPTH.md says so at the cold open's and the Mind's Eye's editions.
status: done
`;

const D159 = `## D159 · The From Up Here painting is the landing, and the first picture of Kurose
says: The landing scene, where the table waits, is the graphic used for From Up Here, which is still the scene used at the very start of the adventure. In her words, "It shows the whole city and the artificial island, it's pleasant to look at, it'll be fine as a landing page." So the first evening runs: the table gathers on the painting; the cold open leaves Kurose for five minutes; then the Mind's Eye begins from very high up over the same painting, now the story's own first picture of Kurose, and drops into its glimpses. D140's single View from Above was a picture and a long speech: the speech went, and the picture stays.
topic: method
from: C73
in: B1.C1.E1/cold-open-first-light, B1.C1.E1.S1
status: fixed
`;

const Q = {
  'Q17 · Which discovery the cold open ends on': {
    asks: "asks: The first evening opens with a cold open of pure mystery, as you asked (D99): five minutes, told by you, with one old player prepared, ending on the discovery of something crucial before the story moves to Kurose. Since 23 November it sits between the From Up Here painting, where the table gathers, and the Mind's Eye, which begins over the same painting (D159). I wrote it as the morning the first rift was crushed, at Absalom, two hundred years ago. Six figures stand on the rim of a glass crater: the four founders, and the two strangers who came out of the rift the day before, who are your two new players' future flashback characters. The gnoll, Steve's Hyuck, goes down alone, picks up a dark bead with a violet heart (the rift, crushed, with everybody it took still behind it), looks back, and puts it in his coat. Nobody is named, and the next words the table hears, on every kitchen wireless, are the city's version: four heroes closed it. Three things have changed since 17 November. The Mind's Eye now shows the same gnoll twice within twenty minutes, as the harbour's bronze statue and as the Test Pilot falling off a badly painted machine, so the bead pays inside the first hour. The Mind's Eye also tells Whale Night, with the statue and the paper whales, so the crest would repeat it. And the jar would show the old man by the open window as a young chemist with an eye hanging over him, twenty minutes before the table sees him old, which gives away Cicada's founder on the first evening. If it is the bead, two things go with it. Steve's line Look back at your friends becomes Look back, so that whom he looks back at is his to choose (FOUNDERS.md, 11.6). And the reason the four kept the bead even from the council that had just chosen silence: that silence said nobody could be reached, a door to thousands of living people could not survive it, and the council or the church would have had it destroyed, so the four kept it for the day the door could be opened.",
    options: 'options: A: the bead in the crater, with Look back, and the reason the four kept it · B: the crest: the morning after Whale Night, one of the four unbolts a brass crest from a gun, reads the name under it, and bolts it back on · C: the jar: a laboratory forty-two years ago, a careful young chemist, and a thread with an eye at its tip hanging over a jar · D: something of your own',
    recommend: 'recommend: A, more firmly than on 17 November. It is a mystery to all six of your players, because your old table never played that morning. It pays twice in the first hour and again on the third morning at the range, it makes the city\'s first words a cover story, and it is the campaign\'s last picture as well as its first: the door that everybody comes home through, which in the end he has to give up.',
  },
  'Q18 · Whether the two come out with their memories': {
    asks: "asks: The two strangers on the rim in the cold open are your two new players' flashback characters: two of the finest mages of 4721, taken by the rift, brought out by the four at the Proof, kept ageless by the Council since 4726, and alive in 4921. Their players first play them at the Proof, Flashback 1, at the end of Book One, most of a year in. You wondered whether they might come out of the rift with amnesia, on sheets made for them (D99). The hurry that idea answered is gone: the cold open asks nothing of the two players, and the Proof is a year away. The cold open's one detail about the two, that they keep looking at their own hands, works either way. Three things are new since 17 November. Part One, section 9, keeps the two on a leash because they know the worst secret in the world, which would break if they remembered nothing; FOUNDERS.md, 11.6, mends it with one word: they are the worst secret in the world, two people who walked out of a rift alive, whatever they remember. Part One, section 8, says that nobody now alive can say why two names were cut out of the monument, though the four, the two, the Council and Rand all know that two of the taken came out; at its edition it will say that nobody who reads the names aloud can say why. And under B, who the two were before is known to the Council, which identified them and cut their names, while the four met them as strangers. For the Proof the two would be handed casters of about level eight, the level of your old table, on short sheets made beforehand (FOUNDERS.md, 11.6): their players' to make under A, yours under B.",
    options: 'options: A: they remember, and their players make them, as the Proof is written · B: they come out remembering nothing, on sheets that you make, and who they were is one of the campaign\'s mysteries · C: ask the two players which they would rather, when the Proof is near and not before, because the cold open has shown them their characters without telling them',
    recommend: 'recommend: C, leaning to B. They are those players\' characters, so it is their call, asked late enough not to spoil the cold open. But B gives two people who never played the old campaign a secret of their own inside it, which is the thing they lack, and with the leash mended it costs nothing.',
  },
};

function append(rel, id, record) {
  const file = path.join(ROOT, rel);
  const text = fs.readFileSync(file, 'utf8');
  if (new RegExp(`^## ${id} `, 'm').test(text)) throw new Error(`${id} is already in ${rel}: claim another number`);
  fs.appendFileSync(file, `${text.endsWith('\n') ? '' : '\n'}\n${record}`);
  console.log(`${rel}: ${id} appended`);
}

function rewriteQuestions(rel) {
  const file = path.join(ROOT, rel);
  const text = fs.readFileSync(file, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(eol);
  for (const [heading, fields] of Object.entries(Q)) {
    const at = lines.findIndex((l) => l === `## ${heading}`);
    if (at < 0 || lines.indexOf(`## ${heading}`, at + 1) >= 0) throw new Error(`${heading}: not found exactly once`);
    let end = lines.findIndex((l, i) => i > at && l.startsWith('## '));
    if (end < 0) end = lines.length;
    for (const key of ['asks', 'options', 'recommend']) {
      const hits = [];
      for (let i = at + 1; i < end; i++) if (lines[i].startsWith(`${key}: `)) hits.push(i);
      if (hits.length !== 1) throw new Error(`${heading}: ${hits.length} "${key}:" lines, expected one`);
      lines[hits[0]] = fields[key];
    }
    console.log(`${rel}: ${heading.split(' · ')[0]} brought up to date`);
  }
  fs.writeFileSync(file, lines.join(eol));
}

append('ledger/notes.md', 'C73', C73);
append('ledger/decisions.md', 'D159', D159);
rewriteQuestions('ledger/decisions.md');
