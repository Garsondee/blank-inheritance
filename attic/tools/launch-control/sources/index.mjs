// Read the world once: start the programs that take time, do the in-process reading while they run, and join them.
// A source that fails is recorded in `errors` and replaced by an empty answer, so the panel still draws; only Beads is
// essential (without the cards there is nothing to say), and its failure is the caller's to show.
import path from "node:path";

import { listCards, readyIds } from "./beads.mjs";
import { readCanon } from "./canon.mjs";
import { readAutosync, readDeploy, readEdits, readGit } from "./safety.mjs";
import { readSignoff } from "./signoff.mjs";
import { readTimeline } from "./timeline.mjs";
import { run as defaultRun } from "./run.mjs";
import { readState, stateFile } from "../core/state.mjs";
import { localIsoNow } from "../core/time.mjs";

export const EMPTY_CANON = Object.freeze({
  now: { chapter: 1 },
  presentYear: null,
  rereadNow: null,
  scenes: [],
  docs: new Map(),
  rereads: new Map(),
  problems: [],
  byScene: new Map(),
  health: { horizon: null, findings: [] },
  merges: { total: 0, waiting: 0, accepted: 0, oldest: null },
  books: [],
  chapters: [],
  questions: [],
  counts: { facts: 0, ideas: 0, decisions: 0 },
});

export async function gather({ root, run = defaultRun, now = localIsoNow(), timelinePort } = {}) {
  const errors = [];
  const safely = (label, fn, fallback) => {
    try {
      return fn();
    } catch (e) {
      errors.push(`${label}: ${e.message}`);
      return fallback;
    }
  };
  const soon = (label, promise, fallback) => promise.catch((e) => { errors.push(`${label}: ${e.message}`); return fallback; });

  // The programs first, so they run while the in-process reading blocks.
  const pCards = listCards({ run, root });
  const pReady = readyIds({ run, root });
  const pGit = soon("git", readGit({ run, root }), null);
  const pDeploy = soon("deploy", readDeploy({ run, root }), null);
  const pAuto = soon("autosync", readAutosync({ run, root }), null);
  const pTimeline = soon("timeline", readTimeline({ port: timelinePort }), { running: false, pages: 0, viewing: null });

  const canon = safely("canon", () => readCanon(root), EMPTY_CANON);
  const signoff = safely("signoff", () => readSignoff(), { rows: new Map(), legs: new Map(), totals: {}, checklistVersion: null });
  const edits = safely("edits", () => readEdits(root), null);
  const state = readState(stateFile(root));

  const [cards, ready, git, deploy, autosync, timeline] = await Promise.all([pCards, pReady, pGit, pDeploy, pAuto, pTimeline]);
  return { now, root: path.resolve(root), cards, readyIds: ready, canon, signoff, git, deploy, autosync, edits, timeline, state, errors };
}
