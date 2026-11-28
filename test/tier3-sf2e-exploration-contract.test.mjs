// Tier 3: the sf2e facts rooms mode leans on (design/stagecraft/rooms.md §3, R8), checked against the local sf2e tree
// (gamesystems/sf2e/, gitignored), so that an sf2e update that moves one fails here, before it reaches the table. Like
// every tier-3 test it skips loudly, never silently, when the tree is absent. Verified against sf2e 1.4.1
// (test/fixtures/verified-versions.json).
//
// What rooms mode relies on:
//   - a character's chosen exploration activities are `system.exploration`, a list of their own action items' ids, and
//     the sheet changes it with an ordinary actor update;
//   - sf2e itself automates nothing from that choice (it is read only by the character and party sheets), so rooms mode
//     automating Search, Investigate and the rest never doubles anything sf2e does;
//   - initiative falls back to `system.initiative.statistic`, Perception by default (Avoid Notice sets it to Stealth);
//   - a check's traits become its roll options, and a `secret` option rolled by a GM goes to the GM alone, unless the
//     metagame setting, off by default, says otherwise; a check reports its degree of success;
//   - `game.actors.party` is the active party;
//   - the activities, the two effects and the feats are in sf2e's packs by these slugs.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SF2E = path.join(root, "gamesystems", "sf2e");
const BUNDLE = path.join(SF2E, "sf2e.mjs");
const present = existsSync(BUNDLE) && existsSync(path.join(SF2E, "template.json"));
const SKIP = "gamesystems/sf2e/ not present locally (gitignored): the rooms mode contract needs it, skipping loudly rather than failing or silently passing.";

const bundle = present ? readFileSync(BUNDLE, "utf8") : "";
const verified = JSON.parse(readFileSync(path.join(root, "test", "fixtures", "verified-versions.json"), "utf8"));

async function packDocs(pack) {
  const { readTableEntries } = await import(pathToFileURL(path.join(root, "tools", "pack-extractor", "read-table.mjs")).href);
  const dir = path.join(SF2E, "packs", pack);
  const docs = new Map();
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".ldb"))) {
    for (const e of await readTableEntries(path.join(dir, f))) {
      let d;
      try { d = JSON.parse(typeof e.value === "string" ? e.value : e.value.toString("utf8")); } catch { continue; }
      if (d?.system?.slug) docs.set(d.system.slug, d);
    }
  }
  return docs;
}

test("the local sf2e is the version rooms mode was verified against", (t) => {
  if (!present) return t.skip(SKIP);
  const system = JSON.parse(readFileSync(path.join(SF2E, "system.json"), "utf8"));
  assert.equal(system.version, verified.sf2e, "re-run this contract against the new sf2e, fix what it reports, then bump test/fixtures/verified-versions.json");
});

test("a character's exploration activities are a list of item ids, starting empty; initiative is Perception by default", (t) => {
  if (!present) return t.skip(SKIP);
  const template = JSON.parse(readFileSync(path.join(SF2E, "template.json"), "utf8"));
  assert.deepEqual(template.Actor.character.exploration, []);
  assert.equal(template.Actor.templates.common.initiative.statistic, "perception");
});

test("the sheet changes the activities with an ordinary actor update, and lists only the actor's own items", (t) => {
  if (!present) return t.skip(SKIP);
  assert.match(bundle, /update\(\{ "system\.exploration": \w+ \}\)/, "the sheet's toggle (sf2e.mjs:24753-24756 in 1.4.1)");
  assert.match(bundle, /\.system\.exploration\.includes\(\w+\.id\)/, "the sheet's Exploration tab marks the actor's own items active (sf2e.mjs:24439)");
});

test("sf2e automates nothing from the chosen activities: only the two sheets read them", (t) => {
  if (!present) return t.skip(SKIP);
  const uses = bundle.match(/system\.exploration/g)?.length ?? 0;
  assert.equal(uses, 6, `sf2e ${verified.sf2e} reads system.exploration in 6 places (the character and party sheets). It now does in ${uses}: check whether it automates something rooms mode automates too (design/stagecraft/rooms.md §3.1), then update this count`);
});

