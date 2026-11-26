// The only things the panel can change, and the guards on them.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { ACTIONS, act } from "../../tools/launch-control/actions.mjs";
import { loadReceiptLines, readState, stateFile } from "../../tools/launch-control/core/state.mjs";

const NOW = "2026-10-19T22:30:00.000Z";

function world(docs = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lc-act-"));
  const calls = [];
  const run = async (cmd, args, opts) => {
    calls.push({ cmd, args, env: opts?.env, cwd: opts?.cwd });
    return { code: 0, stdout: args[0] === "create" ? "bi-new.1\n" : "done\n", stderr: "" };
  };
  const ctx = { root, run, now: NOW, docs: (id) => docs[id] || null };
  return { root, calls, ctx, state: () => readState(stateFile(root)) };
}

const DOC = { hash: "h1", lines: [{ k: "title", t: "Assembly" }, { k: "intro.readAloud", t: "It smells of polish." }] };

test("marking a scene read keeps its hash in the state and its lines apart; a diff then shows what changed", async () => {
  const w = world({ "episode-c1e1--assembly": DOC });
  const r = await act("read-scene", { id: "episode-c1e1--assembly" }, w.ctx);
  assert.deepEqual(r, { ok: true, id: "episode-c1e1--assembly", hash: "h1" });
  assert.deepEqual(w.state().receipts["episode-c1e1--assembly"], { hash: "h1", at: NOW });
  assert.equal(loadReceiptLines(w.root, "episode-c1e1--assembly").length, 2);

  const same = await act("diff", { id: "episode-c1e1--assembly" }, w.ctx);
  assert.equal(same.hasReceipt, true);
  assert.deepEqual(same.ops, []);

  w.ctx.docs = () => ({ hash: "h2", lines: [{ k: "title", t: "Assembly" }, { k: "intro.readAloud", t: "It smells of floor polish." }, { k: "outro.endsWhen", t: "Vetch leaves." }] });
  const changed = await act("diff", { id: "episode-c1e1--assembly" }, w.ctx);
  assert.equal(changed.summary.reworded, 1);
  assert.equal(changed.summary.added, 1);
  assert.equal(changed.ops.length, 3);
  assert.equal((await act("diff", { id: "episode-c1e1--other" }, { ...w.ctx, docs: () => DOC })).hasReceipt, false);
});

test("a scene that is not in canon cannot be marked read or run, and a bad id is refused", async () => {
  const w = world();
  assert.match((await act("read-scene", { id: "episode-c1e1--ghost" }, w.ctx)).error, /not in canon/);
  assert.match((await act("ran-scene", { id: "episode-c1e1--ghost" }, w.ctx)).error, /not in canon/);
  assert.match((await act("read-scene", { id: "../../etc/passwd" }, w.ctx)).error, /not a scene id/);
  assert.equal(fs.existsSync(stateFile(w.root)), false);
});

test("a run is remembered against the version that was played", async () => {
  const w = world({ s1: DOC });
  await act("ran-scene", { id: "s1" }, w.ctx);
  assert.deepEqual(w.state().runs.s1, { hash: "h1", at: NOW });
});

test("today's three, ticks, parking, putting off and hand-off notes", async () => {
  const w = world();
  assert.deepEqual(await act("today-set", { ids: ["bi-1", "bi-2"] }, w.ctx), { ok: true });
  await act("today-tick", { id: "bi-1" }, w.ctx);
  assert.deepEqual(w.state().today, { date: "2026-10-19", ids: ["bi-1", "bi-2"], done: ["bi-1"] });
  await act("today-tick", { id: "bi-1", done: false }, w.ctx);
  assert.deepEqual(w.state().today.done, []);
  assert.match((await act("today-set", { ids: ["--force"] }, w.ctx)).error, /not a card id/);

  const parked = await act("park", { text: "ask about the mayor" }, w.ctx);
  assert.equal(parked.parked.id, "p1");
  assert.match((await act("park", { text: "  " }, w.ctx)).error, /nothing to park/);
  await act("park-done", { id: "p1" }, w.ctx);
  assert.equal(w.state().parked[0].done, true);
  assert.match((await act("park-done", { id: "p9" }, w.ctx)).error, /no parked thought/);

  assert.deepEqual(await act("snooze", { id: "bi-1", days: 3 }, w.ctx), { ok: true, until: "2026-10-22" });
  assert.equal((await act("snooze", { id: "bi-1", days: 999 }, w.ctx)).until, "2026-12-18");
  assert.equal((await act("snooze", { id: "bi-1", until: "2026-11-01" }, w.ctx)).until, "2026-11-01");
  await act("unsnooze", { id: "bi-1" }, w.ctx);
  assert.equal(w.state().snoozed["bi-1"], undefined);

  await act("handoff", { text: "Stopped at the Errand's place." }, w.ctx);
  assert.equal(w.state().handoff[0].by, "claude");
  assert.match((await act("handoff", { text: " " }, w.ctx)).error, /needs words/);
  await act("focus", { id: "episode-c1e1--assembly", title: "Assembly" }, w.ctx);
  assert.equal(w.state().focus.title, "Assembly");
  await act("focus", {}, w.ctx);
  assert.equal(w.state().focus, null);
});

