/**
 * What a real run would change, said before it happens (bi-1sv, 24 November 2026). data/audio/library.json and
 * audio/library/ reach the live server by themselves, so a real `process` is shown first as `process --dry-run`:
 * the same analysis and plans, nothing written, nothing encoded. Pure; tested in test/audio-pipeline/dry-run.test.mjs.
 */

/** The analysis fields whose change is worth a line: what the run would correct in the record. */
const WATCHED = ["decodedDurationSec", "integratedLufs", "truePeakDbtp", "leadingSilenceSec", "trailingSilenceSec"];

const byId = (doc) => new Map((doc?.assets ?? []).map((e) => [e.id, e]));

/**
 * The difference between the library on record and the one a run would write: assets added and removed (with kind
 * and source), and assets whose source or watched analysis changed (field: [before, after]).
 */
export function diffLibraries(before, after) {
  const a = byId(before);
  const b = byId(after);
  const added = [];
  const removed = [];
  const changed = [];
  for (const [id, e] of b) {
    const old = a.get(id);
    if (!old) {
      added.push({ id, kind: e.proposal?.kind ?? null, path: e.source?.path ?? null });
      continue;
    }
    const fields = {};
    if (old.source?.sha256 !== e.source?.sha256) fields.source = [old.source?.path ?? null, e.source?.path ?? null];
    else if (old.source?.path !== e.source?.path) fields.path = [old.source?.path ?? null, e.source?.path ?? null];
    for (const f of WATCHED) {
      const x = old.analysis?.[f] ?? null;
      const y = e.analysis?.[f] ?? null;
      if (x !== y) fields[f] = [x, y];
    }
    if (Object.keys(fields).length) changed.push({ id, fields });
  }
  for (const [id, e] of a) if (!b.has(id)) removed.push({ id, kind: e.proposal?.kind ?? null, path: e.source?.path ?? null });
  const order = (x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0);
  return { added: added.sort(order), removed: removed.sort(order), changed: changed.sort(order) };
}

/** The diff, and the encodes a run would do ({ id, reason }), as lines for the terminal. */
export function describeDiff(diff, encodes = []) {
  const lines = [];
  const count = (kind, list) => {
    const by = {};
    for (const x of list) by[x.kind ?? "?"] = (by[x.kind ?? "?"] ?? 0) + 1;
    return Object.entries(by).map(([k, n]) => `${n} ${k}`).join(", ");
  };
  lines.push(`DRY RUN: nothing written, nothing encoded.`);
  lines.push(`  would add ${diff.added.length} asset(s)${diff.added.length ? ` (${count("added", diff.added)})` : ""}`);
  for (const x of diff.added) lines.push(`    + ${x.id} [${x.kind}] ${x.path}`);
  lines.push(`  would remove ${diff.removed.length} asset(s)`);
  for (const x of diff.removed) lines.push(`    - ${x.id} [${x.kind}] ${x.path}`);
  lines.push(`  would change the record of ${diff.changed.length} asset(s)`);
  for (const x of diff.changed) {
    const what = Object.entries(x.fields).map(([f, [p, q]]) => `${f} ${p} -> ${q}`).join("; ");
    lines.push(`    ~ ${x.id}: ${what}`);
  }
  lines.push(`  would encode ${encodes.length} file(s) into audio/library/ (the audio lane would then upload them)`);
  const reasons = {};
  for (const e of encodes) reasons[e.reason] = (reasons[e.reason] ?? 0) + 1;
  for (const [r, n] of Object.entries(reasons)) lines.push(`    ${n} ${r}`);
  for (const e of encodes) lines.push(`    > ${e.id}: ${e.reason}`);
  return lines.join("\n");
}
