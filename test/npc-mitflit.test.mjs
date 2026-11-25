// No mitflit sheet carries the fey trait, the gremlin trait, or a cold-iron weakness (Ingram, 25 November: "Yes, add it", to the
// Rules Agent's ruling; design/npc-agent.md, "Mitflits"). In this story mitflits are the makers' own people, and "gremlin" is a
// slur used inside it; sf2e's own gremlins are fey and gremlin, with cold iron weakness 1 to 3. Only these three are held here:
// anything more needs her yes too.
//
// A mitflit is a person whose data/npcs file says `ancestry: "Mitflit"`. That field is the marker on purpose, and the ancestry
// catalogue (data/campaign/ancestry-catalogue.json) is left alone, because the Induction terminal offers its entries to players.
// The sheet checked is the Actor the sync makes from the file (tools/npc-agent/agent.mjs#actorFor), not the recipe.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { actorFor } from "../tools/npc-agent/agent.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** What on an Actor breaks the rule: [text], empty when it holds. */
export function mitflitBreaks(actor) {
  const found = [];
  const traits = actor?.system?.traits?.value ?? [];
  for (const t of ["fey", "gremlin"]) if (traits.includes(t)) found.push(`the ${t} trait`);
  for (const w of actor?.system?.attributes?.weaknesses ?? []) if (w?.type === "cold-iron") found.push(`cold iron weakness ${w.value ?? ""}`.trim());
  return found;
}

const isMitflit = (file) => String(file?.ancestry ?? "").toLowerCase() === "mitflit";

test("the rule's three are caught on an Actor: the fey trait, the gremlin trait, a cold-iron weakness", () => {
  const sheet = (traits, weaknesses = []) => ({ system: { traits: { value: traits }, attributes: { weaknesses } } });
  assert.deepEqual(mitflitBreaks(sheet(["humanoid"])), []);
  assert.deepEqual(mitflitBreaks(sheet(["fey", "humanoid"])), ["the fey trait"]);
  assert.deepEqual(mitflitBreaks(sheet(["gremlin"])), ["the gremlin trait"]);
  assert.deepEqual(mitflitBreaks(sheet(["humanoid"], [{ type: "cold-iron", value: 2 }])), ["cold iron weakness 2"]);
  assert.deepEqual(mitflitBreaks(sheet(["fey", "gremlin"], [{ type: "cold-iron", value: 1 }])).length, 3);
  assert.deepEqual(mitflitBreaks(sheet(["humanoid"], [{ type: "fire", value: 5 }])), [], "only cold iron is in the rule she approved");
});

test("REAL DATA: every mitflit's sheet is free of the fey trait, the gremlin trait and cold iron, and Evangeline is one of them", async () => {
  const dir = path.join(root, "data", "npcs");
  const mitflits = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8"))).filter(isMitflit);
  assert.ok(mitflits.some((m) => m.id === "evangeline"), "Evangeline Bright is marked a mitflit (ancestry: \"Mitflit\"), so the rule covers her");
  for (const file of mitflits) {
    const actor = await actorFor(file, { tokenImage: null, portraitImage: null });
    assert.deepEqual(mitflitBreaks(actor), [], `${file.id}: a mitflit's sheet`);
  }
});
