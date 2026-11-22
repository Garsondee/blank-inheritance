// Builds OVERVIEW.md from the ledger. It only arranges what the ledger says: it writes no sentence of its own
// about the story, so the overview cannot disagree with the ledger. It prints no date, so that it only changes
// when the ledger does.

const ROMAN = { B1: 'I', B2: 'II', B3: 'III', B4: 'IV', B5: 'V' };
const TOPICS = [
  ['first-night', 'The first night'], ['gods', 'The gods'], ['mitflits', 'Mitflits'],
  ['the-rift', 'The first rift, and the taken'], ['the-four', 'The four, and the Directorate'],
  ['baldwin', 'Baldwin, and the keeper'], ['kurose', 'Kurose, and its bells'], ['manako', 'Manako, and Cicada'],
  ['evangeline', 'Evangeline'], ['watcher', 'The Watcher'], ['flashbacks', 'The flashbacks'], ['the-end', 'The end'],
  ['table', 'At the table'], ['method', 'How we work'],
];
const bare = (title) => title.replace(/^(Scene \d+|Flashback \d+|Chapters? [\d and]+|Episode \w+) · /, '');
const firstSentence = (s) => { const m = /^(.*?[.!?])(\s|$)/.exec(s || ''); return m ? m[1] : (s || ''); };

const EPISODES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

function chapterOf(id) {
  const ep = /\.E(\d)/.exec(id);
  if (ep) return `Episode ${EPISODES[Number(ep[1])] || ep[1]}`;
  const ch = /\.C(\d+)(?:-(\d+))?/.exec(id);
  if (ch) return ch[2] ? `Chapters ${ch[1]} and ${ch[2]}` : `Chapter ${ch[1]}`;
  return '';
}

/** Where a plan id sits, in words a person reads. */
export function whereIs(id, secMap) {
  if (id === 'never') return 'never, unless the six tell it';
  if (id === 'old-campaign') return 'four of your players already know it';
  const s = secMap.get(id);
  if (!s) return id;
  if (id === 'E0') return 'Episode 0';
  if (/^F\d$/.test(id)) return s.title.replace(' · ', ': ');
  const book = /^(B\d)/.exec(id);
  if (!book) return s.title;
  const ch = chapterOf(id);
  const head = `Book ${ROMAN[book[1]]}${ch ? `, ${ch}` : ''}`;
  return /^B\d(\.C[\d-]+)?(\.E\d)?$/.test(id) ? head : `${head}: ${bare(s.title)}`;
}

