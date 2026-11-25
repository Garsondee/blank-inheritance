// The plot reader's page (C32): contents and progress, the bookmark, three marker pens, the marks drawer, the
// picture viewer, and live updates. It saves to the reader's server; a save that fails is kept in this browser
// and sent again, so nothing she marks is lost.

import { textNodes, offsetOf, wrapText, unwrap, describe, locate } from '/anchor.mjs';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const boot = JSON.parse($('#boot').textContent);
const story = $('#story');
const PEN_NAMES = { green: 'Encourage', yellow: 'Discuss', red: 'Problem' };
const PEN_HELP = { green: 'I like this, encourage it', yellow: 'Come back to this and discuss it', red: 'This is a problem' };
const GOAL = ['P0', 'P1', 'P2', 'B1', 'B2'];
/** A mark Claude has answered (done, or overruled, or declined, with what he did). */
const answered = (m) => Boolean(m && m.status && !['open', 'question'].includes(m.status));
const UNIT_NAMES = { P0: 'One page', P1: 'Part One', P2: 'Induction', B1: 'Book One', B2: 'Book Two', B3: 'Book Three', B4: 'Book Four', B5: 'Book Five', P3: 'Afterwards' };

const prefs = {
  get(k, d) { try { const v = localStorage.getItem(`plot-reader:${k}`); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`plot-reader:${k}`, JSON.stringify(v)); } catch { /* private window */ } },
};

let state = { marks: [], bookmark: null, furthest: null, read: {} };
let orphans = [];
let pen = '';
let lastLocalWrite = 0;
let stateWaiting = false;
let storyVersion = boot.version;

// ---------------------------------------------------------------- preferences
function applyPrefs() {
  const theme = prefs.get('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.setProperty('--fs', `${prefs.get('fs', innerWidth < 600 ? 18 : 20)}px`);
  document.body.classList.toggle('toc-hidden', prefs.get('tocHidden', false) && innerWidth > 900);
  document.body.classList.toggle('hide-done', prefs.get('hideDone', false));
}
applyPrefs();
$('#theme-toggle').onclick = () => { prefs.set('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); applyPrefs(); };
const size = (d) => () => {
  const anchor = topBlock();
  prefs.set('fs', Math.max(15, Math.min(28, prefs.get('fs', 20) + d)));
  applyPrefs();
  if (anchor) anchor.el.scrollIntoView({ block: 'start' });
  placeRibbon();
};
$('#size-down').onclick = size(-1);
$('#size-up').onclick = size(1);
$('#toc-toggle').onclick = () => {
  if (innerWidth <= 900) { document.body.classList.toggle('toc-open'); return; }
  prefs.set('tocHidden', !document.body.classList.contains('toc-hidden'));
  applyPrefs();
  placeRibbon();
};

// ---------------------------------------------------------------- the story's sections, in order
const sections = $$('.sec[data-sec]');
const secById = new Map(sections.map((s) => [s.dataset.sec, s]));
const order = new Map();
{ let n = 0; for (const s of sections) for (const el of $$('[data-k]', s)) order.set(el.dataset.k, n++); }
const blockByKey = (k) => (k ? story.querySelector(`[data-k="${CSS.escape(k)}"]`) : null);
const lastKeyOf = (sec) => { const ks = $$('[data-k]', sec); return ks.length ? ks[ks.length - 1].dataset.k : null; };

/** The block a bookmark points at, found again even if the story moved: by key, else by its first words. */
function findBookmark(where) {
  if (!where) return null;
  const sec = secById.get(where.sec);
  if (!sec) return null;
  const squash = (s) => String(s || '').replace(/\s+/g, '');
  const start = squash(where.text).slice(0, 40);
  const byKey = blockByKey(where.k);
  if (byKey && sec.contains(byKey) && (!start || squash(textNodes(byKey).text).startsWith(start))) return byKey;
  if (start) { const moved = $$('[data-k]', sec).find((el) => squash(textNodes(el).text).startsWith(start)); if (moved) return moved; }
  return (byKey && sec.contains(byKey)) ? byKey : $('.sec-head', sec);
}

// ---------------------------------------------------------------- saving
const outbox = prefs.get('outbox', []);
let saveTimer = null;
async function api(path, body) {
  const res = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || res.statusText); e.refused = res.status === 400; throw e; }
  return data;
}
async function save(path, body) {
  lastLocalWrite = Date.now();
  try {
    const r = await api(path, body);
    if (r.state) state = r.state;
    unsaved(false);
    return r;
  } catch (e) {
    if (e.refused) { toast(`Not saved: ${e.message}`, { warn: true }); throw e; }
    outbox.push({ path, body });
    prefs.set('outbox', outbox);
    unsaved(true);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 5000);
    return null;
  }
}
async function flush() {
  while (outbox.length) {
    const job = outbox[0];
    try { const r = await api(job.path, job.body); if (r.state) state = r.state; outbox.shift(); prefs.set('outbox', outbox); } catch (e) {
      if (e.refused) { outbox.shift(); prefs.set('outbox', outbox); continue; }
      saveTimer = setTimeout(flush, 5000);
      unsaved(true);
      return;
    }
  }
  unsaved(false);
  drawAll();
}
let unsavedToast = null;
function unsaved(on) {
  if (on && !unsavedToast) unsavedToast = toast('Not saved yet: the reader has stopped. Start it again (Read the plot) and your marks will be saved.', { warn: true, sticky: true });
  if (!on && unsavedToast) { unsavedToast.remove(); unsavedToast = null; }
}

