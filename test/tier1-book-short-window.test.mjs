// The GM Book has one scroll (C158, Ingram 28 November 2026: "the UI is split into two vertical scrolling sections which is
// incredibly dumb and hard to use"). Until then bi-305's short-window rule (31 October) capped the header and scrolled it inside
// itself, and every drawer was a second scroll laid over the page, placed at the top of the scrolled page rather than of the
// screen, so on a scrolled page a pressed drawer opened out of sight ("they toggle but nothing happens"). Now:
//   - the whole page is the one scroll, the tabs stay pinned at its top and the footer at its foot, so a short window still
//     shows the page (bi-305's own complaint);
//   - the drawers open in a window of their own beside the Book (her "'Trackers' 'Record' and things like that could
//     potentially be opened into a new dialogue window").
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const css = fs.readFileSync(path.join(ROOT, "module/blank-inheritance/styles/bi-book.css"), "utf8").replace(/\r\n/g, "\n");
const hbs = fs.readFileSync(path.join(ROOT, "module/blank-inheritance/templates/book/book.hbs"), "utf8").replace(/\r\n/g, "\n");
const js = fs.readFileSync(path.join(ROOT, "module/blank-inheritance/scripts/foundry/book.mjs"), "utf8");

/** Every rule for a selector, joined. */
const rules = (selector) => [...css.matchAll(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`, "g"))].map((m) => m[1]).join(";");

test("the page is one scroll: the Book scrolls, the body and the header never scroll by themselves", () => {
  assert.match(rules("#bi-book .bi-book"), /overflow-y: auto/, "the Book is the scroll");
  assert.doesNotMatch(rules("#bi-book .bi-book__body"), /overflow/, "the body does not scroll by itself");
  assert.doesNotMatch(rules("#bi-book .bi-book__head"), /overflow|max-height/, "nor the header");
  assert.ok(!css.includes("@media (max-height: 860px)"), "bi-305's capped, scrolling header is gone");
  assert.match(js, /scrollable: \[".bi-book", ".bi-book__window"\]/, "Foundry keeps the one scroll's place across a render");
});

test("the tabs stay pinned at the top of the one scroll, and the footer at its foot", () => {
  assert.match(rules("#bi-book .bi-book__tabs"), /position: sticky;[^;]*;?\s*top: 0/);
  assert.match(rules("#bi-book .bi-book__foot"), /position: sticky;[^;]*;?\s*bottom: 0/);
  const header = hbs.slice(hbs.indexOf('<header class="bi-book__head">'), hbs.indexOf("</header>", hbs.indexOf('<header class="bi-book__head">')));
  assert.ok(!header.includes("bi-book__tabs"), "the tabs stand outside the header, so the header can scroll away under them");
});

test("the drawers open in a window beside the Book, never laid over the page, so each is seen when pressed", () => {
  const article = hbs.slice(hbs.indexOf('<article class="bi-book"'), hbs.indexOf("</article>"));
  assert.ok(!article.includes("bi-book__drawer"), "no drawer inside the page");
  const win = hbs.slice(hbs.indexOf('<div class="bi-book__window"'), hbs.indexOf('<div class="bi-book__grip"'));
  for (const d of ["notes", "stage", "people", "trackers", "episode", "record"]) {
    assert.ok(d === "notes" ? win.includes("{{#if notes}}") : win.includes(`(eq drawer "${d}")`), `the ${d} drawer is in the window`);
  }
  assert.doesNotMatch(rules("#bi-book .bi-book__drawer"), /position: absolute|inset/, "a drawer is no longer an overlay");
  assert.match(rules("#bi-book .bi-book__window"), /position: absolute/);
});

test("the Book's labels carry no shadow: Foundry's own \"dl dt\" shadow doubled them into a blur (C158, found in the rig)", () => {
  assert.match(css, /#bi-book :is\(p, dt, dd, li, h1, h2, h3, h4, label, summary, strong, em\) \{[^}]*text-shadow: none;/);
});

test("nothing inside the window beside the Book scrolls by itself: the portraits and backdrops grow the window instead", () => {
  assert.doesNotMatch(rules("#bi-book .bi-improv__thumbs"), /overflow|max-height/);
});
