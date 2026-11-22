// The reader's page, from the model (C32). Pure: model in, HTML out.
//
// Every block a bookmark or a mark can point at has `data-k` (its key, `<section>#<n>`) and `data-w` (its words).
// Everything that is furniture rather than story (faces, tags, the level stamp) has `data-ui`, so the client's
// text walker leaves it out, and a mark is anchored to the words of the story alone.

import { esc, inline, plain, keyedOf, countWords } from './model.mjs';
import { SUBSYSTEMS } from '../card.mjs';

const img = (file, w) => `/img/${encodeURIComponent(file)}?w=${w}`;

function tags(p) {
  const t = [];
  if (p.gmOnly) t.push('<span class="tag tag-gm" data-ui>GM only</span>');
  if (p.herCheck) t.push('<span class="tag tag-check" data-ui>Your check</span>');
  if (p.toRedo) t.push('<span class="tag tag-redo" data-ui>To redo</span>');
  return t.join('');
}

function picture(p, w, cls = '') {
  const dims = p.width && p.height ? ` width="${p.width}" height="${p.height}"` : '';
  return `<img class="pic ${cls}" src="${img(p.file, w)}"${dims} loading="lazy" decoding="async" alt="${esc(p.caption)}"`
    + ` data-file="${esc(p.file)}" data-caption="${esc(p.caption)}" data-note="${esc(p.note || '')}" data-status="${esc(p.status || '')}"${p.gmOnly ? ' data-gm="1"' : ''}>`;
}

/** One figure: a wide picture across the page, a square one centred, tall ones side by side. */
export function renderFigure(fig) {
  const wide = fig.images.filter((p) => p.aspect >= 1.3);
  const rest = fig.images.filter((p) => p.aspect < 1.3);
  const out = [];
  if (fig.title) out.push(`<div class="fig-title" data-ui>${esc(fig.title)}</div>`);
  for (const p of wide) {
    out.push(`<figure class="fig wide" data-fig="${esc(p.file)}">${picture(p, 1600)}<figcaption>${inline(p.caption)}${tags(p)}</figcaption></figure>`);
  }
  if (rest.length === 1 && rest[0].aspect >= 0.9) {
    const p = rest[0];
    out.push(`<figure class="fig square" data-fig="${esc(p.file)}">${picture(p, 1100)}<figcaption>${inline(p.caption)}${tags(p)}</figcaption></figure>`);
  } else if (rest.length) {
    const cols = rest.length <= 4 ? rest.length : rest.length <= 6 ? 3 : 4;
    out.push(`<div class="fig-row n${cols}">${rest.map((p) => `<figure class="fig tall" data-fig="${esc(p.file)}">${picture(p, 900)}<figcaption>${inline(p.caption)}${tags(p)}</figcaption></figure>`).join('')}</div>`);
  }
  return out.join('\n');
}

function faces(sec) {
  if (!sec.faces || !sec.faces.length) return '';
  const list = sec.faces.map((f) => `<button class="face" type="button" data-file="${esc(f.file)}" data-caption="${esc(f.title)}" title="${esc(f.title)}">`
    + `<img src="${img(f.file, 240)}" alt="" loading="lazy" decoding="async" width="56" height="84"><span>${esc(f.name)}</span></button>`).join('');
  const more = sec.moreFaces ? `<span class="face-more">and ${sec.moreFaces} more</span>` : '';
  return `<div class="faces" data-ui aria-label="People in this section">${list}${more}</div>`;
}

const whoTags = (html) => html.replace(/\b(Mine|Yours)(?=[.:])/g, (m) => `<b class="who who-${m === 'Mine' ? 'mine' : 'yours'}">${m}</b>`);

function cellHtml(cell, portraits) {
  if (!portraits || !portraits.length) return inline(cell);
  const thumbs = portraits.map((p) => `<button class="thumb" type="button" data-file="${esc(p.file)}" data-caption="${esc(p.name)}" title="${esc(p.name)}${p.gmOnly ? ' · GM only' : ''}">`
    + `<img src="${img(p.file, 240)}" alt="" loading="lazy" decoding="async" width="40" height="60">${p.gmOnly ? '<i class="gm-dot"></i>' : ''}</button>`).join('');
  return `<div class="who-cell"><span class="thumbs" data-ui>${thumbs}</span><span class="who-name">${inline(cell)}</span></div>`;
}

