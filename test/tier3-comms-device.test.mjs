// Tier 3 — the comms device, phase 3a of the deck's 1980s build (Ingram, 30 Nov 2026, round two of the LCD design,
// design/ui/lcd-gallery/round-2.html: comms as "a physical module on top of the UI which can be opened up"; "Remove
// the games"; Radio "Into SETUP"). Closed, a pager over the deck's top right, where the hotbar's right half was;
// opened, the device lifts into the middle of the space above the deck (her rule of 2026-09-23) with its lid up.
//
// What this holds: the pager is a constant part of the deck and opens the device; the device's lid is a liquid-crystal
// screen on the deck's crystal tokens (so PHOSPHOR turns it green), its base the app keys and CLOSE; the apps are SETUP,
// NET (greyed, never a dead key) and the GM's LOG, the games gone everywhere; the floating phone button and the deck's
// Comms pills are gone, as the pager does their work.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const moduleRoot = path.join(here, "..", "module", "blank-inheritance");
const read = (...parts) => readFileSync(path.join(moduleRoot, ...parts), "utf8");
const css = read("styles", "bi-components.css");
const bar = read("scripts", "foundry", "command-bar.mjs");
const phone = read("scripts", "foundry", "phone.mjs");
const pager = read("templates", "console", "deck", "deck-comms.hbs");
const device = read("templates", "console", "phone.hbs");
const rule = (selector) => {
  const at = css.indexOf(`\n${selector} {`);
  assert.ok(at >= 0, `no "${selector}" rule`);
  return css.slice(at, css.indexOf("}", at) + 1);
};

