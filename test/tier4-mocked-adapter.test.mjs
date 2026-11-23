// Tier 4 — mocked-adapter tests. Exercises foundry/io.mjs and
// foundry/sync.mjs — the code that's only ever touched real Foundry globals
// — against test/support/mock-foundry.mjs, a small simulation verified
// against the real Foundry source (see that file's header) rather than
// guessed. This does NOT replace the live in-Foundry run (still the only
// tier that proves real Foundry actually behaves this way) — it proves OUR
// orchestration logic (teardown-before-setup, per-case isolation, flag
// sequencing, report assembly) is correct against a faithful-where-verified
// simulation. See design/testing-strategy.md §3.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { installMockFoundry } from "./support/mock-foundry.mjs";
import { deriveFoundryId } from "../module/blank-inheritance/scripts/core/ids.mjs";
import { ensureDirectory, writeReportFile, fetchModuleJson } from "../module/blank-inheritance/scripts/foundry/io.mjs";
// Safe as a static top-level import even though this is "the mocked globals"
// file: sync.mjs only touches game/ui/Actor/etc. inside its exported
// function bodies, never at module-evaluation time, so it's fine to import
// once here and call its exports after installMockFoundry() runs per-test.
import { runDiagnosticTestSync, runRealContentSync, isPushable } from "../module/blank-inheritance/scripts/foundry/sync.mjs";
import { escapeHtml, npcBlurb, renderPrivateNotes } from "../module/blank-inheritance/scripts/core/actor-notes.mjs";
import { FALLBACK_EPISODE_PATHS } from "../module/blank-inheritance/scripts/core/world-sync.mjs";
import { PROMOTABLE_STATUSES, BASELINE_STATUSES } from "../module/blank-inheritance/scripts/core/promote.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const moduleRoot = path.join(repoRoot, "module", "blank-inheritance");
const templateJsonPath = path.join(repoRoot, "gamesystems", "sf2e", "template.json");

const moduleManifest = JSON.parse(readFileSync(path.join(moduleRoot, "module.json"), "utf8"));
const templateJson = existsSync(templateJsonPath) ? JSON.parse(readFileSync(templateJsonPath, "utf8")) : null;

function loadFixtureModuleFiles() {
  const fixturesDir = path.join(moduleRoot, "data", "_test-fixtures");
  const moduleFiles = {};
  for (const name of ["test-creature.json", "test-character.json", "test-scene.json", "test-journal.json"]) {
    moduleFiles[`data/_test-fixtures/${name}`] = JSON.parse(readFileSync(path.join(fixturesDir, name), "utf8"));
  }
  return moduleFiles;
}

/**
 * Real campaign data (repo root data/), keyed the same way
 * tools/module-sync/sync-campaign-data.mjs deploys it -- under the module's
 * own data/campaign/ so fetchModuleJson (relative to the module root) reads
 * it identically to how it reads the test fixtures above.
 */
/**
 * Every real file in data/npcs/, as ids -- the same directory
 * `listModuleJsonIds(NPC_DIR)` discovers inside sync.mjs now. Read once and
 * reused by every test below rather than hardcoded, so this suite notices
 * when a new npc file is added to the repo instead of silently under-testing
 * it (this project's own established idiom -- see the real-episode
 * scene-count assertion further down, which does the same thing for scenes).
 */
// The content-sync tests run on a fixture since 2026-11-23: the real data/npcs and data/episodes are empty once the old plot left
// the build (D154, card bi-a67), and these tests prove the sync's mechanism, not any one plot (test/fixtures/content-sync/).
const CONTENT_FIXTURE = path.join(repoRoot, "test", "fixtures", "content-sync");
const SAMPLE_EPISODES = ["episodes/episode-c1e1-mothers-maiden-name.json", "episodes/episode-c1e2-scheduled-exercise.json"];
const SAMPLE_EPISODE_PATHS = SAMPLE_EPISODES.map((p) => `data/campaign/${p}`);

function realNpcIds() {
  return readdirSync(path.join(CONTENT_FIXTURE, "npcs"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""))
    .sort();
}

/**
 * `promoteToSound`: issue #166 backfilled every real episode/scene file with
 * `authoring.status: "drafted"` (nothing has actually been through the Desk
 * yet), and issue #168 makes journal-page sync genuinely withhold anything
 * below sound/final. This still matters for episodes -- a scene is the
 * Desk's real grading unit (see the withheld-episode-page tests in
 * test/tier1-generators.test.mjs) -- but NOT for npcs any more: 2026-09-29,
 * at Ingram's direct request that every npc get a real Actor and a GM-only
 * reference token regardless of how far its own content has been reviewed
 * (sync.mjs's own comment, where REAL_NPC_PATHS used to live, has the full
 * reasoning). So this only ever touches episode/scene authoring status now.
 */
