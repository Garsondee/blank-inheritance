// "Is everything safe?" as five lights with a sentence each. Pure: it takes what the probes printed.
//
// raw: {
//   git:      { available, uncommitted, ahead, behind, lastCommitDays, lastCommitText, branch } | null
//   deploy:   { upToDate, text } | null
//   autosync: { running, paused, text } | null
//   edits:    { waiting, clashes, text } | null            (her Scene Runner edits; the server probe, cached)
//   backup:   { decided, cardId }                          (bd card "where the board is backed up")
// }
const L = (id, label, light, text) => ({ id, label, light, text });

export function lightsOf(raw) {
  const lights = [];

  const git = raw.git;
  if (!git || git.available === false) lights.push(L("saved", "Saved", "grey", "Git did not answer."));
  else {
    const bits = [];
    if (git.uncommitted) bits.push(`${git.uncommitted} file${git.uncommitted === 1 ? "" : "s"} not committed`);
    if (git.ahead) bits.push(`${git.ahead} commit${git.ahead === 1 ? "" : "s"} not pushed`);
    if (git.behind) bits.push(`${git.behind} commit${git.behind === 1 ? "" : "s"} on the remote you do not have`);
    const old = git.lastCommitDays !== null && git.lastCommitDays >= 7;
    const light = !bits.length ? "green" : old && git.uncommitted ? "red" : "amber";
    lights.push(L("saved", "Saved", light, bits.length ? `${bits.join(", ")}. Last commit ${git.lastCommitText || "unknown"}.` : "Everything is committed and pushed."));
  }

  const dep = raw.deploy;
  const auto = raw.autosync;
  if (!dep) lights.push(L("deployed", "Server", "grey", "The deploy check did not answer."));
  else if (auto && auto.paused) lights.push(L("deployed", "Server", "red", "Auto-sync is paused, so changes are not reaching the server."));
  else if (auto && auto.running === false) lights.push(L("deployed", "Server", "red", "Auto-sync is not running, so changes are not reaching the server."));
  else lights.push(L("deployed", "Server", dep.upToDate ? "green" : "amber", dep.text));

  const ed = raw.edits;
  if (!ed) lights.push(L("edits", "Your edits", "grey", "Not checked just now."));
  else if (ed.clashes) lights.push(L("edits", "Your edits", "red", `${ed.clashes} of your Scene Runner edit${ed.clashes === 1 ? "" : "s"} clash with the repo and need settling.`));
  else if (ed.waiting) lights.push(L("edits", "Your edits", "amber", `${ed.waiting} of your Scene Runner edit${ed.waiting === 1 ? "" : "s"} not merged yet.`));
  else lights.push(L("edits", "Your edits", "green", ed.text || "Nothing of yours is waiting, and nothing has been overwritten."));

  const b = raw.backup;
  if (!b) lights.push(L("backup", "Backed up", "grey", "Not known."));
  else lights.push(L("backup", "Backed up", b.decided ? "green" : "amber", b.decided ? "The board has an off-machine backup." : `The board is not backed up off this machine yet (decision ${b.cardId || "pending"}).`));

  return lights;
}

/** The worst light among a set, for one summary dot. */
export function worstLight(lights) {
  for (const colour of ["red", "amber", "grey", "green"]) if (lights.some((l) => l.light === colour)) return colour;
  return "grey";
}
