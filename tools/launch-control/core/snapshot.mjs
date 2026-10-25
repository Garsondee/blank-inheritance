// Put everything the sources found into the one document the panel draws. Pure: same inputs, same snapshot, so a test can
// pin every number the panel shows. Design: design/control-panel.md sections 3 to 8.
import { DEFAULT_CONFIG, bufferFor, gatesFrom, paceFor } from "./pace.mjs";
import { CLAUDE, INGRAM, ROADS, indexCards, isOpen, isWork, kindOf, readMinutesFor, readyForClaude, roadOf } from "./cards.mjs";
import { DEFAULT_REQUIRED, RUNGS, evaluateLadder } from "./ladder.mjs";
import { kindOfScene, parsePlanNote, seamsOf } from "./plan.mjs";
import { annotateItems } from "./where.mjs";
import { nextMove, proposeToday, queueItems, queueTotals } from "./rank.mjs";
import { lightsOf, worstLight } from "./safety.mjs";
import { dateText, dayOf } from "./time.mjs";
import { worriesOf } from "./worries.mjs";

export const SNAPSHOT_VERSION = 1;

/** "c1e1" for a scene of an episode; "rests" for the night-rest and discovery scenes that belong to no episode. */
const episodeKey = (sceneId) => (String(sceneId).match(/^episode-(c\d+e\d+)--/) || [])[1] || "rests";
const clip = (s, n) => (String(s || "").length > n ? `${String(s).slice(0, n - 1).trimEnd()}…` : String(s || ""));

/**
 * input: {
 *   now: ISO string, root,
 *   cards, readyIds,                    Beads
 *   canon, signoff,                     canon.mjs, signoff.mjs
 *   git, deploy, autosync, edits, timeline,   the safety probes (any may be null)
 *   state,                              harvest/launch-control/state.json
 * }
 */
