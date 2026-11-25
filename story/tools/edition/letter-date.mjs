// The letter's printed reporting date (23 November, the Boss's small ask, mine): the original day, two weeks after
// Moonday next. Moonday next falls in mid-Pharast 4921 (the Mind's Eye's day is "a year next month" from the nineteen
// bells of 14 Gozran 4920), so the printed date is the 27th of Pharast. Every change or none.
import { edit } from './edlib.mjs';
edit('DEPTH.md', [{ name: 'the printed date', find: '~~[the printed date]~~', to: '~~the 27th of Pharast~~' }]);
