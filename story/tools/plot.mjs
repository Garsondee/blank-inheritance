#!/usr/bin/env node
// The one command for the Plot 2.0 folder.
//
//   node tools/plot.mjs check                         every check; exits 1 if any error
//   node tools/plot.mjs build                         writes ledger/STATE.md
//   node tools/plot.mjs brief <name or id> ...        everything the ledger holds about those things
//   node tools/plot.mjs notes harvest                 numbers any new IB note in DEPTH.md or the house style, and every new mark made in the reader
//   node tools/plot.mjs marks [--all]                 her marks from the reader, with the words around each, and how far she has read
//   node tools/plot.mjs notes close N050 --did "..."  closes a note, and takes it out of the view
//   node tools/plot.mjs notes list                    notes that are still open
//   node tools/plot.mjs lock --because "C7: why"      accepts the decisions as they now stand
//   node tools/plot.mjs validate <section> --note N   records that she has validated a section of DEPTH.md
//   node tools/plot.mjs ripple [--since <commit>]     the copies naming who is in what changed in DEPTH.md (D183)
//   node tools/plot.mjs ripple --mark                 the Boss, once the copies are routed: the arrow's marker moves to HEAD
//   node tools/plot.mjs warnings                      which kinds of warning have fallen across commits, and which never have
//   node tools/plot.mjs plant [--seed n] [--to dir]   a scratch copy with 3 to 5 known faults, and a key; --score <dir> <findings>
//   node tools/plot.mjs watch [--seed n] [--to dir]   ten facts and their copies, planted faults among them, for a cheap model
//   node tools/plot.mjs profiles                      writes each profile's built blocks in DEPTH.md fresh from the ledger (D188)
//   node tools/plot.mjs selftest                      proves that the checks catch what they should
//   node tools/plot.mjs places [show|look|set|valid]  where each place stands on the map, checked one by one (C35)
//   node tools/plot.mjs card <section>                a scene's mechanics card: its numbers for six, and what is missing (D145)
//   node tools/plot.mjs level <n|all>                 what a level holds, counted against the checklist; warns, never fails

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ROOT, read, write, exists, hash, list, alternatives, loadLedger, recordHash, decisionHash, depthSections, findNotes,
  LEDGER, NOTED, closeRecordBlock,
} from './lib.mjs';
import { runChecks, cardNameTests, norm, noteKey, cardContextFor } from './checks.mjs';
import { gitHistory, rippleSince, rippleSummary, personLines, SHOWN, readMarker, writeMarker, MARKER } from './ripple.mjs';
import { parseCard, judgeCard, stillMissing, countLevels, readShape } from './card.mjs';
import { buildOverview, whereIs } from './overview.mjs';
import { foundIn, piecesOf, skeleton, norm as quoteNorm } from './quotes.mjs';
import { harvestMarks, answerMark, describeMarks, readingSummary } from './reader/ledger.mjs';
import { cmdPlaces } from './places.mjs';
import { sitingChecks } from './places-check.mjs';
import { recordCounts, describeCounts, plant, score, watchPacket, recordWatch, watchLines, WATCH } from './watch.mjs';
import { refreshProfiles, OPEN, CLOSE } from './profiles.mjs';

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : null; };
const today = () => new Date().toISOString().slice(0, 10);

// What a pass of the check proves, said with it: "PASSED" had been read as "good" (D183).
const PROVES = 'form only: dates, names, references, locks and seals agree; it does not read the story';

function printResult(r) {
  const group = (items) => {
    const by = new Map();
    for (const it of items) by.set(it.code, [...(by.get(it.code) || []), it.msg]);
    return by;
  };
  for (const [code, msgs] of group(r.errors)) { console.log(`\nERROR · ${code} (${msgs.length})`); msgs.slice(0, 25).forEach((m) => console.log(`  ${m}`)); if (msgs.length > 25) console.log(`  ... and ${msgs.length - 25} more`); }
  for (const [code, msgs] of group(r.warnings)) { console.log(`\nwarning · ${code} (${msgs.length})`); msgs.slice(0, 12).forEach((m) => console.log(`  ${m}`)); if (msgs.length > 12) console.log(`  ... and ${msgs.length - 12} more`); }
  const infos = group(r.info);
  if (infos.size) console.log(`\nnoted: ${[...infos].map(([c, m]) => `${c} ${m.length}`).join(' · ')}`);
  console.log(`\n${r.errors.length ? 'FAILED' : `PASSED (${PROVES})`}: ${r.errors.length} errors, ${r.warnings.length} warnings`);
}

