#!/usr/bin/env node
/**
 * What the GM says aloud (story/READ-ALOUD.md, Ingram 2026-11-24), listed for the read-aloud pass.
 *
 * `spokenLines(books)` lists every line the GM reads or says to the table, page by page in play order: a page's read-aloud
 * and Then say, a lever's question, read-aloud and choice labels and blurbs, a person's first line, a landing's told line,
 * and a page's closing read-aloud. The pass reads the list by ear. Nothing here judges a line: its style rules were
 * removed on 28 November 2026 (C155), because only reading can judge prose.
 *
 * CLI: `node tools/book/aloud.mjs [episode] --lines` prints every spoken line. The listing is all it does, so `--lines`
 * may be left off.
 */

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

const isMain = process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replace(/\\/g, "/").replace(/^\//, "")}`).href;
if (isMain) {
  const { readBook } = await import("./build.mjs");
  const { books } = await readBook();
  const only = process.argv.slice(2).find((a) => !a.startsWith("--"));
  const chosen = only ? books.filter((b) => b.episode.id === only) : books;
  const lines = spokenLines(chosen);
  let page = null;
  for (const l of lines) {
    if (l.page !== page) console.log(`\n=== ${(page = l.page)}`);
    console.log(`[${l.where}] ${l.text}`);
  }
  console.log(`\nALOUD: ${lines.length} spoken line(s), for the read-aloud pass to read by ear.`);
}