test("briefs: a thin one is refused with what is missing; a full one is stored, answered and dismissed", async () => {
  const w = world();
  const thin = await act("brief-post", { kind: "decision", title: "Who is Taka?" }, w.ctx);
  assert.equal(thin.ok, false);
  assert.ok(thin.missing.length >= 4);
  assert.deepEqual(w.state().briefs, []);

  const posted = await act("brief-post", { kind: "notice", title: "FYI", text: "Merged the QC reports." }, w.ctx);
  assert.equal(posted.brief.id, "b1");
  const answered = await act("brief-answer", { id: "b1" }, w.ctx);
  assert.equal(answered.ok, true);
  assert.equal(w.state().briefs[0].status, "answered");
  assert.match((await act("brief-answer", { id: "b1" }, w.ctx)).error, /already answered/);
  await act("brief-post", { kind: "notice", title: "Another", text: "x" }, w.ctx);
  await act("brief-dismiss", { id: "b2" }, w.ctx);
  assert.equal(w.state().briefs[1].status, "dismissed");
});

test("settings are validated before they are kept", async () => {
  const w = world();
  assert.deepEqual((await act("config-set", { key: "minutesPerDay", value: 45 }, w.ctx)).value, 45);
  assert.equal(w.state().config.minutesPerDay, 45);
  assert.match((await act("config-set", { key: "minutesPerDay", value: -5 }, w.ctx)).error, /positive/);
  assert.match((await act("config-set", { key: "daysPerWeek", value: 9 }, w.ctx)).error, /at most 7/);
  assert.match((await act("config-set", { key: "secret", value: 1 }, w.ctx)).error, /not a setting/);
  assert.match((await act("config-set", { key: "required", value: ["written", "nonsense"] }, w.ctx)).error, /ladder rungs/);
  assert.deepEqual((await act("config-set", { key: "required", value: ["written", "read"] }, w.ctx)).value, ["written", "read"]);
  assert.equal((await act("config-set", { key: "required", value: [] }, w.ctx)).value.length, 7);
});

test("card actions run bd with explicit arguments, as the person who pressed", async () => {
  const w = world();
  await act("card-close", { id: "bi-bm3.12", reason: "Read; it is good." }, w.ctx);
  await act("card-claim", { id: "bi-cl.2" }, w.ctx);
  await act("card-comment", { id: "bi-bm3.1", text: "Option B, but older." }, w.ctx);
  await act("card-handback", { id: "bi-dah.2", to: "claude", note: "You choose." }, w.ctx);
  const [close, claim, comment, handback, handbackNote] = w.calls;
  assert.deepEqual(close.args, ["close", "bi-bm3.12", "--reason=Read; it is good."]);
  assert.equal(close.env.BEADS_ACTOR, "Ingram Blakelock");
  assert.deepEqual(claim.args, ["update", "bi-cl.2", "--claim"]);
  assert.equal(claim.env.BEADS_ACTOR, "Claude");
  assert.deepEqual(comment.args, ["comments", "add", "bi-bm3.1", "Option B, but older."]);
  assert.deepEqual(handback.args, ["update", "bi-dah.2", "--assignee", "Claude"]);
  assert.deepEqual(handbackNote.args, ["comments", "add", "bi-dah.2", "You choose."]);
  assert.ok(w.calls.every((c) => c.cmd === "bd" && c.cwd === w.root));
});

