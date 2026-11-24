// The deploy's check of the server, against names with spaces (tools/module-sync/remote.mjs#remoteChecksumCommand,
// checksums.mjs#parseChecksumLines). Found 2026-11-24: an outside tool moved four quarantined old-plot files back to
// their old paths, one as "data/campaign/npc-roster (1).json"; a deploy shipped it, and the listing
// `find . -type f | sort | xargs sha256sum` split that name at its space, so every deploy after it failed to verify.
import { test } from "node:test";
import assert from "node:assert/strict";

import { remoteChecksumCommand } from "../../tools/module-sync/remote.mjs";
import { parseChecksumLines } from "../../tools/module-sync/checksums.mjs";

const HASH = "a".repeat(64);

test("the server listing passes every name NUL-separated, so a space cannot split it", () => {
  const command = remoteChecksumCommand("/home/ubuntu/foundrydata/Data/modules/blank-inheritance");
  assert.match(command, /^cd '\/home\/ubuntu\/foundrydata\/Data\/modules\/blank-inheritance' && /);
  assert.match(command, /find \. -type f -print0 \| sort -z \| xargs -0 -r sha256sum$/);
  assert.doesNotMatch(command, /find \. -type f \| sort \| xargs sha256sum/, "the old listing, which split names at spaces");
});

test("a name with spaces and brackets comes back whole", () => {
  const map = parseChecksumLines(`${HASH}  ./data/campaign/campaign/npc-roster (1).json\n${HASH}  ./module.json\n`);
  assert.deepEqual([...map.keys()].sort(), ["data/campaign/campaign/npc-roster (1).json", "module.json"]);
});

test("sha256sum's escaped form, for a name with a backslash or a newline, is read back", () => {
  const map = parseChecksumLines(`\\${HASH}  ./odd\\nname.json\n`);
  assert.deepEqual([...map.keys()], ["odd\nname.json"]);
  assert.equal(map.get("odd\nname.json"), HASH);
});

test("the plain forms still read as before", () => {
  const map = parseChecksumLines(`${HASH}  ./a/b.json\n${HASH.toUpperCase()} *c\\d.json\n`);
  assert.equal(map.get("a/b.json"), HASH);
  assert.equal(map.get("c/d.json"), HASH, "Windows binary-mode marker and backslashes normalised");
  assert.throws(() => parseChecksumLines("not a checksum line"), /Could not parse/);
});
