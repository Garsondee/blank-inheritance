// Tier 3 — the field-kit restyle of Foundry and sf2e (Ingram, 2026-11-26: "a completely new colour scheme made from
// military olives and tan", Foundry's panels like the deck's "white and black panelling").
// design/visual-identity.md section 2b. The contract half needs the local source trees and skips loudly without them.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const stylesRoot = path.join(repoRoot, "module", "blank-inheritance", "styles");
const TOKENS = path.join(stylesRoot, "bi-tokens.css");
const BRIDGE = path.join(stylesRoot, "bi-foundry-bridge.css");
const foundryCss = path.join(repoRoot, "foundryvtt", "Foundry Virtual Tabletop", "resources", "app", "public", "css", "foundry2.css");
const sf2eCss = path.join(repoRoot, "gamesystems", "sf2e", "styles", "sf2e.css");

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const read = (p) => stripComments(readFileSync(p, "utf8"));

/** Every plain rule as { selectors: string[], body: string } (at-rule wrappers are looked through). */
function rules(css) {
  const out = [];
  for (const m of css.matchAll(/([^{}@;]+)\{([^{}]*)\}/g)) {
    out.push({ selectors: m[1].split(",").map((s) => s.trim()).filter(Boolean), body: m[2] });
  }
  return out;
}
const declares = (body, name) => new RegExp(`(^|[;\\s])${name.replace(/[-]/g, "\\-")}\\s*:`).test(body);

/** The hex value of a --bi- token in bi-tokens.css. */
function token(name) {
  const m = read(TOKENS).match(new RegExp(`${name}\\s*:\\s*(#[0-9a-fA-F]{6})\\b`));
  assert.ok(m, `bi-tokens.css does not declare ${name} as a #rrggbb colour`);
  return m[1];
}
function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test("the field-kit palette is declared in the tokens", () => {
  for (const name of [
    "--bi-mil-black-lo", "--bi-mil-black", "--bi-mil-black-hi", "--bi-mil-hair",
    "--bi-mil-od-900", "--bi-mil-od-800", "--bi-mil-od-700", "--bi-mil-od-600", "--bi-mil-od-500", "--bi-mil-od-400",
    "--bi-mil-plate-hi", "--bi-mil-plate", "--bi-mil-plate-lo",
    "--bi-mil-tan-100", "--bi-mil-tan-200", "--bi-mil-tan-300", "--bi-mil-tan-500", "--bi-mil-tan-700",
    "--bi-mil-ink", "--bi-mil-ink-soft", "--bi-mil-stamp", "--bi-mil-alarm"
  ]) token(name);
});

test("every text-on-surface pair of the palette is readable (WCAG AA, 4.5:1)", () => {
  // The pairs the bridge actually sets: legend, label and hint on the black face; ink on the white plate and its
  // shaded foot; tan on the olive keys, folders and tab strip; the header icons on the plate.
  const pairs = [
    ["--bi-mil-tan-100", "--bi-mil-black"], ["--bi-mil-tan-300", "--bi-mil-black"], ["--bi-mil-tan-500", "--bi-mil-black"],
    ["--bi-mil-ink", "--bi-mil-plate"], ["--bi-mil-ink", "--bi-mil-plate-lo"], ["--bi-mil-ink-soft", "--bi-mil-plate"],
    ["--bi-mil-tan-100", "--bi-mil-od-600"], ["--bi-mil-tan-100", "--bi-mil-od-700"], ["--bi-mil-tan-200", "--bi-mil-od-800"]
  ];
  const weak = pairs
    .map(([fg, bg]) => [fg, bg, contrast(token(fg), token(bg))])
    .filter(([, , ratio]) => ratio < 4.5)
    .map(([fg, bg, ratio]) => `${fg} on ${bg}: ${ratio.toFixed(2)}`);
  assert.deepEqual(weak, [], `pairs under 4.5:1:\n  ${weak.join("\n  ")}`);
});