test("no id, title or reason can become a flag or a shell command", async () => {
  const w = world();
  for (const id of ["--force", "-h", "bi-1; rm -rf /", "bi 1", "", undefined, "BI-1", "bi-1/../x"]) {
    const r = await act("card-close", { id, reason: "x" }, w.ctx);
    assert.equal(r.ok, false, `id ${JSON.stringify(id)} should be refused`);
  }
  assert.equal(w.calls.length, 0);
  assert.match((await act("card-close", { id: "bi-1", reason: " " }, w.ctx)).error, /with a reason/);
  assert.match((await act("card-comment", { id: "bi-1", text: "" }, w.ctx)).error, /needs words/);
  await act("card-create", { title: "--assignee=evil", type: "task" }, w.ctx);
  assert.ok(w.calls[0].args.includes("--title=--assignee=evil"));
  assert.ok(!w.calls[0].args.includes("--assignee=evil"));
});

test("a new card is hers (labelled human) or Claude's, under a parent, and returns its id", async () => {
  const w = world();
  const hers = await act("card-create", { title: "Look at the harbour map", parent: "bi-bm3", priority: 1, description: "Because." }, w.ctx);
  assert.deepEqual(hers, { ok: true, id: "bi-new.1" });
  assert.deepEqual(w.calls[0].args, ["create", "--title=Look at the harbour map", "--type", "task", "--priority", "1", "--silent", "--parent", "bi-bm3", "--assignee", "Ingram Blakelock", "--description=Because.", "--labels", "human"]);
  await act("card-create", { title: "Fix it", to: "claude", by: "claude", type: "bug", priority: 9 }, w.ctx);
  const mine = w.calls[1];
  assert.deepEqual(mine.args.slice(0, 7), ["create", "--title=Fix it", "--type", "bug", "--priority", "4", "--silent"]);
  assert.ok(!mine.args.includes("human"));
  assert.equal(mine.env.BEADS_ACTOR, "Claude");
  assert.match((await act("card-create", { title: " " }, w.ctx)).error, /needs a title/);
});

test("a bd failure comes back as a plain error, not an exception", async () => {
  const w = world();
  w.ctx.run = async () => ({ code: 1, stdout: "", stderr: "Error: no issue found matching bi-zzz\nstack..." });
  const r = await act("card-close", { id: "bi-zzz", reason: "x" }, w.ctx);
  assert.deepEqual(r, { ok: false, error: "bd close failed: Error: no issue found matching bi-zzz" });
});

test("an unknown action is an error, and every listed action is handled", async () => {
  const w = world();
  assert.match((await act("delete-everything", {}, w.ctx)).error, /no action called/);
  for (const name of ACTIONS) {
    const r = await act(name, {}, w.ctx);
    assert.doesNotMatch(String(r.error), /no action called/, name);
  }
});

test("answering a decision brief returns the message that goes back to Claude, with her words quoted", async () => {
  const w = world();
  const full = {
    kind: "decision", title: "Who is Taka?", where: "Chapter 3", fixed: "He is warm.", whyNow: "Chapter 3 needs him.",
    options: [
      { key: "a", label: "Senior cadet", short: "s", medium: "m", long: "l", ifPlayersDeviate: "d" },
      { key: "b", label: "Veteran", short: "s", medium: "m", long: "l", ifPlayersDeviate: "d" },
    ],
    recommendation: { key: "a", why: "Personal stakes." },
  };
  assert.equal((await act("brief-post", full, w.ctx)).ok, true);
  const r = await act("brief-answer", { id: "b1", choice: "b", words: "Older, and tired." }, w.ctx);
  assert.equal(r.ok, true);
  assert.match(r.message, /She chose option b: Veteran\./);
  assert.match(r.message, /> Older, and tired\./);
});

test("the Timeline is started once, and only if it is not already running", async () => {
  const w = world();
  let started = 0;
  w.ctx.startTimeline = () => { started += 1; };
  w.ctx.sleep = async () => {};
  // nothing listens on this port, so it never comes up
  const r = await act("timeline-start", { port: 59999 }, w.ctx);
  assert.equal(started, 1);
  assert.equal(r.ok, false);
  assert.match(r.error, /did not start in time/);
});
