// Tier 3 — the end-of-scroll Close Scene button, 2026-09-22.
//
// Ingram, after being walked through the scene -> map -> scene loop and not yet
// believing it was ready: "Ideally we need a 'Close Scene' button at the bottom
// of each scene in the scene runner, like we have at the top so that when you
// scroll all the way to the bottom there is a button waiting there for me to
// press to move things along."
//
// The contract worth holding is narrow and specific: there are now TWO close
// buttons and they must stay the SAME button. Closing a scene is the single
// highest-value action in the runner -- it records the beats, fires the close
// dialogue, and (when the closure advances) triggers the cut to the world map
// via advanceAfterClose -> needsTravel -> runTravelSequence. A second copy that
// drifted onto its own data-action would be a second, silently different code
// path for the most consequential control on the panel.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const css = readFileSync(path.join(repoRoot, "module/blank-inheritance/styles/bi-components.css"), "utf8");
const lang = JSON.parse(readFileSync(path.join(repoRoot, "module/blank-inheritance/lang/en.json"), "utf8"));

test("its styles exist, so it is not an unstyled element CSS silently ignores", () => {
  for (const cls of ["bi-runner__footer-close", "bi-runner__footer-close-btn", "bi-runner__footer-close-hint"]) {
    assert.ok(css.includes(`.${cls}`), `${cls} is used by the template but no stylesheet defines it`);
  }
});