function loadRealCampaignModuleFiles({ promoteToSound = false, actorNotes = true } = {}) {
  const dataRoot = CONTENT_FIXTURE;
  const moduleFiles = {};
  // REMOVED 2026-09-19, at Ingram's direct instruction: this used to also load
  // data/antagonists/claimants/contact-unclassified.json (the real Claimant). That file, and the
  // whole frame-scale battle-simulator it was also the single source of truth for, were deleted --
  // unapproved, stale content. No real Claimant exists to load right now; restore this once one does
  // (via runRealCreatureCase, still isPushable-gated -- see sync.mjs's own REAL_CLAIMANT_PATH note).
  for (const id of realNpcIds()) {
    moduleFiles[`data/campaign/npcs/${id}.json`] = JSON.parse(readFileSync(path.join(dataRoot, "npcs", `${id}.json`), "utf8"));
  }
  // What each person's sheet says, generated from canon by `story build` (D080); deployed under the doubled campaign/ path.
  if (actorNotes) moduleFiles["data/campaign/campaign/actor-notes.json"] = JSON.parse(readFileSync(path.join(dataRoot, "campaign", "actor-notes.json"), "utf8"));
  // Every episode sync.mjs syncs by default -- read from the SAME list it uses
  // (core/world-sync.mjs's FALLBACK_EPISODE_PATHS), so the two cannot drift.
  // They did: until 2026-09-27 this test and sync.mjs both named Episode One
  // alone, a fortnight after Episode Two existed, and its journal never
  // reached a world.
  for (const name of SAMPLE_EPISODES.map((p) => p.replace(/^episodes\//, ""))) {
    const episode = JSON.parse(readFileSync(path.join(dataRoot, "episodes", name), "utf8"));
    if (promoteToSound) {
      episode.authoring = { ...episode.authoring, status: "sound" };
      episode.scenes = (episode.scenes ?? []).map((scene) => ({ ...scene, authoring: { ...scene.authoring, status: "sound" } }));
    }
    moduleFiles[`data/campaign/episodes/${name}`] = episode;
  }
  return moduleFiles;
}

test("ensureDirectory creates a multi-level path one segment at a time (regression: non-recursive mkdir, found 2026-08-22)", async () => {
  const { world, uninstall } = installMockFoundry({ moduleManifest });
  try {
    await ensureDirectory("modules/blank-inheritance/storage/test-reports");
    assert.ok(world.directories.has("modules/blank-inheritance/storage/test-reports"));
    assert.ok(world.directories.has("modules/blank-inheritance/storage"));
    assert.ok(world.directories.has("modules/blank-inheritance"));
  } finally {
    uninstall();
  }
});

test("ensureDirectory is safe to call twice (the EEXIST branch is caught, not thrown)", async () => {
  const { uninstall } = installMockFoundry({ moduleManifest });
  try {
    await ensureDirectory("modules/blank-inheritance/storage/test-reports");
    await assert.doesNotReject(() => ensureDirectory("modules/blank-inheritance/storage/test-reports"));
  } finally {
    uninstall();
  }
});

test("writeReportFile writes through to the mock's uploaded-files store", async () => {
  const { world, uninstall } = installMockFoundry({ moduleManifest });
  try {
    const report = { timestamp: "2026-08-22T00:00:00.000Z", results: [], fatalError: null };
    const relativePath = await writeReportFile(report);
    assert.match(relativePath, /^test-reports\/sync-report-.*\.json$/);
    const stored = world.uploadedFiles.get(`modules/blank-inheritance/storage/${relativePath}`);
    assert.ok(stored, "expected the report content to be present in the mock's upload store");
    assert.deepEqual(JSON.parse(stored), report);
  } finally {
    uninstall();
  }
});

test("mock uploadPersistent: the path argument is a directory only, never dir+filename (regression: found live 2026-09-05)", async () => {
  const { uninstall } = installMockFoundry({ moduleManifest });
  try {
    await ensureDirectory("modules/blank-inheritance/storage/test-reports");
    const file = new File(["hello"], "report.json", { type: "application/json" });

    // The exact shape of the bug: passing dir+filename as the "directory"
    // must fail, matching the real server's fs.existsSync(destDir) check --
    // no directory is ever literally named after the report file.
    const wrongResult = await foundry.applications.apps.FilePicker.implementation.uploadPersistent(
      "blank-inheritance", "test-reports/report.json", file, {}, { notify: false }
    );
    assert.equal(wrongResult, false, "a path that already includes the filename must be rejected, matching the real server");

    const rightResult = await foundry.applications.apps.FilePicker.implementation.uploadPersistent(
      "blank-inheritance", "test-reports", file, {}, { notify: false }
    );
    assert.ok(rightResult, "a directory-only path must succeed");
    assert.equal(rightResult.path, "test-reports/report.json", "the filename must come from the File object's own .name");
  } finally {
    uninstall();
  }
});

test("writeReportFile throws if the module manifest lacks persistentStorage (verified real uploadPersistent behavior)", async () => {
  const { uninstall } = installMockFoundry({ moduleManifest: { id: "blank-inheritance", persistentStorage: false } });
  try {
    await assert.rejects(() => writeReportFile({ results: [] }), /persistent storage/i);
  } finally {
    uninstall();
  }
});

test("fetchModuleJson returns parsed content for a real path, throws a clear error for a 404", async () => {
  const { uninstall } = installMockFoundry({ moduleManifest, moduleFiles: { "data/x.json": { hello: "world" } } });
  try {
    const data = await fetchModuleJson("data/x.json");
    assert.deepEqual(data, { hello: "world" });
    await assert.rejects(() => fetchModuleJson("data/missing.json"), /HTTP 404/);
  } finally {
    uninstall();
  }
});

test("runDiagnosticTestSync: full run against the mock produces an all-passing report", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles: loadFixtureModuleFiles(), templateJson });
  try {
    const report = await runDiagnosticTestSync();

    assert.equal(report.fatalError, null);
    assert.equal(report.results.length, 4);
    for (const result of report.results) {
      const failed = result.checks.filter((c) => !c.pass);
      assert.deepEqual(failed, [], `expected all checks to pass for ${result.foundryType} ${result.sourceId}`);
    }

    const creatureId = await deriveFoundryId("test-fixture-creature-001");
    const createdCreature = world.actors.get(creatureId);
    assert.ok(createdCreature, "expected the creature Actor to actually exist in the mock world");
    assert.equal(createdCreature.getFlag("blank-inheritance", "sourceId"), "test-fixture-creature-001");

    const journalId = await deriveFoundryId("test-fixture-journal-001");
    const createdJournal = world.journal.get(journalId);
    assert.ok(createdJournal, "expected the JournalEntry to actually exist in the mock world");
    assert.equal(createdJournal.pages.length, 2, "expected both pages from the test fixture");

    assert.equal(world.chatMessages.length, 1, "expected exactly one whispered chat message");
    assert.ok(report.reportFileWritten);
    assert.ok(world.uploadedFiles.has(`modules/blank-inheritance/storage/${report.reportPath}`));

    assert.equal(report.clipboardCopied, true, "a successful run must report that it copied to the clipboard");
    assert.ok(world.clipboardText, "expected the mock clipboard to have received text");
    assert.match(world.clipboardText, /paste.*back to Claude/i);
    const jsonStart = world.clipboardText.indexOf("{");
    const parsedFromClipboard = JSON.parse(world.clipboardText.slice(jsonStart));
    assert.deepEqual(parsedFromClipboard, report, "the clipboard's JSON must be the exact same report object returned to the caller");
  } finally {
    uninstall();
  }
});

