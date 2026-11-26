#!/usr/bin/env node
/**
 * Ingram's edits to Book pages, brought home and merged (design/gm-book.md §11; the rules are core/book/edits.mjs).
 *
 *   npm run book:edits                       pull from the live server's storage/ and merge
 *   npm run book:edits -- pull --rig         pull from the playtest rig's storage/ instead
 *   npm run book:edits -- pull --from <dir>  pull from any folder laid out like storage/
 *   npm run book:edits -- status             what is pending or in clash
 *   npm run book:edits -- resolve <id> --hers   settle a clash her way: her page, word for word
 *   npm run book:edits -- check              the guard: every line she wrote is still in the pages
 *
 * Her seals come home the same way (D097): a press of Seal this page in the Book is a record naming the page and the
 * hash of the text she read. After her edits are merged, each seal is applied through tools/book/seal.mjs
 * (the one writer of a seal) if the page is still exactly that text; if it is not, the seal is reported, never forced.
 *
 * Each record is the whole page as she saved it, with the page she started from. Merging is three ways (git
 * merge-file): her start, her page, and the page as it is in the repo now. If nothing changed in the repo since she
 * started, her page is written as it is. If the repo changed elsewhere in the page, both changes are kept. If the repo
 * changed the same lines, that is a clash: nothing is written, both versions are reported, and it is settled her way
 * (`resolve <id> --hers`) unless she says otherwise. Every merge prints her change, line by line: read it, it is how
 * she writes.
 *
 * READ-ONLY against the server: it lists and reads storage/, and never writes, moves or deletes anything there. It
 * writes the pages in gm-book/ (a record saved before the canon cut names its page in canon/book/, the old home: the
 * same page is in gm-book/ now, core/book/edits.mjs#pageFileNow), the harvested records in harvest/book-edits/, the ledger data/book/edits.json (which
 * deploys with the Book, so the Book stops laying settled records over the pages), and then rebuilds data/book.
 */

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  RECORD_PREFIX,
  SETTLED,
  addedLines,
  hashSource,
  missingHerLines,
  normalizeSource,
  pageFileNow,
  recordFilename,
  sortEdits,
  validateEditRecord
} from "../../module/blank-inheritance/scripts/core/book/edits.mjs";
import { parsePage } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { SEAL_PREFIX, sealFilename, validateSealRecord } from "../../module/blank-inheritance/scripts/core/book/seals.mjs";
import { folderInbox, serverInbox } from "../scene-edits/inbox.mjs";
import { sha256 } from "../scene-edits/store.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export function pathsFor(repo = REPO) {
  return {
    repo,
    harvest: path.join(repo, "harvest", "book-edits"),
    ledger: path.join(repo, "data", "book", "edits.json")
  };
}

export function readLedger(paths) {
  if (!existsSync(paths.ledger)) return { $schema: "../schema/book-edits.schema.json", $comment: "Written only by tools/book/edits.mjs.", entries: {} };
  return JSON.parse(readFileSync(paths.ledger, "utf8"));
}

function writeLedger(paths, ledger) {
  mkdirSync(path.dirname(paths.ledger), { recursive: true });
  const entries = Object.fromEntries(Object.entries(ledger.entries).sort(([a], [b]) => (a < b ? -1 : 1)));
  writeFileSync(paths.ledger, JSON.stringify({ $schema: "../schema/book-edits.schema.json", $comment: "Written only by tools/book/edits.mjs.", entries }, null, 2) + "\n");
}

/** Every record already home, by file name. */
export function harvestedRecords(paths) {
  const out = new Map();
  if (!existsSync(paths.harvest)) return out;
  for (const name of readdirSync(paths.harvest).sort()) {
    if (!name.startsWith(RECORD_PREFIX) || !name.endsWith(".json")) continue;
    out.set(name, readFileSync(path.join(paths.harvest, name), "utf8"));
  }
  return out;
}

/** Every seal already home, by file name. */
export function harvestedSeals(paths) {
  const out = new Map();
  if (!existsSync(paths.harvest)) return out;
  for (const name of readdirSync(paths.harvest).sort()) {
    if (name.startsWith(SEAL_PREFIX) && name.endsWith(".json")) out.set(name, readFileSync(path.join(paths.harvest, name), "utf8"));
  }
  return out;
}

/** Bring home every edit record not yet in harvest/book-edits/, each checked before it is kept. */
export async function pullRecords({ inbox, paths }) {
  return pullKind({ inbox, paths, prefix: RECORD_PREFIX, home: harvestedRecords(paths), validate: validateEditRecord, filename: recordFilename, what: "edit" });
}

