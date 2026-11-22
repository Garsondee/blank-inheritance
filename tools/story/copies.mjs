// The old copies, made generated copies (design/linked-story.md, D099, bi-3cp).
//
// An NPC file's secrets (data/npcs/*.json, socialProfile.facts) and the GM Book's cast lines (canon/book/cast.md, `knows:` and
// `next:`) were brought into canon as pencil facts, each keeping its old key in `from:` (`npc:<npc>.<fact>`, `cast:<person>.<field>`).
// The module still reads the old files, so the same words lived twice and could drift. Canon is the home now: the wording of the
// fact, less the framing the import put round it, is written back into the old file by `story build`, and `story check` fails when a
// copy is behind its fact. The framing is exactly invertible (the import only collapsed whitespace, took out pointers to old
// documents, capitalised a first letter and added one of three known leads), so a copy loses nothing.
//
// A fact is left alone, and never written back, when its words are not the one copy's any more: a fact that merge tooling joined from
// several pieces, or one that names more than one copy.
import fs from "node:fs";
import path from "node:path";

import { parseCast } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { mergesOf } from "./merges.mjs";

const oneLine = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The import's label for a fact id, lower case: "names-are-earned" is "names are earned" (tools/story/import/old-stores.mjs#labelOf). */
const labelOf = (slug) => String(slug).replace(/-s-/g, "'s-").replace(/-/g, " ").replace(/'s /g, "'s ").toLowerCase();

const CAST_LEAD = {
  knows: /^What [^:]{1,60} knows that the table does not: /,
  next: /^What [^:]{1,60} does next of their own accord: /,
};
const ABOUT = /^About [^:]{1,60}: (?=(?:He|She|They|His|Her|Their|It|Its)\b)/;

/** A fact's words less the framing the import put round them: what the old copy says. A fact with no framing (one she rewrote) is returned whole. */
export function unframe(text, { kind, field, factId } = {}) {
  const t = oneLine(text);
  if (kind === "cast") return t.replace(CAST_LEAD[field] || /$^/, "");
  if (kind === "npc") {
    const fragment = new RegExp(`^[^:—]{1,60} — ${esc(labelOf(factId))}: `);
    if (fragment.test(t)) return t.replace(fragment, "");
    if (ABOUT.test(t)) return t.replace(ABOUT, "");
  }
  return t;
}

const keysOf = (fact) => String(fact.meta?.from || fact.from || "").split(",").map((s) => s.trim()).filter(Boolean);
const isCopyKey = (k) => /^(npc:[a-z0-9-]+\..+|cast:[a-z0-9-]+\.(knows|next))$/.test(k);

/**
 * Every canon fact that mirrors an old copy: [{ key, kind, canonId, want, copy, where, npc|person, factId|field, skipped? }].
 * `want` is what the copy should say; `copy` is what it says now. `skipped` names why a fact is never written back.
 */
export function copyPairs(model, root) {
  const pairs = [];
  const live = new Set(mergesOf(model).filter((m) => m.state === "live").map((m) => m.kept));
  const npcs = new Map();
  const readNpc = (id) => {
    if (!npcs.has(id)) {
      const file = path.join(root, "data/npcs", `${id}.json`);
      let text = null, doc = null;
      try { text = fs.readFileSync(file, "utf8"); doc = JSON.parse(text); } catch { /* no such NPC file */ }
      npcs.set(id, { text, doc });
    }
    return npcs.get(id);
  };
  let cast = null;
  const readCast = () => {
    if (cast === null) {
      try { const text = fs.readFileSync(path.join(root, "canon/book/cast.md"), "utf8"); cast = { text, people: parseCast(text, { file: "cast.md" }) }; } catch { cast = { text: null, people: [] }; }
    }
    return cast;
  };
  for (const e of model.world || []) for (const f of e.facts || []) {
    if (f.status === "cut") continue;
    const keys = keysOf(f).filter(isCopyKey);
    if (!keys.length) continue;
    const skipped = keys.length > 1 ? "it names more than one copy" : live.has(f.id) ? "it was joined from several pieces (a merge)" : null;
    for (const key of keys) {
      let m = key.match(/^npc:([a-z0-9-]+)\.(.+)$/);
      if (m) {
        const nf = readNpc(m[1]).doc?.socialProfile?.facts?.find((x) => x.id === m[2]);
        if (nf) pairs.push({ key, kind: "npc", canonId: f.id, want: unframe(f.text, { kind: "npc", factId: m[2] }), copy: oneLine(nf.text), where: `data/npcs/${m[1]}.json`, npc: m[1], factId: m[2], skipped });
        continue;
      }
      m = key.match(/^cast:([a-z0-9-]+)\.(knows|next)$/);
      const person = m ? readCast().people.find((x) => x.id === m[1]) : null;
      if (person) pairs.push({ key, kind: "cast", canonId: f.id, want: unframe(f.text, { kind: "cast", field: m[2] }), copy: oneLine(person[m[2]]), where: "canon/book/cast.md", person: m[1], field: m[2], skipped });
    }
  }
  return pairs;
}

/** The NPC file's text as it should be: each paired secret says what its canon fact says. */
export function npcSource(text, pairs) {
  const doc = JSON.parse(text);
  let changed = false;
  for (const p of pairs) {
    const nf = doc.socialProfile?.facts?.find((x) => x.id === p.factId);
    if (nf && p.want && oneLine(nf.text) !== p.want) { nf.text = p.want; changed = true; }
  }
  if (!changed) return text;
  const out = `${JSON.stringify(doc, null, 2)}\n`;
  return text.includes("\r\n") ? out.replace(/\n/g, "\r\n") : out;
}

/**
 * The cast file's text as it should be, and the lines it could not rewrite. Only a one-line field is rewritten: a field that goes
 * on over several lines is left as it is and reported.
 */
export function castSource(text, pairs) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const unwritable = [];
  for (const p of pairs) {
    if (!p.want || p.copy === p.want) continue;
    const start = lines.findIndex((l) => new RegExp(`^## .*\\{#${esc(p.person)}\\}`).test(l));
    if (start < 0) continue;
    let end = lines.findIndex((l, i) => i > start && /^## /.test(l));
    if (end < 0) end = lines.length;
    const at = lines.findIndex((l, i) => i > start && i < end && l.startsWith(`${p.field}:`));
    if (at < 0) continue;
    const next = lines[at + 1];
    if (next !== undefined && next.trim() !== "" && !/^[a-z]+:/.test(next) && !/^## /.test(next)) { unwritable.push(p); continue; }
    lines[at] = `${p.field}: ${p.want}`;
  }
  const out = lines.join("\n");
  return { text: eol === "\r\n" ? out.replace(/\n/g, "\r\n") : out, unwritable };
}

/**
 * What `story check` and `story build` use (lib.mjs): { built, problems }. `built` has, for each file that holds copies, the file as
 * it is and as canon says it should be, in the shape of the other generated files; `problems` are the copies no build can fix.
 */
export function copyFiles(model, root) {
  const built = {};
  const problems = [];
  const writable = copyPairs(model, root).filter((p) => !p.skipped && p.want);
  const npcFiles = [...new Set(writable.filter((p) => p.kind === "npc").map((p) => p.where))];
  for (const where of npcFiles) {
    const text = fs.readFileSync(path.join(root, where), "utf8");
    built[where] = { source: npcSource(text, writable.filter((p) => p.where === where)), copy: text };
  }
  const castPairs = writable.filter((p) => p.kind === "cast");
  if (castPairs.length) {
    const text = fs.readFileSync(path.join(root, "canon/book/cast.md"), "utf8");
    const out = castSource(text, castPairs);
    built["canon/book/cast.md"] = { source: out.text, copy: text };
    for (const p of out.unwritable) problems.push({ level: "note", where: "canon/book/cast.md", message: `${p.person}'s ${p.field}: line goes on over several lines, so it cannot be written from ${p.canonId}: make it one line` });
  }
  return { built, problems };
}