function block(b) {
  const kw = (k, md) => ` data-k="${esc(k)}" data-w="${countWords(plain(md || ''))}"`;
  switch (b.t) {
    case 'p':
      return `<p class="bk${b.lead ? ' lead' : ''}"${kw(b.k, b.md)}>${inline(b.md)}</p>`;
    case 'aside':
      return `<aside class="bk gm gm-${b.kind}"${kw(b.k, b.body)} data-label="${esc(b.label)}"><p>${whoTags(inline(b.body))}</p></aside>`;
    case 'level':
      return `<div class="level bk"${kw(b.k, b.md)}><span class="lv-stamp" data-ui><small>Level</small>${b.n}</span><span class="lv-text">${inline(b.md)}</span></div>`;
    case 'card':
      return `<div class="card"><div class="card-head bk"${kw(b.k, b.md)}><span class="card-label" data-ui>${esc(b.label)}</span><span class="card-time">${inline(b.md)}</span></div>`
        + `<ul class="card-items">${b.items.map((it) => `<li class="bk"${kw(it.k, it.md)}${leadOf(it.md)}>${inline(it.md)}${sub(it)}</li>`).join('')}</ul></div>`;
    case 'mech':
      return `<div class="card mech"><div class="card-head bk"${kw(b.k, b.md)}><span class="card-label" data-ui>${esc(b.label)}</span><span class="card-time">${inline(b.md)}</span></div>`
        + `<ul class="card-items">${b.items.map((it) => `<li class="bk"${kw(it.k, [it.md, ...it.sub.map((s) => s.md)].join(' '))}${pieceOf(it.md)}>`
          + `${pieceLead(inline(it.md))}${chipsOf(it.piece)}${subMech(it)}${entriesOf(it.entries)}</li>`).join('')}</ul>${missingOf(b)}</div>`;
    case 'list': {
      const tag = b.ordered ? 'ol' : 'ul';
      return `<${tag} class="${b.afterLead ? 'after-lead' : ''}">${b.items.map((it) => `<li class="bk"${kw(it.k, [it.md, ...it.sub.map((s) => s.md)].join(' '))}>${inline(it.md)}${sub(it)}</li>`).join('')}</${tag}>`;
    }
    case 'table':
      return `<div class="table-wrap"><table><thead><tr>${b.head.map((h) => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>`
        + b.rows.map((r) => `<tr class="bk"${kw(r.k, r.cells.join(' '))}>${r.cells.map((c, i) => `<td>${i === 0 ? cellHtml(c, r.portraits) : inline(c)}</td>`).join('')}</tr>`).join('')
        + '</tbody></table></div>';
    case 'hr':
      return '<hr>';
    default:
      return '';
  }
}

/** A scene card's line begins with its kind in bold (Levers, Landings, Cannot happen): kept as data-lead, for colour. */
function leadOf(md) {
  const m = /^\*\*([^*]+?)\.?\*\*/.exec(md || '');
  return m ? ` data-lead="${esc(m[1].toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''))}"` : '';
}

/** A piece of a mechanics card begins with its kind and its name (**Check · The old panel.**): the kind, for colour. */
function pieceOf(md) {
  const m = /^\*\*([^*·]+?)\s*(?:·[^*]*?)?\.?\*\*/.exec(md || '');
  return m ? ` data-piece="${esc(m[1].trim().toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''))}"` : '';
}

/**
 * A piece's lead-in, drawn as its kind in small capitals and its name in plain bold, so that a long name stays easy to
 * read. Only tags are added: the words are the same, so a mark on them still holds.
 */
function pieceLead(html) {
  const split = /^<strong>([^<·]+?) · ([^<]+)<\/strong>/.exec(html);
  if (split) return html.replace(split[0], () => `<strong><span class="piece-kind">${split[1]}</span> · <span class="piece-name">${split[2]}</span></strong>`);
  return html.replace(/^<strong>([^<·]+)<\/strong>/, '<strong><span class="piece-kind">$1</span></strong>');
}

