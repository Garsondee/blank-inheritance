// Tier 1 — a player's own character (module/blank-inheritance/scripts/core/player-character.mjs), round four.
//
// Ingram, 1 Dec 2026: "An assigned character would be any character which you (the player) have full ownership of. At
// the moment I have a user Pippa and their assigned character but the UI / UX doesn't think these match." The module
// read Foundry's user.character alone. These are the pure rules, then the wiring: every reader in the module asks
// foundry/player-character.mjs#characterOf, and only the admin panel's bookkeeping of the assignment reads the field.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { OWNER, TOKEN_IN_SCENE, ownsOutright, pickPlayerCharacter } from "../module/blank-inheritance/scripts/core/player-character.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const scripts = join(root, "module", "blank-inheritance", "scripts");

test("the assigned character, when the player owns it", () => {
  assert.equal(pickPlayerCharacter({ assignedId: "pippa", ownedIds: ["pippa"] }), "pippa");
  assert.equal(pickPlayerCharacter({ assignedId: "pippa", ownedIds: ["flashback", "pippa"] }), "pippa", "assigned wins among several owned");
});

test("no assignment, one character owned outright: that one (her Pippa case)", () => {
  assert.equal(pickPlayerCharacter({ assignedId: null, ownedIds: ["pippa"] }), "pippa");
  assert.equal(pickPlayerCharacter({ ownedIds: ["pippa", "pippa"] }), "pippa", "a repeated id is one character");
});

test("assigned but not owned, and one owned: the owned one", () => {
  assert.equal(pickPlayerCharacter({ assignedId: "someone-else", ownedIds: ["pippa"] }), "pippa");
});

test("several owned and none assigned: nobody, until she decides how a flashback is chosen (the hook is off)", () => {
  assert.equal(TOKEN_IN_SCENE, false, "the token-in-scene hook ships off");
  assert.equal(pickPlayerCharacter({ ownedIds: ["pilot", "flashback"], inSceneIds: ["flashback"] }), null);
  // with the hook on, the one whose token is on the scene in front of them
  assert.equal(pickPlayerCharacter({ ownedIds: ["pilot", "flashback"], inSceneIds: ["flashback"], tokenInScene: true }), "flashback");
  assert.equal(pickPlayerCharacter({ ownedIds: ["pilot", "flashback"], inSceneIds: ["pilot", "flashback"], tokenInScene: true }), null, "two on the scene: still nobody");
});

test("nothing owned: Foundry's assignment as before, or nobody", () => {
  assert.equal(pickPlayerCharacter({ assignedId: "legacy", ownedIds: [] }), "legacy");
  assert.equal(pickPlayerCharacter({}), null);
});

test("owned outright means OWNER on the actor's own map for that user, never through default", () => {
  assert.equal(OWNER, 3);
  assert.ok(ownsOutright({ default: 0, u1: 3 }, "u1"));
  assert.ok(!ownsOutright({ default: 3 }, "u1"), "default OWNER makes everyone an owner: it says nothing of whose it is");
  assert.ok(!ownsOutright({ u1: 2 }, "u1"), "OBSERVER is not ownership");
  assert.ok(!ownsOutright({ u1: -1 }, "u1"), "INHERIT is not ownership");
  assert.ok(!ownsOutright(null, "u1"));
  assert.ok(!ownsOutright({ undefined: 3 }, undefined));
});

test("every reader asks characterOf; only the admin panel's bookkeeping of the assignment reads user.character", () => {
  const files = [];
  (function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith(".mjs")) files.push(p); } })(scripts);
  // the helper itself; the admin panel keeping Foundry's assignment; and the first-login guard, which must test exactly
  // what Foundry's own prompt tests (tier3-first-login-contract.test.mjs)
  const allowed = new Set(["foundry/player-character.mjs", "foundry/admin-actions.mjs", "foundry/first-login.mjs"]);
  const reads = /\b(?:game\.user|u|user|me|who|message\.author|game\.users\.get\([^)]*\))\??\.character\b(?!\s*=[^=])/;
  const offenders = [];
  for (const f of files) {
    const rel = relative(scripts, f).replace(/\\/g, "/");
    if (allowed.has(rel) || rel.startsWith("core/")) continue;
    readFileSync(f, "utf8").split(/\r?\n/).forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith("*") || t.startsWith("//") || t.startsWith("/*")) return;
      if (reads.test(line)) offenders.push(`${rel}:${i + 1}: ${t}`);
    });
  }
  assert.deepEqual(offenders, [], "read the player's character through characterOf(user)");
  const helper = readFileSync(join(scripts, "foundry", "player-character.mjs"), "utf8");
  assert.match(helper, /a\.type === PLAYER_CHARACTER_TYPE && ownsOutright\(a\._source\?\.ownership \?\? a\.ownership, user\.id\)/, "the world actor's own map, never a token's synthetic copy");
  assert.match(helper, /if \(user\.isGM\) return assigned;/, "a GM keeps Foundry's assignment");
  assert.match(helper, /if \(!owned\.length\) return assigned;/, "nothing owned outright: Foundry's assignment as before");
  assert.match(helper, /globalThis\.game\?\.actors/, "safe where there is no world (the plain-Node tests)");
});
