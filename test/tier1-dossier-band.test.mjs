// The Directorate band over sf2e's character sheet (Ingram, 2026-11-26: reskin the sheets, "expanding them a little
// to allow for new Directorate flavoured text and kanji"). Tier 1 for the pure builder; tier 3 for sf2e's sheet, which
// skips loudly without the local sf2e tree.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DOSSIER_WORDS, SHEET_DEFAULT, SHEET_WITH_BAND, dossierBandHtml, fileNumber, sheetSizeWithBand
} from "../module/blank-inheritance/scripts/core/dossier-band.mjs";
import { NOT_A_SHEET, SHEET_HOOK, addDossierBand } from "../module/blank-inheritance/scripts/foundry/dossier-band.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const sf2e = path.join(repoRoot, "gamesystems", "sf2e");

test("the band carries the stamp, the Directorate's name, the crew record and a file number", () => {
  const html = dossierBandHtml({ actorId: "rS2CgPnobTuVyBWP" });
  assert.match(html, /^<header class="bi-dossier-band" style="display: none" aria-hidden="true">/);
  assert.ok(html.includes("部外秘") && html.includes("搭乗員記録"));
  assert.ok(html.includes("搭乗員記録 · crew record"), "the English says what the kanji say: a crew record");
  assert.ok(!html.includes("personnel"), "not a personnel record, which would be 人事記録");
  assert.ok(html.includes("The Directorate · Section Nine"));
  assert.ok(html.includes("File RS2CGP"));
  assert.doesNotMatch(html, /<input|<button|<select|<textarea|<a /, "the band holds nothing that acts or submits");
});

test("the file number is the id's first six characters, and says nothing else", () => {
  assert.equal(fileNumber("rS2CgPnobTuVyBWP"), "RS2CGP");
  assert.equal(fileNumber(""), "------");
  assert.equal(fileNumber(null), "------");
  assert.equal(fileNumber("<b>x</b>"), "BXB");
});

test("words are escaped, so a change of wording can never inject markup", () => {
  const html = dossierBandHtml({ actorId: "abc", words: { ...DOSSIER_WORDS, title: "<script>x</script>" } });
  assert.ok(html.includes("&lt;script&gt;") && !html.includes("<script>"));
});

test("only a sheet still at sf2e's default size grows to make room", () => {
  assert.deepEqual(sheetSizeWithBand(SHEET_DEFAULT), SHEET_WITH_BAND);
  assert.equal(sheetSizeWithBand({ width: 900, height: 750 }), null, "a sheet someone resized is left alone");
  assert.equal(sheetSizeWithBand({}), null);
});

test("every Japanese character on the band is in the bundled UI font subset", () => {
  const kanji = JSON.parse(readFileSync(path.join(repoRoot, "tools", "font-pipeline", "fonts.json"), "utf8")).uiKanji;
  const used = [...Object.values(DOSSIER_WORDS).join("")].filter((c) => /[぀-ヿ一-鿿]/.test(c));
  assert.ok(used.length > 0);
  assert.deepEqual(used.filter((c) => !kanji.includes(c)), []);
});

test("the hook puts one band above the form, again on every render, and grows the sheet once", () => {
  // A stand-in for a classic sheet's window: .window-content holding sf2e's form.
  const calls = [];
  const content = {
    children: [],
    querySelector(sel) { return sel === ":scope > .bi-dossier-band" ? this.children.find((c) => c.band) ?? null : null; },
    insertAdjacentHTML(where, html) {
      assert.equal(where, "afterbegin");
      const node = { band: true, html, remove: () => { this.children = this.children.filter((c) => c !== node); } };
      this.children.unshift(node);
    }
  };
  const root = { querySelector: (sel) => (sel === ":scope > .window-content" ? content : null) };
  const app = { element: [root], actor: { id: "rS2CgPnobTuVyBWP" }, position: { ...SHEET_DEFAULT }, setPosition: (p) => { calls.push(p); app.position = { ...app.position, ...p }; } };
  assert.equal(addDossierBand(app), true);
  assert.equal(addDossierBand(app), true);
  assert.equal(content.children.filter((c) => c.band).length, 1, "re-rendering never stacks a second band");
  assert.deepEqual(calls, [SHEET_WITH_BAND], "the sheet grows once, then is left at whatever size it has");
  assert.equal(addDossierBand({ element: [{ querySelector: () => null }] }), false, "no window content, no band, no throw");
});

