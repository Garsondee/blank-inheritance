// Builds plot-2.0.html from weave-template.html and arcs.json.  Run:  node build-arcs.mjs && node build-page.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const template = fs.readFileSync(path.join(here, 'weave-template.html'), 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(here, 'arcs.json'), 'utf8'));
// "<" is written as an escape so nothing in the data can close the script tag early.
const json = JSON.stringify(data).replace(/</g, '\\u{3c}'.replace('{', '00').replace('}', ''));
if (!template.includes('__DATA__')) throw new Error('weave-template.html has no __DATA__ marker');
const page = template.replace('__DATA__', () => json);

// Check that the inline script parses before writing anything.
const script = page.match(/<script>([\s\S]*)<\/script>\s*$/);
if (!script) throw new Error('no inline script found');
new Function(script[1]);
JSON.parse(page.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]);

fs.writeFileSync(path.join(here, 'plot-2.0.html'), page);
console.log('plot-2.0.html written:', page.length, 'characters;', data.beats.length, 'beats');