/** Bring home every seal record not yet home, checked the same way. */
export async function pullSeals({ inbox, paths }) {
  return pullKind({ inbox, paths, prefix: SEAL_PREFIX, home: harvestedSeals(paths), validate: validateSealRecord, filename: sealFilename, what: "seal" });
}

async function pullKind({ inbox, paths, prefix, home, validate, filename, what }) {
  const listed = await inbox.list(prefix);
  const wanted = [...listed.keys()].filter((n) => !home.has(n)).sort();
  const texts = wanted.length ? await inbox.read(wanted) : new Map();
  const fetched = [];
  const problems = [];
  for (const name of wanted) {
    const text = texts.get(name);
    if (text === undefined) problems.push(`${name} was listed but could not be read`);
    else if (sha256(text) !== listed.get(name)) problems.push(`${name} did not arrive intact; it will be tried again`);
    else {
      let record;
      try {
        record = JSON.parse(text);
      } catch (err) {
        problems.push(`${name} is not JSON: ${err.message}`);
        continue;
      }
      const invalid = validate(record);
      if (invalid.length) problems.push(`${name} is not a usable ${what}: ${invalid.join("; ")}`);
      else if (filename(record) !== name) problems.push(`${name} carries the id ${record.id}, which does not match its name`);
      else {
        mkdirSync(paths.harvest, { recursive: true });
        writeFileSync(path.join(paths.harvest, name), text);
        fetched.push(record);
      }
    }
  }
  return { fetched, problems, onServer: listed.size };
}