// ---------------------------------------------------------------- toasts
function toast(text, { warn = false, sticky = false, action = null, ms = 3200 } = {}) {
  const el = document.createElement('div');
  el.className = `toast${warn ? ' warn' : ''}`;
  el.textContent = text;
  if (action) {
    const b = document.createElement('button');
    b.textContent = action.label;
    b.onclick = () => { action.run(); el.remove(); };
    el.append(b);
  }
  $('#toasts').append(el);
  if (!sticky) setTimeout(() => el.remove(), ms);
  return el;
}

// ---------------------------------------------------------------- marks in the text
function hintFor(sec, m) {
  const el = blockByKey(m.k);
  if (!el || !sec.contains(el)) return 0;
  const { text, nodes } = textNodes(sec);
  return offsetOf(sec, nodes, el, 0, text.length);
}
function makeMarkEl(m) {
  const e = document.createElement('mark');
  e.className = 'pen';
  e.dataset.pen = m.colour;
  e.dataset.mid = m.id;
  if (answered(m)) e.classList.add('done');
  if (m.note) e.classList.add('has-note');
  e.title = `${PEN_NAMES[m.colour]}${m.note ? `: ${m.note.slice(0, 140)}` : ''}`;
  return e;
}
function drawMarks() {
  unwrap(story, 'mark.pen');
  for (const el of $$('.marked')) el.classList.remove('marked', 'm-green', 'm-yellow', 'm-red', 'm-done');
  orphans = [];
  const live = state.marks.filter((m) => !m.deleted);
  const bySec = new Map();
  for (const m of live) { if (!bySec.has(m.sec)) bySec.set(m.sec, []); bySec.get(m.sec).push(m); }
  for (const [id, marks] of bySec) {
    const sec = secById.get(id);
    for (const m of marks) {
      if (m.figure) {
        const scope = sec || story;
        const hits = $$(`[data-fig="${CSS.escape(m.figure)}"], .face[data-file="${CSS.escape(m.figure)}"], .thumb[data-file="${CSS.escape(m.figure)}"]`, scope);
        if (!hits.length) { orphans.push(m); continue; }
        for (const h of hits) { h.classList.add('marked', `m-${m.colour}`); if (answered(m)) h.classList.add('m-done'); }
        continue;
      }
      let root = sec;
      let hit = root ? locate(textNodes(root).text, m, hintFor(root, m)) : null;
      if (!hit) {
        for (const other of sections) {
          if (other === sec) continue;
          const h = locate(textNodes(other).text, m);
          if (h && h.exact) { root = other; hit = h; break; }
        }
      }
      if (!hit) { orphans.push(m); continue; }
      const els = wrapText(root, hit.start, hit.end, () => makeMarkEl(m));
      if (els.length) els[els.length - 1].classList.add('last'); else orphans.push(m);
    }
  }
  $('#marks-count').textContent = String(live.length);
  for (const li of $$('#toc li[data-for]')) {
    const n = live.filter((m) => m.sec === li.dataset.for).length;
    li.classList.toggle('has-marks', n > 0);
    const a = $('a', li);
    if (n) a.dataset.marks = String(n); else delete a.dataset.marks;
  }
}

// ---------------------------------------------------------------- making a mark from a selection
function sectionOf(node) { const el = node.nodeType === 1 ? node : node.parentElement; return el ? el.closest('.sec[data-sec]') : null; }
function keyOf(node, sec) { const el = (node.nodeType === 1 ? node : node.parentElement).closest('[data-k]'); return el && sec.contains(el) ? el.dataset.k : `${sec.dataset.sec}#h`; }

