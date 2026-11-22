#!/usr/bin/env node
// The attitude ledger from this side (core/attitudes.mjs; design/npc-agent.md, "Attitudes"; Ingram 2026-11-22).
//
//   npm run attitudes                                   everyone's standing now, from the server's newest GM Book state
//   npm run attitudes -- log [person]                   the changes, newest last: who moved whom, why, and where
//   npm run attitudes -- set <person> <step> --why "…"  ask the world to set someone (hostile .. helpful)
//   npm run attitudes -- shift <person> <+n|-n> --why "…"  ask the world to move someone n steps
//   npm run attitudes -- pending                        the requests not applied yet
//   --local <folder>                                    read a storage folder instead of the server (the local Foundry's)
//
// A request is written to data/campaign/attitude-requests.json. Auto-sync ships it, and the world sync applies it once at the
// next sync (a GM's login, or a couple of minutes after the deploy if a GM is in), saying so on its update card. A person is
// named by their GM Book cast id ("vetch") or their data file ("section-officer"). The state read back is the copy the Book
// files in storage/ (book-state-<day>.json), a moment after each change; it is also kept in harvest/attitudes/.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildCastIndex, newRequest, resolvePerson, standings, ATTITUDES } from "../../module/blank-inheritance/scripts/core/attitudes.mjs";
import { normalizeBookState } from "../../module/blank-inheritance/scripts/core/book/state.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, "..", "..");
export const REQUESTS = path.join(repoRoot, "data", "campaign", "attitude-requests.json");
export const HARVEST = path.join(repoRoot, "harvest", "attitudes", "book-state.json");
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));

/** The cast index from the built Book data in this tree (the same files the module reads). */
export function localCastIndex(root = repoRoot) {
  const dir = path.join(root, "data", "book");
  const books = existsSync(dir) ? readdirSync(dir).filter((f) => /^(c\d+e\d+|haunts)\.json$/.test(f)).map((f) => readJson(path.join(dir, f))) : [];
  return buildCastIndex(books);
}

export function readRequests(file = REQUESTS) {
  if (!existsSync(file)) return { $schema: "../schema/attitude-requests.schema.json", description: DESCRIPTION, requests: [] };
  return readJson(file);
}

const DESCRIPTION = "Claude's requests to change where a person stands with the group, applied once each by the world sync (core/attitudes.mjs#applyAttitudeRequests; design/npc-agent.md, Attitudes). Written by `npm run attitudes -- set|shift`; an applied request stays here as the record. Never reuse an id.";

/** Add one request to the file and return it. */
export function addRequest({ person, to = null, shift = null, why = null, at = new Date().toISOString() }, { file = REQUESTS, index = localCastIndex() } = {}) {
  if (!why) throw new Error("say why (--why \"...\"): the reason is shown on her update card and kept in the ledger");
  const key = resolvePerson(index, person);
  if (!index.byId[key]) throw new Error(`the GM Book has nobody called "${person}" (a cast id like "vetch", or a data file like "section-officer")`);
  const doc = readRequests(file);
  const request = newRequest(doc.requests, { person: key, to, shift, why, at });
  doc.requests = [...(doc.requests ?? []), request];
  writeFileSync(file, `${JSON.stringify({ $schema: doc.$schema ?? "../schema/attitude-requests.schema.json", description: doc.description ?? DESCRIPTION, requests: doc.requests }, null, 2)}\n`);
  return request;
}