/** git merge-file, three ways: returns { text, conflicts } (conflicts 0 means a clean merge). */
export function mergeThree(current, base, hers) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "book-edit-"));
  try {
    const f = (n, t) => {
      const p = path.join(dir, n);
      writeFileSync(p, t);
      return p;
    };
    const ours = f("repo.md", current);
    const start = f("start.md", base);
    const theirs = f("hers.md", hers);
    const run = spawnSync("git", ["merge-file", "-p", "-L", "the repo now", "-L", "the page she started from", "-L", "her page", ours, start, theirs], { encoding: "utf8" });
    if (run.error || run.status < 0) throw new Error(`git merge-file failed: ${run.error?.message ?? run.stderr}`);
    return { text: run.stdout, conflicts: run.status };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Her change as a line diff (from the page she started from to hers), for the report. */
export function herChange(base, hers) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "book-diff-"));
  try {
    writeFileSync(path.join(dir, "before"), base);
    writeFileSync(path.join(dir, "after"), hers);
    const run = spawnSync("git", ["diff", "--no-index", "--no-color", "-U1", "before", "after"], { cwd: dir, encoding: "utf8" });
    return run.stdout.split("\n").filter((l) => !/^(diff --git|index |--- |\+\+\+ )/.test(l)).join("\n").trim();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Merge one record into its page. Returns the ledger entry: merged, or clash (nothing written). A page her merge would
 * leave unreadable is put back and reported as a clash too.
 */
export function mergeRecord(record, { paths, now = () => new Date().toISOString() }) {
  const page = pageFileNow(record.file);
  const file = path.join(paths.repo, page);
  const at = now();
  if (!existsSync(file)) return { state: "clash", at, file: page, note: "The page no longer exists in the repo." };
  const current = normalizeSource(readFileSync(file, "utf8"));
  if (hashSource(current) === record.textHash) return { state: "merged", at, file: page, note: "Her page was already in the repo." };
  let next;
  let note;
  if (hashSource(current) === record.baseHash) {
    next = record.text;
    note = "Her page, word for word.";
  } else {
    const merged = mergeThree(current, record.baseText, record.text);
    if (merged.conflicts > 0) return { state: "clash", at, file: page, note: `The repo changed the same lines since she started (${merged.conflicts} place${merged.conflicts === 1 ? "" : "s"}). Nothing written.` };
    next = merged.text;
    note = "Merged with changes made in the repo since she started.";
  }
  try {
    const parsed = parsePage(next, { file: page });
    if (parsed.id !== record.sceneId) throw new Error(`the page's id became ${parsed.id}`);
  } catch (err) {
    return { state: "clash", at, file: page, note: `The merged page would not read as a page (${err.message}). Nothing written.` };
  }
  writeFileSync(file, next);
  return { state: "merged", at, file: page, note };
}

/** Merge every harvested record the ledger has not settled, oldest first. */
export function mergePending({ paths, log = console.log, now }) {
  const ledger = readLedger(paths);
  const records = sortEdits([...harvestedRecords(paths).values()].map((t) => JSON.parse(t)));
  const results = [];
  for (const record of records) {
    if (SETTLED.includes(ledger.entries[record.id]?.state)) continue;
    const entry = mergeRecord(record, { paths, now });
    ledger.entries[record.id] = { ...entry, by: record.by, savedAt: record.at };
    results.push({ record, entry });
    log(`\n${entry.state === "merged" ? "MERGED" : "CLASH "}  ${entry.file}  (${record.id}, saved by ${record.by ?? "?"} at ${record.at})`);
    log(`        ${entry.note}`);
    const change = herChange(record.baseText, record.text);
    if (change) log(change.split("\n").map((l) => `        ${l}`).join("\n"));
  }
  // Rewritten only when something came home, so a quiet deploy leaves the ledger untouched.
  if (results.length) writeLedger(paths, ledger);
  return results;
}

/** The real sealer: tools/book/seal.mjs book-key, the one writer of a seal, against this repo. */
export function sealWithSealMjs(record, { paths }) {
  const run = spawnSync(process.execPath, [path.join(paths.repo, "tools", "book", "seal.mjs"), "book-key", record.sceneId, "--by", record.by ?? "Ingram", "--read-at", record.at, "--hash", record.sourceHash, "--record", record.id], { cwd: paths.repo, encoding: "utf8" });
  return { ok: run.status === 0, message: (run.stdout || run.stderr || "").trim() };
}

/**
 * Apply every seal home that the ledger has not settled, oldest first: if the page is still exactly the text she
 * sealed, `sealer` records it (by default seal.mjs); otherwise it is reported, and she reads and seals again.
 */
export function applySeals({ paths, log = console.log, sealer = sealWithSealMjs, now = () => new Date().toISOString() }) {
  const ledger = readLedger(paths);
  const seals = sortEdits([...harvestedSeals(paths).values()].map((t) => JSON.parse(t)));
  const results = [];
  for (const record of seals) {
    if (["sealed", "superseded", "withdrawn"].includes(ledger.entries[record.id]?.state)) continue;
    const page = pageFileNow(record.file);
    const file = path.join(paths.repo, page);
    const current = existsSync(file) ? hashSource(readFileSync(file, "utf8")) : null;
    let entry;
    if (current !== record.sourceHash) entry = { state: "clash", at: now(), file: page, note: "The page changed after it was sealed; it needs reading and sealing again." };
    else {
      const done = sealer(record, { paths });
      entry = done.ok ? { state: "sealed", at: now(), file: page, note: done.message || "Sealed." } : { state: "clash", at: now(), file: page, note: `The seal could not be recorded: ${done.message}` };
    }
    ledger.entries[record.id] = { ...entry, by: record.by, savedAt: record.at };
    results.push({ record, entry });
    log(`\n${entry.state === "sealed" ? "SEALED" : "NOT SEALED"}  ${page}  (${record.id}, by ${record.by ?? "?"} at ${record.at})\n        ${entry.note}`);
  }
  if (results.length) writeLedger(paths, ledger);
  return results;
}

/** Settle a clash her way: her page, word for word, over whatever the repo has. */
export function resolveHers(id, { paths, now = () => new Date().toISOString() }) {
  const name = `${id}.json`;
  const text = harvestedRecords(paths).get(name);
  if (!text) throw new Error(`No harvested edit ${id}.`);
  const record = JSON.parse(text);
  const page = pageFileNow(record.file);
  writeFileSync(path.join(paths.repo, page), record.text);
  const ledger = readLedger(paths);
  ledger.entries[id] = { state: "merged-hers", at: now(), file: page, note: "Settled her way: her page, word for word.", by: record.by, savedAt: record.at };
  writeLedger(paths, ledger);
  return record;
}

/** The guard: lines she wrote, in merged edits, that a page no longer has. */
export function checkReversions(paths) {
  const ledger = readLedger(paths);
  const merged = [...harvestedRecords(paths).values()].map((t) => JSON.parse(t)).filter((r) => ["merged", "merged-hers"].includes(ledger.entries[r.id]?.state));
  const byFile = new Map();
  for (const r of merged) byFile.set(pageFileNow(r.file), [...(byFile.get(pageFileNow(r.file)) ?? []), r]);
  const out = [];
  for (const [file, records] of byFile) {
    const full = path.join(paths.repo, file);
    const current = existsSync(full) ? readFileSync(full, "utf8") : "";
    for (const miss of missingHerLines(current, records)) out.push({ file, ...miss });
  }
  return out;
}

export function status(paths) {
  const ledger = readLedger(paths);
  const records = sortEdits([...harvestedRecords(paths).values()].map((t) => JSON.parse(t)));
  return records.map((r) => ({ id: r.id, file: pageFileNow(r.file), at: r.at, by: r.by, state: ledger.entries[r.id]?.state ?? "pending", lines: addedLines(r.baseText, r.text).length }));
}

/**
 * Step 0 of every deploy (tools/module-sync/deploy.mjs), beside her Scene Runner edits: her Book edits come home and
 * into the pages first, so the files a deploy sends already hold her words. An unreachable server is reported, not
 * fatal (her text is safe in storage/, and the Book shows it over whatever is deployed). Returns the guard's findings:
 * a deploy is refused while any line of hers is missing from a page.
 */
export async function bookEditsForDeploy({ dryRun = false, repoRoot = REPO, log = console.log, inbox = null } = {}) {
  const paths = pathsFor(repoRoot);
  if (!dryRun) {
    try {
      const source = inbox ?? serverInbox();
      const { fetched, problems } = await pullRecords({ inbox: source, paths });
      const seals = await pullSeals({ inbox: source, paths });
      for (const p of [...problems, ...seals.problems]) log(`  problem: ${p}`);
      const results = mergePending({ paths, log });
      // A seal is applied only to this repo (seal.mjs writes here); a scratch copy (a test) is merged but not sealed or built.
      const sealed = paths.repo === REPO ? applySeals({ paths, log }) : [];
      if ((results.some((r) => r.entry.state === "merged") || sealed.some((r) => r.entry.state === "sealed")) && paths.repo === REPO) await rebuild(log);
      log(fetched.length ? `  ${fetched.length} Book edit(s) of hers came home` : "  no new Book edits from Ingram");
    } catch (err) {
      log(`  could not pull Book edits (${err?.message ?? err}); her edits stay safe on the server and come home next time`);
    }
  }
  return { missing: checkReversions(paths) };
}

async function rebuild(log) {
  const { buildBook } = await import("./build.mjs");
  const { findings, failed } = await buildBook({ write: true });
  if (failed) {
    log("\nHer words are in the pages, but the Book no longer builds. Fix it on top of her words, never by undoing them:");
    for (const f of findings.filter((x) => x.level === "error")) log(`  ${f.file}${f.line ? `:${f.line}` : ""}  ${f.message}`);
  } else log("\nRebuilt data/book.");
  return !failed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const cmd = args[0] && !args[0].startsWith("--") ? args[0] : "pull";
  const paths = pathsFor();
  if (cmd === "pull") {
    let inbox;
    if (args.includes("--rig")) {
      const { MODULE_DIR } = await import("../playtest/paths.mjs");
      inbox = folderInbox(path.join(MODULE_DIR, "storage"));
    } else if (args.includes("--from")) inbox = folderInbox(path.resolve(args[args.indexOf("--from") + 1]));
    else inbox = serverInbox();
    const { fetched, problems, onServer } = await pullRecords({ inbox, paths });
    const seals = await pullSeals({ inbox, paths });
    console.log(`${onServer} Book edit(s) in ${inbox.describe}; ${fetched.length} new. ${seals.onServer} seal(s); ${seals.fetched.length} new.`);
    for (const p of [...problems, ...seals.problems]) console.log(`  problem: ${p}`);
    const results = mergePending({ paths });
    const sealed = applySeals({ paths });
    if (results.some((r) => r.entry.state === "merged") || sealed.some((r) => r.entry.state === "sealed")) await rebuild(console.log);
    const clashes = results.filter((r) => r.entry.state === "clash");
    if (clashes.length) console.log(`\n${clashes.length} clash(es). Settle each her way with: npm run book:edits -- resolve <id> --hers`);
    if (!results.length && !sealed.length) console.log("Nothing new to merge or seal.");
  } else if (cmd === "status") {
    const rows = status(paths);
    if (!rows.length) console.log("No Book edits have come home yet.");
    for (const r of rows) console.log(`${r.state.padEnd(11)} ${r.file}  ${r.id}  (${r.lines} line(s) of hers, ${r.by ?? "?"}, ${r.at})`);
  } else if (cmd === "resolve") {
    const id = args[1];
    if (!id || !args.includes("--hers")) {
      console.log("Usage: npm run book:edits -- resolve <id> --hers");
      process.exit(1);
    }
    const record = resolveHers(id, { paths });
    console.log(`Settled her way: ${pageFileNow(record.file)} is her page, word for word.`);
    await rebuild(console.log);
  } else if (cmd === "check") {
    const missing = checkReversions(paths);
    if (!missing.length) console.log("Every line Ingram wrote in a merged Book edit is still in the pages.");
    for (const m of missing) console.log(`MISSING  ${m.file}  (${m.record})\n         ${m.line}`);
    if (missing.length) process.exit(1);
  } else {
    console.log(`Unknown command "${cmd}". See the header of tools/book/edits.mjs.`);
    process.exit(1);
  }
}