function draftFromSelection() {
  const sel = getSelection();
  if (!sel.rangeCount || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  const sec = sectionOf(range.startContainer);
  if (!sec || !story.contains(sec)) return null;
  const { text, nodes } = textNodes(sec);
  let start = offsetOf(sec, nodes, range.startContainer, range.startOffset, text.length);
  let end = sec.contains(range.endContainer) ? offsetOf(sec, nodes, range.endContainer, range.endOffset, text.length) : text.length;
  while (start < end && /\s/.test(text[start])) start += 1;
  while (end > start && /\s/.test(text[end - 1])) end -= 1;
  // A pen marks whole words, as a highlighter would: a selection that starts or ends inside a word takes all of it.
  const inWord = /[\p{L}\p{N}'’-]/u;
  while (start > 0 && inWord.test(text[start - 1]) && inWord.test(text[start])) start -= 1;
  while (end < text.length && inWord.test(text[end]) && inWord.test(text[end - 1])) end += 1;
  if (end - start < 2) return null;
  return { sec: sec.dataset.sec, k: keyOf(range.startContainer, sec), sectionTitle: sec.dataset.title, ...describe(text, start, end), rect: range.getBoundingClientRect() };
}

async function createMark(draft, colour) {
  const { rect, ...rest } = draft;
  const m = { id: crypto.randomUUID(), colour, ...rest, note: '', status: 'open', created: new Date().toISOString() };
  state.marks.push(m);
  drawMarks();
  drawDrawer();
  getSelection().removeAllRanges();
  const r = await save('/api/mark', m);
  if (r && r.mark) Object.assign(m, r.mark);
  if (colour !== 'green') openMarkPop(m.id, true);
  else toast(`Marked to encourage (#${m.n || '…'})`, { action: { label: 'Add a note', run: () => openMarkPop(m.id, true) } });
  return m;
}

let palette = null;
function hidePalette() { if (palette) { palette.remove(); palette = null; } }
function showPalette(draft) {
  hidePalette();
  palette = document.createElement('div');
  palette.className = 'palette';
  palette.innerHTML = '<span>Mark</span><button class="green" title="Encourage (1)"></button><button class="yellow" title="Discuss (2)"></button><button class="red" title="Problem (3)"></button>';
  palette.addEventListener('mousedown', (e) => e.preventDefault());
  for (const c of ['green', 'yellow', 'red']) $(`.${c}`, palette).onclick = () => { hidePalette(); createMark(draft, c); };
  document.body.append(palette);
  const r = draft.rect;
  const w = palette.offsetWidth;
  palette.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + scrollX}px`;
  palette.style.top = `${r.top + scrollY - 44}px`;
}

document.addEventListener('mouseup', (e) => {
  if (e.target.closest('.pop, .palette, .bar, .drawer, .lightbox, .toc-pane, button, textarea')) return;
  setTimeout(() => {
    const draft = draftFromSelection();
    if (!draft) { hidePalette(); return; }
    closePop();
    if (pen) createMark(draft, pen); else showPalette(draft);
  }, 0);
});

// ---------------------------------------------------------------- the pens
function setPen(p) {
  pen = p;
  document.body.classList.remove('pen-green', 'pen-yellow', 'pen-red');
  if (p) document.body.classList.add(`pen-${p}`);
  for (const b of $$('.pen-btn')) b.setAttribute('aria-pressed', String(b.dataset.pen === p));
}
for (const b of $$('.pen-btn')) b.onclick = () => setPen(b.dataset.pen);

// ---------------------------------------------------------------- a mark's popover
let pop = null;
let popMark = null;
let noteTimer = null;
function closePop() {
  if (!pop) return;
  flushNote();
  pop.remove();
  pop = null;
  popMark = null;
  if (stateWaiting) { stateWaiting = false; refreshState(); }
}
function flushNote() {
  if (!pop || !popMark) return;
  clearTimeout(noteTimer);
  const ta = $('textarea', pop);
  if (ta && ta.value !== (popMark.note || '')) {
    popMark.note = ta.value;
    save('/api/mark', { id: popMark.id, note: ta.value });
    drawMarks();
  }
}
function escapeHtml(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
function when(iso) { try { return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); } catch { return ''; } }

function openMarkPop(id, focus = false) {
  closePop();
  hidePalette();
  const m = state.marks.find((x) => x.id === id);
  if (!m) return;
  const anchor = story.querySelector(`mark.pen[data-mid="${CSS.escape(id)}"]`);
  popMark = m;
  pop = document.createElement('div');
  pop.className = 'pop';
  pop.setAttribute('role', 'dialog');
  pop.innerHTML = `<div class="pop-head"><span class="dot" style="background:var(--pen-${m.colour}-ink)"></span><b>${PEN_NAMES[m.colour]}</b><span class="n">#${m.n || '…'} · ${when(m.created)}</span><button class="pop-close" title="Close (Esc)">×</button></div>
    <blockquote class="pop-quote">${escapeHtml(m.exact || m.figure || '')}</blockquote>
    <textarea placeholder="${escapeHtml(PEN_HELP[m.colour])}. A note, if you want one.">${escapeHtml(m.note || '')}</textarea>
    <div class="pop-row"><span class="saved">${m.note ? 'Saved' : 'Optional'}</span><span class="swatches">${['green', 'yellow', 'red'].map((c) => `<button class="swatch ${c}" data-c="${c}" title="${PEN_NAMES[c]}" aria-pressed="${c === m.colour}"></button>`).join('')}</span><button class="remove">Remove</button></div>
    ${answered(m) && m.did ? `<div class="reply"><b>Claude:</b> ${escapeHtml(m.did)}</div>` : m.noteId ? `<div class="hint">Logged as ${escapeHtml(m.noteId)}.</div>` : ''}`;
  document.body.append(pop);
  const r = (anchor || story).getBoundingClientRect();
  const w = pop.offsetWidth;
  pop.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left)) + scrollX}px`;
  const below = r.bottom + 10;
  pop.style.top = `${(below + pop.offsetHeight > innerHeight - 10 ? Math.max(70, r.top - pop.offsetHeight - 10) : below) + scrollY}px`;
  const ta = $('textarea', pop);
  ta.addEventListener('input', () => {
    $('.saved', pop).textContent = 'Typing…';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { flushNote(); if (pop) $('.saved', pop).textContent = 'Saved'; }, 700);
  });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); closePop(); } });
  $('.pop-close', pop).onclick = closePop;
  for (const s of $$('.swatch', pop)) s.onclick = () => { m.colour = s.dataset.c; save('/api/mark', { id: m.id, colour: m.colour }); drawMarks(); drawDrawer(); openMarkPop(m.id); };
  $('.remove', pop).onclick = () => {
    m.deleted = true;
    save('/api/mark', { id: m.id, deleted: true });
    closePop();
    drawMarks();
    drawDrawer();
    toast('Mark removed', { action: { label: 'Undo', run: () => { m.deleted = false; save('/api/mark', { id: m.id, deleted: false }); drawMarks(); drawDrawer(); } } });
  };
  if (focus) ta.focus();
}
story.addEventListener('click', (e) => {
  const mk = e.target.closest('mark.pen');
  if (mk && getSelection().isCollapsed) { e.preventDefault(); openMarkPop(mk.dataset.mid); }
});
document.addEventListener('mousedown', (e) => {
  if (pop && !e.target.closest('.pop') && !e.target.closest('mark.pen')) closePop();
  if (palette && !e.target.closest('.palette')) hidePalette();
});

