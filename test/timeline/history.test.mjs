// History (Ingram, 2026-10-31, D107): one line of the lore before Episode 0, public above and secret below, every dated event
// on it and the gaps shaded; the Timeline holds Episode 0 onwards. And `story history` prints the same events, as the one version to retell.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

import { historyEvents, historyX, historySpan, historyGaps, layoutHistory, bundleHistory, historyText, isPublicKnowledge, HISTORY_ENDS_AT, yearsWords } from "../../module/blank-inheritance/scripts/core/timeline-history.mjs";
import { UNIT_DAYS } from "../../module/blank-inheritance/scripts/core/timeline-when.mjs";
import { loadModel, ROOT } from "../../tools/story/lib.mjs";
import { snapshot } from "../../tools/story/snapshot.mjs";
import { CORE_FILES, PAGE_FILES } from "../../tools/timeline/server.mjs";

const Y = UNIT_DAYS.year;
const ev = (id, years, side = "secret", extra = {}) => ({ id: `event:${id}`, ref: id, entity: "e", entityTitle: "E", title: id, text: id, side, at: HISTORY_ENDS_AT - years * Y, from: HISTORY_ENDS_AT - years * Y, to: HISTORY_ENDS_AT - years * Y, years, ink: true, ...extra });

test("public is what the world knows; everything else is secret", () => {
  assert.equal(isPublicKnowledge("some"), true);
  assert.equal(isPublicKnowledge("everyone"), true);
  assert.equal(isPublicKnowledge("few"), false);
  assert.equal(isPublicKnowledge("nobody"), false);
  assert.equal(isPublicKnowledge(null), false);
});

test("the line runs from the oldest event (0) to Episode 0 (1), on a log scale so last year and two centuries both have room", () => {
  const span = 200;
  assert.equal(historyX(HISTORY_ENDS_AT, span), 1);
  assert.ok(Math.abs(historyX(HISTORY_ENDS_AT - 200 * Y, span)) < 1e-9);
  const xs = [200, 100, 42, 10, 1].map((y) => historyX(HISTORY_ENDS_AT - y * Y, span));
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] > xs[i - 1], "later is further right");
  assert.ok(xs[4] - xs[3] > 0.1, "the last ten years get a real share of the line");
  assert.equal(historySpan([ev("a", 42)]), 100, "at least a century is drawn");
  assert.equal(yearsWords(42.2), "about 42 years ago");
  assert.equal(yearsWords(1), "about a year ago");
  assert.equal(yearsWords(0.1), "about 1 month ago");
});

test("a long stretch with nothing on it is a gap; a short one is not", () => {
  const gaps = historyGaps([ev("a", 200), ev("b", 150), ev("c", 42), ev("d", 40), ev("e", 1)]);
  assert.deepEqual(gaps.map((g) => [g.older, g.newer]), [[150, 42], [40, 1]]);
});

test("notes on one side never overlap, each is as tall as it needs, and three in one place stack away from the line", () => {
  const events = [ev("a", 50), ev("b", 49.9), ev("c", 49.8), ev("d", 10, "public"), ev("e", 1)];
  const width = 1400, noteWidth = 230, gap = 10;
  const heightOf = (e) => (e.id === "event:b" ? 200 : 100);
  const { rows, extent } = layoutHistory(events, { width, noteWidth, gap, heightOf });
  assert.equal(extent.public, 100);
  assert.equal(rows.get("event:b").h, 200, "a note with more words is taller");
  const secret = events.filter((e) => e.side === "secret").map((e) => ({ id: e.id, ...rows.get(e.id) }));
  for (const p of secret) for (const q of secret) {
    if (p === q) continue;
    const across = Math.abs(p.x - q.x) < noteWidth + gap;
    if (across) assert.ok(p.d + p.h + gap <= q.d || q.d + q.h + gap <= p.d, `${p.id} and ${q.id} overlap`);
  }
  assert.ok(extent.secret >= 100 + 200 + 100, "three in one place stack");
});

