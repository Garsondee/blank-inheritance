// Tier 3 — inline triggers inside a scene's own intro/outro readAloud.
//
// Found live authoring episode-c1e1--intake-medicals: Shucks is first
// glimpsed in the scene's INTRO narration, not inside any beat, and the
// original triggers[] build (design/scene-triggers-and-depth.md §2) only
// ever decorated a beat's own text/readAloud -- placing a <trig> token in
// intro.readAloud rendered as broken literal text. This extends the same
// parser/dispatch to intro.triggers/outro.triggers, scoped as beatId
// "intro"/"outro" since neither has a real beat to attach to.
//
// scene-runner.mjs destructures `foundry.applications.api` at module scope,
// so — matching every other tier3-*-contract.test.mjs in this project —
// this reads the real source rather than mounting the class.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const moduleRoot = path.join(repoRoot, "module", "blank-inheritance");
const schema = JSON.parse(readFileSync(path.join(repoRoot, "data", "schema", "scene-brief.schema.json"), "utf8"));

test("the schema declares triggers[] on both intro and outro, same item shape as a beat's own", () => {
  for (const section of ["intro", "outro"]) {
    const field = schema.properties[section].properties.triggers;
    assert.ok(field, `scene-brief.schema.json's ${section} no longer declares triggers[]`);
    assert.equal(field.type, "array");
    assert.deepEqual(new Set(field.items.required), new Set(["id", "kind"]));
    assert.deepEqual(
      new Set(field.items.properties.kind.enum),
      new Set(["npc-enter", "npc-exit", "reveal-name", "reveal-handout", "gm-tool", "post-check", "note", "objective"])
    );
  }
});

test("REAL DATA: intake-medicals' intro glimpses Shucks through a real intro-scoped trigger", () => {
  const brief = JSON.parse(readFileSync(path.join(repoRoot, "data", "scene-briefs", "episode-c1e1--intake-medicals.json"), "utf8"));
  assert.match(brief.intro.readAloud, /<trig id="shucks-glimpsed"\/>/);
  const trigger = (brief.intro.triggers ?? []).find((t) => t.id === "shucks-glimpsed");
  assert.ok(trigger, "intro.triggers is missing the shucks-glimpsed entry the readAloud references");
  assert.equal(trigger.kind, "npc-enter");
  assert.equal(trigger.npcRef, "shucks-mordant");
});

test("REAL DATA: every intro/outro triggers[] id referenced inline across every scene brief resolves, and vice versa", async () => {
  const { referencedTriggerIds } = await import("../module/blank-inheritance/scripts/core/inline-triggers.mjs");
  const briefsDir = path.join(repoRoot, "data", "scene-briefs");
  const { readdirSync } = await import("node:fs");
  for (const file of readdirSync(briefsDir).filter((f) => f.endsWith(".json"))) {
    const brief = JSON.parse(readFileSync(path.join(briefsDir, file), "utf8"));
    for (const [sectionId, section] of [["intro", brief.intro], ["outro", brief.outro]]) {
      if (!section) continue;
      const referenced = new Set(referencedTriggerIds(section));
      const authored = new Set((section.triggers ?? []).map((t) => t.id));
      for (const id of referenced) assert.ok(authored.has(id), `${file}#${sectionId} readAloud references <trig id="${id}"/> but ${sectionId}.triggers[] doesn't define it`);
      for (const id of authored) assert.ok(referenced.has(id), `${file}#${sectionId} authors trigger "${id}" but no <trig id="${id}"/> token places it (dead data)`);
    }
  }
});