test("initiative falls back to the actor's initiative statistic", (t) => {
  if (!present) return t.skip(SKIP);
  assert.match(bundle, /system\.initiative\.statistic \|\| `perception`/, "sf2e.mjs:26128 in 1.4.1");
});

test("a check's traits become its roll options, and a secret one rolled by a GM goes to the GM alone", (t) => {
  if (!present) return t.skip(SKIP);
  const at = bundle.indexOf("self:action:slug:${");
  assert.ok(at > 0, "a check marks its action in its roll options (sf2e.mjs:15049 in 1.4.1)");
  const before = bundle.slice(Math.max(0, at - 400), at);
  assert.match(before, /for \(let (\w+) of \w+\) \w+\.add\(\1\);/, "the check's traits are added to its options as they stand (sf2e.mjs:15047 in 1.4.1)");
  // the traits kept are only those in CONFIG.PF2E.actionTraits (sf2e.mjs:15046), so `secret` must be one of them: it is
  // in the trait map that is spread into the action traits (sf2e.mjs:7939-8113 and 92242 in 1.4.1)
  assert.match(before, /\.filter\(\(\w+\) => \w+ in CONFIG\.PF2E\.actionTraits\)/, "a check keeps only the traits sf2e knows as action traits");
  const actionTraits = /actionTraits: (\w+),/.exec(bundle.slice(bundle.indexOf("actionTraits: cr")))?.[1] ?? null;
  assert.equal(actionTraits, "cr", "CONFIG.PF2E.actionTraits is the map built as `cr` (sf2e.mjs:92242 in 1.4.1)");
  const cr = /\bcr = \{([\s\S]*?)\n\}/.exec(bundle)?.[1] ?? "";
  assert.match(cr, /\.\.\.ar,/, "the action traits take in the map `ar`");
  const ar = /\bar = \{([\s\S]*?)\n\}/.exec(bundle)?.[1] ?? "";
  assert.match(ar, /\n\tsecret: `PF2E\.TraitSecret`,/, "`secret` is an action trait, so traits: [\"secret\"] survives a check's filter");
  assert.match(bundle, /\.has\(`secret`\) && !\w+ && \(\w+\.messageMode = game\.user\.isGM \? `gm` : `blind`\)/, "a secret check is GM-only, unless the metagame setting says otherwise (sf2e.mjs:19209 in 1.4.1)");
  assert.match(bundle, /secretChecks: \{\s*prefix: `metagame_`[\s\S]{0,160}default: !1/, "the metagame setting is off by default (sf2e.mjs:114450-114458 in 1.4.1)");
  assert.match(bundle, /get degreeOfSuccess\(\)/, "a check reports its degree of success (sf2e.mjs:19163 in 1.4.1)");
});

test("game.actors.party is the active party", (t) => {
  if (!present) return t.skip(SKIP);
  assert.match(bundle, /get party\(\) \{\s*let \w+ = game\.settings\.get\(`sf2e`, `activeParty`\)/, "sf2e.mjs:117120-117122 in 1.4.1");
});

test("the exploration activities, the two effects and the feats are in sf2e's packs by these slugs", async (t) => {
  if (!present) return t.skip(SKIP);
  const actions = await packDocs("actions");
  for (const slug of ["search", "investigate", "avoid-notice", "scout", "detect-magic", "follow-the-expert", "analyze-environment", "defend", "hustle"]) {
    assert.ok(actions.get(slug)?.system.traits.value.includes("exploration"), `the exploration activity ${slug}`);
  }
  for (const slug of ["seek", "recall-knowledge"]) assert.ok(actions.get(slug)?.system.traits.value.includes("secret"), `${slug} is a secret check`);
  const effects = await packDocs("other-effects");
  for (const slug of ["effect-scout", "effect-follow-the-expert"]) assert.ok(effects.has(slug), `${slug} is in other-effects`);
  const feats = await packDocs("feats");
  for (const slug of ["reflexive-hypotheses", "always-on-alert", "cautious-trespasser", "arcane-adept", "legendary-sneak", "blend-in"]) assert.ok(feats.has(slug), `the feat ${slug}`);
});