test("sf2e's attack popout is left as it is: no band, no resize (regression, 2026-11-30)", (t) => {
  // A strike macro (an F key on the deck's display, or the hotbar) opens it; with the band its "auto" height was fixed
  // and the strike's attack and damage buttons were cut off below the band.
  const touched = [];
  const content = { querySelector: () => null, insertAdjacentHTML: () => touched.push("band") };
  const popout = {
    options: { classes: ["sf2e", "sheet", "actor", "character", "attack-popout"] },
    element: [{ querySelector: (sel) => (sel === ":scope > .window-content" ? content : null) }],
    actor: { id: "rS2CgPnobTuVyBWP" },
    position: { width: 520, height: "auto" },
    setPosition: () => touched.push("resize")
  };
  assert.equal(addDossierBand(popout), false);
  assert.deepEqual(touched, []);
  if (!existsSync(path.join(sf2e, "sf2e.mjs"))) {
    t.skip("gamesystems/sf2e/ absent (gitignored): cannot check the popout's class in sf2e.");
    return;
  }
  const bundle = readFileSync(path.join(sf2e, "sf2e.mjs"), "utf8");
  assert.match(bundle, /AttackPopout = class extends CharacterSheetPF2e/, "why the sheet's hook fires for it");
  for (const cls of NOT_A_SHEET) assert.ok(bundle.includes(`classes: [...e.classes, \`${cls}\`]`), `sf2e still marks it "${cls}"`);
});

test("sf2e still draws characters with CharacterSheetPF2e, whose form the band sits above", (t) => {
  if (!existsSync(path.join(sf2e, "sf2e.mjs"))) {
    t.skip("gamesystems/sf2e/ absent (gitignored): cannot check sf2e's character sheet class.");
    return;
  }
  assert.equal(SHEET_HOOK, "renderCharacterSheetPF2e");
  const bundle = readFileSync(path.join(sf2e, "sf2e.mjs"), "utf8");
  assert.match(bundle, /CharacterSheetPF2e = class extends CreatureSheetPF2e/, "the class the hook is named for");
  assert.match(bundle, /ActorSheetPF2e = class extends foundry\.appv1\.sheets\.ActorSheet/, "a classic (V1) sheet, which re-renders its content");
  assert.match(bundle, /e\.width = 750, e\.height = 750/, "sf2e's default size, which the band grows from");
  const template = readFileSync(path.join(sf2e, "templates", "actors", "character", "sheet.hbs"), "utf8");
  assert.match(template, /^<form class="\{\{cssClass\}\} crb-style/, "the form the bridge styles, as the sheet's root");
});

test("the bridge shows the band only with the theme on, inert, and replaces sf2e's painted pictures", () => {
  const bridge = readFileSync(path.join(repoRoot, "module", "blank-inheritance", "styles", "bi-foundry-bridge.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  const band = bridge.match(/body\.bi-theme \.app\.sheet\.actor\.character > \.window-content > \.bi-dossier-band\s*\{([^}]*)\}/);
  assert.ok(band, "the theme shows the band (the markup carries an inline display: none, so theme off means no band)");
  assert.match(band[1], /display:\s*grid\s*!important/, "only an important declaration outranks the band's inline style");
  assert.match(band[1], /pointer-events:\s*none/, "the band never takes a click meant for the sheet");
  assert.match(bridge, /aside \.logo\s*\{[^}]*background:\s*none/, "sf2e's Starfinder logo is replaced");
  assert.match(bridge, /\.app\.sheet\.actor\.character form\.crb-style > aside\s*\{[^}]*--bi-mil-od-/, "the blue sidebar is olive");
  const kanji = JSON.parse(readFileSync(path.join(repoRoot, "tools", "font-pipeline", "fonts.json"), "utf8")).uiKanji;
  const sheetText = [...bridge.matchAll(/\.app\.sheet\.actor\.character[^{]*\{[^}]*content:\s*"([^"]*)"/g)].map((m) => m[1]).join("");
  const japanese = [...sheetText].filter((c) => /[぀-ヿ一-鿿]/.test(c));
  assert.ok(japanese.length > 0, "the sidebar carries 空白相続");
  assert.deepEqual(japanese.filter((c) => !kanji.includes(c)), []);
});