function buildState(root, r) {
  const { L, sections } = r;
  const lock = exists(root, 'ledger/lock.json') ? JSON.parse(read(root, 'ledger/lock.json')) : { decisions: {}, validated: {} };
  const count = (code, arr) => arr.filter((x) => x.code === code).length;
  const lines = ['# State', '', `*Plot 2.0 · where the rewrite stands · written by the tools on ${today()}. Do not edit it by hand.*`, ''];
  lines.push('## The check', '', `**${r.errors.length ? 'FAILING' : 'Passing'}** (${PROVES}): ${r.errors.length} errors, ${r.warnings.length} warnings.`, '');
  if (r.errors.length) lines.push(...r.errors.slice(0, 40).map((e) => `- ${e.code}: ${e.msg}`), '');
  lines.push('## What there is', '');
  lines.push(`- \`DEPTH.md\`: ${read(root, 'DEPTH.md').split(/\s+/).length.toLocaleString('en-GB')} words, ${sections.length} sections.`);
  lines.push(`- The ledger: ${L.byFile.spine.length} dated events, ${L.byFile.secrets.length} secrets, ${L.byFile.cards.length} cards, ${L.byFile.plan.length - 1} sections of story, ${(L.byFile.voices || []).filter((v) => v.id.startsWith('V-')).length} voices.`);
  const ds = L.byFile.decisions;
  lines.push(`- Your decisions: ${ds.filter((d) => d.id.startsWith('D')).length} locked. Open questions: ${ds.filter((d) => d.id.startsWith('Q') && d.fields.status === 'open').length}.`);
  const ns = L.byFile.notes;
  lines.push(`- Your notes: ${ns.length} logged, ${ns.filter((n) => n.fields.status === 'open' || n.fields.status === 'question').length} open.`, '');
  lines.push('## Your reading', '', ...readingSummary(root), '');
  const validated = Object.keys(lock.validated || {});
  lines.push('## What you have validated', '', validated.length ? validated.map((id) => `- ${id} (${lock.validated[id].note}, ${lock.validated[id].on})`).join('\n')
    : 'Nothing yet. Every section of `DEPTH.md` is a draft until you say otherwise. Say "validated" for a section, and its words are locked.', '');
  const against = r.rippled?.against || (readMarker(root) ? 'the marker' : 'its last commit');
  lines.push('## Copies to look at', '', `The people and things named where \`DEPTH.md\` has changed since ${against}, and the copies that name them, not yet edited since (D183, D187; \`node tools/plot.mjs ripple\` lists every file).`, '');
  const people = r.rippled?.people || [];
  lines.push(people.length ? people.map((p) => `- ${p.card.title}: ${p.files.slice(0, SHOWN).map((f) => f.rel).join(', ')}${p.files.length > SHOWN ? ` and ${p.files.length - SHOWN} more` : ''}`).join('\n')
    : `None: \`DEPTH.md\` has no change since ${against} that names anybody, or every copy has been looked at.`, '');
  lines.push('## The watch', '', 'After each episode, ten facts and every copy of them are checked on a cheap model, with planted faults among them, so that the count of drifts can be seen to fall (D187).', '', ...watchLines(root), '');
  const outside = r.warnings.filter((w) => w.code === 'not-in-story' || w.code === 'untold');
  lines.push('## In the ledger, and not in the story', '', 'Facts the ledger holds that `DEPTH.md` does not tell. Each is to be told in the story or dropped. Nothing here is trusted until then.', '');
  lines.push(outside.length ? outside.map((w) => `- ${w.msg}`).join('\n') : 'None.', '');
  const pending = r.warnings.filter((w) => w.code === 'pending');
  lines.push('## Decided, and not yet in the story', '', 'Decisions of hers that `DEPTH.md` does not carry yet.', '', pending.length ? pending.map((w) => `- ${w.msg}`).join('\n') : 'None.', '');
  const imports = [...L.all.values()].filter((x) => x.fields.origin);
  lines.push('## Brought in from older material', '', 'Records marked with an `origin`: taken from the old plot or the archive. They are suspect until you have seen them.', '');
  lines.push(imports.length ? imports.map((x) => `- ${x.id} · ${x.title} (from ${x.fields.origin})`).join('\n') : 'None.', '');
  const unused = r.info.filter((i) => i.code === 'unused-name');
  if (unused.length) lines.push('## Cards the story never names', '', unused.map((i) => `- ${i.msg}`).join('\n'), '');
  lines.push(`*Other warnings: ${['reveal-order', 'note-left-in', 'reaction-pass'].map((c) => `${c} ${count(c, r.warnings)}`).join(' · ')}.*`, '');
  return lines.join('\n');
}

/** The check, with each 2.0 scene's siting judged against ledger/places.md (places-check.mjs; the Map Agent, 2026-11-26). */
function check(root) {
  const r = runChecks(root);
  const s = sitingChecks(root);
  r.errors.push(...s.errors);
  r.warnings.push(...s.warnings);
  return r;
}

function cmdBuild(root) {
  const r = check(root);
  write(root, 'ledger/STATE.md', buildState(root, r));
  console.log('written  ledger/STATE.md');
  return r;
}

function cmdLock(root) {
  const why = flag('because');
  if (!why || !/\b(C\d+|N\d{3})\b/.test(why)) { console.log('A lock needs a reason that names one of her notes: --because "C7: what she decided"'); process.exit(1); }
  const L = loadLedger(root);
  const lock = exists(root, 'ledger/lock.json') ? JSON.parse(read(root, 'ledger/lock.json')) : { decisions: {}, validated: {} };
  const now = Object.fromEntries(L.byFile.decisions.filter((d) => d.id.startsWith('D')).map((d) => [d.id, decisionHash(d)]));
  const added = Object.keys(now).filter((id) => !(id in lock.decisions));
  const changed = Object.keys(now).filter((id) => id in lock.decisions && lock.decisions[id] !== now[id]);
  const removed = Object.keys(lock.decisions).filter((id) => !(id in now));
  lock.decisions = now;
  write(root, 'ledger/lock.json', `${JSON.stringify(lock, null, 2)}\n`);
  const log = exists(root, 'ledger/changes.md') ? read(root, 'ledger/changes.md') : '# Changes to what is locked\n\n*Every time a decision of hers is added, changed or removed, with the note that allowed it. Written by the tools.*\n';
  write(root, 'ledger/changes.md', `${log.trimEnd()}\n\n- ${today()} · ${why} · added ${added.join(', ') || 'none'} · changed ${changed.join(', ') || 'none'} · removed ${removed.join(', ') || 'none'}\n`);
  console.log(`locked ${Object.keys(now).length} decisions: ${added.length} added, ${changed.length} changed, ${removed.length} removed`);
}

