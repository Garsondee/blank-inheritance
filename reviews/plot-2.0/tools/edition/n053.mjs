// N053, her red mark on the Induction: "walk first" said plainly, and Nozomi did not refuse a call-up. She answered
// hers a year ago, and walked out of a service she was already in. And why one pilot leaving brings a whole intake
// forward: the island moved everybody up a rung. The ledger first, then DEPTH.md. Every change or none, file by file.
// Run once: node tools/edition/n053.mjs, then node tools/edition/rewrap.mjs.
import { edit } from './edlib.mjs';

edit('ledger/cards.md', [
  {
    name: 'nozomi: said plainly',
    find: 'is: The pilot who was meant to walk first this spring: the leader of Section Four. She looked at the sky through a lens that the Young One lent her, and refused the draft. She conducts the night tram on the temple line.',
    to: 'is: The best pilot of last year\'s intake, and the leader of Section Four, who was to be the first of her year in a fighting machine this spring. She looked at the sky through a lens that the Young One lent her, handed in her brassard, and walked out. She conducts the night tram on the temple line.',
  },
]);

edit('ledger/plan.md', [
  {
    name: 'plan: The one who said no',
    find: 'looked at the sky and would not walk a gun under it.',
    to: 'looked at the sky and would not take an armed machine out under it.',
  },
]);

edit('ledger/corrections.md', [
  {
    name: 'X-nozomi-walked-out',
    find: '## X-proof-minutes · The two at the Proof were strangers',
    before: '## X-nozomi-walked-out · Nozomi walked out of a service she was already in\nbad: refused the draft | a refused draft | meant to walk first | walk a fighting machine first\nwhy: N053. "Walk first" was a needlessly mysterious way of saying that she was to be a pilot, and nobody can lead Section Four and also be refusing a call-up. She answered hers a year ago; she handed in her brassard and walked out.\n\n',
  },
]);

edit('DEPTH.md', [
  {
    name: 'P1.15: why the date was brought forward',
    find: 'Its reporting date has been brought forward, because the pilot who was meant to walk first this spring went to a magic show, and has refused the draft.',
    to: 'Its reporting date has been brought forward two weeks, because the best pilot of last year\'s intake went to a magic show, and walked out.',
  },
  {
    name: 'Induction: Nozomi, said plainly',
    find: '(Why it was brought forward. A pilot called Nozomi was meant to walk first this spring. She led Section Four, the best section on the island. She went to one of Cicada\'s magic shows, and at the end of it somebody she trusted put a lens in her hand. She saw what is in the sky, and refused the draft. The Directorate needs a full intake two weeks sooner than it planned. Your players can find her in Chapter Two, conducting a tram.)',
    to: '(Why it was brought forward. Nozomi led Section Four, the best section on the island, and she was the best pilot of last year\'s intake: this spring she was to be the first of them in a fighting machine. She went to one of Cicada\'s magic shows, and at the end of it somebody she trusted put a lens in her hand. She saw what is in the sky. The next morning she handed in her brassard, and walked out over the causeway. So the island moved everybody up a rung to fill the gap: Section Four onto harbour patrol a year early, and the drains down to the next intake, which it now needs two weeks sooner than it planned. Your players can find her in Chapter Two, conducting a tram.)\n\n(Yours since 22 November (N053): that it is said plainly, and that she is not refusing a call-up, because she answered hers a year ago. She has walked out of a service she was already in. Mine ◇: why one pilot leaving brings a whole intake forward.)',
  },
  {
    name: 'The one who said no: the notice',
    find: 'REFUSED THE DRAFT, and a name. Nozomi was the leader of Section Four, the best pilot of her year, and the one chosen to walk a fighting machine first this spring.',
    to: 'REFUSED SERVICE, and a name. Nozomi was the leader of Section Four, the best pilot of her year, and the one chosen to be the first of her year in a fighting machine this spring.',
  },
  {
    name: 'The one who said no: the court',
    find: 'A refused draft is a matter for the Harbour Court, the provost has her name, and there is a small reward.',
    to: 'Refusing service is a matter for the Harbour Court, the provost has her name, and there is a small reward.',
  },
]);
