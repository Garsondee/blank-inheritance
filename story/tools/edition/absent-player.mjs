// When a player misses an evening (28 November 2026; her talk with the live-play agent, design/watcher-live-play.md
// section 9): "to keep the group together", the recruit stays with the section, and in the fights it is played for
// its player, as they would play it, by its sheet, spending none of their consumables where it can be helped. The page
// for the players says the GM plays it, never "the Watcher", who in the story is the enemy. Nothing else in DEPTH.md
// leaned on the old line: liberty's "an ordinary night, no boon and no harm" and the allowance's "paid like the rest"
// both still hold for a recruit who stays with the group. The first evening is everybody's, or it is cancelled (C158).
import fs from 'node:fs';
import { wrap, writeSafe, ROOT, lf } from './edlib.mjs';

const DEPTH = `${ROOT}DEPTH.md`;
const raw = fs.readFileSync(DEPTH, 'utf8');
let t = lf(raw);
const from = '- **When you miss an evening.** Your recruit is away on another duty, or kept in by the doctors, and comes to no\n  harm.';
if (t.split(from).length !== 2) { console.error('STOPPED. Nothing was changed.\n  the old line not found once'); process.exit(1); }
t = t.replace(from, wrap('- **When you miss an evening.** Your recruit stays with the group. Tell the GM beforehand, and in the fights the GM plays your recruit for you, as you would play them, by their sheet, and spends none of your consumables if it can be helped.', '  '));
const edition = `${ROOT}archive/editions/DEPTH.before-absent-player.md`;
if (!fs.existsSync(edition)) fs.copyFileSync(DEPTH, edition);
writeSafe(DEPTH, /\r\n/.test(raw) ? t.replace(/\n/g, '\r\n') : t);
console.log('  DEPTH.md');
