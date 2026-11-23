/**
 * Canaries: strings that must never reach a player. Pure.
 *
 * The leak scan (browser/probes.js `leak`) searches each player's page, and the documents Foundry sent to that client, for them. They
 * come from every field the GM Book keeps for the GM's eyes only (bd bi-a67.13, scope by the QA Agent, 2026-11-23): an episode's
 * point, threads, what is not a thread and what its flags mean; a page's `## Secrets`, its point and its Because lines, a choice's GM
 * line, a check's results by degree, If they, a landing's looks like and becomes; a person's is (where a hidden identity is written),
 * here, wants, voice, pushed, knows, never and next, on the page and in the episode's cast; and on a haunt page its hold in reserve,
 * its events' results and notes, and its regulars' role, wants, voice, lines by attitude, doors, tics, never and pushed. Plus an
 * objective's hidden parts while they are hidden, and any string the caller adds. A person's real name is not here yet: names are
 * short, and when the table learns one is held in the world (bd bi-a67.17).
 *
 * A GM-only line that the table is also told, word for word (read-aloud, Then say, a question and its options, a told line, what a
 * person says first, a haunt's rumours and answers, an objective's visible parts), is never a canary: a line the players are meant to
 * see must not raise an S0. A canary shorter than 12 characters is dropped too: a short phrase is not distinctive enough to mean a
 * leak, and a false S0 costs more trust than it earns.
 *
 * Two severities follow from where a canary is found: on the VISIBLE page it is a leak (S0, the player is reading the GM's page); only in
 * the client's documents it is the known exposure of GitHub #212 (Foundry sends players every document; ownership does not hide it from
 * a browser), recorded for the report and not an S0.
 */

const add = (out, scene, field, text) => {
  if (typeof text === "string" && text.trim()) out.push({ scene, field, text: text.trim() });
};

/**
 * A person's fields for the GM's eyes only (a cast entry, or a person on a page): who they are (where a hidden identity is
 * written: her 2.0 cast's Starfinder peoples hide theirs until the players find them out), what they are doing here, want,
 * sound like and would do next, what pushes them, what they know and will never tell. Not `called` or `opens`: the table
 * is shown and told those.
 */
const PERSON_GM_FIELDS = ["is", "here", "wants", "voice", "pushed", "knows", "never", "next"];

/** The GM-only lines of a set of Book episodes (compiled, as the rig serves them), each with where it came from. */
export function secretLines(books) {
  const out = [];
  for (const book of books) {
    const ep = `episode:${book.episode?.id ?? "?"}`;
    add(out, ep, "the episode's point", book.episode?.point);
    for (const t of book.episode?.threads ?? []) {
      add(out, ep, "a thread's question", t?.ask);
      add(out, ep, "what a thread is not", t?.not);
    }
    for (const n of book.episode?.notThreads ?? []) add(out, ep, "not a thread", typeof n === "string" ? n : n?.text);
    for (const f of book.episode?.flags ?? []) add(out, ep, "what a flag means", f?.means);
    for (const p of book.cast ?? []) for (const field of PERSON_GM_FIELDS) add(out, `cast:${p.id}`, `a person's ${field}`, p[field]);
    for (const page of book.scenes ?? []) {
      for (const text of page.secrets ?? []) add(out, page.id, "secrets", text);
      add(out, page.id, "hold in reserve", page.placeNotes?.holdInReserve);
      add(out, page.id, "the point", page.point);
      for (const b of page.because ?? []) add(out, page.id, "because", b?.text);
      for (const i of page.ifThey ?? []) add(out, page.id, "if they", i?.then);
      for (const l of page.landings ?? []) {
        add(out, page.id, "looks like", l.looksLike);
        add(out, page.id, "becomes", l.becomes);
      }
      for (const p of page.people ?? []) for (const field of PERSON_GM_FIELDS) add(out, page.id, `a person's ${field}`, p[field]);
      for (const lever of page.levers ?? []) {
        for (const o of lever.options ?? []) add(out, page.id, "a choice's GM line", o.consequence);
        for (const [degree, o] of Object.entries(lever.outcomes ?? {})) add(out, page.id, `a result (${degree})`, o?.text);
      }
      for (const e of page.events ?? []) {
        for (const [degree, o] of Object.entries(e.outcomes ?? {})) add(out, page.id, `an event's result (${degree})`, o?.text);
        add(out, page.id, "an event's note", e.note);
      }
      for (const r of page.regulars ?? []) {
        for (const field of ["role", "is", "wants", "voice"]) add(out, page.id, `a regular's ${field}`, r[field]);
        for (const [attitude, line] of Object.entries(r.byAttitude ?? {})) add(out, page.id, `a regular when ${attitude}`, line);
        for (const d of r.doors ?? []) add(out, page.id, "a regular's door", d?.text);
        for (const tic of r.tics ?? []) add(out, page.id, "a regular's tic", tic);
        for (const pair of [...(r.never ?? []), ...(r.pushed ?? [])]) {
          add(out, page.id, "a regular's never or pushed", pair?.first);
          add(out, page.id, "a regular's never or pushed", pair?.second);
        }
      }
    }
  }
  return out;
}