// ---------------------------------------------------------------- the drawer
let filter = prefs.get('filter', 'open');
function drawDrawer() {
  const d = $('#drawer');
  if (d.hidden) return;
  const live = state.marks.filter((m) => !m.deleted);
  const lost = new Set(orphans.map((m) => m.id));
  const count = (f) => live.filter(f).length;
  const chips = [
    ['open', 'Open', (m) => !answered(m)],
    ['green', 'Encourage', (m) => m.colour === 'green'],
    ['yellow', 'Discuss', (m) => m.colour === 'yellow'],
    ['red', 'Problem', (m) => m.colour === 'red'],
    ['done', 'Answered', (m) => answered(m)],
    ['lost', 'Text changed', (m) => lost.has(m.id)],
    ['all', 'All', () => true],
  ];
  const f = (chips.find((c) => c[0] === filter) || chips[0])[2];
  const pos = (m) => {
    const el = story.querySelector(`mark.pen[data-mid="${CSS.escape(m.id)}"]`)
      || (m.figure ? story.querySelector(`[data-fig="${CSS.escape(m.figure)}"], [data-file="${CSS.escape(m.figure)}"]`) : null);
    const k = el ? el.closest('[data-k]') : blockByKey(m.k);
    return order.get(k ? k.dataset.k : `${m.sec}#h`) ?? 1e9;
  };
  const shown = live.filter(f).sort((a, b) => pos(a) - pos(b));
  d.innerHTML = `<h2>Your marks</h2>
    <div class="summary">${count((m) => m.colour === 'green')} to encourage · ${count((m) => m.colour === 'yellow')} to discuss · ${count((m) => m.colour === 'red')} problems · ${count((m) => answered(m))} answered</div>
    <div class="chips">${chips.map(([id, label, fn]) => `<button class="chip" data-f="${id}" aria-pressed="${id === filter}">${label} ${count(fn)}</button>`).join('')}</div>
    <label class="opts"><input type="checkbox" id="hide-done" ${prefs.get('hideDone', false) ? 'checked' : ''}> Hide the answered ones in the text</label>
    ${shown.length ? shown.map((m) => {
    const sec = secById.get(m.sec);
    const where = sec ? sec.dataset.title : (m.sectionTitle || m.sec);
    return `<button class="item ${m.colour}${lost.has(m.id) ? ' lost' : ''}" data-mid="${escapeHtml(m.id)}">
        <div class="q">${m.figure ? `Picture: ${escapeHtml(m.figure)}` : `“${escapeHtml((m.exact || '').slice(0, 220))}${(m.exact || '').length > 220 ? '…' : ''}”`}</div>
        ${m.note ? `<div class="note">${escapeHtml(m.note)}</div>` : ''}
        ${answered(m) && m.did ? `<div class="did">Claude: ${escapeHtml(m.did)}</div>` : ''}
        <div class="meta"><span>#${m.n || '…'}</span><span>${escapeHtml(where)}</span><span>${when(m.created)}</span>${lost.has(m.id) ? '<span class="state">the words have changed</span>' : ''}${m.noteId ? `<span>${escapeHtml(m.noteId)}</span>` : ''}</div>
      </button>`;
  }).join('') : '<div class="empty">Nothing here yet. Choose a pen, or just select some words.</div>'}`;
  for (const c of $$('.chip', d)) c.onclick = () => { filter = c.dataset.f; prefs.set('filter', filter); drawDrawer(); };
  $('#hide-done', d).onchange = (e) => { prefs.set('hideDone', e.target.checked); applyPrefs(); };
  for (const it of $$('.item', d)) it.onclick = () => goToMark(it.dataset.mid);
}
function goToMark(id) {
  const m = state.marks.find((x) => x.id === id);
  if (!m) return;
  const el = story.querySelector(`mark.pen[data-mid="${CSS.escape(id)}"]`)
    || (m.figure ? story.querySelector(`[data-fig="${CSS.escape(m.figure)}"], [data-file="${CSS.escape(m.figure)}"]`) : null)
    || blockByKey(m.k) || (secById.get(m.sec) && $('.sec-head', secById.get(m.sec)));
  if (!el) return;
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  for (const s of $$(`mark.pen[data-mid="${CSS.escape(id)}"]`)) { s.classList.remove('flash'); void s.offsetWidth; s.classList.add('flash'); }
  if (innerWidth < 1300) $('#drawer').hidden = true;
}
$('#marks-toggle').onclick = () => { const d = $('#drawer'); d.hidden = !d.hidden; drawDrawer(); };

