// The eleventh edition, step 5: what the read-back found. Book One's length in the header; the show's opening,
// which repeated Part One's sentences instead of pointing at them; two rumours that said more than the story does.
// Run: node tools/edition/eleventh-fixes-2.mjs
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'Book One\'s length', find: 'Book One is about 56,000.', to: 'Book One is about 66,000.' },
  {
    name: 'the show: point at Part One, do not repeat it',
    find: 'In Minkai showy magic is vulgar. A decent person mends a window with a cantrip, and apologises for doing it in the street. So the city has a guilty pleasure: the back-street show, where an illusionist fills a small room with wonders, and everybody goes home slightly ashamed and tells no one. Handbills are pasted up',
    to: 'Showy magic is vulgar in Minkai, so the back-street show is the city\'s guilty pleasure, as Part One, section 14, says: a small room, an illusionist, an hour of wonders, and everybody home again, a little ashamed. Handbills are pasted up',
  },
  {
    name: 'the show: the custom, said once',
    find: '(What it says. Most people in Kurose have been to one, and nobody discusses the one they went to. It is the custom',
    to: '(What it says. Nearly everybody goes, and nobody says so. It is the custom',
  },
  { name: 'rumour: the price of silence', find: 'A Salt Dog tally costs twice what it did before the third.', to: 'The Salt Dogs\' price for keeping quiet has doubled since the third.' },
  { name: 'rumour: before the range officer is up', find: 'teaches pilots at dawn at the end of the range, and the range officer pretends not to know.', to: 'teaches pilots at dawn at the end of the range, before the range officer is up.' },
  { name: 'rumour: the laundress', find: 'can fold a sheet faster than anybody alive.', to: 'can fold a sheet faster than anybody on the Slope.' },
]);
