// The GM Book's Foundry half (foundry/book.mjs and its template) keeps the review's rules in its source
// (attic/reviews/ui-ux-review-2026-10-25.md, design/gm-book.md §3-§4). Foundry is needed to run the window, so these read
// the code, the way the repo's other tier-3 contract tests do; the behaviour itself was checked live in the rig.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "module", "blank-inheritance");
const src = readFileSync(path.join(ROOT, "scripts", "foundry", "book.mjs"), "utf8");
const hbs = readFileSync(path.join(ROOT, "templates", "book", "book.hbs"), "utf8");
const story = readFileSync(path.join(ROOT, "scripts", "foundry", "story-so-far.mjs"), "utf8");
const method = (name) => src.match(new RegExp(`static async #${name}\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}`))?.[0] ?? src.match(new RegExp(`static #${name}\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}`))?.[0] ?? "";

test("the Book is never mounted on a player's client", () => {
  assert.match(src, /export function mountBook\(\) \{\s*if \(!game\.user\?\.isGM\) return null;/);
});

test("reading is not cueing: opening a scene never moves the table (review M3)", () => {
  const open = method("onOpenScene");
  assert.ok(open, "#onOpenScene is missing");
  assert.doesNotMatch(open, /goLiveTo|cueScene|activate\(/);
  // Closing has two keys (C158, Ingram 28 November 2026: "Two buttons then, one previews the next scene and the other one
  // activates it. Simple."). The preview opens the next page for reading and never moves the table, as M3 asks; only the
  // activate key, data-then="live", goes live there.
  const close = method("onCloseScene");
  assert.match(close, /const then = target\?\.dataset\?\.then === "live" \? "live" : "read";/, "a close is a preview unless it says live");
  assert.match(close, /if \(then === "live" && !queued && closeTakesTheTable\(next\)\)[\s\S]*await goLiveTo\(next\)/, "only the activate key moves the table");
  assert.equal((close.match(/goLiveTo|cueScene/g) ?? []).length, 1, "and nowhere else in closing");
});

test("the two closing keys are both on the page, and each arms on the first press (C158; review G7, PAT-4)", () => {
  assert.match(hbs, /data-action="closeScene" data-then="read"/, "Close, and read the next page");
  assert.match(hbs, /\{\{#if closeNext\.canGo\}\}[\s\S]*data-action="closeScene" data-then="live"/, "Activate: the next page, where it has a scene");
  assert.match(method("onCloseScene"), /if \(!this\.#arm\(`close:\$\{then\}`\)\) return;/);
});

test("every one-way action arms on the first press and acts on the second, and no modal is ever opened (review G7, PAT-4)", () => {
  for (const [name, key] of [["onGoLive", '"goLive"'], ["onGive", "`lever:${lever.id}`"], ["onFight", "`lever:${lever.id}`"], ["onCloseScene", "`close:${then}`"]]) {
    assert.ok(method(name).includes(`this.#arm(${key})`), `${name} does not arm first`);
  }
  assert.doesNotMatch(src, /DialogV2|Dialog\.confirm|\.prompt\(/, "the Book must not open a modal");
  assert.match(hbs, /bi-book__oneway[\s\S]*Press again/, "an armed button says what it is about to do");
});

test("a journey across the map cannot be started twice", () => {
  // A press while the table is moving is refused first; then Go live arms, and only the second press moves the table.
  // (2026-11-22, bd bi-5a4: the "nobody is going" check sits between the two, so the guard is two lines now.)
  const body = method("onGoLive");
  assert.match(body, /if \(this\.#moving\) return;/);
  assert.match(body, /if \(!this\.#arm\("goLive"\)\) return;/);
  assert.ok(body.indexOf("if (this.#moving) return;") < body.indexOf('if (!this.#arm("goLive")) return;'), "the moving guard comes first");
});

test("no invisible stored state: the two per-browser preferences, the width and the size of the words, are both on show (review G8, G9, PAT-5)", () => {
  // Ingram, 2026-11-21: "The Scene Runner needs a way to shrink it's width and it would be nice to include a + / - set of
  // buttons to change font size." The width is the Book's own edge, with a grip on it; the size is the number between A- and A+.
  const registered = [...src.matchAll(/game\.settings\.register\(MODULE_ID, (\w+), \{\s*scope: "(\w+)"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(registered, [["SETTING_STATE", "world"], ["SETTING_WIDTH", "client"], ["SETTING_TEXT", "client"]]);
  assert.match(hbs, /class="bi-book__grip" role="separator"/, "the width: a grip on the Book's edge, there to be seen");
  assert.match(hbs, /data-action="textSize" data-step="-1"[\s\S]*\{\{textSize\.label\}\}[\s\S]*data-action="textSize" data-step="1"/, "the size: A-, the size now, A+ on the header");
  assert.doesNotMatch(src, /localStorage/);
});

test("the stage's controls open from a Stage key at the top of the Book, in a drawer of its own (Ingram, 2026-11-21)", () => {
  // "when I said it should be attached to the scene runner I meant it should be a button inside that Scene Runner perhaps at
  // the top to open it"
  const at = hbs.indexOf('<span class="bi-book__tools">');
  const tools = hbs.slice(at, hbs.indexOf("</button>", at));
  assert.match(tools, /^<span class="bi-book__tools">\s*<button type="button" class="bi-book__tool bi-book__stagekey[^"]*" data-action="drawer" data-drawer="stage"/, "the first key on the Book's top row");
  assert.match(hbs, /\{\{#if \(eq drawer "stage"\)\}\}[\s\S]*?data-stage-dock[\s\S]*?\{\{\/if\}\}/, "its drawer holds the place the controls stand in");
  assert.match(src, /refreshStageControls/, "every time the Book is drawn, the controls go where it now says");
});

test("secrets are behind a deliberate press, never inline with read-aloud (review G12, PAT-6)", () => {
  assert.match(hbs, /<details class="bi-book__secrets">/);
  const open = hbs.slice(hbs.indexOf('{{#if (eq tab "open")}}'), hbs.indexOf('{{#if (eq tab "play")}}'));
  assert.doesNotMatch(open, /secrets/, "the Open (what is read aloud) never shows a secret");
});

test("check results are on the card, not only inside a modal (review M5)", () => {
  assert.match(hbs, /bi-lever__outcomes[\s\S]*data-action="markResult"/);
});

test("The Story So Far receives only read-aloud and told lines, which are written for players", () => {
  const calls = [...src.matchAll(/fileToStory\(\{[^}]*kind: "(\w+)"/g)].map((m) => m[1]);
  assert.ok(calls.length >= 2);
  assert.deepEqual([...new Set(calls)].sort(), ["read", "told"]);
  assert.match(story, /ownership: \{ default: OBSERVER \}/);
});

test("checks the Book did not open still reach whoever opened them; the Book's own kinds are its scenes and its haunts", () => {
  assert.match(src, /if \(kind !== "book"\) return before\.context \? before\.context\(session\) : null;/);
  assert.match(src, /if \(kind !== "book"\) return before\.record\?\.\(args\);/);
  assert.match(src, /kind === "book-haunt" \|\| kind === "book-rumour"/);
});

test("the action names avoid the ones ApplicationV2 keeps for itself", () => {
  const actions = src.match(/actions: \{([\s\S]*?)\n    \}/)?.[1] ?? "";
  for (const reserved of ["tab", "close", "minimize", "toggleControls"]) assert.doesNotMatch(actions, new RegExp(`\\b${reserved}:`), `"${reserved}" is ApplicationV2's own action`);
});

test("the Book's prose shows its italics: every prose field goes through biProse, which escapes first (QA's Q4, Intake Medicals)", async () => {
  const plain = [...hbs.matchAll(/(=")?\{\{(this|text|gets|ask|told|blurb|consequence|opens)\}\}/g)].filter((m) => !m[1]);
  assert.deepEqual(plain.map((m) => m[0]), [], "a prose field printed with {{…}} shows its asterisks raw");
  assert.match(src, /HB\?\.registerHelper\("biProse", \(text\) => new HB\.SafeString\(renderProse\(/);
  const { renderProse } = await import("../../module/blank-inheritance/scripts/core/emphasis.mjs");
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  assert.equal(renderProse("stamps each form. *Thump.* He is Mr. Seki", esc), "stamps each form. <em>Thump.</em> He is Mr. Seki");
  assert.equal(renderProse("The note: *That is mine, and I cannot talk about it.* His screen", esc), "The note: <em>That is mine, and I cannot talk about it.</em> His screen");
  assert.equal(renderProse("*<b>x</b>*", esc), "<em>&lt;b&gt;x&lt;/b&gt;</em>", "authored text can never add a tag");
  assert.ok(story.includes("paragraphs.map((p) => `<p>${renderProse(p, escape)}</p>`)"), "the Story So Far files the italics too");
});