test("a crowded moment folds into one note that says each entry in its own words, and opens on request", () => {
  const events = [ev("a", 200), ev("b", 200), ev("c", 200), ev("d", 200, "secret", { entityTitle: "F", text: "F did a thing." }), ev("e", 42)];
  const folded = bundleHistory(events, { width: 1400 });
  const bundle = folded.find((i) => i.kind === "bundle");
  assert.ok(bundle, "four at one moment become a bundle");
  assert.equal(bundle.members.length, 4);
  assert.equal(bundle.who, "E (3), F");
  // Ingram, 2026-10-31: a fold that read only "Manako (2)" said nothing; "The text needs to be the entry".
  assert.deepEqual(bundle.entries.map((en) => [en.who, en.text]), [["E", "a"], ["E", "b"], ["E", "c"], ["F", "F did a thing."]]);
  assert.ok(bundle.title.includes("F: F did a thing."), "its plain words are the entries, not only the names");
  const view = fs.readFileSync(path.join(ROOT, "tools/timeline/page/history.js"), "utf8");
  assert.ok(view.includes("for (const en of it.entries)") && view.includes("`hn-entry reach-"), "the page draws each entry's words in the folded note");
  assert.ok(folded.some((i) => i.id === "event:e"), "a lone event stays itself");
  const opened = bundleHistory(events, { width: 1400, open: new Set([bundle.id]) });
  assert.equal(opened.filter((i) => i.kind === "bundle").length, 0);
  assert.equal(opened.length, 5);
  assert.equal(bundleHistory(events.slice(0, 3), { width: 1400 }).filter((i) => i.kind === "bundle").length, 1, "events at one moment always fold: their lines would share a place");
  assert.equal(bundleHistory([ev("p", 50), ev("q", 30), ev("r", 10)], { width: 1400 }).filter((i) => i.kind === "bundle").length, 0, "three close but apart stay themselves");
});

test("REAL DATA: only what happened before Episode 0 is on the line, the story D101 to D106 settled is on it, and public and secret are apart", () => {
  const snap = snapshot(loadModel(), { web: false });
  const events = historyEvents(snap);
  // 86 before D116 merged real duplicates; every event the story leans on stays.
  assert.ok(events.length >= 75, `${events.length} events`);
  assert.ok(events.every((e) => e.at < HISTORY_ENDS_AT), "nothing from Episode 0 onwards");
  for (let i = 1; i < events.length; i++) assert.ok(events[i].at >= events[i - 1].at, "oldest first");
  const at = (ref) => events.find((e) => e.ref === ref);
  for (const ref of ["manako.the-sample-and-the-spill", "manako.fired", "manako.conference-entry", "aoi.met-and-married-quickly", "envoy.the-shots", "envoy.two-trials", "hori.quit-out-of-honour", "cicada.began-when", "rift.opened"]) assert.ok(at(ref), `${ref} is on the line`);
  assert.equal(Math.round(at("manako.the-sample-and-the-spill").years), 42);
  assert.equal(Math.round(at("envoy.the-shots").years), 1);
  assert.equal(at("manako.the-sample-and-the-spill").side, "secret");
  assert.equal(at("rift.opened").side, "public");
  for (const e of events) assert.equal(e.side, isPublicKnowledge(e.known) ? "public" : "secret", e.ref);
  const { lines } = historyText(snap);
  assert.equal(lines.length, events.length);
  assert.ok(lines.some((l) => /SECRET {2}Manako: About forty-two years ago Manako, a junior Directorate chemist of twenty/.test(l)));
});

test("story history prints the same events, oldest first: the one version to retell", () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, "tools/story/story.mjs"), "history"], { cwd: ROOT, encoding: "utf8" });
  assert.match(out, /^# History: the lore before Episode 0 \(\d+ events, oldest first\)/);
  assert.ok(out.indexOf("rift.opened") < out.indexOf("manako.the-sample-and-the-spill"));
  assert.ok(out.indexOf("manako.the-sample-and-the-spill") < out.indexOf("envoy.the-shots"));
});