test("runDiagnosticTestSync: a second run with unchanged fixtures skips all four cases, without recreating any of them (GH issue #113)", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles: loadFixtureModuleFiles(), templateJson });
  try {
    const creatureId = await deriveFoundryId("test-fixture-creature-001");
    const characterId = await deriveFoundryId("test-fixture-kid-001");
    const sceneId = await deriveFoundryId("test-fixture-scene-001");
    const journalId = await deriveFoundryId("test-fixture-journal-001");

    const firstRun = await runDiagnosticTestSync();
    assert.equal(firstRun.fatalError, null);
    for (const result of firstRun.results) {
      assert.equal(result.skipped, false, `expected the first-ever run to create, not skip, ${result.sourceId}`);
    }
    // Capture object identity, not just id equality -- a skip that quietly
    // deleted and recreated an identical-looking document would still pass
    // an id/flag comparison, but MockDocument.create() always makes a new
    // object instance (see test/support/mock-foundry.mjs), so only a genuine
    // skip (no teardown, no create call at all) leaves these references untouched.
    const creatureRefAfterFirstRun = world.actors.get(creatureId);
    const characterRefAfterFirstRun = world.actors.get(characterId);
    const sceneRefAfterFirstRun = world.scenes.get(sceneId);
    const journalRefAfterFirstRun = world.journal.get(journalId);
    assert.ok(creatureRefAfterFirstRun && characterRefAfterFirstRun && sceneRefAfterFirstRun && journalRefAfterFirstRun);

    const secondRun = await runDiagnosticTestSync();
    assert.equal(secondRun.fatalError, null);
    for (const result of secondRun.results) {
      assert.equal(result.skipped, true, `expected the second run against unchanged fixtures to skip ${result.sourceId}`);
      assert.deepEqual(result.checks.filter((c) => !c.pass), [], "a skipped case must still validate the existing document, not just assume it's fine");
    }
    assert.equal(secondRun.results.length, 4);

    assert.strictEqual(world.actors.get(creatureId), creatureRefAfterFirstRun, "the creature Actor must be the SAME object -- never torn down and recreated");
    assert.strictEqual(world.actors.get(characterId), characterRefAfterFirstRun, "the character Actor must be the SAME object");
    assert.strictEqual(world.scenes.get(sceneId), sceneRefAfterFirstRun, "the Scene must be the SAME object");
    assert.strictEqual(world.journal.get(journalId), journalRefAfterFirstRun, "the JournalEntry must be the SAME object");
  } finally {
    uninstall();
  }
});

test("runDiagnosticTestSync: only the case whose source actually changed gets recreated -- the other two stay skipped", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const moduleFiles = loadFixtureModuleFiles();
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles, templateJson });
  try {
    const creatureId = await deriveFoundryId("test-fixture-creature-001");
    const characterId = await deriveFoundryId("test-fixture-kid-001");
    const sceneId = await deriveFoundryId("test-fixture-scene-001");
    const journalId = await deriveFoundryId("test-fixture-journal-001");

    await runDiagnosticTestSync();
    const creatureRefAfterFirstRun = world.actors.get(creatureId);
    const characterRefAfterFirstRun = world.actors.get(characterId);
    const sceneRefAfterFirstRun = world.scenes.get(sceneId);
    const journalRefAfterFirstRun = world.journal.get(journalId);

    // Mutate only the creature fixture in place -- moduleFiles is the same
    // object instance the mock's fetch() reads from, so this is visible to
    // the very next runDiagnosticTestSync() call without reinstalling anything.
    moduleFiles["data/_test-fixtures/test-creature.json"] = {
      ...moduleFiles["data/_test-fixtures/test-creature.json"],
      name: "A Genuinely Different Name",
    };

    const secondRun = await runDiagnosticTestSync();
    const creatureResult = secondRun.results.find((r) => r.entityLabel === "creature");
    const characterResult = secondRun.results.find((r) => r.entityLabel === "character");
    const sceneResult = secondRun.results.find((r) => r.foundryType === "Scene");
    const journalResult = secondRun.results.find((r) => r.foundryType === "JournalEntry");

    assert.equal(creatureResult.skipped, false, "the changed creature must be recreated, not skipped");
    assert.equal(characterResult.skipped, true, "the unchanged character must still be skipped");
    assert.equal(sceneResult.skipped, true, "the unchanged scene must still be skipped");
    assert.equal(journalResult.skipped, true, "the unchanged journal must still be skipped");

    assert.notStrictEqual(world.actors.get(creatureId), creatureRefAfterFirstRun, "the changed creature must be a genuinely NEW object, not just still present");
    assert.strictEqual(world.actors.get(characterId), characterRefAfterFirstRun, "the untouched character must remain the exact same object");
    assert.strictEqual(world.scenes.get(sceneId), sceneRefAfterFirstRun, "the untouched scene must remain the exact same object");
    assert.strictEqual(world.journal.get(journalId), journalRefAfterFirstRun, "the untouched journal must remain the exact same object");
  } finally {
    uninstall();
  }
});

