// The story's names drawn as links on the page (tools/timeline/page/links.js, design/linked-story.md). The page file imports
// its shared core as "./core/…", which the server maps onto the module's core; here the same file is loaded with that one
// import pointed at the real module, so what is tested is the page's own code.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { ROOT } from "../../tools/story/lib.mjs";

let L;
before(async () => {
  const core = pathToFileURL(path.join(ROOT, "module/blank-inheritance/scripts/core/story-links.mjs")).href;
  const src = fs.readFileSync(path.join(ROOT, "tools/timeline/page/links.js"), "utf8").replace('"./core/story-links.mjs"', JSON.stringify(core));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "page-links-"));
  const file = path.join(dir, "links.mjs");
  fs.writeFileSync(file, src);
  L = await import(pathToFileURL(file).href);
});

const SNAP = {
  entities: [
    { id: "kiri", title: "Kiri", kind: "person", names: [], dropNames: [] },
    { id: "manako", title: "Manako", kind: "person", names: [], dropNames: [] },
    { id: "hall", title: 'The "Long" Hall', kind: "place", names: [], dropNames: [] },
  ],
};

test("a name in words becomes a link to its entity, with the kind in its class and what it is in its title", () => {
  const html = L.linkedHtml(SNAP, "Kiri loves Manako.");
  assert.equal(html, '<a class="nm k-person" data-go="entity:kiri" title="Kiri · person">Kiri</a> loves <a class="nm k-person" data-go="entity:manako" title="Manako · person">Manako</a>.');
});

test("words are escaped, names included, so nothing in canon can write markup into the page", () => {
  const html = L.linkedHtml(SNAP, 'Kiri says <script>alert("x")</script> & leaves the "Long" Hall.');
  assert.ok(!html.includes("<script"), html);
  assert.match(html, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt; &amp; leaves/);
  assert.match(html, /title="The &quot;Long&quot; Hall · place"/, "an entity's title is escaped in its attribute");
});

test("inside another link a name is a span, never a second anchor", () => {
  const html = L.linkedHtml(SNAP, "Kiri and Manako", { as: "span" });
  assert.ok(!html.includes("<a "));
  assert.equal((html.match(/<span class="nm k-person" data-nm="/g) || []).length, 2);
});

test("the thing the words belong to is not linked to itself", () => {
  assert.equal(L.linkedHtml(SNAP, "Kiri loves Manako.", { exclude: "kiri" }), 'Kiri loves <a class="nm k-person" data-go="entity:manako" title="Manako · person">Manako</a>.');
});

test("a snapshot with no entities, or none at all, draws plain escaped words", () => {
  assert.equal(L.linkedHtml({ entities: [] }, "a < b"), "a &lt; b");
  assert.equal(L.linkedHtml(null, "a < b"), "a &lt; b");
  assert.equal(L.linkedHtml(SNAP, undefined), "");
});

test("the name index is built once per snapshot", () => {
  assert.strictEqual(L.nameIndexOf(SNAP), L.nameIndexOf(SNAP));
  assert.notStrictEqual(L.nameIndexOf(SNAP), L.nameIndexOf({ entities: [] }));
  assert.equal(L.nameIndexOf(null), null);
});

test("name links inside a link open their entity and do not also fire the link around them", () => {
  const opened = [];
  const handlers = [];
  const node = { dataset: { nm: "kiri" }, addEventListener: (ev, fn) => handlers.push([ev, fn]) };
  L.wireNames({ querySelectorAll: () => [node] }, (t) => opened.push(t));
  assert.equal(handlers.length, 1);
  let stopped = 0, prevented = 0;
  handlers[0][1]({ preventDefault: () => prevented++, stopPropagation: () => stopped++ });
  assert.deepEqual(opened, ["entity:kiri"]);
  assert.deepEqual([prevented, stopped], [1, 1]);
});

test("the page's new views only import what the page and its copy carry", () => {
  const server = fs.readFileSync(path.join(ROOT, "tools/timeline/server.mjs"), "utf8");
  for (const f of ["web.js", "links.js"]) assert.ok(server.includes(`"${f}"`), `${f} is served and copied`);
  for (const f of ["story-links.mjs", "timeline-brief.mjs", "timeline-together.mjs"]) assert.ok(server.includes(`"${f}"`), `${f} is served and copied`);
  const web = fs.readFileSync(path.join(ROOT, "tools/timeline/page/web.js"), "utf8");
  for (const m of web.matchAll(/from "(\.[^"]+)"/g)) assert.ok(/^\.\/(core\/[a-z-]+\.mjs|links\.js)$/.test(m[1]), `${m[1]} is something the copy carries`);
});
