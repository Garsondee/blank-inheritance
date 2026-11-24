#!/usr/bin/env node
/**
 * What the GM says aloud, and the faults a machine can hear in it (reviews/plot-2.0/READ-ALOUD.md, Ingram 2026-11-24).
 *
 * `spokenLines(books)` lists every line the GM reads or says to the table, page by page in play order: a page's read-aloud
 * and Then say, a lever's question, read-aloud and choice labels and blurbs, a person's first line, a landing's told line,
 * and a page's closing read-aloud. `aloudFindings(books)` runs the checks the pass can leave to a machine:
 *
 * - long: a sentence too long to say in one breath (more than LONG words; LONG_LIST when it is a list after a colon);
 * - bracket: a parenthesis or square bracket, which nobody can read aloud;
 * - dash: an em or en dash, a pause on the page and a stumble in the mouth;
 * - stock: a word or frame a model reaches for by reflex (STOCK);
 * - seam: a page that opens on the line the page before it ended on, so the GM says it twice.
 *
 * What only an ear can hear (rhythm, the strong word last, the right detail) is the pass's work, not this file's.
 *
 * CLI: `node tools/book/aloud.mjs [episode] [--lines]` prints the findings, and with --lines every spoken line too.
 */

export const LONG = 32;
export const LONG_LIST = 40;

/** Words and frames that model prose reaches for by reflex; each is a finding wherever it is spoken. */
export const STOCK = [
  { id: "tapestry", re: /\btapestr(y|ies)\b/i },
  { id: "testament", re: /\ba testament to\b/i },
  { id: "delve", re: /\bdelv(e|es|ing)\b/i },
  { id: "palpable", re: /\bpalpabl[ey]\b/i },
  { id: "somehow", re: /\bsomehow\b/i },
  { id: "quietly", re: /\bquietly\b/i },
  { id: "a sense of", re: /\ba sense of\b/i },
  { id: "can't help but", re: /\b(can't|cannot|couldn't) help but\b/i },
  { id: "not just", re: /\b(is|was|it's|isn't|wasn't)? ?not (just|only|merely) [^.?!]*\b(but|it's|it is)\b/i },
  { id: "it isn't X, it's Y", re: /\b(it|this|that) (isn't|is not|wasn't|was not) [^.?!]{1,40}[.,;] (it|this|that)('s| is| was)\b/i },
  { id: "echoes", re: /\becho(es|ing)? (of|through)\b/i },
  { id: "the weight of", re: /\bthe weight of\b/i }
];

const text = (s) => (typeof s === "string" ? s.replace(/<[^>]+>/g, " ").replace(/\*+/g, "").replace(/\s+/g, " ").trim() : "");

/** Every line the GM speaks, in play order, as { page, where, text }. */
export function spokenLines(books) {
  const out = [];
  for (const book of books ?? []) {
    for (const p of book.scenes ?? []) {
      const put = (where, s) => {
        const t = text(s);
        if (t) out.push({ episode: book.episode?.id, page: p.id, where, text: t });
      };
      const read = (blocks, where) => {
        for (const r of blocks ?? []) {
          if (typeof r === "string") put(where, r);
          else for (const x of r?.paragraphs ?? []) put(where, x);
        }
      };
      read(p.open?.read, "read-aloud");
      for (const s of p.open?.say ?? []) put("then say", s);
      for (const l of p.levers ?? []) {
        put(`${l.id}: question`, l.ask);
        read(l.read, `${l.id}: read-aloud`);
        for (const point of l.points ?? []) put(`${l.id}: point`, point);
        for (const o of l.options ?? []) {
          put(`${l.id}: option`, o.label);
          put(`${l.id}: option`, o.blurb);
        }
      }
      for (const x of p.people ?? []) put(`${x.id}: first line`, x.opens);
      for (const l of p.landings ?? []) put(`${l.id}: told`, l.told);
      read(p.closing?.read, "closing read-aloud");
    }
  }
  return out;
}

/** The sentences of a line: split after . ? or ! when a capital, a quote or the end follows. */
export function sentences(line) {
  return String(line)
    .split(/(?<=[.?!])["'’”]?\s+(?=["'‘“]?[A-Z0-9])/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const words = (s) => (String(s).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;

const norm = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .replace(/\b(then|and|so)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** The faults a machine can hear, as { page, where, rule, text, detail }. */
export function aloudFindings(books) {
  const lines = spokenLines(books);
  const out = [];
  for (const l of lines) {
    for (const s of sentences(l.text)) {
      const n = words(s);
      const limit = /:\s*\S/.test(s) && /,/.test(s.slice(s.indexOf(":"))) ? LONG_LIST : LONG;
      if (n > limit) out.push({ ...l, rule: "long", detail: `${n} words in one sentence (limit ${limit})`, text: s });
    }
    if (/[()[\]]/.test(l.text)) out.push({ ...l, rule: "bracket", detail: "a bracket cannot be read aloud" });
    if (/[—–]|\s-\s/.test(l.text)) out.push({ ...l, rule: "dash", detail: "a dash: use a full stop or a comma" });
    for (const { id, re } of STOCK) if (re.test(l.text)) out.push({ ...l, rule: "stock", detail: `a model's stock phrase: ${id}` });
  }
  // Seams: the last told line of one page against the first spoken line of the next, in play order.
  for (const book of books ?? []) {
    const scenes = book.scenes ?? [];
    for (let i = 0; i + 1 < scenes.length; i++) {
      const told = (scenes[i].landings ?? []).map((l) => norm(text(l.told))).filter(Boolean);
      const next = lines.find((x) => x.page === scenes[i + 1].id);
      if (!next) continue;
      const first = norm(sentences(next.text)[0] ?? "");
      if (!first) continue;
      const hit = told.find((t) => t === first || first.startsWith(t) || t.startsWith(first));
      if (hit) out.push({ ...next, rule: "seam", detail: `opens on what ${scenes[i].id} ended on ("${hit}")`, text: sentences(next.text)[0] });
    }
  }
  return out;
}

const isMain = process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replace(/\\/g, "/").replace(/^\//, "")}`).href;
if (isMain) {
  const { readBook } = await import("./build.mjs");
  const { books } = await readBook();
  const only = process.argv.slice(2).find((a) => !a.startsWith("--"));
  const chosen = only ? books.filter((b) => b.episode.id === only) : books;
  if (process.argv.includes("--lines")) {
    let page = null;
    for (const l of spokenLines(chosen)) {
      if (l.page !== page) console.log(`\n=== ${(page = l.page)}`);
      console.log(`[${l.where}] ${l.text}`);
    }
    console.log("");
  }
  const found = aloudFindings(chosen);
  for (const f of found) console.log(`${f.page} · ${f.where} · ${f.rule}: ${f.detail}\n    ${f.text}`);
  console.log(`ALOUD: ${spokenLines(chosen).length} spoken line(s), ${found.length} finding(s).`);
  process.exitCode = found.length ? 1 : 0;
}
