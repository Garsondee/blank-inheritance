// Intake Medicals, H12 (24 November): a recruit who refuses the needle. The QA Agent's Q2, from its proof of the
// scene: nothing said what the doctor, the Directorate and the note do then. Small, and the Plot Agent's to settle:
// nobody is made to give blood; the doctor writes "deferred" and asks once more at the second queue; the note counts
// only the blood he has; and the story never needs a sample, because the machines answer whoever carries the marker.
// No check, fight or reward changes. Every change or none. Archive DEPTH.md first, then rewrap.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'H12: a recruit who refuses',
    find: '(And the hand. His right hand came off long ago',
    before: "(A recruit who refuses. Nobody is made to give blood. A recruit may refuse the needle, or the screen, and the doctor does not press: *Then not today. It is your arm.* He writes *deferred* on the form in his own hand. That is his to give, and nobody above him hears of it. He sees what a hidden recruit hides without a needle, and still tells them privately (D161), and a made recruit has already told him, on the form. His note counts only the blood he has: the first number is how many came back irregular, the second how many he tested, and a refusal is written after it, *T. Five of five. One declined.* He asks once more, and only once, when Medical takes the island's blood in Chapter Four, at the second queue, and may be refused again. The story never needs that blood. The machines under the tarp in Chapter Four answer whoever carries the marker, needle or not.)\n\n" },
  { name: 'H12: Rand reads any count',
    find: 'the carriers in one section, six of six or five, must be kept together',
    to: 'the carriers in one section, however many the note counts, must be kept together' },
  { name: 'H12: the landing',
    find: 'A hidden recruit has the doctor for a friend, and he keeps their secret always.',
    to: 'A hidden recruit has the doctor for a friend, and he keeps their secret always. *Who refused.* The doctor writes *deferred*, and asks once more at the second queue.' },
  { name: 'H12: cannot happen',
    find: 'and no roll tells the others that a recruit is hiding.',
    to: 'and no roll tells the others that a recruit is hiding. Nobody is made to give blood.' },
]);
