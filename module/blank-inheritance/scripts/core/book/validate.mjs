/**
 * The GM Book's checks: what makes a Book page well built, as findings rather than hopes.
 *
 * design/gm-book.md §5 and §9. Run by tools/book/build.mjs (an error stops the build), by test/book/corpus.test.mjs
 * over the whole Book, and by test/book/validate.test.mjs on small made-up books. Pure: it is handed the compiled
 * episodes and the ids that exist elsewhere in the campaign (encounters, old briefs for backdrops, soundscapes,
 * handouts), and returns findings.
 *
 * The rules that carry the design:
 * - a flag that is set must be read somewhere (a Because, an `only if:`), or be declared `(log)`: no choice lands in a void;
 * - a flag that is read must be set somewhere: no Because waits on something that can never happen;
 * - every flag is declared, with what it means, in an episode page;
 * - a choice has a question, at least two options, and each option a player's line and a GM's line;
 * - every landing says what the players are told;
 * - a scene with things to do has a "Then say", the spoken menu (review PAT-2);
 * - a scene fits its screen: at most ten levers, six people and five landings, and a player's line of at most 90 characters.
 *
 * How long the read-aloud is, how many ways a scene can land, and what a player's line says are read, not checked here
 * (C155, 28 November 2026).
 */

import { normalizeRumourSets, rumourSetProblems } from "../rumours.mjs";
import { renderHandoutBody } from "../handouts.mjs";
import { roomsProblems } from "./rooms.mjs";
import { SHAPES } from "./view.mjs";

/** The GM tools a lever may open (foundry/book.mjs#TOOLS). */
export const TOOLS = Object.freeze(["equipment-locker", "record-of-the-six"]);

export const BUDGET = Object.freeze({ levers: 10, people: 6, landings: 5, blurb: 90 });

/** The names a cast entry holds back from the table (bi-a67.17): its name and short while it has a `called:`, and any true name. */
function heldBackOf(entry) {
  if (!entry) return [];
  const names = entry.called ? [entry.name, entry.short] : [];
  if (entry["true name"]) names.push(...String(entry["true name"]).split(","));
  return names.filter(Boolean).map((n) => n.trim());
}

function finding(list, level, where, message) {
  list.push({ level, file: where?.file ?? "?", line: where?.line ?? 0, message });
}

/** Every effect and condition in a scene, with where it is, for the flag accounting. */
function* uses(scene, file) {
  for (const b of scene.because ?? []) for (const c of b.when) yield { kind: "read", clause: c, where: { file, line: b.line } };
  for (const lever of scene.levers ?? []) {
    for (const c of lever.onlyIf ?? []) yield { kind: "read", clause: c, where: { file, line: lever.line } };
    for (const o of Object.values(lever.outcomes ?? {})) for (const e of o.effects) yield { kind: "effect", effect: e, where: { file, line: lever.line } };
    for (const o of lever.options ?? []) for (const e of o.effects) yield { kind: "effect", effect: e, where: { file, line: lever.line } };
  }
  for (const l of scene.landings ?? []) for (const e of l.effects ?? []) yield { kind: "effect", effect: e, where: { file, line: l.line } };
}

/**
 * @param books  [{ episode, scenes, cast, files: { scenes: { id: file }, episode: file, cast: file } }] in play order
 * @param known  { encounters: Set, briefs: Set, soundscapes: Set, handouts: Set("<brief>/<id>") }
 */
