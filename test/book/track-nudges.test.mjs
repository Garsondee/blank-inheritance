// The GM's own hand on a Book track, and the Trackers drawer's "Running now" (core/book/tracks.mjs#trackUses; foundry/book.mjs
// #onBookTrackNudge, runningNow). Her word, 2026-11-30: "Do you have ways for me to manually nudge results up and down incase
// I'm feeling generous or they do something that might step them backwards? Would it be possible for me to have a screen
// which keeps track of ongoing processes so that I'm aware of what to look out for during normal play?"

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { moveTrack, trackState, trackUses, useInWords } from "../../module/blank-inheritance/scripts/core/book/tracks.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (...p) => readFileSync(path.join(here, "..", "..", "module", "blank-inheritance", ...p), "utf8");
const bells = { id: "bells", name: "Bells", kind: "count", start: 0, thresholds: [{ at: 2, text: "The tower answers." }] };

test("a nudge is one point either way; reaching a threshold pays it, stepping back never takes it back or pays twice", () => {
  const s = { events: [] };
  let out = moveTrack(s, bells, 1);
  assert.equal(out.value, 1);
  assert.equal(out.crossed.length, 0);
  out = moveTrack(out.state, bells, 1);
  assert.deepEqual(out.crossed.map((h) => h.at), [2], "the generous point reaches the threshold and pays as a roll would");
  out = moveTrack(out.state, bells, -1);
  assert.equal(out.value, 1);
  assert.equal(out.crossed.length, 0, "stepping back down fires nothing");
  assert.deepEqual(trackState(out.state, bells).fired, [2], "and the payoff stays paid");
  out = moveTrack(out.state, bells, 1);
  assert.equal(out.crossed.length, 0, "up again does not pay twice");
  assert.equal(moveTrack({ events: [] }, bells, -1).value, 0, "never below nothing");
});

test("Running now says where a track comes up: checks that feed it, cards and pages that cost it, pages that read it", () => {
  const books = [{ episode: { id: "e1" }, scenes: [
    { id: "s1", title: "First Period", reads: ["bells"], levers: [{ title: "Ota's count game", check: { feeds: [{ track: "bells", once: true }] } }] },
    { id: "s2", title: "The Errand", costs: [{ track: "bells", amount: 1 }], levers: [{ title: "Shigure-an", costs: [{ track: "bells", amount: 2 }] }, { title: "Other", check: { feeds: [{ track: "daylight" }] } }] }
  ] }];
  const uses = trackUses(books, "bells");
  assert.deepEqual(uses.map(useInWords), [
    "First Period reads it",
    "First Period: Ota's count game feeds it (once)",
    "The Errand costs 1",
    "The Errand: Shigure-an costs 2"
  ]);
  assert.deepEqual(trackUses(books, "nothing"), []);
  assert.deepEqual(trackUses(undefined, "bells"), []);
});

test("the − and + keys sit on every Book track, in the drawer and on the page's strip, and the press is logged", () => {
  const hbs = read("templates", "book", "book.hbs");
  assert.equal((hbs.match(/data-action="bookTrackNudge"/g) ?? []).length, 4, "two in the drawer, two on the strip");
  assert.ok(hbs.includes("Running now"));
  assert.ok(hbs.includes("{{#each running.tracks}}") && hbs.includes("{{#each running.open}}"));
  const book = read("scripts", "foundry", "book.mjs");
  assert.ok(book.includes("bookTrackNudge: GMBook.#onBookTrackNudge,"));
  assert.ok(book.includes("moveBookTrack(id, (s, track) => moveTrack(s, track, delta,"), "through the acting GM's one door");
  assert.ok(book.includes("text: `You gave ${track?.name ?? id}"), "on the record");
  assert.ok(book.includes("running: this.#drawer === \"trackers\" ? await runningNow(state) : null,"));
  const css = read("styles", "bi-book.css");
  for (const c of ["bi-running", "bi-running__uses", "bi-running__open"]) assert.ok(css.includes(`.${c} `), c);
});
