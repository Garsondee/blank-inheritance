/**
 * What SF2E's exploration activities do by themselves in rooms mode, when the tokens land (design/stagecraft/rooms.md
 * §2 to §4, by the Paizo Rules and Mechanics Agent's rulings in design/stagecraft/rooms-rules.md). Pure.
 *
 * Ingram, 26 November 2026: "If we are smart we would also link this directly into the SF2E exploration actions so that
 * the Book and scene running mechanisms can automatically trigger based on what people are doing whilst exploring the
 * building." This file says WHAT to roll and what to show; the Foundry half rolls it through sf2e's own statistics,
 * secret, and puts the result on the GM's page. Nothing here is drawn on a player's screen: a find reaches the plan
 * only when the GM reveals it (C147).
 *
 * The inputs, all plain data:
 *   rooms   room id -> { hidden, investigate, magic, environment, notice, crowd } (the GM Book page's ## Rooms lines)
 *     hidden       [{ id, name, dc | stealthDc, hazard?: { minRank }, knows?: [slug], thorough?, reveals?, tell? }]
 *     investigate  { id, name, skills: [slug], dc, dcBySkill?: { slug: dc }, degrees: { criticalSuccess, success, failure, criticalFailure } }
 *     magic        { here, rank?, source?, hidden? }      environment { heat?, air?, radiation?, hazard? }
 *     notice       [{ who, name, dc }]  (each person's Perception DC, from their statblock)    crowd  true where 10+
 *   pcs     token id -> { activities: [slug], feats: [slug], knows: [slug], perceptionRank, detectMagicRank,
 *                       canAnalyze, investigateSkill?, skills: { slug: modifier } }
 *   moves   the round's moves (the stage's own record): [{ token, from, to }]
 *   found   ids of hidden things already found
 *   history what each character has already done where (returned updated)
 *   place   what holds for the whole place: `{ magic: "none", why }` where no magic works at all (on the Rock, "the Rock
 *           drinks magic": its rooms have no Magic part, and a Detector there is told that it finds nothing, and why)
 */

export const ACTIVITY = Object.freeze({
  search: "search", investigate: "investigate", detectMagic: "detect-magic", avoidNotice: "avoid-notice",
  scout: "scout", follow: "follow-the-expert", analyze: "analyze-environment", defend: "defend", hustle: "hustle"
});

/** The feats that let a second activity run beside the first (rooms-rules.md, question 11), and what each allows. */
export const SECOND_ACTIVITY_FEATS = Object.freeze({
  "reflexive-hypotheses": (a, b) => a === ACTIVITY.investigate || b === ACTIVITY.investigate,
  "always-on-alert": (a, b) => [a, b].includes(ACTIVITY.scout) && [a, b].some((x) => [ACTIVITY.avoidNotice, ACTIVITY.investigate, ACTIVITY.search].includes(x)),
  "cautious-trespasser": (a, b) => [a, b].includes(ACTIVITY.investigate) && [a, b].includes(ACTIVITY.search),
  "legendary-sneak": (a, b) => a === ACTIVITY.avoidNotice || b === ACTIVITY.avoidNotice
});

/** Is this set of chosen activities allowed? One always is; two only where a feat on the sheet allows the pair. */
export function activitiesAllowed(chosen = [], feats = []) {
  const list = [...new Set(chosen)];
  if (list.length <= 1) return { ok: true };
  if (list.length > 2) return { ok: false, reason: "one-at-a-time" };
  const by = Object.entries(SECOND_ACTIVITY_FEATS).find(([feat, allows]) => feats.includes(feat) && allows(list[0], list[1]));
  return by ? { ok: true, feat: by[0] } : { ok: false, reason: "one-at-a-time" };
}

/** What a character is effectively doing: their chosen activities, and Detect Magic too for a Searcher with Arcane Adept. */
export function effectiveActivities(pc) {
  const out = new Set(pc?.activities ?? []);
  if (out.has(ACTIVITY.search) && (pc?.feats ?? []).includes("arcane-adept")) out.add(ACTIVITY.detectMagic);
  return out;
}

/** Initiative while Avoiding Notice is Stealth (the rules' question 8); null puts back whatever it was. */
export const initiativeWanted = (pc) => (effectiveActivities(pc).has(ACTIVITY.avoidNotice) ? "stealth" : null);

