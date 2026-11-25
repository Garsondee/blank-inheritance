// The standing watch (D187, from research/ORGANISATION.md, practices 2 and 5). Her words: "we need a process that keeps
// an eye on this sort of problem creeping in again in future" (C123).
//
// - The counter: each run of the check records its warnings, counted by kind, against the commit, in a small history
//   (ledger/warning-counts.json, the last 60 commits). A kind that never falls across the commits is shown by
//   `plot.mjs warnings`, so that the process review can mend it or drop it.
// - Planted faults: `plot.mjs plant` copies DEPTH.md and the ledger into a scratch folder outside the repository,
//   never the real files, plants three to five faults of known kinds, and writes a key beside the copy, not in it.
//   `--score` checks a sweep's findings against the key.
// - The watch: `plot.mjs watch` plants faults the same way, then picks ten facts of DEPTH.md (dates, counts, names,
//   ages), each with every copy that names its people, the planted faults among them, as a packet that a cheap model
//   can check. `--score` and `--record` put the count of drifts on the state page (ledger/watch.json, shown in
//   ledger/STATE.md).
//
// Pure where it can be: the functions take text and folders, and the tests hand them their own.
import fs from 'node:fs';
import path from 'node:path';
import { passages, nameTest, readCopies } from './ripple.mjs';
import { loadLedger } from './lib.mjs';

const lf = (s) => s.replace(/\r\n/g, '\n');
const readText = (f) => lf(fs.readFileSync(f, 'utf8'));

// ---------------------------------------------------------------- the counter (practice 2)

export const COUNTS = 'ledger/warning-counts.json';
export const KEEP = 60;

export const countByCode = (warnings) => {
  const out = {};
  for (const w of warnings) out[w.code] = (out[w.code] || 0) + 1;
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
};

/** Record this run's counts against the commit; a later run on the same commit replaces it. Returns true if written. */
export function recordCounts(root, commit, warnings, on) {
  const f = path.join(root, COUNTS);
  const data = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { runs: [] };
  const counts = countByCode(warnings);
  const last = data.runs[data.runs.length - 1];
  if (last && last.commit === commit) {
    if (JSON.stringify(last.counts) === JSON.stringify(counts)) return false;
    data.runs[data.runs.length - 1] = { commit, on, counts };
  } else data.runs.push({ commit, on, counts });
  data.runs = data.runs.slice(-KEEP);
  fs.writeFileSync(f, `${JSON.stringify(data, null, 1)}\n`);
  return true;
}

/** The kinds seen in at least `min` of the runs whose count never fell from one commit to the next. */
export function neverFell(runs, min = 3) {
  const codes = [...new Set(runs.flatMap((r) => Object.keys(r.counts)))].sort();
  const out = [];
  for (const code of codes) {
    const series = runs.map((r) => r.counts[code] || 0);
    if (series.filter((n) => n > 0).length < min) continue;
    if (series.every((n, i) => i === 0 || n >= series[i - 1])) out.push({ code, series });
  }
  return out;
}

export function describeCounts(root) {
  const f = path.join(root, COUNTS);
  if (!fs.existsSync(f)) return 'No runs recorded yet: each run of `plot.mjs check` records its warnings by kind, against its commit.';
  const { runs } = JSON.parse(fs.readFileSync(f, 'utf8'));
  const codes = [...new Set(runs.flatMap((r) => Object.keys(r.counts)))].sort();
  const lines = [`${runs.length} commit${runs.length === 1 ? '' : 's'} recorded, from ${runs[0].on} (${runs[0].commit.slice(0, 8)}) to ${runs[runs.length - 1].on} (${runs[runs.length - 1].commit.slice(0, 8)}). Each kind's count, oldest first:`, ''];
  for (const code of codes) lines.push(`- ${code}: ${runs.slice(-12).map((r) => r.counts[code] || 0).join(' · ')}`);
  const stuck = neverFell(runs);
  lines.push('', stuck.length
    ? `Never fell across the commits, so worth a look at the process review (mend it, or drop it): ${stuck.map((s) => s.code).join(', ')}.`
    : 'No kind has stayed level or risen across three commits or more.');
  return lines.join('\n');
}

