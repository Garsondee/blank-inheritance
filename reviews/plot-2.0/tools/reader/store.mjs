// Her reading: the bookmark, how far she has read, which sections she has read as they stood, and her marks (C32).
//
// Kept in ledger/reader.json. Every change is also appended to ledger/reader-log.jsonl, which is never rewritten,
// so that nothing she marks can be lost to a bad write. The text of each section as she read it is kept in
// ledger/reader-snapshots.json (by its fingerprint), so that the reader can show her what changed since.
//
// The reader's server and the command line (tools/plot.mjs) both write here, so every write takes a lock.

import fs from 'node:fs';
import path from 'node:path';

export const FILES = { state: 'ledger/reader.json', log: 'ledger/reader-log.jsonl', snapshots: 'ledger/reader-snapshots.json' };
export const PENS = ['green', 'yellow', 'red'];

export function emptyState() {
  return { version: 1, bookmark: null, furthest: null, history: [], read: {}, marks: [] };
}

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function withLock(root, fn) {
  const lock = path.join(root, 'ledger', '.reader.lock');
  const started = Date.now();
  for (;;) {
    try { fs.mkdirSync(lock); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      try { if (Date.now() - fs.statSync(lock).mtimeMs > 10000) { fs.rmdirSync(lock); continue; } } catch { /* it went */ }
      if (Date.now() - started > 5000) throw new Error('the reader store is locked: ledger/.reader.lock');
      sleep(25);
    }
  }
  try { return fn(); } finally { try { fs.rmdirSync(lock); } catch { /* already gone */ } }
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {
    if (e.code === 'ENOENT') return fallback;
    throw new Error(`${file} cannot be read: ${e.message}`);
  }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(value, null, 1)}\n`, 'utf8');
  for (let i = 0; ; i += 1) {
    try { fs.renameSync(tmp, file); return; } catch (e) {
      if (i > 20 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e;
      sleep(30);
    }
  }
}

export function openStore(root) {
  const at = (rel) => path.join(root, rel);
  const load = () => ({ ...emptyState(), ...readJson(at(FILES.state), emptyState()) });
  const log = (entry) => fs.appendFileSync(at(FILES.log), `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`, 'utf8');
  return {
    load,
    /** Change the state under the lock. `fn` may return log entries (one or a list). */
    update(fn) {
      return withLock(root, () => {
        const state = load();
        const entries = fn(state);
        writeJson(at(FILES.state), state);
        for (const e of [].concat(entries || [])) log(e);
        return state;
      });
    },
    snapshots: {
      get: (h) => readJson(at(FILES.snapshots), {})[h] || null,
      put(list) {
        if (!list.length) return;
        withLock(root, () => {
          const all = readJson(at(FILES.snapshots), {});
          let changed = false;
          for (const { hash, text } of list) if (hash && !(hash in all)) { all[hash] = text; changed = true; }
          if (changed) writeJson(at(FILES.snapshots), all);
        });
      },
    },
  };
}

// ---------------------------------------------------------------- changes to a mark

const clean = (s, n) => String(s == null ? '' : s).slice(0, n);

/** A new mark, or her change to one: only the fields that are hers are taken from what the page sends. */
export function upsertMark(state, input, now = new Date().toISOString()) {
  if (!input || typeof input.id !== 'string' || !/^[\w-]{6,64}$/.test(input.id)) throw new Error('a mark needs an id');
  if (input.colour !== undefined && !PENS.includes(input.colour)) throw new Error(`no such pen: ${input.colour}`);
  let m = state.marks.find((x) => x.id === input.id);
  if (!m) {
    if (!input.colour || !input.sec || (!input.exact && !input.figure)) throw new Error('a new mark needs a pen, a section, and words or a picture');
    m = {
      id: input.id,
      n: 1 + Math.max(0, ...state.marks.map((x) => x.n || 0)),
      colour: input.colour,
      sec: clean(input.sec, 120),
      k: clean(input.k, 140),
      exact: clean(input.exact, 4000),
      prefix: clean(input.prefix, 80),
      suffix: clean(input.suffix, 80),
      figure: input.figure ? clean(input.figure, 160) : null,
      sectionTitle: clean(input.sectionTitle, 200),
      note: clean(input.note, 8000),
      created: now,
      updated: now,
      status: 'open',
      deleted: false,
      noteId: null,
      harvested: null,
      did: '',
      closed: null,
    };
    state.marks.push(m);
    return { m, entry: { op: 'mark', mark: m } };
  }
  const before = { colour: m.colour, note: m.note };
  if (input.colour) m.colour = input.colour;
  if (input.note !== undefined) m.note = clean(input.note, 8000);
  if (input.deleted !== undefined) m.deleted = Boolean(input.deleted);
  m.updated = now;
  return { m, entry: { op: input.deleted ? 'delete' : 'change', id: m.id, n: m.n, before, after: { colour: m.colour, note: m.note, deleted: m.deleted } } };
}

/**
 * The bookmark moves. `furthest` is the furthest she has ever read, by reading order; `passed` are the sections
 * the bookmark has now gone past (or reached the end of), each with its fingerprint as it stands: the story's, and
 * its mechanics card's when it has one.
 */
export function moveBookmark(state, where, { order, passed, now = new Date().toISOString() }) {
  const mark = { sec: clean(where.sec, 120), k: clean(where.k, 140), text: clean(where.text, 120), at: now };
  state.bookmark = mark;
  if (!state.furthest || order(mark) >= order(state.furthest)) state.furthest = mark;
  state.history = [...(state.history || []), { sec: mark.sec, k: mark.k, at: now }].slice(-200);
  for (const p of passed) state.read[p.id] = { hash: p.hash, ...(p.mech ? { mech: p.mech } : {}), at: now };
  return { op: 'bookmark', where: mark, read: passed.map((p) => p.id) };
}
