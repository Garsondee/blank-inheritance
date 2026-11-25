// Intake Medicals, stage 4 into the gallery (24 November): Doctor Mordant's statblock exists (data/npcs/mordant.json,
// f3d0f5e, the NPC Agent's), so his Statblock line says where it is. No new ◇: N054 asks DEPTH.md to drop who wrote
// what. Every change or none.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  { name: 'Mordant: Statblock',
    find: '- **Statblock.** Wanted: asked of the NPC Agent.',
    to: "- **Statblock.** The NPC Agent's, data/npcs/mordant.json in the repository: NPC Core's Peerless Healer, raised to level 15 and made a skeleton, for talk only (provisional)." },
]);