// ---------------------------------------------------------------- the bookmark, progress, and what has been read
const ribbon = $('#ribbon');
const gutter = $('#gutter-ribbon');
let hoverBlock = null;
function placeAt(el, block) {
  const r = block.getBoundingClientRect();
  const s = story.getBoundingClientRect();
  el.style.top = `${r.top + scrollY + 1}px`;
  el.style.left = `${s.left + scrollX - 44}px`;
}
function placeRibbon() {
  for (const b of $$('.at-bookmark')) b.classList.remove('at-bookmark');
  const el = findBookmark(state.bookmark);
  if (!el) { ribbon.hidden = true; return; }
  el.classList.add('at-bookmark');
  ribbon.hidden = false;
  placeAt(ribbon, el);
}
story.addEventListener('mousemove', (e) => {
  const b = e.target.closest('[data-k]');
  if (!b || b === hoverBlock) return;
  hoverBlock = b;
  gutter.hidden = false;
  placeAt(gutter, b);
});
gutter.addEventListener('click', () => { if (hoverBlock) setBookmark(hoverBlock); });

async function setBookmark(el) {
  const sec = el.closest('.sec[data-sec]');
  if (!sec) return;
  const where = { sec: sec.dataset.sec, k: el.dataset.k, text: textNodes(el).text.trim().slice(0, 100) };
  state.bookmark = where;
  const at = order.get(where.k) ?? -1;
  const far = state.furthest ? order.get((findBookmark(state.furthest) || {}).dataset?.k) ?? -1 : -1;
  if (at >= far) state.furthest = where;
  placeRibbon();
  drawProgress();
  const r = await save('/api/bookmark', where);
  drawProgress();
  drawRead();
  const p = unitProgress().find((u) => u.id === sec.dataset.unit);
  toast(`Bookmark set · ${sec.dataset.title}${p ? ` · ${UNIT_NAMES[p.id] || p.id} ${p.pct}%` : ''}${r && r.passed && r.passed.length ? ` · ${r.passed.length} section${r.passed.length > 1 ? 's' : ''} read` : ''}`);
}

function furthestOrder() {
  const el = findBookmark(state.furthest);
  return el ? order.get(el.dataset.k) ?? -1 : -1;
}
function unitProgress() {
  const at = furthestOrder();
  const units = new Map(boot.units.map((u) => [u.id, { id: u.id, words: u.words, read: 0 }]));
  for (const sec of sections) {
    const u = units.get(sec.dataset.unit);
    if (!u || at < 0) continue;
    for (const el of $$('[data-k]', sec)) if ((order.get(el.dataset.k) ?? 1e9) <= at) u.read += Number(el.dataset.w) || 0;
  }
  return [...units.values()].map((u) => ({ ...u, pct: u.words ? Math.min(100, Math.round((100 * u.read) / u.words)) : 0 }));
}
function drawProgress() {
  const units = unitProgress();
  for (const u of units) { const el = $(`.toc-pct[data-pct="${CSS.escape(u.id)}"]`); if (el) el.textContent = u.read ? `${u.pct}%` : ''; }
  const goal = units.filter((u) => GOAL.includes(u.id));
  const words = goal.reduce((a, u) => a + u.words, 0);
  const read = goal.reduce((a, u) => a + u.read, 0);
  const pct = words ? Math.round((100 * read) / words) : 0;
  $('#bar-progress').innerHTML = `<span>Before play: <b>${pct}%</b> read</span><span class="track"><span class="fill" style="width:${pct}%"></span></span>`;
  $('#goal').innerHTML = `<div class="goal-head"><span>Before play</span><span>${pct}%</span></div>${goal.map((u) => `<div class="goal-row"><span>${UNIT_NAMES[u.id] || u.id}</span><span class="track"><span class="fill" style="width:${u.pct}%"></span></span><span class="n">${u.pct}%</span></div>`).join('')}`;
  const c = $('#continue');
  const bm = findBookmark(state.bookmark);
  c.hidden = !bm;
  if (bm) { const sec = bm.closest('.sec'); c.innerHTML = `Continue reading<small>${escapeHtml(sec ? sec.dataset.title : '')}</small>`; }
}
$('#continue').onclick = () => { const el = findBookmark(state.bookmark); if (el) scrollToBlock(el); if (innerWidth <= 900) document.body.classList.remove('toc-open'); };

