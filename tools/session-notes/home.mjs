#!/usr/bin/env node
/**
 * Ingram's end-of-session notes, brought home (design/session-notes.md, bd bi-lfb.13).
 *
 *   npm run notes                      from the live server's storage/
 *   npm run notes -- --rig             from the playtest rig's storage/
 *   npm run notes -- --from <dir>      from any folder laid out like storage/
 *   npm run notes -- --no-rants        do not add her ended evenings' notes to the rants archive
 *
 * For each evening it writes harvest/session-notes/<id>.json (the file as she saved it) and <id>.md, the page to read
 * first when planning the next evening: her notes word for word, then what went live, ticked, ended and rolled. An
 * evening still open comes home too, marked open, and again each time until it has ended. Once an evening has ended,
 * her notes are appended, word for word, to the rants archive (~/.claude/rants/Blank Inheritance.md), once: the ids
 * already appended are kept in harvest/session-notes/rants.json.
 *
 * READ-ONLY against the server: it lists and reads storage/, and never writes, moves or deletes anything there.
 */

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NOTES_PREFIX, idFromFilename, notesMarkdown, rantsEntry, validateNotesFile } from "../../module/blank-inheritance/scripts/core/session-notes.mjs";
import { folderInbox, serverInbox } from "../scene-edits/inbox.mjs";
import { sha256 } from "../scene-edits/store.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const DEFAULT_DIR = path.join(REPO, "harvest", "session-notes");
export const DEFAULT_RANTS = path.join(os.homedir(), ".claude", "rants", "Blank Inheritance.md");

const readJson = (file, fallback) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
};

/**
 * Bring every evening's notes home. `inbox` is serverInbox() or folderInbox(dir); `rantsPath` null skips the archive.
 * Returns what it did, per evening: { id, state: "new" | "updated" | "same", open, toRants }, and any problems.
 */
export async function bringHome({ inbox, dir = DEFAULT_DIR, rantsPath = DEFAULT_RANTS }) {
  const listed = await inbox.list(NOTES_PREFIX);
  const names = [...listed.keys()].filter((n) => idFromFilename(n));
  mkdirSync(dir, { recursive: true });
  const ledgerFile = path.join(dir, "rants.json");
  const ledger = readJson(ledgerFile, { $comment: "Evenings whose notes are already in the rants archive (tools/session-notes/home.mjs).", appended: [] });
  const changed = names.filter((n) => {
    const home = path.join(dir, `${idFromFilename(n)}.json`);
    return !existsSync(home) || sha256(readFileSync(home, "utf8")) !== listed.get(n);
  });
  const texts = changed.length ? await inbox.read(changed) : new Map();
  const done = [];
  const problems = [];
  for (const name of names.sort()) {
    const id = idFromFilename(name);
    const home = path.join(dir, `${id}.json`);
    let state = "same";
    if (changed.includes(name)) {
      const text = texts.get(name);
      if (text === undefined || sha256(text) !== listed.get(name)) {
        problems.push(`${name}: not read whole; it comes home next time`);
        continue;
      }
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        problems.push(`${name}: not JSON`);
        continue;
      }
      const wrong = validateNotesFile(data);
      if (wrong.length || data.evening.id !== id) {
        problems.push(`${name}: ${wrong.join("; ") || `its evening is ${data.evening.id}`}`);
        continue;
      }
      state = existsSync(home) ? "updated" : "new";
      writeFileSync(home, text);
      writeFileSync(path.join(dir, `${id}.md`), notesMarkdown(data));
    }
    const data = readJson(home, null);
    const open = !data?.evening?.endedAt;
    let toRants = false;
    if (data && !open && rantsPath && !ledger.appended.includes(id)) {
      if (data.evening.text.trim()) {
        mkdirSync(path.dirname(rantsPath), { recursive: true });
        appendFileSync(rantsPath, rantsEntry(data));
        toRants = true;
      }
      ledger.appended.push(id);
    }
    done.push({ id, state, open, toRants });
  }
  writeFileSync(ledgerFile, `${JSON.stringify(ledger, null, 2)}\n`);
  return { evenings: done, problems, onServer: names.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let inbox;
  if (args.includes("--rig")) {
    const { MODULE_DIR } = await import("../playtest/paths.mjs");
    inbox = folderInbox(path.join(MODULE_DIR, "storage"));
  } else if (args.includes("--from")) inbox = folderInbox(path.resolve(args[args.indexOf("--from") + 1]));
  else inbox = serverInbox();
  const { evenings, problems, onServer } = await bringHome({ inbox, rantsPath: args.includes("--no-rants") ? null : DEFAULT_RANTS });
  console.log(`${onServer} evening(s) of session notes in ${inbox.describe}.`);
  for (const e of evenings) {
    const what = e.state === "same" ? "already home" : e.state === "new" ? "brought home" : "brought home again (changed)";
    console.log(`  ${e.id}: ${what}${e.open ? ", still open (End the session not pressed)" : ", ended"}${e.toRants ? "; her notes added to the rants archive" : ""}  -> harvest/session-notes/${e.id}.md`);
  }
  for (const p of problems) console.log(`  problem: ${p}`);
  if (!evenings.length) console.log("No session notes yet.");
}
