// The profiles (D188), third pass, 25 November 2026. S-hyuck is Hyuck's own secret, how he has lived two hundred
// years, but its title named "a gnoll" and its holders "the founders", so his profile did not find it, and it was
// told whole nowhere. Its title now names him, as "Manako founded Cicada" names Manako; nothing else changes.
import { edit } from './edlib.mjs';

edit('ledger/secrets.md', [
  { name: 'S-hyuck\'s title', find: '## S-hyuck · How a gnoll lives two hundred years', to: '## S-hyuck · How Hyuck, a gnoll, lives two hundred years' },
]);