test("the pager is one of the deck's constant parts, over its top left beside the orb's crown (round four), and opens the device", () => {
  assert.match(bar, /comms: \{ template: `\$\{TEMPLATE_ROOT\}\/deck\/deck-comms\.hbs`, templates: PARTIAL_PATHS \}/);
  assert.match(bar, /layout\.comms = deckCommsFor\(\{ seat \}\);/);
  assert.match(pager, /<button type="button" class="bi-pager__pusher" data-action="openComms"/, "OPEN, the pusher on its right side");
  assert.match(pager, /<button type="button" class="bi-pager__ticker" data-action="openComms"/, "the ticker itself opens it too");
  assert.match(pager, /\{\{biSeg comms\.line1 "fourteen"\}\}[\s\S]*\{\{biSeg comms\.line2 "fourteen"\}\}/);
  assert.match(pager, /\{\{biSeg comms\.count\}\}/);
  assert.match(pager, /class="bi-pager\{\{#if comms\.open\}\} is-out\{\{\/if\}\}/, "it lifts out while the device is open");
  const placed = rule(".bi-pager");
  assert.match(placed, /position: absolute;/);
  assert.match(placed, /left: 4px;/);
  // clear of the orb's crown: its right edge at 4 + width, the crown's edge at the pager's foot 413 (cx 564, cy 35, R 155)
  assert.ok(4 + Number(placed.match(/width: (\d+)px;/)[1]) <= 400, "the pager breathes beside the crown");
  assert.match(placed, /top: -104px;/, "over the deck's top edge, as the display stands over its left");
  assert.match(rule(".bi-pager.is-out"), /pointer-events: none;/);
  assert.match(phone, /foundry\.applications\.instances\.get\("bi-command-bar"\)\?\.render\(\{ parts: \["comms"\] \}\);/, "opening and closing redraw the pager");
});

test("the device opens with its lid up: a liquid-crystal screen on the deck's crystal tokens, a pusher on top, the base with the app keys", () => {
  assert.match(device, /<div class="bi-comms__lid">[\s\S]*<div class="bi-comms__screen">\s*<div class="bi-comms__main" data-app-mount><\/div>/);
  assert.match(device, /<div class="bi-comms__hinge" aria-hidden="true">/);
  // round three, her word of 30 Nov: "the open and close needs to be a button on top like the Casio styled buttons", and
  // a word that is not a button "is a fail": one pusher on the lid's top puts it down, as the pager's on its top opens it
  // on the lid, never inside its case: the case's cut-corner clip-path clipped the pusher away (found live, round three)
  assert.match(device, /<div class="bi-comms__lid">[\s\S]*?<button type="button" class="bi-comms__pusher" data-action="toggle" aria-label="\{\{localize 'BLANKINHERITANCE\.Phone\.Close'\}\}"[\s\S]*?<\/button>\s*<i class="bi-comms__screw is-tl" aria-hidden="true"><\/i><i class="bi-comms__screw is-tr" aria-hidden="true"><\/i>\s*<div class="bi-comms__lidcase">/, "the screws sit on the lid, outside the clipped case (round four)");
  assert.doesNotMatch(device, /bi-comms__close|Phone\.Close"\}\}<\/span>/, "no CLOSE word on the base");
  assert.doesNotMatch(pager, /OpenWord/, "no OPEN word on the pager's lip");
  assert.match(pager, /<button type="button" class="bi-pager__pusher" data-action="openComms"/);
  assert.match(css, /\.bi-comms__pusher,\s*\.bi-pager__pusher \{\s*appearance: none;\s*position: absolute;\s*top: -9px;\s*right: 46px;\s*width: 34px;\s*height: 11px;/, "the same pusher on both, on top, between the right hinge and the lamp");
  assert.match(css, /\.bi-pager\.is-out \{ opacity: 0; pointer-events: none; \}/, "the pager fades where it stands under the open device");
  assert.match(device, /data-action="switchApp" data-app-id="\{\{this\.id\}\}"/);
  assert.doesNotMatch(device, /bi-phone-btn/, "the floating phone button is gone: the pager on the deck opens the device");
  assert.match(rule(".bi-comms__screen"), /background: radial-gradient\(120% 140% at 30% 0%, var\(--bi-lcd-hi\), var\(--bi-lcd\) 55%, var\(--bi-lcd-lo\)\);/, "PHOSPHOR turns it green with the rest");
  assert.match(rule(".bi-comms__main"), /color: var\(--bi-lcd-ink\);/);
  assert.match(css, /\.bi-comms:not\(\.is-open\) \.bi-comms__lid \{ transform: perspective\(900px\) rotateX\(-64deg\); \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.bi-comms__lid \{ transition: none; \} \}/);
});

test("the apps: MSG first for everyone (phase 3b), then the GM's LOG, SETUP and NET; NET is greyed and says why, never a dead key", () => {
  assert.match(phone, /const GM_APPS = \[MSG_APP, SESSION_LOG_APP, SETUP_APP, NET_APP\];/);
  assert.match(phone, /const PLAYER_APPS = \[MSG_APP, SETUP_APP, NET_APP\];/);
  assert.match(phone, /const SETUP_APP = \{ id: "setup", labelKey: "BLANKINHERITANCE\.Phone\.Setup", faIcon: "fa-solid fa-sliders", render: renderRadio \};/, "Radio, into SETUP");
  assert.match(phone, /if \(app\?\.soon\) \{\n\s*ui\.notifications\?\.info\(game\.i18n\.localize\("BLANKINHERITANCE\.Phone\.NetSoon"\)\);\n\s*return;/);
  assert.match(device, /\{\{#if this\.soon\}\} aria-disabled="true" data-tooltip="\{\{localize this\.soonKey\}\}"\{\{\/if\}\}/);
  assert.doesNotMatch(device, /\sdisabled[\s>]/, "a disabled button takes no hand, so its reason could never show");
  const lang = JSON.parse(read("lang", "en.json")).BLANKINHERITANCE.Phone;
  for (const key of ["Setup", "Net", "NetSoon", "Open", "Close", "CountTip", "CountTipGm", "NoMessages"]) assert.ok(lang[key], `the string Phone.${key}`);
  // round three (her word, 30 Nov): no word beside the pager's count, and never "queue"; OUT gone from SETUP
  for (const gone of ["Queue", "New", "Out"]) assert.equal(lang[gone], undefined, `Phone.${gone} is still in the language file`);
  assert.doesNotMatch(pager, /bi-pager__lbl/);
  assert.match(pager, /<span class="bi-pager__count" role="img" aria-label="\{\{comms\.count\}\} \{\{comms\.countTip\}\}" data-tooltip="\{\{comms\.countTip\}\}">/);
  assert.match(rule(".bi-pager__count"), /width: 51px;/, "a small square, its two digits centred");
});

test("the games are gone, everywhere (Ingram, 2026-11-30: \"Remove the games\")", () => {
  assert.doesNotMatch(phone, /renderSnake|renderPet|renderFortune|SNAKE_APP|PET_APP|FORTUNE_APP|petState|registerPetSettings/);
  assert.doesNotMatch(phone.replace(/^\/\*\*[\s\S]*?\*\//, ""), /Snake|Fortune/, "nothing past the header's record still speaks of them");
  assert.doesNotMatch(read("scripts", "blank-inheritance.mjs"), /registerPetSettings/);
  assert.doesNotMatch(css, /\.bi-(snake|pet|fortune)\b/);
  const lang = JSON.parse(read("lang", "en.json")).BLANKINHERITANCE.Phone;
  for (const key of ["Snake", "Pet", "Fortune"]) assert.equal(lang[key], undefined, `Phone.${key} is still in the language file`);
});

test("the deck's Comms pills are gone on both seats: the pager does their work", () => {
  for (const file of ["deck-ident.hbs", "deck-director.hbs"]) {
    assert.doesNotMatch(read("templates", "console", "deck", file), /data-action="openComms"/, `${file} still has a Comms pill`);
  }
});
