// The Mind's Eye's edition, a repair found in the read-back: the casts put crowds "in the painting", against D166
// (the people a scene shows are cards, never painted) and her rule for pictures (a crowd comes out mangled, and is
// felt by its light or its shadow). A crowd is now a few cards, or felt, never painted. D166 says so too. Every change
// or none. Run once: node tools/edition/minds-eye-crowds-fix.mjs, then rewrap, then lock.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'Dawn: the children', find: 'The skipping children are in the painting.',
    to: 'The skipping children are two small cards at the end of the lane, or only their rhyme.' },
  { name: 'Morning: the man on his step, the kite and the loft',
    find: 'The man counting the towers, the kite under the eaves and the pale thing in the loft are in the picture, and are never cards.',
    to: 'The man counting the towers is a card on his step, or only told. The kite under the eaves is in the picture, and the pale thing in the loft is a movement there, never a card.' },
  { name: 'Late morning: the market', find: 'The market is in the painting.',
    to: 'The market is felt, never painted: its roar, and the shadows of its awnings and crates.' },
  { name: 'Afternoon: the two companies', find: 'The two companies are in the painting.',
    to: 'The two companies are two or three cards a side, or only told.' },
  { name: 'Evening: the children, and the far shape',
    find: "The bronze gnoll is a statue, so it is in the painting, with the children at his toe; and the far machine, and the large shape climbing out of it, are in the picture too, never cards.",
    to: "The bronze gnoll is a statue, so it is in the painting, and one small card is a child rubbing his toe. The far machine falling over is a moment on the stage, and the large shape climbing out of it is a small silhouette in that moment, never a card with a face." },
]);
edit('ledger/decisions.md', [
  { name: 'D166: a crowd is a few cards, or felt',
    find: 'The people who stand in a scene are cards on its stage, never painted into its picture.',
    to: 'The people a scene shows are cards on its stage, never painted into its picture, and a crowd is a few cards, or is felt by its sound and its shadows: never painted, as her rule for pictures has it.' },
]);