// ---------------------------------------------------------------- the story, its mechanics, or both
// The switch is on the page only once a scene has a mechanics card (SCENE-MECHANICS.md); the choice is kept here.
const views = $('#views');
function setView(v) {
  const view = ['story', 'both', 'mech'].includes(v) ? v : 'both';
  document.body.dataset.view = view;
  if (views) for (const b of $$('.view-btn', views)) b.setAttribute('aria-pressed', String(b.dataset.view === view));
  return view;
}
if (views) {
  setView(prefs.get('view', 'both'));
  views.addEventListener('click', (e) => {
    const b = e.target.closest('.view-btn');
    if (b) prefs.set('view', setView(b.dataset.view));
  });
}

function drawRead() {
  const validated = new Set(boot.validated || []);
  for (const sec of sections) {
    const id = sec.dataset.sec;
    const read = state.read[id];
    const changed = Boolean(read && read.hash !== sec.dataset.hash);
    // A change to a scene's mechanics card alone is shown as that, never as its story rewritten (rule 7).
    const mechChanged = Boolean(read && !changed && (read.mech || '') !== (sec.dataset.mech || ''));
    const li = $(`#toc li[data-for="${CSS.escape(id)}"]`) || $(`#toc li.toc-unit[data-unit="${CSS.escape(id)}"]`);
    if (li) {
      li.classList.toggle('is-read', Boolean(read) && !changed);
      li.classList.toggle('is-changed', changed);
      li.classList.toggle('is-mech-changed', mechChanged);
      li.classList.toggle('is-validated', validated.has(id));
      li.classList.toggle('has-bookmark', Boolean(state.bookmark && state.bookmark.sec === id));
    }
    const oldMech = $(':scope > .sec-body > .changed.mech-changed', sec);
    if (mechChanged && !oldMech) {
      const bar = document.createElement('div');
      bar.className = 'changed mech-changed';
      bar.dataset.ui = '';
      bar.innerHTML = `<span><b>${read.mech ? 'Its mechanics have changed' : 'Its mechanics have come in'}</b> since you read it on ${when(read.at)}. The story is as you read it.</span><button class="again">I have seen them</button>`;
      $('.sec-body', sec).prepend(bar);
      $('.again', bar).onclick = async () => { await save('/api/reread', { sec: id }); bar.remove(); drawRead(); };
    } else if (!mechChanged && oldMech) oldMech.remove();
    const old = $(':scope > .sec-body > .changed:not(.mech-changed)', sec);
    if (changed && !old) {
      const bar = document.createElement('div');
      bar.className = 'changed';
      bar.dataset.ui = '';
      bar.innerHTML = `<span><b>Changed since you read it</b> on ${when(read.at)}.</span><button class="show">Show what changed</button><button class="again">I have read it again</button>`;
      $('.sec-body', sec).prepend(bar);
      $('.show', bar).onclick = () => showDiff(sec, bar);
      $('.again', bar).onclick = async () => { await save('/api/reread', { sec: id }); bar.nextElementSibling?.classList.contains('diff') && bar.nextElementSibling.remove(); bar.remove(); drawRead(); };
    } else if (!changed && old) {
      if (old.nextElementSibling && old.nextElementSibling.classList.contains('diff')) old.nextElementSibling.remove();
      old.remove();
    }
  }
}
async function showDiff(sec, bar) {
  const next = bar.nextElementSibling;
  if (next && next.classList.contains('diff')) { next.remove(); $('.show', bar).textContent = 'Show what changed'; return; }
  const d = await api(`/api/diff?sec=${encodeURIComponent(sec.dataset.sec)}`).catch((e) => ({ error: e.message }));
  const box = document.createElement('div');
  box.className = 'diff';
  box.dataset.ui = '';
  box.innerHTML = d.error ? `<div class="diff-meta">${escapeHtml(d.error)}</div>`
    : d.missing ? '<div class="diff-meta">The words as you read them were not kept, so I cannot show what changed.</div>'
      : `<div class="diff-meta">${d.whole ? 'Rewritten: the old text, then the new.' : `${d.added} words added, ${d.removed} taken out, since ${when(d.readAt)}.`}</div>${d.html}`;
  bar.after(box);
  $('.show', bar).textContent = 'Hide what changed';
}