/* ---------------------------------------------------------------- degrees of success */

/**
 * Player Core pg. 393: meet the DC to succeed, beat it by 10 to succeed critically, miss it by 10 to fail critically; a
 * natural 20 is one degree better, a natural 1 one worse. 3 is a critical success, 2 a success, 1 a failure, 0 a
 * critical failure.
 */
export function degreeOf(total, dc, die = null) {
  let degree = total >= dc + 10 ? 3 : total >= dc ? 2 : total <= dc - 10 ? 0 : 1;
  if (die === 20) degree = Math.min(3, degree + 1);
  if (die === 1) degree = Math.max(0, degree - 1);
  return degree;
}

export const DEGREE_NAMES = Object.freeze(["criticalFailure", "failure", "success", "criticalSuccess"]);

/* ---------------------------------------------------------------- one round's triggers */

// rounds: rounds spent in each room; searched: rounds spent Searching in each room (a Searcher's "first round" there is
// their first round of Searching there, even if they came in doing something else); checked: hidden things each has
// already had a check against; the rest, the rooms where each has had that activity's one go
const emptyHistory = () => ({ rounds: {}, searched: {}, checked: {}, investigated: {}, detected: {}, analyzed: {}, noticed: {} });
const roomOf = (landing) => String(landing ?? "").split("@")[0];
const listed = (map, who) => map?.[who] ?? [];
const add = (map, who, value) => ({ ...map, [who]: [...new Set([...listed(map, who), value])] });

function readingOf(environment) {
  if (!environment) return null;
  const parts = ["heat", "air", "radiation", "hazard"].filter((k) => environment[k]).map((k) => `${k}: ${environment[k]}`);
  return parts.length ? parts.join("; ") : null;
}

/**
 * Everything that triggers by itself this round, as plain instructions: `checks` to roll (each secret, each one roll
 * compared with every DC it lists), `facts` to show the GM (magic here, the gauges, what a recruit simply knows), and the
 * `history` with this round in it. A round's kind is "explore" (ten minutes: the activities run) or "danger" (about a
 * minute: no activities; a hazard and what somebody knows still count).
 *
 * One look, one roll: a character gets at most one secret Perception check for a room in a round, compared with
 * everything they are entitled to notice there (as a Searcher on their first round, every hidden thing and every hazard
 * their rank allows; otherwise only a hazard that needs no minimum proficiency).
 */