test("the History tab draws the one line, and the page and the copy carry its files", () => {
  const app = fs.readFileSync(path.join(ROOT, "tools/timeline/page/app.js"), "utf8");
  const html = fs.readFileSync(path.join(ROOT, "tools/timeline/page/index.html"), "utf8");
  assert.ok(app.includes('import { createHistory } from "./history.js";'));
  assert.ok(app.includes("historyView.draw(scroll);"));
  assert.ok(PAGE_FILES.includes("history.js"));
  assert.ok(CORE_FILES.includes("timeline-history.mjs"));
  for (const css of [".hist-line", ".hist-note.public", ".hist-note.secret", ".hist-gap", ".hist-note.bundle"]) assert.ok(html.includes(css), css);
  assert.match(html, /The lore before Episode 0 on one line: public above, secret below/);
});

// ---- D108: exact years, and sections to zoom into
import { parseWhen, formatWhen, resolveWhen } from "../../module/blank-inheritance/scripts/core/timeline-when.mjs";
import { HISTORY_SECTIONS, sectionOf, sectionEvents, sectionBounds, sectionX, sectionTicks, yearAt, spanWords, daysOfYear } from "../../module/blank-inheritance/scripts/core/timeline-history.mjs";

test("a when can be a span of years in AR and a year before AR, and refuses a span that runs backwards", () => {
  for (const w of ["4879 to 4882 AR", "-15079 AR", "4721 AR"]) assert.equal(formatWhen(parseWhen(w)), w);
  const span = resolveWhen(parseWhen("4879 to 4882 AR"));
  assert.equal(yearAt(span.from), 4879);
  assert.equal(yearAt(span.to - 1), 4882);
  assert.ok(resolveWhen(parseWhen("-15079 AR")).at < resolveWhen(parseWhen("4721 AR")).at);
  assert.throws(() => parseWhen("4882 to 4879 AR"), /earlier to the later/);
  assert.equal(spanWords(span.from, span.to), "42 to 39 years ago");
});

test("the sections cover all of history in order, end at Episode 0, and each draws only its own years", () => {
  for (let i = 1; i < HISTORY_SECTIONS.length; i++) assert.equal(HISTORY_SECTIONS[i].from, HISTORY_SECTIONS[i - 1].to, "no gap and no overlap between sections");
  assert.equal(HISTORY_SECTIONS.at(-1).to, 4921);
  const b = sectionBounds(HISTORY_SECTIONS.find((s) => s.id === "manakos-fall"), []);
  assert.equal(sectionX(daysOfYear(4875), b), 0);
  assert.equal(sectionX(daysOfYear(4890), b), 1);
  assert.equal(sectionX(daysOfYear(4721), b), 0, "a date before the section is clipped to its start");
  const ticks = sectionTicks(b);
  assert.ok(ticks.length >= 5 && ticks.length <= 16);
  assert.ok(ticks.every((t) => /^\d+ AR$/.test(t.label)), "years are written plainly, without commas");
});

test("REAL DATA: every event before Episode 0 has an exact year (only the last month before intake keeps its words), and the sections hold the story where it happened", () => {
  const snap = snapshot(loadModel(), { web: false });
  const events = historyEvents(snap);
  const loose = events.filter((e) => !/^(?:[A-Z][a-z]+ )?-?\d+( to -?\d+)? AR$/.test(e.when || ""));
  assert.deepEqual(loose.map((e) => e.ref), ["cicada.harbour-road-clash"], "everything else is a year (or a month of one) in AR");
  const where = (ref) => sectionOf(events.find((e) => e.ref === ref)).id;
  assert.equal(where("generation-ship.crashed"), "the-ships");
  assert.equal(where("rift.opened"), "first-impact");
  assert.equal(where("directorate.came-to-kurose"), "the-directorate");
  assert.equal(where("manako.the-sample-and-the-spill"), "manakos-fall");
  assert.equal(where("envoy.the-shots"), "aoi-and-the-envoy");
  const fall = sectionEvents(events, HISTORY_SECTIONS.find((s) => s.id === "manakos-fall")).map((e) => e.ref);
  assert.ok(fall.includes("manako.conference-entry") && fall.includes("watcher.drowning-instrument"), "a span that runs into a section is drawn in it");
  assert.equal(events.find((e) => e.ref === "manako.the-sample-and-the-spill").when, "4879 AR");
  assert.equal(events.find((e) => e.ref === "generation-ship.crashed").when, "-15079 AR");
});

