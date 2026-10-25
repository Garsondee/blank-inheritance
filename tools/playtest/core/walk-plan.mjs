/**
 * The walk: what a scripted game master must press to run an episode of the GM Book end to end, and what to say when the game did not
 * let it. Pure.
 *
 * The GM walker (bots/gm-walker.mjs) is the rig's cheap pass over a whole episode (design/playtest-process.md section 13, the episode
 * confidence run): no judgement, no voice, every page in play order. On a scene page it marks every read-aloud read, opens every card
 * the page offers and presses what the card asks for (a check put to the table and closed, a group question asked and settled, a paper
 * given, a fight set up, an objective chip, a stage cue), stamps a landing and closes the scene. On a haunt page it draws an event,
 * records a result, plays it, deals rumours where there is a rumour mill, applies the rest and closes the night. What it can find is
 * what a script can find: a card the page does not draw, a check nobody could roll, a question that would not settle, a paper that was
 * not filed, a fight that will not set up, a chip that could not be pressed, an error the page threw. Whether any of it is GOOD is for
 * the readers and the agents at the table.
 *
 * This file is the two halves that need no browser: the plan, read from the compiled Book exactly as the module ships it
 * (data/book/<episode>.json), and the judgement, which compares the plan with what the walker saw and returns findings in the rig's
 * own shape. The Book replaced the Scene Runner on 2026-10-25 (bd bi-jrj); the walker followed it (bd bi-orp).
 */

/**
 * The plan for one Book episode (or the haunts).
 * @param {object} book data/book/<id>.json: { episode, scenes, cast }
 * @param {{ scenes?: string[] }} [options] only these pages, in play order still: a page id ("c1e1-flood-tunnel"), its short name
 *   ("flood-tunnel"), or the brief id of its backdrop ("episode-c1e1--flood-tunnel")
 * @returns {{ episodeId: string, ref: string|null, kind: string, scenes: Array<WalkScene>, missing: string[] }}
 */
