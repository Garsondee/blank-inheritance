// The Timeline's Reports tab (D119): a report's Markdown is drawn as headings, lists, to-do boxes and her words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sectionHtml } from "../../tools/timeline/page/reports.js";
import { PAGE_FILES } from "../../tools/timeline/server.mjs";

test("a report section draws its headings, lists, boxes and quotes", () => {
  const html = sectionHtml(["### episode-c1e1--the-road-in · The Road In", "", "They **kept** the letter.", "", "- [ ] prepare Vetch's grudge", "- [x] fix the tram map", "", "> I loved it.", "> Truly."].join("\n"));
  assert.match(html, /<h4>episode-c1e1--the-road-in · The Road In<\/h4>/);
  assert.match(html, /<p>They <b>kept<\/b> the letter.<\/p>/);
  assert.match(html, /class="todo"><span class="box">☐<\/span> prepare Vetch's grudge/);
  assert.match(html, /class="todo done"/);
  assert.match(html, /<blockquote><p>I loved it.<\/p><p>Truly.<\/p><\/blockquote>/);
  assert.equal(sectionHtml(""), "");
});

test("the page ships the Reports tab's file", () => assert.ok(PAGE_FILES.includes("reports.js")));