test("the History view zooms by section: bands to click, a bar of sections, the wheel over the line", () => {
  const view = fs.readFileSync(path.join(ROOT, "tools/timeline/page/history.js"), "utf8");
  for (const piece of ["HISTORY_SECTIONS", "hist-band", "setSection(", "addEventListener(\"wheel\"", "MAX_ZOOM", "hist-back", "hist-front", "yearLabel("]) assert.ok(view.includes(piece), piece);
});

// ---- clearer lines, moments and regions (Ingram, 2026-10-31)
import { REGION_DAYS } from "../../module/blank-inheritance/scripts/core/timeline-history.mjs";

/** Every pair of notes on one side, as the page draws them: no note covers another note's line, and no two notes overlap. */
function linesRunClear(items, layout, { noteWidth, lead, gap }) {
  const placed = items.map((it) => ({ it, ...layout.rows.get(it.id) })).map((p) => ({ ...p, left: p.x - lead, right: p.x - lead + noteWidth }));
  const problems = [];
  for (const a of placed) for (const b of placed) {
    if (a === b || a.it.side !== b.it.side) continue;
    const across = a.left < b.right + gap && b.left < a.right + gap;
    if (across && a.d < b.d + b.h + gap && b.d < a.d + a.h + gap) problems.push(`${a.it.id} overlaps ${b.it.id}`);
    if (b.d < a.d && b.left - 3 <= a.x && a.x <= b.right + 3) problems.push(`${a.it.id}'s line runs behind ${b.it.id}`);
  }
  return problems;
}

test("REAL DATA: on the whole line and in every section, every note's line runs clear to its place: no note covers it, no two notes overlap", () => {
  const snap = snapshot(loadModel(), { web: false });
  const all = historyEvents(snap);
  const opts = { noteWidth: 240, lead: 14, gap: 12 };
  const span = historySpan(all);
  const views = [{ name: "all", events: all, frac: (d) => historyX(d, span), width: 2400 }];
  for (const s of HISTORY_SECTIONS) { const b = sectionBounds(s, all); const ev = sectionEvents(all, s); views.push({ name: s.id, events: ev, frac: (d) => sectionX(d, b), width: Math.max(1200, ev.length * 90) }); }
  for (const v of views) {
    const items = bundleHistory(v.events, { width: v.width, xOf: v.frac });
    const layout = layoutHistory(items, { width: v.width, xOf: v.frac, heightOf: (it) => 90 + (it.text || it.title || "").length / 3, ...opts });
    assert.deepEqual(linesRunClear(items, layout, { width: v.width, ...opts }), [], v.name);
  }
});

test("a region of time is anchored where it begins and drawn as a bracket; a moment is a dot", () => {
  const snap = snapshot(loadModel(), { web: false });
  const events = historyEvents(snap);
  const spill = events.find((e) => e.ref === "manako.the-sample-and-the-spill");
  const years = events.find((e) => e.ref === "manako.private-experiments");
  assert.equal(spill.region, false, "4879 AR is a moment");
  assert.equal(years.region, true, "4879 to 4882 AR is a region");
  assert.equal(years.anchor, years.from);
  assert.ok(years.to - years.from > REGION_DAYS);
  const view = fs.readFileSync(path.join(ROOT, "tools/timeline/page/history.js"), "utf8");
  const html = fs.readFileSync(path.join(ROOT, "tools/timeline/page/index.html"), "utf8");
  for (const piece of ["hist-bracket", "it.region", "\"mouseenter\"", "classList.add(\"hot\")"]) assert.ok(view.includes(piece), piece);
  for (const css of [".hist-bracket", ".hist-stem.region", ".hist-canvas.focus", ".hist-note.region"]) assert.ok(html.includes(css), css);
});