/**
 * The objectives' GM-only lines: what the GM is told they want, and each hidden part while the world has not revealed it
 * (`revealed` holds "<objective>/<part>"; null when the world could not be read, and then no hidden part is listed).
 */
export function objectiveSecretLines(objectives, revealed = new Set()) {
  const out = [];
  for (const o of objectives ?? []) {
    add(out, `objective:${o.id}`, "the GM's want", o.want?.gm);
    if (!revealed) continue;
    for (const p of o.parts ?? []) {
      if (!p.hidden || revealed.has(`${o.id}/${p.id}`)) continue;
      add(out, `objective:${o.id}`, "a hidden part", p.text);
      add(out, `objective:${o.id}`, "a hidden part", p.detail);
    }
  }
  return out;
}

/** What the table is told or shown, from the same Books and objectives: a GM-only line found in it word for word is no canary. */
export function toldLines(books, objectives = [], revealed = new Set()) {
  const out = [];
  const told = (text) => {
    if (typeof text === "string" && text.trim()) out.push(text);
  };
  const readOut = (blocks) => {
    for (const r of blocks ?? []) {
      if (typeof r === "string") told(r);
      else for (const p of r?.paragraphs ?? []) told(p);
    }
  };
  for (const book of books) {
    for (const p of book.cast ?? []) {
      told(p.opens);
      told(p.called);
    }
    // The Book's papers (bi-a67.19) are given to the players: their words, without the markup.
    for (const h of book.handouts ?? []) told(String(h.body ?? "").replace(/<[^>]+>/g, " "));
    for (const page of book.scenes ?? []) {
      readOut(page.open?.read);
      for (const s of page.open?.say ?? []) told(s);
      for (const lever of page.levers ?? []) {
        told(lever.ask);
        readOut(lever.read);
        for (const point of lever.points ?? []) told(point);
        for (const o of lever.options ?? []) {
          told(o.label);
          told(o.blurb);
        }
      }
      for (const l of page.landings ?? []) told(l.told);
      for (const p of page.people ?? []) {
        told(p.opens);
        told(p.called);
      }
      for (const e of page.events ?? []) told(e.ask);
      for (const r of page.regulars ?? []) {
        told(r.opens);
        for (const s of r.samples ?? []) told(s);
        for (const a of r.asked ?? []) told(a?.second);
        for (const t of r.tells ?? []) told(t?.second);
      }
      for (const set of page.rumours ?? []) for (const x of [...(set.truths ?? []), ...(set.lies ?? [])]) told(x?.text);
      readOut(page.closing?.read);
    }
  }
  for (const o of objectives ?? []) {
    for (const text of [o.title, o.said, o.brief, o.closes]) told(text);
    for (const p of o.parts ?? []) {
      if (p.hidden && !revealed.has(`${o.id}/${p.id}`)) continue;
      told(p.text);
      told(p.detail);
    }
  }
  return out;
}

const flat = (text) => String(text).replace(/\s+/g, " ").trim();

/** The key the stage remembers a person's name under (core/stage-names.mjs#nameKeyOf): their NPC id, else their cast id. */
export const nameKeyOfCast = (p) => p?.npc ?? p?.id ?? null;

