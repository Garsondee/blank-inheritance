// Snapshots of DEPTH.md and the ledger, kept inside git where no search can reach them (C162, her word of 1 December
// 2026: "Yes, snapshots first").
//
// Her ask, 30 November: "automatic backups of DEPTH.md that can't be accidentally searched by you but which we can use
// to restore to previous points if we give the whole script over to an LLM and it spits out white hot garbage".
//
// A snapshot is a commit on no branch, as `git stash` makes one, named under refs/snapshots/depth/. It holds
// story/DEPTH.md and every file in story/ledger/, byte for byte. Nothing is written to the working tree or the index,
// nothing appears in the history or among the branches and tags, and git does not push refs of this kind unless it is
// told to. Git keeps its objects compressed inside .git, which no search of the files reads.
//
//   node story/tools/snapshot.mjs take ["what it is before"]     a named snapshot, now
//   node story/tools/snapshot.mjs list [how many]                the newest first
//   node story/tools/snapshot.mjs restore <name|latest> [--file story/ledger/notes.md]
//                                                                 bring a file back (DEPTH.md unless --file says
//                                                                 otherwise), after first snapshotting it as it is
//
// Automatic: every edition script writes DEPTH.md through edlib's writeSafe, which takes a snapshot first, and skips
// it when nothing has changed since the last one. The tool never prints a file's text.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PREFIX = 'refs/snapshots/depth/';
export const DEPTH_FILE = 'story/DEPTH.md';
export const LEDGER_DIR = 'story/ledger';

const IDENTITY = {
  GIT_AUTHOR_NAME: 'DEPTH snapshot', GIT_AUTHOR_EMAIL: 'snapshot@localhost',
  GIT_COMMITTER_NAME: 'DEPTH snapshot', GIT_COMMITTER_EMAIL: 'snapshot@localhost',
};