function cmdValidate(root) {
  const note = flag('note');
  const ids = args.slice(1).filter((a) => !a.startsWith('--') && a !== note);
  if (!note || !ids.length) { console.log('usage: validate <section id> ... --note <note id>'); process.exit(1); }
  const secs = new Map(depthSections(read(root, 'DEPTH.md')).map((s) => [s.id, s]));
  const lock = JSON.parse(read(root, 'ledger/lock.json'));
  lock.validated = lock.validated || {};
  for (const id of ids) {
    if (!secs.has(id)) { console.log(`no such section: ${id}`); process.exit(1); }
    // D145: a scene with a mechanics card is stamped ready to play only when it is complete: nothing to finish, and
    // nothing waiting on another agent (its place, its picture, a statblock).
    const card = parseCard(secs.get(id).text);
    if (card) {
      const ctx = cardContextFor(root, [...secs.values()], loadLedger(root).byFile.cards);
      const blocking = judgeCard(card, ctx, id).filter((f) => f.severity !== 'warning');
      if (blocking.length) {
        console.log(`${id} is not complete, so it is not stamped ready to play (D145):`);
        for (const f of blocking) console.log(`  ${f.severity === 'open' ? 'open' : 'to finish'} · ${f.msg}${f.agent ? ` (the ${f.agent})` : ''}`);
        process.exit(1);
      }
    }
    lock.validated[id] = { text: hash(norm(secs.get(id).text)), note, on: today() };
  }
  write(root, 'ledger/lock.json', `${JSON.stringify(lock, null, 2)}\n`);
  console.log(`validated: ${ids.join(', ')}`);
}

/** One scene: where it stands, its picture, and its mechanics card with its numbers and what is missing (D145). */
function cmdCard(root) {
  const id = args[1];
  if (!id) { console.log('usage: card <section id>'); process.exit(1); }
  const sections = depthSections(read(root, 'DEPTH.md'));
  const s = sections.find((x) => x.id === id);
  if (!s) { console.log(`no such section: ${id}`); process.exit(1); }
  const ctx = cardContextFor(root, sections, loadLedger(root).byFile.cards);
  console.log(`${s.id} · ${s.title}\n`);
  const places = ctx.places.get(s.id) || [];
  console.log(`where:   ${places.length ? places.map((p) => `${p.id} (${p.status})`).join(', ') : 'no place in ledger/places.md names it (the Map Agent)'}`);
  const pics = (ctx.pictures.get(s.id) || []).filter((a) => !a.dropped);
  console.log(`picture: ${pics.length ? pics.map((a) => `${a.file} (${(a.status || 'no status').slice(0, 60)})`).join(', ') : 'none in ART.md (the Midjourney Agent)'}`);
  const c = parseCard(s.text);
  if (!c) { console.log('\nNo mechanics card yet.'); return; }
  console.log(`\nThe mechanics: ${c.kind} · level ${c.level} · ${c.players} players · ${c.system}`);
  for (const p of c.pieces) {
    let n = '';
    if (p.kind === 'Check' && p.check) n = ` · DC ${p.check.dc}${p.check.word ? `, ${p.check.word} at level ${p.check.level}` : ''}`;
    if (p.kind === 'Fight' && p.threat) n = ` · ${p.threat.xp} XP, ${p.threat.name} for ${p.threat.players}${p.threat.foundry ? ` (Foundry says ${p.threat.foundry})` : ''}`;
    if (p.kind === 'Clue' && p.roads != null) n = ` · ${p.roads} road${p.roads === 1 ? '' : 's'}`;
    console.log(`  ${p.label}${n}`);
  }
  const f = judgeCard(c, ctx, s.id);
  const tag = { error: 'to finish', open: 'open', warning: 'look at' };
  for (const sev of ['error', 'open', 'warning']) for (const x of f.filter((y) => y.severity === sev)) console.log(`  ${tag[sev]} · ${x.msg}${x.agent ? ` (the ${x.agent})` : ''}`);
  console.log(`\n${stillMissing(f) || 'Nothing is missing.'}`);
}

/** What each level of Book One holds, counted (PAIZO-CONTENT-COMPLETE.md, Across a level; bi-a67.68). Warns only. */
function cmdLevel(root) {
  const which = args[1] || 'all';
  const sections = depthSections(read(root, 'DEPTH.md'));
  const shape = readShape(sections.find((s) => s.id === 'B1/the-shape')?.text);
  const tag = { ok: 'ok  ', thin: 'thin', over: 'over', read: 'read' };
  for (const l of countLevels(sections, { shape })) {
    if (which !== 'all' && String(l.level) !== which) continue;
    console.log(`Level ${l.level} · ${l.scenes} sections, ${l.carded} with a card · ${l.evenings ?? '?'} evenings, so a share of ${l.scale} of a full level`);
    if (l.uncarded.length) console.log(`  not counted yet (no card): ${l.uncarded.join(', ')}`);
    for (const m of l.mismatched) console.log(`  look at · ${m}`);
    for (const m of l.measures) {
      const want = m.want ? ` (wanted ${m.want[0]}${m.want[1] == null ? ' or more' : m.want[1] === m.want[0] ? '' : ` to ${m.want[1]}`})` : '';
      console.log(`  ${tag[m.status]} · ${m.label}: ${m.count}${want}${m.kingmaker ? ` · Kingmaker: ${m.kingmaker}` : ''}`);
      for (const d of m.detail) console.log(`         ${d}`);
    }
    console.log('');
  }
  console.log('A count finds what is thin; only reading finds what does not follow (D78).');
}

