// C40, step 3: the plan gets a record for each of the two new parts of How Book One is built, in the order DEPTH.md
// has them, between The people of Book One and How a scene is written here. Every change or none.
// Run: node tools/edition/c40-plan.mjs
import { edit } from './edlib.mjs';

edit('ledger/plan.md', [
  {
    name: 'the two new parts',
    find: '## B1/how-a-scene-is-written-here · How a scene is written here',
    before: '## B1/who-is-from-here-and-who-is-hiding · Who is from here, and who is hiding\nkind: note\n\n## B1/faces-in-the-crowd · Faces in the crowd\nkind: note\n\n',
  },
]);
