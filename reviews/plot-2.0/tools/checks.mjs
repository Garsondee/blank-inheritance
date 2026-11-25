// Every check the Plot 2.0 folder must pass. Nothing here reads the archive, or the old plot. The one thing read from
// outside the folder is the map itself (the buildings and regions of the Campaign Map), so that a place in
// ledger/places.md cannot stand on a building the map does not have (C35): geography, not story. The copies of the
// plot outside the folder (the GM Book's pages, the sheets) are read for the arrow and for the team's words (D187).
//
// An ERROR means the work is not finished. A WARNING is something to look at and say out loud in the report.

import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT, read, exists, walk, hash, list, alternatives, loadLedger, decisionHash, parseWhen, yearsIn,
  depthSections, findNotes, NOTED,
} from './lib.mjs';
import { buildOverview } from './overview.mjs';
import { placesChecks } from './places.mjs';
import { parseCard, judgeCard, cardContext } from './card.mjs';
import { parseArt } from './reader/model.mjs';
import { attributionBySection, ATTRIBUTION_IS_ERROR, findTeamWords, sheetNotes } from './attribution.mjs';

/**
 * The team's words on the pages that reach the table outside DEPTH.md: the GM Book's pages (canon/book) and the
 * sheets' notes (data/npcs), in the repository at `repo`. [{ owner, where, words }], one for each file or field.
 */
export function teamWordsOnPages(repo) {
  if (!repo) return [];
  const out = [];
  const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
  for (const f of walk(path.join(repo, 'canon', 'book')).filter((x) => x.endsWith('.md'))) {
    const hits = findTeamWords(fs.readFileSync(f, 'utf8'));
    if (hits.length) out.push({ owner: 'the Book Agent', where: `${path.relative(repo, f).replace(/\\/g, '/')}:${hits[0].line}`, words: [...new Set(hits.map((h) => h.word))] });
  }
  for (const f of walk(path.join(repo, 'data', 'npcs')).filter((x) => x.endsWith('.json'))) {
    let json;
    try { json = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; }
    for (const n of sheetNotes(json)) {
      const hits = findTeamWords(n.text);
      if (hits.length) out.push({ owner: 'the NPC Agent', where: `${path.relative(repo, f).replace(/\\/g, '/')} (${n.field})`, words: [...new Set(hits.map((h) => h.word))] });
    }
  }
  return out;
}
import { findHonesty, mask } from './honesty.mjs';
import { refreshProfiles, withoutBuilt } from './profiles.mjs';

/**
 * Where DEPTH.md still names the old form, in any words: "Cannot happen" as a card's field, or a sentence about it
 * (D183, change 4). Her quotations and the people's are masked first, as the honesty check masks them. [{ line }]
 */
export function oldFormLines(text) {
  const src = String(text).replace(/\r\n/g, '\n');
  const masked = mask(src);
  return [...masked.matchAll(/\bcannot\s+happen\b/gi)].map((m) => ({ line: masked.slice(0, m.index).split('\n').length }));
}
import {
  gitHistory, ripple, readCopies, rippleSummary, personLines, lastPass, changedIn, passWarning, readMarker, unreadSince,
} from './ripple.mjs';

/** What a scene's mechanics card is judged against (card.mjs): the gallery, ART.md's pictures, the places, the cards. */
export function cardContextFor(root, sections, cards) {
  return cardContext({
    sections,
    art: exists(root, 'ART.md') ? parseArt(read(root, 'ART.md')) : [],
    places: exists(root, 'ledger/places.md') ? read(root, 'ledger/places.md') : '',
    cards,
  });
}

const SPECIAL = new Set(['never', 'old-campaign']);
export const norm = (s) => s.replace(/\s+/g, ' ').trim();
export const noteKey = (raw) => hash(norm(raw.replace(/^\s*>\s?/gm, '').replace(/\*\*/g, '')));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const lineOf = (text, index) => text.slice(0, index).split('\n').length;
const NOT_SCANNED = new Set(['ledger/notes.md', 'ledger/corrections.md', 'ledger/changes.md', 'ledger/STATE.md']);

export function cardNameTests(cards) {
  const out = [];
  for (const c of cards) {
    const names = alternatives(c.fields.names).filter((n) => n.length >= 3);
    if (names.length) out.push([new RegExp(`(?<![\\w])(?:${names.map(esc).join('|')})(?![\\w])`, 'i'), c]);
  }
  return out;
}