test("runDiagnosticTestSync: a clipboard failure does not fail the whole sync (best-effort, per design/foundry-module-design.md's Safety section)", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const { uninstall } = installMockFoundry({ moduleManifest, moduleFiles: loadFixtureModuleFiles(), templateJson });
  try {
    // Simulate a browser that refuses clipboard access (no permission, insecure context, etc.).
    navigator.clipboard.writeText = async () => { throw new Error("clipboard permission denied"); };

    const report = await runDiagnosticTestSync();

    assert.equal(report.fatalError, null, "a clipboard failure must not become a fatal sync error");
    assert.equal(report.clipboardCopied, false);
    assert.equal(report.reportFileWritten, true, "the report file must still get written even if the clipboard copy failed");
  } finally {
    uninstall();
  }
});

test("runDiagnosticTestSync: re-running immediately does not collide with the previous run's documents (regression: found 2026-08-22)", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles: loadFixtureModuleFiles(), templateJson });
  try {
    const firstRun = await runDiagnosticTestSync();
    assert.equal(firstRun.fatalError, null);

    const secondRun = await runDiagnosticTestSync();
    assert.equal(secondRun.fatalError, null, "a second run must not fail with an id-collision error");
    for (const result of secondRun.results) {
      assert.deepEqual(result.checks.filter((c) => !c.pass), []);
    }

    // Re-running should not accumulate duplicate documents — same ids, still just one each.
    assert.equal(world.actors.size, 2, "expected exactly the creature + character actors, not accumulated duplicates");
    assert.equal(world.scenes.size, 1);
    assert.equal(world.journal.size, 1);
  } finally {
    uninstall();
  }
});

test("runDiagnosticTestSync: a non-GM user does not create anything", async () => {
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles: loadFixtureModuleFiles(), templateJson });
  try {
    globalThis.game.user.isGM = false;
    const result = await runDiagnosticTestSync();
    assert.equal(result, null);
    assert.equal(world.actors.size, 0);
    assert.equal(world.journal.size, 0);
    assert.equal(world.chatMessages.length, 0);
  } finally {
    uninstall();
  }
});

test("runDiagnosticTestSync: one case throwing does not prevent the other three from running and reporting (regression: found while bootstrapping tests, 2026-08-22)", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const moduleFiles = loadFixtureModuleFiles();
  // Simulate a missing/corrupted creature fixture on the server — a
  // genuinely plausible real failure, and one that can't be worked around
  // by the generator (its output field NAMES are fixed regardless of input
  // content, so corrupting the fixture's own fields can't reach the
  // sf2e-template check; the fetch itself has to fail instead).
  delete moduleFiles["data/_test-fixtures/test-creature.json"];

  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles, templateJson });
  try {
    const report = await runDiagnosticTestSync();

    assert.equal(report.fatalError, null, "the sync as a whole must not abort just because one case failed");
    assert.equal(report.results.length, 4, "all four cases must still report a result");

    const creatureResult = report.results.find((r) => r.sourceId === "creature");
    assert.ok(creatureResult, "the failed case should still produce a result, labeled by its case name");
    assert.ok(creatureResult.checks.some((c) => !c.pass), "the failed case's result must show at least one failed check, not silently pass");
    assert.equal(world.actors.size, 1, "the character case must still have created its actor despite the creature case failing");

    const sceneResult = report.results.find((r) => r.foundryType === "Scene");
    assert.ok(sceneResult, "the scene case must still have run even though the creature case failed");
    // The scene can't place a token for the never-created creature, but it must still exist.
    assert.equal(world.scenes.size, 1);

    const journalResult = report.results.find((r) => r.foundryType === "JournalEntry");
    assert.ok(journalResult, "the journal case must still have run even though the creature case failed");
    assert.deepEqual(journalResult.checks.filter((c) => !c.pass), [], "the journal case doesn't depend on the creature at all, so it must fully pass");
    assert.equal(world.journal.size, 1);
  } finally {
    uninstall();
  }
});

