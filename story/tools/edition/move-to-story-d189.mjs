// D189, step 2 (25 November 2026): the plot's folder left reviews/plot-2.0/ for story/ (git mv, so its history is
// kept), and every live path that named it now names story/. Run once per group, after the move:
//
//   node story/tools/edition/move-to-story-d189.mjs code      the tools, the tests, the documents, inside the folder too
//   node story/tools/edition/move-to-story-d189.mjs shipped   data/ and module/, which the auto-sync ships: pause it first
//   node story/tools/edition/move-to-story-d189.mjs memory    the memory notes' pointers, and the taste file's
//
// Left as they are, because they are history: the ledger's dated records (story/ledger/notes.md), the edition scripts
// already run (story/tools/edition/), the archives (story/archive/, quarantine/), canon/ (the live deploy still uses
// it), the dated reports in reviews/ (the inventory, the sweeps, one of which names a commit's copy by its old path),
// a declined proposal (story/PROJECT-BOSS.md), the art rounds' grade reports, the board's backups, the Boss's
// day-by-day log, one line of the Boss's memory that states a past fact about the old folder, and the memory's and
// the taste files' old/ folders. CLAUDE.md and .claude/ are not changed here: they are Ingram's configuration.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const MEMORY = 'C:/Users/Hivemind/.claude/projects/C--Users-Hivemind-Documents-Mythica-Machina-Business-Blank-Inheritance/memory';
const TASTE = 'C:/Users/Hivemind/.claude/rants/taste';

// the folder's name in every form a file holds it: reviews/plot-2.0, reviews\plot-2.0, and reviews\\plot-2.0 (escaped)
const OLD = /reviews(\/|\\\\|\\)plot-2\.0/g;
const generic = (text) => text.replace(OLD, 'story');

const GROUPS = {
  code: {
    root: REPO,
    files: [
      '.gitignore', '.ignore', 'CREDITS.md',
      'design/gm-book.md', 'design/npc-agent.md', 'design/stagecraft/ledger.md', 'design/stagecraft/scene-geometry.md',
      'design/testing-strategy.md', 'reviews/stagecraft/minds-eye-plan.md',
      'test/book/aloud.test.mjs', 'test/book/rig-only.test.mjs', 'test/kurose-backgrounds.test.mjs',
      'test/module-sync/deploy.test.mjs', 'test/reading-budget.test.mjs', 'test/stagecraft-bridge.test.mjs',
      'test/story/old-stores.test.mjs', 'test/support/run-tests.mjs', 'test/tier1-land-grid.test.mjs',
      'test/tier1-run-tests.test.mjs', 'test/tier1-travel-router.test.mjs',
      'tools/art-grade/README.md', 'tools/audio-sketches/quack-song.mjs', 'tools/book/aloud.mjs', 'tools/book/build.mjs',
      'tools/map-finder/places.mjs', 'tools/npc-agent/honesty.mjs', 'tools/opening-v2/README.md',
      'tools/playtest/checks/scene-retry-check.mjs', 'tools/plot2/build-pack.mjs', 'tools/story/places.mjs',
      'story/MACHINES-CARDS.md', 'story/QUARTERMASTER.md',
      ...['art-sizes', 'attribution', 'card', 'frame-scale', 'honesty', 'line', 'notes', 'places', 'profiles', 'ripple', 'watch']
        .map((t) => `story/tools/${t}.test.mjs`),
    ],
    // code that names the folder in parts, or climbs out of it: one level less deep now
    exact: [
      ['tools/module-sync/person-art.mjs', 'path.join(repoRoot, "reviews", "plot-2.0", "ledger", "cards.md")', 'path.join(repoRoot, "story", "ledger", "cards.md")', 1],
      ['tools/opening-v2/shots.py', 'os.path.join(K.ROOT, "reviews", "plot-2.0", "art", "images")', 'os.path.join(K.ROOT, "story", "art", "images")', 1],
      ['story/tools/card.test.mjs', "path.resolve(ROOT, '..', '..', 'reference'", "path.resolve(ROOT, '..', 'reference'", 3],
      ['story/tools/frame-scale.test.mjs', "path.resolve(ROOT, '..', '..', 'tools'", "path.resolve(ROOT, '..', 'tools'", 1],
      ['story/tools/quotes.mjs', "path.resolve(ROOT, '..', '..', 'canon'", "path.resolve(ROOT, '..', 'canon'", 1],
      ['story/tools/old-table/dump.mjs', "'../../../../tools/pack-extractor/read-pack.mjs'", "'../../../tools/pack-extractor/read-pack.mjs'", 1],
      ['story/tools/places.mjs', "'../../../module/blank-inheritance/scripts/core/buildings-index.mjs'", "'../../module/blank-inheritance/scripts/core/buildings-index.mjs'", 1],
      ['story/tools/places.mjs', "path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')", "path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')", 1],
      ['story/tools/reader/server.mjs', "const repo = path.resolve(root, '..', '..');", "const repo = path.resolve(root, '..');", 1],
    ],
  },
  shipped: {
    root: REPO,
    files: () => [
      'module/blank-inheritance/scripts/core/generators/background.mjs',
      ...walk(path.join(REPO, 'data')).map((f) => `data/${f}`),
    ],
  },
  memory: {
    root: '',
    files: () => [
      ...fs.readdirSync(MEMORY).filter((f) => f.endsWith('.md') && f !== 'boss-agent-log.md').map((f) => `${MEMORY}/${f}`),
      `${TASTE}/Blank Inheritance.md`,
    ],
    // a past fact about the old folder, true only as it was written
    keep: [/reviews\/plot-2\.0\/ has never been committed/],
  },
};