/**
 * Every check, for the folder at `root`. `history` is what is read from git (tools/ripple.mjs, gitHistory); the tests
 * hand in their own. Without git, the warnings that need it (ripple, reaction-pass) are not given.
 */
export function runChecks(root = ROOT, { history = gitHistory(root) } = {}) {
  const errors = [];
  const warnings = [];
  const info = [];
  const err = (code, msg) => errors.push({ code, msg });
  const warn = (code, msg) => warnings.push({ code, msg });
  const say = (code, msg) => info.push({ code, msg });

  const L = loadLedger(root);
  for (const p of L.problems) err(p.startsWith('missing') ? 'ledger-file' : 'dup-id', p);
  const { spine, secrets, decisions, notes, cards, plan, corrections } = L.byFile;
  for (const dd of decisions) if (list(dd.fields.in).includes('pending')) warn('pending', `${dd.id} ("${dd.title}") is decided, and not yet carried out in DEPTH.md`);

  const depthText = exists(root, 'DEPTH.md') ? read(root, 'DEPTH.md') : '';
  if (!depthText) err('depth-missing', 'DEPTH.md is missing');
  const sections = depthText ? depthSections(depthText) : [];
  const secIds = new Map(sections.map((s) => [s.id, s]));
  const order = new Map(sections.map((s, i) => [s.id, i]));
  const known = (id) => L.all.has(id) || secIds.has(id);

  // ------------------------------------------------------------ the ledger's own shape
  const REQUIRED = {
    spine: ['when', 'what'], secrets: ['truth', 'cover', 'holders', 'table', 'six', 'world', 'roads'],
    cards: ['kind', 'names', 'is'], plan: ['kind'], corrections: ['bad', 'why'], notes: ['when', 'where', 'status'],
    golarion: ['published', 'ours', 'source'],
  };
  for (const [file, recs] of Object.entries(L.byFile)) {
    for (const r of recs) {
      for (const d of r.dups) err('dup-field', `${r.id} has the field "${d}" twice (${r.file}:${r.line})`);
      let req = REQUIRED[file] || [];
      if (file === 'decisions') req = r.id.startsWith('D') ? ['says', 'from', 'in', 'status'] : ['asks', 'recommend', 'status'];
      if (file === 'plan' && r.id === 'story') req = ['premise', 'idea', 'theme'];
      // a voice is a force arguing its own case; a pass (R1, R2...) is one working-out of how they all react
      // would-rather-not, a habit and not a law, is optional (D183, change 4)
      if (file === 'voices') req = r.id.startsWith('V-') ? ['speaks', 'wants', 'knows', 'next', 'as-of', 'see', 'change', 'sway', 'at'] : ['when', 'covers', 'found'];
      for (const f of req) if (!r.fields[f]) err('required', `${r.id} has no "${f}" (${r.file}:${r.line})`);
      if (file === 'notes' && !r.quote.length && !r.fields.summary) err('required', `${r.id} has neither her words nor a summary`);
      for (const m of (r.fields.mark || '').matchAll(/\b(?:D\d{2,}|N\d{3}|C\d+)\b/g)) {
        if (!L.all.has(m[0])) err('ref', `${r.id}: its mark cites ${m[0]}, which does not exist`);
      }
    }
  }

  // the spine: dates that can be read, in order
  let last = -Infinity;
  let lastId = '';
  for (const e of spine) {
    const w = parseWhen(e.fields.when);
    if (!w) { err('when', `${e.id}: the date "${e.fields.when}" cannot be read`); continue; }
    e.when = w;
    if (w.start.key < last) err('order', `${e.id} is dated before ${lastId}, which stands above it`);
    last = w.start.key;
    lastId = e.id;
    if (w.end && w.end.key < w.start.key) err('when', `${e.id} ends before it begins`);
    if (e.fields.key === 'yes' && !e.fields.line) err('key-line', `${e.id} is a key event with no "line" for the overview`);
    for (const t of list(e.fields.told)) if (!secIds.has(t)) err('ref', `${e.id}: "told" names ${t}, which is not a section of DEPTH.md`);
    for (const b of list(e.fields.because)) if (!L.all.has(b)) err('ref', `${e.id}: "because" names ${b}, which does not exist`);
  }

  // secrets: everything they point at exists, and the table never learns after the six
  for (const s of secrets) {
    for (const e of list(s.fields.rests)) if (!spine.some((x) => x.id === e)) err('ref', `${s.id}: "rests" names ${e}, which is not an event`);
    for (const r of list(s.fields.roads)) if (!secIds.has(r)) err('ref', `${s.id}: a road names ${r}, which is not a section of DEPTH.md`);
    for (const f of ['table', 'six', 'world']) {
      const v = s.fields[f];
      if (v && !SPECIAL.has(v) && !secIds.has(v)) err('ref', `${s.id}: "${f}" names ${v}, which is not a section of DEPTH.md`);
    }
    const t = order.get(s.fields.table);
    const x = order.get(s.fields.six);
    if (t !== undefined && x !== undefined && t > x) warn('reveal-order', `${s.id}: the six learn it (${s.fields.six}) before the table does (${s.fields.table})`);
  }

  // decisions: each names where it came from and where it is carried out
  const noteIds = new Set(notes.map((n) => n.id));
  for (const d of decisions) {
    if (d.id.startsWith('D')) {
      for (const f of list(d.fields.from)) if (!noteIds.has(f)) err('ref', `${d.id}: "from" names ${f}, which is not in ledger/notes.md`);
      if (!['fixed', 'overruled'].includes(d.fields.status)) err('status', `${d.id}: status must be fixed or overruled`);
    } else if (!['open', 'settled'].includes(d.fields.status)) err('status', `${d.id}: status must be open or settled`);
    for (const t of [...list(d.fields.in), ...list(d.fields.touches)]) {
      if (t === 'pending') continue;
      if (t.startsWith('doc:')) { if (!exists(root, t.slice(4))) err('ref', `${d.id} names ${t}, which does not exist`); }
      else if (!known(t)) err('ref', `${d.id} names ${t}, which is neither in the ledger nor a section of DEPTH.md`);
    }
  }
  for (const n of notes) {
    if (!['open', 'done', 'overruled', 'declined', 'question'].includes(n.fields.status)) err('status', `${n.id}: unknown status "${n.fields.status}"`);
  }

  // cards: one name, one card; ages that add up
  const nameOwner = new Map();
  for (const c of cards) {
    for (const n of alternatives(c.fields.names)) {
      const k = n.toLowerCase();
      if (nameOwner.has(k)) err('name-clash', `the name "${n}" is on two cards: ${nameOwner.get(k)} and ${c.id}`);
      else nameOwner.set(k, c.id);
    }
    const born = c.fields.born ? Number(String(c.fields.born).replace('~', '')) : null;
    for (const a of list(c.fields.ages)) {
      const m = /^(\d+)@(-?\d+)$/.exec(a);
      if (!m) { err('age', `${c.id}: cannot read the age "${a}"`); continue; }
      if (born === null) err('age', `${c.id} has ages but no year of birth`);
      else if (Number(m[2]) - born !== Number(m[1])) err('age', `${c.id}: born ${born}, so ${Number(m[2]) - born} in ${m[2]}, not ${m[1]}`);
    }
    if (born !== null && c.fields.died && Number(c.fields.died) < born) err('age', `${c.id} dies before being born`);
    // where DEPTH.md tells their story (D183, change 1): the card points there, and the pointer must hold
    for (const t of list(c.fields.told)) if (!secIds.has(t)) err('ref', `${c.id}: "told" names ${t}, which is not a section of DEPTH.md`);
  }

  // voices: each names the pass that last worked it out, and a pass names the sections it covered and wrote
  const voices = L.byFile.voices || [];
  const passes = new Set(voices.filter((v) => !v.id.startsWith('V-')).map((v) => v.id));
  for (const v of voices) {
    if (v.id.startsWith('V-')) {
      if (v.fields['as-of'] && !passes.has(v.fields['as-of'])) err('ref', `${v.id}: "as-of" names ${v.fields['as-of']}, which is not a pass in ledger/voices.md`);
      // D101: what the six can witness of this force's move, what they can change in it, and what sways it.
      // They may be unable to change it. They may never be unable to see anything of it.
      if (v.fields.see && /^(no|none|nothing|never|not)[ .,:]/i.test(v.fields.see.trim() + ' ')) err('shut', `${v.id}: the six can see nothing of its move. Open a window, however small (D101)`);
      for (const t of list(v.fields.at)) if (!secIds.has(t)) err('ref', `${v.id}: "at" names ${t}, which is not a section of DEPTH.md`);
    } else {
      for (const t of [...list(v.fields.covers), ...list(v.fields.wrote)]) if (!secIds.has(t)) err('ref', `${v.id} names ${t}, which is not a section of DEPTH.md`);
    }
  }

  // ------------------------------------------------------------ the plan and DEPTH.md say the same thing
  const story = sections.filter((s) => /^(E0|B\d|F\d)/.test(s.id));
  const planRecs = plan.filter((r) => r.id !== 'story');
  const planIds = new Map(planRecs.map((r) => [r.id, r]));
  for (const s of story) {
    const r = planIds.get(s.id);
    if (!r) { err('plan-depth', `DEPTH.md has "${s.title}" (${s.id}), and the plan has no record for it`); continue; }
    if (r.title !== s.title) err('plan-depth', `${s.id}: the plan calls it "${r.title}", DEPTH.md calls it "${s.title}"`);
    const want = s.levelAfter ? String(s.levelAfter) : '';
    if ((r.fields['level-after'] || '') !== want) err('level', `${s.id}: DEPTH.md says level ${want || 'unchanged'}, the plan says ${r.fields['level-after'] || 'unchanged'}`);
    if (r.fields.key === 'yes' && !r.fields.beat) err('key-line', `${r.id} is a key moment with no "beat" for the overview`);
  }
  for (const r of planRecs) if (!secIds.has(r.id)) err('plan-depth', `the plan has ${r.id} ("${r.title}"), and DEPTH.md has no such heading`);
  let lv = 1;
  for (const s of story) {
    if (!s.levelAfter) continue;
    const skipped = s.levelAfter - lv === 2 && new RegExp(`level ${lv + 1}\\b`).test(s.text);
    if (s.levelAfter !== lv + 1 && !skipped) err('level', `${s.id}: the six go from level ${lv} to level ${s.levelAfter}`);
    lv = s.levelAfter;
  }
  if (story.length && lv !== 20) err('level', `the story ends at level ${lv}, not 20`);

  // ------------------------------------------------------------ years: the story and the ledger must agree
  const ledgerText = Object.values(L.byFile).flat().filter((r) => r.file !== 'ledger/notes.md')
    .map((r) => `${r.title}\n${Object.values(r.fields).join('\n')}`).join('\n');
  const ledgerYears = new Set(yearsIn(ledgerText).map((y) => y.year));
  for (const e of spine) if (e.when) for (const y of e.when.years) ledgerYears.add(y);
  const views = ['DEPTH.md'].filter((f) => exists(root, f));
  for (const f of views) {
    const text = read(root, f);
    const seen = new Set();
    for (const y of yearsIn(text)) {
      if (ledgerYears.has(y.year) || seen.has(y.year)) continue;
      seen.add(y.year);
      err('year', `${f}:${lineOf(text, y.index)} prints the year ${y.year}, which is nowhere in the ledger`);
    }
  }
  // the profiles' built blocks print the spine's years, which is not the story telling them (D188)
  const depthYears = new Set(yearsIn(withoutBuilt(depthText)).map((y) => y.year));

  // ------------------------------------------------------------ the profiles (D188): built from the ledger, never stale
  if (depthText) {
    const pr = refreshProfiles(depthText, L);
    for (const p of pr.problems) err('profile', p);
    for (const id of pr.stale) err('profile-stale', `the profile of ${id} no longer matches the ledger: its dates, its secrets or where it is told have changed. Write it fresh: node tools/plot.mjs profiles`);
  }
  const notInStory = new Map();
  for (const e of spine) {
    if (!e.when) continue;
    for (const y of e.when.years) if (Math.abs(y) >= 1000 && !depthYears.has(y)) notInStory.set(y, [...(notInStory.get(y) || []), e.id]);
  }
  for (const c of cards) {
    for (const f of ['born', 'died']) {
      const y = c.fields[f] ? Number(String(c.fields[f]).replace('~', '')) : null;
      if (y !== null && !depthYears.has(y)) notInStory.set(y, [...(notInStory.get(y) || []), c.id]);
    }
  }
  for (const [y, ids] of [...notInStory].sort((a, b) => a[0] - b[0])) warn('not-in-story', `the ledger has the year ${y} (${ids.join(', ')}), and DEPTH.md never prints it`);
  for (const e of spine) if (!list(e.fields.told).length) warn('untold', `${e.id} ("${e.title}") is in the ledger, and no section of DEPTH.md is named as telling it`);

  const cardTests = cardNameTests(cards);
  const depthFlat = norm(depthText);
  for (const [re, c] of cardTests) if (!re.test(depthFlat)) say('unused-name', `${c.id}: none of its names appears in DEPTH.md`);

  // ------------------------------------------------------------ things that must not come back
  const scanned = ['DEPTH.md', 'README.md', ...walk(root, 'ledger').filter((f) => f.endsWith('.md') && !NOT_SCANNED.has(f))]
    .filter((f) => exists(root, f));
  const bans = [];
  for (const x of corrections) {
    const only = list(x.fields.only);
    for (const alt of alternatives(x.fields.bad)) {
      try { bans.push({ re: new RegExp(alt, 'i'), id: x.id, title: x.title, only }); }
      catch { err('pattern', `${x.id}: "${alt}" is not a pattern that can be read`); }
    }
  }
  for (const c of cards) for (const n of alternatives(c.fields.not)) bans.push({ re: new RegExp(`(?<![\\w])${esc(n)}(?![\\w])`), id: c.id, title: `"${n}" is a wrong name for ${c.title}`, only: [] });
  for (const f of scanned) {
    const lines = read(root, f).split('\n');
    let start = 0;
    for (let i = 0; i <= lines.length; i += 1) {
      if (i < lines.length && lines[i].trim() !== '') continue;
      const para = norm(lines.slice(start, i).join(' '));
      if (para) {
        for (const b of bans) {
          if (b.only.length && !b.only.includes(f)) continue;
          if (f === 'ledger/cards.md' && /^not: /m.test(lines.slice(start, i).join('\n')) && b.id === (/^## (\S+) /m.exec(lines.slice(start, i).join('\n')) || [])[1]) continue;
          const m = b.re.exec(para);
          if (m) err('banned', `${f}:${start + 1}: "${m[0]}" (${b.id}: ${b.title})`);
        }
      }
      start = i + 1;
    }
  }

  // ------------------------------------------------------------ her notes: none left unnumbered in a view
  const logged = new Map(notes.filter((n) => n.quote.length).map((n) => [noteKey(n.quote.join('\n')), n]));
  for (const f of NOTED.filter((x) => exists(root, x))) {
    for (const n of findNotes(read(root, f))) {
      const hit = logged.get(noteKey(n.raw));
      if (!hit) err('note-unlogged', `${f}: a note of hers under "${n.heading}" is not in the ledger yet. Run: node tools/plot.mjs notes harvest`);
      else if (hit.fields.status !== 'open' && hit.fields.status !== 'question') warn('note-left-in', `${f}: ${hit.id} is ${hit.fields.status}, and is still in the text`);
    }
  }
  for (const n of notes) if (n.fields.status === 'open') say('note-open', `${n.id} is open: ${n.title}`);
  // Her marks from the reader (C32) are numbered like her notes. They live in their own file, so one not yet
  // numbered cannot be lost: it is a warning, not an error.
  if (exists(root, 'ledger/reader.json')) {
    try {
      const reading = JSON.parse(read(root, 'ledger/reader.json'));
      const fresh = (reading.marks || []).filter((m) => !m.deleted && !m.noteId).length;
      if (fresh) warn('mark-unlogged', `${fresh} mark${fresh > 1 ? 's' : ''} made in the reader ${fresh > 1 ? 'are' : 'is'} not numbered yet. Run: node tools/plot.mjs notes harvest`);
    } catch (e) { err('reader', `ledger/reader.json cannot be read: ${e.message}`); }
  }

  // ------------------------------------------------------------ the lock: her decisions, and what she has validated
  const lock = exists(root, 'ledger/lock.json') ? JSON.parse(read(root, 'ledger/lock.json')) : null;
  if (!lock) err('lock', 'ledger/lock.json is missing. Run: node tools/plot.mjs lock --because "<note id>: why"');
  else {
    const ds = decisions.filter((d) => d.id.startsWith('D'));
    for (const d of ds) {
      const was = lock.decisions[d.id];
      if (!was) err('lock', `${d.id} is a new decision that has not been locked`);
      else if (was !== decisionHash(d)) err('lock', `${d.id} ("${d.title}") has changed since it was locked. A decision of hers changes only with a note of hers`);
    }
    for (const id of Object.keys(lock.decisions)) if (!ds.some((d) => d.id === id)) err('lock', `${id} was locked, and is gone from ledger/decisions.md`);
    for (const [id, v] of Object.entries(lock.validated || {})) {
      const s = secIds.get(id);
      if (!s) err('validated', `${id} was validated by her (${v.note}), and DEPTH.md no longer has it`);
      else if (hash(norm(s.text)) !== v.text) err('validated', `${id} ("${s.title}") was validated by her (${v.note}) and its text has changed since`);
    }
  }

  // ------------------------------------------------------------ the ledger can still be arranged
  // OVERVIEW.md is no longer written (C30): DEPTH.md is the one document. Arranging the ledger as the overview
  // did is kept as a check, because it fails when a record points at something that is not there.
  try { buildOverview(root, { L, sections }); } catch (e) { err('overview', `the ledger cannot be arranged: ${e.message}`); }

  // ------------------------------------------------------------ the arrow: a change in DEPTH.md tells its copies (D183)
  // The stamp, which made a section stale when a ledger record it leaned on changed, was retired on 25 November (D183):
  // it faced the wrong way, and its warnings had become noise. Now DEPTH.md is compared with its last commit, and the
  // copies that name the people and things in what changed are listed (tools/ripple.mjs). Nothing is kept between
  // runs, so nothing piles up. `node tools/plot.mjs ripple --since <commit>` lists a whole edition.
  // Since the organisation research (practice 1, D187): when there is a marker (ledger/arrow.json), DEPTH.md is
  // compared with the commit it names, the one at which the copies were last read, and a copy edited since then has
  // been looked at, so it drops off the list. Without a marker, the last commit, as before.
  let rippled = null;
  const marker = readMarker(root);
  const against = marker ? marker.at : 'HEAD';
  const head = depthText ? history.show(against, 'DEPTH.md') : null;
  if (marker && head === null && history.top) warn('ripple', `the arrow's marker names ${marker.at.slice(0, 8)}, which git cannot find. Set it again: node tools/plot.mjs ripple --mark`);
  if (head !== null && head !== depthText) {
    const copies = readCopies(root, history.top);
    rippled = ripple({ before: head, after: depthText, cards, copies: marker ? unreadSince(copies, history.changed?.(against) ?? null) : copies });
    rippled.against = marker ? `the marker (${marker.at.slice(0, 8)}, set ${marker.on})` : 'its last commit';
    // a person whose every copy has been looked at since the marker has nothing left to read
    if (marker) rippled.people = rippled.people.filter((p) => p.files.length);
    if (rippled.people.length || rippled.everywhere.length) {
      warn('ripple', `${rippleSummary(rippled, rippled.against)} The whole list: node tools/plot.mjs ripple`);
      for (const p of rippled.people) warn('ripple', personLines(p, { indent: '      ', shown: 5 }).join('\n'));
    }
  }

  // ------------------------------------------------------------ the reaction pass's reminder (PROTOCOL section 12)
  // The voices stayed as of 17 November through the whole rewrite, because only memory reminded anyone to ask them
  // again. The last pass is older than an episode it covers when DEPTH.md has changed there since the pass was added.
  const pass = lastPass(L.byFile.voices);
  const passAt = pass && depthText ? history.added('ledger/voices.md', pass.id) : null;
  const atPass = passAt ? history.show(passAt, 'DEPTH.md') : null;
  if (atPass !== null) {
    const w = passWarning(pass, changedIn(list(pass.fields.covers), atPass, depthText));
    if (w) warn('reaction-pass', w);
  }

  // ------------------------------------------------------------ where the places stand (C35)
  const places = placesChecks(root, cards);
  for (const e of places.errors) err(e.code, e.msg);
  for (const w of places.warnings) warn(w.code, w.msg);

  // ------------------------------------------------------------ the mechanics cards (SCENE-MECHANICS.md; D139, D145)
  // Each card's numbers against GM Core for the table's size, and what the checklist can see is missing. What waits
  // on another agent (a place, a picture, a statblock) is an open task: a warning here, and no stamp until it is done.
  const cardCtx = cardContextFor(root, sections, cards);
  for (const s of sections) {
    const c = parseCard(s.text);
    if (!c) continue;
    say('carded', `${s.id} has its mechanics card`);
    for (const f of judgeCard(c, cardCtx, s.id)) {
      const msg = `${s.id}: ${f.msg}${f.agent ? ` (ask the ${f.agent})` : ''}`;
      if (f.severity === 'error') err(`card-${f.code}`, msg);
      else warn(f.severity === 'open' ? `open-${f.code}` : `card-${f.code}`, msg);
    }
  }
  for (const e of cardCtx.gallery.filter((x) => x.kind === 'Person')) {
    if (e.card) { if (!cards.some((c) => c.id === e.card)) err('ref', `${e.section}: Person · ${e.name} names the card ${e.card}, which is not in ledger/cards.md`); }
    else if (!cards.some((c) => alternatives(c.fields.names).some((n) => n.toLowerCase() === e.name.toLowerCase()))) {
      warn('gallery-card', `${e.section}: Person · ${e.name} has no card in ledger/cards.md, by its name or a Card line (rule 8)`);
    }
  }

  // ------------------------------------------------------------ who wrote what stays out of DEPTH.md (N054)
  for (const a of attributionBySection(sections)) {
    const kinds = Object.entries(a.kinds).map(([k, n]) => `${k} ${n}`).join(', ');
    (ATTRIBUTION_IS_ERROR ? err : warn)('attribution', `${a.id} ("${a.title}"), from line ${a.line}: ${a.count} mark${a.count > 1 ? 's' : ''} of who wrote what (${kinds}). Fold the reason into the prose (N054)`);
  }
  // The team's own words (an agent by name, a card id) on a page: an error in DEPTH.md; in the Book's pages and the
  // sheets' notes a warning, by owner, since those files are the Book Agent's and the NPC Agent's (D187).
  if (depthText) for (const h of findTeamWords(depthText)) err('attribution', `DEPTH.md:${h.line}: "${h.word}" is the team's word, not the story's (${h.kind}). Say what is meant without it (N054)`);
  for (const t of teamWordsOnPages(history.top)) warn('team-words', `${t.owner}: ${t.where}: "${t.words.join('", "')}"`);

  // ------------------------------------------------------------ "never lies" as a trait (C103): a warning to read, never a rule
  // Ingram approved turning it from an error into a warning on 25 November: a check can catch a phrase, never tell an honest
  // person from a robot, so a hit is read against the person's story, and the plot says plainly what is meant (rule 17).
  for (const f of ['DEPTH.md', 'ledger/voices.md', 'ledger/cards.md']) {
    if (!exists(root, f)) continue;
    for (const h of findHonesty(read(root, f))) {
      warn('honesty', `${f}:${h.line}: "${h.text}". Read it against the person's story, and say plainly what is meant (HOUSE-STYLE rule 17)`);
    }
  }

  // ------------------------------------------------------------ the forms renamed by D183 (change 4)
  // Three forms asked for an absolute about a person, and got one. "Cannot happen" is now an optional Kept back; a
  // voice's never: is now an optional would-rather-not:, a habit and not a law; the gallery's Never is Keeps to
  // himself, or herself. The old names are refused where they come back, so that a writer working from an old note
  // writes the new form instead.
  if (exists(root, 'DEPTH.md')) {
    for (const o of oldFormLines(read(root, 'DEPTH.md'))) err('renamed', `DEPTH.md:${o.line}: "Cannot happen" is now Kept back, and optional: a secret this scene must not let out, or a road the story truly closes, with its reason (D183). A sentence about the old form goes too`);
    const dl = read(root, 'DEPTH.md').replace(/\r\n/g, '\n').split('\n');
    dl.forEach((l, i) => {
      if (!/^\s*- \*\*Knows\.\*\*/.test(l)) return;
      let item = l;
      for (let j = i + 1; j < dl.length && dl[j].trim() && !/^\s*- /.test(dl[j]); j += 1) item += ` ${dl[j].trim()}`;
      if (/\bNever\b[,:]/.test(item)) err('renamed', `DEPTH.md:${i + 1}: a Knows that says Never is now Keeps to himself, or herself, as the person is (D183)`);
    });
  }
  for (const v of (L.byFile.voices || []).filter((r) => r.id.startsWith('V-') && r.fields.never)) {
    err('renamed', `${v.id}: never: is now would-rather-not:, a habit and not a law, and optional (D183) (${v.file}:${v.line})`);
  }

  // ------------------------------------------------------------ files that are named must exist
  for (const f of scanned) {
    const text = read(root, f);
    for (const m of text.matchAll(/`([\w./-]+\.(?:md|mjs|json))`/g)) {
      if (!exists(root, m[1])) err('path', `${f}:${lineOf(text, m.index)} names \`${m[1]}\`, which does not exist`);
    }
  }

  return { errors, warnings, info, L, sections, rippled, ledgerYears };
}
