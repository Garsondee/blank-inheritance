// The profiles in DEPTH.md (D188, from C125). Her words: "Should we include profiles in DEPTH.md for all the most plot
// important characters with their timeline / history at the start of that profile?"
//
// A profile is a section of DEPTH.md's The people, at the end of Part One. Under its heading a marker names the
// person's card and the word for them:
//
//   <!-- profile evangeline · she -->
//   <!-- profile hyuck · he · also: the four, the founders -->      (the founders' life is the four's too)
//
// and three blocks follow, each between `<!-- built: life|kept|told ... -->` and `<!-- /built -->`, which
// `plot.mjs profiles` writes from the ledger, so that they cannot drift: the person's dated events (ledger/spine.md,
// as the brief finds them), the secrets they hold or are (ledger/secrets.md: holders, or the secret's own title),
// each with when the table, the six and the world learn it, and where the story tells them (the card's `told:`). The
// check fails when a block is stale. The written part, who they are and what they want, follows the blocks and is the
// one place it is said. Pure: the functions take text and the ledger.
import { nameTest } from './ripple.mjs';
import { depthSections, alternatives } from './lib.mjs';
import { whereIs } from './overview.mjs';
import { wrap } from './edition/edlib.mjs';
import { KINDS, OPEN, CLOSE, OPENS, withoutBuilt, isComment } from './built.mjs';

export { KINDS, OPEN, CLOSE, withoutBuilt, isComment };
export const MARKER = /^<!-- profile ([\w-]+) · (she|he|it|they)(?: · also: ([^>]+?))? -->$/;

const WORDS = {
  she: { poss: 'Her', obj: 'her', self: 'herself', keeps: 'keeps', is: 'is' },
  he: { poss: 'His', obj: 'him', self: 'himself', keeps: 'keeps', is: 'is' },
  it: { poss: 'Its', obj: 'it', self: 'itself', keeps: 'keeps', is: 'is' },
  they: { poss: 'Their', obj: 'them', self: 'themselves', keeps: 'keep', is: 'are' },
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const flat = (r) => `${r.title}\n${Object.values(r.fields).join('\n')}`;
const when = (e) => ((e.fields.when || '').split(' | ')[1] || e.fields.when || '').trim();
const learnt = (id, secMap) => (!id ? 'not decided yet' : id === 'never' ? 'never' : id === 'old-campaign' ? 'four of your players already know it, from the old campaign' : whereIs(id, secMap));
const stop = (s) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
// a list item kept at the width the story is kept at, its lines hanging under its first word, as DEPTH.md's are
const item = (text) => wrap(`- ${text}`, '  ').split('\n');
// when the table, the six and the world learn a secret, said once where two or three are the same
function learning(s, secMap) {
  const [t, six, w] = [s.fields.table, s.fields.six, s.fields.world].map((id) => learnt(id, secMap));
  if (t === six && six === w) return `*The table, the six and the world learn it:* ${t}.`;
  if (t === six) return `*The table and the six learn it:* ${t}. *The world:* ${w}.`;
  if (six === w) return `*The table learns it:* ${t}. *The six and the world:* ${six}.`;
  return `*The table learns it:* ${t}. *The six:* ${six}. *The world:* ${w}.`;
}

// where a section is, for a reader: Part One's are marked so, and a part of one of its sections says which section
function place(id, secMap) {
  if (!secMap.has(id)) return id;
  const sub = /^P1\.(\d+)\//.exec(id);
  if (sub) return `${secMap.get(id).title}, in section ${sub[1]} (Part One)`;
  return `${whereIs(id, secMap)}${/^P1/.test(id) ? ' (Part One)' : ''}`;
}

/** The name tests of one profile: its card's names, and the `also:` words of its marker. */
export function profileTests(card, also = []) {
  return [nameTest(card), ...also.map((a) => new RegExp(`(?<![\\w-])${esc(a.trim())}(?![\\w-])`, 'i'))].filter(Boolean);
}

/**
 * Whose each secret is, to tell whole: the profile its title names first ("Evangeline is Baldwin's spy" is
 * Evangeline's). A secret is told whole once, there; every other profile that holds it lists it by its title and
 * points there. `people` is [{ id, tests, title }], the title being the heading of the profile.
 */
export function secretOwners(secrets, people) {
  const owners = new Map();
  for (const s of secrets) {
    let best = null;
    for (const p of people) {
      for (const re of p.tests) {
        const m = new RegExp(re.source, re.flags.replace('g', '')).exec(s.title);
        if (m && (!best || m.index < best.at)) best = { at: m.index, p };
      }
    }
    if (best) owners.set(s.id, best.p);
  }
  return owners;
}

/** The three blocks of one profile, as lines (without their markers). */
export function profileBlocks({ card, pronoun, also = [], L, sections, selfId, owners = null }) {
  const w = WORDS[pronoun];
  const secMap = new Map(sections.map((s) => [s.id, s]));
  const tests = profileTests(card, also);
  const names = (text) => tests.some((re) => re.test(text));
  const life = L.byFile.spine.filter((e) => names(flat(e)));
  const kept = L.byFile.secrets.filter((s) => names(s.fields.holders || '') || names(s.title));
  const order = new Map(sections.map((s, i) => [s.id, i]));
  const told = String(card.fields.told || '').split(/,\s*/).map((s) => s.trim()).filter((id) => id && id !== selfId)
    .sort((a, b) => (order.get(a) ?? 1e9) - (order.get(b) ?? 1e9));
  // told whole here when this profile is its owner; without the owners (one profile alone), when its title names them
  const whole = (s) => (owners ? owners.get(s.id)?.id === card.id : names(s.title));
  const elsewhere = (s) => (owners && owners.has(s.id) && !whole(s) ? ` Told whole in the profile of ${owners.get(s.id).title.replace(/^The /, 'the ')}.` : '');
  // every other name and description the card gives them, so that a search for any of them lands here (C128)
  const self = (secMap.get(selfId)?.title || card.title).toLowerCase();
  const aka = [...new Set(alternatives(card.fields.names))].filter((n) => n.toLowerCase() !== self);
  const andList = (xs) => { const s = xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0]; return s[0].toUpperCase() + s.slice(1); };
  return {
    names: wrap(`**Also known as.** ${aka.length ? `${andList(aka)}.` : 'No other name in the ledger.'}`).split(/\n/),
    life: [`**${w.poss} life, in dates.** From the spine, as it stands.`, '',
      ...(life.length ? life.flatMap((e) => item(`**${when(e)}** · ${stop(e.fields.line || e.fields.what)}`)) : [`- Nothing in the spine names ${w.obj} yet.`])],
    kept: [`**What ${pronoun} ${w.keeps} to ${w.self}, and when it comes out.** The secrets ${pronoun} ${pronoun === 'they' ? 'hold' : 'holds'}, or ${w.is}.`, '',
      // each secret by its title, which says it in a line, and when it comes out; told whole once, in the profile of
      // the person it is about (the first its title names), since the profile is the place it is read
      ...(kept.length ? kept.flatMap((s) => item(`**${s.title}** (${s.id}).${whole(s) ? ` ${stop(s.fields.truth)}` : elsewhere(s)} ${learning(s, secMap)}`))
        : [`- No secret in the ledger names ${w.obj}, as a holder or in its title.`])],
    told: ['**Where the story tells it.**', '',
      ...(told.length ? told.map((id) => `- ${place(id, secMap)}`) : ['- Nowhere yet but here.'])],
  };
}

