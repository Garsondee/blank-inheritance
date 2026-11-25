// Every person can lie (Ingram, 2026-11-25, through the Boss Agent): "Can we not just assume that characters have internal
// motivations, things they don't want to speak about or things that they are covering up?" Her "never lies" was only ever about
// what a person tells the players, never a missing skill. So a person's sheet has a Deception fitted to their life, and no text
// of ours on it says they never lie (design/npc-agent.md, "A person's whole story first, and everybody can lie").
//
// This reads OUR words about each person: their file in data/npcs/ (everything but the Paizo creature kept word for word under
// reskin.source and reskin.base) and their roster row in data/campaign/npc-roster.json (its notes, rewordings, abilities and
// note). The phrases are the plot side's one rule (reviews/plot-2.0/tools/honesty.mjs, C103: "never lies", "does not lie", "no
// Deception", "the Lie action" and the rest, with anything in quotation marks allowed), and a few more ways a sheet's notes might
// say it. It also reports a roster row that drops Deception (`skills.deception: null`). `npm run check:npc-agent` prints what it
// finds as warnings before it opens Foundry (Ingram approved a warning, not a failure, on 25 November): each hit is read against
// the person's story, which alone says whether it is wrong.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { findHonesty } from "../../reviews/plot-2.0/tools/honesty.mjs";

/** Whose sheet may say it: Mr. Ibuki cannot lie, by a Fey's curse, literally and by Ingram's design (C83, S-ibuki-curse). */
export const HONESTY_ALLOW = new Set(["ibuki"]);

/** More ways of saying it, beyond the plot side's rule, that a sheet's notes might use. */
const MORE = [
  /\bnever\s+once\s+lies?\b/gi,
  /\b(?:will|would|could)\s+not\s+lie\b/gi,
  /\b(?:won['’]t|wouldn['’]t|couldn['’]t|didn['’]t)\s+lie\b/gi,
  /\b(?:cannot|can['’]t|never)\s+tell\s+(?:a|any)\s+lies?\b/gi,
];

/** Quoted words are her own, or a person's speech: blanked, as the plot side's rule does, so they are never caught. */
const unquoted = (text) => text.replace(/"[^"\n]*"/g, (q) => " ".repeat(q.length)).replace(/“[^”]*”/g, (q) => " ".repeat(q.length));

/** The phrases of the rule that a text breaks, each with a little of its context. */
export function honestyPhrases(text) {
  const src = String(text ?? "").replace(/\r\n/g, "\n");
  const lines = src.split("\n");
  const found = [];
  const context = (index, length) => src.slice(Math.max(0, index - 30), index + length + 30).replace(/\s+/g, " ").trim();
  for (const hit of findHonesty(src)) {
    const lineStart = lines.slice(0, hit.line - 1).reduce((n, l) => n + l.length + 1, 0);
    const col = Math.max(0, lines[hit.line - 1].indexOf(hit.text));
    found.push(context(lineStart + col, hit.text.length));
  }
  const clean = unquoted(src);
  for (const re of MORE) for (const m of clean.matchAll(re)) found.push(context(m.index, m[0].length));
  return found;
}

/** Every string in a value, with where it is, skipping the keys named. */
function strings(value, where, skip, out = []) {
  if (typeof value === "string") out.push([where, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${where}[${i}]`, skip, out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) if (!skip.has(k)) strings(v, where ? `${where}.${k}` : k, skip, out);
  }
  return out;
}

/** One person's findings, from their file and roster row (either may be missing): [{ id, where, text }]. */
export function personHonesty(id, file, row) {
  if (HONESTY_ALLOW.has(id)) return [];
  const findings = [];
  const fileText = file ? { ...file, reskin: undefined } : {};
  for (const [where, text] of strings(fileText, "", new Set(["$schema"]))) {
    for (const hit of honestyPhrases(text)) findings.push({ id, where: `data/npcs/${id}.json ${where}`, text: hit });
  }
  if (row) {
    for (const [where, text] of strings(row, "", new Set(["from", "npcId", "appearsIn"]))) {
      for (const hit of honestyPhrases(text)) findings.push({ id, where: `npc-roster.json ${id} ${where}`, text: hit });
    }
    if (row.reskin?.skills && "deception" in row.reskin.skills && row.reskin.skills.deception === null) {
      findings.push({ id, where: `npc-roster.json ${id} reskin.skills.deception`, text: "Deception dropped (null): every person has a Deception fitted to their life" });
    }
  }
  return findings;
}

/** Every person in the tree: data/npcs/*.json and the roster's rows. */
export function treeHonesty(repoRoot) {
  const npcs = path.join(repoRoot, "data", "npcs");
  const rosterFile = path.join(repoRoot, "data", "campaign", "npc-roster.json");
  const rows = existsSync(rosterFile) ? JSON.parse(readFileSync(rosterFile, "utf8")).people ?? [] : [];
  const byId = new Map(rows.map((r) => [r.npcId, r]));
  const ids = new Set([...byId.keys()]);
  const files = new Map();
  if (existsSync(npcs)) {
    for (const f of readdirSync(npcs).filter((x) => x.endsWith(".json"))) {
      const id = f.replace(/\.json$/, "");
      files.set(id, JSON.parse(readFileSync(path.join(npcs, f), "utf8")));
      ids.add(id);
    }
  }
  return [...ids].sort().flatMap((id) => personHonesty(id, files.get(id), byId.get(id)));
}
