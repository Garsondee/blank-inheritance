// What she is worried about, each with a light and one sentence of evidence. Seeded from her own words (2026-10-18, 2026-10-14,
// 2026-10-06); she can add more. A light is only ever computed from facts the engine can see, and says "grey" when it cannot.
// Pure. Design: design/control-panel.md section 7.

const W = (id, label, light, evidence, tab) => ({ id, label, light, evidence, tab });

/**
 * facts: {
 *   definition: { decided, cardId, required },
 *   scenes:     { total, ready, seamFail, seamWarn },       written scenes of the episodes in focus
 *   buffer:     { sessions, target, met, readyScenes },
 *   pace:       [{ gate, fits, ratio, slackDays, line }],
 *   lights:     [{ id, light, text }],
 *   daysToFirstSession: number | null,
 * }
 */
export function worriesOf(facts, custom = []) {
  const { definition, scenes, buffer, pace, lights, daysToFirstSession } = facts;
  const light = (id) => lights.find((l) => l.id === id);
  const out = [];

  out.push(
    definition.decided
      ? W("done", "I don't know what DONE looks like", "green", `Decided: a scene is ready when ${definition.required.length} things are true of it.`, "scenes")
      : W("done", "I don't know what DONE looks like", "amber", `Proposed: ${definition.required.length} things must be true of a scene (Written, Re-read, Checks, Placed, Seams, Read, Unchanged). It is your call (${definition.cardId || "a decision card"}).`, "scenes"),
  );

  if (scenes.written === 0) out.push(W("bad-scene", "A bad scene or seam will wreck a session", "grey", "No written scenes to check yet.", "scenes"));
  else {
    const bad = scenes.seamFail;
    out.push(
      W(
        "bad-scene",
        "A bad scene or seam will wreck a session",
        bad ? "red" : scenes.ready === scenes.written ? "green" : "amber",
        `${scenes.ready} of ${scenes.written} written scenes are ready to run${bad ? `; ${bad} hand-off${bad === 1 ? " is" : "s are"} broken` : scenes.seamWarn ? `; ${scenes.seamWarn} hand-off${scenes.seamWarn === 1 ? " has" : "s have"} a note` : ""}.`,
        "scenes",
      ),
    );
  }

  const nearly = daysToFirstSession !== null && daysToFirstSession <= 45;
  out.push(W("burnout", "I'll burn out feeding the table", buffer.met ? "green" : buffer.sessions < 1 && nearly ? "red" : "amber", `${buffer.readyScenes} ready scene${buffer.readyScenes === 1 ? "" : "s"} = about ${buffer.sessions} session${buffer.sessions === 1 ? "" : "s"} ahead of the table; the target is ${buffer.target}.`, "home"));

  const e = light("edits");
  out.push(W("edits", "My own edits get overwritten", e?.light ?? "grey", e?.text ?? "Not checked just now.", "home"));

  const saved = light("saved");
  const backup = light("backup");
  const lostLight = [saved?.light, backup?.light].includes("red") ? "red" : [saved?.light, backup?.light].includes("amber") ? "amber" : [saved?.light, backup?.light].includes("grey") ? "grey" : "green";
  out.push(W("lost", "Work will be lost", lostLight, [saved?.text, backup?.text].filter(Boolean).join(" "), "home"));

  const s = light("deployed");
  out.push(W("server", "The server is not what I think it is", s?.light ?? "grey", s?.text ?? "Not checked just now.", "home"));

  out.push(
    W(
      "lost-players",
      "Players get lost between scenes",
      scenes.written === 0 ? "grey" : scenes.seamFail ? "red" : scenes.seamWarn ? "amber" : "green",
      scenes.written === 0 ? "No written scenes to check yet." : `${scenes.seamFail} broken and ${scenes.seamWarn} noted hand-off${scenes.seamFail + scenes.seamWarn === 1 ? "" : "s"} across ${scenes.written} written scenes.`,
      "scenes",
    ),
  );

  const last = pace[pace.length - 1];
  if (last) out.push(W("too-much", "It is just too much", !last.fits ? "red" : last.ratio > 0.7 ? "amber" : "green", last.line, "queue"));
  // With no dated gate there is no pace to measure, but the worry stays hers to see (Ingram, 25 November: "Do not worry
  // about exactly when things will start any more", and the launch dates were cleared).
  else out.push(W("too-much", "It is just too much", "grey", "No start date is set, so there is no pace to measure yet.", "queue"));

  for (const c of custom) out.push(W(c.id, c.label, "grey", c.note || "Yours. No check is attached yet; say what would settle it.", "home"));
  return out;
}
