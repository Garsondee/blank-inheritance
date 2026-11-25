// Retired on 25 November 2026 (D183, step 3's change 3). Kept as it was, and never run: its imports were those of
// tools/ at commit 204ce769, where it last lived. The stamp recorded that a section of DEPTH.md had been re-read
// against the ledger records it leaned on, and the check called the section stale when one of them changed. It
// faced the wrong way (a change to DEPTH.md told nothing), and its warnings had become noise: 115 of 164 on the day
// it went. The arrow that replaced it is tools/ripple.mjs. The seal (plot.mjs validate, lock.json's validated) is
// another thing, and is unchanged.

// ---- tools/checks.mjs, lines 35 to 48: what a section rested on
/** What each section of DEPTH.md rests on in the ledger, as { id: fingerprint }. */
export function sectionRefs(section, L, cardNames) {
  const refs = {};
  const add = (r) => { refs[r.id] = recordHash(r); };
  if (L.all.has(section.id)) add(L.all.get(section.id));
  for (const e of L.byFile.spine) if (list(e.fields.told).includes(section.id)) add(e);
  for (const s of L.byFile.secrets) {
    const where = [s.fields.table, s.fields.six, s.fields.world, ...list(s.fields.roads)];
    if (where.includes(section.id)) add(s);
  }
  const flat = norm(section.text);
  for (const [re, card] of cardNames) if (re.test(flat)) add(card);
  return refs;
}

// ---- tools/checks.mjs, lines 309 to 319, inside runChecks: the stale and unstamped warnings
  const stamps = exists(root, 'ledger/stamps.json') ? JSON.parse(read(root, 'ledger/stamps.json')) : {};
  const stale = [];
  let unstamped = 0;
  for (const s of sections) {
    const now = sectionRefs(s, L, cardTests);
    const was = stamps[s.id];
    if (!was) { if (Object.keys(now).length) unstamped += 1; continue; }
    const changed = [...new Set([...Object.keys(now), ...Object.keys(was.refs)])].filter((id) => now[id] !== was.refs[id]);
    if (changed.length) { stale.push({ id: s.id, title: s.title, changed }); warn('stale', `${s.id} ("${s.title}") must be re-read: ${changed.join(', ')} changed in the ledger`); }
  }
  if (unstamped) warn('unstamped', `${unstamped} sections of DEPTH.md have never been stamped against the ledger`);

// ---- tools/plot.mjs, lines 184 to 198: the command, `node tools/plot.mjs stamp <section|all> [--how "..."]`
function cmdStamp(root) {
  const which = args[1];
  if (!which) { console.log('usage: stamp <section id | all>'); process.exit(1); }
  const L = loadLedger(root);
  const tests = cardNameTests(L.byFile.cards);
  const stamps = exists(root, 'ledger/stamps.json') ? JSON.parse(read(root, 'ledger/stamps.json')) : {};
  let n = 0;
  for (const s of depthSections(read(root, 'DEPTH.md'))) {
    if (which !== 'all' && which !== s.id) continue;
    stamps[s.id] = { refs: sectionRefs(s, L, tests), on: today(), how: flag('how') || (which === 'all' ? 'baseline' : 're-read') };
    n += 1;
  }
  write(root, 'ledger/stamps.json', `${JSON.stringify(stamps, null, 1)}\n`);
  console.log(`stamped ${n} sections`);
}
