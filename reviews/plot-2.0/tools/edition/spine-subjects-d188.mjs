// The spine's events name who does them (D188), 25 November 2026.
//
// Eighteen events opened on He, She, It, They or His. In the spine's own order each is clear; read alone, in a brief or
// in a profile's life, it is not ("He finds a hill mitflit" in Evangeline's life is Baldwin), and an event that does
// not name its person is not found by the name test, so Baldwin's life lacked the Ban, the weaponsmiths, the
// forty-one and Evangeline, and Manako's the jar, the lens and Shigure-an. Each now opens with its subject, in the
// words DEPTH.md uses; nothing else in the event changes, and no fact.
import { edit } from './edlib.mjs';

edit('ledger/spine.md', [
  { name: 'Acavna strikes', find: 'what: She strikes. It reads as defence.', to: 'what: Acavna strikes. It reads as defence.' },
  { name: 'the buried ship calls', find: 'what: It begins to call for its sister, and has never stopped', to: 'what: The buried ship begins to call for its sister, and has never stopped' },
  { name: 'the camp on the black island', find: 'what: They go straight to the black island,', to: 'what: The nine thousand go straight to the black island,' },
  { name: 'two more heirs', find: 'what: His son and his son\'s son are each brought to the stone', to: 'what: The son of the head of the house of Baldwin, and his son\'s son, are each brought to the stone' },
  { name: 'Baldwin reads the stone', find: 'what: He lays his hand on the stone, aged twenty.', to: 'what: Baldwin lays his hand on the stone, aged twenty.' },
  { name: 'the weaponsmiths, title', find: '## E-collecting · He collects weaponsmiths', to: '## E-collecting · Baldwin collects weaponsmiths' },
  { name: 'the weaponsmiths', find: 'what: He tightens the family\'s hold on the clan,', to: 'what: Baldwin tightens the family\'s hold on the clan,' },
  { name: 'Sarenrae\'s arm', find: 'what: It reaches the holy ground of a temple of Sarenrae.', to: 'what: The rift reaches the holy ground of a temple of Sarenrae.' },
  { name: 'the first machine, title', find: '## E-first-machine · Her first walking machine', to: '## E-first-machine · Anabala\'s first walking machine' },
  { name: 'the first machine', find: 'what: Her first walking machine works the wreck on Kortos', to: 'what: Anabala\'s first walking machine works the wreck on Kortos' },
  { name: 'the Ban', find: 'what: They catch him in the act, with a second engine half built.', to: 'what: The four catch Baldwin in the act, with a second engine half built.' },
  { name: 'the Ban, its line', find: 'line: The four catch him red-handed. The Council can only banish him.', to: 'line: The four catch Baldwin red-handed. The Council can only banish him.' },
  { name: 'the forty-one, title', find: '## E-old-hands · He wakes the forty-one', to: '## E-old-hands · Baldwin wakes the forty-one' },
  { name: 'the forty-one', find: 'what: He wakes the forty-one, crudely,', to: 'what: Baldwin wakes the forty-one, crudely,' },
  { name: 'Evangeline found, title', find: '## E-evangeline-found · He finds Evangeline', to: '## E-evangeline-found · Baldwin finds Evangeline' },
  { name: 'Evangeline found', find: 'what: He finds a hill mitflit of a hundred and thirteen', to: 'what: Baldwin finds a hill mitflit of a hundred and thirteen' },
  { name: 'Evangeline hired', find: 'what: She is apprenticed to the instrument makers on the Slope,', to: 'what: Evangeline is apprenticed to the instrument makers on the Slope,' },
  { name: 'Inert 12 opened', find: 'what: He is handed a shelved jar that nobody senior wants.', to: 'what: Manako is handed a shelved jar that nobody senior wants.' },
  { name: 'the jar, title', find: '## E-jar-taken · He takes the jar home', to: '## E-jar-taken · Manako takes the jar home' },
  { name: 'the jar', find: 'what: He has taken the jar.', to: 'what: Manako has taken the jar.' },
  { name: 'the lens', find: 'what: He treats a lens, and sees the whole sky full of eyes.', to: 'what: Manako treats a lens, and sees the whole sky full of eyes.' },
  { name: 'the congress', find: 'what: He asks to present at a scientific congress and is refused.', to: 'what: Manako asks to present at a scientific congress and is refused.' },
  { name: 'Shigure-an', find: 'what: He takes the rooms above his sister\'s shop on the Slope.', to: 'what: Manako takes the rooms above his sister\'s shop on the Slope.' },
  { name: 'ask first', find: 'what: She sees it, and becomes the circle\'s organiser.', to: 'what: Aoi sees it, and becomes the circle\'s organiser.' },
]);
