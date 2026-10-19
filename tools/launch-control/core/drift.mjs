// "Has it changed since I read it?" A scene is flattened to labelled lines of text; the lines are hashed when she marks it
// read, and compared when she comes back. Pure.
import crypto from "node:crypto";

const SKIP_KEYS = new Set(["$schema", "type"]);

/** The text of one or more documents (a scene and its checks) as { k, t } lines: k says where, t says what. */
export function flattenDocs(docs) {
  const lines = [];
  const walk = (value, path) => {
    if (value === null || value === undefined) return;
    if (typeof value === "string") {
      if (value.trim()) lines.push({ k: path, t: value });
      return;
    }
    if (typeof value === "number" || typeof value === "boolean") {
      lines.push({ k: path, t: String(value) });
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, i) => {
        const label = item && typeof item === "object" && (item.id ?? item.key ?? item.label) ? String(item.id ?? item.key ?? item.label) : String(i);
        walk(item, `${path}[${label}]`);
      });
      return;
    }
    for (const [key, v] of Object.entries(value)) {
      if (SKIP_KEYS.has(key)) continue;
      walk(v, path ? `${path}.${key}` : key);
    }
  };
  docs.forEach((doc, i) => walk(doc, i === 0 ? "" : `+${doc?.id ?? i}`));
  return lines;
}

/** A short fingerprint of the lines. */
export function hashLines(lines) {
  return crypto.createHash("sha256").update(JSON.stringify(lines)).digest("hex").slice(0, 16);
}

/** How many words the lines hold. */
export function wordCount(lines) {
  return lines.reduce((n, l) => n + (l.t.match(/\S+/g)?.length ?? 0), 0);
}

/** The words a person would read: lines of four words or more, so ids, kinds and refs do not count. */
export function proseWords(lines) {
  return lines.reduce((n, l) => {
    const w = l.t.match(/\S+/g)?.length ?? 0;
    return n + (w >= 4 ? w : 0);
  }, 0);
}

const same = (a, b) => a.k === b.k && a.t === b.t;

/** The lines that went and the lines that came, in order: [{ op: "-"|"+", k, t }]. A common head and tail are skipped first. */
export function diffLines(before, after) {
  let head = 0;
  while (head < before.length && head < after.length && same(before[head], after[head])) head += 1;
  let tail = 0;
  while (tail < before.length - head && tail < after.length - head && same(before[before.length - 1 - tail], after[after.length - 1 - tail])) tail += 1;
  const a = before.slice(head, before.length - tail);
  const b = after.slice(head, after.length - tail);
  if (a.length * b.length > 4_000_000) {
    return [...a.map((l) => ({ op: "-", ...l })), ...b.map((l) => ({ op: "+", ...l }))];
  }
  // Longest common subsequence over the middle only.
  const n = a.length;
  const m = b.length;
  const table = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) for (let j = m - 1; j >= 0; j -= 1) table[i][j] = same(a[i], b[j]) ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (same(a[i], b[j])) {
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) ops.push({ op: "-", ...a[i++] });
    else ops.push({ op: "+", ...b[j++] });
  }
  while (i < n) ops.push({ op: "-", ...a[i++] });
  while (j < m) ops.push({ op: "+", ...b[j++] });
  return ops;
}

/** The diff in the words a person wants first: how many lines were added, removed or reworded, and where. */
export function summariseDiff(ops) {
  const removed = ops.filter((o) => o.op === "-");
  const added = ops.filter((o) => o.op === "+");
  const reworded = added.filter((o) => removed.some((r) => r.k === o.k)).length;
  const places = [...new Set(ops.map((o) => o.k.replace(/\[[^\]]*\]/g, "").split(".")[0] || o.k))].slice(0, 6);
  return { added: added.length - reworded, removed: removed.length - reworded, reworded, places };
}