function git(repo, args, { input, env, buffer = false } = {}) {
  const r = spawnSync('git', args, {
    cwd: repo,
    input,
    env: { ...process.env, ...IDENTITY, ...env },
    encoding: buffer ? 'buffer' : 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (r.error) throw new Error(`git ${args[0]} could not run: ${r.error.message}`);
  if (r.status !== 0) {
    const err = buffer ? r.stderr.toString('utf8') : r.stderr;
    throw new Error(`git ${args.join(' ')} failed: ${String(err).trim()}`);
  }
  return buffer ? r.stdout : r.stdout.trim();
}

/** The files a snapshot holds, as repository paths with forward slashes: DEPTH.md and each file of the ledger. */
export function filesToKeep(repo = REPO) {
  const out = [];
  if (fs.existsSync(path.join(repo, DEPTH_FILE))) out.push(DEPTH_FILE);
  const dir = path.join(repo, LEDGER_DIR);
  if (fs.existsSync(dir)) {
    for (const name of fs.readdirSync(dir).sort()) {
      if (fs.statSync(path.join(dir, name)).isFile()) out.push(`${LEDGER_DIR}/${name}`);
    }
  }
  return out;
}

const pad = (n) => String(n).padStart(2, '0');
/** A name that sorts by time: 2026-12-01-171205-before-the-rewrite (local time). */
export function nameFor(label, when = new Date()) {
  const stamp = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}-${pad(when.getHours())}${pad(when.getMinutes())}${pad(when.getSeconds())}`;
  const slug = String(label || 'snapshot').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'snapshot';
  return `${stamp}-${slug}`;
}

/** Every snapshot, newest first: { name, ref, commit, when, label }. */
export function listSnapshots({ repo = REPO } = {}) {
  const raw = git(repo, ['for-each-ref', '--sort=-refname', '--format=%(refname)%09%(objectname)%09%(committerdate:iso8601)%09%(subject)', PREFIX]);
  if (!raw) return [];
  return raw.split('\n').map((line) => {
    const [ref, commit, when, subject] = line.split('\t');
    return { name: ref.slice(PREFIX.length), ref, commit, when, label: subject.replace(/^DEPTH snapshot: /, '') };
  });
}

/** One snapshot by its full name, a unique beginning of it, or "latest". */
export function findSnapshot(which, { repo = REPO } = {}) {
  const all = listSnapshots({ repo });
  if (!all.length) throw new Error('There are no snapshots yet.');
  if (!which || which === 'latest') return all[0];
  const exact = all.find((s) => s.name === which);
  if (exact) return exact;
  const starts = all.filter((s) => s.name.startsWith(which));
  if (starts.length === 1) return starts[0];
  if (!starts.length) throw new Error(`No snapshot is called "${which}". "list" shows them.`);
  throw new Error(`"${which}" could be any of ${starts.length} snapshots; give more of the name.`);
}

/**
 * Take a snapshot of DEPTH.md and the ledger as they are on disk now. With `auto`, nothing is taken when they are
 * exactly as the newest snapshot holds them. Returns { name, commit, tree, files, skipped }.
 */
export function takeSnapshot({ label = 'snapshot', auto = false, repo = REPO, when = new Date() } = {}) {
  const files = filesToKeep(repo);
  if (!files.includes(DEPTH_FILE)) throw new Error(`${DEPTH_FILE} was not found in ${repo}`);
  const index = path.join(os.tmpdir(), `depth-snapshot-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.index`);
  let tree;
  try {
    // Each file goes into git exactly as it is on disk (no line-ending or other filters), into a scratch index of
    // our own, so that the project's own index is never touched.
    const shas = git(repo, ['hash-object', '-w', '--no-filters', '--', ...files]).split(/\r?\n/);
    if (shas.length !== files.length) throw new Error('git hash-object did not hash every file');
    const lines = files.map((f, i) => `100644 ${shas[i]}\t${f}`);
    git(repo, ['update-index', '--index-info'], { input: `${lines.join('\n')}\n`, env: { GIT_INDEX_FILE: index } });
    tree = git(repo, ['write-tree'], { env: { GIT_INDEX_FILE: index } });
  } finally {
    fs.rmSync(index, { force: true });
  }
  if (auto) {
    const newest = listSnapshots({ repo })[0];
    if (newest && git(repo, ['rev-parse', `${newest.commit}^{tree}`]) === tree) {
      return { name: newest.name, commit: newest.commit, tree, files, skipped: true };
    }
  }
  const message = `DEPTH snapshot: ${String(label).replace(/\s+/g, ' ').trim() || 'snapshot'}\n\nTaken ${when.toISOString()}, ${auto ? 'automatically' : 'by hand'}, of ${files.length} files.\n`;
  const commit = git(repo, ['commit-tree', tree], { input: message });
  let name = nameFor(label, when);
  const taken = new Set(listSnapshots({ repo }).map((s) => s.name));
  for (let n = 2; taken.has(name); n += 1) name = `${nameFor(label, when)}-${n}`;
  // The empty old value makes git refuse to overwrite a snapshot that already has this name.
  git(repo, ['update-ref', `${PREFIX}${name}`, commit, '']);
  return { name, commit, tree, files, skipped: false };
}

function writeWithRetry(file, bytes, tries = 5) {
  for (let i = 1; ; i += 1) {
    try { fs.writeFileSync(file, bytes); return; } catch (e) {
      if (i >= tries || !['UNKNOWN', 'EBUSY', 'EPERM', 'EACCES'].includes(e.code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
    }
  }
}

/**
 * Bring one file back from a snapshot, byte for byte, after first snapshotting everything as it is now, so that a
 * restore can itself be undone. Returns { from, file, safety }.
 */
export function restoreSnapshot(which, { file = DEPTH_FILE, repo = REPO } = {}) {
  const rel = file.replace(/\\/g, '/').replace(/^\.\//, '');
  const from = findSnapshot(which, { repo });
  const has = spawnSync('git', ['cat-file', '-e', `${from.commit}:${rel}`], { cwd: repo });
  if (has.status !== 0) throw new Error(`Snapshot ${from.name} does not hold ${rel}.`);
  const safety = takeSnapshot({ label: `before restoring ${rel} from ${from.name}`, auto: true, repo });
  const bytes = git(repo, ['cat-file', 'blob', `${from.commit}:${rel}`], { buffer: true });
  writeWithRetry(path.join(repo, rel), bytes);
  return { from, file: rel, safety };
}

/**
 * For edlib's writeSafe: before DEPTH.md itself is written, snapshot it as it is. Any other file is passed over.
 * A snapshot that cannot be taken stops the write. Returns the snapshot, or null when it was not DEPTH.md.
 */
export function snapshotBeforeWrite(file, { repo = REPO, label } = {}) {
  const target = path.resolve(String(file));
  const depth = path.resolve(repo, DEPTH_FILE);
  const same = process.platform === 'win32' ? target.toLowerCase() === depth.toLowerCase() : target === depth;
  if (!same || !fs.existsSync(depth)) return null;
  const script = path.basename(process.argv[1] || 'a script', '.mjs');
  try {
    const s = takeSnapshot({ label: label || `before ${script}`, auto: true, repo });
    console.log(s.skipped ? `  snapshot: unchanged since ${s.name}` : `  snapshot: ${s.name}`);
    return s;
  } catch (e) {
    throw new Error(`STOPPED. DEPTH.md was not written, because the snapshot before it could not be taken: ${e.message}`);
  }
}

// --- the command line ------------------------------------------------------------------------------------------------
const here = fileURLToPath(import.meta.url);
const isMain = Boolean(process.argv[1]) && (process.platform === 'win32'
  ? path.resolve(process.argv[1]).toLowerCase() === here.toLowerCase()
  : path.resolve(process.argv[1]) === here);
if (isMain) {
  const [cmd, ...rest] = process.argv.slice(2);
  const flag = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
  try {
    if (cmd === 'take') {
      const label = rest.filter((a) => !a.startsWith('--')).join(' ') || 'snapshot';
      const s = takeSnapshot({ label });
      console.log(`Snapshot ${s.name}: ${s.files.length} files (DEPTH.md and the ledger).`);
    } else if (cmd === 'list') {
      const all = listSnapshots();
      const n = Number(rest[0]) || 20;
      if (!all.length) console.log('There are no snapshots yet.');
      for (const s of all.slice(0, n)) console.log(`${s.name}   ${s.when}   ${s.label}`);
      if (all.length > n) console.log(`... and ${all.length - n} older ("list ${all.length}" shows them all).`);
    } else if (cmd === 'restore') {
      const which = rest.find((a) => !a.startsWith('--') && a !== flag('--file'));
      if (!which) throw new Error('Say which snapshot: a name from "list", or "latest".');
      const r = restoreSnapshot(which, { file: flag('--file') || DEPTH_FILE });
      console.log(`${r.file} is back as it was in ${r.from.name}.`);
      console.log(r.safety.skipped
        ? `What was there before is already kept, as ${r.safety.name}.`
        : `What was there before is kept as ${r.safety.name}, so this can be undone.`);
    } else {
      console.log('usage: node story/tools/snapshot.mjs take ["label"] | list [n] | restore <name|latest> [--file <path>]');
      process.exit(cmd ? 1 : 0);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