export function roundTriggers({ round = { kind: "explore", n: 1 }, positions = {}, moves = [], rooms = {}, pcs = {}, found = [], history = null, place = null } = {}) {
  let h = history ? structuredClone(history) : emptyHistory();
  const done = new Set(found);
  const moved = new Set(moves.filter((m) => m.from !== m.to).map((m) => m.token));
  const explore = round.kind !== "danger";
  const checks = [];
  const facts = [];

  for (const [who, landing] of Object.entries(positions)) {
    const pc = pcs[who];
    const roomId = roomOf(landing);
    const room = rooms[roomId];
    if (!pc) continue;
    const before = h.rounds?.[who]?.[roomId] ?? 0;
    h = { ...h, rounds: { ...h.rounds, [who]: { ...(h.rounds?.[who] ?? {}), [roomId]: before + 1 } } };
    if (!room) continue;
    const acts = effectiveActivities(pc);
    const firstRound = before === 0;
    const unfound = (room.hidden ?? []).filter((x) => !done.has(x.id) && !listed(h.checked, who).includes(x.id));

    // what a recruit simply knows: never rolled for, and told to the GM, theirs to tell, on their first round there, in
    // any kind of round
    const known = new Set();
    for (const x of (room.hidden ?? []).filter((y) => !done.has(y.id))) {
      if (!(x.knows ?? []).some((k) => (pc.knows ?? []).includes(k))) continue;
      known.add(x.id);
      if (firstRound) facts.push({ kind: "knows", who, room: roomId, landing, thing: x.id, name: x.name, tell: x.tell ?? null, reveals: x.reveals ?? null });
    }

    // one look, one roll
    const looks = [];
    const hazardNoticedByAll = (x) => x.hazard && !(x.hazard.minRank > 0);
    if (firstRound) for (const x of unfound) if (hazardNoticedByAll(x) && !known.has(x.id)) looks.push(x);
    const searching = explore && acts.has(ACTIVITY.search);
    if (searching) {
      const searchedBefore = h.searched?.[who]?.[roomId] ?? 0;
      for (const x of unfound) {
        if (known.has(x.id) || looks.includes(x)) continue;
        const rankOk = !x.hazard || (x.hazard.minRank ?? 0) <= (pc.perceptionRank ?? 0);
        if (!rankOk) continue;
        if (searchedBefore === 0 && !x.thorough) looks.push(x);
        else if (searchedBefore === 1 && x.thorough) looks.push(x);
      }
      h = { ...h, searched: { ...h.searched, [who]: { ...(h.searched?.[who] ?? {}), [roomId]: searchedBefore + 1 } } };
    }
    if (looks.length) {
      checks.push(perceptionCheck(who, roomId, landing, looks, searching ? "search" : "hazard"));
      for (const x of looks) h = { ...h, checked: add(h.checked, who, x.id) };
    }

    if (!explore) continue;

    // Investigate: once per room, the player's chosen skill if the room lists it, else their best listed skill
    const inv = room.investigate;
    if (acts.has(ACTIVITY.investigate) && inv && !listed(h.investigated, who).includes(roomId) && !done.has(inv.id)) {
      const skills = inv.skills ?? [];
      // a DC for each skill where the page gives one (the screen: Medicine 15, or Hospital Lore 13), else the one DC; the
      // best skill is the one with the most to spare over its own DC
      const dcOf = (s) => inv.dcBySkill?.[s] ?? inv.dc;
      const chosen = pc.investigateSkill && skills.includes(pc.investigateSkill) ? pc.investigateSkill : null;
      const spare = (s) => (pc.skills?.[s] ?? -99) - dcOf(s);
      const best = [...skills].sort((a, b) => spare(b) - spare(a))[0] ?? null;
      const skill = chosen ?? best;
      if (skill) {
        checks.push({
          kind: "investigate", who, room: roomId, landing, statistic: skill, action: "recall-knowledge",
          traits: ["secret", "concentrate"], secret: true, dcs: [{ id: inv.id, name: inv.name, dc: dcOf(skill) }], degrees: inv.degrees ?? {},
          ...(pc.investigateSkill && !chosen ? { note: `their chosen skill, ${pc.investigateSkill}, is not one this room lists` } : {})
        });
        h = { ...h, investigated: add(h.investigated, who, roomId) };
      }
    }

    // Detect Magic: "magic here" or nothing; the strongest's rank at spell rank 3, its source at rank 4; no roll. Where no
    // magic works at all, the GM is told that the spell finds nothing, and why, so she can tell the player it went flat
    if (acts.has(ACTIVITY.detectMagic) && place?.magic === "none" && !listed(h.detected, who).includes(roomId)) {
      facts.push({ kind: "magic", who, room: roomId, landing, here: false, why: place.why ?? null });
      h = { ...h, detected: add(h.detected, who, roomId) };
    } else if (acts.has(ACTIVITY.detectMagic) && room.magic?.here && !room.magic.hidden && !listed(h.detected, who).includes(roomId)) {
      const rank = pc.detectMagicRank ?? 1;
      facts.push({ kind: "magic", who, room: roomId, landing, here: true, rank: rank >= 3 ? room.magic.rank ?? null : null, source: rank >= 4 ? room.magic.source ?? null : null });
      h = { ...h, detected: add(h.detected, who, roomId) };
    }

    // Analyze Environment: the gauges' reading, again only when it has changed
    const reading = readingOf(room.environment);
    if (acts.has(ACTIVITY.analyze) && pc.canAnalyze && reading && h.analyzed?.[who]?.[roomId] !== reading) {
      facts.push({ kind: "environment", who, room: roomId, landing, reading });
      h = { ...h, analyzed: { ...h.analyzed, [who]: { ...(h.analyzed?.[who] ?? {}), [roomId]: reading } } };
    }

    // Avoid Notice: first entering a room with somebody who might notice; Society with Blend In in a crowd
    if (acts.has(ACTIVITY.avoidNotice) && moved.has(who) && firstRound && (room.notice ?? []).length) {
      const statistic = room.crowd && (pc.feats ?? []).includes("blend-in") ? "society" : "stealth";
      checks.push({
        kind: "avoid-notice", who, room: roomId, landing, statistic, action: "avoid-notice", traits: ["secret"], secret: true,
        dcs: room.notice.map((n) => ({ id: n.who, name: n.name ?? n.who, dc: n.dc }))
      });
      h = { ...h, noticed: add(h.noticed, who, roomId) };
    }
  }
  return { checks, facts, history: h };
}

