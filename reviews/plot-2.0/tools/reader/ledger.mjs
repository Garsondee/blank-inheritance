// Her marks enter the ledger as her notes do (C32). `notes harvest` gives each new mark an N number in
// ledger/notes.md, with her words word for word; `notes close` sends my answer back, so the reader shows it to her;
// `marks` prints them with the words around each; and the state page says how far she has read.

import fs from 'node:fs';
import path from 'node:path';
import { read, write, parseRecords } from '../lib.mjs';
import { openStore } from './store.mjs';
import { buildModel, sectionTexts, findBlock, progress } from './model.mjs';
import { locate } from './anchor.mjs';

const PEN = { green: 'Encourage', yellow: 'Discuss', red: 'Problem' };
const GOAL = ['P0', 'P1', 'P2', 'B1', 'B2'];
const day = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const oneLine = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const seenOf = (m) => ({ colour: m.colour, note: m.note || '', deleted: Boolean(m.deleted) });

function onWhat(m) {
  return m.figure ? `the picture ${m.figure}` : `"…${clip(oneLine(m.exact), 240)}…"`;
}

/** The record of one mark, as ledger/notes.md keeps her notes. */
export function recordFor(id, m) {
  const lines = [`## ${id} · ${m.sectionTitle || m.sec}`, `when: ${day(m.created)}`,
    `where: the reader · ${m.sec} · ${m.colour} (${PEN[m.colour]}) on ${onWhat(m)}`, `mark: ${m.id} · ${m.colour}`];
  if (m.note) lines.push(...m.note.split(/\r?\n/).map((l) => `> ${l}`));
  else lines.push(`summary: marked ${m.colour} (${PEN[m.colour].toLowerCase()}), without a note`);
  lines.push('did:', 'status: open');
  return lines.join('\n');
}

function replaceRecord(text, id, fn) {
  const at = text.indexOf(`## ${id} · `);
  if (at < 0) return text;
  const end = text.indexOf('\n## ', at + 1);
  const block = text.slice(at, end < 0 ? text.length : end);
  return text.slice(0, at) + fn(block) + (end < 0 ? '' : text.slice(end));
}

/** Number every new mark, and bring her later changes to a mark (its pen, her words, its removal) into its record. */
export function harvestMarks(root, { next = 1, today = '' } = {}) {
  const store = openStore(root);
  const state = store.load();
  let text = read(root, 'ledger/notes.md').trimEnd();
  const records = parseRecords(text, 'ledger/notes.md');
  let n = Math.max(next, 1 + Math.max(0, ...records.map((r) => (/^N(\d{3,})$/.exec(r.id) ? Number(r.id.slice(1)) : 0))));
  const updates = [];
  const lines = [];
  let added = 0;
  let changed = 0;
  for (const m of state.marks) {
    if (!m.noteId) {
      if (m.deleted) continue;
      const id = `N${String(n).padStart(3, '0')}`;
      n += 1;
      text += `\n\n${recordFor(id, m)}`;
      updates.push({ id: m.id, noteId: id, seen: seenOf(m) });
      lines.push(`${id} · the reader · ${m.colour} · ${m.sectionTitle || m.sec}`);
      added += 1;
      continue;
    }
    const seen = m.seen || seenOf(m);
    const now = seenOf(m);
    if (seen.colour === now.colour && seen.note === now.note && seen.deleted === now.deleted) continue;
    text = replaceRecord(text, m.noteId, (block) => {
      let b = block.replace(/^mark: .*$/m, `mark: ${m.id} · ${m.colour}`).replace(/^where: (.*) · (green|yellow|red) \((\w+)\) on /m, (all, pre) => `where: ${pre} · ${m.colour} (${PEN[m.colour]}) on `);
      const body = b.split('\n').filter((l) => !l.startsWith('> ') && !l.startsWith('summary: marked '));
      const at = body.findIndex((l) => l.startsWith('did:'));
      const said = m.note ? m.note.split(/\r?\n/).map((l) => `> ${l}`) : [`summary: marked ${m.colour} (${PEN[m.colour].toLowerCase()}), without a note`];
      const was = `was: ${today || day(new Date().toISOString())}, ${seen.colour}${seen.note ? `: "${oneLine(seen.note)}"` : ', without a note'}`;
      body.splice(at < 0 ? body.length : at, 0, ...said, was);
      b = body.join('\n');
      if (m.deleted && !seen.deleted) b = b.replace(/^did:.*$/m, 'did: She took this mark out in the reader.').replace(/^status: open$/m, 'status: done');
      return b;
    });
    updates.push({ id: m.id, seen: now });
    lines.push(`${m.noteId} changed in the reader${m.deleted ? ' (taken out)' : ''}`);
    changed += 1;
  }
  if (added || changed) {
    write(root, 'ledger/notes.md', `${text}\n`);
    const when = new Date().toISOString();
    store.update((s) => {
      for (const u of updates) {
        const x = s.marks.find((m) => m.id === u.id);
        if (!x) continue;
        if (u.noteId) { x.noteId = u.noteId; x.harvested = when; }
        x.seen = u.seen;
      }
      return { op: 'harvest', notes: updates.map((u) => u.noteId).filter(Boolean), changed: updates.filter((u) => !u.noteId).map((u) => u.id) };
    });
  }
  return { added, changed, lines };
}

