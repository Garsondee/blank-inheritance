// Tier 3 — the pause overlay, restyled (Ingram, 2026-11-26: "We should completely restyle the pause overlay").
// Pure CSS on Foundry's own `<figure id="pause">` (img + figcaption, templates in foundry2.css's #pause rules):
// a black band between olive hazard stripes, a white plate stencilled 作戦中断 ("operation suspended"), the caption in
// stencil with a tracked hold line, and one orange hold lamp. design/visual-identity.md section 2b.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const BRIDGE = path.join(repoRoot, "module", "blank-inheritance", "styles", "bi-foundry-bridge.css");
const FONTS = path.join(repoRoot, "tools", "font-pipeline", "fonts.json");
const foundryCss = path.join(repoRoot, "foundryvtt", "Foundry Virtual Tabletop", "resources", "app", "public", "css", "foundry2.css");

const bridge = readFileSync(BRIDGE, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const pauseRules = [...bridge.matchAll(/([^{}]*#pause[^{}]*)\{([^}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));

test("the bridge restyles Foundry's pause figure, every rule behind the kill switch", () => {
  assert.ok(pauseRules.length >= 5, "the pause band, its lamp, its plate, its caption and its hold line");
  const ungated = pauseRules.filter((r) => r.sel.split(",").some((s) => !s.includes("body.bi-theme")));
  assert.deepEqual(ungated.map((r) => r.sel), []);
  const img = pauseRules.find((r) => /#pause img\s*$/.test(r.sel));
  assert.ok(img && /display:\s*none/.test(img.body), "Foundry's spinning wheel is hidden");
  const band = pauseRules.find((r) => /#pause\s*$/.test(r.sel));
  assert.ok(band && /repeating-linear-gradient/.test(band.body) && /--bi-mil-/.test(band.body), "a band with hazard stripes in the field kit");
  assert.ok(/animation:\s*none/.test(band.body), "Foundry's pulse is stopped: the band holds still");
});

test("the pause's Japanese is in the bundled UI font subset", () => {
  const kanji = JSON.parse(readFileSync(FONTS, "utf8")).uiKanji;
  const used = pauseRules.flatMap((r) => [...r.body.matchAll(/content:\s*"([^"]*)"/g)].map((m) => m[1])).join("");
  const japanese = [...used].filter((c) => /[぀-ヿ一-鿿]/.test(c));
  assert.ok(japanese.length > 0, "the plate carries 作戦中断");
  const missing = japanese.filter((c) => !kanji.includes(c));
  assert.deepEqual(missing, [], "a character outside the subset renders in a fallback face; add it to uiKanji and rebuild the fonts");
});

test("the hold lamp stops blinking for anyone who asked for less motion", () => {
  assert.match(bridge, /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*#pause::after\s*\{\s*animation:\s*none/);
});

test("Foundry still draws the pause as #pause with an img and a figcaption", (t) => {
  if (!existsSync(foundryCss)) {
    t.skip("foundryvtt/ absent (gitignored): cannot check Foundry's own #pause rules.");
    return;
  }
  const css = readFileSync(foundryCss, "utf8");
  for (const sel of ["#pause {", "#pause.paused {", "#pause img {", "#pause figcaption {"]) {
    assert.ok(css.includes(sel), `foundry2.css no longer styles ${sel.slice(0, -2)}; re-read the pause markup`);
  }
});