test("runRealContentSync: Episode One and every real npc sync cleanly against actual campaign data", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  // promoteToSound: true -- this test proves the CREATE/UPDATE mechanics work
  // for episode journals (issue #168 would otherwise withhold their pages,
  // since none has really been through the Desk yet). Npc Actors are no
  // longer gated at all -- see loadRealCampaignModuleFiles's own comment.
  const realCampaignModuleFiles = loadRealCampaignModuleFiles({ promoteToSound: true });
  const npcIds = realNpcIds();
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles: realCampaignModuleFiles, templateJson, browse: true });
  try {
    const report = await runRealContentSync({ episodePaths: SAMPLE_EPISODE_PATHS });

    assert.equal(report.fatalError, null);
    assert.equal(report.results.length, npcIds.length + SAMPLE_EPISODES.length, `one result per real npc file (${npcIds.length}) + one per episode`);
    for (const result of report.results) {
      const failed = result.checks.filter((c) => !c.pass);
      assert.deepEqual(failed, [], `expected all checks to pass for ${result.sourceId}: ${JSON.stringify(failed)}`);
      assert.equal(result.skipped, false, "first-ever run must create, not skip");
      assert.equal(result.withheld, undefined, `an npc/episode result must never be withheld any more, got: ${result.sourceId}`);
    }

    const shucksId = await deriveFoundryId("shucks-mordant");
    const shucks = world.actors.get(shucksId);
    assert.ok(shucks, "Shucks Mordant's Actor must actually exist in the mock world");
    assert.equal(shucks.type, "npc");
    assert.equal(shucks.name, "Shucks Mordant");

    const nobuId = await deriveFoundryId("nobu");
    const nobu = world.actors.get(nobuId);
    assert.ok(nobu, "Nobu's Actor must actually exist in the mock world");
    assert.equal(nobu.name, "Nobu");

    const clerkId = await deriveFoundryId("intake-medicals-clerk");
    const clerk = world.actors.get(clerkId);
    assert.ok(clerk, "the Intake Medicals clerk's Actor must actually exist in the mock world");
    // the clerk used to be statblock-less (1 HP by default); the NPC Generator (data/campaign/npc-roster.json) gave her a level-0 civilian's numbers
    const generated = JSON.parse(readFileSync(path.join(CONTENT_FIXTURE, "npcs", "intake-medicals-clerk.json"), "utf8")).statblock;
    assert.equal(clerk.system.attributes.hp.value, generated.hitPoints.current, "an NPC with a generated statblock gets exactly its hit points, not the default and not 0");
    assert.equal(clerk.system.details.level.value, 0);

    // The point of this change (Ingram, 2026-09-29): an npc that was never on
    // the old REAL_NPC_PATHS shortlist -- a still-"placeholder" Directorate
    // pole is a real, on-disk example -- now syncs too, without anyone
    // having to remember to add its name to a list.
    const commanderId = await deriveFoundryId("commander");
    assert.ok(world.actors.get(commanderId), "a previously-excluded placeholder npc (the Commander) must now sync as well");

    const sessionOneId = await deriveFoundryId("episode-c1e1-mothers-maiden-name");
    const sessionOneJournal = world.journal.get(sessionOneId);
    assert.ok(sessionOneJournal, "Episode One's JournalEntry must exist");
    // Scene count asserted against the real episode file itself rather than
    // hardcoded: Episode One's own running order keeps growing as real
    // content gets authored (5 scenes -> 6 with Flood Tunnel -> 8 with The
    // Tram Back/The Walk Down added 2026-09-19), and this test's own job is
    // "one page per authored scene, plus the overview," not a specific count.
    const realSceneCount = realCampaignModuleFiles["data/campaign/episodes/episode-c1e1-mothers-maiden-name.json"].scenes.length;
    assert.equal(sessionOneJournal.pages.length, 1 + realSceneCount, `1 overview page + ${realSceneCount} authored scenes`);

    // Real content must not touch the diagnostic path's documents or vice versa.
    assert.equal(world.actors.size, npcIds.length, "every real npc file, and nothing from the diagnostic test-fixture path");
    assert.equal(world.journal.size, SAMPLE_EPISODES.length, "one JournalEntry per real episode file");
    assert.ok(world.journal.get(await deriveFoundryId("episode-c1e2-scheduled-exercise")), "Episode Two's JournalEntry must exist too");
  } finally {
    uninstall();
  }
});

test("runRealContentSync: a second run against unchanged real data skips everything (hash-skip applies to real content too)", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles: loadRealCampaignModuleFiles({ promoteToSound: true }), templateJson, browse: true });
  try {
    await runRealContentSync({ episodePaths: SAMPLE_EPISODE_PATHS });
    const shucksId = await deriveFoundryId("shucks-mordant");
    const shucksRef = world.actors.get(shucksId);

    const secondRun = await runRealContentSync({ episodePaths: SAMPLE_EPISODE_PATHS });
    for (const result of secondRun.results) {
      assert.equal(result.skipped, true, `expected ${result.sourceId} to be skipped on an unchanged second run`);
    }
    assert.strictEqual(world.actors.get(shucksId), shucksRef, "the hash-skip mechanism must apply to the npc case type too, not just creature");
  } finally {
    uninstall();
  }
});

test("runRealContentSync: still does not touch the six kids/Frames, but every real npc file syncs -- not a hand-picked shortlist any more", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const npcIds = realNpcIds();
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles: loadRealCampaignModuleFiles({ promoteToSound: true }), templateJson, browse: true });
  try {
    await runRealContentSync({ episodePaths: SAMPLE_EPISODE_PATHS });
    // No draft kid/Frame characters, which would also be type "character"
    // Actors if this pipeline ever created them. This boundary is untouched
    // by the 2026-09-29 change: runRealContentSync has never called
    // buildCharacterActorData at all -- it only knows about npcs and
    // episodes -- so kids/Frames stay excluded structurally, not by a list.
    const characterActors = [...world.actors.values()].filter((a) => a.type === "character");
    assert.deepEqual(characterActors, [], "no draft kid/Frame character should be synced without explicit confirmation");
    // Every real npc file, not the old REAL_NPC_PATHS shortlist of 3 -- see
    // the "syncs cleanly" test above for identity-level assertions on
    // specific NPCs, including a previously-excluded placeholder.
    assert.equal(world.actors.size, npcIds.length);
  } finally {
    uninstall();
  }
});

// The automatic world sync (foundry/world-sync.mjs, 2026-09-27) runs this by
// itself at every GM login where the content changed. It must never
// overwrite whatever the GM last copied, and it reports once for everything
// it did -- so in quiet mode the content sync posts nothing of its own.
test("runRealContentSync({ quiet: true, episodePaths: SAMPLE_EPISODE_PATHS }): creates the same documents, writes the report file, and touches neither the clipboard nor the chat", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const npcIds = realNpcIds();
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles: loadRealCampaignModuleFiles({ promoteToSound: true }), templateJson, browse: true });
  try {
    const report = await runRealContentSync({ quiet: true, episodePaths: SAMPLE_EPISODE_PATHS });
    assert.equal(report.fatalError, null);
    assert.equal(report.results.length, npcIds.length + SAMPLE_EPISODES.length);
    assert.equal(world.clipboardText, null, "quiet mode must never write the clipboard");
    assert.equal(world.chatMessages.length, 0, "quiet mode posts no chat card of its own");
    assert.equal(world.notifications.length, 0, "quiet mode shows no toasts of its own");
    assert.equal(report.reportFileWritten, true, "the report file is still written, for the record");
    assert.equal(world.actors.size, npcIds.length);
  } finally {
    uninstall();
  }
});