/** My answer to a mark, which the reader shows her beside it. */
export function answerMark(root, markId, { status = 'done', did = '' } = {}) {
  const store = openStore(root);
  store.update((s) => {
    const m = s.marks.find((x) => x.id === markId);
    if (!m) return null;
    m.status = status;
    m.did = did;
    m.closed = new Date().toISOString();
    return { op: 'answer', id: m.id, n: m.n, status, did };
  });
}

function loadModel(root) {
  const readOr = (rel) => { try { return fs.readFileSync(path.join(root, rel), 'utf8'); } catch { return ''; } };
  return buildModel({ depth: readOr('DEPTH.md') });
}

/** Her marks, in reading order, each with the words around it in DEPTH.md and where to find them. */
export function describeMarks(root, { all = false } = {}) {
  const state = openStore(root).load();
  const model = loadModel(root);
  const marks = state.marks.filter((m) => !m.deleted && (all || !['done', 'overruled', 'declined'].includes(m.status)));
  const out = [`# Her marks from the reader${all ? '' : ' (open)'}`, ''];
  out.push(...readingSummary(root, { state, model }), '');
  if (!marks.length) { out.push('No marks.'); return out.join('\n'); }
  const order = new Map(model.sections.map((s, i) => [s.id, i]));
  marks.sort((a, b) => ((order.get(a.sec) ?? 1e6) - (order.get(b.sec) ?? 1e6)) || (a.n - b.n));
  for (const c of ['red', 'yellow', 'green']) {
    const mine = marks.filter((m) => m.colour === c);
    if (!mine.length) continue;
    out.push(`## ${PEN[c]} (${c}): ${mine.length}`, '');
    for (const m of mine) {
      const sec = model.sections.find((s) => s.id === m.sec);
      const head = `- #${m.n}${m.noteId ? ` · ${m.noteId}` : ' · not harvested yet'} · ${m.sec} · ${sec ? sec.title : (m.sectionTitle || '(section gone)')}${m.status !== 'open' ? ` · ${m.status}` : ''}`;
      out.push(head);
      if (m.figure) out.push(`  picture: ${m.figure}`);
      else if (sec) {
        const texts = sectionTexts(sec);
        const whole = texts.map((t) => t.text).join('\n');
        const hit = locate(whole, m);
        if (!hit) out.push(`  (the words are no longer in this section) "${clip(oneLine(m.exact), 300)}"`);
        else {
          let at = 0;
          const block = texts.find((t) => { const end = at + t.text.length; const inside = hit.start >= at && hit.start <= end; at = end + 1; return inside; }) || texts[0];
          const b = model.sections.find((s) => s.id === m.sec).blocks.find((x) => [x.k, ...(x.items || []).map((i) => i.k), ...(x.rows || []).map((r) => r.k)].includes(block.k));
          const local = locate(block.text, m);
          const shown = local ? `${block.text.slice(0, local.start)}»${block.text.slice(local.start, local.end)}«${block.text.slice(local.end)}` : block.text;
          out.push(`  DEPTH.md:${b ? b.line : sec.line} · ${clip(oneLine(shown), 700)}`);
        }
      } else out.push(`  "${clip(oneLine(m.exact), 300)}"`);
      if (m.note) out.push(`  her note: ${m.note.split(/\r?\n/).join(' / ')}`);
      if (m.did) out.push(`  answered: ${m.did}`);
      out.push('');
    }
  }
  return out.join('\n');
}

/** How far she has read, and what changed after she read it: for the state page and the marks list. */
export function readingSummary(root, { state = openStore(root).load(), model = loadModel(root) } = {}) {
  const lines = [];
  const where = state.bookmark ? findBlock(model, state.bookmark) : null;
  const sec = where ? model.sections.find((s) => s.id === where.split('#')[0]) : null;
  if (!sec) {
    lines.push(state.bookmark ? `- The bookmark was in ${state.bookmark.sec}, which is gone. Its section has been rewritten or renamed.` : '- No bookmark yet. She reads in the reader: `Read the plot.cmd`, or `node tools/reader/server.mjs --open`.');
  } else {
    lines.push(`- **Bookmark:** ${sec.id} · ${sec.title}, set ${day(state.bookmark.at)}.`);
  }
  const far = state.furthest ? findBlock(model, state.furthest) : null;
  const units = progress(model, far);
  const goal = units.filter((u) => GOAL.includes(u.id));
  const words = goal.reduce((a, u) => a + u.words, 0);
  const done = goal.reduce((a, u) => a + u.read, 0);
  lines.push(`- **Read before play** (the one page, Part One, the induction, Books One and Two): ${words ? Math.round((100 * done) / words) : 0}%. ${goal.map((u) => `${u.id} ${u.pct}%`).join(' · ')}.`);
  const changed = model.sections.filter((s) => state.read[s.id] && state.read[s.id].hash !== s.hash);
  lines.push(changed.length ? `- **Changed since she read them** (${changed.length}): ${changed.map((s) => `${s.id} · ${s.title}`).join('; ')}.` : '- Nothing she has read has changed since.');
  const open = state.marks.filter((m) => !m.deleted && m.status === 'open');
  const count = (c) => open.filter((m) => m.colour === c).length;
  const fresh = state.marks.filter((m) => !m.deleted && !m.noteId).length;
  lines.push(`- **Her marks, open:** ${count('red')} red, ${count('yellow')} yellow, ${count('green')} green.${fresh ? ` ${fresh} not yet numbered: run \`notes harvest\`.` : ''} \`node tools/plot.mjs marks\` lists them.`);
  return lines;
}
