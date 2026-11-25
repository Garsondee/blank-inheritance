// The reader's model of the story (C32).
//
// Turns DEPTH.md into sections in reading order, each with its blocks (paragraphs, asides for the GM, lists,
// tables, scene cards, level lines), the pictures that ART.md gives it, and the faces of the people it names.
// It is pure: it never touches the disk. The server, the command line (tools/plot.mjs marks) and the tests all
// build the same model from the same text, so a mark made in the reader is found again by every one of them.
//
// Section ids come from lib.mjs's depthSections, so they are the ledger's own ids (P1.8, B1.C1.E1.S3, ...).

import { depthSections, alternatives, parseRecords, hash, lf } from '../lib.mjs';
import { parseCard, judgeCard, stillMissing, cardContext, findEntry } from '../card.mjs';

// ---------------------------------------------------------------- inline text

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ESC[c]);
const UNESC = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' };

/** Markdown inline (code, bold, italic, and the ◇ ◆ marks of who invented a thing) to HTML. */
export function inline(md) {
  const codes = [];
  let s = String(md).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s);
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*(?![\s*])(.+?)(?<![\s*])\*(?![*\w])/g, '$1<em>$2</em>');
  s = s.replace(/◇/g, '<span class="by-me" title="Mine: Claude\'s, yours to strike">◇</span>');
  s = s.replace(/◆/g, '<span class="by-her" title="Yours">◆</span>');
  s = s.replace(/★/g, '<span class="star" title="New in this edition">★</span>');
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[Number(i)])}</code>`);
  // a link the model made (linkProfiles): the words stay exactly as DEPTH.md has them, so a mark on them still holds
  s = s.replace(/\u0001([^\u0001\u0002\u0003]*)\u0002([\w./-]+)\u0003/g, (_, t, id) => `<a class="to-profile" href="#s-${id}" data-sec="${id}">${t}</a>`);
  return s;
}

/** A link to a section, in a block's words, for inline() to draw. */
export const LINK = (text, id) => `\u0001${text}\u0002${id}\u0003`;

/** The text a reader sees: exactly the textContent of inline(md). */
export function plain(md) {
  return inline(md).replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot);/g, (m) => UNESC[m]);
}

/** Words in a piece of text, as a reader counts them. */
export const countWords = (s) => (String(s).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
const words = countWords;

// ---------------------------------------------------------------- headings

const NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const WORDNUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20 };
/** 1 to 99 in kanji: 一, 十二, 二十. */
export function kanji(n) {
  if (!Number.isInteger(n) || n < 0 || n > 99) return '';
  if (n === 0) return '〇';
  const t = Math.floor(n / 10);
  const u = n % 10;
  return `${t ? `${t > 1 ? NUM[t] : ''}十` : ''}${u ? NUM[u] : ''}`;
}
const numberOf = (w) => (/^\d+$/.test(w) ? Number(w) : WORDNUM[String(w).toLowerCase()]);

/**
 * A heading, split for display: a small eyebrow (Book One · 第一巻), the title, and a line under it (a date).
 * Only known eyebrows are split off, so a title that merely contains " · " is left whole.
 */
export function splitTitle(title) {
  let m = /^(Part|Book) (\w+) · (.+)$/.exec(title);
  if (m) {
    const n = numberOf(m[2]);
    return { eyebrow: `${m[1]} ${m[2]}`, jp: n !== undefined ? `第${kanji(n)}${m[1] === 'Book' ? '巻' : '部'}` : '', main: m[3], sub: '' };
  }
  m = /^(Chapters? (\d+)(?: and (\d+))?)(?: · (.+))?$/.exec(title);
  if (m) return { eyebrow: m[1], jp: `第${kanji(Number(m[2]))}章${m[3] ? `・第${kanji(Number(m[3]))}章` : ''}`, main: m[4] || m[1], sub: '' };
  m = /^Episode (\w+) · (.+)$/.exec(title);
  if (m) { const n = numberOf(m[1]); return { eyebrow: `Episode ${m[1]}`, jp: n !== undefined ? `第${kanji(n)}話` : '', main: m[2], sub: '' }; }
  m = /^Flashback (\d+) · (.+)$/.exec(title);
  if (m) return { eyebrow: `Flashback ${m[1]}`, jp: `回想${kanji(Number(m[1]))}`, main: m[2], sub: '' };
  m = /^Scene (\d+) · (.+)$/.exec(title);
  if (m) return { eyebrow: `Scene ${m[1]}`, jp: '', main: m[2], sub: '' };
  m = /^Cold open · (.+)$/.exec(title);
  if (m) return { eyebrow: 'Cold open', jp: '', main: m[1], sub: '' };
  m = /^(\d+)\. (.+?)(?: · (.+))?$/.exec(title);
  if (m) return { eyebrow: `§${m[1]}`, jp: '', main: m[2], sub: m[3] || '' };
  return { eyebrow: '', jp: '', main: title, sub: '' };
}

// ---------------------------------------------------------------- blocks

const ITEM = /^(\s*)(?:[-*]|\d+\.) /;
const TABLE = /^\s*\|/;
const RULE = /^\s*---+\s*$/;
const COMMENT_LINE = /^\s*<!--.*-->\s*$/;
const cells = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

/** The raw blocks of one section's text: paragraphs, lists (one level of nesting), tables and rules. */
export function parseBlocks(text, firstLine = 1) {
  const lines = lf(text).split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }
    // a line that is only an HTML comment (a profile's markers, D188) shows nothing
    if (COMMENT_LINE.test(line)) { i += 1; continue; }
    const at = firstLine + i;
    if (RULE.test(line)) { out.push({ t: 'hr', line: at }); i += 1; continue; }
    if (TABLE.test(line)) {
      const rows = [];
      while (i < lines.length && TABLE.test(lines[i])) {
        if (!/^\s*\|?\s*:?-{3,}/.test(lines[i])) rows.push({ cells: cells(lines[i]), line: firstLine + i });
        i += 1;
      }
      out.push({ t: 'table', head: rows[0] ? rows[0].cells : [], rows: rows.slice(1), line: at });
      continue;
    }
    if (ITEM.test(line)) {
      const ordered = /^\s*\d+\. /.test(line);
      const items = [];
      while (i < lines.length) {
        const l = lines[i];
        if (!l.trim()) {
          let j = i + 1;
          while (j < lines.length && !lines[j].trim()) j += 1;
          if (j < lines.length && ITEM.test(lines[j]) && !/^\s/.test(lines[j]) && /^\s*\d+\. /.test(lines[j]) === ordered) { i = j; continue; }
          break;
        }
        const im = ITEM.exec(l);
        if (im && im[1].length === 0) { items.push({ md: l.replace(ITEM, ''), line: firstLine + i, sub: [] }); i += 1; continue; }
        if (im && items.length) { items[items.length - 1].sub.push({ md: l.replace(ITEM, ''), line: firstLine + i }); i += 1; continue; }
        if (/^\s+\S/.test(l) && items.length) {
          const last = items[items.length - 1];
          const target = last.sub.length ? last.sub[last.sub.length - 1] : last;
          target.md += ` ${l.trim()}`;
          i += 1;
          continue;
        }
        if (items.length && !TABLE.test(l) && !RULE.test(l) && !COMMENT_LINE.test(l)) { items[items.length - 1].md += ` ${l.trim()}`; i += 1; continue; }
        break;
      }
      out.push({ t: 'list', ordered, items, line: at });
      continue;
    }
    const buf = [line.trim()];
    i += 1;
    while (i < lines.length && lines[i].trim() && !ITEM.test(lines[i]) && !TABLE.test(lines[i]) && !RULE.test(lines[i]) && !COMMENT_LINE.test(lines[i])) {
      buf.push(lines[i].trim());
      i += 1;
    }
    out.push({ t: 'p', md: buf.join(' '), line: at });
  }
  return out;
}

/** An aside for the GM: a whole paragraph in brackets. Its first short phrase becomes its label. */
export function asideOf(md) {
  if (!/^\(/.test(md) || !/\)$/.test(md)) return null;
  const opens = (md.match(/\(/g) || []).length;
  const closes = (md.match(/\)/g) || []).length;
  if (opens !== closes) return null;
  const inner = md.slice(1, -1).trim();
  const m = /^(\*?)([^.:*]{1,70}?)\1([.:])\s+(?=\S)/.exec(inner);
  let label = 'For you';
  let body = inner;
  if (m && words(m[2]) <= 9 && !/,/.test(m[2])) {
    label = m[2].trim();
    body = inner.slice(m[0].length);
  }
  const kind = /^Mine\b/i.test(label) ? 'mine' : /^Yours\b/i.test(label) ? 'yours' : 'note';
  return { label, body, kind };
}

const LEVEL = /^\*\*The six reach level (\d+)(?:, and then level (\d+))?\.\*\*$/;
const RUN_IT = /^\*\*(To run it|How to run it)\.\*\*\s*/;
// A scene's second card, its mechanics (SCENE-MECHANICS.md): the lead-in, then a list of pieces.
const MECH = /^\*\*The mechanics\.\*\*\s*/;

// ---------------------------------------------------------------- ART.md

/**
 * Every scene a Scene cell names (Episodes One and Two are Chapter 1's): "E1 S8 The Errand" -> B1.C1.E1.S8. A row may
 * serve two scenes, "E1 S5 First Period, E2 S2 The Lesson"; a bare "S9" belongs to the episode named before it, as in
 * "E1 S6 Kit Issue, S9's hatch".
 */
export function sceneIds(text) {
  const out = [];
  // a section named outright, in backticks: `E0`, `F8`, `B1.C1.E1/cold-open-first-light` (23 November, the Boss)
  for (const m of String(text || '').matchAll(/`((?:E\d+|F\d+|P\d+|B\d+)(?:[./][\w./-]*)?)`/g)) if (!out.includes(m[1])) out.push(m[1]);
  let episode = null;
  for (const m of String(text || '').matchAll(/\b(?:E(\d+)\s+)?S(\d+)\b/g)) {
    if (m[1]) episode = m[1];
    if (episode == null) continue;
    const id = `B1.C1.E${episode}.S${m[2]}`;
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

/**
 * The chosen pictures in ART.md section 4, each with the sections of DEPTH.md it belongs to.
 * A row whose file is missing, or whose status says it is to draw or dropped, is left out by the caller.
 */
export function parseArt(text) {
  const lines = lf(text || '').split('\n');
  const start = lines.findIndex((l) => /^## 4\. /.test(l));
  if (start < 0) return [];
  const items = [];
  let group = '';
  let groupSec = null;
  let gmGroup = false;
  let head = null;
  for (let i = start + 1; i < lines.length; i += 1) {
    const l = lines[i];
    if (/^## /.test(l)) break;
    const h3 = /^### (.+)$/.exec(l);
    if (h3) {
      group = h3[1].replace(/\s*\(.*\)\s*$/, '').trim();
      const sec = /`([^`]+)`/.exec(h3[1]);
      groupSec = sec ? sec[1] : null;
      gmGroup = /GM only/i.test(h3[1]);
      head = null;
      continue;
    }
    if (!TABLE.test(l)) { head = null; continue; }
    if (/^\s*\|?\s*:?-{3,}/.test(l)) continue;
    const row = cells(l);
    if (!head) { head = row.map((c) => c.toLowerCase()); continue; }
    const col = (name) => { const k = head.indexOf(name); return k >= 0 ? row[k] || '' : ''; };
    const fileCell = row.find((c) => /`[^`]+\.(png|jpe?g|webp)`/i.test(c));
    if (!fileCell) continue;
    const file = /`([^`]+\.(?:png|jpe?g|webp))`/i.exec(fileCell)[1];
    const caption = (col('who') || col('what') || col('place') || row[0] || '').replace(/`/g, '');
    const status = col('status');
    const note = col('note') || col('size');
    let sections = [];
    const sc = col('section');
    if (sc) sections = sc.split(',').map((s) => s.trim().replace(/`/g, '')).filter(Boolean);
    else if (col('scene')) sections = sceneIds(col('scene'));
    if (!sections.length && groupSec) sections = [groupSec];
    const all = `${status} ${note} ${group}`;
    items.push({
      file,
      caption,
      group,
      status,
      note,
      gmOnly: gmGroup || /GM only/i.test(all),
      // waiting for her: a crowd she checks herself, or a choice still hers. Not D153's standing note that she sees
      // every image before play ("her check before play"), which holds nothing up (23 November, the Boss).
      herCheck: /her pick wanted|waiting for her|for her to choose/i.test(status)
        || /her check/i.test(status.replace(/her check before play/gi, '')),
      toRedo: /to redo/i.test(status),
      dropped: /dropped|to draw/i.test(status),
      sections,
      line: i + 1,
    });
  }
  return items;
}