test("runRealContentSync: an explicit episode list is synced instead of the default", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles: loadRealCampaignModuleFiles({ promoteToSound: true }), templateJson, browse: true });
  try {
    const report = await runRealContentSync({ quiet: true, episodePaths: ["data/campaign/episodes/episode-c1e2-scheduled-exercise.json"] });
    assert.deepEqual(report.results.filter((r) => String(r.sourceId).startsWith("episode-")).map((r) => r.sourceId), ["episode-c1e2-scheduled-exercise"]);
    assert.equal(world.journal.size, 1);
  } finally {
    uninstall();
  }
});

test("runRealContentSync: a non-GM user does not create anything", async () => {
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles: loadRealCampaignModuleFiles(), templateJson });
  try {
    globalThis.game.user.isGM = false;
    const result = await runRealContentSync({ episodePaths: SAMPLE_EPISODE_PATHS });
    assert.equal(result, null);
    assert.equal(world.actors.size, 0);
    assert.equal(world.journal.size, 0);
  } finally {
    uninstall();
  }
});

test("runRealContentSync: 2026-09-29 -- an npc syncs regardless of authoring.status, unlike an episode's pages", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  // Deliberately NOT promoted -- this is what the real, on-disk data actually
  // says today (issue #166's backfill: nothing has been through the Desk
  // yet). Until 2026-09-29 this withheld every npc (issue #168); it no
  // longer does, at Ingram's direct request -- see the comment where
  // REAL_NPC_PATHS used to live in sync.mjs for the reasoning. isPushable()
  // itself is unchanged (see the dedicated unit tests below) -- runRealNpcCase
  // simply no longer calls it.
  const npcIds = realNpcIds();
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles: loadRealCampaignModuleFiles(), templateJson, browse: true });
  try {
    const report = await runRealContentSync({ episodePaths: SAMPLE_EPISODE_PATHS });
    assert.equal(report.fatalError, null);

    const npcResults = report.results.filter((r) => !String(r.sourceId).startsWith("episode-"));
    assert.equal(npcResults.length, npcIds.length);
    for (const result of npcResults) {
      assert.equal(result.withheld, undefined, `expected ${result.sourceId} to sync despite being "drafted" -- npcs are no longer gated on authoring.status`);
    }
    assert.equal(world.actors.size, npcIds.length, "every real npc, drafted or not, must have been created");

    // The episode's JournalEntry is a different story -- still withheld
    // page-by-page (issue #168's design choice: a scene is the Desk's real
    // grading unit) -- see test/tier1-generators.test.mjs's own
    // withheld-content tests for that half.
    const episodeResult = report.results.find((r) => r.sourceId === "episode-c1e1-mothers-maiden-name");
    assert.equal(episodeResult.withheld, undefined, "the episode case itself is not gated at this level either");
    assert.equal(world.journal.size, SAMPLE_EPISODES.length, "each episode's journal still gets created -- with withheld placeholder pages, not withheld entirely");
  } finally {
    uninstall();
  }
});


// --- D080 (2026-10-07): an NPC's Actor sheet says what canon says, not the retired `description` ---
//
// data/campaign/actor-notes.json is generated by `story build` (tools/story/actor-notes.mjs) and deployed like every campaign
// singleton, under the doubled data/campaign/campaign/ path. The sync fetches it once per run and hands each person's entry to
// the Actor generator; it is part of the Actor's source hash, so a canon change reaches the Actor even though the NPC file did not
// change; and with no file at all the Actor still syncs, carrying its blurb only.
const ACTOR_NOTES_PATH = "data/campaign/campaign/actor-notes.json";

test("runRealContentSync: every Actor carries the notes generated from canon -- the GM's private notes, and only the blurb in the public ones (D080)", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const moduleFiles = loadRealCampaignModuleFiles({ promoteToSound: true });
  const notes = moduleFiles[ACTOR_NOTES_PATH].npcs;
  const withFacts = Object.entries(notes).filter(([, e]) => (e.settled ?? []).length > 0);
  assert.ok(withFacts.length > 0, "the real canon settles at least one fact about at least one person, or this test proves nothing");
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles, templateJson, browse: true });
  try {
    const report = await runRealContentSync({ quiet: true, episodePaths: SAMPLE_EPISODE_PATHS });
    assert.equal(report.fatalError, null);
    for (const [id, entry] of Object.entries(notes)) {
      const actor = world.actors.get(await deriveFoundryId(id));
      assert.ok(actor, id);
      assert.equal(actor.system.details.blurb, entry.blurb, `${id}: blurb`);
      assert.equal(actor.system.details.publicNotes, entry.blurb ? `<p>${escapeHtml(entry.blurb)}</p>` : "", `${id}: the public notes are the blurb and nothing else`);
      for (const fact of entry.settled ?? []) assert.ok(!actor.system.details.publicNotes.includes(escapeHtml(fact.text)), `${id}: public notes leak ${fact.id}`);
      assert.equal(actor.system.details.privateNotes ?? "", renderPrivateNotes(entry), `${id}: private notes`);
    }
    const [someId, some] = withFacts[0];
    const someActor = world.actors.get(await deriveFoundryId(someId));
    assert.ok(someActor.system.details.privateNotes.includes(escapeHtml(some.settled[0].text)), "the GM's notes carry the person's settled facts");
  } finally {
    uninstall();
  }
});