/**
 * The arrow (D183): the people and things named where DEPTH.md has changed since a commit (HEAD by default), and the
 * copies that name them, one line per file. `--since <commit>` takes in a whole edition or a sweep; `--all` lists every
 * file, where a person's list otherwise stops at SHOWN. It warns, and never fails.
 */
function cmdRipple(root) {
  const history = gitHistory(root);
  if (args.includes('--mark')) {
    // the Boss, once the copies have been routed: the marker moves to the last commit (practice 1, D187)
    const c = history.commit('HEAD');
    if (!c) { console.log('git has no commit here, so there is nothing to mark.'); process.exit(1); }
    const was = readMarker(root);
    writeMarker(root, c, today());
    console.log(`The arrow's marker is now ${c.sha.slice(0, 8)} ("${c.subject}"), set ${today()}${was ? `; it was ${was.at.slice(0, 8)}, set ${was.on}` : ''}. It is kept in ${MARKER}, one line.`);
    console.log('The check now lists the copies of what changes in DEPTH.md after this commit, until the marker moves again.');
    return;
  }
  const marker = readMarker(root);
  const since = flag('since') || (marker ? marker.at : 'HEAD');
  const all = args.includes('--all');
  const onMarker = !flag('since') && marker;
  const r = rippleSince(root, since, loadLedger(root).byFile.cards, history, { unreadOnly: Boolean(onMarker) });
  if (!r) { console.log(`git has no DEPTH.md at "${since}".`); process.exit(1); }
  console.log(rippleSummary(r, onMarker ? `the marker (${marker.at.slice(0, 8)}, set ${marker.on}); copies edited since then are left out` : since === 'HEAD' ? 'its last commit' : since));
  for (const p of r.people) console.log(`\n${personLines(p, { all }).join('\n')}`);
  if (!all && r.people.some((p) => p.files.length > SHOWN)) console.log(`\nA person's list stops at ${SHOWN} files; --all lists every one.`);
}

function cmdNotes(root) {
  const sub = args[1];
  const L = loadLedger(root);
  const notes = L.byFile.notes;
  if (sub === 'list') {
    const open = notes.filter((n) => n.fields.status === 'open' || n.fields.status === 'question');
    console.log(open.length ? open.map((n) => `${n.id} · ${n.title}\n  ${n.quote.join(' ').slice(0, 200)}`).join('\n') : 'no open notes');
    return;
  }
  if (sub === 'harvest') {
    const logged = new Set(notes.filter((n) => n.quote.length).map((n) => noteKey(n.quote.join('\n'))));
    let next = Math.max(0, ...notes.map((n) => (/^N(\d{3})$/.exec(n.id) ? Number(n.id.slice(1)) : 0))) + 1;
    let text = read(root, 'ledger/notes.md').trimEnd();
    let found = 0;
    for (const f of NOTED) {
      if (!exists(root, f)) continue;
      const src = read(root, f);
      const fresh = findNotes(src).filter((n) => !logged.has(noteKey(n.raw)));
      if (!fresh.length) continue;
      write(root, `archive/notes/${f.replace('.md', '')}.${today()}.with-your-notes.md`, src);
      for (const n of fresh) {
        const id = `N${String(next).padStart(3, '0')}`;
        next += 1;
        found += 1;
        logged.add(noteKey(n.raw));
        const quote = n.raw.split('\n').map((l) => `> ${l.replace(/^\s*>\s?/, '')}`).join('\n');
        text += `\n\n## ${id} · ${n.heading}\nwhen: ${today()}\nwhere: ${f} · ${n.heading} · after "…${n.before}"\n${quote}\ndid:\nstatus: open`;
        console.log(`${id} · ${f} · ${n.heading}`);
      }
    }
    if (found) write(root, 'ledger/notes.md', `${text}\n`);
    console.log(found ? `${found} new notes numbered. A copy of each annotated file is in archive/notes/.` : 'no new notes');
    const marks = harvestMarks(root, { next, today: today() });
    for (const line of marks.lines) console.log(line);
    console.log(marks.added || marks.changed ? `${marks.added} new marks from the reader numbered, ${marks.changed} changed. \`node tools/plot.mjs marks\` shows them in context.` : 'no new marks from the reader');
    return;
  }
  if (sub === 'close') {
    const id = args[2];
    const did = flag('did');
    const status = flag('status') || 'done';
    const n = notes.find((x) => x.id === id);
    if (!n || !did) { console.log('usage: notes close N050 --did "what changed, and where" [--status done|overruled|declined|question]'); process.exit(1); }
    let text = read(root, 'ledger/notes.md');
    const at = text.indexOf(`## ${id} · `);
    const end = text.indexOf('\n## ', at + 1);
    let block = text.slice(at, end < 0 ? text.length : end);
    block = closeRecordBlock(block, did, status);
    write(root, 'ledger/notes.md', text.slice(0, at) + block + (end < 0 ? '' : text.slice(end)));
    for (const f of NOTED) {
      if (!exists(root, f)) continue;
      const lines = read(root, f).split('\n');
      const hit = findNotes(lines.join('\n')).find((x) => noteKey(x.raw) === noteKey(n.quote.join('\n')));
      if (!hit) continue;
      const cut = hit.to + 1 < lines.length && lines[hit.to + 1].trim() === '' ? hit.to + 1 : hit.to;
      lines.splice(hit.from, cut - hit.from + 1);
      write(root, f, lines.join('\n'));
      console.log(`${id} taken out of ${f}`);
    }
    if (n.fields.mark) { answerMark(root, n.fields.mark.split(' ')[0], { status, did }); console.log(`${id} answered in the reader: she sees "${did}"`); }
    console.log(`${id} closed as ${status}`);
    return;
  }
  console.log('usage: notes harvest | list | close <id> --did "..."');
}

