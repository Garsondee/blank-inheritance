// The Book's tracks: counts that fill by themselves (core/book/tracks.mjs). Ingram, 2026-11-30: "any levers which you can
// effectively fully automate (I get to the part of the Book which asks for a skill roll, they roll and it records the
// results, then this automatically tallies towards an objective even if that objective is a long way away and takes a lot
// of time to get there).... we can have more things that we track IF they are the sort of thing you can automate"; of the
// playability pass's three (Bells, Daylight, Section Four's regard): "Yes, automate them".

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DEFAULT_SCORES, feedTrack, moveTrack, parseCosts, spendTrack, trackState, trackView } from "../../module/blank-inheritance/scripts/core/book/tracks.mjs";
import { emptyBookState } from "../../module/blank-inheritance/scripts/core/book/state.mjs";
import { parseCheck, parseEpisode, parseScene } from "../../module/blank-inheritance/scripts/core/book/parse.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const EPISODE = `---
id: e
title: E
---
The point: p.

## Tracks
### Bells {#bells}
kind: progress
start: 0
against: Section Eight 12
mark: knows the count cold
- at 13: Section Nine wins: Ota gives them the last round of the next lesson.

### Daylight {#daylight}
kind: countdown
start: 6
scores: crit 1, success 1, fail 0, critfail -1
- at 0: They run for it: Athletics DC 15, a Hustle.

