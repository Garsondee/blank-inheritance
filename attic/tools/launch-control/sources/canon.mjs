// Canon, read through the story tool's own libraries so the panel can never disagree with `story check` or the Timeline:
// the plan's scene rows, each written scene's text (for reading time and "changed since you read"), its re-read, the
// findings that name a scene, the plot's health and the merges waiting for her.
import fs from "node:fs";
import path from "node:path";

import { loadModel, checkModel } from "../../story/lib.mjs";
import { snapshot } from "../../story/snapshot.mjs";
import { health } from "../../../module/blank-inheritance/scripts/core/timeline-health.mjs";
import { flattenDocs, hashLines, proseWords, wordCount } from "../core/drift.mjs";
import { problemsByScene } from "../core/plan.mjs";

const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
};
const readText = (file) => {
  try {
    return fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  } catch {
    return null;
  }
};

/** The question set's version: the "version N" line at the top of canon/reread.md. */
export function rereadVersion(root) {
  const m = (readText(path.join(root, "canon", "reread.md")) || "").match(/^version (\d+)/m);
  return m ? Number(m[1]) : null;
}

/** A scene's re-read: "version N · re-read against `canon/reread.md` version M · date · by X · state: ...". */
export function parseReread(text) {
  if (!text) return null;
  const words = wordCount([{ t: text }]);
  const m = text.match(/version (\d+) · re-read against `?canon\/reread\.md`? version (\d+) · ([0-9-]+) · by (\w+) · state: ([^\n]+)/);
  if (!m) return { version: null, against: 0, date: null, by: null, state: null, words };
  return { version: Number(m[1]), against: Number(m[2]), date: m[3], by: m[4], state: m[5].trim(), words };
}

/** The refs a scene's beats make to its checks, fights and subsystems. */
export function refsOf(doc) {
  const refs = { challenges: new Set(), encounters: new Set(), subsystems: new Set() };
  const walk = (v) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== "object") return;
    for (const [k, x] of Object.entries(v)) {
      if (k === "challengeRef" && typeof x === "string") refs.challenges.add(x);
      else if (k === "encounterRef" && typeof x === "string") refs.encounters.add(x);
      else if (k === "subsystemRef" && typeof x === "string") refs.subsystems.add(x);
      else walk(x);
    }
  };
  walk(doc);
  return refs;
}

/** Every scene in canon with its text flattened and hashed, and the checks it refers to: id -> { lines, hash, words, scene, challenges }. */
export function readSceneDocs(model, root) {
  const docs = new Map();
  for (const s of model.scenes) {
    const related = [s.json];
    const challenges = {};
    const refs = refsOf(s.json);
    for (const [kind, set] of [["challenges", refs.challenges], ["encounters", refs.encounters], ["subsystems", refs.subsystems]]) {
      for (const ref of set) {
        const doc = readJson(path.join(root, "canon", kind, `${ref}.json`));
        if (!doc) continue;
        related.push(doc);
        if (kind === "challenges") challenges[ref] = doc;
      }
    }
    const lines = flattenDocs(related);
    docs.set(s.id, { lines, hash: hashLines(lines), words: proseWords(lines), scene: s.json, challenges });
  }
  return docs;
}

/** Where each scene's row sits in the chapter plans: id -> { path, line } (line is 1-based), for pointing at the place to fix. */
export function planRows(root) {
  const out = new Map();
  const dir = path.join(root, "canon", "plan");
  let names = [];
  try {
    names = fs.readdirSync(dir).filter((f) => /^chapter-\d+\.md$/.test(f)).sort();
  } catch {
    return out;
  }
  for (const name of names) {
    const lines = (readText(path.join(dir, name)) || "").split("\n");
    lines.forEach((line, i) => {
      const m = line.match(/^\|\s*\d+\s*\|[^|]*\|\s*`([^`]+)`\s*\|/);
      if (m && !out.has(m[1])) out.set(m[1], { path: `canon/plan/${name}`, line: i + 1 });
    });
  }
  return out;
}

export function readCanon(root) {
  const model = loadModel(root);
  const snap = snapshot(model, { root });
  const problems = checkModel(model);
  const { horizon, findings } = health(snap, {});
  const docs = readSceneDocs(model, root);
  const rereads = new Map();
  for (const s of model.scenes) {
    const reread = parseReread(readText(path.join(root, "canon", "scenes", `${s.id}.reread.md`)));
    if (reread) rereads.set(s.id, reread);
  }

  const decisionDate = new Map(snap.decisions.map((d) => [d.id, d.date]));
  const live = snap.merges.filter((m) => m.state === "live" && !m.undone);
  const waiting = live.filter((m) => !m.accepted);
  const dates = waiting.map((m) => decisionDate.get(m.record)).filter(Boolean).sort();

  return {
    now: snap.now,
    presentYear: snap.presentYear,
    rereadNow: rereadVersion(root),
    scenes: snap.scenes,
    docs,
    rereads,
    planAt: planRows(root),
    problems,
    byScene: problemsByScene(problems),
    health: { horizon, findings },
    merges: { total: live.length, waiting: waiting.length, accepted: live.length - waiting.length, oldest: dates[0] || null },
    books: snap.books.map((b) => ({ id: b.id, title: b.title, status: b.status, from: b.from, to: b.to })),
    chapters: snap.chapters.map((c) => ({ id: c.id, n: c.n, title: c.title, status: c.status, beats: (c.beats || []).length })),
    questions: snap.questions.map((q) => ({ id: q.id, title: q.title, roads: (q.roads || []).length })),
    counts: { facts: snap.facts.length, ideas: snap.ideas.length, decisions: snap.decisions.length },
  };
}

/** Just the scenes' text, for an action that needs one scene as it is now (marking it read, a diff). */
export function sceneDocsFor(root) {
  return readSceneDocs(loadModel(root), root);
}