function perceptionCheck(who, room, landing, things, kind) {
  return {
    kind, who, room, landing, statistic: "perception", action: kind === "search" ? "search" : "seek", traits: ["secret", "concentrate"], secret: true,
    dcs: things.map((x) => ({ id: x.id, name: x.name, dc: x.dc ?? x.stealthDc, tell: x.tell ?? null, reveals: x.reveals ?? null }))
  };
}

/**
 * The GM's presses that roll again (rooms.md §4.4): a Seek in a danger round, or "Search again, another way". Either is
 * one secret Perception check against everything still hidden in the room that the character's rank can find, thorough
 * places included.
 */
export function pressedCheck({ kind = "seek", who, landing, room, pc, found = [] } = {}) {
  const done = new Set(found);
  const things = (room?.hidden ?? []).filter((x) => !done.has(x.id) && (!x.hazard || (x.hazard.minRank ?? 0) <= (pc?.perceptionRank ?? 0)));
  return things.length ? perceptionCheck(who, roomOf(landing), landing, things, kind) : null;
}

/** "Found, in time": a calm room's thorough search, granted with no roll. Everything still hidden there is found. */
export function foundInTime(room, found = []) {
  const done = new Set(found);
  return (room?.hidden ?? []).filter((x) => !done.has(x.id)).map((x) => ({ id: x.id, name: x.name, tell: x.tell ?? null, reveals: x.reveals ?? null }));
}

/**
 * What a rolled check found, for the GM's page. `roll` is `{ total, die }`. For a look: what was found (a success or
 * better against its DC) and what was missed. For Avoid Notice: who noticed. For Investigate: the room's words for the
 * degree.
 */
export function outcomes(check, roll) {
  const per = check.dcs.map((d) => ({ ...d, degree: degreeOf(roll.total, d.dc, roll.die) }));
  if (check.kind === "investigate") {
    const degree = per[0]?.degree ?? 1;
    return { kind: check.kind, degree, said: check.degrees?.[DEGREE_NAMES[degree]] ?? null, falseLead: degree === 0 };
  }
  if (check.kind === "avoid-notice") {
    return { kind: check.kind, unnoticedBy: per.filter((d) => d.degree >= 2).map((d) => d.id), noticedBy: per.filter((d) => d.degree < 2).map((d) => d.id) };
  }
  return { kind: check.kind, found: per.filter((d) => d.degree >= 2), missed: per.filter((d) => d.degree < 2).map((d) => d.id) };
}

/* ----------------------------------------------------------------- when a fight starts */

/**
 * Scout, when a fight starts in a room (the rules' question 9): sf2e's effect goes on each person in the Scout's own room,
 * the Scout included, and on nobody elsewhere; +2 for a Scout with Always on Alert. `positions` maps a token id to its
 * landing.
 */
export function scoutCover({ pcs = {}, positions = {}, fightAt } = {}) {
  const here = Object.entries(positions).filter(([, at]) => at === fightAt).map(([id]) => id);
  const scouts = here.filter((id) => effectiveActivities(pcs[id]).has(ACTIVITY.scout));
  if (!scouts.length) return { covered: [], bonus: 0, by: [] };
  const bonus = scouts.some((id) => (pcs[id]?.feats ?? []).includes("always-on-alert")) ? 2 : 1;
  return { covered: here.sort(), bonus, by: scouts.sort() };
}

/**
 * Follow the Expert's effect, filled in so that nobody sees a prompt (the rules' question 10): the skill, and the
 * expert's rank in it (2 expert, 3 master, 4 legendary). An expert below expert rank cannot be followed.
 */
export function followTheExpert({ skill, expertRanks = {} } = {}) {
  const rank = expertRanks[skill] ?? 0;
  return rank >= 2 ? { ok: true, skill, rank, bonus: rank === 2 ? 2 : rank === 3 ? 3 : 4 } : { ok: false, reason: "not-expert" };
}
