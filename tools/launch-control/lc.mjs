#!/usr/bin/env node
// Launch Control's command line (design/control-panel.md). The mod calls this; so can anyone.
//
//   node tools/launch-control/lc.mjs snapshot            everything the panel draws, as JSON
//   node tools/launch-control/lc.mjs line                one line: where things stand
//   node tools/launch-control/lc.mjs session-start       the few lines a new session starts with (the SessionStart hook runs it)
//   node tools/launch-control/lc.mjs context [--scenes]  a plain-text brief for Claude: start any session with this
//   node tools/launch-control/lc.mjs scene <id>          one scene to read: Markdown, its rolls, and what changed since she read it
//   node tools/launch-control/lc.mjs find <words>        where does it live: people, places, scenes, facts, questions, cards
//   node tools/launch-control/lc.mjs act <name> [json]   do one allow-listed thing (json from the argument, or stdin with --stdin)
//   node tools/launch-control/lc.mjs actions             list the actions
//   node tools/launch-control/lc.mjs doctor              each source, and how long it took
//
// Every command prints JSON except `line`, `context` and `doctor`. A failure is { ok: false, error } and exit code 1.
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ACTIONS, act } from "./actions.mjs";
import { buildSnapshot } from "./core/snapshot.mjs";
import { readerMarkdown, rollsOf } from "./core/reader.mjs";
import { diffLines, summariseDiff } from "./core/drift.mjs";
import { loadReceiptLines } from "./core/state.mjs";
import { localIsoNow } from "./core/time.mjs";
import { contextText, sessionStartText } from "./core/context.mjs";
import { findIn } from "./core/find.mjs";
import { gather } from "./sources/index.mjs";
import { listCards } from "./sources/beads.mjs";
import { sceneDocsFor } from "./sources/canon.mjs";
import { run } from "./sources/run.mjs";
import { loadModel } from "../story/lib.mjs";
import { snapshot as canonSnapshot } from "../story/snapshot.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const cmd = args[0];

const out = (value) => process.stdout.write(`${typeof value === "string" ? value : JSON.stringify(value)}\n`);
const flag = (name) => args.includes(name);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const root = path.resolve(opt("--root") || ROOT);

async function readStdin() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}

async function snapshotNow() {
  const input = await gather({ root });
  return { input, snapshot: { ...buildSnapshot(input), errors: input.errors } };
}

try {
  if (cmd === "snapshot") {
    const { snapshot } = await snapshotNow();
    out(snapshot);
  } else if (cmd === "line") {
    const { snapshot } = await snapshotNow();
    out(snapshot.line);
  } else if (cmd === "context") {
    const { snapshot } = await snapshotNow();
    out(contextText(snapshot, { scenes: flag("--scenes") }));
  } else if (cmd === "session-start") {
    const { snapshot } = await snapshotNow();
    out(sessionStartText(snapshot));
  } else if (cmd === "scene") {
    const id = args[1];
    const doc = sceneDocsFor(root).get(id);
    if (!doc) {
      out({ ok: false, error: `Scene ${id} is not in canon, so there is nothing to read.` });
      process.exit(1);
    }
    const before = loadReceiptLines(root, id);
    const ops = before ? diffLines(before, doc.lines) : null;
    out({
      ok: true,
      id,
      reader: readerMarkdown(doc.scene, doc.challenges),
      rolls: rollsOf(doc.scene, doc.challenges),
      changes: ops ? { summary: summariseDiff(ops), ops: ops.slice(0, 60), more: Math.max(0, ops.length - 60) } : null,
    });
  } else if (cmd === "act") {
    const name = args[1];
    let payload = {};
    const raw = flag("--stdin") ? await readStdin() : args[2];
    if (raw && raw.trim()) payload = JSON.parse(raw);
    const docsOnce = (() => {
      let cache = null;
      return (id) => (cache ??= sceneDocsFor(root)).get(id) || null;
    })();
    const result = await act(name, payload, { root, run, now: localIsoNow(), docs: docsOnce });
    out(result);
    if (!result.ok) process.exitCode = 1;
  } else if (cmd === "find") {
    const query = args.slice(1).filter((a) => !a.startsWith("--")).join(" ");
    const snap = canonSnapshot(loadModel(root), { root });
    const cards = await listCards({ run, root }).catch(() => []);
    out({ ok: true, query, hits: findIn(query, { cards, scenes: snap.scenes, entities: snap.entities, facts: snap.facts, questions: snap.questions, ideas: snap.ideas }) });
  } else if (cmd === "actions") {
    out(ACTIONS);
  } else if (cmd === "doctor") {
    const t0 = Date.now();
    const input = await gather({ root });
    out(`gather: ${Date.now() - t0} ms; ${input.cards.length} cards, ${input.canon.scenes.length} plan scenes, ${input.signoff.rows.size} sign-off rows`);
    out(input.errors.length ? `problems:\n- ${input.errors.join("\n- ")}` : "no source failed");
    const t1 = Date.now();
    const snap = buildSnapshot(input);
    out(`build: ${Date.now() - t1} ms; ${JSON.stringify(snap).length} bytes of snapshot`);
  } else {
    out("Usage: lc.mjs snapshot | line | context | scene <id> | act <name> [json] [--stdin] | actions | doctor   [--root <dir>]");
    process.exitCode = 1;
  }
} catch (e) {
  out({ ok: false, error: e.message });
  process.exitCode = 1;
}
