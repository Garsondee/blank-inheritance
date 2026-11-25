// art-sizes: which chosen pictures are still at Midjourney's base size and will need upscaling (C31).
//
//   node tools/art-sizes.mjs           print the list
//   node tools/art-sizes.mjs --write   also rewrite ART.md between the art-sizes markers
//
// A picture is "low" when its long side is under 2048 px: Midjourney's grid images are 1536 x 768 (2:1),
// 896 x 1344 (2:3) and 1024 x 1024 (1:1); an upscale doubles them. It reads PNG headers only, so it is fast
// and needs nothing installed. art/ is kept out of git, so the list is only as current as the last --write.

import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

export const LOW_LONG_SIDE = 2048;
export const START = '<!-- art-sizes:start (written by tools/art-sizes.mjs --write) -->';
export const END = '<!-- art-sizes:end -->';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Width and height from a PNG's IHDR chunk. Throws on anything that is not a PNG. */
export function pngSize(buf) {
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIGNATURE) || buf.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('not a PNG');
  }
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

export function isLow({ w, h }, min = LOW_LONG_SIDE) {
  return Math.max(w, h) < min;
}

/** The kind of a picture, from its file name's first word. */
export function kindOf(file) {
  const k = file.split('-')[0];
  return { person: 'People', place: 'Places', scene: 'The city', history: 'History', watcher: "The Watcher's children",
    frame: 'Frames', baldwin: 'Pairs', manako: 'Pairs' }[k] || 'Other';
}

/** [{file, w, h}] -> the Markdown block that goes between the markers. */
export function render(entries) {
  const low = entries.filter((e) => isLow(e)); // not filter(isLow): filter would pass the index as `min`
  const lines = [START, '',
    `${low.length} of ${entries.length} chosen pictures are still at Midjourney's base size (long side under ` +
    `${LOW_LONG_SIDE} px) and will need upscaling before they reach the table. Upscaled: ` +
    `${entries.length - low.length}.`, '',
    '| Kind | Size | To upscale |', '| --- | --- | --- |'];
  const groups = new Map();
  for (const e of low) {
    const key = `${kindOf(e.file)}|${e.w} x ${e.h}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push('`' + e.file.replace(/\.png$/, '') + '`');
  }
  for (const [key, files] of [...groups].sort()) {
    const [kind, size] = key.split('|');
    lines.push(`| ${kind} | ${size} | ${files.join(', ')} |`);
  }
  lines.push('', END);
  return lines.join('\n');
}

/** Replace the block between the markers in a document; add it at the end if the markers are missing. */
export function splice(doc, block) {
  const a = doc.indexOf(START), b = doc.indexOf(END);
  if (a === -1 || b === -1 || b < a) return doc.replace(/\s*$/, '\n\n' + block + '\n');
  return doc.slice(0, a) + block + doc.slice(b + END.length);
}

export function scan(dir) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort().map((file) => {
    const fd = fs.openSync(path.join(dir, file), 'r');
    const buf = Buffer.alloc(24);
    fs.readSync(fd, buf, 0, 24, 0);
    fs.closeSync(fd);
    return { file, ...pngSize(buf) };
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === url.fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
  const entries = scan(path.join(root, 'art', 'images'));
  const block = render(entries);
  console.log(block);
  if (process.argv.includes('--write')) {
    const doc = path.join(root, 'ART.md');
    const text = fs.readFileSync(doc, 'utf8');
    fs.writeFileSync(doc, splice(text, block));
    console.log('\nART.md updated.');
  }
}