export function buildWalkPlan(book, { scenes = [] } = {}) {
  const pages = [...(book?.scenes ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const prefix = book?.episode?.id ? `${book.episode.id}-` : "";
  const names = (p) => [p.id, p.backdrop, prefix && p.id.startsWith(prefix) ? p.id.slice(prefix.length) : null, p.backdrop?.split("--").pop()].filter(Boolean);
  const missing = scenes.filter((w) => !pages.some((p) => names(p).includes(w)));
  const chosen = pages.filter((p) => !scenes.length || names(p).some((n) => scenes.includes(n)));
  const out = chosen.map((page) => {
    const haunt = page.kind === "haunt";
    return {
      id: page.id,
      kind: haunt ? "haunt" : "scene",
      title: page.title,
      order: page.order ?? null,
      backdrop: page.backdrop ?? null,
      reads: (page.open?.read ?? []).map((r) => r.id),
      levers: (page.levers ?? []).map((l) => ({
        id: l.id,
        kind: l.kind,
        title: l.title,
        conditional: Boolean(l.onlyIf?.length),
        check: Boolean(l.check),
        choice: l.options?.length ? l.options.map((o) => o.id) : null,
        fight: Boolean(l.encounter),
        handout: l.handout ? l.handout.handoutId : null,
        departure: Boolean(l.departure),
        reads: Boolean(l.read?.length)
      })),
      landings: (page.landings ?? []).map((l) => l.id),
      objectives: (page.objectives ?? []).map((o, index) => ({ index, act: o.act, objective: o.objective, part: o.part, lever: o.lever })),
      stage: (page.stage ?? []).map((c, index) => ({ index, id: c.id, lever: c.lever })),
      events: haunt ? (page.events ?? []).length : 0,
      rumours: haunt ? (page.rumours ?? []).length > 0 : false,
      rest: haunt ? Boolean(page.rest?.hp) : false,
      // The page the footer should offer: the episode's own next page, not the next one a cut walk happens to visit.
      next: pages[pages.indexOf(page) + 1]?.id ?? null
    };
  });
  return { episodeId: book?.episode?.id ?? null, ref: book?.episode?.ref ?? null, kind: book?.episode?.kind ?? "episode", scenes: out, missing };
}

/** An empty observation for one page, which the walker fills as it goes. */
export function emptyObservation() {
  return {
    reached: false,
    live: false,
    error: null,
    readsShown: 0,
    readsMarked: 0,
    levers: {},
    objectives: { pressed: [], done: [], stuck: [] },
    stage: { pressed: [] },
    landing: { stamped: false, closed: false },
    haunt: { drawn: 0, resulted: false, played: false, dealt: 0, rested: false, closed: false },
    nextOffered: null,
    errors: [],
    ms: 0
  };
}

/** An empty observation for one card. */
export function emptyLeverObservation() {
  return { shown: false, available: true, opened: false, checksOpened: 0, asked: 0, rolled: 0, checksClosed: 0, recorded: 0, choiceAsked: false, choiceSettled: false, picks: 0, fightSetUp: null, handoutGiven: null, errors: [] };
}

const finding = (scene, lever, severity, summary, detail = {}) => ({
  kind: "bug",
  severity,
  channel: "walker",
  scene: scene.id,
  beat: lever,
  key: `walk:${scene.id}:${lever ?? "-"}:${summary.slice(0, 48)}`,
  summary,
  detail
});

/**
 * What the walk found on one page: the plan against the observation. Returns findings in the rig's shape (core/findings.mjs: kind,
 * severity, summary, scene, beat), each keyed so a re-walk files it once. A card with `only if:` may legitimately be shut (it waits for
 * what an earlier choice made true), so its being shut is S3 and says so.
 * @param {WalkScene} scene
 * @param {ReturnType<typeof emptyObservation>} seen
 */
export function judgeScene(scene, seen) {
  const out = [];
  if (!seen.reached) {
    out.push(finding(scene, null, "S1", `The walk could not reach "${scene.title}": ${seen.error ?? "the GM Book never showed its page"}.`));
    return out;
  }
  if (!seen.live) out.push(finding(scene, null, "S2", `"${scene.title}" was opened in the Book, but the table never went live on it.`));
  if (seen.readsShown < scene.reads.length) out.push(finding(scene, null, "S1", `The page has ${scene.reads.length} read-aloud block(s) and the Open showed ${seen.readsShown}.`));
  else if (seen.readsMarked < scene.reads.length) out.push(finding(scene, null, "S2", `Only ${seen.readsMarked} of ${scene.reads.length} read-aloud block(s) could be marked read.`));
  for (const lever of scene.levers) {
    const l = seen.levers[lever.id] ?? emptyLeverObservation();
    if (!l.shown) {
      out.push(finding(scene, lever.id, "S1", `Card "${lever.title}" is on the page but the Book never drew it.`));
      continue;
    }
    if (!l.available) {
      if (lever.conditional) out.push(finding(scene, lever.id, "S3", `Card "${lever.title}" waits on an earlier choice and was shut during the walk.`));
      else out.push(finding(scene, lever.id, "S1", `Card "${lever.title}" has no condition, but the Book showed it as not available.`));
      continue;
    }
    if (!l.opened) out.push(finding(scene, lever.id, "S2", `Card "${lever.title}" would not open.`));
    if (lever.check) {
      if (!l.checksOpened) out.push(finding(scene, lever.id, "S1", `Asking for the roll on "${lever.title}" did not open the check console.`));
      else {
        if (!l.rolled) out.push(finding(scene, lever.id, "S1", `The check on "${lever.title}" was put to the table and nobody's roll arrived.`, { asked: l.asked }));
        else if (l.asked && l.rolled < l.asked) out.push(finding(scene, lever.id, "S2", `Only ${l.rolled} of ${l.asked} players asked to roll on "${lever.title}" got a roll in.`, { asked: l.asked, rolled: l.rolled }));
        if (!l.checksClosed) out.push(finding(scene, lever.id, "S2", `The check console for "${lever.title}" would not close and record.`));
        else if (l.rolled && !l.recorded) out.push(finding(scene, lever.id, "S1", `The rolls on "${lever.title}" came in, and none was recorded on the card.`));
      }
    }
    if (lever.choice) {
      if (!l.choiceAsked) out.push(finding(scene, lever.id, "S1", `"${lever.title}" is a question for the table, but "Ask the players" could not be pressed.`));
      else if (!l.choiceSettled) out.push(finding(scene, lever.id, "S1", `The question "${lever.title}" was asked and never settled (${l.picks} picks arrived).`, { picks: l.picks }));
    }
    if (lever.fight && l.fightSetUp === false) out.push(finding(scene, lever.id, "S1", `The fight on "${lever.title}" could not be set up.`));
    if (lever.handout && l.handoutGiven === false) out.push(finding(scene, lever.id, "S2", `Giving the paper on "${lever.title}" did not file it in the players' Papers.`));
    for (const e of l.errors) out.push(finding(scene, lever.id, "S2", `Running "${lever.title}": ${String(e).slice(0, 220)}`));
  }
  for (const o of scene.objectives) {
    if (seen.objectives.stuck.includes(o.index)) out.push(finding(scene, o.lever, "S2", `The objective chip "${o.act} ${o.objective}${o.part ? `/${o.part}` : ""}" could not be pressed: its objective was never given by then.`));
    else if (!seen.objectives.done.includes(o.index)) out.push(finding(scene, o.lever, "S2", `The objective chip "${o.act} ${o.objective}${o.part ? `/${o.part}` : ""}" was pressed and did not take.`));
  }
  for (const c of scene.stage) if (!seen.stage.pressed.includes(c.index)) out.push(finding(scene, c.lever, "S2", `The stage cue "${c.id}" has no button the walk could press.`));
  if (scene.kind === "scene") {
    if (scene.landings.length && !seen.landing.stamped) out.push(finding(scene, null, "S2", `No landing on "${scene.title}" could be stamped.`));
    if (!seen.landing.closed) out.push(finding(scene, null, "S2", `"${scene.title}" could not be closed.`));
    if (scene.next && seen.nextOffered === false) out.push(finding(scene, null, "S3", `The page does not offer the next page in its footer.`));
  } else {
    if (scene.events && !seen.haunt.drawn) out.push(finding(scene, null, "S1", `Nothing could be drawn from the deck at "${scene.title}".`));
    else if (scene.events && !seen.haunt.played) out.push(finding(scene, null, "S2", `A drawn event at "${scene.title}" could not be played.`));
    if (scene.rumours && !seen.haunt.dealt) out.push(finding(scene, null, "S1", `The rumour mill at "${scene.title}" dealt nothing.`));
    if (scene.rest && !seen.haunt.rested) out.push(finding(scene, null, "S2", `The night's rest at "${scene.title}" could not be applied.`));
    if (!seen.haunt.closed) out.push(finding(scene, null, "S2", `The night at "${scene.title}" could not be closed.`));
  }
  for (const e of seen.errors) out.push(finding(scene, null, "S2", `In "${scene.title}": ${String(e).slice(0, 220)}`));
  return out;
}

/** One line per page for the walk's own summary. */
export function summarizeWalk(plan, observations) {
  const lines = [];
  let levers = 0;
  let worked = 0;
  for (const scene of plan.scenes) {
    const seen = observations[scene.id] ?? emptyObservation();
    const n = scene.levers.length;
    const w = scene.levers.filter((l) => seen.levers[l.id]?.opened).length;
    levers += n;
    worked += w;
    const checks = scene.levers.filter((l) => l.check).length;
    const closed = scene.levers.filter((l) => l.check && seen.levers[l.id]?.checksClosed).length;
    const end = scene.kind === "haunt" ? (seen.haunt.closed ? "night closed" : "night open") : seen.landing.closed ? "closed" : "not closed";
    lines.push(`${seen.reached ? "walked " : "MISSED "} ${String(scene.title).padEnd(26)} cards ${w}/${n}  checks ${closed}/${checks}  ${end}  ${Math.round((seen.ms ?? 0) / 1000)}s`);
  }
  lines.push(`total: ${worked}/${levers} cards worked across ${plan.scenes.length} pages`);
  return lines.join("\n");
}

/**
 * @typedef {{ id: string, kind: "scene"|"haunt", title: string, order: number|null, backdrop: string|null, reads: string[],
 *   levers: Array<{ id: string, kind: string, title: string, conditional: boolean, check: boolean, choice: string[]|null, fight: boolean,
 *     handout: string|null, departure: boolean, reads: boolean }>,
 *   landings: string[], objectives: Array<{ index: number, act: string, objective: string, part: string|null, lever: string|null }>,
 *   stage: Array<{ index: number, id: string, lever: string|null }>, events: number, rumours: boolean, rest: boolean, next: string|null }} WalkScene
 */
