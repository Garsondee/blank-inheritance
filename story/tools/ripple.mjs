// The arrow (D183, change 2 of step 3). When a passage of DEPTH.md changes, the copies that name the same people and
// things are listed, so that each is looked at: the ledger's records, the scenes' working files, the GM Book's pages
// and the NPC sheets. Until 25 November a change ran one way only: a change to the ledger made sections of DEPTH.md
// stale (the stamps, now retired), and a change to DEPTH.md told nothing. The third sweep found 47 copies left behind.
//
// It keeps no record of its own, so it can never pile up as the stamps did: it compares the working DEPTH.md with an
// earlier edition in git (HEAD, in the check; any commit, with `plot.mjs ripple --since <commit>`). It warns, and never
// blocks.
//
// The same comparison reminds the reaction pass (PROTOCOL section 12): the voices' last pass is older than the
// episodes it covers when DEPTH.md has changed in them since the commit that added the pass.
//
// Pure, apart from gitHistory() and readCopies(), which read git and the files; the tests hand the rest their text.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { lf, list, alternatives, depthSections, walk } from './lib.mjs';
import { withoutBuilt, isComment } from './built.mjs';

// ---------------------------------------------------------------- passages

const HEADING = /^#{1,6}\s/;
const ITEM = /^\s*(?:[-*+]|\d+[.)])\s/;
const ROW = /^\s*\|/;
const QUOTE = /^\s*>/;
const squash = (s) => s.replace(/\s+/g, ' ').trim();

/**
 * DEPTH.md cut into passages: each paragraph, list item, table row, quotation and heading, with the id of the section
 * it stands in (null before the first heading). Whitespace is squashed, so rewrapping a passage does not change it.
 * The tools' own lines are not passages (D188): a built block is the ledger's words, written fresh from it, so no copy
 * needs reading because one changed, and a line that is only a comment (a profile's marker) is shown by nobody.
 */
export function passages(text) {
  const lines = withoutBuilt(lf(text)).split('\n');
  const secs = depthSections(text);
  const out = [];
  let cur = null;
  let k = -1;
  const flush = () => {
    if (cur) { const t = squash(cur.lines.join(' ')); if (t) out.push({ text: t, section: cur.section, line: cur.line }); }
    cur = null;
  };
  lines.forEach((l, i) => {
    while (k + 1 < secs.length && secs[k + 1].start <= i) k += 1;
    const section = k >= 0 ? secs[k].id : null;
    if (!l.trim() || isComment(l)) { flush(); return; }
    const quote = QUOTE.test(l);
    const starts = HEADING.test(l) || ITEM.test(l) || ROW.test(l) || (cur && quote !== cur.quote);
    if (!cur || starts || section !== cur.section) { flush(); cur = { lines: [], section, line: i + 1, quote }; }
    cur.lines.push(l);
    if (HEADING.test(l)) flush();
  });
  flush();
  return out;
}

/** The passages one edition has and the other does not: `added` in `after`, `removed` from `before`. */
export function changedPassages(before, after) {
  const a = passages(before);
  const b = passages(after);
  const count = (ps) => ps.reduce((m, p) => m.set(p.text, (m.get(p.text) || 0) + 1), new Map());
  const extra = (ps, other) => {
    const seen = new Map();
    return ps.filter((p) => { const n = (seen.get(p.text) || 0) + 1; seen.set(p.text, n); return n > (other.get(p.text) || 0); });
  };
  return { added: extra(b, count(a)), removed: extra(a, count(b)) };
}

const inEpisode = (id, ep) => id === ep || id.startsWith(`${ep}.`) || id.startsWith(`${ep}/`);

// ---------------------------------------------------------------- names

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const either = (c) => (c.toLowerCase() !== c.toUpperCase() ? `[${c.toUpperCase()}${c.toLowerCase()}]` : esc(c));

/**
 * A card's names as one pattern. Its names of three letters or more, in their case after the first letter, so that
 * "the Council" is not every council and "the Test Pilot" not every test pilot; a name broken over two lines is still
 * found; and the card's own id where it is a made one (`young-one`), as the ledger's fields name it. Null when the card
 * has nothing to look for.
 */
