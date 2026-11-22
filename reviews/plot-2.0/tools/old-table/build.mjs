// Build sources/the-trouble-with-mitflits.md from template.md and a dump made by dump.mjs.
// {{journal:Name}} is replaced by every text page of that journal, word for word; {{bio:Name}} by an actor's
// biography fields; {{item:Name}} by an item's description. A placeholder that finds nothing stops the build.
//
//   node tools/old-table/build.mjs <dump dir> <template> <output>
import fs from 'node:fs';

const [, , dumpDir, templatePath, outPath] = process.argv;
if (!dumpDir || !templatePath || !outPath) { console.log('usage: node build.mjs <dump dir> <template> <output>'); process.exit(1); }
const load = (c) => JSON.parse(fs.readFileSync(`${dumpDir}/${c}.json`, 'utf8'));
const top = (o, coll) => Object.entries(o).filter(([k]) => k.startsWith(`!${coll}!`)).map(([, v]) => v);
const sub = (o, coll, parent) => Object.entries(o).filter(([k]) => k.startsWith(`!${coll}!${parent}.`)).map(([, v]) => v);
const text = (h) => String(h || '')
  .replace(/<\s*(br|\/p|\/h\d|\/li|\/tr|\/div)[^>]*>/gi, '\n').replace(/<li[^>]*>/gi, '- ')
  .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1').replace(/@\w+\[[^\]]*\](\{([^}]*)\})?/g, '$2')
  .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&hellip;/g, '...')
  .replace(/[ \t]+$/gm, '').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
const block = (t) => (/====|^\s*\S.*\|.*\|/m.test(t)
  ? '```text\n' + t + '\n```'
  : t.split('\n').map((l) => (l.trim() ? `> ${l}  ` : '>')).join('\n'));

const J = load('journal');
const A = load('actors');
const I = load('items');
const missing = [];
const out = fs.readFileSync(templatePath, 'utf8').replace(/\{\{(journal|bio|item):([^}]+)\}\}/g, (m, kind, name) => {
  if (kind === 'journal') {
    const j = top(J, 'journal').filter((x) => x.name === name);
    if (j.length !== 1) { missing.push(`${m} (${j.length} found)`); return m; }
    const pages = sub(J, 'journal.pages', j[0]._id).filter((p) => p.type === 'text').sort((a, b) => (a.sort || 0) - (b.sort || 0));
    const parts = pages.map((p) => text(p.text?.content)).filter(Boolean);
    if (!parts.length) { missing.push(`${m} (no text)`); return m; }
    return parts.map(block).join('\n\n');
  }
  if (kind === 'bio') {
    const a = top(A, 'actors').find((x) => x.name === name);
    const bio = a?.system?.details?.biography || {};
    const parts = Object.entries(bio).filter(([, v]) => typeof v === 'string' && text(v)).map(([k, v]) => `**${k}.** ${text(v)}`);
    if (!parts.length) { missing.push(m); return m; }
    return parts.map(block).join('\n\n');
  }
  const it = top(I, 'items').find((x) => x.name === name && text(x.system?.description?.value));
  if (!it) { missing.push(m); return m; }
  return block(text(it.system.description.value));
});
if (missing.length) { console.error(`STOPPED: nothing found for\n  ${missing.join('\n  ')}`); process.exit(1); }
fs.writeFileSync(outPath, out);
console.log(`${outPath}: ${out.split(/\s+/).length} words`);