test("runRealContentSync: the notes are part of an Actor's source hash -- a canon change rebuilds that one Actor even though its NPC file is unchanged", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const moduleFiles = loadRealCampaignModuleFiles({ promoteToSound: true });
  const notes = structuredClone(moduleFiles[ACTOR_NOTES_PATH]);
  moduleFiles[ACTOR_NOTES_PATH] = notes;
  const [pickedId] = Object.entries(notes.npcs).find(([, e]) => (e.settled ?? []).length > 0);
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles, templateJson, browse: true });
  try {
    await runRealContentSync({ quiet: true, episodePaths: SAMPLE_EPISODE_PATHS });
    const second = await runRealContentSync({ quiet: true, episodePaths: SAMPLE_EPISODE_PATHS });
    assert.ok(second.results.every((r) => r.skipped === true), "unchanged notes: every Actor is skipped");

    notes.npcs[pickedId].settled[0].text = "A fact canon has just changed.";
    const third = await runRealContentSync({ quiet: true, episodePaths: SAMPLE_EPISODE_PATHS });
    const rebuilt = third.results.filter((r) => r.skipped === false).map((r) => r.sourceId);
    assert.deepEqual(rebuilt, [pickedId], "only the person whose entry changed is rebuilt");
    assert.ok(world.actors.get(await deriveFoundryId(pickedId)).system.details.privateNotes.includes("A fact canon has just changed."));
  } finally {
    uninstall();
  }
});

test("runRealContentSync: with no generated notes file every Actor still syncs, carrying its blurb only", async (t) => {
  if (!templateJson) {
    t.skip("gamesystems/sf2e/template.json not present locally — skipping loudly rather than failing or silently passing.");
    return;
  }
  const moduleFiles = loadRealCampaignModuleFiles({ promoteToSound: true, actorNotes: false });
  assert.equal(moduleFiles[ACTOR_NOTES_PATH], undefined);
  const npcIds = realNpcIds();
  const { world, uninstall } = installMockFoundry({ moduleManifest, moduleFiles, templateJson, browse: true });
  try {
    const report = await runRealContentSync({ quiet: true, episodePaths: SAMPLE_EPISODE_PATHS });
    assert.equal(report.fatalError, null);
    assert.equal(world.actors.size, npcIds.length);
    for (const id of npcIds) {
      const source = moduleFiles[`data/campaign/npcs/${id}.json`];
      const actor = world.actors.get(await deriveFoundryId(id));
      assert.equal(actor.system.details.blurb, npcBlurb(source), id);
      assert.equal("privateNotes" in actor.system.details, false, `${id}: no generated file, no private notes`);
    }
  } finally {
    uninstall();
  }
});

// --- issue #172: "the sync eligibility set equals the set of items at sound
// or above" --- a pure function, needs no mock-foundry install at all.

test("isPushable: the sync eligibility set is EXACTLY {sound, final} -- no more, no less, and it names the same set promote() itself uses", () => {
  assert.deepEqual([...PROMOTABLE_STATUSES], ["sound", "final"]);
  for (const status of PROMOTABLE_STATUSES) {
    assert.equal(isPushable({ authoring: { status } }), true, `"${status}" must be eligible -- it's in PROMOTABLE_STATUSES`);
  }
  for (const status of [...BASELINE_STATUSES, "cut"]) {
    assert.equal(isPushable({ authoring: { status } }), false, `"${status}" must NOT be eligible`);
  }
});

test("isPushable: an entity with no authoring block, or authoring with no status, is not eligible -- missing information must never default to pushable", () => {
  assert.equal(isPushable({}), false);
  assert.equal(isPushable({ authoring: {} }), false);
  assert.equal(isPushable(null), false);
  assert.equal(isPushable(undefined), false);
});

test("isPushable: agrees with promote()'s own refusal boundary -- anything isPushable rejects is exactly what promote() would refuse to leave below", () => {
  // Not a duplicate of the first test: this one asserts the two functions
  // are checking the SAME set by construction (both import PROMOTABLE_STATUSES
  // from core/promote.mjs), not just that they happen to agree today.
  for (const status of ["needs-lore", "drafted", "sound", "final", "cut", "approved", "", null, undefined]) {
    assert.equal(isPushable({ authoring: { status } }), PROMOTABLE_STATUSES.includes(status));
  }
});

// promptToRunSync (sync-dialog.mjs, GH issue #82's confirm-first prompt) and
// its three tests here were REMOVED 2026-09-19, at Ingram's own direct
// request: "I wouldn't even see a dialogue that I have to confirm, every
// time I load Foundry it just updates, adds or removes scenes to get us to
// the current state of the adventure." The confirm/decline/dismiss behaviour
// that file's tests covered no longer exists by design -- runAutomaticSync
// (blank-inheritance.mjs) now calls runRealContentSync unconditionally, and
// its own coverage (immediately above and below) already exercises exactly
// what a confirmed dialog used to: the real Claimant/NPCs/episode syncing
// cleanly. See test/tier3-scene-build-contract.test.mjs for runAutomaticSync's
// own orchestration contract (source-text, same reason buildSceneSet's own
// tests are -- Scene#update/find aren't modelled by this mock).

// --- approvals-desk.mjs's loadCatalog: singleton fetch paths (regression, found live 2026-09-20) ---
//
// approvals-desk.mjs touches foundry.applications.api at module-evaluation
// time (the ApplicationV2/HandlebarsApplicationMixin destructure at its top),
// so — like scene-runner.mjs in test/tier4-scene-runner-audio.test.mjs — it
// cannot be a static top-level import in this file the way sync.mjs is; it's
// dynamically imported per test, after installMockFoundry() has already
// defined globalThis.foundry.
//
// While live-verifying #172's out-tray in the local Foundry instance, all
// four of loadCatalog's "campaign singleton" fetches (scene-set.json,
// lore-instructions.json, gazetteer-requests.json, open-questions.json) were
// silently 404ing -- both here and, since sync-campaign-data.mjs stages data
// the same way for the real remote server, in production too. Each fetch is
// its own try/catch falling back to null, so the desk never crashed; it just
// silently showed "Nothing here." where real content should have been. Root
// cause: repo data/campaign/<file>.json deploys under the module at the
// DOUBLED data/campaign/campaign/<file>.json (campaign-state.mjs's
// CONFIG_PATH and sync.mjs's REAL_EPISODE_PATHS already document and rely on
// this), except gazetteer-requests.json, which comes from data/map/ instead
// (stage-campaign-data.mjs's SYNCED_MAP_FILES) and lands at
// data/campaign/map/gazetteer-requests.json -- the same location travel.mjs's
// own TRAVEL_GRAPH_PATH/CAMPAIGN_MAP_MANIFEST_PATH already read from. This
// test pins all four correct paths so a future edit can't silently drift back
// to the wrong ones the way this file's first version did.
async function freshApprovalsDesk() {
  const bust = `?t=${Math.random()}`;
  return import(`../module/blank-inheritance/scripts/foundry/approvals-desk.mjs${bust}`);
}