export function nameTest(card) {
  const names = alternatives(card.fields.names).filter((n) => n.length >= 3)
    .map((n) => either(n[0]) + n.slice(1).split(/\s+/).map(esc).join('\\s+'));
  if (/[-\d]/.test(card.id)) names.push(esc(card.id));
  return names.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(?:${names.join('|')})(?![\\p{L}\\p{N}_])`, 'u') : null;
}

// ---------------------------------------------------------------- the copies

/**
 * The ledger's files that index DEPTH.md (PROTOCOL section 1), the voices first. Her decisions and notes are records,
 * never copies. The table of facts was one until 25 November, when it was retired (D183).
 */
export const LEDGER_COPIES = ['voices', 'cards', 'secrets', 'spine', 'golarion', 'plan', 'places'].map((f) => `ledger/${f}.md`);
const BUILT = /"\$comment":\s*"Built by /;

/**
 * Every copy of the plot outside DEPTH.md, as { rel, text }, in the order they are listed, so that a person's list
 * cut at SHOWN keeps what reaches the table: first, in the repository, the GM Book's pages (canon/book), the Book's
 * data that is not built from them (data/book: her edits) and the NPC sheets (data/npcs); then, in this folder, the
 * ledger's indexes and the scenes' working files. A file built from another is left out: the page it is built from is
 * listed, and the build follows it.
 */
export function readCopies(root, repo) {
  const out = [];
  // `path` is the copy's path in the repository, as git names it, so that a copy edited since the marker is known
  const inRepo = repo ? path.relative(repo, root).replace(/\\/g, '/') : '';
  const add = (base, rel) => {
    const full = path.join(base, rel);
    if (!fs.existsSync(full)) return;
    const text = lf(fs.readFileSync(full, 'utf8'));
    const where = base === repo || !inRepo ? rel : `${inRepo}/${rel}`;
    if (!BUILT.test(text)) out.push({ rel, path: where, text });
  };
  if (repo) {
    for (const rel of walk(repo, 'canon/book').filter((f) => f.endsWith('.md'))) add(repo, rel);
    for (const rel of walk(repo, 'data/book').filter((f) => f.endsWith('.json'))) add(repo, rel);
    for (const rel of walk(repo, 'data/npcs').filter((f) => f.endsWith('.json'))) add(repo, rel);
  }
  for (const rel of LEDGER_COPIES) add(root, rel);
  for (const rel of walk(root, 'scenes').filter((f) => f.endsWith('.md'))) add(root, rel);
  return out;
}

// ---------------------------------------------------------------- the ripple

/**
 * The line where a copy names somebody: the first heading that names them (a record of their own, such as their card or
 * their voice), or else the first mention. Null when it does not name them.
 */
export function lineNaming(text, re) {
  let first = null;
  for (const m of text.matchAll(new RegExp(re.source, `${re.flags}g`))) {
    const start = text.lastIndexOf('\n', m.index) + 1;
    const line = () => text.slice(0, m.index).split('\n').length;
    if (text[start] === '#') return line();
    if (first === null) first = line();
  }
  return first;
}

/**
 * Who is named in the passages that changed between two editions, and which copies name them, one line each. A
 * reworded passage is one passage, though its old wording went and its new one came: so each count is the larger of
 * the two. People come in order of how many changed passages name them. One named in half the copies or more (the six,
 * the city) is too common to list file by file: it is in `everywhere`, with its count only.
 */
export function ripple({ before, after, cards, copies }) {
  const { added, removed } = changedPassages(before, after);
  const changed = [...added, ...removed];
  const people = [];
  const everywhere = [];
  for (const card of cards) {
    const re = nameTest(card);
    if (!re) continue;
    const hits = changed.filter((p) => re.test(p.text));
    if (!hits.length) continue;
    const files = [];
    for (const c of copies) {
      const line = re.test(c.text) ? lineNaming(c.text, re) : null;
      if (line !== null) files.push({ rel: c.rel, line });
    }
    const passages = Math.max(added.filter((p) => re.test(p.text)).length, removed.filter((p) => re.test(p.text)).length);
    const entry = { card, passages, sections: [...new Set(hits.map((p) => p.section || 'the top'))], files };
    (copies.length && files.length * 2 >= copies.length ? everywhere : people).push(entry);
  }
  people.sort((a, b) => b.passages - a.passages || a.card.title.localeCompare(b.card.title));
  return {
    passages: Math.max(added.length, removed.length), added: added.length, removed: removed.length, copies: copies.length,
    sections: [...new Set(changed.map((p) => p.section || 'the top'))], people, everywhere,
  };
}

/** How many files of a person's copies are listed before "and N more". */
export const SHOWN = 8;
const some = (items, n = 3) => (items.length <= n ? items.join(', ') : `${items.slice(0, n).join(', ')} and ${items.length - n} more`);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One person: who, and where DEPTH.md changed; then one line for each copy that names them, up to `shown`. */
export function personLines(p, { all = false, indent = '  ', shown: cap = SHOWN } = {}) {
  const shown = all ? p.files : p.files.slice(0, cap);
  return [
    `${p.card.title} (${p.card.id}), in ${plural(p.passages, 'changed passage')} of ${some(p.sections)}:`,
    ...shown.map((f) => `${indent}${f.rel}:${f.line}`),
    ...(p.files.length > shown.length ? [`${indent}... and ${p.files.length - shown.length} more`] : []),
  ];
}

/** The ripple's first line: what changed, against what, and who is too common to list. */
export function rippleSummary(r, against) {
  if (!r.passages) return `DEPTH.md has not changed since ${against}.`;
  const common = r.everywhere.length
    ? ` Named in half the copies or more, so not listed: ${r.everywhere.map((e) => `${e.card.title} (${e.files.length} of ${r.copies})`).join(', ')}.`
    : '';
  return `DEPTH.md has changed since ${against} in ${plural(r.passages, 'passage')} of ${plural(r.sections.length, 'section')} (${some(r.sections, 4)}). `
    + `${plural(r.people.length, 'person or thing', 'people and things')} named there ${r.people.length === 1 ? 'has' : 'have'} copies to look at (D183).${common}`;
}

// ---------------------------------------------------------------- the reaction pass's reminder (PROTOCOL section 12)

/** The voices' last reaction pass: the R record with the highest number, or null. */
export function lastPass(voices) {
  const passes = (voices || []).filter((v) => /^R\d+$/.test(v.id));
  return passes.sort((a, b) => Number(b.id.slice(1)) - Number(a.id.slice(1)))[0] || null;
}

/** The sections inside the episodes a pass covers that differ between two editions, and the episodes they are in. */
export function changedIn(covers, before, after) {
  const { added, removed } = changedPassages(before, after);
  const sections = [...new Set([...added, ...removed].map((p) => p.section).filter((id) => id && covers.some((ep) => inEpisode(id, ep))))];
  return { sections, episodes: covers.filter((ep) => sections.some((id) => inEpisode(id, ep))) };
}

const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** The one warning line when the last pass is older than any episode it covers, or null. */
export function passWarning(pass, changed) {
  if (!changed.episodes.length) return null;
  const n = changed.episodes.length;
  const m = list(pass.fields.covers).length;
  const which = m === 1 ? 'the episode it covers' : n === m ? `all ${m} episodes it covers` : `${n} of the ${m} episodes it covers`;
  return `${pass.id} (${pass.fields.when}), the voices' last reaction pass, is older than ${which}: `
    + `DEPTH.md has changed since in ${plural(changed.sections.length, 'section')} of ${andList(changed.episodes)}. The pass runs again once an episode is written (PROTOCOL section 12).`;
}