// ---- the line keeps order, not scale (Ingram, 2026-10-31)
import { orderScale, whenWords, monthWords } from "../../module/blank-inheritance/scripts/core/timeline-history.mjs";

test("the line keeps order, not scale: places stand evenly apart, and long years become a labelled break", () => {
  const s = orderScale([ev("a", 200), ev("b", 199), ev("c", 42), ev("d", 41), ev("e", 1)], { step: 50, breakPx: 60 });
  assert.equal(s.knots.length, 5);
  for (let i = 1; i < s.knots.length; i++) assert.ok(s.knots[i].x > s.knots[i - 1].x, "in order");
  assert.equal(s.knots[1].x - s.knots[0].x, 50, "a year apart is one step");
  assert.equal(s.breaks.length, 2, "157 years and 40 years are breaks");
  assert.equal(s.breaks[0].years, 157);
  assert.equal(s.knots[2].x - s.knots[1].x, 110, "a break adds its own width, not the years'");
  assert.ok(s.px(daysOfYear(4800)) > s.knots[1].x && s.px(daysOfYear(4800)) < s.knots[2].x, "a date between two places sits between them");
});

test("REAL DATA: the whole of history in order fits a few screens, not tens of them", () => {
  const all = historyEvents(snapshot(loadModel(), { web: false }));
  const s = orderScale(all, { step: 44 });
  assert.ok(s.width < 2500, `${s.width}px`);
  assert.ok(s.breaks.some((b) => b.from === 4801 && b.to === 4879), "the Directorate's quiet century is a break");
  const view = fs.readFileSync(path.join(ROOT, "tools/timeline/page/history.js"), "utf8");
  const html = fs.readFileSync(path.join(ROOT, "tools/timeline/page/index.html"), "utf8");
  for (const piece of ["orderScale(", "hist-stage", "hist-scroll", "stage.append(s)"]) assert.ok(view.includes(piece), piece);
  for (const css of [".hist-stage", ".hist-scroll", ".hist-break"]) assert.ok(html.includes(css), css);
});

