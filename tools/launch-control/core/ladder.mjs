// The Ladder: eight plain yes/no questions about one scene, answered from the records that already exist (canon's plan, the
// re-read, the Sign-Off board, a playtest run, her read receipt). It invents no state of its own; it lines the signals up
// so that "is this scene ready to run?" has one honest answer and one named thing missing. Pure.
// Design: design/control-panel.md section 4.

export const RUNGS = Object.freeze([
  { key: "written", label: "Written", who: "claude", asks: "Is it rebuilt in canon?" },
  { key: "reread", label: "Re-read", who: "claude", asks: "Was it re-read against today's questions?" },
  { key: "checks", label: "Checks", who: "claude", asks: "Do the required checks pass?" },
  { key: "placed", label: "Placed", who: "you", asks: "Is it on the map, in a place you chose?" },
  { key: "seams", label: "Seams", who: "claude", asks: "Does it enter, leave and tell its facts cleanly?" },
  { key: "run", label: "Run", who: "both", asks: "Was it played in Foundry since it last changed?" },
  { key: "read", label: "Read", who: "you", asks: "Have you read it?" },
  { key: "unchanged", label: "Unchanged", who: "you", asks: "Is it still what you read?" },
]);

/** What a scene must have before it is ready to run, until she decides otherwise (bd card bi-bm3.1). */
export const DEFAULT_REQUIRED = Object.freeze(["written", "reread", "checks", "placed", "seams", "read", "unchanged"]);

const R = (state, why) => ({ state, why });

/**
 * Answer the eight questions for one scene.
 * input: { plan: { state }, reread: { against } | null, rereadNow, signoff: { requiredFail, sited } | null,
 *          seam: { state, why } | null, run: { at } | null, receipt: { hash, at } | null, hash, required }
 */
export function evaluateLadder(input) {
  const { plan, reread = null, rereadNow = null, signoff = null, seam = null, run = null, receipt = null, hash = null } = input;
  const required = input.required ?? DEFAULT_REQUIRED;
  const state = plan?.state ?? "unwritten";
  const isWritten = state === "awaiting-read" || state === "approved";
  const rungs = {};

  if (isWritten) rungs.written = R("ok", state === "approved" ? "Rebuilt in canon and approved." : "Rebuilt in canon.");
  else if (state === "old-draft") rungs.written = R("warn", "Only the old draft exists, and it still runs in Foundry.");
  else rungs.written = R("todo", "Not written yet.");

  rungs.reread = !isWritten
    ? R("na", "Not written yet.")
    : !reread
      ? R("todo", "There is no re-read on file.")
      : rereadNow && reread.against < rereadNow
        ? R("warn", `Re-read against the questions at version ${reread.against}; they are now at version ${rereadNow}.`)
        : R("ok", `Re-read against version ${reread.against}.`);

  rungs.checks = !isWritten
    ? R("na", "Not written yet.")
    : !signoff
      ? R("todo", "The Sign-Off board does not list it yet.")
      : signoff.requiredFail > 0
        ? R("fail", `${signoff.requiredFail} required check${signoff.requiredFail === 1 ? "" : "s"} failing.`)
        : R("ok", "No required check failing.");

  rungs.placed = !isWritten
    ? R("na", "Not written yet.")
    : !signoff
      ? R("todo", "The Sign-Off board does not list it yet.")
      : signoff.sited
        ? R("ok", "It has a place on the map, or is off it on purpose.")
        : R("fail", "It has no place on the map yet.");

  rungs.seams = !isWritten ? R("na", "Not written yet.") : seam ? R(seam.state, seam.why) : R("todo", "Its hand-offs have not been checked.");

  rungs.run = !isWritten ? R("na", "Not written yet.") : run ? R("ok", `Played in Foundry on ${String(run.at).slice(0, 10)}.`) : R("todo", "Not played in Foundry yet.");

  rungs.read = !isWritten
    ? R("na", "Not written yet.")
    : state === "approved" || receipt
      ? R("ok", receipt ? `You read it on ${String(receipt.at).slice(0, 10)}.` : "You approved it.")
      : R("todo", "Waiting for your read.");

  rungs.unchanged = !isWritten
    ? R("na", "Not written yet.")
    : receipt && hash
      ? receipt.hash === hash
        ? R("ok", "Still exactly what you read.")
        : R("warn", "It has changed since you read it.")
      : state === "approved"
        ? R("warn", "Approved before changes were being watched. Mark it read to start watching.")
        : R("na", "Nothing to compare until you read it.");

  // What exactly is wrong, where the records say: the failing checks in their own words, and each hand-off that does not hold.
  const failing = signoff?.failing ?? [];
  if (rungs.checks.state === "fail" && failing.length) rungs.checks.items = failing.map((f) => ({ tag: f.id, pass: f.pass, text: f.detail, state: "fail" }));
  if (seam && rungs.seams.state !== "ok") {
    const bad = [...(seam.ins || []), ...(seam.outs || []), ...(seam.notes || [])].filter((x) => x.state !== "ok");
    if (bad.length) rungs.seams.items = bad.map((x) => ({ text: x.why, scene: x.id && !String(x.id).startsWith("group:") ? x.id : null, state: x.state }));
  }

  // A rung that cannot be judged yet ("na": it waits on an earlier one) is not what is missing; the earlier one is.
  const missing = required.filter((k) => rungs[k]?.state !== "ok" && rungs[k]?.state !== "na");
  const ready = required.every((k) => rungs[k]?.state === "ok");
  const lit = required.filter((k) => rungs[k]?.state === "ok").length;
  const step = missing.length ? nextStep(missing[0], rungs[missing[0]]) : null;
  return { rungs, required: [...required], missing, lit, ready, step };
}

/** Who does the first missing thing, and what it is, in one line. */
export function nextStep(key, rung) {
  const meta = RUNGS.find((r) => r.key === key);
  const who = meta?.who ?? "claude";
  const say = {
    written: "rebuild the scene in canon",
    reread: "re-read it against the current questions",
    checks: rung?.why ? `clear the failing checks (${rung.why.toLowerCase().replace(/\.$/, "")})` : "clear the failing checks",
    placed: "choose its place on the map",
    seams: rung?.why ? `fix the hand-off: ${rung.why.replace(/\.$/, "")}` : "check its hand-offs",
    run: "play it once in Foundry",
    read: "read it",
    unchanged: "read what changed, then mark it read again",
  }[key];
  const who2 = { you: "You", claude: "Claude", both: "Both of you" }[who];
  return { rung: key, who, text: `${who2}: ${say}.` };
}

/** One word for how a rung looks, for the marks in a list. */
export const MARK = Object.freeze({ ok: "●", warn: "◐", fail: "✕", todo: "○", na: "·" });