function cmdBrief(root) {
  const terms = args.slice(1);
  if (!terms.length) { console.log('usage: brief <name or id> ...'); process.exit(1); }
  const L = loadLedger(root);
  const sections = depthSections(read(root, 'DEPTH.md'));
  const secMap = new Map(sections.map((s) => [s.id, s]));
  const cards = [];
  const direct = new Set();
  for (const t of terms) {
    if (L.all.has(t)) { direct.add(t); if (L.all.get(t).file === 'ledger/cards.md') cards.push(L.all.get(t)); continue; }
    const hit = L.byFile.cards.filter((c) => alternatives(c.fields.names).some((n) => n.toLowerCase() === t.toLowerCase()) || c.title.toLowerCase().includes(t.toLowerCase()));
    if (hit.length) hit.forEach((c) => { cards.push(c); direct.add(c.id); }); else console.log(`(nothing in the ledger is called "${t}")`);
  }
  const tests = cardNameTests(cards);
  const mentions = (text) => tests.some(([re]) => re.test(text)) || [...direct].some((id) => new RegExp(`(?<![\\w-])${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`).test(text));
  const flat = (r) => `${r.title}\n${Object.values(r.fields).join('\n')}\n${r.quote.join('\n')}`;
  const show = (r, keys) => console.log(`\n## ${r.id} · ${r.title}\n${keys.filter((k) => r.fields[k]).map((k) => `${k}: ${r.fields[k]}`).join('\n')}`);
  console.log(`# Brief: ${terms.join(', ')}\n\nRead HOW-WE-WRITE.md first (C122); HOUSE-STYLE.md and ledger/PROTOCOL.md when the task needs them. Everything below is from the ledger. Anything you use that is not here is new, and is marked ◇.`);
  // The life first (practice 4, D187): who each is, in their card's line, and then the events in order, at the top,
  // where a reader reads best. Printed fresh each time from the ledger, so it cannot drift.
  console.log('\n# Who');
  [...direct].map((id) => L.all.get(id)).filter(Boolean).forEach((r) => console.log(`- ${r.id} · ${r.title}${r.fields.is ? `: ${r.fields.is}` : ''}`));
  console.log('\n# Events, in order');
  const events = L.byFile.spine.filter((e) => mentions(flat(e)));
  console.log(events.map((e) => `- ${e.id} · ${(e.fields.when.split(' | ')[1] || '').trim()} · ${e.fields.what}`).join('\n') || '- none in the spine');
  console.log('\n# Cards');
  [...direct].map((id) => L.all.get(id)).filter(Boolean).forEach((r) => show(r, Object.keys(r.fields)));
  console.log('\n# Decisions of hers that touch them');
  L.byFile.decisions.filter((d) => mentions(flat(d))).forEach((d) => show(d, ['says', 'asks', 'options', 'recommend', 'status']));
  console.log('\n# Secrets');
  L.byFile.secrets.filter((s) => mentions(flat(s))).forEach((s) => console.log(`\n## ${s.id} · ${s.title}\ntruth: ${s.fields.truth}\nholders: ${s.fields.holders}\nplayers learn: ${whereIs(s.fields.table, secMap)} · the six learn: ${whereIs(s.fields.six, secMap)}`));
  console.log('\n# Voices: what each of these wants, would rather not do, and does next; and what the six can see, change and sway');
  (L.byFile.voices || []).filter((v) => v.id.startsWith('V-') && mentions(flat(v))).forEach((v) => show(v, ['speaks', 'wants', 'fears', 'would-rather-not', 'knows', 'next', 'see', 'change', 'sway', 'at', 'as-of']));
  console.log('\n# Sections of DEPTH.md that name them (read these before writing)');
  console.log(sections.filter((s) => mentions(s.text)).map((s) => `- ${s.id} · ${s.title} (line ${s.line})`).join('\n') || '- none');
  console.log('\n# Her last notes that name them');
  L.byFile.notes.filter((n) => mentions(flat(n))).slice(-6).forEach((n) => console.log(`- ${n.id}: ${n.quote.join(' ').slice(0, 260) || n.fields.summary}`));
}

