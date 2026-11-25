// No person's art goes up under their name (the Boss Agent's H11, 2026-11-23; the deploy's guard since bi-a8g, 2026-11-24).
// A token's texture path and a stage picture's path reach every player's browser, so `assets/stage/<npc id>.webp` is a name in all
// but spelling. A person's pictures are staged under a neutral `portrait-<hash>` (module/blank-inheritance/scripts/core/
// staged-art.mjs). On 2026-11-24 an old stager run by hand put two dozen person-named pictures back under assets/stage, one of them
// a held-back name, and the next deploy would have carried them: so the deploy now refuses any such file, whoever wrote it. The
// same rule holds in test/staged-art.test.mjs, from this one list.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/** The folders whose file names reach the players. */
export const PERSON_ART_DIRS = ["assets/tokens/", "assets/stage/"];

export const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").replace(/^the-/, "");

/** The plot's cards ledger, from the top of the repository: story/ since D189 (it was reviews/plot-2.0/ before). */
export const CARDS = "story/ledger/cards.md";

/**
 * Every person's id and every name the cards ledger gives them, as slugs of at least four letters, and every data/npcs id:
 * Map slug -> who. The cards ledger is required: without it, or with no person in it, the guard would check nothing and
 * pass quietly (as it would have after D189 moved the ledger, had its path not moved with it), so it throws, and the
 * deploy refuses with the reason. data/npcs adds what it has.
 */
export function personNames(repoRoot) {
  const names = new Map();
  const ledger = path.join(repoRoot, ...CARDS.split("/"));
  if (!existsSync(ledger)) throw new Error(`${CARDS} is not there, so no person's name could be checked (the plot's cards ledger)`);
  let people = 0;
  for (const card of readFileSync(ledger, "utf8").replace(/\r\n/g, "\n").split(/\n(?=## )/)) {
    const head = card.match(/^## ([a-z0-9-]+) · (.+)$/m);
    if (!head || !/^kind: person$/m.test(card)) continue;
    people += 1;
    for (const n of [head[1], head[2], ...((card.match(/^names: (.+)$/m)?.[1] ?? "").split("|"))]) {
      const s = slug(n);
      if (s.length >= 4) names.set(s, head[1]);
    }
  }
  if (!people) throw new Error(`${CARDS} names no person, so no person's name could be checked`);
  const npcs = path.join(repoRoot, "data", "npcs");
  if (existsSync(npcs)) for (const f of readdirSync(npcs).filter((x) => x.endsWith(".json"))) names.set(f.replace(/\.json$/, ""), f);
  return names;
}

/** The people a file stem names: whole hyphen-separated words only, so `generic-coat` does not match a "coat". */
export const leaksIn = (stem, names) => [...names].filter(([s]) => `-${stem}-`.includes(`-${s}-`)).map(([s, who]) => `${who} (${s})`);

/** Of the module-relative paths about to go up, every picture under tokens/ or stage/ named for a person: [{ path, who }]. */
export function personNamedArt(relativePaths, names) {
  const found = [];
  for (const rel of relativePaths) {
    if (!PERSON_ART_DIRS.some((d) => rel.startsWith(d)) || !/\.(webp|png|jpe?g)$/i.test(rel)) continue;
    const stem = rel.split("/").pop().replace(/\.[a-z]+$/i, "");
    const who = leaksIn(stem, names);
    if (who.length) found.push({ path: rel, who: who.join(", ") });
  }
  return found;
}