// ---------------------------------------------------------------- people and their faces

const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'in', 'on', 'to', 'at', 'his', 'her', 'its', 'by', 'with', 'for',
  'from', 'person', 'place', 'history', 'scene', 'frame', 'watcher', 'png', 'pair', 'one', 'that', 'this', 'as', 'is']);
const stem = (w) => w.toLowerCase().replace(/['’]s$/, '').replace(/s$/, '');
const keywords = (s) => new Set((String(s).toLowerCase().match(/[\p{L}][\p{L}'’-]*[\p{L}]/gu) || []).filter((w) => w.length >= 3 && !STOP.has(w)).map(stem));

/** A name, as a pattern: whole words, exact case, except that a leading "the" may be capitalised. */
export function namePattern(names) {
  const quote = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = names.filter((n) => n.length >= 3).flatMap((n) => {
    const e = quote(n);
    const shout = /^[A-Z]/.test(n) && n !== n.toUpperCase() ? [quote(n.toUpperCase())] : [];
    return [/^the\s/i.test(n) ? `[Tt]he${e.slice(3)}` : e, ...shout];
  });
  return parts.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${parts.join('|')})(?![\\p{L}\\p{N}])`, 'u') : null;
}

/** People cards with a picture: { card, name, files: [{file, gmOnly}], re }. */
export function peopleWithFaces(cards, art, haveFile) {
  const persons = cards.filter((c) => /^person/.test(c.fields.kind || ''));
  const out = new Map();
  for (const a of art) {
    if (a.dropped || !haveFile(a.file) || !/^person-/.test(a.file)) continue;
    let card = persons.find((c) => { const re = namePattern(alternatives(c.fields.names)); return re && re.test(a.caption); });
    if (!card) card = persons.find((c) => a.caption.toLowerCase().includes(c.title.toLowerCase()));
    const key = card ? card.id : `art:${a.file}`;
    if (!out.has(key)) {
      const names = card ? alternatives(card.fields.names) : [a.caption.replace(/,.*$/, '')];
      out.set(key, { id: key, card: card ? card.id : null, name: card ? card.title : a.caption, files: [], re: namePattern(names) });
    }
    out.get(key).files.push({ file: a.file, gmOnly: a.gmOnly, caption: a.caption });
  }
  for (const p of out.values()) p.face = (p.files.find((f) => !f.gmOnly) || p.files[0]).file;
  return [...out.values()];
}

// ---------------------------------------------------------------- links to the profiles (D188)

const PROFILE_MARK = /^<!-- profile ([\w-]+) · /m;

/** The profiles in DEPTH.md: { card, id, title, re }, found by their hidden markers; `re` finds them by name. */
export function profileIndex(raw, cards) {
  const out = [];
  for (const s of raw) {
    const m = PROFILE_MARK.exec(s.text);
    if (!m) continue;
    const card = cards.find((c) => c.id === m[1]);
    out.push({ card: m[1], id: s.id, title: s.title, re: namePattern([...(card ? alternatives(card.fields.names) : []), s.title]) });
  }
  return out;
}

/**
 * The pointers DEPTH.md writes in words become links to the profile they mean, from what the reader already knows
 * (the profiles' markers and the cards' names), with nothing new in DEPTH.md: "profile: The people" and "In the
 * profile" in a row of a people table, "Told whole in the profile of …", "the Young One's profile", and in a gallery
 * entry, "her profile". A pointer that names nobody with a profile is left as words.
 */
export function linkProfiles(sections, profiles) {
  if (!profiles.length) return;
  const named = (text) => profiles.map((p) => { const m = p.re && p.re.exec(text); return m ? { p, i: m.index, name: m[0] } : null; })
    .filter(Boolean).sort((a, b) => a.i - b.i || b.name.length - a.name.length)
    .filter((x, j, all) => all.findIndex((y) => y.p.id === x.p.id) === j);
  const byName = (name) => profiles.find((p) => p.title.toLowerCase() === name.trim().toLowerCase()) || (named(name)[0] || {}).p;
  const words = (md, lead = null) => {
    // the name runs to the full stop that ends the sentence ("Mr. Ibuki." has one inside it)
    let s = md.replace(/(Told whole in the profile of )([^\u0001]+?)\.(?=\s+\*|\s*$)/g, (all, a, name) => { const p = byName(name); return p ? `${a}${LINK(name, p.id)}.` : all; });
    // "NAME's profile": each profile's own names, right before it; where two overlap, the longer ("Mr. Ibuki", not "Ibuki")
    const hits = profiles.flatMap((p) => (p.re ? [...s.matchAll(new RegExp(`(?:${p.re.source})'s profile\\b`, 'gu'))].map((m) => ({ p, i: m.index, t: m[0] })) : []))
      .sort((a, b) => a.i - b.i || b.t.length - a.t.length)
      .filter((h, j, all) => !all.slice(0, j).some((o) => h.i < o.i + o.t.length && o.i < h.i + h.t.length));
    for (const h of hits.reverse()) s = s.slice(0, h.i) + LINK(h.t, h.p.id) + s.slice(h.i + h.t.length);
    if (lead && /\bin The people\b/.test(s)) s = s.replace(/\b(?:her|his|its|their) profile\b/, (all) => LINK(all, lead.id));
    return s;
  };
  const row = (r) => {
    const at = r.cells.findIndex((c) => /\bprofiles?: The people\b/.test(c));
    if (at < 0) { r.cells = r.cells.map((c) => words(c)); return; }
    const as = /\bprofiles?: The people, as (.+)$/.exec(r.cells[at]);
    const who = as ? named(as[1]).slice(0, 1) : named(r.cells[0]);
    if (!who.length) return;
    r.cells = r.cells.map((c, i) => {
      let s = words(c);
      if (i === at) s = s.replace(/(profiles?: )The people/, (all, x) => `${x}${LINK('The people', who[0].p.id)}`);
      s = s.replace(/^In the profiles?$/, (all) => LINK(all, who[0].p.id));
      return s;
    });
    // two people with a profile in one row: each name is a link to its own
    if (who.length > 1) for (const w of [...who].sort((a, b) => b.i - a.i)) r.cells[0] = r.cells[0].slice(0, w.i) + LINK(w.name, w.p.id) + r.cells[0].slice(w.i + w.name.length);
  };
  const item = (it, lead) => { it.md = words(it.md, lead); for (const s of it.sub || []) s.md = words(s.md, lead); };
  // a gallery entry, as a paragraph or a card's item, is about the person it opens with
  const leadOf = (md) => { const m = /^\*\*Person · ([^*]+?)\.\*\*/.exec(md); return m ? (named(m[1])[0] || {}).p : null; };
  for (const sec of sections) {
    for (const b of sec.blocks) {
      if (b.t === 'p') b.md = words(b.md, leadOf(b.md));
      else if (b.t === 'level') b.md = words(b.md);
      else if (b.t === 'aside') b.body = words(b.body);
      else if (b.t === 'table') b.rows.forEach(row);
      else if (b.items) {
        if (b.md) b.md = words(b.md);
        for (const it of b.items) item(it, leadOf(it.md));
      }
    }
  }
}

// ---------------------------------------------------------------- the model

/**
 * @param {object} input
 * @param {string} input.depth   DEPTH.md
 * @param {string} [input.art]   ART.md
 * @param {string} [input.cards] ledger/cards.md
 * @param {string} [input.places] ledger/places.md, for what a scene's mechanics card still lacks
 * @param {(file: string) => ({width: number, height: number} | null)} [input.image] the size of a picture in
 *   art/images, or null when it is not there
 */
export function buildModel({ depth, art = '', cards = '', places = '', image = () => null }) {
  const raw = depthSections(depth);
  const haveFile = (f) => Boolean(image(f));
  const artItems = parseArt(art).filter((a) => !a.dropped && haveFile(a.file));
  const cardRecords = parseRecords(cards || '', 'ledger/cards.md');
  const people = peopleWithFaces(cardRecords, parseArt(art), haveFile);

  let unit = 'P0';
  const sections = raw.map((s, order) => {
    if (s.level === 1) unit = s.id;
    const split = splitTitle(s.title);
    const blocks = parseBlocks(s.text, s.line + 1);
    const sec = { id: s.id, level: s.level, title: s.title, ...split, unit, order, line: s.line, blocks: [],
      kicker: '', words: 0, hash: hash(s.text.replace(/\s+/g, ' ').trim()), figures: [], faces: [] };
    let n = 0;
    const key = () => `${s.id}#${n++}`;
    for (let b = 0; b < blocks.length; b += 1) {
      const x = blocks[b];
      if (b === 0 && x.t === 'p' && /^\*[^*].*\*$/.test(x.md) && s.level <= 3) {
        sec.kicker = x.md.slice(1, -1);
        continue;
      }
      if (x.t === 'p') {
        const lv = LEVEL.exec(x.md);
        if (lv) { sec.blocks.push({ t: 'level', n: Number(lv[2] || lv[1]), md: x.md.slice(2, -2), k: key(), line: x.line }); continue; }
        const aside = asideOf(x.md);
        if (aside) { sec.blocks.push({ t: 'aside', ...aside, k: key(), line: x.line }); continue; }
        const run = RUN_IT.exec(x.md);
        const next = blocks[b + 1];
        if (run && next && next.t === 'list') {
          sec.blocks.push({ t: 'card', label: run[1], md: x.md.slice(run[0].length), k: key(), line: x.line,
            items: next.items.map((it) => ({ ...it, k: key() })) });
          b += 1;
          continue;
        }
        // The mechanics card is a block of its own, so that the reader can show it, hide it, and tell a change to a
        // scene's numbers from a change to its story. `end` is the line where the next block begins.
        const mech = MECH.exec(x.md);
        if (mech && next && next.t === 'list') {
          const after = blocks[b + 2];
          sec.blocks.push({ t: 'mech', label: 'The mechanics', md: x.md.slice(mech[0].length), k: key(), line: x.line,
            end: after ? after.line : null, items: next.items.map((it) => ({ ...it, k: key() })) });
          b += 1;
          continue;
        }
        sec.blocks.push({ t: 'p', md: x.md, lead: /^\*\*[^*]+\*\*/.test(x.md), k: key(), line: x.line });
        continue;
      }
      if (x.t === 'list') {
        const prev = sec.blocks[sec.blocks.length - 1];
        sec.blocks.push({ t: 'list', ordered: x.ordered, afterLead: Boolean(prev && prev.t === 'p' && prev.lead), line: x.line,
          items: x.items.map((it) => ({ ...it, k: key() })) });
        continue;
      }
      if (x.t === 'table') { sec.blocks.push({ t: 'table', head: x.head, line: x.line, rows: x.rows.map((r) => ({ ...r, k: key() })) }); continue; }
      sec.blocks.push(x);
    }
    // Two fingerprints, so that numbers coming in never mark a story she has read as rewritten (SCENE-MECHANICS.md,
    // rule 7): `hash` is the story without its mechanics card, and `mechHash` is the card alone. `fullHash` is the
    // whole section, as `plot.mjs validate` records it. A section with no card keeps the one fingerprint it always had.
    sec.fullHash = sec.hash;
    sec.mechHash = '';
    const cards = sec.blocks.filter((x) => x.t === 'mech');
    if (cards.length) {
      const lines = lf(s.text).split('\n');
      const first = s.line + 1;
      const inCard = (i) => cards.some((c) => i >= c.line - first && i < (c.end ? c.end - first : lines.length));
      const join = (want) => lines.filter((l, i) => inCard(i) === want).join('\n').replace(/\s+/g, ' ').trim();
      sec.hash = hash(join(false));
      sec.mechHash = hash(join(true));
    }
    return sec;
  });

  // The numbers on each mechanics card, from the one parser the check uses too (tools/card.mjs), so that the reader
  // and the check never disagree: each piece beside its item, the gallery entries of the people and foes it names,
  // and what the scene still lacks. The context (the gallery, the pictures, the places) is built once.
  let ctx = null;
  for (const sec of sections) {
    const mech = sec.blocks.find((b) => b.t === 'mech');
    const card = mech ? parseCard(raw[sec.order].text) : null;
    if (!card) continue;
    ctx = ctx || cardContext({ sections: raw, art: parseArt(art), places, cards: cardRecords });
    mech.card = card;
    mech.findings = judgeCard(card, ctx, sec.id);
    mech.missing = stillMissing(mech.findings);
    mech.items.forEach((it, i) => {
      const piece = card.pieces[i];
      if (!piece || !piece.kind || !plain(it.md).startsWith(piece.label)) return;
      it.piece = piece;
      const named = piece.kind === 'Person' ? (piece.names || []).map((n) => [n, ['Person', 'Group']])
        : piece.kind === 'Fight' ? (piece.foes || []).map((f) => [f.name, f.hazard ? ['Hazard'] : ['Foe', 'Person']]) : [];
      it.entries = named.map(([n, kinds]) => findEntry(ctx, n, kinds)).filter(Boolean)
        .filter((e, j, all) => all.findIndex((x) => x.kind === e.kind && x.name === e.name) === j);
    });
  }

  // Words, for progress. Each keyed block has its own count, so a bookmark inside a section counts too.
  for (const sec of sections) {
    sec.headWords = words(plain(`${sec.title} ${sec.kicker}`));
    sec.words = sec.headWords + sectionTexts(sec).reduce((a, t) => a + t.w, 0);
  }

  placeFigures(sections, artItems, image);
  placePortraits(sections, people, artItems, image);
  placeFaces(sections, people);
  linkProfiles(sections, profileIndex(raw, cardRecords));
  const units = [];
  for (const sec of sections) {
    let u = units.find((x) => x.id === sec.unit);
    if (!u) { u = { id: sec.unit, title: sec.unit === sec.id ? sec.title : sec.unit, words: 0, sections: [] }; units.push(u); }
    u.words += sec.words;
    u.sections.push(sec.id);
  }
  const unplaced = artItems.filter((a) => !a.placed).map((a) => pictureOf(a, image(a.file)));
  return { sections, units, people, unplaced, art: artItems };
}

/** The blocks of a block that a bookmark or a mark can point at, each with its `k`. */
export function keyedOf(b) {
  if (b.t === 'list' || b.t === 'card' || b.t === 'mech') {
    const head = b.t === 'card' || b.t === 'mech' ? [{ k: b.k, md: b.md }] : [];
    return [...head, ...b.items.map((it) => ({ k: it.k, md: [it.md, ...it.sub.map((s) => s.md)].join(' '), item: it }))];
  }
  if (b.t === 'table') return b.rows.map((r) => ({ k: r.k, md: r.cells.join(' '), row: r }));
  if (b.t === 'aside') return [{ k: b.k, md: b.body, block: b }];
  if (b.k) return [{ k: b.k, md: b.md, block: b }];
  return [];
}

/**
 * The plain text of each keyed block of a section, in order: what the command line shows around a mark.
 * `storyOnly` leaves out the mechanics card, for the words she is shown as changed since she read them.
 */
export function sectionTexts(sec, { storyOnly = false } = {}) {
  return sec.blocks.filter((b) => !storyOnly || b.t !== 'mech')
    .flatMap((b) => keyedOf(b).map((k) => { const text = plain(k.md || ''); return { k: k.k, text, w: words(text) }; }));
}

function aspectOf(size) { return size ? size.width / size.height : 1; }
const keyIndex = (sec, k) => Number(String(k).split('#').pop()) || 0;

/** The words of a picture's caption, weighted: a capitalised word is a name (2), any other word is ordinary (0.5). */
export function captionWeights(a) {
  const out = new Map();
  for (const raw of String(a.caption).match(/[\p{L}][\p{L}'’-]*[\p{L}]/gu) || []) {
    const w = stem(raw.replace(/['’]s$/, ''));
    if (w.length < 3 || STOP.has(w)) continue;
    const weight = /^\p{Lu}/u.test(raw) ? 2 : 0.5;
    out.set(w, Math.max(out.get(w) || 0, weight));
  }
  for (const w of keywords(a.file.replace(/\.\w+$/, '').replace(/-/g, ' '))) if (!out.has(w)) out.set(w, 0.3);
  return out;
}

/**
 * Where in a section (and its parts) a picture belongs, by its caption, or null if nothing there names it.
 *   1. A part of the section whose title carries a name from the caption: The Ban, under "The Ban".
 *   2. A paragraph that opens with the caption's words: "The tram stop. Further up, ...".
 *   3. The first paragraph that holds every name in the caption, or two of its ordinary words, or (when the
 *      caption has no name) one ordinary word that no more than two paragraphs here use.
 */
export function spotFor(a, id, family) {
  const words = captionWeights(a);
  const names = [...words].filter(([, w]) => w === 2).map(([k]) => k);
  const common = [...words].filter(([, w]) => w === 0.5).map(([k]) => k);
  const paras = family.flatMap((s) => s.blocks.flatMap((b) => keyedOf(b).map((kb) => {
    const text = plain(kb.md || '');
    return { sec: s, after: kb.k, have: keywords(text), lead: keywords(text.split(/\s+/).slice(0, 6).join(' ')) };
  })));
  if (names.length) {
    const part = family.find((s) => s.id !== id && names.some((n) => keywords(s.title).has(n)));
    if (part) return { sec: part, after: null };
  }
  const opener = paras.find((p) => {
    const hits = [...names, ...common].filter((w) => p.lead.has(w));
    return hits.length >= 2 || (hits.length === 1 && names.length === 1 && hits[0] === names[0]);
  });
  if (opener) return opener;
  if (names.length) {
    const namer = paras.find((p) => names.every((n) => p.have.has(n)));
    if (namer) return namer;
  }
  const two = paras.find((p) => common.filter((w) => p.have.has(w)).length >= 2);
  if (two) return two;
  if (names.length) return null;
  for (const w of common) {
    const using = paras.filter((p) => p.have.has(w));
    if (using.length && using.length <= 2) return using[0];
  }
  return null;
}

const PEOPLE = /the-people-of-book-one$/;
const pictureOf = (a, size) => ({ file: a.file, caption: a.caption, note: a.note, status: a.status, gmOnly: a.gmOnly,
  herCheck: a.herCheck, toRedo: a.toRedo, width: size.width, height: size.height, aspect: aspectOf(size) });

/**
 * Pictures go to their section. One picture in a section with no parts goes at its head. Several, or a section
 * with parts, are spread: each goes after the first paragraph that names it nearly as well as the best one does,
 * so a place appears where the story first comes to it. A picture that no paragraph names joins the others of its
 * kind (its table in ART.md), or else the head of the section.
 */
function placeFigures(sections, artItems, image) {
  const byId = new Map(sections.map((s) => [s.id, s]));
  const wanted = new Map();
  for (const a of artItems) {
    if (/^person-/.test(a.file) && a.sections.every((id) => PEOPLE.test(id))) continue;
    for (const id of a.sections) {
      if (!byId.has(id)) continue;
      if (!wanted.has(id)) wanted.set(id, []);
      const list = wanted.get(id);
      a.placed = true;
      const twin = list.find((x) => x.file === a.file);
      if (twin) { twin.gmOnly = twin.gmOnly || a.gmOnly; continue; }
      list.push({ ...a });
    }
  }
  for (const [id, list] of wanted) {
    const family = sections.filter((s) => s.id === id || s.id.startsWith(`${id}/`) || s.id.startsWith(`${id}.`));
    const spread = list.length > 1 || family.length > 1;
    const chosen = [];
    for (const a of list) {
      let spot = { sec: byId.get(id), after: null };
      let named = false;
      if (spread) {
        const found = spotFor(a, id, family);
        if (found) { spot = found; named = true; }
      }
      chosen.push({ a, spot, named });
    }
    for (const c of chosen) {
      if (c.named) continue;
      // A picture no paragraph names goes beside a named picture from the same table of ART.md, in this section or
      // one of its parts (a crane beside the digger); otherwise it stays at the head of its section.
      const mate = chosen.find((o) => o !== c && o.named && o.a.group === c.a.group);
      if (mate) c.spot = mate.spot;
    }
    // A pair (masked and unmasked) is shown together, in ART.md's order, where the first of them would go.
    const order = (spot) => (spot.after ? keyIndex(spot.sec, spot.after) : -1) + spot.sec.order * 1e4;
    for (const c of chosen) {
      const pair = /^(.+-pair)-/.exec(c.a.file);
      if (!pair) continue;
      const mates = chosen.filter((o) => o.a.file.startsWith(`${pair[1]}-`));
      const first = mates.reduce((x, y) => (order(y.spot) < order(x.spot) ? y : x));
      for (const m of mates) m.spot = first.spot;
    }
    const spots = new Map();
    for (const { a, spot } of chosen) {
      const key = `${spot.sec.id}|${spot.after || ''}`;
      if (!spots.has(key)) spots.set(key, { sec: spot.sec, after: spot.after, images: [] });
      spots.get(key).images.push(pictureOf(a, image(a.file)));
    }
    for (const sp of spots.values()) sp.sec.figures.push({ after: sp.after, images: sp.images });
  }
}

/**
 * The people of Book One: each row of its tables carries the portraits of the people it names. Anybody drawn
 * whom no row names is shown at the end of the section, so that no chosen portrait is missing from the reader.
 */
function placePortraits(sections, people, artItems, image) {
  const sec = sections.find((s) => PEOPLE.test(s.id));
  if (!sec) return;
  const used = new Set();
  for (const b of sec.blocks) {
    if (b.t !== 'table') continue;
    for (const r of b.rows) {
      r.portraits = portraitsForRow(r.cells[0] || '', people).map((p) => ({ ...p, ...(image(p.file) || {}) }));
      r.portraits.forEach((p) => used.add(p.file));
    }
  }
  const rest = artItems.filter((a) => /^person-/.test(a.file) && a.sections.some((id) => PEOPLE.test(id)) && !used.has(a.file));
  for (const a of artItems) if (/^person-/.test(a.file) && a.sections.every((id) => PEOPLE.test(id))) a.placed = true;
  if (rest.length) sec.figures.push({ after: 'end', title: 'Also drawn', images: rest.map((a) => pictureOf(a, image(a.file))) });
}

/** Faces: the people a scene names, by their first mention, on the scenes of the Books and the flashbacks. */
function placeFaces(sections, people) {
  for (const sec of sections) {
    if (!/^B\d/.test(sec.unit)) continue;
    if (/the-people-of-book-one$/.test(sec.id)) continue;
    const eligible = sec.level === 3 || /^F\d/.test(sec.id) || /\/bell-street$/.test(sec.id);
    if (!eligible) continue;
    const text = [sec.title, sec.kicker, ...sec.blocks.flatMap((b) => keyedOf(b).map((k) => plain(k.md || '')))].join('\n');
    const found = [];
    for (const p of people) {
      if (!p.re) continue;
      const m = p.re.exec(text);
      if (!m) continue;
      const said = m[0] === m[0].toUpperCase() ? m[0].charAt(0) + m[0].slice(1).toLowerCase() : m[0];
      const label = /^[A-Z]/.test(said) && said.length <= 22 ? said : p.name;
      found.push({ at: m.index, id: p.id, name: label, title: p.name, file: p.face });
    }
    found.sort((a, b) => a.at - b.at);
    sec.faces = found.slice(0, 10);
    sec.moreFaces = Math.max(0, found.length - 10);
  }
}

/** The people table's rows, each with the portraits of the people it names. */
export function portraitsForRow(cellsText, people) {
  return people.filter((p) => p.re && p.re.test(cellsText)).flatMap((p) => p.files.map((f) => ({ ...f, name: p.name })));
}

// ---------------------------------------------------------------- where a block is, in reading order

/** A map from every block key (and `<sec>#h` for a heading) to its place in reading order, and its words. */
export function positions(model) {
  const pos = new Map();
  let n = 0;
  let before = 0;
  for (const sec of model.sections) {
    pos.set(`${sec.id}#h`, { n: n++, sec: sec.id, wordsBefore: before });
    for (const t of sectionTexts(sec)) {
      pos.set(t.k, { n: n++, sec: sec.id, wordsBefore: before });
      before += t.w || 0;
    }
  }
  return pos;
}

/**
 * Find a bookmark again after the story has changed: by its key if the text there still begins the same way,
 * else by the text anywhere in its section, else by the key alone, else the head of its section.
 */
export function findBlock(model, where) {
  if (!where) return null;
  const sec = model.sections.find((s) => s.id === where.sec);
  if (!sec) return null;
  if (!where.k || where.k.endsWith('#h')) return `${sec.id}#h`;
  const texts = sectionTexts(sec);
  const squash = (s) => String(s || '').replace(/\s+/g, '');
  const start = squash(where.text).slice(0, 40);
  const same = texts.find((t) => t.k === where.k && (!start || squash(t.text).startsWith(start)));
  if (same) return same.k;
  if (start) { const moved = texts.find((t) => squash(t.text).startsWith(start)); if (moved) return moved.k; }
  if (texts.some((t) => t.k === where.k)) return where.k;
  return `${sec.id}#h`;
}

/** How much of each unit (Part One, Book One, ...) lies before a block: the reader's progress. */
export function progress(model, key) {
  const pos = positions(model);
  const at = key ? pos.get(key) : null;
  return model.units.map((u) => {
    let read = 0;
    for (const id of u.sections) {
      const sec = model.sections.find((s) => s.id === id);
      if (!at) continue;
      const head = pos.get(`${id}#h`);
      if (head.n > at.n) continue;
      read += sec.headWords;
      for (const t of sectionTexts(sec)) { if (pos.get(t.k).n <= at.n) read += t.w || 0; }
    }
    return { id: u.id, title: u.title, words: u.words, read, pct: u.words ? Math.round((100 * read) / u.words) : 0 };
  });
}