// ---------------------------------------------------------------- self-test: the checks must catch what they claim to
function cmdSelftest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plot-selftest-'));
  const put = (rel, s) => write(dir, rel, s);
  const depth = (extra = '') => `# The long read\n\n# Part Two · The story\n\n## Episode 0 · Induction\n\nIt is 4921.\n\n# Book One · Test\n\n## Chapter 1\n\nA bell called Old Salt rings.${extra}\n\n**The six reach level 2.**\n`;
  const base = () => {
    fs.rmSync(path.join(dir, 'HOUSE-STYLE.md'), { force: true });
    fs.rmSync(path.join(dir, 'ledger/places.md'), { force: true });
    put('DEPTH.md', depth());
    put('ledger/spine.md', '# S\n\n## E-a · First\nwhen: 4920 | 4920\nwhat: A thing happens in 4920.\ntold: E0\n\n## E-b · Second\nwhen: 4921 | 4921\nwhat: The story begins.\ntold: E0\n');
    put('ledger/secrets.md', '# S\n\n## S-a · A secret\ntruth: It is so.\ncover: It is not.\nholders: nobody\ntable: E0\nsix: B1.C1\nworld: never\nroads: E0\nrests: E-a\n');
    put('ledger/decisions.md', '# D\n\n## D01 · A decision\nsays: It is decided.\nfrom: C1\nin: E-a\nstatus: fixed\n');
    put('ledger/notes.md', '# N\n\n## C1 · A message\nwhen: today\nwhere: the conversation\nsummary: She said so.\nstatus: done\n');
    put('ledger/cards.md', '# C\n\n## old-salt · Old Salt\nkind: thing\nnames: Old Salt\nis: A bell.\nnot: the Tide\n\n## anna · Anna\nkind: person\nnames: Anna\nborn: 4900\nages: 21@4921\nis: A person.\n');
    put('ledger/plan.md', '# P\n\n## story · Test\npremise: A.\nidea: B.\ntheme: C.\n\n## E0 · Episode 0 · Induction\nkind: episode\n\n## B1 · Book One · Test\nkind: book\nquestion: Q?\nanswer: A.\nlevels: 1 to 2\nsummary: S.\n\n## B1.C1 · Chapter 1\nkind: chapter\nlevel-after: 2\n');
    put('ledger/corrections.md', '# X\n\n## X-a · A correction\nbad: taken minutes\nwhy: C1\n');
    put('ledger/voices.md', '# V\n\n## R1 · After a test\nwhen: today\ncovers: E0\nfound: Things.\n\n## V-a · A force\nspeaks: Anna\nwants: W.\nwould-rather-not: N.\nknows: K.\nnext: X.\nsee: S.\nchange: C.\nsway: Y.\nat: E0\nas-of: R1\n');
    const L = loadLedger(dir);
    put('ledger/lock.json', JSON.stringify({ decisions: { D01: decisionHash(L.all.get('D01')) }, validated: {} }));
  };
  const codes = () => new Set(runChecks(dir).errors.map((e) => e.code));
  const results = [];
  const expect = (name, breakIt, code) => {
    base();
    breakIt();
    const got = codes();
    results.push([name, code === null ? got.size === 0 : got.has(code), code === null ? [...got].join(',') : '']);
  };
  expect('a clean folder passes, apart from the level it cannot reach', () => {}, 'level');
  expect('a wrong name that comes back', () => put('DEPTH.md', depth(' Some call it the Tide.')), 'banned');
  expect('a corrected phrase split across two lines', () => put('DEPTH.md', depth(' They were taken\nminutes before.')), 'banned');
  expect('a year the ledger does not have', () => put('DEPTH.md', depth(' In 4885 something else happened.')), 'year');
  expect('an early year the ledger does not have', () => put('DEPTH.md', depth(' In the year 62 they arrived.')), 'year');
  expect('an age that does not add up', () => put('ledger/cards.md', read(dir, 'ledger/cards.md').replace('21@4921', '25@4921')), 'age');
  expect('a decision of hers changed without a note', () => put('ledger/decisions.md', read(dir, 'ledger/decisions.md').replace('It is decided.', 'It is decided otherwise.')), 'lock');
  expect('a decision of hers deleted', () => put('ledger/decisions.md', '# D\n'), 'lock');
  expect('a heading in the story that the plan does not have', () => put('DEPTH.md', `${depth()}\n## Chapter 2 · New\n\nText.\n`), 'plan-depth');
  expect('a note of hers left unnumbered', () => put('DEPTH.md', depth('\n\n**IB: I do not like this.**')), 'note-unlogged');
  expect('a note of hers left unnumbered in the house style', () => put('HOUSE-STYLE.md', '# House style\n\n**IB: Not quite.**\n'), 'note-unlogged');
  expect('a secret that points at a scene that does not exist', () => put('ledger/secrets.md', read(dir, 'ledger/secrets.md').replace('roads: E0', 'roads: B9.C99')), 'ref');
  expect('events out of order', () => put('ledger/spine.md', read(dir, 'ledger/spine.md').replace('when: 4921 | 4921', 'when: 4000 | 4000')), 'order');
  expect('a voice with the old never: field, now would-rather-not: (D183)', () => put('ledger/voices.md', read(dir, 'ledger/voices.md').replace('would-rather-not: N.\n', 'never: N.\n')), 'renamed');
  expect('a scene card with the old Cannot happen, now Kept back (D183)', () => put('DEPTH.md', depth('\n\n- **Cannot happen.** Nothing is ever said.')), 'renamed');
  expect('a voice worked out by a pass that does not exist', () => put('ledger/voices.md', read(dir, 'ledger/voices.md').replace('as-of: R1', 'as-of: R9')), 'ref');
  expect('a move that the six can see nothing of', () => put('ledger/voices.md', read(dir, 'ledger/voices.md').replace('see: S.', 'see: No. It happens far away.')), 'shut');
  expect('a window in a scene that does not exist', () => put('ledger/voices.md', read(dir, 'ledger/voices.md').replace('at: E0', 'at: B9.C99')), 'ref');
  const profile = (marker, life = '') => `\n\n${marker}\n\n${OPEN('names')}\n${CLOSE}\n\n${OPEN('life')}\n${life}${CLOSE}\n\n${OPEN('kept')}\n${CLOSE}\n\n${OPEN('told')}\n${CLOSE}`;
  expect('a profile whose built blocks no longer match the ledger (D188)', () => put('DEPTH.md', depth(profile('<!-- profile anna · she -->', '- **4900** · Something the spine never said.\n\n'))), 'profile-stale');
  expect('a profile of somebody the cards do not have (D188)', () => put('DEPTH.md', depth(profile('<!-- profile nobody · he -->'))), 'profile');
  expect('a place on a building the map does not have', () => put('ledger/places.md', '# Places\n\n## at-x · X\nmeant: A place.\nstands: building 0000000000000000\nstatus: to check\n'), 'place-stands');
  expect('a place called valid with nothing said of what was checked', () => put('ledger/places.md', '# Places\n\n## at-x · X\nmeant: A place.\nstands: off the map\nstatus: valid\n'), 'place-checked');
  const card = (piece) => `\n\n**The mechanics.** A talk · level 1 · six players\n\n${piece}`;
  expect('a mechanics card whose DC is not GM Core\'s', () => put('DEPTH.md', depth(card('- **Check · The bell.** Athletics, hard (18) · anyone · in the open\n  - **Critical success, success, failure and critical failure.** As it says.'))), 'card-dc');
  expect('a mechanics card that names somebody the gallery does not have', () => put('DEPTH.md', depth(card('- **Person · Anna.** She wants the bell back.'))), 'card-gallery');
  expect('a validated section whose words changed', () => {
    const lock = JSON.parse(read(dir, 'ledger/lock.json'));
    lock.validated = { E0: { text: 'not-the-hash', note: 'C1', on: 'today' } };
    put('ledger/lock.json', JSON.stringify(lock));
  }, 'validated');
  fs.rmSync(dir, { recursive: true, force: true });

  // the quotation check (tools/quotes.mjs): her spelling may be tidied (D94); her words may not be changed
  const said = 'We have an awfully but time jump in this part of the summary. Could Evangeline setup the players to do something? Nobody in that dark dares strike a blow.';
  const hers = { name: 'test', text: quoteNorm(said), skel: skeleton(said) };
  results.push(['a quotation with her spelling tidied', foundIn(hers, piecesOf('We have an awfully big time jump in this part of the summary')) === 2, '', 'allows']);
  results.push(['a quotation with only a space moved', foundIn(hers, piecesOf('Could Evangeline set up the players to do something')) === 0, '', 'allows']);
  results.push(['a quotation with words dropped', foundIn(hers, piecesOf('Nobody dares strike a blow')) === null, '']);
  results.push(['a quotation with a word changed', foundIn(hers, piecesOf('Nobody in that room dares strike a blow')) === null, '']);

  let ok = true;
  for (const [name, pass, , verb] of results) { console.log(`${pass ? 'ok  ' : 'FAIL'}  ${verb || 'catches'}: ${name}`); if (!pass) ok = false; }
  console.log(ok ? `\nself-test passed: ${results.length} of ${results.length}` : '\nSELF-TEST FAILED');
  if (!ok) process.exit(1);
}