// ---- the old campaign ran a few months (Ingram, 2026-10-31, D110): a when can name a Golarion month
test("a when can name a Golarion month, which falls inside its year and in month order", () => {
  for (const w of ["Pharast 4721 AR", "about Kuthona 4720 AR"]) assert.equal(formatWhen(parseWhen(w)), w);
  const abadius = resolveWhen(parseWhen("Abadius 4721 AR")), pharast = resolveWhen(parseWhen("Pharast 4721 AR"));
  const year = resolveWhen(parseWhen("4721 AR"));
  assert.ok(abadius.at < pharast.at, "months run in order");
  assert.ok(pharast.from >= year.from && pharast.to <= year.to, "a month lies inside its year");
  assert.equal(yearAt(pharast.at), 4721);
  assert.ok(resolveWhen(parseWhen("Kuthona 4720 AR")).at < abadius.at, "the last month of one year comes before the first of the next");
  assert.throws(() => parseWhen("Smarch 4721 AR"), /Golarion's/);
});

test("a date counted from another event reads as its month and year, with how long after what", () => {
  const at = resolveWhen(parseWhen("Sarenith 4721 AR")).at + 3;
  assert.deepEqual(whenWords("3 days after a.siege", at, () => "Baldwin Manor"), { when: "Sarenith 4721 AR", after: "3 days after Baldwin Manor" });
  assert.deepEqual(whenWords("4879 AR", 0, () => ""), { when: "4879 AR", after: null });
  assert.equal(monthWords(resolveWhen(parseWhen("Abadius 4721 AR")).at), "Abadius 4721 AR");
  assert.equal(monthWords(resolveWhen(parseWhen("Kuthona 4720 AR")).at), "Kuthona 4720 AR");
  const view = fs.readFileSync(path.join(ROOT, "tools/timeline/page/history.js"), "utf8");
  assert.ok(view.includes("it.after ||"), "the note's second line says how long after what");
});

test("the old campaign's few months spread its events over Pharast to Sarenith 4721 AR, in story order (D110)", () => {
  const events = historyEvents(snapshot(loadModel()));
  const at = (ref) => { const e = events.find((x) => x.ref === ref); assert.ok(e, ref); return e.at; };
  const order = ["founders.the-inquisitors", "founders.the-nuns", "mitflits.gauntlight-council", "baldwin-manor.the-siege", "generation-ship.buried-and-inside", "mother.met-by-the-four", "rift.the-fumble", "nirvana.the-way-back", "rift.arrived-late"];
  for (let i = 1; i < order.length; i++) assert.ok(at(order[i - 1]) < at(order[i]), `${order[i - 1]} before ${order[i]}`);
  const crowd = events.filter((e) => Math.abs(e.at - at("rift.the-fumble")) < 0.01).length;
  assert.ok(crowd <= 6, `no more than six events share First Impact's day (${crowd})`);
});

// ---- the line and its notes are placed together (Ingram, 2026-10-31: "the width of the timeline has exploded")
import { placeHistory } from "../../module/blank-inheritance/scripts/core/timeline-history.mjs";

test("placing the line with its notes: a long run of close events steps down in staircases and starts again, never climbing for ever", () => {
  const run = Array.from({ length: 30 }, (_, i) => ev(`e.${i}`, 300 - i));
  const room = { public: 300, secret: 300 };
  const { rows, extent, width } = placeHistory(run, { room, noteWidth: 240, gap: 10, lead: 12, heightOf: () => 90, step: 24 });
  assert.ok(extent.secret <= room.secret, `the notes stay inside their side (${extent.secret})`);
  assert.ok(width < 30 * 240, `the run is far shorter than a note's width per event (${width})`);
  const r = [...rows.values()];
  for (const a of r) for (const b of r) {
    if (a === b) continue;
    const across = a.left < b.right && b.left < a.right, upDown = a.d < b.d + b.h && b.d < a.d + a.h;
    assert.ok(!(across && upDown), "no two notes overlap");
    // b's line runs from the line to b.d at b.x: it may not pass through a nearer note a.
    assert.ok(!(a.left - 3 <= b.x && b.x <= a.right + 3 && a.d < b.d), "every line runs clear to its note");
  }
});

test("REAL DATA: placed together, the whole of history fits its height and stays a few screens wide, every line clear", () => {
  const events = historyEvents(snapshot(loadModel(), { web: false }));
  const base = orderScale(events, { step: 48 });
  const items = bundleHistory(events, { width: base.width, xOf: (d) => base.px(d) / base.width });
  const room = { public: 160, secret: 340 };
  const { rows, extent, width } = placeHistory(items, { room, noteWidth: 240, gap: 12, lead: 14, heightOf: () => 110 });
  assert.ok(extent.public <= room.public && extent.secret <= room.secret, "no note leaves its side");
  assert.ok(width < 4000, `a few screens wide, not tens (${width})`);
  for (const side of ["public", "secret"]) {
    const r = items.filter((it) => it.side === side).map((it) => rows.get(it.id));
    for (const a of r) for (const b of r) if (a !== b) assert.ok(!(a.left - 3 <= b.x && b.x <= a.right + 3 && a.d < b.d), "every line runs clear");
  }
});

test("the History page places the line with its notes and keeps them inside the window", () => {
  const view = fs.readFileSync(path.join(ROOT, "tools/timeline/page/history.js"), "utf8");
  for (const piece of ["placeHistory(items", "pane.clientHeight", "LABEL_H", "k.year === lastYear", "lastBand + 4"]) assert.ok(view.includes(piece), piece);
  const html = fs.readFileSync(path.join(ROOT, "tools/timeline/page/index.html"), "utf8");
  assert.ok(html.includes("@media (max-height: 820px) { .hist-head p"), "a short window keeps the header to one line");
});

// D114 (2026-11-01): "We should focus on history and content up to Episode 2 only, everything after Episode 2 is
// Ethereal". The thin spots on History are the lore Episodes 0 to Two lean on that is still pencil.
import { historyReach } from "../../module/blank-inheritance/scripts/core/timeline-history.mjs";

test("how far lore reaches into play: told or named up to Episode Two, behind someone on stage there, or ethereal", () => {
  const snap = {
    now: { chapter: 1 },
    facts: [
      { id: "a.told", told: "in:s1" }, { id: "a.named", told: "later" }, { id: "b.behind", told: "later" },
      { id: "b.behind-ink", told: "later" }, { id: "c.far", told: "in:s9" },
    ],
    scenes: [{ id: "s1", chapter: 1 }, { id: "s9", chapter: 5 }],
    citations: { "a.named": [{ file: "canon/scenes/s1.json" }], "c.far": [{ file: "canon/scenes/s9.json" }, { file: "canon/decisions/D001.md" }] },
    pages: [{ episode: "c1e2", title: "The Range", castEntities: ["b"], place: null }, { episode: "c2e1", title: "Later", castEntities: ["c"], place: null }],
  };
  const events = [
    ev("a.told", 50, "public", { entity: "a", ink: false }), ev("a.named", 50, "public", { entity: "a" }),
    ev("b.behind", 40, "secret", { entity: "b", entityTitle: "Bee", ink: false }), ev("b.behind-ink", 40, "secret", { entity: "b" }),
    ev("c.far", 30, "secret", { entity: "c", ink: false }),
  ];
  const r = historyReach(snap, events);
  assert.deepEqual(r.get("event:a.told"), { reach: "thin", how: "told", why: "told in s1" });
  assert.equal(r.get("event:a.named").reach, "firm");
  assert.match(r.get("event:a.named").why, /named by scenes\/s1/);
  assert.deepEqual(r.get("event:b.behind"), { reach: "thin", how: "behind", why: "Bee is on stage in The Range, so this stands behind the scene" });
  assert.equal(r.get("event:b.behind-ink").reach, "firm");
  assert.equal(r.get("event:c.far").reach, "later", "told in chapter 5 and on stage only in Chapter 2: ethereal");
});

test("real canon: some lore is thin up to Episode Two, and the page rings it, fades the rest on request, and edits in place", () => {
  const snap = snapshot(loadModel());
  const r = historyReach(snap, historyEvents(snap));
  const n = (k) => [...r.values()].filter((v) => v.reach === k).length;
  assert.ok(n("thin") + n("firm") > 0 && n("later") > 0);
  const page = fs.readFileSync(path.join(ROOT, "tools/timeline/page/history.js"), "utf8");
  for (const want of ["historyReach", "reach-${r}", "focus-now", "Up to Episode Two", "openEditor", "editor.editOps(entry", "editor.run("]) assert.ok(page.includes(want), `history.js has ${want}`);
  const css = fs.readFileSync(path.join(ROOT, "tools/timeline/page/index.html"), "utf8");
  for (const want of [".hist-note.reach-thin", ".hist.focus-now", ".hist-edit"]) assert.ok(css.includes(want), `index.html styles ${want}`);
  assert.match(fs.readFileSync(path.join(ROOT, "tools/timeline/page/app.js"), "utf8"), /createHistory\(\{[^}]*editing: \(\) => editing/);
});
