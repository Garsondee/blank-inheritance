// A person's file (canon/world/<id>.md, "## File"; module core/timeline-views.mjs#parseFile) and plot-importance rating (the head line
// "importance: N"; D101). Every row cites facts that exist, so a file can summarise canon but never say something canon does not; the Public side
// stands only on what the world already knows or a scene tells the table, so a secret cannot slip into it by being cited there. The check reads
// the facts a row cites, not the row's prose, which stays under Ingram's read. Run by loadModel, reported by `story check`.
import { importanceBand, isPublicFact, parseFile } from "../../module/blank-inheritance/scripts/core/timeline-views.mjs";

export function checkFiles(model) {
  const out = [];
  const facts = new Map();
  for (const e of model.world || []) for (const f of e.facts || []) facts.set(f.id, f);
  const aliases = model.aliases instanceof Map ? model.aliases : new Map();
  const resolve = (id) => {
    if (facts.has(id)) return facts.get(id);
    const to = aliases.get(id);
    return facts.get(typeof to === "string" ? to : to?.id) || null;
  };
  for (const e of model.world || []) {
    if (e.importance !== null && e.importance !== undefined) {
      const band = importanceBand(e.importance);
      if (!band) out.push({ level: "error", where: `world/${e.id}.md`, message: `importance: ${e.importance} must be a whole number from 1 to 10` });
      else if (e.kind !== "person") out.push({ level: "note", where: `world/${e.id}.md`, message: "a plot-importance rating is the rating of a person" });
    }
    const text = e.notes?.File;
    if (!text) continue;
    const where = `world/${e.id}.md → File`;
    if (e.kind !== "person") out.push({ level: "note", where, message: "a File is the page of a person" });
    else if (e.importance === null || e.importance === undefined) out.push({ level: "note", where, message: "a filed person needs a plot-importance rating: add \"importance: N\" (1 to 10) under the kind line, and ask Ingram if unsure" });
    const file = parseFile(text);
    if (!file.rows.length) out.push({ level: "error", where, message: "a File with no rows: write \"Label: value [fact.id]\" lines under ### Public and ### Private" });
    for (const side of ["public", "private"]) {
      if (file.rows.length && !file.headed[side]) out.push({ level: "error", where, message: `a File needs both sides: add a "### ${side === "public" ? "Public" : "Private"}" heading and its rows (what the table can find, guess or see; what they should have a hard time uncovering)` });
    }
    for (const r of file.rows) {
      if (!file.headed[r.side]) { out.push({ level: "error", where, message: `${r.label} sits under no heading: put it under "### Public" or "### Private"` }); continue; }
      if (!r.cites.length && r.value && !/^not decided\b/i.test(r.value)) out.push({ level: "error", where, message: `${r.label} cites no fact: a file says only what canon says (or "not decided")` });
      for (const c of r.cites) {
        const f = resolve(c);
        if (!f) { out.push({ level: "error", where, message: `${r.label} cites ${c}, which is no fact (take ids from story context)` }); continue; }
        if (r.side === "public" && !isPublicFact(f)) out.push({ level: "error", where, message: `Public ${r.label} cites ${c}, which ${f.known === "nobody" ? "nobody" : "few"} know and the table hears ${f.told === "later" ? "later" : f.told || "never"}: move the row to Private, or cite a fact the world already knows` });
      }
    }
  }
  return out;
}
