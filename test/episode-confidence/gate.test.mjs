/**
 * The gate's parsers (tools/episode-confidence/core/gate-parse.mjs), each against output in the shape its real tool prints (captured
 * 2026-10-07 from journeys.mjs, apply.mjs --check and the test runner), and its steps. The story check, scene audit and sign-off
 * board left the gate with the canon cut (D189), and their parsers' tests with them.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import * as parse from "../../tools/episode-confidence/core/gate-parse.mjs";
import { gateSteps } from "../../tools/episode-confidence/gate.mjs";

const { parseJourneys, parseNpcCheck, parseTestRun } = parse;

const titleToBrief = { "The Road In": "episode-c1e1--the-road-in", Canteen: "episode-c1e1--canteen" };

test("journeys: warnings are S2 and errors S1, each with its scene and its suggested fix; notes are left out", () => {
  const out = [
    "# Journeys: Mother's Maiden Name (Again)",
    "Verdict: needs attention",
    "12 scenes · 29 journeys",
    "",
    "## Errors (1)",
    "- [no-place] The Canteen has no place on the map.",
    "    where: scene \"Canteen\" · slot destination",
    "    try: Pin it on the map.",
    "## Warnings (1)",
    "- [water-stop] Tokens would stand in the water at The North Shore Town, 16 m from land.",
    "    where: scene \"The Road In\" · slot destination:episode-c1e1--the-road-in:coast-road",
    "    try: Drop a pin on the shore, or pick a building.",
    "## Notes (3)",
    "- [area-stop] something minor"
  ].join("\n");
  const r = parseJourneys(out, 1, { titleToBrief });
  assert.deepEqual(r.findings.map((f) => [f.severity, f.scene]), [["S1", "episode-c1e1--canteen"], ["S2", "episode-c1e1--the-road-in"]]);
  assert.equal(r.findings[1].proposal.text, "Drop a pin on the shore, or pick a building.");
  assert.equal(r.summary, "needs attention");
});

test("npc check: clean is nothing, a difference is one S2", () => {
  assert.equal(parseNpcCheck("all 57 statblocks are what the roster generates", 0).findings.length, 0);
  assert.equal(parseNpcCheck("taka: AC 15 -> 16", 1).findings[0].severity, "S2");
});

test("the test run: failures named, a green run silent", () => {
  const red = "✔ a (1ms)\n✖ b breaks (2ms)\nℹ tests 2\nℹ pass 1\nℹ fail 1\n✖ failing tests:\n\ntest at test/x.test.mjs:1:1\n✖ b breaks (2ms)\n";
  const r = parseTestRun(red, 1);
  assert.equal(r.findings.length, 1);
  assert.match(r.findings[0].summary, /fails \(1 test\(s\)\): b breaks/);
  assert.equal(parseTestRun("ℹ tests 5\nℹ pass 5\nℹ fail 0\n", 0).findings.length, 0);
});

// "the real gate runs on Episode One" is retired with the old plot (D154, 2026-11-23); the original is
// attic/quarantine/tests/episode-confidence/gate.test.mjs. The gate's other tests run on fixtures.

test("the gate runs no canon-era tool: no story check, scene audit or sign-off board (D189)", () => {
  const steps = gateSteps({ episodeId: "an-episode", tests: true });
  assert.deepEqual(steps.map((x) => x.name), ["journeys", "npc check", "npm test"]);
  for (const step of steps) assert.doesNotMatch(step.args.join(" "), /tools\/(story|timeline|scene-audit|scene-signoff)\//, step.name);
  assert.deepEqual(gateSteps({ episodeId: "x", tests: false }).map((x) => x.name), ["journeys", "npc check"]);
  for (const gone of ["parseStoryCheck", "parseSceneAudit", "parseSignoffBoard"]) assert.equal(parse[gone], undefined, `${gone} left with its step`);
});