export function validateBook(books, known = {}) {
  const out = [];
  const cast = new Map();
  for (const book of books) for (const p of book.cast ?? []) cast.set(p.id, p);
  // The Book's own handouts (gm-book/<episode>/handouts/, bi-a67.19): one id each, and a body that renders for a reader.
  const bookHandouts = new Set();
  const handoutTitle = new Map();
  for (const book of books) for (const h of book.handouts ?? []) if (h?.id) handoutTitle.set(h.id, h.title ?? h.id);
  for (const book of books) {
    for (const h of book.handouts ?? []) {
      const at = { file: h.file ?? `${book.episode.id}/handouts/${h.id}.md`, line: 1 };
      if (bookHandouts.has(h.id)) finding(out, "error", at, `two handouts share the id "${h.id}"`);
      bookHandouts.add(h.id);
      if (!h.title) finding(out, "error", at, `handout "${h.id}" needs a title`);
      try {
        renderHandoutBody(h.body ?? "", { fields: { character: "A Recruit" } });
      } catch (err) {
        finding(out, "error", at, `handout "${h.id}" does not render: ${err.message}`);
      }
    }
  }
  const flags = new Map();
  const threads = new Map();
  const sceneIds = new Map();
  for (const book of books) {
    const epFile = book.files?.episode ?? `${book.episode.id}/_episode.md`;
    for (const f of book.episode.flags ?? []) {
      if (flags.has(f.id)) finding(out, "error", { file: epFile, line: f.line }, `the flag "${f.id}" is declared twice`);
      flags.set(f.id, { ...f, file: epFile, set: [], read: [] });
    }
    for (const t of book.episode.threads ?? []) threads.set(t.id, t);
    for (const s of book.scenes ?? []) {
      if (sceneIds.has(s.id)) finding(out, "error", { file: book.files?.scenes?.[s.id] }, `two scenes share the id "${s.id}"`);
      sceneIds.set(s.id, s);
    }
  }

  for (const book of books) {
    for (const scene of book.scenes ?? []) {
      const file = book.files?.scenes?.[scene.id] ?? `${scene.id}.md`;
      const at = (line = 1) => ({ file, line });
      if (scene.kind === "haunt") {
        validateHaunt(scene, at, out, known);
        continue;
      }
      if (!scene.point) finding(out, "error", at(), "a scene needs its \"The point:\" line");
      // a shape the Book does not know prints as a raw word beside a plain circle, and does nothing (C159: "arrival")
      for (const shape of scene.shape ?? []) if (!SHAPES[shape]) finding(out, "error", at(), `shape "${shape}" is not one the Book knows (${Object.keys(SHAPES).join(", ")})`);

      // references out of the Book
      // A backdrop names a Scene Set entry, by its briefRef or, when it has none (the landing), by its id; `known.backdrops` holds both, and the old briefs while any remain.
      const backdrops = known.backdrops ?? known.briefs;
      if (scene.backdrop && backdrops && !backdrops.has(scene.backdrop)) finding(out, "error", at(), `backdrop "${scene.backdrop}" is not a Scene Set entry (its briefRef, or its id when it has none)`);
      if (scene.sound && known.soundscapes && !known.soundscapes.has(scene.sound)) finding(out, "error", at(), `sound "${scene.sound}" is not a soundscape`);
      if (scene.next && !sceneIds.has(scene.next)) finding(out, "error", at(), `next "${scene.next}" is not a scene`);
      for (const id of scene.cast ?? []) if (!cast.has(id)) finding(out, "error", at(), `cast "${id}" is not in cast.md`);
      // the page's rooms, by themselves (core/book/rooms.mjs); against DEPTH.md is R2 (tools/book/rooms-r2.mjs)
      for (const p of roomsProblems(scene.rooms, { cast: [...cast.values()], people: scene.people })) finding(out, p.level === "warning" ? "warn" : "error", at(p.line), p.message);
      for (const p of scene.people ?? []) if (!cast.has(p.id)) finding(out, "error", at(p.line), `"${p.name}" {#${p.id}} is not in cast.md: every person is written once there`);
      // What a person looks like on this page's stage (H11): `portrait: <stage art id>` in the page's ## People; with none, a
      // held-back person's card is faceless (core/stage-names.mjs#stagePortraitKey). An art id is a path every player's
      // browser loads, so it may never hold a held-back person's name.
      for (const p of scene.people ?? []) {
        if (p.portrait === undefined) continue;
        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.portrait)) finding(out, "error", at(p.line), `"${p.name}" portrait "${p.portrait}": a page names a stage art id (lower-case words joined by -)`);
        for (const name of heldBackOf(cast.get(p.id))) {
          const words = name.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
          if (words.some((w) => p.portrait.split("-").includes(w))) finding(out, "error", at(p.line), `"${p.name}" portrait "${p.portrait}": that art id holds the held-back name "${name}", and every player's browser loads it by that path`);
        }
      }

      // When a person steps on or off this page's stage (Q3 on Intake Medicals, 2026-11-24): `comes on: <cue>` keeps them in
      // the wings until that cue fires, `goes off: <cue>` takes them off when it does (core/book-stage-cast.mjs reads both).
      // Each names a cue in the page's own ## Stage, so a typo can never leave somebody stranded in the wings.
      const pageCues = new Set((scene.stage ?? []).map((c) => c.id));
      for (const p of scene.people ?? []) {
        for (const key of ["comes on", "goes off"]) {
          if (p[key] !== undefined && !pageCues.has(p[key])) finding(out, "error", at(p.line), `"${p.name}" ${key}: "${p[key]}" is not a cue in this page's ## Stage`);
        }
        if (p["comes on"] !== undefined && p["comes on"] === p["goes off"]) finding(out, "error", at(p.line), `"${p.name}" comes on and goes off on the same cue, "${p["comes on"]}"`);
      }

      // the Open
      if (!(scene.open?.read ?? []).length) finding(out, "error", at(), "a scene needs read-aloud in its ## Open (lines starting with >)");
      if ((scene.levers ?? []).length && !(scene.open?.say ?? []).length) finding(out, "error", at(), 'a scene with levers needs "### Then say": the options, said out loud');

      // budgets
      // The budget is the GM's attention: Give cards that hand out the same paper in its versions (the note on the desk,
      // counted as it fell at Intake Medicals) are one choice, "give the one that fits", and count as one card.
      const cards = new Set((scene.levers ?? []).map((l) => (l.handout && !l.handout.briefRef && handoutTitle.has(l.handout.handoutId) ? `paper:${handoutTitle.get(l.handout.handoutId)}` : `lever:${l.id}`)));
      if (cards.size > BUDGET.levers) finding(out, "error", at(), `${cards.size} levers; at most ${BUDGET.levers} (the versions of one paper count as one)`);
      const people = new Set([...(scene.cast ?? []), ...(scene.people ?? []).map((p) => p.id)]);
      if (people.size > BUDGET.people) finding(out, "error", at(), `${people.size} people; at most ${BUDGET.people} in one scene`);
      if ((scene.landings ?? []).length > BUDGET.landings) finding(out, "error", at(), `${scene.landings.length} landings; at most ${BUDGET.landings}`);
      if (!(scene.landings ?? []).length) finding(out, "error", at(), "a scene needs at least one landing");

      // levers
      for (const lever of scene.levers ?? []) {
        const l = at(lever.line);
        for (const id of lever.who ?? []) if (!cast.has(id)) finding(out, "error", l, `who "${id}" is not in cast.md`);
        if (lever.kind === "choice") {
          if (!lever.ask) finding(out, "error", l, "a choice needs ask: the question put to the players");
          if ((lever.options ?? []).length < 2) finding(out, "error", l, "a choice needs at least two options");
          if (lever.each == null) finding(out, "error", l, 'a choice says "each: yes" (every player answers) or "each: no" (the group decides)');
        }
        for (const o of lever.options ?? []) {
          if (o.id === "something-else") finding(out, "error", l, '"Something else" is added to every question by itself');
          if (!o.blurb) finding(out, "error", l, `option "${o.label}" needs the player's line (Label | player's line | GM's line)`);
          else if (o.blurb.length > BUDGET.blurb) finding(out, "error", l, `option "${o.label}": the player's line is ${o.blurb.length} characters; at most ${BUDGET.blurb}`);
          if (!o.consequence) finding(out, "error", l, `option "${o.label}" needs the GM's line: what choosing it means`);
        }
        if (lever.check && !lever.outcomes) finding(out, "error", l, "a check needs its results (success:, fail:, … or any:)");
        if (lever.check && lever.outcomes && !lever.outcomes.any && !(lever.outcomes.success && lever.outcomes.fail)) finding(out, "error", l, "a check needs at least success: and fail:, or any:");
        if (lever.kind === "fight") {
          if (!lever.encounter) finding(out, "error", l, "a fight needs encounter: the encounter it sets up");
          else if (known.encounters && !known.encounters.has(lever.encounter)) finding(out, "error", l, `encounter "${lever.encounter}" does not exist`);
          if (!lever.stakes) finding(out, "error", l, "a fight needs stakes: who is at risk, so it is narratively hard (D094)");
        }
        if (lever.kind === "give") {
          if (!lever.handout) finding(out, "error", l, "a give lever needs handout: <handout id>");
          else if (!lever.handout.briefRef) {
            if (!bookHandouts.has(lever.handout.handoutId)) finding(out, "error", l, `handout "${lever.handout.handoutId}" is not one of the Book's (gm-book/<episode>/handouts/)`);
          } else if (known.handouts && !known.handouts.has(`${lever.handout.briefRef}/${lever.handout.handoutId}`)) finding(out, "error", l, `handout "${lever.handout.briefRef}/${lever.handout.handoutId}" does not exist`);
        }
        if (lever.clock && known.subsystems && !known.subsystems.has(lever.clock)) finding(out, "error", l, `clock "${lever.clock}" is not a subsystem`);
        if (lever.tool && !TOOLS.includes(lever.tool)) finding(out, "error", l, `tool "${lever.tool}" is not one the Book can open (${TOOLS.join(", ")})`);
        if (lever.departure && known.briefs && !known.briefs.has(lever.departure)) finding(out, "error", l, `departure "${lever.departure}" is not a scene brief with a departure`);
        if (!lever.gets && !lever.outcomes && !lever.options && !lever.tool && lever.kind !== "fight" && lever.kind !== "give") finding(out, "warn", l, `"${lever.title}" says nothing about what it gets them (gets:)`);
      }

      // landings
      for (const landing of scene.landings ?? []) {
        if (!landing.told) finding(out, "error", at(landing.line), `landing "${landing.title}" needs told: what the players are told`);
        if (!landing.looksLike) finding(out, "warn", at(landing.line), `landing "${landing.title}" has no "looks like:" for the GM to recognise it by`);
        if (landing.next && !sceneIds.has(landing.next)) finding(out, "error", at(landing.line), `landing next "${landing.next}" is not a scene`);
      }

      // secrets never spoken
      const spoken = (scene.open?.read ?? []).flatMap((r) => r.paragraphs).join(" ").toLowerCase();
      for (const secret of scene.secrets ?? []) {
        const probe = secret.toLowerCase().slice(0, 40);
        if (probe.length > 20 && spoken.includes(probe)) finding(out, "error", at(), `a secret is in the read-aloud: "${secret.slice(0, 60)}"`);
      }

      // a Because pinned to a card names a card of this scene
      for (const b of scene.because ?? []) if (b.lever && !(scene.levers ?? []).some((l) => l.id === b.lever)) finding(out, "error", at(b.line), `Because @${b.lever}: there is no lever with that id in this scene`);

      // threads named exist
      for (const t of scene.threads ?? []) if (!threads.has(t.id)) finding(out, "error", at(), `thread "${t.id}" is not in any episode page`);

      // the tracks named (core/book/tracks.mjs) are declared in an episode's ## Tracks: a check that feeds one, a card or a
      // page that costs one, a page that reads one
      const tracks = new Set(books.flatMap((b) => (b.episode?.tracks ?? []).map((t) => t.id)));
      const trackNamed = (id, what, line) => { if (!tracks.has(id)) finding(out, "error", at(line), `${what} the track "${id}", which no episode's ## Tracks declares`); };
      for (const id of scene.reads ?? []) trackNamed(id, "the page reads");
      for (const c of scene.costs ?? []) trackNamed(c.track, "the page costs");
      for (const l of scene.levers ?? []) {
        for (const f of l.check?.feeds ?? []) trackNamed(f.track, `"${l.title}" feeds`, l.line);
        for (const c of l.costs ?? []) trackNamed(c.track, `"${l.title}" costs`, l.line);
      }

      // stage cues are ones the stage knows, on the cards named
      for (const c of scene.stage ?? []) {
        if (known.stageCues && !known.stageCues.has(c.id)) finding(out, "error", at(c.line), `stage cue "${c.id}" is not an onTrigger of any stage in stagecraft/stages.json`);
        if (c.lever && !(scene.levers ?? []).some((l) => l.id === c.lever)) finding(out, "error", at(c.line), `@${c.lever}: there is no lever with that id in this scene`);
      }

      // objectives named exist, with the parts named, on the cards named
      for (const o of scene.objectives ?? []) {
        const parts = known.objectives?.get(o.objective);
        if (known.objectives && !parts) finding(out, "error", at(o.line), `objective "${o.objective}" is not in canon/objectives`);
        else if (parts && o.part && !parts.has(o.part)) finding(out, "error", at(o.line), `objective "${o.objective}" has no part "${o.part}"`);
        if (o.lever && !(scene.levers ?? []).some((l) => l.id === o.lever)) finding(out, "error", at(o.line), `@${o.lever}: there is no lever with that id in this scene`);
      }

      // the flag accounting
      for (const use of uses(scene, file)) {
        if (use.kind === "read") {
          if ("flag" in use.clause) {
            const f = flags.get(use.clause.flag);
            if (!f) finding(out, "error", use.where, `the flag "${use.clause.flag}" is not declared in any episode page`);
            else f.read.push(scene.id);
          } else if (!cast.has(use.clause.person)) finding(out, "error", use.where, `"${use.clause.person}" in a condition is not in cast.md`);
        } else {
          const e = use.effect;
          if (e.type === "set" || e.type === "clear") {
            const f = flags.get(e.flag);
            if (!f) finding(out, "error", use.where, `the flag "${e.flag}" is not declared in any episode page`);
            else if (e.type === "set") f.set.push(scene.id);
          } else if (e.type === "attitude" && !cast.has(e.person)) finding(out, "error", use.where, `"${e.person}" in an effect is not in cast.md`);
          else if (e.type === "thread" && !threads.has(e.thread)) finding(out, "error", use.where, `thread "${e.thread}" is not in any episode page`);
        }
      }
    }
  }

  // A person's held-back true name is known to the table once its flag is set (`known when:`, bi-a67.17): the flag must be
  // declared, and that is a read of it (the leak scan reads it, and the name stops being a secret).
  for (const p of cast.values()) {
    const flag = p["known when"];
    if (p.portrait !== undefined && heldBackOf(p).length) finding(out, "error", { file: "cast.md", line: p.line }, `"${p.name}" is held back, so their portrait is the page's (its ## People), never cast.md's: the stage never draws it from here (H11)`);
    if (p["true name"] && !flag) finding(out, "error", { file: "cast.md", line: p.line }, `"${p.name}" has a true name but no "known when:", the flag that says the table has learned it`);
    if (!flag) continue;
    const f = flags.get(flag);
    if (!f) finding(out, "error", { file: "cast.md", line: p.line }, `"${p.name}": known when "${flag}" is not declared in any episode page`);
    else f.read.push(`cast:${p.id}`);
  }

  for (const f of flags.values()) {
    if (!f.set.length) finding(out, "error", { file: f.file, line: f.line }, `the flag "${f.id}" is never set by any choice, result or landing`);
    if (!f.log && !f.read.length) finding(out, "error", { file: f.file, line: f.line }, `the flag "${f.id}" is set but never read: give it a Because or an "only if:" that pays it off, or mark it (log)`);
  }
  return out;
}

