#!/usr/bin/env node
/**
 * Bring the haunts into the GM Book: each canon/scenes/rest--*.json and discovery--*.json becomes a haunt page in
 * canon/book/haunts/ (design/gm-book.md §13, bd bi-jrj).
 *
 *   node tools/book/import-haunts.mjs           write the pages, then check them
 *   node tools/book/import-haunts.mjs check     only check: every page against the scene brief it came from
 *
 * The check is the point. Every page is parsed back and compiled into the brief shape the haunt engine reads
 * (core/book/haunt.mjs#hauntBrief), then compared with the original through the engine's own readers: the regulars and
 * their doors, the events and every attitude change they carry, the rumour sets, the upgrades and setbacks, the rest.
 * Then every word a GM reads (voice, topics, questions, the read-aloud, the running order, the notes) is compared too.
 * A page that loses anything is reported and the run fails. Once Ingram edits a page in the Book it is the page that is
 * true, so the check is for the import, not a standing test.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseHaunt } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";
import { hauntBrief } from "../../module/blank-inheritance/scripts/core/book/haunt.mjs";
import { normalizeEvents } from "../../module/blank-inheritance/scripts/core/event-deck.mjs";
import { eventShifts, hauntKey, regularsOf, setbacksOf, upgradesOf } from "../../module/blank-inheritance/scripts/core/haunt-regulars.mjs";
import { normalizeRumourSets } from "../../module/blank-inheritance/scripts/core/rumours.mjs";
import { restOf } from "../../module/blank-inheritance/scripts/core/rest.mjs";
import { deckIdFor } from "../../module/blank-inheritance/scripts/core/event-deck.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SCENES = path.join(REPO, "canon", "scenes");
const OUT = path.join(REPO, "canon", "book", "haunts");

/** The order the City offers them in after Flood Tunnel Clearance, then the haunt Episode One does not offer. */
export const ORDER = [
  "rest--general-hospital",
  "rest--early-night",
  "rest--bathhouse",
  "rest--the-roof",
  "rest--shrine-gate",
  "rest--crew-mess",
  "rest--card-game",
  "rest--rumour-mill",
  "rest--met-office",
  "rest--night-shift",
  "discovery--the-magic-show",
  "rest--the-paper-lantern"
];

/** The beats that are a choice for every player, and the title each takes as a Choice card. */
const CHOICE_TITLES = {
  "rest--night-shift/your-hands": "Kaede's three jobs",
  "discovery--the-magic-show/the-finale": "One volunteer"
};

/** A beat whose words belong with the rumours rather than the Open. */
const RUMOUR_BEATS = new Set(["rest--rumour-mill/a-round"]);

const EPISODE_IDS = { "episode-c1e1-mothers-maiden-name": "c1e1", "episode-c1e2-scheduled-exercise": "c1e2" };
const episodeId = (ref) => EPISODE_IDS[ref] ?? ref;

const one = (text) => String(text ?? "").replace(/\s*\n+\s*/g, " ").trim();
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const DEGREE = { criticalSuccess: "crit", success: "success", failure: "fail", criticalFailure: "critfail" };

function quote(text) {
  return String(text)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `> ${one(p)}`)
    .join("\n>\n");
}

function attitudeToken(person, change) {
  return `[${person} ${change > 0 ? "+" : ""}${change}]`;
}