// ---------------------------------------------------------------- planted faults (practice 2)

/** A small seeded random number generator, so that a planting can be made again from its seed. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];

const NUMBERS = ['two', 'three', 'four', 'five', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'twenty', 'thirty', 'forty', 'fifty'];
const TITLES = new Set(['Captain', 'Sister', 'Brother', 'Doctor', 'Mister', 'Madam', 'Section', 'Sergeant', 'Inspector', 'Lieutenant', 'Major', 'Instructor', 'Advocate', 'Mayor', 'Auntie', 'Lucky', 'Three', 'Nobody', 'Directorate', 'Officer']);

/** Each kind of fault: given a file's lines and a random source, the line to change and its new text, or null. */
export const KINDS = {
  date: {
    file: 'ledger/spine.md', what: 'a date one year out, in the spine',
    // Only an event whose year DEPTH.md prints, in a passage that names somebody the event names: then the watch
    // can show the event under the passage that gives its year, and a reader can catch it. The passage is `home`.
    plant(lines, rnd, ctx = {}) {
      const ps = ctx.depth ? passages(ctx.depth).filter((p) => !/^#/.test(p.text.trim())) : [];
      const tests = (ctx.cards || []).map((c) => nameTest(c)).filter(Boolean);
      const text = lines.join('\n');
      const at = [];
      lines.forEach((l, i) => {
        const m = /^when: .*\b(4\d{3})\b/.exec(l);
        if (!m) return;
        const rec = recordAt(text, i + 1);
        const home = ps.filter((p) => new RegExp(`\\b${m[1]}\\b`).test(p.text) && tests.some((re) => re.test(rec) && re.test(p.text)));
        if (home.length) at.push({ i, y: m[1], home });
      });
      if (!at.length) return null;
      const { i, y, home } = pick(at, rnd);
      return { i, after: lines[i].replace(new RegExp(`\\b${y}\\b`, 'g'), String(Number(y) + 1)), token: String(Number(y) + 1), home: pick(home, rnd).line };
    },
  },
  age: {
    file: 'ledger/cards.md', what: 'an age two years out, on a card',
    plant(lines, rnd) {
      const at = lines.map((l, i) => (/^ages: \d+@/.test(l) ? i : -1)).filter((i) => i >= 0);
      if (!at.length) return null;
      const i = pick(at, rnd);
      const m = /^ages: (\d+)@(\d+)/.exec(lines[i]);
      return { i, after: lines[i].replace(`${m[1]}@${m[2]}`, `${Number(m[1]) + 2}@${m[2]}`), token: `${Number(m[1]) + 2}@${m[2]}` };
    },
  },
  name: {
    file: 'ledger/voices.md', what: 'a name misspelt, in a voice',
    plant(lines, rnd) {
      const at = lines.map((l, i) => (/^speaks: /.test(l) && [...l.matchAll(/\b[A-Z][a-z]{4,}\b/g)].some((m) => !TITLES.has(m[0])) ? i : -1)).filter((i) => i >= 0);
      if (!at.length) return null;
      const i = pick(at, rnd);
      const word = pick([...lines[i].matchAll(/\b[A-Z][a-z]{4,}\b/g)].map((m) => m[0]).filter((w) => !TITLES.has(w)), rnd);
      const v = [...word.slice(1)].findIndex((c) => 'aeiou'.includes(c)) + 1;
      if (v < 1) return null;
      const swap = { a: 'e', e: 'a', i: 'e', o: 'u', u: 'o' }[word[v]];
      const drifted = word.slice(0, v) + swap + word.slice(v + 1);
      return { i, after: lines[i].replace(new RegExp(`\\b${word}\\b`), drifted), token: drifted };
    },
  },
  count: {
    file: 'ledger/voices.md', what: 'a count changed, in a voice',
    plant(lines, rnd) {
      const re = new RegExp(`\\b(${NUMBERS.join('|')})\\b`, 'i');
      const at = lines.map((l, i) => (/^(knows|next|see|change|wants): /.test(l) && re.test(l) ? i : -1)).filter((i) => i >= 0);
      if (!at.length) return null;
      const i = pick(at, rnd);
      const w = re.exec(lines[i])[1];
      const lower = w.toLowerCase();
      const next = NUMBERS[(NUMBERS.indexOf(lower) + 1) % NUMBERS.length];
      const to = w[0] === w[0].toUpperCase() ? next[0].toUpperCase() + next.slice(1) : next;
      return { i, after: lines[i].replace(re, to), token: to };
    },
  },
  'old-form': {
    file: 'DEPTH.md', what: 'the old form, Cannot happen, on a scene\'s card',
    plant(lines, rnd) {
      const at = lines.map((l, i) => (/^\s*- \*\*Kept back\.\*\*/.test(l) ? i : -1)).filter((i) => i >= 0);
      if (!at.length) return null;
      const i = pick(at, rnd);
      return { i, after: lines[i].replace('**Kept back.**', '**Cannot happen.**'), token: 'Cannot happen' };
    },
  },
  'team-name': {
    file: 'DEPTH.md', what: 'a team member\'s name on a page',
    plant(lines, rnd) {
      const at = lines.map((l, i) => (/\*\*Statblock\.\*\* /.test(l) ? i : -1)).filter((i) => i >= 0);
      if (!at.length) return null;
      const i = pick(at, rnd);
      return { i, after: lines[i].replace('**Statblock.** ', '**Statblock.** The NPC Agent\'s, '), token: 'NPC Agent' };
    },
  },
};

/** Refuse a scratch folder inside the repository or the folder copied from: the real files are never touched. */
function scratchFolder(dest, src, repo) {
  const d = path.resolve(dest);
  for (const guard of [src, repo].filter(Boolean)) {
    const rel = path.relative(path.resolve(guard), d);
    if (!rel.startsWith('..') && !path.isAbsolute(rel)) throw new Error(`refused: ${d} is inside ${guard}; a planting is made outside it`);
  }
  return d;
}

/**
 * Copy DEPTH.md and the ledger from `src` to `dest`/tree, plant `count` faults of known kinds (3 to 5, chosen by the
 * seed), and write the key to `dest`/key.json, beside the tree and not in it. Returns the key.
 */
export function plant(src, dest, { seed = 1, count, repo = null } = {}) {
  const d = scratchFolder(dest, src, repo);
  const tree = path.join(d, 'tree');
  fs.rmSync(tree, { recursive: true, force: true });
  fs.mkdirSync(tree, { recursive: true });
  fs.copyFileSync(path.join(src, 'DEPTH.md'), path.join(tree, 'DEPTH.md'));
  fs.cpSync(path.join(src, 'ledger'), path.join(tree, 'ledger'), { recursive: true });
  const rnd = seeded(seed);
  const want = count || 3 + Math.floor(rnd() * 3);
  const order = Object.keys(KINDS).map((k) => [rnd(), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k);
  const ctx = { depth: readText(path.join(tree, 'DEPTH.md')), cards: loadLedger(tree).byFile.cards };
  const faults = [];
  for (const kind of order) {
    if (faults.length >= want) break;
    const k = KINDS[kind];
    const f = path.join(tree, k.file);
    if (!fs.existsSync(f)) continue;
    const lines = readText(f).split('\n');
    const p = k.plant(lines, rnd, ctx);
    if (!p || p.after === lines[p.i]) continue;
    faults.push({ n: faults.length + 1, kind, what: k.what, file: k.file, line: p.i + 1, before: lines[p.i], after: p.after, token: p.token, ...(p.home ? { home: p.home } : {}) });
    lines[p.i] = p.after;
    fs.writeFileSync(f, lines.join('\n'));
  }
  const key = { seed, made: new Date().toISOString().slice(0, 10), tree: 'tree', faults };
  fs.writeFileSync(path.join(d, 'key.json'), `${JSON.stringify(key, null, 1)}\n`);
  return key;
}

/**
 * A sweep's findings, one to a line, against the key. A fault is caught when a finding names its file and a line
 * within three of it, or quotes the planted words. Findings that match no fault are the sweep's own: each is a
 * candidate drift in the real story, to be read by hand.
 */
export function score(key, findingsText) {
  const findings = lf(findingsText).split('\n').map((s) => s.trim()).filter(Boolean);
  const used = new Set();
  const result = key.faults.map((f) => {
    const hit = findings.findIndex((x) => {
      const at = [...x.matchAll(/([\w./-]+\.(?:md|json)):(\d+)/g)].some((m) => f.file.endsWith(path.basename(m[1])) && Math.abs(Number(m[2]) - f.line) <= 3);
      return at || x.toLowerCase().includes(String(f.token).toLowerCase());
    });
    if (hit >= 0) used.add(hit);
    return { ...f, caught: hit >= 0 };
  });
  return { planted: result.length, caught: result.filter((r) => r.caught).length, faults: result, others: findings.filter((_, i) => !used.has(i)) };
}

// ---------------------------------------------------------------- the watch's sampler (practice 5)

const FACT = new RegExp(`\\b4\\d{3}\\b|\\b\\d+\\b|\\b(?:${NUMBERS.join('|')}|hundred|aged?)\\b`, 'i');

/** The record (## heading to the next) that holds a line of a ledger file, so that a planted line names its people. */
const recordAt = (text, line) => {
  const lines = text.split('\n');
  let a = line - 1;
  while (a > 0 && !/^## /.test(lines[a])) a -= 1;
  let b = line;
  while (b < lines.length && !/^## /.test(lines[b])) b += 1;
  return lines.slice(a, b).join('\n');
};

/**
 * The lines of the copies that tell a fact's people. In the ledger, each record that names one of them, whole (its
 * dates, ages and counts are in its other lines), at most two for each person in each file, and always a record that
 * holds a planted line; elsewhere (the Book's pages, the sheets) the first two lines that name them. At most 30 rows,
 * the planted ones kept.
 */
export function copyRows(copies, who, planted = []) {
  const rows = [];
  for (const c of copies) {
    const lines = c.text.split('\n');
    for (const card of who) {
      const re = nameTest(card);
      if (c.rel.startsWith('ledger/')) {
        const starts = lines.map((l, i) => (/^## /.test(l) ? i : -1)).filter((i) => i >= 0);
        // the voices' rounds (R1, R2...) are records of a pass, not copies of anybody: left out
        const recs = starts.map((a, k) => [a, k + 1 < starts.length ? starts[k + 1] : lines.length])
          .filter(([a]) => !(c.rel === 'ledger/voices.md' && !/^## V-/.test(lines[a])))
          .filter(([a, b]) => re.test(lines.slice(a, b).join('\n')));
        const holds = ([a, b]) => planted.some((pl) => { const [f, l] = pl.split(':'); return f === c.rel && Number(l) > a && Number(l) <= b; });
        const chosen = [...recs.filter(holds), ...recs.filter((r) => !holds(r))].slice(0, 2);
        for (const [a, b] of chosen) {
          // a record that holds a planted line is kept whole, so that a date is seen with its event
          const whole = holds([a, b]);
          for (let i = a; i < b; i += 1) {
            if (lines[i].trim() && !rows.some((r) => r.rel === c.rel && r.line === i + 1)) rows.push({ rel: c.rel, line: i + 1, text: lines[i].trim().slice(0, 300), planted: whole });
          }
        }
      } else {
        let k = 0;
        lines.forEach((l, i) => { if (k < 2 && re.test(l) && !rows.some((r) => r.rel === c.rel && r.line === i + 1)) { k += 1; rows.push({ rel: c.rel, line: i + 1, text: l.trim().slice(0, 300) }); } });
      }
    }
  }
  const keep = rows.filter((r) => r.planted);
  return [...keep, ...rows.filter((r) => !r.planted).slice(0, Math.max(0, 30 - keep.length))]
    .sort((a, b) => rows.indexOf(a) - rows.indexOf(b));
}

/**
 * Ten facts of the planted tree's DEPTH.md (a passage with a date, a count, a name or an age), the planted faults'
 * among them, each with the lines of every copy that names its people. People named in half the copies or more
 * (the six, the city) are left out, as the arrow leaves them out. Returns { facts, text }.
 */
export function watchPacket({ tree, repo, cards, key, seed = 1, n = 10 }) {
  const rnd = seeded(seed + 7919);
  const depth = readText(path.join(tree, 'DEPTH.md'));
  const ps = passages(depth).filter((p) => !/^#/.test(p.text.trim()));
  const copies = readCopies(tree, repo);
  const tests = cards.map((c) => [c, nameTest(c)]).filter(([, re]) => re);
  // a name in a quarter of the copies or more (the six, the city, the mitflits, the four) says too little to check
  const common = new Set(tests.filter(([, re]) => copies.filter((c) => re.test(c.text)).length * 4 >= copies.length).map(([c]) => c.id));
  // the people a planted fault's record names are never left out as common: the fault must be seen
  const plantedWho = new Set(key.faults.filter((f) => f.file !== 'DEPTH.md').flatMap((f) => {
    const rec = recordAt(readText(path.join(tree, f.file)), f.line);
    return tests.filter(([, re]) => re.test(rec)).map(([c]) => c.id);
  }));
  const named = (text) => tests.filter(([c, re]) => (!common.has(c.id) || plantedWho.has(c.id)) && re.test(text)).map(([c]) => c);
  const facts = [];
  const add = (p, why) => { if (p && !facts.some((f) => f.p === p)) facts.push({ p, why }); };
  for (const f of key.faults) {
    if (f.file === 'DEPTH.md') add(ps.filter((p) => p.line <= f.line).pop(), 'planted');
    else {
      // a planted date has its home: the passage that prints its year
      const given = f.home ? ps.filter((p) => p.line <= f.home).pop() : null;
      const who = named(recordAt(readText(path.join(tree, f.file)), f.line));
      const home = ps.filter((p) => FACT.test(p.text) && who.some((c) => nameTest(c).test(p.text)));
      add(given || (home.length ? pick(home, rnd) : null), 'planted');
    }
  }
  const pool = ps.filter((p) => FACT.test(p.text) && named(p.text).length);
  for (let tries = 0; facts.length < n && tries < pool.length * 3; tries += 1) add(pick(pool, rnd), 'sample');
  // shuffle, so that the planted ones are not first
  facts.sort(() => rnd() - 0.5);
  const planted = key.faults.filter((f) => f.file !== 'DEPTH.md').map((f) => `${f.file}:${f.line}`);
  const out = [
    '# The watch: facts and their copies',
    '',
    'For each fact below, read the home passage from DEPTH.md, then every line of every copy beneath it. List each copy',
    'line that disagrees with its home: a date, a count, a name or an age. In the home passage itself, list any use of the',
    'old form "Cannot happen", or a team member\'s name (an Agent, the Boss, a card id such as bi-a67.12). One',
    'finding to a line, as file:line and what disagrees. Write nothing else. If a fact has no disagreement, say nothing.',
    '',
  ];
  facts.forEach(({ p }, k) => {
    out.push(`## Fact ${k + 1} · ${p.section || 'the top'}`, '', `The home, DEPTH.md:${p.line}:`, '', ...p.text.split('\n').map((l) => `> ${l}`), '');
    const rows = copyRows(copies, named(p.text), planted);
    out.push(rows.length ? 'The copies:' : 'No copy names its people.', '', ...rows.map((r) => `- ${r.rel}:${r.line}: ${r.text}`), '');
  });
  return { facts: facts.length, planted: facts.filter((f) => f.why === 'planted').length, text: out.join('\n') };
}

/** The watch's own history, for the state page: one line for each run. */
export const WATCH = 'ledger/watch.json';
export function recordWatch(root, entry) {
  const f = path.join(root, WATCH);
  const data = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { runs: [] };
  data.runs.push(entry);
  data.runs = data.runs.slice(-KEEP);
  fs.writeFileSync(f, `${JSON.stringify(data, null, 1)}\n`);
}
export function watchLines(root) {
  const f = path.join(root, WATCH);
  if (!fs.existsSync(f)) return ['No watch has run yet. After each episode: `node tools/plot.mjs watch`, a cheap model checks the packet, then `--score` and `--record`.'];
  const { runs } = JSON.parse(fs.readFileSync(f, 'utf8'));
  return runs.slice(-8).reverse().map((r) => `- ${r.on} (${String(r.commit).slice(0, 8)}): ${r.sampled} facts checked, ${r.caught} of ${r.planted} planted faults caught, **${r.drifts} drift${r.drifts === 1 ? '' : 's'}** found in the real story.`);
}