test("loadCatalog: every campaign-singleton fetch uses the real doubled data/campaign/campaign/ path (or, for gazetteer-requests.json, data/campaign/map/) -- not the single-campaign path that 404'd live", async () => {
  const sceneSet = { scenes: [{ briefRef: "the-road-in", id: "scene-the-road-in" }] };
  const loreInstructions = { instructions: [{ id: "li-1", status: "pending" }] };
  const gazetteerRequests = { requests: [{ id: "gr-1", status: "open" }] };
  const openQuestions = { questions: [{ id: "oq-1", status: "open" }] };
  const audioLibrary = { assets: [] };
  const audioReview = { decisions: {} };

  const { uninstall } = installMockFoundry({
    moduleManifest,
    moduleFiles: {
      "data/campaign/campaign/scene-set.json": sceneSet,
      "data/campaign/campaign/lore-instructions.json": loreInstructions,
      "data/campaign/map/gazetteer-requests.json": gazetteerRequests,
      "data/campaign/campaign/open-questions.json": openQuestions,
      "data/campaign/audio/library.json": audioLibrary,
      "data/campaign/audio/review.json": audioReview
    }
  });
  try {
    const { loadCatalog } = await freshApprovalsDesk();
    const catalog = await loadCatalog();

    assert.deepEqual(catalog.sceneSetByBriefRef["the-road-in"], sceneSet.scenes[0]);
    assert.deepEqual(catalog.loreInstructions, loreInstructions);
    assert.deepEqual(catalog.gazetteerRequests, gazetteerRequests);
    assert.deepEqual(catalog.openQuestions, openQuestions);
    assert.deepEqual(catalog.audioLibrary, audioLibrary);
    assert.deepEqual(catalog.audioReview, audioReview);
  } finally {
    uninstall();
  }
});

test("loadCatalog: a genuinely missing singleton (nothing staged at any path) degrades to null/empty, not a thrown error", async () => {
  const { uninstall } = installMockFoundry({ moduleManifest, moduleFiles: {} });
  try {
    const { loadCatalog } = await freshApprovalsDesk();
    const catalog = await loadCatalog(); // must not throw -- a missing file is a 404, not an exception
    assert.deepEqual(catalog.sceneSetByBriefRef, {});
    assert.equal(catalog.loreInstructions, null);
    assert.equal(catalog.gazetteerRequests, null);
    assert.equal(catalog.openQuestions, null);
    assert.equal(catalog.audioLibrary, null);
    assert.equal(catalog.audioReview, null);
  } finally {
    uninstall();
  }
});

test("loadCatalog: the generated Actor notes come from the doubled data/campaign/campaign/ path, and are null when the file is missing (D080)", async () => {
  const actorNotes = { npcs: { "someone": { blurb: "Clerk" } } };
  const { uninstall } = installMockFoundry({ moduleManifest, moduleFiles: { "data/campaign/campaign/actor-notes.json": actorNotes } });
  try {
    const { loadCatalog } = await freshApprovalsDesk();
    assert.deepEqual((await loadCatalog()).actorNotes, actorNotes);
  } finally {
    uninstall();
  }
  const empty = installMockFoundry({ moduleManifest, moduleFiles: {} });
  try {
    const { loadCatalog } = await freshApprovalsDesk();
    assert.equal((await loadCatalog()).actorNotes, null);
  } finally {
    empty.uninstall();
  }
});

test("renderItemBody: an NPC's card shows its role, its design notes and what its Actor sheet will say -- not the retired description", async () => {
  const { uninstall } = installMockFoundry({ moduleManifest, moduleFiles: {} });
  globalThis.foundry.utils.escapeHTML = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  try {
    const { renderItemBody } = await freshApprovalsDesk();
    const entry = {
      blurb: "Warden, the North Gate (Directorate)",
      settled: [{ id: "a.one", text: "She counts the keys.", status: "decided", known: "some", told: "start", toldAt: "the start", heldBack: false }],
      open: [], sketched: 2
    };
    const npc = { id: "w", name: "W", role: "Warden", description: "Old prose that must not show.", designNotes: "Design history." };
    const catalog = { allEntitiesById: { w: npc }, actorNotes: { npcs: { w: entry } } };
    const html = renderItemBody({ id: "w", type: "npc" }, catalog);
    assert.match(html, /<strong>Role:<\/strong> Warden/);
    assert.match(html, /<strong>Design notes:<\/strong> Design history\./);
    assert.match(html, /<strong>On the sheet:<\/strong> Warden, the North Gate \(Directorate\)/);
    assert.match(html, /She counts the keys\./);
    assert.match(html, /What the table is told/);
    assert.doesNotMatch(html, /Old prose|Description:/, "the retired field is not read any more");
    // No generated file: the role, the design notes and the blurb built from the NPC file.
    const bare = renderItemBody({ id: "w", type: "npc" }, { allEntitiesById: { w: npc }, actorNotes: null });
    assert.match(bare, /On the sheet:<\/strong> Warden/);
    assert.doesNotMatch(bare, /GM notes on the sheet/);
    // Other types are untouched.
    const location = renderItemBody({ id: "l", type: "location" }, { allEntitiesById: { l: { kind: "town" } } });
    assert.match(location, /<strong>Kind:<\/strong> town/);
    assert.doesNotMatch(location, /On the sheet/);
  } finally {
    uninstall();
  }
});