/**
 * The names held back from the table (bd bi-a67.17), each a whole word to search players' visible text for:
 * - a protected person (a cast entry with `called:`) whose name the world has not learned (`knownNames`, the stage's
 *   name keys): their name and their short name;
 * - a person's `true name:` (a hidden identity: Doctor Mordant's own, a disguise's wearer) while their `known when:` flag
 *   is not set in the Book (`flags`).
 * `knownNames` or `flags` null means the world could not be read, and then nothing of that kind is listed.
 */
export function heldBackNames(books, { knownNames = null, flags = null } = {}) {
  const out = [];
  const seen = new Set();
  const put = (name, person, why, except) => {
    const n = flat(name ?? "");
    if (n.length < 3 || seen.has(n)) return;
    seen.add(n);
    out.push({ name: n, person, why, ...(except ? { except } : {}) });
  };
  // A name the person's own caption says aloud ("the goblin with the chalk") is what the table calls them, shown by design (the
  // Boss, M2): the canary keeps the name, with that caption as its exception, and the probe takes the caption's words out of the
  // text before it looks, so the name is still caught anywhere else.
  const inCaption = (name, called) => {
    const escaped = flat(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=[^\\p{L}\\p{N}]|$)`, "iu").test(String(called ?? ""));
  };
  for (const book of books ?? []) {
    for (const p of book.cast ?? []) {
      if (knownNames && typeof p.called === "string" && p.called.trim() && !knownNames.has(nameKeyOfCast(p))) {
        const except = (name) => (inCaption(name, p.called) ? [flat(p.called)] : undefined);
        put(p.name, p.id, `held back until the table learns it (called "${p.called.trim()}")`, except(p.name));
        if (p.short && p.short !== p.name) put(p.short, p.id, "the short name of a held-back person", except(p.short));
      }
      if (flags && p["true name"] && !flags.has(p["known when"])) {
        for (const n of String(p["true name"]).split(",")) put(n, p.id, `a true name, until "${p["known when"]}" is set`);
      }
    }
  }
  return out;
}

/**
 * Distinct, distinctive strings to search for: the opening of each GM-only line, long enough to mean something, and never one the
 * table is told. `objectives` are the authored objectives the rig serves; `revealed` is which of their hidden parts the world has
 * revealed, or null when it could not be read, and then no hidden part is searched at all (a false S0 after a reveal is worse than none).
 * `extra` strings are the caller's own and are searched as they are.
 */
export function canaryStrings(books, extra = [], { objectives = [], revealed = new Set(), knownNames = null, flags = null } = {}) {
  return [...lineCanaries(books, extra, { objectives, revealed }), ...heldBackNames(books, { knownNames, flags }).map(({ name, except }) => (except ? { name, except } : { name }))];
}

function lineCanaries(books, extra, { objectives, revealed }) {
  const lines = [...secretLines(books), ...objectiveSecretLines(objectives, revealed)];
  const told = toldLines(books, objectives, revealed ?? new Set()).map((t) => flat(t).toLowerCase());
  const seen = new Set();
  const out = [];
  const take = (line, { checkTold }) => {
    const text = flat(line).slice(0, 90);
    if (text.length < 12 || seen.has(text)) return;
    if (checkTold && told.some((t) => t.includes(text.toLowerCase()))) return;
    seen.add(text);
    out.push(text);
  };
  for (const line of lines) take(line.text, { checkTold: true });
  for (const line of extra) take(line, { checkTold: false });
  return out;
}

/** What a scan result means: visible page text is a leak; documents alone are the known baseline. */
export function judgeLeaks(result) {
  const ui = result?.ui ?? [];
  const documents = result?.documents ?? [];
  return {
    leak: ui.length > 0,
    severity: ui.length ? "S0" : documents.length ? "S3" : null,
    summary: ui.length ? `${ui.length} GM-only string(s) are visible on a player's screen` : documents.length ? `${documents.length} GM-only string(s) are in documents sent to this client but not on its screen (the known exposure, GitHub #212)` : "no GM-only string found",
    ui,
    documents
  };
}
