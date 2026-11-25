// The Boss Agent's standing rule, 2026-11-23: no PERSON's art is ever staged under their name. A token's texture path and a sheet's
// picture path reach every player's browser (a hidden token's too), and a Book page's `portrait:` is read the same way, so
// `assets/tokens/manako.webp` is a name in all but spelling. Every person's staged art goes under a neutral `portrait-<hash>`
// (core/staged-art.mjs); the name lives only in the GM-only Actor and the asset registry's `stagedAs`. This fails if any staged
// file name, or any Book page's art id, contains any person's npc id or any of their names in the cards ledger: stronger than
// checking only the names held back on some page.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { STAGED_ART_PREFIX, fnv1a32, stagedArtId } from "../module/blank-inheritance/scripts/core/staged-art.mjs";
import { stagedArt } from "../tools/npc-agent/agent.mjs";
import { leaksIn, personNames as sharedPersonNames, slug } from "../tools/module-sync/person-art.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => readFileSync(path.join(root, ...p), "utf8");
// One list, shared with the deploy's guard (tools/module-sync/person-art.mjs, bi-a8g): every person's id and card names, and
// every data/npcs id.
const personNames = () => sharedPersonNames(root);

test("a person's staged art id is neutral, stable, and the same as the crop tools' own", () => {
  assert.equal(stagedArtId("manako"), "portrait-0ada2bfb", "the Python tools give the same (test/token-ring/test_crop_ring_subject.py)");
  assert.equal(stagedArtId("saba"), "portrait-bc7f2213");
  assert.equal(stagedArtId("manako"), stagedArtId("manako"));
  assert.match(stagedArtId("sergeant-banba"), /^portrait-[0-9a-f]{8}$/);
  assert.ok(!stagedArtId("manako").includes("manako"));
  assert.equal(fnv1a32(""), "811c9dc5", "FNV-1a's own offset basis for nothing");
  assert.throws(() => stagedArtId(""));
});

test("no staged file in assets/tokens or assets/stage carries any person's name or id", () => {
  const names = personNames();
  assert.ok(names.size > 50, `the cards ledger and data/npcs give the names (${names.size})`);
  const leaks = [];
  for (const dir of ["tokens", "stage"]) {
    const full = path.join(root, "module", "blank-inheritance", "assets", dir);
    if (!existsSync(full)) continue;
    for (const f of readdirSync(full).filter((x) => /\.(webp|png|jpe?g)$/i.test(x))) {
      for (const who of leaksIn(f.replace(/\.[a-z]+$/i, ""), names)) leaks.push(`assets/${dir}/${f}: ${who}`);
    }
  }
  assert.deepEqual(leaks, [], "stage a person's art under core/staged-art.mjs#stagedArtId, never their name");
});

test("no Book page's art id carries any person's name or id", () => {
  const names = personNames();
  const leaks = [];
  const walk = (v, where) => {
    if (Array.isArray(v)) return v.forEach((x) => walk(x, where));
    if (!v || typeof v !== "object") return;
    for (const [k, x] of Object.entries(v)) {
      if ((k === "portrait" || k === "art") && typeof x === "string") for (const who of leaksIn(slug(x), names)) leaks.push(`${where}: ${k} "${x}": ${who}`);
      else walk(x, where);
    }
  };
  for (const f of readdirSync(path.join(root, "data", "book")).filter((x) => x.endsWith(".json") && x !== "index.json" && x !== "edits.json")) walk(JSON.parse(read("data", "book", f)), f);
  assert.deepEqual(leaks, [], "a page names a person's card art by its neutral id (portrait-...), never by a name");
});

test("every person in the registry is staged under its stagedAs, which is the hash of its npc id", () => {
  const registry = JSON.parse(read("data", "campaign", "asset-registry.json"));
  const people = registry.assets.filter((a) => a.category === "character-portraits" && a.assignedTo?.kind === "npc" && a.id === a.assignedTo.ref);
  assert.ok(people.length > 0);
  for (const a of people) {
    assert.equal(a.stagedAs, stagedArtId(a.assignedTo.ref), `${a.id}: stagedAs`);
    assert.ok(a.stagedAs.startsWith(STAGED_ART_PREFIX));
  }
});

test("a crowd figure's card (kind card) is staged under the neutral id of its cast id, as a stage picture and never a token", () => {
  const registry = JSON.parse(read("data", "campaign", "asset-registry.json"));
  const cards = registry.assets.filter((a) => a.assignedTo?.kind === "card");
  assert.ok(cards.length >= 8, "the Mind's Eye's crowd cards are registered");
  for (const a of cards) {
    assert.equal(a.category, "character-portraits");
    assert.equal(a.stagedAs, stagedArtId(a.assignedTo.ref), `${a.id}: stagedAs is the hash of its cast id`);
    assert.ok(existsSync(path.join(root, "module", "blank-inheritance", "assets", "stage", `${a.stagedAs}.webp`)), `${a.id}: its stage picture is staged`);
    assert.ok(!existsSync(path.join(root, "module", "blank-inheritance", "assets", "tokens", `${a.stagedAs}.webp`)), `${a.id}: a card is never a token`);
  }
});

test("the sync and the actor command point a person's token and sheet at the neutral name, a foe's at its id", () => {
  const sync = read("module", "blank-inheritance", "scripts", "foundry", "sync.mjs");
  assert.match(sync, /const stem = person \? stagedArtId\(id\) : id;/);
  assert.match(sync, /resolveArtForId\(id, stagedTokenIds, stagedPortraitIds, \{ person: true \}\)/, "people are resolved as people");
  const art = stagedArt("manako", root, { person: true });
  if (art.tokenImage) assert.equal(art.tokenImage, "modules/blank-inheritance/assets/tokens/portrait-0ada2bfb.webp");
  if (art.portraitImage) assert.equal(art.portraitImage, "modules/blank-inheritance/assets/stage/portrait-0ada2bfb.webp");
  assert.equal(stagedArt("manako", root).tokenImage, null, "never by the name");
});

test("the guard's names come from the cards ledger, which it requires: missing, or naming no person, it throws rather than check nothing (D189)", async () => {
  const { mkdtempSync, mkdirSync, writeFileSync } = await import("node:fs");
  const os = await import("node:os");
  const { CARDS } = await import("../tools/module-sync/person-art.mjs");
  assert.equal(CARDS, "story/ledger/cards.md");
  const tree = (cards) => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "person-art-"));
    if (cards !== null) { mkdirSync(path.join(dir, "story", "ledger"), { recursive: true }); writeFileSync(path.join(dir, "story", "ledger", "cards.md"), cards); }
    return dir;
  };
  assert.throws(() => sharedPersonNames(tree(null)), /story\/ledger\/cards\.md is not there/);
  assert.throws(() => sharedPersonNames(tree("## old-salt · Old Salt\nkind: thing\nnames: Old Salt\n")), /names no person/);
  const names = sharedPersonNames(tree("## shucks · Shucks\nkind: person\nnames: Shucks | Doctor Mordant\n"));
  assert.equal(names.get("shucks"), "shucks");
  assert.equal(names.get("doctor-mordant"), "shucks");
  assert.ok(personNames().size > 50, "and the real tree has them, at story/");
});