/** One scene brief as a haunt page. */
export function pageFor(j) {
  const L = [];
  const push = (...lines) => L.push(...lines);
  const minutes = String(j.runsAbout ?? "").replace(/\s*minutes?$/i, "").trim();
  push("---", `id: ${j.id}`, "kind: haunt", `title: ${j.title}`, `place: ${j.intro.position.locationRef}`);
  if (j.intro.where) push(`where: ${one(j.intro.where)}`);
  if (minutes) push(`minutes: ${minutes}`);
  push(`backdrop: ${j.id}`);
  if (j.deckRef) push(`deck: ${j.deckRef}`);
  if (j.haunt?.discovery) push("discovery: yes");
  if (j.haunt?.oneTime) push("one time: yes");
  push("status: drafted", "---", "");
  push(`The point: ${one(j.goal)}`, "");

  const beats = j.beats ?? [];
  const deckAt = beats.findIndex((b) => /draw from the deck/i.test(b.text ?? ""));
  const before = beats.slice(0, Math.max(0, deckAt));
  const deckBeat = deckAt >= 0 ? beats[deckAt] : null;
  const after = deckAt >= 0 ? beats.slice(deckAt + 1) : beats;
  const choiceBeats = beats.filter((b) => b.choicePoint);

  // Open: the read-aloud, then the running order up to the night, in order.
  push("## Open", "");
  push(quote(j.intro.readAloud), "");
  for (const b of before) {
    if (b.choicePoint || RUMOUR_BEATS.has(`${j.id}/${b.id}`)) continue;
    if (b.readAloud) push(quote(b.readAloud), "");
    push(one(b.text), "");
  }
  if (deckBeat?.readAloud) push(quote(deckBeat.readAloud), "");

  push("## The place", "");
  if (j.haunt?.everyVisit) push(`every visit: ${one(j.haunt.everyVisit)}`);
  if (j.haunt?.changes) push(`changes: ${one(j.haunt.changes)}`);
  if (j.intro.firstThing) push(`first thing: ${one(j.intro.firstThing)}`);
  if (j.intro.landmark) push(`landmark: ${one(j.intro.landmark)}`);
  if (j.intro.holdInReserve) push(`hold in reserve: ${one(j.intro.holdInReserve)}`);
  for (const c of j.intro.carriesIn ?? []) push(`- Carries in: ${one(c.when)} | ${one(c.then)}`);
  push("");

  push("## Regulars", "");
  for (const c of j.cast ?? []) {
    const b = c.brief ?? {};
    push(`### ${c.label} {#${c.id}}`);
    if (c.role) push(`is: ${one(c.role)}`);
    if (c.npcRef && c.npcRef !== c.id) push(`npc: ${c.npcRef}`);
    if (b.attitude) push(`start: ${b.attitude}`);
    if (b.faction) push(`faction: ${b.faction}`);
    if (c.walkOn) push("walk on: yes");
    if (c.arrival) push(`arrival: ${one(typeof c.arrival === "string" ? c.arrival : JSON.stringify(c.arrival))}`);
    if (b.wants) push(`wants: ${one(b.wants)}`);
    if (b.opensWith) push(`opens: ${one(b.opensWith)}`);
    if (b.voice?.register) push(`voice: ${one(b.voice.register)}`);
    for (const a of ["hostile", "unfriendly", "indifferent", "friendly", "helpful"]) if (b.byAttitude?.[a]) push(`${a}: ${one(b.byAttitude[a])}`);
    if (b.statblock) push(`statblock: ${one(b.statblock)}`);
    for (const d of b.doors ?? []) push(`- ${cap(d.kind)} at ${d.at}: ${one(d.text)}`);
    for (const t of b.willDiscuss ?? []) push(`- Tells: ${one(t.topic)}${t.note ? ` | ${one(t.note)}` : ""}`);
    for (const t of b.willNotDiscuss ?? []) push(`- Never: ${one(t.topic)}${t.why ? ` | ${one(t.why)}` : ""}`);
    for (const t of b.coercible ?? []) push(`- Pushed: ${one(t.topic)}${t.how ? ` | ${one(t.how)}` : ""}`);
    for (const t of b.voice?.tics ?? []) push(`- Tic: ${one(t)}`);
    for (const t of b.voice?.samples ?? []) push(`- Sample: ${one(t)}`);
    for (const q of b.questions ?? []) push(`- Asked: ${one(q.q)}${q.a ? ` | ${one(q.a)}` : ""}`);
    push("");
  }

  if (choiceBeats.length) {
    push("## Levers", "");
    for (const b of choiceBeats) {
      const title = CHOICE_TITLES[`${j.id}/${b.id}`] ?? cap(b.id.replace(/-/g, " "));
      push(`### Choice · ${title} {#${b.id}}`);
      if (b.readAloud) push(quote(b.readAloud));
      push(`ask: ${one(b.choicePoint.label)}`);
      push(`each: ${b.delivery === "table" ? "no" : "yes"}`);
      if (b.direction) push(`note: ${one(b.direction)}`);
      push(one(b.text));
      for (const o of b.choicePoint.options) push(`- ${one(o.label)} | ${one(o.blurb)} | ${one(o.consequence)}`);
      push("");
    }
  }

  push("## Deck", "");
  if (deckBeat) push(one(deckBeat.text), "");
  for (const e of j.events ?? []) {
    push(`### ${cap(e.kind)} · ${one(e.title)} {#${e.id}}`);
    if (e.text) push(one(e.text));
    if (e.prompt) push(`ask: ${one(e.prompt)}`);
    if (e.check) push(`roll: ${one(e.check)}`);
    const shifts = e.shifts ?? [];
    for (const [engine, key] of Object.entries(DEGREE)) {
      const text = e.outcomes?.[engine];
      const tokens = shifts.filter((s) => s.when === engine).map((s) => attitudeToken(s.regular, s.change));
      if (text || tokens.length) push(`${key}: ${[one(text ?? ""), ...tokens].filter(Boolean).join(" ")}`);
    }
    const any = shifts.filter((s) => !s.when || s.when === "any").map((s) => attitudeToken(s.regular, s.change));
    if (any.length) push(`moves: ${any.join(" ")}`);
    if (e.fight?.foe) push(`foe: ${one(e.fight.foe)}`);
    if (e.fight?.press) push(`press: ${one(e.fight.press)}`);
    if (e.fight?.retreat) push(`retreat: ${one(e.fight.retreat)}`);
    if (e.fight?.surrender) push(`surrender: ${one(e.fight.surrender)}`);
    if (e.note) push(`note: ${one(e.note)}`);
    if (e.episodes?.length) push(`episodes: ${e.episodes.map(episodeId).join(", ")}`);
    push("");
  }

  if (j.rumours?.length) {
    push("## Rumours", "");
    for (const b of beats.filter((x) => RUMOUR_BEATS.has(`${j.id}/${x.id}`))) push(one(b.text), "");
    for (const s of j.rumours) {
      push(`### Set ${s.set} {#${s.id}}`);
      if (s.episode) push(`episode: ${episodeId(s.episode)}`);
      const line = (kind, t) => {
        const parts = [`${kind}: ${one(typeof t === "string" ? t : t.text)}`];
        if (typeof t === "object") {
          if (t.hint) parts.push(`hint: ${one(t.hint)}`);
          if (t.fact) parts.push(`fact: ${t.fact}`);
          if (t.plot) parts.push("plot");
        }
        return `- ${parts.join(" | ")}`;
      };
      for (const t of s.truths) push(line("True", t));
      for (const t of s.lies) push(line("False", t));
      push("");
    }
  }

  if (j.rest?.hp) {
    push("## Rest", "", `hp: ${j.rest.hp}`);
    if (j.rest.buff) push(`buff: ${one(j.rest.buff)}`);
    push("");
  }

  const block = (u, keys) => {
    push(`### ${one(u.title)} {#${u.id}}`, one(u.text));
    if (keys.includes("how") && u.how) push(`how: ${one(u.how)}`);
    if (keys.includes("lasting") && u.lasting) push(`lasting: ${u.lasting}`);
    if (u.rest?.hp) push(`rest: ${u.rest.hp}`);
    if (u.rest?.buff) push(`buff: ${one(u.rest.buff)}`);
    push("");
  };
  if (j.haunt?.upgrades?.length) {
    push("## Upgrades", "");
    for (const u of j.haunt.upgrades) block(u, ["how"]);
  }
  if (j.haunt?.setbacks?.length) {
    push("## Setbacks", "");
    for (const u of j.haunt.setbacks) block(u, ["lasting"]);
  }

  push("## Closing", "");
  for (const b of after) if (!b.choicePoint) push(one(b.text), "");
  if (j.outro?.transition?.line) push(quote(j.outro.transition.line), "");
  if (j.outro?.endsWhen) push(`ends when: ${one(j.outro.endsWhen)}`);
  if (j.outro?.onwards) push(`onwards: ${one(j.outro.onwards)}`);
  if (j.outro?.writeDown?.length) {
    push("");
    for (const w of j.outro.writeDown) push(`- ${one(w)}`);
  }
  push("");

  if (j.notes) {
    push("## Notes", "");
    for (const p of String(j.notes).split(/\n\s*\n/).map((x) => one(x)).filter(Boolean)) push(p, "");
  }
  return L.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

/* ------------------------------------------------------------------ the check */

const norm = (v) => JSON.stringify(v, (k, x) => (typeof x === "string" ? one(x) : x));
const sortShifts = (list) => [...list].sort((a, b) => `${a.regular}${a.when}${a.change}`.localeCompare(`${b.regular}${b.when}${b.change}`));

/** Everything that differs between a page and the brief it came from; empty when nothing was lost. */
export function compare(j, pageText, file = `${j.id}.md`) {
  const out = [];
  const page = parseHaunt(pageText, { file });
  const b = hauntBrief(page);
  const same = (what, a, c) => {
    if (norm(a) !== norm(c)) out.push(`${what} differs:\n    brief ${norm(a).slice(0, 300)}\n    page  ${norm(c).slice(0, 300)}`);
  };
  same("the place its regulars are kept at", hauntKey(j), hauntKey(b));
  same("the deck id", deckIdFor(j), deckIdFor(b));
  same("the rest", restOf(j), restOf(b));
  same("the regulars", regularsOf(j), regularsOf(b));
  same("the events", normalizeEvents(j.events), normalizeEvents(b.events));
  for (const e of j.events ?? []) same(`the attitude changes of ${e.id}`, sortShifts(eventShifts(e, j)), sortShifts(eventShifts(b.events.find((x) => x.id === e.id), b)));
  same("the upgrades", upgradesOf(j), upgradesOf(b));
  same("the setbacks", setbacksOf(j), setbacksOf(b));
  same("the upgrades' and setbacks' rests", [...(j.haunt?.upgrades ?? []), ...(j.haunt?.setbacks ?? [])].map((u) => u.rest ?? null), [...b.haunt.upgrades, ...b.haunt.setbacks].map((u) => u.rest ?? null));
  const rumours = (list) => normalizeRumourSets(list).map((s) => ({ ...s, episode: episodeId(s.episode) }));
  same("the rumours", rumours(j.rumours ?? []), rumours(b.rumours));
  // What the GM reads.
  for (const c of j.cast ?? []) {
    const r = b.cast.find((x) => x.id === c.id);
    if (!r) {
      out.push(`${c.id} is missing`);
      continue;
    }
    const pick = (x) => ({ npcRef: x.npcRef, role: x.role ?? null, arrival: x.arrival ?? null, wants: x.brief?.wants ?? null, opensWith: x.brief?.opensWith ?? null, willDiscuss: x.brief?.willDiscuss ?? [], willNotDiscuss: x.brief?.willNotDiscuss ?? [], coercible: x.brief?.coercible ?? [], voice: { register: x.brief?.voice?.register ?? null, tics: x.brief?.voice?.tics ?? [], samples: x.brief?.voice?.samples ?? [] }, questions: x.brief?.questions ?? [], statblock: x.brief?.statblock ?? null });
    same(`${c.id}'s card`, pick(c), pick(r));
  }
  same("the every-visit description", [j.haunt?.everyVisit, j.haunt?.changes, j.intro.firstThing, j.intro.landmark, j.intro.holdInReserve], [page.placeNotes.everyVisit, page.placeNotes.changes, page.placeNotes.firstThing, page.placeNotes.landmark, page.placeNotes.holdInReserve]);
  same("the carry-ins", j.intro.carriesIn ?? [], page.placeNotes.carriesIn);
  same("the where", j.intro.where ?? null, page.where);
  same("the point", j.goal, page.point);
  const readOf = (text) => String(text).split(/\n\s*\n/).map(one).filter(Boolean);
  const reads = [readOf(j.intro.readAloud), ...(j.beats ?? []).filter((x) => x.readAloud && !x.choicePoint).map((x) => readOf(x.readAloud))];
  same("the read-aloud", reads, page.open.read.map((r) => r.paragraphs));
  const words = (j.beats ?? []).filter((x) => !x.choicePoint).map((x) => one(x.text));
  const pageWords = [...page.open.notes, page.deckLead, page.rumoursLead, ...page.closing.text].filter(Boolean).map(one);
  same("the running order", [...words].sort(), [...pageWords].sort());
  for (const x of (j.beats ?? []).filter((y) => y.choicePoint)) {
    const lever = page.levers.find((l) => l.id === x.id);
    same(`the choice ${x.id}`, { ask: x.choicePoint.label, text: x.text, note: x.direction ?? null, read: x.readAloud ? readOf(x.readAloud) : null, options: x.choicePoint.options.map((o) => [o.label, o.blurb, o.consequence]) }, { ask: lever?.ask, text: lever?.text, note: lever?.note ?? null, read: lever?.read ?? null, options: (lever?.options ?? []).map((o) => [o.label, o.blurb, o.consequence]) });
  }
  same("the closing", [j.outro?.transition?.line ? [one(j.outro.transition.line)] : [], j.outro?.endsWhen ?? null, j.outro?.onwards ?? null, j.outro?.writeDown ?? []], [page.closing.read, page.closing.endsWhen, page.closing.onwards, page.closing.writeDown]);
  same("the notes", String(j.notes ?? "").split(/\n\s*\n/).map(one).filter(Boolean), String(page.notes ?? "").split(/\n\s*\n/).map(one).filter(Boolean));
  same("the title", j.title, page.title);
  return out;
}

const fileFor = (id, i) => `${String(i + 1).padStart(2, "0")}-${id.replace(/^(rest|discovery)--/, "")}.md`;

function main() {
  const check = process.argv.includes("check");
  const missing = readdirSync(SCENES).filter((n) => /^(rest|discovery)--.+\.json$/.test(n)).map((n) => n.replace(/\.json$/, "")).filter((id) => !ORDER.includes(id));
  if (missing.length) throw new Error(`not in the order yet: ${missing.join(", ")}`);
  if (!check) mkdirSync(OUT, { recursive: true });
  let failed = 0;
  for (const [i, id] of ORDER.entries()) {
    const j = JSON.parse(readFileSync(path.join(SCENES, `${id}.json`), "utf8"));
    const file = path.join(OUT, fileFor(id, i));
    const text = check ? (existsSync(file) ? readFileSync(file, "utf8") : null) : pageFor(j);
    if (text === null) {
      console.log(`MISSING ${path.relative(REPO, file)}`);
      failed++;
      continue;
    }
    if (!check) writeFileSync(file, text);
    let problems;
    try {
      problems = compare(j, text, path.relative(REPO, file).replaceAll("\\", "/"));
    } catch (err) {
      problems = [err.message];
    }
    console.log(`${problems.length ? "LOST" : "ok  "} ${path.relative(REPO, file).replaceAll("\\", "/")}${problems.length ? "\n  " + problems.join("\n  ") : ""}`);
    if (problems.length) failed++;
  }
  if (!check && !existsSync(path.join(OUT, "_episode.md"))) {
    writeFileSync(
      path.join(OUT, "_episode.md"),
      [
        "---",
        "id: haunts",
        "title: The night's rests",
        "kind: haunts",
        "---",
        "",
        "The point: Where the group spends a night, run as a menu rather than a script: ten places to rest, one place nobody knew was there, and a bar off Directorate ground. Each remembers how the group behaved last time.",
        ""
      ].join("\n")
    );
  }
  console.log(failed ? `\n${failed} page(s) lost something.` : `\nAll ${ORDER.length} haunts carry everything their scene briefs did.`);
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
