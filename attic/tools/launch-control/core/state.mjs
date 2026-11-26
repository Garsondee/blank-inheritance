// The small amount of state that is hers and ours, in one JSON file written only here (harvest/launch-control/state.json):
// Today's three, read receipts, parked thoughts, put-off items, decision briefs, the current focus, hand-off notes and the
// few settings. Writes are atomic (a temp file, then a rename) and every change goes through `mutate`, so two writers
// (the pane and a command line) cannot lose each other's work.
import fs from "node:fs";
import path from "node:path";

export const STATE_VERSION = 1;

export const emptyState = () => ({
  v: STATE_VERSION,
  today: { date: "", ids: [], done: [] },
  receipts: {},
  runs: {},
  parked: [],
  snoozed: {},
  briefs: [],
  focus: null,
  handoff: [],
  worries: [],
  config: {},
});

export const stateFile = (root) => path.join(root, "harvest", "launch-control", "state.json");

/** Read the state, filling anything missing; a missing or damaged file is an empty state (never an error). */
export function readState(file) {
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    return { ...emptyState(), ...raw, today: { ...emptyState().today, ...(raw.today || {}) }, config: { ...(raw.config || {}) } };
  } catch {
    return emptyState();
  }
}

/** Write atomically. */
export function writeState(file, state) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`);
  fs.renameSync(tmp, file);
}

/** Read, change, write. `fn` gets the state and may return a replacement; the new state is returned. */
export function mutate(file, fn) {
  const state = readState(file);
  const next = fn(state) || state;
  writeState(file, next);
  return next;
}

/** Today's plan, reset when the date has moved on. */
export function todayOf(state, today) {
  return state.today.date === today ? state.today : { date: today, ids: [], done: [] };
}

export function setToday(state, today, ids) {
  state.today = { date: today, ids: [...new Set(ids)].slice(0, 3), done: [] };
  return state;
}

export function tickToday(state, today, id, isDone = true) {
  const t = todayOf(state, today);
  const done = new Set(t.done);
  if (isDone) done.add(id);
  else done.delete(id);
  state.today = { ...t, done: [...done] };
  return state;
}

export function park(state, text, at) {
  const t = String(text || "").trim();
  if (!t) throw new Error("There is nothing to park.");
  const id = `p${state.parked.length ? Math.max(...state.parked.map((p) => Number(p.id.slice(1)) || 0)) + 1 : 1}`;
  state.parked.push({ id, text: t, at, done: false });
  return state;
}

export function snooze(state, id, untilDay) {
  state.snoozed[id] = untilDay;
  return state;
}

export function handoff(state, text, at, by = "claude") {
  state.handoff = [...state.handoff, { text: String(text).trim(), at, by }].slice(-20);
  return state;
}

/** Remember that she read this version of a scene. The lines are kept apart (reads/<id>.json) so the state stays small. */
export function receiptFile(root, sceneId) {
  return path.join(root, "harvest", "launch-control", "reads", `${sceneId}.json`);
}

export function saveReceipt(root, state, sceneId, { hash, at, lines }) {
  state.receipts[sceneId] = { hash, at };
  const file = receiptFile(root, sceneId);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify({ sceneId, hash, at, lines })}\n`);
  return state;
}

/** Remember that this version of a scene was played in Foundry. */
export function markRun(state, sceneId, hash, at) {
  state.runs[sceneId] = { hash, at };
  return state;
}

export function loadReceiptLines(root, sceneId) {
  try {
    return JSON.parse(fs.readFileSync(receiptFile(root, sceneId), "utf8")).lines || [];
  } catch {
    return null;
  }
}