// ---------------------------------------------------------------- the standing watch (D187; tools/watch.mjs)

/** Each run of the check records its warnings by kind, against the commit (practice 2). Quiet unless it cannot. */
function recordRun(root, r) {
  const c = gitHistory(root).commit('HEAD');
  if (c) recordCounts(root, c.sha, r.warnings, today());
}

function scratch(kind, seed) {
  return flag('to') || path.join(os.tmpdir(), `plot-${kind}-${today()}-${seed}`);
}

function cmdPlant(root) {
  if (args.includes('--score')) return cmdScore();
  const seed = Number(flag('seed')) || Math.floor(Math.random() * 100000);
  const dest = scratch('plant', seed);
  const key = plant(root, dest, { seed, count: Number(flag('count')) || undefined, repo: gitHistory(root).top });
  console.log(`Planted ${key.faults.length} faults (seed ${seed}) in a copy of DEPTH.md and the ledger:\n  ${path.join(dest, 'tree')}`);
  console.log(`The key is beside it, not in it: ${path.join(dest, 'key.json')}. Hand the sweep the tree only.`);
  console.log(`Then: node tools/plot.mjs plant --score ${dest} <findings file>, one finding to a line.`);
}

function cmdScore() {
  const i = args.indexOf('--score');
  const dest = args[i + 1];
  const findings = args[i + 2];
  if (!dest || !findings || !fs.existsSync(path.join(dest, 'key.json')) || !fs.existsSync(findings)) {
    console.log('usage: --score <the planting\'s folder> <findings file>'); process.exit(1);
  }
  const key = JSON.parse(fs.readFileSync(path.join(dest, 'key.json'), 'utf8'));
  const s = score(key, fs.readFileSync(findings, 'utf8'));
  fs.writeFileSync(path.join(dest, 'score.json'), `${JSON.stringify(s, null, 1)}\n`);
  console.log(`The sweep caught ${s.caught} of ${s.planted} planted faults.`);
  for (const f of s.faults) console.log(`  ${f.caught ? 'caught' : 'MISSED'}  ${f.what} (${f.file}:${f.line})`);
  console.log(s.others.length ? `\n${s.others.length} other finding${s.others.length === 1 ? '' : 's'}, matching no planted fault: each may be a real drift, to be read by hand:\n${s.others.map((o) => `  ${o}`).join('\n')}` : '\nNo other findings.');
}