// ---------------------------------------------------------------- git

/**
 * What the check reads from git, for a folder inside the repository: `show(rev, rel)` a file as it was at a commit,
 * `added(rel, id)` the commit that first added a record (`## <id> ·`), and `top` the repository's own folder. Each is
 * null where there is no git, or nothing to find, so the warnings that need git are simply not given.
 */
export function gitHistory(root) {
  const git = (args) => {
    try {
      return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 256 * 1024 * 1024 });
    } catch { return null; }
  };
  const top = git(['rev-parse', '--show-toplevel']);
  // a file of the folder as git knew it at its former homes, from the top of the repository (D189)
  const before = (rel) => FORMER_HOMES.map((home) => `${home}/${rel}`);
  return {
    top: top ? top.trim() : null,
    // the file as it stood at `rev`: where it is now, or, in a commit before the folder moved, where it was then
    show: (rev, rel) => {
      if (!top) return null;
      let t = git(['show', `${rev}:./${rel}`]);
      for (const old of before(rel)) if (t === null) t = git(['show', `${rev}:${old}`]);
      return t === null ? null : lf(t);
    },
    // the commit that first wrote `## <id> ` in the file, at either home; -M pairs the move's deletion and addition, so
    // the move is never taken for the day a record was written
    added: (rel, id) => (top ? (git(['log', '-M', '--reverse', '--format=%H', '-S', `## ${id} `, '--', rel, ...before(rel).map((p) => `:(top)${p}`)]) || '').split('\n')[0].trim() || null : null),
    // the commit a name stands for, with its subject: { sha, subject }, or null
    commit: (rev) => {
      const t = top ? git(['log', '-1', '--format=%H%n%s', rev]) : null;
      if (!t) return null;
      const [sha, subject = ''] = t.trim().split('\n');
      return { sha, subject };
    },
    // the files, as paths in the repository, whose words differ between a commit and the working tree, or null. A
    // file that only moved (git's R100: the folder's move, D189) is not changed; one moved and edited is, under its new
    // path; and a path that is gone (D, as git calls a move it cannot pair with its edit) is no copy anybody reads
    changed: (rev) => {
      const t = top ? git(['diff', '--name-status', '-M', rev]) : null;
      if (t === null) return null;
      return t.split('\n').filter((l) => l.trim()).map((l) => l.split('\t'))
        .filter(([status]) => status !== 'R100' && !status.startsWith('D'))
        .map((parts) => parts[parts.length - 1].trim());
    },
  };
}