// ---------------------------------------------------------------- the contents: folding, and where you are
for (const b of $$('.toc-fold')) {
  const unit = b.closest('.toc-unit');
  const folded = prefs.get('folded', {});
  if (folded[unit.dataset.unit]) unit.classList.add('folded');
  b.onclick = () => { unit.classList.toggle('folded'); const f = prefs.get('folded', {}); f[unit.dataset.unit] = unit.classList.contains('folded'); prefs.set('folded', f); };
}
const tocLinks = new Map($$('#toc a[data-sec]').map((a) => [a.dataset.sec, a]));
let here = null;
const spy = new IntersectionObserver((entries) => {
  for (const en of entries) if (en.isIntersecting) en.target.dataset.seen = '1'; else delete en.target.dataset.seen;
  const visible = sections.filter((s) => $('.sec-head', s).dataset.seen || s.dataset.seenBody);
  let cur = null;
  for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top < innerHeight * 0.35) cur = s; else break; }
  void visible;
  if (cur && cur !== here) {
    here = cur;
    for (const a of $$('#toc a.here')) a.classList.remove('here');
    const a = tocLinks.get(cur.dataset.sec);
    if (a) {
      a.classList.add('here');
      const pane = $('#toc-pane');
      const ar = a.getBoundingClientRect();
      const pr = pane.getBoundingClientRect();
      if (ar.top < pr.top + 120 || ar.bottom > pr.bottom - 40) pane.scrollTop += ar.top - pr.top - pr.height / 3;
    }
  }
}, { rootMargin: '0px 0px -60% 0px' });
for (const s of sections) spy.observe($('.sec-head', s));
// A link to a profile (D188) goes there as the contents does. It is a plain link, so it never makes a mark.
story.addEventListener('click', (e) => {
  const a = e.target.closest('a.to-profile');
  if (!a || !getSelection().isCollapsed) return;
  e.preventDefault();
  const sec = secById.get(a.dataset.sec);
  if (sec) { sec.scrollIntoView({ block: 'start' }); history.pushState(null, '', `#s-${a.dataset.sec}`); }
});
$('#toc').addEventListener('click', (e) => {
  const a = e.target.closest('a[data-sec]');
  if (!a) return;
  e.preventDefault();
  const sec = secById.get(a.dataset.sec);
  if (sec) { sec.scrollIntoView({ block: 'start' }); history.replaceState(null, '', `#s-${a.dataset.sec}`); }
  if (innerWidth <= 900) document.body.classList.remove('toc-open');
});