/** The newest GM Book state in an inbox (the server's storage, or a folder). */
export async function newestState(inbox) {
  const listed = await inbox.list("book-state-");
  const names = [...listed.keys()].filter((n) => /^book-state-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
  if (!names.length) return null;
  const name = names.at(-1);
  const text = (await inbox.read([name])).get(name);
  if (!text) return null;
  const parsed = JSON.parse(text);
  return { name, savedAt: parsed.savedAt ?? null, state: normalizeBookState(parsed.state) };
}

const pad = (s, n) => String(s).padEnd(n).slice(0, n);

export function standingsText(state, index) {
  const rows = standings(state, index);
  const moved = rows.filter((r) => r.moved);
  const lines = [`${moved.length} of ${rows.length} people have moved from where they started.`];
  for (const r of rows) {
    const last = r.last ? `  ${r.last.from ?? "?"} -> ${r.last.to} by ${r.last.by}${r.last.why ? `: ${r.last.why}` : ""}${r.last.at ? ` (${String(r.last.at).slice(0, 10)})` : ""}` : "";
    lines.push(`${r.moved ? "*" : " "} ${pad(r.name, 34)} ${pad(r.step, 11)} start ${pad(r.start, 11)}${last}`);
  }
  return lines.join("\n");
}

export function logText(state, person = null, index = null) {
  const key = person ? resolvePerson(index, person) : null;
  const entries = (state.attitudeLog ?? []).filter((e) => !key || e.person === key);
  if (!entries.length) return person ? `No change recorded for ${person}.` : "No change recorded yet.";
  return entries.map((e) => `${String(e.at ?? "").slice(0, 16).replace("T", " ")}  ${pad(e.name ?? e.person, 28)} ${e.from ?? "?"} -> ${e.to}  by ${e.by}${e.where ? ` at ${e.where}` : ""}${e.why ? `: ${e.why}` : ""}`).join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const flag = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : null);
  const positional = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
  const [cmd = "show", ...rest] = positional;
  const index = localCastIndex();
  const finish = (text, code = 0) => process.stdout.write(`${text}\n`, () => process.exit(code));
  try {
    if (cmd === "set" || cmd === "shift") {
      const [person, value] = rest;
      if (!person || value === undefined) throw new Error(`usage: npm run attitudes -- ${cmd} <person> <${cmd === "set" ? ATTITUDES.join("|") : "+n|-n"}> --why "..."`);
      const r = addRequest({ person, ...(cmd === "set" ? { to: value } : { shift: Number(value) }), why: flag("why") }, { index });
      finish(`Asked: ${index.byId[r.person].name} ${r.to ? `to ${r.to}` : `${r.shift > 0 ? "up" : "down"} ${Math.abs(r.shift)}`} (${r.why}). Request ${r.id} in ${path.relative(repoRoot, REQUESTS)}; the world applies it at its next sync.`);
    } else if (cmd === "pending" || cmd === "show" || cmd === "log") {
      const { folderInbox, serverInbox } = await import("../scene-edits/inbox.mjs");
      const local = flag("local");
      const inbox = local ? folderInbox(path.resolve(local)) : serverInbox();
      const found = await Promise.race([newestState(inbox), new Promise((_, reject) => setTimeout(() => reject(new Error("the server did not answer in 20s")), 20_000))]);
      if (!found) {
        finish(`No GM Book state in ${inbox.describe} yet: nothing has been recorded there.`);
        await new Promise(() => {}); // finish exits once the line is written
      }
      // only the server's state is kept as the harvest: a local folder (a test world) is read and shown, never kept
      if (!local) {
        mkdirSync(path.dirname(HARVEST), { recursive: true });
        writeFileSync(HARVEST, `${JSON.stringify({ from: inbox.describe, file: found.name, savedAt: found.savedAt, state: found.state }, null, 2)}\n`);
      }
      const head = `From ${inbox.describe}/${found.name} (saved ${found.savedAt ?? "?"})${local ? "" : `; kept in ${path.relative(repoRoot, HARVEST)}`}.`;
      if (cmd === "pending") {
        const done = new Set(found.state.attitudeRequests ?? []);
        const waiting = (readRequests().requests ?? []).filter((r) => !done.has(r.id));
        finish([head, waiting.length ? waiting.map((r) => `  ${r.id}  ${r.person} ${r.to ?? `shift ${r.shift}`}: ${r.why}`).join("\n") : "  Every request has been applied."].join("\n"));
      } else if (cmd === "log") finish([head, logText(found.state, rest[0] ?? null, index)].join("\n"));
      else finish([head, standingsText(found.state, index)].join("\n"));
    } else {
      finish(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).slice(0, 14).map((l) => l.slice(3)).join("\n"), 1);
    }
  } catch (err) {
    finish(`attitudes: ${err?.message ?? err}`, 1);
  }
}
