// Dump every collection of an unpacked Foundry world (LevelDB) to one JSON file per collection.
// It reads the database files as bytes, with the repo's own reader, so it can never lock or change a database.
//
//   node tools/old-table/dump.mjs <unpacked world dir> <out dir>
import fs from 'node:fs';
import path from 'node:path';

const { readPackDocuments } = await import(new URL('../../../../tools/pack-extractor/read-pack.mjs', import.meta.url));
const [, , worldDir, outDir] = process.argv;
if (!worldDir || !outDir) { console.log('usage: node dump.mjs <unpacked world dir> <out dir>'); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });
const dataDir = path.join(worldDir, 'data');
for (const coll of fs.readdirSync(dataDir)) {
  const dir = path.join(dataDir, coll);
  if (!fs.statSync(dir).isDirectory()) continue;
  try {
    const { documents, malformed } = readPackDocuments(dir);
    const byKey = {};
    for (const d of documents) byKey[d.key] = d.doc;
    fs.writeFileSync(path.join(outDir, `${coll}.json`), JSON.stringify(byKey));
    console.log(`${coll}: ${documents.length} documents, ${malformed.length} malformed`);
  } catch (e) {
    console.log(`${coll}: not read (${e.message.split('\n')[0]})`);
  }
}
