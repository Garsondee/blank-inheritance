// Tier 2 — every authored scene keeps a soundscape, and cue/combat wiring
// stays real. 2026-09-22.
//
// WHY THIS EXISTS. A full audio sweep of Episodes One and Two found real
// coverage and correctness gaps, none visible to any prior test: 19 of 26
// scenes had no soundscape at all, because audio was built (2026-09-17,
// "seven soundscapes, one per scene brief in the opening episode" --
// design/audio-system.md's own stated baseline) before either episode grew
// past that; one cue's trigger beat id had drifted to a typo and had
// therefore NEVER fired, with the existing test for it calling
// `fireBeatAudio` using the same wrong id, so the test stayed green while the
// content was dead. All fixed the same pass: 19 soundscapes authored, the
// cue and its test both corrected, First Contact given a combat override
// matching Flood Tunnel Clearance's precedent.
//
// This file guards the coverage/correctness half of that sweep permanently.
// It DOES NOT enforce anything about which show a track's music comes from --
// an earlier version of this file also rejected 61 Evangelion-sourced music
// tracks project-wide on a tone-guardrail theory. Ingram reversed that the
// same day: EVA music is fine without reservation, and EVA-shaped STORY beats
// may be drawn on too, with the caution scoped to not landing scenes in
// trauma/misery/apocalypse rather than to the source material's mere
// presence (design/research/evangelion/tone-guardrail.md carries the actual
// wording). That is an editorial judgement, not a testable schema property,
// so nothing here checks it.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { soundscapeIdFor } from "../module/blank-inheritance/scripts/core/generators/scene-set.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const readJson = (p) => JSON.parse(readFileSync(path.join(repoRoot, p), "utf8"));

test("the campaign overture opens the landing, as Ingram picked it -- From Up Here 2026-09-24, track 2026-09-27, the landing 2026-11-23 (D159)", () => {
  // The overture (reserved as the campaign-open moment) belongs to whatever the campaign actually opens on. It moved to From Up
  // Here, a "Scene 0" GM speech over one high-altitude picture of the city, on 2026-09-24; Ingram picked "Ashita e no Kibou" for
  // it on 2026-09-27. When the old plot left the build (D154), 2.0 opens on the landing scene "Blank Inheritance" (scene-set id
  // lobby), which shows the same painting (D159), so its soundscape was re-keyed there with the music exactly as she picked it.
  // The original test, on the old scene ids, is attic/quarantine/tests/tier2-audio-coverage.test.mjs.
  const OVERTURE = "05-masamichi-amano-ashita-e-no-kibou";
  const landing = readJson("data/campaign/scene-set.json").scenes.find((s) => s.kind === "landing");
  assert.equal(landing?.id, "lobby", "the landing scene is the scene set's lobby");
  assert.equal(landing.art, "place-from-up-here", "the landing shows the From Up Here painting");
  assert.equal(landing.briefRef ?? null, null, "the landing has no scene brief, so its soundscape is keyed by its own id");

  const scape = readJson("data/audio/soundscapes/lobby.json");
  assert.equal(scape.id, "lobby");
  assert.deepEqual(scape.music, { track: OVERTURE, loop: true }, "the landing plays the overture, looped, exactly as picked");
  assert.deepEqual(scape.ambience, [], "no ambience under the overture");
  assert.equal(scape.fade, 5000);
  assert.equal(soundscapeIdFor({ briefRef: null, sourceId: "lobby" }, new Set(["lobby"])), "lobby", "the scene build binds the landing to it");

  // Nothing else anywhere may name the overture: a soundscape or a cue playing it elsewhere would make it one more mood track.
  const others = [];
  for (const dir of ["soundscapes", "cues"]) {
    for (const f of readdirSync(path.join(repoRoot, "data", "audio", dir)).filter((n) => n.endsWith(".json"))) {
      if (dir === "soundscapes" && f === "lobby.json") continue;
      if (readFileSync(path.join(repoRoot, "data", "audio", dir, f), "utf8").includes(OVERTURE)) others.push(`${dir}/${f}`);
    }
  }
  assert.deepEqual(others, [], "the overture is named somewhere other than the landing");

  const registry = readJson("data/campaign/asset-registry.json");
  const reservation = registry.assets.find((a) => a.kind === "audio" && a.id === OVERTURE);
  assert.deepEqual(reservation?.assignedTo, { kind: "moment", ref: "campaign-open" }, "the overture lost its campaign-open reservation");
  const library = readJson("data/audio/library.json");
  assert.ok(library.assets.some((a) => a.id === OVERTURE), "the overture is in the audio library");

  // Its predecessor is freed, not left reserved for a track that no longer plays.
  const RETIRED_OVERTURE = "01-masamichi-amano-main-title";
  assert.ok(!registry.assets.some((a) => a.kind === "audio" && a.id === RETIRED_OVERTURE), `"${RETIRED_OVERTURE}" is still reserved after the overture moved off it`);
});

test("soundscapeIdFor: a brief wins; a scene with no brief binds by its own id; nothing authored binds nothing", () => {
  const ids = new Set(["lobby", "episode-x--a-brief"]);
  assert.equal(soundscapeIdFor({ briefRef: "episode-x--a-brief", sourceId: "lobby" }, ids), "episode-x--a-brief");
  assert.equal(soundscapeIdFor({ briefRef: "episode-x--no-scape", sourceId: "lobby" }, ids), null, "a scene with a brief never falls back to its own id");
  assert.equal(soundscapeIdFor({ briefRef: null, sourceId: "lobby" }, ids), "lobby");
  assert.equal(soundscapeIdFor({ briefRef: null, sourceId: "the-city" }, ids), null);
  assert.equal(soundscapeIdFor(null, ids), null);
});

// 3 test(s) that read the old plot's content are retired with it (D154, card bi-a67, 2026-11-23); the whole
// original is attic/quarantine/tests/tier2-audio-coverage.test.mjs.