### Section Four's regard {#regard}
kind: influence
start: 0
- at 2: a nod in Hangar Two.
- at 4: a seat at their table.
- at 6: Reika's help on the net.
`;
const tracks = new Map(parseEpisode(EPISODE).tracks.map((t) => [t.id, t]));
const bells = tracks.get("bells");
const daylight = tracks.get("daylight");
const regard = tracks.get("regard");

test("an episode declares its tracks: kind, start, its own scores, a rival, a mark, and its thresholds", () => {
  assert.deepEqual([...tracks.keys()], ["bells", "daylight", "regard"]);
  assert.deepEqual(bells.against, { name: "Section Eight", value: 12 });
  assert.equal(bells.mark, "knows the count cold");
  assert.equal(daylight.kind, "countdown");
  assert.equal(daylight.start, 6);
  assert.deepEqual(daylight.scores, { crit: 1, success: 1, fail: 0, critfail: -1 });
  assert.deepEqual(regard.thresholds.map((h) => h.at), [2, 4, 6]);
  assert.throws(() => parseEpisode(EPISODE.replace("kind: countdown", "kind: clock")), /not a kind of track/);
  assert.throws(() => parseEpisode(EPISODE.replace("- at 0:", "- when 0:")), /a threshold is "- at 4: what it pays"/);
});

test("a check line feeds a track, each roller or once; a card and a page cost one; a page reads one", () => {
  assert.deepEqual(parseCheck("Perception DC 15; Religion DC 15, feeds bells").feeds, [{ track: "bells", once: false }]);
  assert.deepEqual(parseCheck("Society DC 15, blind, feeds daylight once").feeds, [{ track: "daylight", once: true }]);
  assert.equal(parseCheck("Society DC 15, blind").feeds, undefined);
  assert.throws(() => parseCheck("Society DC 15, feeds"), /not a check word/);
  const s = parseScene("---\nid: x\ntitle: X\nreads: bells, daylight\ncosts: daylight 1\n---\nThe point: p.\n\n## Levers\n### Do · Shigure-an {#shigure}\ncosts: daylight 2\nGo there.\n");
  assert.deepEqual(s.reads, ["bells", "daylight"]);
  assert.deepEqual(s.costs, [{ track: "daylight", amount: 1 }]);
  assert.deepEqual(s.levers[0].costs, [{ track: "daylight", amount: 2 }]);
  assert.deepEqual(parseCosts("daylight 2, bells 1"), [{ track: "daylight", amount: 2 }, { track: "bells", amount: 1 }]);
  assert.throws(() => parseCosts("daylight two"), /a cost is "<track> <points>"/);
});

test("Bells: each roller's degree scores by GM Core's table, a critical success marks them, and the count stands against Section Eight", () => {
  assert.deepEqual(DEFAULT_SCORES, { crit: 2, success: 1, fail: 0, critfail: -1 });
  let s = emptyBookState();
  const round = (results) => { s = feedTrack(s, bells, results, { at: 1, scene: "first-period" }).state; };
  round([{ name: "Aiko", degree: "crit" }, { name: "Ren", degree: "success" }, { name: "Jo", degree: "fail" }, { name: "Kei", degree: "critfail" }]);
  assert.equal(trackState(s, bells).value, 2);
  round([{ name: "Aiko", degree: "success" }, { name: "Ren", degree: "crit" }, { name: "Jo", degree: "success" }]);
  round([{ name: "Kei", degree: "crit" }, { name: "Jo", degree: "crit" }, { name: "Ren", degree: "success" }, { name: "Aiko", degree: "crit" }]);
  const v = trackView(s, bells);
  assert.equal(v.value, 13);
  assert.equal(v.against.standing, "ahead");
  assert.deepEqual(v.marks, ["Aiko", "Ren", "Kei", "Jo"], "who knows the count cold");
  assert.deepEqual(v.reached.map((h) => h.at), [13]);
  assert.match(s.events.at(-1).text, /^Bells 13: Section Nine wins/, "the payoff line is on the page's record");
});

test("Daylight: the route plan counts once, at its best degree; stops cost it as their cards are ticked, and give it back unticked", () => {
  let s = emptyBookState();
  s = feedTrack(s, daylight, [{ name: "Aiko", degree: "success" }, { name: "Ren", degree: "crit" }, { name: "Jo", degree: "fail" }], { once: true }).state;
  assert.equal(trackState(s, daylight).value, 7, "6, and the plan's one +1 (its own table: a critical success is +1 too)");
  s = spendTrack(s, daylight, "errand/shigure-an", 2, true).state;
  s = spendTrack(s, daylight, "errand/shigure-an", 2, true).state;
  assert.equal(trackState(s, daylight).value, 5, "ticked twice, spent once");
  s = spendTrack(s, daylight, "errand/shigure-an", 2, false).state;
  assert.equal(trackState(s, daylight).value, 7, "unticked, given back");
  for (const [k, n] of [["tram-there", 1], ["shigure", 2], ["stop-a", 1], ["stop-b", 1]]) s = spendTrack(s, daylight, k, n, true).state;
  assert.equal(trackState(s, daylight).value, 2);
  const out = spendTrack(s, daylight, "walk-back", 2, true, { at: 9, scene: "errand" });
  assert.equal(out.value, 0);
  assert.deepEqual(out.crossed.map((h) => h.at), [0], "at 0 they run for it");
  const deeper = spendTrack(out.state, daylight, "one-more", 1, true);
  assert.equal(deeper.value, 0, "never below 0");
  assert.deepEqual(deeper.crossed, [], "a threshold fires once");
});

test("Section Four's regard: carried across scenes, paying at 2, 4 and 6, each once, either way", () => {
  let s = emptyBookState();
  s = feedTrack(s, regard, [{ name: "Aiko", degree: "crit" }], { scene: "canteen" }).state;
  assert.deepEqual(trackView(s, regard).reached.map((h) => h.at), [2]);
  s = feedTrack(s, regard, [{ name: "Ren", degree: "critfail" }], { scene: "range" }).state;
  assert.equal(trackState(s, regard).value, 1);
  const up = feedTrack(s, regard, [{ name: "Ren", degree: "crit" }, { name: "Jo", degree: "crit" }], { scene: "quay" });
  assert.equal(up.value, 5);
  assert.deepEqual(up.crossed.map((h) => h.at), [4], "2 has paid already; 4 pays now");
  assert.equal(trackView(up.state, regard).next.at, 6);
});

test("a check with no results, or a move of nothing, changes nothing", () => {
  const s = emptyBookState();
  assert.equal(feedTrack(s, bells, []).state, s);
  assert.equal(moveTrack(s, regard, 0).value, 0);
});

test("the tracks are the Book's own state, reset with it by the admin panel", async () => {
  assert.deepEqual(emptyBookState().tracks, {});
  const { RESET_SETTINGS } = await import("../../module/blank-inheritance/scripts/core/admin.mjs");
  assert.ok(RESET_SETTINGS.includes("bookState"), "bookState, and so its tracks, is on the admin panel's RESET list");
});

test("the validator refuses a track no episode declares", async () => {
  const { validateBook } = await import("../../module/blank-inheritance/scripts/core/book/validate.mjs");
  const episode = parseEpisode(EPISODE);
  const scene = parseScene("---\nid: x\ntitle: X\nreads: tides\n---\nThe point: p.\n\n## Levers\n### Look · L {#l}\ncheck: Society DC 15, feeds bells, feeds nonesuch\nsuccess: s.\n");
  const findings = validateBook([{ episode, scenes: [scene], cast: [] }]);
  const msgs = (findings.findings ?? findings).map((f) => f.message ?? f).join("\n");
  assert.match(msgs, /the page reads the track "tides", which no episode's ## Tracks declares/);
  assert.match(msgs, /feeds the track "nonesuch"/);
  assert.doesNotMatch(msgs, /the track "bells"/);
});

test("the Book moves a track on the acting GM's screen alone, from a closed check, a tick, and a page gone live", () => {
  const src = readFileSync(path.join(here, "../../module/blank-inheritance/scripts/foundry/book.mjs"), "utf8");
  const move = src.slice(src.indexOf("async function moveBookTrack"), src.indexOf("async function spendForPage"));
  assert.ok(move.includes("if (!game.users?.activeGM?.isSelf) return null;"), "a second GM's screen never counts it twice");
  assert.ok(move.includes("ui.notifications?.info(text);") && move.includes("subject: `track:${track.id}`"), "a threshold is a notice and a log line");
  assert.ok(src.includes("for (const feed of found?.lever?.check?.feeds ?? []) {"), "a closed check feeds");
  assert.ok(src.includes("spendTrack(s, track, `${scene.id}/${costed.id}`, c.amount, on,"), "a tick spends, an untick gives back");
  assert.equal((src.match(/await spendForPage\(/g) ?? []).length, 2, "both ways a page goes live spend its costs");
});
