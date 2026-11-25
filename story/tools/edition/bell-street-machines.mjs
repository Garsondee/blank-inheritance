// Bell Street's garrison line, said plainly. "Six machines are outside the mile" read as the garrison's own machines:
// the Map Agent asked, while it was siting the tram depot (22 November). The machines are the six's, walked into the
// city against orders (Getting there first). The garrison at the depot is Arima's soldiers. Every change or none.
// Run once: node tools/edition/bell-street-machines.mjs, then node tools/edition/rewrap.mjs.
import { edit } from './edlib.mjs';

edit('DEPTH.md', [
  {
    name: "Bell Street: the six's machines, not the garrison's",
    find: 'under Lieutenant Arima. Six machines are outside the mile, and he is the treaty.',
    to: "under Lieutenant Arima. The six's machines are outside the mile, and he is the treaty.",
  },
]);