/**
 * Every profile in DEPTH.md, with its blocks written fresh from the ledger. Returns the new text, the profiles found
 * ({ id, card, line }), the ones whose blocks were stale, and problems (an unknown card, a missing block).
 */
export function refreshProfiles(text, L) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const sections = depthSections(lines.join('\n'));
  const cards = new Map(L.byFile.cards.map((c) => [c.id, c]));
  // every profile is found on the text as it is, before anything is written; then each is written from the last up,
  // so that a block written fresh (longer or shorter than before) never moves a line not yet read
  const found = [];
  for (let i = 0; i < lines.length; i += 1) {
    const m = MARKER.exec(lines[i]);
    if (!m) continue;
    const sec = sections.filter((s) => s.start < i).pop();
    found.push({ id: m[1], pronoun: m[2], also: m[3] ? m[3].split(',') : [], card: cards.get(m[1]) || null, at: i, section: sec ? sec.id : null, title: sec ? sec.title : m[1] });
  }
  // a secret is owned by the person its title names first, by their own names: the `also:` words gather a shared
  // life ("the four"), and a secret of the four is nobody's alone, so each of them lists it by its title
  const owners = secretOwners(L.byFile.secrets, found.filter((p) => p.card).map((p) => ({ id: p.id, title: p.title, tests: [nameTest(p.card)].filter(Boolean) })));
  const stale = new Set();
  const said = new Map(found.map((p) => [p, []]));
  const seen = new Map();
  for (const p of found) {
    if (seen.has(p.id)) said.get(p).push(`DEPTH.md:${p.at + 1}: a second profile of ${p.id}; the first is at line ${seen.get(p.id) + 1}`);
    else seen.set(p.id, p.at);
  }
  const endOf = (i) => { let j = i + 1; while (j < lines.length && !/^#{1,3} /.test(lines[j])) j += 1; return j; };
  for (const p of [...found].reverse()) {
    const problems = said.get(p);
    if (!p.card) { problems.push(`DEPTH.md:${p.at + 1}: the profile names the card \`${p.id}\`, which ledger/cards.md does not have`); continue; }
    const blocks = profileBlocks({ card: p.card, pronoun: p.pronoun, also: p.also, L, sections, selfId: p.section, owners });
    for (const kind of KINDS) {
      const end = endOf(p.at);
      const a = lines.findIndex((l, k) => k > p.at && k < end && OPENS.test(l) && l.startsWith(`<!-- built: ${kind}`));
      const b = a < 0 ? -1 : lines.findIndex((l, k) => k > a && k < end && l === CLOSE);
      if (a < 0 || b < 0) { problems.push(`DEPTH.md:${p.at + 1}: the profile of ${p.id} has no built ${kind} block`); continue; }
      const fresh = [OPEN(kind), ...blocks[kind], '', CLOSE];
      if (lines.slice(a, b + 1).join('\n') !== fresh.join('\n')) {
        stale.add(p.id);
        lines.splice(a, b + 1 - a, ...fresh);
      }
    }
  }
  return {
    text: lines.join('\n'),
    profiles: found.map((p) => ({ id: p.id, card: p.card, line: p.at + 1, section: p.section })),
    stale: [...new Set(found.filter((p) => stale.has(p.id)).map((p) => p.id))],
    problems: found.flatMap((p) => said.get(p)),
  };
}