export function buildOverview(root, { L, sections }) {
  const { spine, secrets, decisions, notes, cards, plan } = L.byFile;
  const secMap = new Map(sections.map((s) => [s.id, s]));
  const story = L.all.get('story');
  if (!story) throw new Error('ledger/plan.md has no "story" record');
  const out = [];
  const p = (...lines) => out.push(lines.join('\n'));

  p('# Overview', '', '*Plot 2.0 · the story at a glance · built from the ledger, so it always agrees with it*');
  p('`DEPTH.md` tells all of this in full. This page is for seeing the whole shape at once: the key moments, what is\nwaiting for you, and what you have decided. Write notes anywhere in either file, starting with **IB:**.');
  p('---');

  p('## The story in a paragraph');
  p(story.fields.premise);
  p(`**The one idea.** ${story.fields.idea}`);
  p(`**What it is about.** ${story.fields.theme}${story.fields.answer ? ` The answer the campaign offers: ${story.fields.answer.charAt(0).toLowerCase()}${story.fields.answer.slice(1)}` : ''}`);
  if (story.fields.shape) p(`**Its shape.** ${story.fields.shape}`);
  p('---');

  // ---------------------------------------------------------------- the five Books
  p('## The five Books');
  const planRecs = plan.filter((r) => r.id !== 'story');
  const e0 = planRecs.find((r) => r.id === 'E0');
  if (e0 && e0.fields.beat) p(`**Before play: ${bare(e0.title)}.** ${e0.fields.beat}`);
  for (const b of planRecs.filter((r) => r.fields.kind === 'book')) {
    const inBook = [];
    let on = false;
    for (const r of planRecs) {
      if (r.fields.kind === 'book') { on = r.id === b.id; continue; }
      if (on) inBook.push(r);
    }
    p(`### ${b.title}`);
    p(`*Levels ${b.fields.levels}.* **The players ask:** ${b.fields.question} **The answer:** ${b.fields.answer}`);
    p(b.fields.summary);
    const keys = inBook.filter((r) => r.fields.key === 'yes');
    if (keys.length) {
      p(keys.map((r) => {
        const where = /^F\d$/.test(r.id) ? r.title.split(' · ')[0] : chapterOf(r.id);
        return `- **${bare(r.title)}**${where ? ` (${where})` : ''}. ${r.fields.beat}`;
      }).join('\n'));
    }
    const levels = inBook.filter((r) => r.fields['level-after']).map((r) => `${r.fields['level-after']} after ${chapterOf(r.id)}`);
    if (levels.length) p(`**Levels.** ${levels.join(' · ')}.`);
  }
  p('---');

  // ---------------------------------------------------------------- the history
  p('## Before the story: the key moments');
  p('Every one of these has a date in `ledger/spine.md`, and is told in Part One of `DEPTH.md`.');
  let group = null;
  let bullets = [];
  const flush = () => { if (bullets.length) { p(`**${group.replace(/^\d+ · /, '')}**`); p(bullets.join('\n')); bullets = []; } };
  for (const e of spine.filter((x) => x.fields.key === 'yes')) {
    if (e.group !== group) { flush(); group = e.group; }
    const words = (e.fields.when.split(' | ')[1] || '').trim();
    bullets.push(`- **${words}.** ${e.fields.line}`);
  }
  flush();
  p('---');

  // ---------------------------------------------------------------- the people
  p('## The people who matter most');
  for (const g of ['The four founders', 'The enemies, and the lost']) {
    const cs = cards.filter((c) => c.group === g);
    if (cs.length) { p(`**${g}**`); p(cs.map((c) => `- **${c.title}.** ${c.fields.is}`).join('\n')); }
  }
  p('---');

  // ---------------------------------------------------------------- the voices
  const allVoices = L.byFile.voices || [];
  const forces = allVoices.filter((v) => v.id.startsWith('V-'));
  if (forces.length) {
    const lastPass = allVoices.filter((v) => !v.id.startsWith('V-')).slice(-1)[0];
    p('## Where everybody stands');
    p(`Every power in the story that acts for itself: what it wants, and what it does next.${lastPass ? ` This was last worked out ${lastPass.title.charAt(0).toLowerCase()}${lastPass.title.slice(1)}.` : ''} Each of them argues its own case in \`ledger/voices.md\`. What the six can see of each move, and what they can do about it, is told in \`DEPTH.md\` under **The world answers**.`);
    let vg = null;
    let vrows = [];
    const flushV = () => { if (vrows.length) { p(`**${vg}**`); p(vrows.join('\n')); vrows = []; } };
    for (const v of forces) {
      if (v.group !== vg) { flushV(); vg = v.group; }
      vrows.push(`- **${v.title}.** ${v.fields.wants} **Next:** ${v.fields.next}`);
    }
    flushV();
    p('---');
  }

  // ---------------------------------------------------------------- the mysteries
  p('## The mysteries');
  p('What is true, when your players learn it, and when their characters do. Those two moments are kept apart on purpose.');
  const rows = ['| The secret | The truth, in a line | Your players learn it | The six learn it |', '| --- | --- | --- | --- |'];
  for (const s of secrets) rows.push(`| ${s.title} | ${firstSentence(s.fields.truth)} | ${whereIs(s.fields.table, secMap)} | ${whereIs(s.fields.six, secMap)} |`);
  p(rows.join('\n'));
  p('---');

  // ---------------------------------------------------------------- waiting for her
  p('## Waiting for you');
  const open = decisions.filter((d) => d.id.startsWith('Q') && d.fields.status === 'open');
  if (!open.length) p('Nothing is waiting.');
  for (const q of open) {
    p(`### ${q.id} · ${q.title}`);
    p(q.fields.asks);
    if (q.fields.options) p(`**The ways it could go.** ${q.fields.options}`);
    p(`**What I would do.** ${q.fields.recommend}`);
  }
  const openNotes = notes.filter((n) => n.fields.status === 'open' || n.fields.status === 'question');
  if (openNotes.length) { p('### Notes of yours that are not closed'); p(openNotes.map((n) => `- ${n.id}: ${n.title}`).join('\n')); }
  p('---');

  // ---------------------------------------------------------------- what is fixed
  p('## What you have decided');
  p('These are locked: the check fails if one changes without a note of yours. The words of each are in `ledger/decisions.md`.');
  const fixed = decisions.filter((d) => d.id.startsWith('D') && d.fields.status === 'fixed');
  const lines = [];
  for (const [key, name] of TOPICS) {
    const ds = fixed.filter((d) => d.fields.topic === key);
    if (ds.length) lines.push(`- **${name}.** ${ds.map((d) => `${d.title} (${d.id})`).join(' · ')}`);
  }
  const other = fixed.filter((d) => !TOPICS.some(([k]) => k === d.fields.topic));
  if (other.length) lines.push(`- **Other.** ${other.map((d) => `${d.title} (${d.id})`).join(' · ')}`);
  p(lines.join('\n'));
  p('---');

  // ---------------------------------------------------------------- mine
  const mine = secrets.filter((s) => s.fields.strike);
  if (mine.length) {
    p('## Mine, and yours to strike');
    p('Inventions of mine that carry weight, and what would follow if you struck each one.');
    p(mine.map((s) => {
      const part = (s.fields.mark || '').split('·').map((x) => x.trim()).find((x) => x.startsWith('◇')) || '';
      return `- **${s.title}.** ${part ? `${part.replace(/^◇\s*/, '').replace(/^./, (c) => c.toUpperCase())}. ` : ''}${s.fields.strike}`;
    }).join('\n'));
  }

  return `${out.join('\n\n')}\n`;
}