test("the bridge remaps Foundry's ramps and sf2e's palette to the field kit", () => {
  const bridge = read(BRIDGE);
  for (const [name, value] of [
    ["--color-cool-5", "--bi-mil-black"], ["--color-cool-4", "--bi-mil-od-700"], ["--color-light-2", "--bi-mil-tan-100"],
    ["--color-pf-primary", "--bi-mil-od-600"], ["--color-pf-alternate", "--bi-mil-tan-700"], ["--bg", "--bi-mil-plate"]
  ]) {
    assert.match(bridge, new RegExp(`${name}\\s*:\\s*var\\(${value}\\)`), `${name} should be var(${value})`);
  }
  assert.doesNotMatch(bridge, /var\(--bi-steel-|var\(--bi-brass/, "the old steel-and-brass remap is gone from the bridge");
});

test("each upstream variable is remapped on every scope upstream declares it on", (t) => {
  // FOUND 2026-11-26: sf2e declares its palette on `body, .app, .themed.theme-light`, and Foundry re-declares its
  // theme variables on every `.themed` window. The old bridge set its sf2e remap on <body> only, so inside every sheet
  // sf2e's own value won (measured: --primary #252c29 on <body>, sf2e's #1d3c53 inside the character sheet).
  // A value set on a parent loses to one the element declares itself, so the remap must reach the same scopes.
  if (!existsSync(foundryCss) || !existsSync(sf2eCss)) {
    t.skip("Foundry/sf2e source trees absent (gitignored): cannot read where upstream declares its variables.");
    return;
  }
  const upstream = [...rules(readFileSync(foundryCss, "utf8")), ...rules(readFileSync(sf2eCss, "utf8"))];
  const ours = rules(read(BRIDGE));
  const scopes = [
    { name: ".app", up: (s) => /(^|\s)\.app(\.|\s|$)/.test(s) && !/\s/.test(s.trim()), mine: (s) => /body\.bi-theme \.app$/.test(s) },
    { name: ".themed", up: (s) => /^\.themed\.theme-(light|dark)$/.test(s), mine: (s) => /body\.bi-theme \.themed$/.test(s) }
  ];
  // The palette-wide remap: what the bridge declares on <body> itself. A value set on purpose inside one element (a
  // chat card's inks, 2026-11-28) is local by design and not a remap.
  const remapped = new Set(ours.filter((r) => r.selectors.includes("body.bi-theme"))
    .flatMap((r) => [...r.body.matchAll(/(--(?!bi-)[\w-]+)\s*:/g)].map((m) => m[1])));
  const missing = [];
  for (const name of remapped) {
    for (const scope of scopes) {
      const upstreamThere = upstream.some((r) => declares(r.body, name) && r.selectors.some(scope.up));
      if (!upstreamThere) continue;
      const oursThere = ours.some((r) => declares(r.body, name) && r.selectors.some(scope.mine));
      if (!oursThere) missing.push(`${name} (upstream declares it on ${scope.name})`);
    }
  }
  assert.deepEqual(missing, [], `remapped on <body> only, so a window's own declaration wins:\n  ${missing.join("\n  ")}`);
});

test("windows wear the field kit: olive case, white plate header, black face", () => {
  const bridge = read(BRIDGE);
  const header = bridge.match(/body\.bi-theme \.application > \.window-header[^{]*\{([^}]*)\}/);
  assert.ok(header, "the bridge styles the ApplicationV2 window header");
  assert.match(header[1], /--bi-mil-plate/, "the window header is the white plate");
  assert.match(header[1], /color:\s*var\(--bi-mil-ink\)/, "its title is stencilled in ink");
  assert.match(bridge, /\.window-content[^{]*\{[^}]*--bi-mil-black/s, "a dark window's face is the black panel");
  assert.match(bridge, /#sidebar-tabs[^{]*\{[^}]*--bi-mil-od-/s, "the sidebar's tab strip is olive drab");
});