function cmdWatch(root) {
  if (args.includes('--score')) return cmdScore();
  if (args.includes('--record')) {
    const dest = args[args.indexOf('--record') + 1];
    const drifts = Number(flag('drifts'));
    const sf = dest ? path.join(dest, 'score.json') : '';
    if (!sf || !fs.existsSync(sf) || !Number.isInteger(drifts)) { console.log('usage: watch --record <the watch\'s folder> --drifts <real drifts found, after reading>'); process.exit(1); }
    const s = JSON.parse(fs.readFileSync(sf, 'utf8'));
    const meta = JSON.parse(fs.readFileSync(path.join(dest, 'packet.json'), 'utf8'));
    const c = gitHistory(root).commit('HEAD');
    recordWatch(root, { on: today(), commit: c ? c.sha : 'none', sampled: meta.facts, planted: s.planted, caught: s.caught, drifts });
    console.log(`Recorded in ${WATCH}: ${meta.facts} facts, ${s.caught} of ${s.planted} planted faults caught, ${drifts} real drift${drifts === 1 ? '' : 's'}. \`plot.mjs build\` puts it on ledger/STATE.md.`);
    return;
  }
  const seed = Number(flag('seed')) || Math.floor(Math.random() * 100000);
  const dest = scratch('watch', seed);
  const repo = gitHistory(root).top;
  const key = plant(root, dest, { seed, count: Number(flag('count')) || 3, repo });
  const cards = loadLedger(path.join(dest, 'tree')).byFile.cards;
  const p = watchPacket({ tree: path.join(dest, 'tree'), repo, cards, key, seed });
  fs.writeFileSync(path.join(dest, 'packet.md'), `${p.text}\n`);
  fs.writeFileSync(path.join(dest, 'packet.json'), `${JSON.stringify({ seed, facts: p.facts, planted: p.planted }, null, 1)}\n`);
  console.log(`The watch (seed ${seed}): ${p.facts} facts, ${p.planted} of them carrying the ${key.faults.length} planted faults, with every copy that names their people:\n  ${path.join(dest, 'packet.md')}`);
  console.log(`The key is beside it: ${path.join(dest, 'key.json')}. Give a cheap model the packet only.`);
  console.log(`Then: node tools/plot.mjs watch --score ${dest} <findings file>, read the other findings, and node tools/plot.mjs watch --record ${dest} --drifts <n>.`);
}

// ---------------------------------------------------------------- the profiles (D188; tools/profiles.mjs)

/** Write every profile's built blocks fresh from the ledger: its dates, its secrets, and where the story tells it. */
function cmdProfiles(root) {
  const before = read(root, 'DEPTH.md');
  const r = refreshProfiles(before, loadLedger(root));
  for (const p of r.problems) console.log(`  ${p}`);
  if (r.text === before) { console.log(`${r.profiles.length} profiles in DEPTH.md, and every built block matches the ledger. Nothing to write.`); return; }
  write(root, 'DEPTH.md', r.text);
  console.log(`${r.profiles.length} profiles in DEPTH.md; written fresh from the ledger: ${r.stale.join(', ')}.`);
}

const cmd = args[0];
if (cmd === 'check') { const r = check(ROOT); printResult(r); recordRun(ROOT, r); if (r.errors.length) process.exit(1); }
else if (cmd === 'warnings') console.log(describeCounts(ROOT));
else if (cmd === 'plant') cmdPlant(ROOT);
else if (cmd === 'watch') cmdWatch(ROOT);
else if (cmd === 'profiles') cmdProfiles(ROOT);
else if (cmd === 'build') { const r = cmdBuild(ROOT); printResult(r); if (r.errors.length) process.exit(1); }
else if (cmd === 'lock') cmdLock(ROOT);
else if (cmd === 'validate') cmdValidate(ROOT);
else if (cmd === 'stamp') {
  console.log('The stamp was retired on 25 November (D183): nothing is stamped now. The seal (validate) is unchanged, and a change to DEPTH.md is followed by its copies: node tools/plot.mjs ripple');
  process.exit(1);
}
else if (cmd === 'ripple') cmdRipple(ROOT);
else if (cmd === 'notes') cmdNotes(ROOT);
else if (cmd === 'brief') cmdBrief(ROOT);
else if (cmd === 'marks') console.log(describeMarks(ROOT, { all: args.includes('--all') }));
else if (cmd === 'selftest') cmdSelftest();
else if (cmd === 'places') cmdPlaces(ROOT, args.slice(1), { cards: loadLedger(ROOT).byFile.cards });
else if (cmd === 'card') cmdCard(ROOT);
else if (cmd === 'level') cmdLevel(ROOT);
else console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 23).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
void LEDGER; void list; void recordHash;