// ---------------------------------------------------------------- pictures: the viewer
const pictures = () => $$('img.pic, .face, .thumb');
let lb = null;
let lbIndex = -1;
function openViewer(el) {
  const list = pictures();
  lbIndex = list.indexOf(el);
  drawViewer();
}
function drawViewer() {
  const list = pictures();
  const el = list[lbIndex];
  if (!el) return closeViewer();
  const file = el.dataset.file;
  const caption = el.dataset.caption || '';
  const pic = el.tagName === 'IMG' ? el : null;
  const sec = el.closest('.sec[data-sec]');
  const m = state.marks.find((x) => !x.deleted && x.figure === file);
  if (!lb) { lb = document.createElement('div'); lb.className = 'lightbox'; document.body.append(lb); }
  lb.innerHTML = `<div class="stage"><img src="/img/${encodeURIComponent(file)}?full=1" alt="${escapeHtml(caption)}"></div>
    <aside class="side"><h3>${escapeHtml(caption)}</h3><div class="file">${escapeHtml(file)} · <a class="full" href="/img/${encodeURIComponent(file)}?full=1" target="_blank" rel="noopener">full size</a></div>
      ${pic && pic.dataset.status ? `<div class="status">${escapeHtml(pic.dataset.status)}</div>` : ''}
      ${pic && pic.dataset.note ? `<div class="note">${escapeHtml(pic.dataset.note)}</div>` : ''}
      <div class="label">Mark this picture</div>
      <div class="swatches">${['green', 'yellow', 'red'].map((c) => `<button class="swatch ${c}" data-c="${c}" title="${PEN_NAMES[c]}" aria-pressed="${Boolean(m && m.colour === c)}"></button>`).join('')}</div>
      <div class="label">${m ? `${PEN_NAMES[m.colour]} · #${m.n || '…'}` : 'A note (choose a colour first)'}</div>
      <textarea ${m ? '' : 'disabled'} placeholder="What is right or wrong with it">${escapeHtml(m ? m.note || '' : '')}</textarea>
      ${m && answered(m) && m.did ? `<div class="reply"><b>Claude:</b> ${escapeHtml(m.did)}</div>` : ''}
      ${m ? '<p><button class="text remove-pic">Remove the mark</button></p>' : ''}
    </aside>
    <button class="close" title="Close (Esc)">×</button><button class="nav prev" title="Previous (←)">‹</button><button class="nav next" title="Next (→)">›</button>`;
  $('.close', lb).onclick = closeViewer;
  $('.prev', lb).onclick = () => { lbIndex = (lbIndex - 1 + list.length) % list.length; drawViewer(); };
  $('.next', lb).onclick = () => { lbIndex = (lbIndex + 1) % list.length; drawViewer(); };
  $('.stage', lb).onclick = (e) => { if (e.target === e.currentTarget) closeViewer(); };
  for (const s of $$('.swatch', lb)) {
    s.onclick = async () => {
      if (m) { m.colour = s.dataset.c; await save('/api/mark', { id: m.id, colour: m.colour }); } else {
        const mk = { id: crypto.randomUUID(), colour: s.dataset.c, sec: sec ? sec.dataset.sec : 'pictures', k: '', figure: file, exact: '', sectionTitle: sec ? sec.dataset.title : '', note: '', status: 'open', created: new Date().toISOString() };
        state.marks.push(mk);
        const r = await save('/api/mark', mk);
        if (r && r.mark) Object.assign(mk, r.mark);
      }
      drawMarks();
      drawDrawer();
      drawViewer();
      $('textarea', lb)?.focus();
    };
  }
  const ta = $('textarea', lb);
  if (m) {
    let t = null;
    ta.oninput = () => { clearTimeout(t); t = setTimeout(() => { m.note = ta.value; save('/api/mark', { id: m.id, note: ta.value }); drawDrawer(); }, 700); };
    ta.onblur = () => { if (ta.value !== (m.note || '')) { m.note = ta.value; save('/api/mark', { id: m.id, note: ta.value }); drawDrawer(); } };
    const rm = $('.remove-pic', lb);
    if (rm) rm.onclick = () => { m.deleted = true; save('/api/mark', { id: m.id, deleted: true }); drawMarks(); drawDrawer(); drawViewer(); };
  }
}
function closeViewer() { if (lb) { const ta = $('textarea', lb); if (ta) ta.blur(); lb.remove(); lb = null; } }
story.addEventListener('click', (e) => {
  const el = e.target.closest('img.pic, .face, .thumb');
  if (el) { e.preventDefault(); openViewer(el); }
});

// ---------------------------------------------------------------- keys
document.addEventListener('keydown', (e) => {
  if (e.target.closest('textarea, input')) { if (e.key === 'Escape') { e.target.blur(); closePop(); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (lb) {
    if (e.key === 'Escape') closeViewer();
    else if (e.key === 'ArrowLeft') $('.prev', lb).click();
    else if (e.key === 'ArrowRight') $('.next', lb).click();
    return;
  }
  if (e.key === 'Escape') { if (pop) closePop(); else if (palette) hidePalette(); else if (!$('#drawer').hidden) $('#drawer').hidden = true; else setPen(''); return; }
  if (e.key === '0') setPen('');
  else if (e.key === '1') setPen(pen === 'green' ? '' : 'green');
  else if (e.key === '2') setPen(pen === 'yellow' ? '' : 'yellow');
  else if (e.key === '3') setPen(pen === 'red' ? '' : 'red');
  else if (e.key === 'm' || e.key === 'M') $('#marks-toggle').click();
  else if (e.key === 't' || e.key === 'T') $('#toc-toggle').click();
  else if (e.key === 'b' || e.key === 'B') { const t = topBlock(0.42); if (t) setBookmark(t.el); }
});

/** The block at the reading line: the last one whose top is above that fraction of the window. */
function topBlock(line = 0.15) {
  let best = null;
  for (const el of $$('[data-k]', story)) {
    const r = el.getBoundingClientRect();
    if (r.top <= innerHeight * line && r.bottom > 0) best = { el, top: r.top };
    else if (r.top > innerHeight * line) break;
  }
  return best;
}
function scrollToBlock(el) {
  const r = el.getBoundingClientRect();
  scrollTo({ top: r.top + scrollY - innerHeight * 0.3 });
}

// ---------------------------------------------------------------- live: the story or the marks changed elsewhere
async function refreshState() {
  try { const r = await api('/api/state'); state = r.state; drawAll(); } catch { /* the server will come back */ }
}
function listen() {
  const es = new EventSource('/api/events');
  let shown = null;
  es.addEventListener('story', (e) => {
    const v = JSON.parse(e.data).version;
    if (v === storyVersion || shown) return;
    shown = toast('The plot or its pictures have changed since you opened it.', { sticky: true, action: { label: 'Show the new version', run: reloadKeepingPlace } });
  });
  es.addEventListener('state', () => {
    if (Date.now() - lastLocalWrite < 2000) return;
    if (pop || lb) { stateWaiting = true; return; }
    refreshState();
  });
  es.addEventListener('hello', () => { if (outbox.length) flush(); });
}
function reloadKeepingPlace() {
  const t = topBlock();
  if (t) { try { sessionStorage.setItem('plot-reader:place', JSON.stringify({ k: t.el.dataset.k, text: textNodes(t.el).text.slice(0, 100), sec: t.el.closest('.sec')?.dataset.sec, top: t.top })); } catch { /* fine */ } }
  location.reload();
}

function drawAll() { drawMarks(); placeRibbon(); drawProgress(); drawRead(); drawDrawer(); }

// ---------------------------------------------------------------- start
history.scrollRestoration = 'manual';
new ResizeObserver(() => placeRibbon()).observe(story);
addEventListener('resize', () => placeRibbon());
(async function start() {
  try { const r = await api('/api/state'); state = r.state; } catch { toast('The reader cannot reach its server. Start it with Read the plot.', { warn: true, sticky: true }); }
  if (outbox.length) flush();
  drawAll();
  let place = null;
  try { place = JSON.parse(sessionStorage.getItem('plot-reader:place') || 'null'); sessionStorage.removeItem('plot-reader:place'); } catch { /* none */ }
  if (place) {
    const el = findBookmark(place);
    if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - (place.top || 80) });
  } else if (location.hash && document.getElementById(location.hash.slice(1))) {
    document.getElementById(location.hash.slice(1)).scrollIntoView({ block: 'start' });
  } else if (state.bookmark) {
    const el = findBookmark(state.bookmark);
    if (el) { scrollToBlock(el); toast('Back where you left off.', { action: { label: 'Go to the start', run: () => scrollTo({ top: 0 }) } }); }
  }
  setTimeout(placeRibbon, 600);
  listen();
}());