function walk(dir, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), r));
    else if (/\.(json|md|mjs|js|txt)$/.test(e.name)) out.push(r);
  }
  return out;
}

const which = process.argv[2];
const group = GROUPS[which];
if (!group) { console.error(`which group? ${Object.keys(GROUPS).join(' | ')}`); process.exit(1); }
if (!fs.existsSync(path.join(REPO, 'story', 'DEPTH.md')) || fs.existsSync(path.join(REPO, 'reviews', 'plot-2.0'))) {
  console.error('STOPPED: move the folder first (git mv reviews/plot-2.0 story).');
  process.exit(1);
}

const full = (f) => (group.root ? path.join(group.root, f) : f);
const files = typeof group.files === 'function' ? group.files() : group.files;
const out = new Map();
const problems = [];
const lf = (s) => s.replace(/\r\n/g, '\n');
for (const f of files) {
  if (!fs.existsSync(full(f))) { problems.push(`${f}: not found`); continue; }
  const raw = fs.readFileSync(full(f), 'utf8');
  const crlf = /\r\n/.test(raw);
  const text = lf(raw);
  const next = text.split('\n').map((l) => (group.keep && group.keep.some((re) => re.test(l)) ? l : generic(l))).join('\n');
  if (next !== text) out.set(f, { text: next, crlf, n: (text.match(OLD) || []).length - (next.match(OLD) || []).length });
}
for (const [f, find, to, times] of group.exact || []) {
  const cur = out.has(f) ? out.get(f).text : lf(fs.readFileSync(full(f), 'utf8'));
  const n = cur.split(find).length - 1;
  if (n !== times) { problems.push(`${f}: "${find.slice(0, 60)}" found ${n} times, wanted ${times}`); continue; }
  const raw = fs.readFileSync(full(f), 'utf8');
  out.set(f, { text: cur.split(find).join(to), crlf: /\r\n/.test(raw), n: (out.get(f)?.n || 0) + times });
}
if (problems.length) { console.error(`STOPPED. Nothing was changed.\n  ${problems.join('\n  ')}`); process.exit(1); }
for (const [f, { text, crlf }] of out) fs.writeFileSync(full(f), crlf ? text.replace(/\n/g, '\r\n') : text);
console.log(`${which}: ${out.size} files changed, ${[...out.values()].reduce((a, x) => a + x.n, 0)} places.`);
for (const [f, { n }] of out) console.log(`  ${f.replace(`${MEMORY}/`, '~memory/').replace(`${TASTE}/`, '~taste/')} (${n})`);