export function buildSnapshot(input) {
  const { now, cards, canon, signoff } = input;
  const state = input.state;
  const readyIds = input.readyIds ?? new Set();
  // A run counts only for the version that was played: if the scene has changed since, it has not been run.
  const runs = new Map(Object.entries(state.runs || {}).filter(([id, r]) => canon.docs.get(id)?.hash === r.hash));
  const today = dayOf(now);
  const config = { ...DEFAULT_CONFIG, ...(state.config || {}) };
  const required = config.required || DEFAULT_REQUIRED;
  const index = indexCards(cards);

  // -- the clock
  const milestones = cards.filter((c) => c.issue_type === "milestone" && isOpen(c));
  const gates = gatesFrom(milestones, today);
  const gateDays = Object.fromEntries(gates.map((g) => [g.name, g.days]));

  // -- scenes in focus: the chapter the table is at
  const chapter = canon.now?.chapter ?? 1;
  const rows = canon.scenes.filter((s) => s.chapter === chapter);
  const sceneOrder = new Map(rows.map((r, i) => [r.id, i]));
  const seams = seamsOf(rows, { problems: canon.byScene, legs: signoff?.legs ?? new Map() });
  const cardOfScene = new Map(cards.filter((c) => String(c.external_ref || "").startsWith("canon:")).map((c) => [String(c.external_ref).slice(6), c]));
  const readMinutes = new Map();
  const perGroup = new Map();
  const sceneRows = rows.map((r) => {
    const ep = episodeKey(r.id);
    perGroup.set(ep, (perGroup.get(ep) || 0) + 1);
    const f = parsePlanNote(r.note);
    const doc = canon.docs.get(r.id) || null;
    const reread = canon.rereads.get(r.id) || null;
    const so = signoff?.rows.get(r.id) || null;
    const seam = seams.get(r.id) || null;
    const receipt = state.receipts[r.id] || null;
    const ladder = evaluateLadder({
      plan: { state: r.state },
      reread: reread && reread.version ? { against: reread.against } : reread ? { against: 0 } : null,
      rereadNow: canon.rereadNow,
      signoff: so,
      seam,
      run: runs.get(r.id) || null,
      receipt,
      hash: doc?.hash ?? null,
      required,
    });
    const minutes = doc ? readMinutesFor(doc.words, reread?.words ?? 0) : null;
    if (minutes !== null) readMinutes.set(r.id, minutes);
    const card = cardOfScene.get(r.id) || null;
    const kind = kindOfScene(f);
    // Where its pieces live, so a problem can point at the place to fix it.
    const files = {
      plan: canon.planAt?.get(r.id) ?? null,
      scene: doc ? `canon/scenes/${r.id}.json` : null,
      reread: reread ? `canon/scenes/${r.id}.reread.md` : null,
      place: so?.locationRef ?? null,
    };
    annotateItems(ladder.rungs, files);
    return {
      id: r.id,
      n: perGroup.get(ep),
      title: r.title,
      ep,
      day: r.day,
      time: r.time,
      kind: kind.kind,
      fight: kind.fight,
      state: r.state,
      group: f.group || null,
      branch: f.branch || null,
      summary: clip(f.arrive || f.lead || f.do || "", 200),
      learn: clip(f.learn || "", 200),
      next: clip(f.next || "", 160),
      rungs: Object.fromEntries(RUNGS.map((x) => [x.key, ladder.rungs[x.key]])),
      missing: ladder.missing,
      lit: ladder.lit,
      ready: ladder.ready,
      step: ladder.step,
      seam: seam ? { state: seam.state, why: seam.why, ins: seam.ins, outs: seam.outs, notes: seam.notes } : null,
      words: doc?.words ?? null,
      readMinutes: minutes,
      hash: doc?.hash ?? null,
      readAt: receipt?.at ?? null,
      changed: Boolean(receipt && doc && receipt.hash !== doc.hash),
      reread: reread ? { against: reread.against, date: reread.date, state: reread.state } : null,
      card: card ? { id: card.id, status: card.status, assignee: card.assignee ?? null } : null,
      files,
    };
  });

  const episodes = [];
  for (const r of sceneRows) {
    let ep = episodes.find((e) => e.id === r.ep);
    if (!ep) {
      const title = canon.scenes.find((s) => s.id === r.id)?.episode || r.ep;
      ep = { id: r.ep, title, total: 0, written: 0, ready: 0 };
      episodes.push(ep);
    }
    ep.total += 1;
    if (r.state === "awaiting-read" || r.state === "approved") ep.written += 1;
    if (r.ready) ep.ready += 1;
  }
  // The totals are for the path the table walks (the episodes); the night-rest scenes are counted on their own.
  const isWritten = (r) => r.state === "awaiting-read" || r.state === "approved";
  const path = sceneRows.filter((r) => r.ep !== "rests");
  const rests = sceneRows.filter((r) => r.ep === "rests");
  const written = path.filter(isWritten);
  const sceneTotals = {
    total: path.length,
    written: written.length,
    ready: path.filter((r) => r.ready).length,
    seamFail: written.filter((r) => r.seam?.state === "fail").length,
    seamWarn: written.filter((r) => r.seam?.state === "warn").length,
    changed: sceneRows.filter((r) => r.changed).length,
    unwritten: path.filter((r) => r.state === "unwritten").length,
    rests: { total: rests.length, written: rests.filter(isWritten).length, ready: rests.filter((r) => r.ready).length },
  };
  // A card that gathers several scenes to read ("Read Episode Two's first fight: ten scenes") names them in its text. It is
  // worth the scenes' reading time, and the scenes it names are not hidden work.
  const waitingCards = cards.filter((c) => isOpen(c) && isWork(c) && c.assignee === INGRAM);
  const minutesByCard = new Map();
  const coverage = {};
  const covered = new Set();
  for (const c of waitingCards) {
    if (String(c.external_ref || "").startsWith("canon:") || kindOf(c) !== "read") continue;
    const text = `${c.title}\n${c.description || ""}`.toLowerCase();
    const hits = sceneRows.filter((r) => r.state === "awaiting-read" && r.title.length >= 6 && text.includes(r.title.toLowerCase()));
    if (hits.length < 2) continue;
    minutesByCard.set(c.id, hits.reduce((n, r) => n + (r.readMinutes || 0), 0));
    coverage[c.id] = hits.map((h) => h.id);
    for (const h of hits) covered.add(h.id);
  }
  // Scenes waiting for her read that no card on the board asks her to read: work the board does not count.
  const hiddenRows = sceneRows.filter((r) => r.state === "awaiting-read" && !r.card && !covered.has(r.id));
  const hidden = { count: hiddenRows.length, minutes: hiddenRows.reduce((n, r) => n + (r.readMinutes || 0), 0), ids: hiddenRows.map((r) => r.id) };
  const later = [];
  for (const s of canon.scenes) if (s.chapter !== chapter) later.push(s.chapter);
  const laterByChapter = {};
  for (const c of later) laterByChapter[c] = (laterByChapter[c] || 0) + 1;

  // -- what waits on her
  const queue = queueItems(cards, { index, today, gates: gateDays, readMinutes, minutesByCard, sceneOrder, snoozed: state.snoozed });
  const next = nextMove(queue);
  const totals = queueTotals(queue);
  const merges = canon.merges;
  const proposed = proposeToday(queue);
  const plan = state.today.date === today ? state.today : { date: today, ids: [], done: [] };
  const queueById = new Map(queue.map((q) => [q.id, q]));
  const planItems = plan.ids.map((id) => {
    const q = queueById.get(id);
    const c = index.byId.get(id);
    const gone = !q && c && !isOpen(c);
    return { id, title: q?.title ?? c?.title ?? id, minutes: q?.minutes ?? 0, kind: q?.kind ?? "do", done: plan.done.includes(id) || Boolean(gone), gone: Boolean(gone) };
  });

  // -- the roads
  const epics = cards
    .filter((c) => c.issue_type === "epic" && !(c.parent && index.byId.get(c.parent)?.issue_type === "epic"))
    .map((e) => {
      const road = ROADS.find((r) => (e.labels || []).includes(r.key)) || null;
      const kids = [];
      const walk = (id) => (index.children.get(id) || []).forEach((k) => (k.issue_type === "epic" ? walk(k.id) : kids.push(k)));
      walk(e.id);
      const done = kids.filter((k) => k.status === "closed").length;
      const open = kids.filter((k) => isOpen(k));
      const hers = queue.filter((q) => q.road === road?.key);
      return {
        id: e.id,
        key: road?.key ?? null,
        name: road?.name ?? e.title,
        title: e.title,
        gate: road?.gate ?? null,
        done,
        total: kids.length,
        open: open.length,
        waitingOnYou: hers.length,
        yourMinutes: hers.reduce((n, q) => n + q.minutes, 0),
        claudeReady: kids.filter((k) => isOpen(k) && isWork(k) && k.assignee === CLAUDE && readyIds.has(k.id)).length,
      };
    })
    .sort((a, b) => ROADS.findIndex((r) => r.key === a.key) - ROADS.findIndex((r) => r.key === b.key));

  // -- Claude's side
  const claudeReady = readyForClaude(cards, readyIds)
    .sort((a, b) => a.priority - b.priority || String(a.updated_at).localeCompare(String(b.updated_at)))
    .slice(0, 14)
    .map((c) => ({ id: c.id, title: c.title, priority: c.priority, road: roadOf(c, index)?.name ?? null }));
  const claudeBusy = cards.filter((c) => isOpen(c) && isWork(c) && c.assignee === CLAUDE && c.status === "in_progress").map((c) => ({ id: c.id, title: c.title }));
  const blocked = cards
    .filter((c) => isOpen(c) && isWork(c) && (index.blockedBy.get(c.id) || []).some((id) => isOpen(index.byId.get(id) || { status: "closed" })))
    .slice(0, 20)
    .map((c) => ({ id: c.id, title: c.title, by: (index.blockedBy.get(c.id) || []).filter((id) => isOpen(index.byId.get(id) || { status: "closed" })) }));
  const iced = cards.filter((c) => c.status === "deferred").map((c) => ({ id: c.id, title: c.title, until: dayOf(c.defer_until) || null }));

  // -- pace and buffer
  const laterMinutes = sceneTotals.unwritten * config.readMinutesPerLaterScene;
  const pace = paceFor({ queue, gates, today, config, laterMinutes, hidden });
  const buffer = bufferFor({ readyScenes: sceneTotals.ready, config });

  // -- safety and worries
  const backupCard = cards.find((c) => /backed up off this machine|board is backed up/i.test(c.title || ""));
  const lights = lightsOf({
    git: input.git,
    deploy: input.deploy,
    autosync: input.autosync,
    edits: input.edits,
    backup: { decided: Boolean(backupCard && backupCard.status === "closed"), cardId: backupCard?.id ?? null },
  });
  const readyCard = cards.find((c) => /what 'ready' means for a scene/i.test(c.title || ""));
  const definition = { decided: Boolean(readyCard && readyCard.status === "closed") || Boolean(state.config?.required), cardId: readyCard?.id ?? null, required: [...required], proposed: !state.config?.required };
  const worries = worriesOf(
    { definition, scenes: sceneTotals, buffer, pace, lights, daysToFirstSession: gates[0]?.days ?? null },
    state.worries || [],
  );

  // -- the plot
  const findings = canon.health.findings;
  const group = (check) => findings.filter((f) => f.check === check).map((f) => ({ id: f.id, message: f.message }));
  const plot = {
    horizon: canon.health.horizon,
    decisionsDue: group("decision-due"),
    weakQuestions: group("weak-question"),
    toldUnused: group("told-unused").length,
    otherFindings: findings.filter((f) => !["decision-due", "weak-question", "told-unused"].includes(f.check)).length,
    merges,
    books: canon.books,
    chapters: canon.chapters.filter((c) => c.n <= 4),
    counts: canon.counts,
    laterScenes: laterByChapter,
  };

  const snapshot = {
    v: SNAPSHOT_VERSION,
    at: now,
    today,
    clock: { gates: gates.map((g) => ({ ...g, dateText: dateText(g.date) })) },
    next: next ? { ...next, alternatives: queue.filter((q) => q.id !== next.id && !q.blockedBy.length && !q.snoozedUntil).slice(0, 3).map((q) => q.id) } : null,
    queue: { totals, items: queue },
    plan: { date: today, items: planItems, proposed, allDone: planItems.length > 0 && planItems.every((i) => i.done) },
    epics,
    claude: { ready: claudeReady, readyCount: readyForClaude(cards, readyIds).length, busy: claudeBusy },
    scenes: { chapter, episodes, rows: sceneRows, totals: sceneTotals, hidden, coverage, rungs: RUNGS.map((r) => ({ key: r.key, label: r.label, asks: r.asks, who: r.who })), definition },
    board: { blocked, iced },
    pace,
    buffer,
    safety: { lights, worst: worstLight(lights), git: input.git ?? null, deploy: input.deploy ?? null, autosync: input.autosync ?? null },
    worries,
    plot,
    timeline: input.timeline ?? { running: false, pages: 0, viewing: null },
    briefs: { open: state.briefs.filter((b) => b.status === "open"), recent: state.briefs.filter((b) => b.status !== "open").slice(-6).reverse() },
    parked: state.parked.filter((p) => !p.done),
    focus: state.focus,
    handoff: state.handoff.slice(-5).reverse(),
    config: { ...config, required },
    who: { ingram: INGRAM, claude: CLAUDE },
  };
  snapshot.line = lineOf(snapshot);
  return snapshot;
}

/** The one line that says where things stand: for the band, a hook and the chat. */
export function lineOf(s) {
  const gate = s.clock.gates[0];
  const bits = [];
  if (gate) bits.push(`${gate.name} in ${gate.days} days`);
  bits.push(`waiting on you: ${s.queue.totals.count}${s.queue.totals.count ? ` (about ${Math.max(1, Math.round(s.queue.totals.minutes / 60))} h)` : ""}`);
  bits.push(`${s.scenes.totals.ready}/${s.scenes.totals.written} written scenes ready to run`);
  const dots = { green: "all safe", amber: "check safety", red: "NOT SAFE", grey: "safety unknown" }[s.safety.worst];
  bits.push(dots);
  return bits.join(" · ");
}