const SIZES = { 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight' };

/**
 * What the rules work out for a piece, from the parser (tools/card.mjs), as small chips on a line of their own: a
 * check's skills and its DC for the scene's level, a fight's threat for the table's size, a clue's roads counted. They
 * are furniture: the words of the card say it, and the chips only show the numbers worked out.
 */
function chipsOf(p) {
  if (!p) return '';
  const chips = [];
  const chip = (text, cls = '', title = '') => chips.push(`<span class="chip${cls ? ` ${cls}` : ''}"${title ? ` title="${esc(title)}"` : ''}>${esc(text)}</span>`);
  if (p.kind === 'Check' && p.check) {
    for (const s of p.check.skills) chip(s, 'skill');
    const c = p.check;
    if (c.dc != null) {
      const off = c.wrong ? `GM Core's ${c.word} DC at level ${c.level} is ${c.expected}` : c.outside ? `outside GM Core's DCs at level ${c.level}` : '';
      chip(`DC ${c.dc}${c.word ? ` · ${c.word}` : ''}`, off ? 'dc warn' : 'dc', off);
    }
    if (p.roll) chip(p.roll === 'secret' ? 'rolled in secret' : 'rolled in the open');
  }
  if (p.kind === 'Fight' && p.threat) {
    const t = p.threat;
    chip(`${t.xp} XP · ${t.name} for ${SIZES[t.players] || t.players}`, `threat threat-${t.name}`);
    if (t.foundry) chip(`Foundry calls it ${t.foundry}`, 'warn');
  }
  if (p.kind === 'Clue' && p.roads != null) chip(`${p.roads} road${p.roads === 1 ? '' : 's'} to it`, p.roads < 2 ? 'warn' : '');
  if (SUBSYSTEMS.includes(p.kind) && p.points != null) chip(`${p.points} points`);
  if (p.kind === 'Place' && p.rooms) chip(`${p.rooms.listed} room${p.rooms.listed === 1 ? '' : 's'} keyed`);
  return chips.length ? `<span class="chips" data-ui>${chips.join('')}</span>` : '';
}

/** A piece's own lines (Ground, Lever, a check's results...), each kept with its lead-in, for colour. */
function subMech(it) {
  return it.sub && it.sub.length ? `<ul>${it.sub.map((s) => `<li${leadOf(s.md)}>${inline(s.md)}</li>`).join('')}</ul>` : '';
}

const entryLine = (l) => `<li>${l.lead ? `<strong>${esc(l.lead)}.</strong> ` : ''}${inline(l.text)}${l.items && l.items.length ? `<ul>${l.items.map(entryLine).join('')}</ul>` : ''}</li>`;

/** The gallery entries of the people and foes a piece names, opened in place (SCENE-MECHANICS.md, rule 3). */
function entriesOf(entries) {
  if (!entries || !entries.length) return '';
  return entries.map((e) => `<details class="entry" data-ui><summary><span class="entry-kind">${esc(e.kind)}</span> ${esc(e.name)}</summary>`
    + `<div class="entry-body"><p>${inline(e.first)}</p>${e.lines.length ? `<ul>${e.lines.map(entryLine).join('')}</ul>` : ''}</div></details>`).join('');
}

/** Under the card, what the checklist still finds missing, and the findings themselves when it is opened. */
function missingOf(b) {
  const found = b.findings || [];
  if (!found.length) return '';
  const order = { error: 0, open: 1, warning: 2 };
  const label = { error: 'To finish', open: 'Waiting', warning: 'To look at' };
  const looks = found.filter((f) => f.severity === 'warning').length;
  const summary = b.missing || `Nothing missing; ${looks} thing${looks === 1 ? '' : 's'} to look at.`;
  const items = [...found].sort((x, y) => order[x.severity] - order[y.severity])
    .map((f) => `<li class="finding finding-${f.severity}"><span class="finding-tag">${label[f.severity]}</span>${esc(f.msg)}`
      + `${f.agent ? ` <span class="finding-agent">(the ${esc(f.agent)})</span>` : ''}</li>`).join('');
  return `<details class="card-missing${b.missing ? '' : ' only-looks'}" data-ui><summary>${esc(summary)}</summary><ul>${items}</ul></details>`;
}

/** The date of a stamp, as she would say it. */
function dayOf(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? String(iso || '') : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * Her stamp, ready to play (PROTOCOL section 15), as `plot.mjs validate` records it in ledger/lock.json. If the words
 * have changed since, the seal says so: the check fails then too, until she gives a new note.
 */
function sealOf(stamp, sec) {
  const fresh = !stamp.text || stamp.text === sec.fullHash;
  const bits = [stamp.on ? esc(dayOf(stamp.on)) : '', stamp.note ? esc(stamp.note) : ''].filter(Boolean).join(' · ');
  return `<div class="seal${fresh ? '' : ' seal-stale'}" data-ui><span class="seal-mark" aria-hidden="true">印</span>`
    + `<span class="seal-text"><b>Ready to play</b>${bits ? `<span>${bits}</span>` : ''}${fresh ? '' : '<em>Its words have changed since you stamped it.</em>'}</span></div>`;
}

function sub(it) {
  return it.sub && it.sub.length ? `<ul>${it.sub.map((s) => `<li>${inline(s.md)}</li>`).join('')}</ul>` : '';
}

/** One section of the story, with its heading, faces, blocks and pictures, and her stamp if she has given one. */
export function renderSection(sec, { stamp = null } = {}) {
  const h = Math.min(sec.level + 1, 4);
  const head = [
    sec.eyebrow ? `<div class="eyebrow">${esc(sec.eyebrow)}${sec.jp ? `<span class="jp" lang="ja">${sec.jp}</span>` : ''}</div>` : '',
    `<h${h} class="title">${inline(sec.main)}</h${h}>`,
    sec.sub ? `<div class="sub">${inline(sec.sub)}</div>` : '',
    sec.kicker ? `<p class="kicker">${inline(sec.kicker)}</p>` : '',
    stamp ? sealOf(stamp, sec) : '',
  ].join('');
  const after = new Map();
  const lead = [];
  const tail = [];
  for (const f of sec.figures) {
    if (!f.after) lead.push(f);
    else if (f.after === 'end') tail.push(f);
    else { if (!after.has(f.after)) after.set(f.after, []); after.get(f.after).push(f); }
  }
  const body = [...lead.map(renderFigure)];
  for (const b of sec.blocks) {
    body.push(block(b));
    for (const kb of keyedOf(b)) for (const f of after.get(kb.k) || []) body.push(renderFigure(f));
  }
  body.push(...tail.map(renderFigure));
  return `<section class="sec lv${sec.level} unit-${esc(sec.unit)}" id="s-${esc(sec.id)}" data-sec="${esc(sec.id)}" data-unit="${esc(sec.unit)}"`
    + ` data-level="${sec.level}" data-words="${sec.words}" data-hash="${sec.hash}"${sec.mechHash ? ` data-mech="${sec.mechHash}"` : ''}`
    + ` data-title="${esc(plain(sec.main))}">`
    + `<header class="sec-head bk" data-k="${esc(sec.id)}#h" data-w="${sec.headWords}">${head}</header>`
    + `${faces(sec)}<div class="sec-body">${body.join('\n')}</div></section>`;
}

const tocLabel = (sec) => {
  const brow = sec.eyebrow.replace(/^Scene /, '').replace(/^Episode /, 'Ep. ').replace(/^Flashback /, 'Flashback ');
  if (!brow) return inline(sec.main);
  if (sec.main === sec.eyebrow) return esc(brow);
  return `<span class="toc-brow">${esc(brow)}</span> ${inline(sec.main)}`;
};

/** The contents: Parts and Books, then their chapters, episodes and sections, then scenes. */
export function renderToc(model) {
  const out = ['<ol class="toc">'];
  let open2 = false;
  let open3 = false;
  let unitOpen = false;
  const close3 = () => { if (open3) { out.push('</ol>'); open3 = false; } };
  const close2 = () => { close3(); if (open2) { out.push('</li></ol>'); open2 = false; } };
  for (const sec of model.sections) {
    const a = `<a href="#s-${esc(sec.id)}" data-sec="${esc(sec.id)}">${tocLabel(sec)}</a><i class="toc-flag" data-ui></i>`;
    if (sec.level === 1) {
      close2();
      if (unitOpen) out.push('</li>');
      out.push(`<li class="toc-unit" data-unit="${esc(sec.id)}"><div class="toc-unit-head"><button class="toc-fold" type="button" aria-label="Fold">▾</button>${a}<span class="toc-pct" data-pct="${esc(sec.id)}"></span></div>`);
      unitOpen = true;
      continue;
    }
    if (sec.level === 2) {
      close3();
      if (open2) out.push('</li>'); else { out.push('<ol class="toc-2">'); open2 = true; }
      out.push(`<li class="toc-l2" data-for="${esc(sec.id)}">${a}`);
      continue;
    }
    if (!open2) { out.push('<ol class="toc-2">'); open2 = true; out.push('<li class="toc-l2 toc-bare">'); }
    if (!open3) { out.push('<ol class="toc-3">'); open3 = true; }
    out.push(`<li class="toc-l3" data-for="${esc(sec.id)}">${a}</li>`);
  }
  close2();
  if (unitOpen) out.push('</li>');
  out.push('</ol>');
  return out.join('');
}

/** Pictures that ART.md has not given a section yet: shown at the end, so that none is missing. */
function renderUnplaced(model) {
  if (!model.unplaced.length) return '';
  const images = model.unplaced.map((a) => ({ ...a, width: a.width, height: a.height, aspect: a.aspect || 0.67 }));
  return `<section class="sec lv2 appendix" id="s-pictures" data-sec="pictures" data-unit="pictures" data-level="2" data-words="0" data-hash="" data-title="Pictures with no section yet">`
    + '<header class="sec-head"><div class="eyebrow">Appendix</div><h3 class="title">Pictures with no section yet</h3>'
    + '<p class="kicker">Chosen in ART.md, and not yet tied to a section of the story.</p></header>'
    + `<div class="sec-body">${renderFigure({ images })}</div></section>`;
}

/**
 * The story, its mechanics, or both (SCENE-MECHANICS.md): a switch that appears only once a scene has a mechanics
 * card, so that the bar carries nothing that does nothing.
 */
function renderViews(model) {
  if (!model.sections.some((s) => s.mechHash)) return '';
  const b = (view, label, tip) => `<button class="view-btn" type="button" data-view="${view}" title="${tip}"${view === 'both' ? ' aria-pressed="true"' : ''}>${label}</button>`;
  return `<div class="views" id="views" role="group" aria-label="What to show">${b('story', 'Story', 'The story alone')}`
    + `${b('both', 'Both', 'The story and its mechanics')}${b('mech', 'Mechanics', 'The mechanics alone')}</div>`;
}

/**
 * The whole page. `boot` is what the client needs before it has asked for anything. `validated` is ledger/lock.json's
 * record of the sections she has stamped ready to play.
 */
export function renderPage(model, { title = 'The plot', built = '', boot = {}, validated = {} } = {}) {
  const story = model.sections.map((s) => renderSection(s, { stamp: validated[s.id] || null })).join('\n');
  const units = model.units.map((u) => ({ id: u.id, title: plain(u.title), words: u.words }));
  const bootJson = JSON.stringify({ ...boot, units, built }).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Spectral:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=Signika:wght@400;500;600&display=swap">
<link rel="stylesheet" href="/reader.css">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M8 3h16v26l-8-6-8 6z' fill='%23b8432f'/%3E%3C/svg%3E">
</head>
<body>
<header class="bar" id="bar">
  <button class="bar-btn" id="toc-toggle" type="button" title="Contents (T)" aria-label="Contents">☰</button>
  <div class="bar-title"><span class="jp" lang="ja">空白相続</span><span class="bar-name">Blank Inheritance</span><span class="bar-sep">·</span><span class="bar-doc">The plot</span></div>
  <div class="bar-progress" id="bar-progress" title="How far you have read"></div>
  <div class="pens" id="pens" role="toolbar" aria-label="Marker pens">
    <button class="pen-btn" type="button" data-pen="" title="No pen (0 or Esc)" aria-pressed="true">✎<span>Read</span></button>
    <button class="pen-btn" type="button" data-pen="green" title="Green: I like this, encourage it (1)"><i></i><span>Encourage</span></button>
    <button class="pen-btn" type="button" data-pen="yellow" title="Yellow: come back and discuss (2)"><i></i><span>Discuss</span></button>
    <button class="pen-btn" type="button" data-pen="red" title="Red: a problem (3)"><i></i><span>Problem</span></button>
  </div>
  ${renderViews(model)}
  <button class="bar-btn" id="marks-toggle" type="button" title="Your marks (M)">Marks <b id="marks-count">0</b></button>
  <button class="bar-btn" id="theme-toggle" type="button" title="Paper or night">◐</button>
  <button class="bar-btn" id="size-down" type="button" title="Smaller text">A−</button>
  <button class="bar-btn" id="size-up" type="button" title="Larger text">A+</button>
</header>
<div class="layout">
  <aside class="toc-pane" id="toc-pane" aria-label="Contents">
    <div class="toc-top">
      <button class="continue" id="continue" type="button" hidden>Continue reading</button>
      <div class="goal" id="goal"></div>
    </div>
    <nav id="toc">${renderToc(model)}</nav>
  </aside>
  <main class="page" id="page">
    <article class="story" id="story">
${story}
${renderUnplaced(model)}
    </article>
  </main>
</div>
<aside class="drawer" id="drawer" hidden aria-label="Your marks"></aside>
<div class="gutter-ribbon" id="gutter-ribbon" data-ui hidden title="Bookmark: I have read up to here"><svg viewBox="0 0 20 28" aria-hidden="true"><path d="M3 1h14v25l-7-5-7 5z"/></svg></div>
<div class="ribbon" id="ribbon" data-ui hidden><svg viewBox="0 0 20 28" aria-hidden="true"><path d="M3 1h14v25l-7-5-7 5z"/></svg></div>
<div class="toasts" id="toasts" aria-live="polite"></div>
<script type="application/json" id="boot">${bootJson}</script>
<script type="module" src="/reader.js"></script>
</body>
</html>
`;
}
