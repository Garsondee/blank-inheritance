// Intake Medicals, a rider on its edition (24 November): the Rules Agent's number for Doctor Mordant's Known by
// (H9): easy (13) at the six's level, GM Core pg. 52. Its "never lies" is given H8's wording. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'Mordant: Known by, easy (13)',
    find: "- **Known by.** Medicine, or Society: the island's staff. ◇ What the staff know of him is learned at an easy DC for the six's level, never at his own, which would hide even that (for the Rules Agent).",
    to: "- **Known by.** Medicine or Society, easy (13), at the six's level, not his: what the island's staff know of him (head of Medical, tells a patient the truth or that he may not say, does everything left-handed). Nothing deeper is learned this way: his level for talk (15) guards the rest." },
]);
