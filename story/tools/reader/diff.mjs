// What changed in a section since she read it (C32): a diff by words, shown as the section's text with what was
// added and what was taken out. Myers' algorithm; it gives up, and shows the old and the new whole, when the two
// are too far apart for a diff to be worth reading.

const PARA = '¶';

/** Words and the spaces between them. A paragraph break is one token; any other run of space is one space. */
export function tokens(text) {
  return (String(text).match(/\s+|[^\s]+/g) || []).map((t) => (/^\s+$/.test(t) ? (/\n\s*\n/.test(t) ? PARA : ' ') : t));
}

/** Myers' diff of two lists: [{op: '=' | '+' | '-', t}], or null if it would take more than `limit` edits. */
export function diff(a, b, limit = 2500) {
  const n = a.length;
  const m = b.length;
  const max = n + m;
  const off = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace = [];
  for (let d = 0; d <= Math.min(max, limit); d += 1) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      let x = (k === -d || (k !== d && v[off + k - 1] < v[off + k + 1])) ? v[off + k + 1] : v[off + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) { x += 1; y += 1; }
      v[off + k] = x;
      if (x >= n && y >= m) return back(trace, a, b, off);
    }
  }
  return null;
}

function back(trace, a, b, off) {
  const out = [];
  let x = a.length;
  let y = b.length;
  for (let d = trace.length - 1; d >= 0; d -= 1) {
    const v = trace[d];
    const k = x - y;
    const prevK = (k === -d || (k !== d && v[off + k - 1] < v[off + k + 1])) ? k + 1 : k - 1;
    const px = v[off + prevK];
    const py = px - prevK;
    while (x > px && y > py) { out.push({ op: '=', t: a[x - 1] }); x -= 1; y -= 1; }
    if (d > 0) {
      if (x === px) out.push({ op: '+', t: b[y - 1] }); else out.push({ op: '-', t: a[x - 1] });
    }
    x = px;
    y = py;
  }
  return out.reverse();
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** The old text and the new, as HTML paragraphs with <ins> and <del>. `same` is true when nothing changed. */
export function diffHtml(before, after) {
  const a = tokens(before);
  const b = tokens(after);
  const ops = diff(a, b);
  if (!ops) {
    const para = (t) => `<p>${esc(t).replace(/\n\s*\n/g, '</p><p>')}</p>`;
    return { same: false, whole: true, html: `<div class="diff-old"><del>${para(before)}</del></div><div class="diff-new"><ins>${para(after)}</ins></div>` };
  }
  const runs = [];
  for (const o of ops) {
    const last = runs[runs.length - 1];
    if (last && last.op === o.op) last.t.push(o.t); else runs.push({ op: o.op, t: [o.t] });
  }
  const isWord = (t) => t !== ' ' && t !== PARA;
  const added = ops.filter((o) => o.op === '+' && isWord(o.t)).length;
  const removed = ops.filter((o) => o.op === '-' && isWord(o.t)).length;
  const html = phrases(runs).map((r) => {
    const body = r.t.map((t) => (t === PARA ? '</p><p>' : esc(t))).join('');
    if (r.op === '+') return `<ins>${body}</ins>`;
    if (r.op === '-') return `<del>${body}</del>`;
    return body;
  }).join('');
  return { same: added === 0 && removed === 0, whole: false, added, removed, html: `<p>${html}</p>` };
}

/**
 * Changes read as phrases, not word by word: where two changes are separated only by a space, or by one short
 * word, the space or the word is taken into both, so "came out of" and "stepped into" are shown whole.
 */
export function phrases(runs) {
  const out = [];
  let i = 0;
  while (i < runs.length) {
    if (runs[i].op === '=') { out.push(runs[i]); i += 1; continue; }
    const del = [];
    const ins = [];
    let j = i;
    for (; j < runs.length; j += 1) {
      const r = runs[j];
      if (r.op === '-') { del.push(...r.t); continue; }
      if (r.op === '+') { ins.push(...r.t); continue; }
      const words = r.t.filter((t) => t !== ' ');
      const small = !r.t.includes(PARA) && (words.length === 0 || (words.length === 1 && words[0].length <= 4));
      if (small && j + 1 < runs.length && runs[j + 1].op !== '=') { del.push(...r.t); ins.push(...r.t); continue; }
      break;
    }
    if (del.length) out.push({ op: '-', t: del });
    if (ins.length) out.push({ op: '+', t: ins });
    i = j;
  }
  return out;
}