/**
 * A haunt page's checks (design/haunts.md): it can be read out, it has people who remember the group and a deck to draw
 * from, every roll says what each result does, every rumour set can deal a critical success and a critical failure, and
 * a choice on it is built like any other.
 */
function validateHaunt(haunt, at, out, known) {
  if (!haunt.point) finding(out, "error", at(), 'a haunt needs its "The point:" line');
  if (haunt.backdrop && known.briefs && !known.briefs.has(haunt.backdrop)) finding(out, "error", at(), `backdrop "${haunt.backdrop}" is not a scene brief with built Foundry scenes`);
  if (haunt.sound && known.soundscapes && !known.soundscapes.has(haunt.sound)) finding(out, "error", at(), `sound "${haunt.sound}" is not a soundscape`);
  const read = haunt.open?.read ?? [];
  if (!read.length) finding(out, "error", at(), "a haunt needs read-aloud in its ## Open (lines starting with >)");
  if (!haunt.placeNotes?.everyVisit) finding(out, "error", at(), 'a haunt says what the place is like on every visit (## The place, "every visit:")');
  if (!(haunt.regulars ?? []).length) finding(out, "error", at(), "a haunt needs its regulars: the people who remember the group here");
  if ((haunt.regulars ?? []).length > BUDGET.people) finding(out, "error", at(), `${haunt.regulars.length} regulars; at most ${BUDGET.people}`);
  for (const r of haunt.regulars ?? []) {
    if (!r.walkOn && Object.keys(r.byAttitude ?? {}).length < 5) finding(out, "warn", at(r.line), `${r.name} says how they behave at ${Object.keys(r.byAttitude ?? {}).length} of the five attitudes`);
    if (r.faction && !/^[a-z0-9][a-z0-9-]*$/.test(r.faction)) finding(out, "error", at(r.line), `${r.name}'s faction "${r.faction}" is not an id (lower case, with hyphens)`);
  }
  if ((haunt.events ?? []).length < 3) finding(out, "error", at(), `a haunt's deck has ${(haunt.events ?? []).length} event(s); a night needs at least three to draw from`);
  for (const e of haunt.events ?? []) {
    if (!e.text) finding(out, "error", at(e.line), `"${e.title}" says nothing about what happens`);
    if (e.kind === "roll") {
      if (!e.roll) finding(out, "error", at(e.line), `"${e.title}" is a roll and needs roll: what they roll, and against what`);
      if (!e.outcomes?.success || !e.outcomes?.fail) finding(out, "error", at(e.line), `"${e.title}" is a roll and needs at least success: and fail:`);
    }
    if (e.kind === "danger" && !e.fight && !e.outcomes?.fail) finding(out, "warn", at(e.line), `"${e.title}" is a danger with no fight (foe:, press:, retreat:, surrender:) and no failure`);
  }
  for (const s of normalizeRumourSets(haunt.rumours ?? [])) for (const p of rumourSetProblems(s)) finding(out, "error", at((haunt.rumours ?? []).find((x) => x.id === s.id)?.line), p);
  if (!haunt.rest?.hp) finding(out, "error", at(), 'a haunt needs ## Rest, with "hp:" saying how much a night here restores');
  for (const u of [...(haunt.upgrades ?? []), ...(haunt.setbacks ?? [])]) if (!u.text) finding(out, "error", at(u.line), `"${u.title}" says nothing about what changes`);
  if (!haunt.closing?.endsWhen) finding(out, "warn", at(), 'the Closing has no "ends when:" for the GM to recognise the end of the night by');
  for (const lever of haunt.levers ?? []) {
    const l = at(lever.line);
    if (lever.kind !== "choice") continue;
    if (!lever.ask) finding(out, "error", l, "a choice needs ask: the question put to the players");
    if ((lever.options ?? []).length < 2) finding(out, "error", l, "a choice needs at least two options");
    if (lever.each == null) finding(out, "error", l, 'a choice says "each: yes" (every player answers) or "each: no" (the group decides)');
    for (const o of lever.options ?? []) {
      if (!o.blurb) finding(out, "error", l, `option "${o.label}" needs the player's line (Label | player's line | GM's line)`);
      else if (o.blurb.length > BUDGET.blurb) finding(out, "error", l, `option "${o.label}": the player's line is ${o.blurb.length} characters; at most ${BUDGET.blurb}`);
      if (!o.consequence) finding(out, "error", l, `option "${o.label}" needs the GM's line: what choosing it means`);
    }
  }
}

/** The ids of flags read before they could have been set (a Because in a scene that comes before every setter). */
export function readBeforeSet(books) {
  const order = new Map();
  let n = 0;
  for (const book of books) for (const s of book.scenes ?? []) order.set(s.id, n++);
  const firstSet = new Map();
  const reads = [];
  for (const book of books) {
    for (const s of book.scenes ?? []) {
      for (const use of uses(s, s.id)) {
        if (use.kind === "effect" && use.effect.type === "set") {
          const was = firstSet.get(use.effect.flag);
          if (was == null || order.get(s.id) < was) firstSet.set(use.effect.flag, order.get(s.id));
        }
        if (use.kind === "read" && "flag" in use.clause && use.clause.is) reads.push({ flag: use.clause.flag, scene: s.id });
      }
    }
  }
  return reads.filter((r) => firstSet.has(r.flag) && order.get(r.scene) < firstSet.get(r.flag));
}