/**
 * Where the plot's folder lived before, from the top of the repository: reviews/plot-2.0/ until D189 (25 November
 * 2026), when it moved to story/. git keeps a file's past under the path it had then, so a question about an older
 * commit is asked there too.
 */
export const FORMER_HOMES = ['reviews/plot-2.0'];

// ---------------------------------------------------------------- the marker (practice 1 of research/ORGANISATION.md)

/**
 * The arrow's marker: the commit at which the copies were last read. The check compares DEPTH.md with that commit,
 * not with the last one, so its list stays until the copies have been read; the Boss moves it with
 * `plot.mjs ripple --mark` once they have been routed. A copy edited since the marker drops off the list, so that the
 * list shrinks as the owners work. One line of record, in ledger/arrow.json, so that it cannot pile up.
 */
export const MARKER = 'ledger/arrow.json';
export function readMarker(root) {
  const f = path.join(root, MARKER);
  if (!fs.existsSync(f)) return null;
  try { const m = JSON.parse(fs.readFileSync(f, 'utf8')); return m && m.at ? m : null; } catch { return null; }
}
export function writeMarker(root, commit, on) {
  fs.writeFileSync(path.join(root, MARKER), `${JSON.stringify({ at: commit.sha, on, subject: commit.subject })}\n`);
}
/** The copies not edited since the marker: a copy whose file git lists as changed has been looked at. */
export const unreadSince = (copies, changed) => (changed ? copies.filter((c) => !changed.includes(c.path || c.rel)) : copies);

/** The ripple of DEPTH.md as it is now against git's edition at `rev`, or null when git has no such edition. */
export function rippleSince(root, rev, cards, history = gitHistory(root), { unreadOnly = false } = {}) {
  const before = history.show(rev, 'DEPTH.md');
  if (before === null) return null;
  const after = lf(fs.readFileSync(path.join(root, 'DEPTH.md'), 'utf8'));
  const copies = readCopies(root, history.top);
  const r = ripple({ before, after, cards, copies: unreadOnly ? unreadSince(copies, history.changed?.(rev) ?? null) : copies });
  if (unreadOnly) r.people = r.people.filter((p) => p.files.length);
  return r;
}
