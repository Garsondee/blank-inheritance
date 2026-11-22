// Pointing (design/narrative-agent.md §4): Claude puts an item in front of Ingram on every open timeline page, the page
// says what she has open, and both name items the same way (core/timeline-views.mjs#itemRef). Nothing here writes canon.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

import { createTimelineServer } from "../../tools/timeline/server.mjs";
import { main as pointMain, nearIds } from "../../tools/timeline/point.mjs";
import { itemRef, itemTitle, VIEW_NAMES } from "../../module/blank-inheritance/scripts/core/timeline-views.mjs";
import { snapshot } from "../../tools/story/snapshot.mjs";
import { ROOT } from "../../tools/story/lib.mjs";

function request(port, method, p, { body = null, origin = null, type = "application/json" } = {}) {
  return new Promise((resolve, reject) => {
    const data = body === null ? null : (typeof body === "string" ? body : JSON.stringify(body));
    const headers = { host: `localhost:${port}`, ...(origin ? { origin } : {}), ...(data !== null ? { "content-type": type, "content-length": Buffer.byteLength(data) } : {}) };
    const req = http.request({ host: "127.0.0.1", port, path: p, method, headers }, (res) => {
      let text = "";
      res.on("data", (d) => { text += d; });
      res.on("end", () => { let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ } resolve({ status: res.statusCode, json, text }); });
    });
    req.on("error", reject);
    req.end(data ?? undefined);
  });
}

/** Open the event stream like a page does; resolves once `predicate(text so far)` holds. */
function listen(port, predicate, { timeout = 5000 } = {}) {
  let ready;
  const opened = new Promise((r) => { ready = r; });
  const done = new Promise((resolve, reject) => {
    let seen = "";
    const req = http.request({ host: "127.0.0.1", port, path: "/api/events", headers: { host: `localhost:${port}` } }, (res) => {
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        seen += chunk;
        if (seen.includes("event: hello")) ready();
        if (predicate(seen)) { req.destroy(); resolve(seen); }
      });
    });
    req.on("error", (e) => { if (!/aborted|socket hang up/.test(e.message)) reject(e); });
    req.end();
    setTimeout(() => { req.destroy(); reject(new Error(`timed out; saw: ${seen}`)); }, timeout);
  });
  return { opened, done };
}

const fake = {
  facts: [{ id: "harbour.flooded", entity: "harbour", text: "The harbour flooded in the spring." }],
  entities: [{ id: "harbour", title: "The Harbour" }],
  scenes: [{ id: "episode-x--the-quay", title: "The Quay" }],
  chapters: [{ id: "chapter-02", n: 2, title: "The Fortnight", beats: [{ id: "beat--high-water", text: "The water rises." }] }],
  questions: [{ id: "who-opened-the-gate", title: "Who opened the gate?" }],
  ideas: [{ id: "idea--a-boat", text: "A boat race." }],
  threads: [{ id: "the-tide", title: "The Tide" }],
  decisions: [{ id: "D999", title: "A test decision" }],
  books: [{ id: "book-i", numeral: "I", title: "Grunt Work" }],
};

test("itemRef names every kind of item the page can open, bare or prefixed, and refuses what canon doesn't have", () => {
  assert.equal(itemRef(fake, "harbour.flooded"), "harbour.flooded");
  assert.equal(itemRef(fake, "episode-x--the-quay"), "scene:episode-x--the-quay");
  assert.equal(itemRef(fake, "beat--high-water"), "beat:beat--high-water");
  assert.equal(itemRef(fake, "chapter-02"), "chapter:chapter-02");
  assert.equal(itemRef(fake, "who-opened-the-gate"), "question:who-opened-the-gate");
  assert.equal(itemRef(fake, "idea--a-boat"), "idea:idea--a-boat");
  assert.equal(itemRef(fake, "the-tide"), "thread:the-tide");
  assert.equal(itemRef(fake, "harbour"), "entity:harbour");
  assert.equal(itemRef(fake, "D999"), "record:D999");
  assert.equal(itemRef(fake, "book-i"), "book:book-i");
  assert.equal(itemRef(fake, "event:harbour.flooded"), "event:harbour.flooded", "a fact's event form passes");
  assert.equal(itemRef(fake, "scene:episode-x--the-quay"), "scene:episode-x--the-quay");
  for (const v of VIEW_NAMES) assert.equal(itemRef(fake, v), v, `the ${v} view`);
  assert.equal(itemRef(fake, "recent"), "recent");
  assert.equal(itemRef(fake, "unplaced:all"), "unplaced:all");
  assert.equal(itemRef(fake, "harbour.drained"), null, "a fact canon doesn't have");
  assert.equal(itemRef(fake, "scene:nowhere"), null, "a prefixed id is checked too");
  assert.equal(itemRef(fake, ""), null);
});

test("itemTitle says what an item is in a few words", () => {
  assert.equal(itemTitle(fake, "harbour.flooded"), "The Harbour: The harbour flooded in the spring.");
  assert.equal(itemTitle(fake, "event:harbour.flooded"), "The Harbour: The harbour flooded in the spring.");
  assert.equal(itemTitle(fake, "chapter:chapter-02"), "Chapter 2 · The Fortnight");
  assert.equal(itemTitle(fake, "book:book-i"), "Book I · Grunt Work");
  assert.equal(itemTitle(fake, "record:D999"), "D999 · A test decision");
  assert.equal(itemTitle(fake, "scene:episode-x--the-quay"), "The Quay");
  assert.equal(itemTitle(fake, "beat:beat--high-water"), "The water rises.");
  assert.equal(itemTitle(fake, "decisions"), "the decisions view");
  assert.ok(itemTitle({ ...fake, facts: [{ ...fake.facts[0], text: "x".repeat(300) }] }, "harbour.flooded", { max: 40 }).endsWith("…"));
});

test("REAL DATA: every open decision, scene, chapter, thread and question in canon can be pointed at", () => {
  const snap = snapshot();
  const ids = [
    ...snap.facts.filter((f) => f.status === "open").map((f) => f.id), ...snap.scenes.map((s) => s.id), ...snap.chapters.map((c) => c.id),
    ...snap.threads.map((t) => t.id), ...snap.questions.map((q) => q.id), ...snap.entities.map((e) => e.id),
  ];
  for (const id of ids) assert.ok(itemRef(snap, id), `${id} can be pointed at`);
  assert.deepEqual(nearIds(snap, "zzz-not-a-thing"), []);
});

test("Claude's pointer reaches every open page, and a pointer from another site is refused", async () => {
  const t = createTimelineServer({ root: ROOT, token: "tok" });
  const port = await t.listen(0);
  try {
    const page = listen(port, (s) => s.includes("event: point"));
    await page.opened;
    const res = await request(port, "POST", "/api/point", { body: { id: "chapter:chapter-02", note: "This is the chapter I mean." } });
    assert.equal(res.status, 200);
    assert.deepEqual(res.json, { ok: true, pages: 1 });
    const seen = await page.done;
    assert.match(seen, /event: point\ndata: \{"id":"chapter:chapter-02","note":"This is the chapter I mean\.","at":"[^"]+"\}/);

    const foreign = await request(port, "POST", "/api/point", { body: { id: "x" }, origin: "http://evil.example" });
    assert.equal(foreign.status, 403);
    assert.equal((await request(port, "POST", "/api/point", { body: { note: "no id" } })).status, 400);
    assert.equal((await request(port, "POST", "/api/point", { body: "id=x", type: "text/plain" })).status, 415);
    const focus = await request(port, "GET", "/api/focus");
    assert.equal(focus.json.pointed.id, "chapter:chapter-02");
  } finally {
    await t.close();
  }
});

test("the page says what she has open; only the page itself may say it", async () => {
  const t = createTimelineServer({ root: ROOT, token: "tok" });
  const port = await t.listen(0);
  const origin = `http://localhost:${port}`;
  try {
    assert.equal((await request(port, "GET", "/api/focus")).json.viewing, null);
    assert.equal((await request(port, "POST", "/api/viewing", { body: { id: "scene:episode-c1e1--assembly" }, origin })).status, 200);
    const focus = (await request(port, "GET", "/api/focus")).json;
    assert.equal(focus.viewing.id, "scene:episode-c1e1--assembly");
    assert.equal(focus.pages, 0);
    assert.equal((await request(port, "POST", "/api/viewing", { body: { id: "x" } })).status, 403, "no origin: not the page");
    assert.equal((await request(port, "POST", "/api/viewing", { body: { id: "x" }, origin: "http://evil.example" })).status, 403);
    assert.equal((await request(port, "POST", "/api/viewing", { body: { id: "none" }, origin })).status, 200);
    assert.equal((await request(port, "GET", "/api/focus")).json.viewing, null, "closing the inspector clears it");
  } finally {
    await t.close();
  }
});

test("REAL DATA: point.mjs points, says what she has open, gives a link, and says plainly when the page isn't there", async () => {
  const t = createTimelineServer({ root: ROOT, token: "tok" });
  const port = await t.listen(0);
  const logs = [];
  const original = console.log;
  console.log = (...a) => logs.push(a.join(" "));
  try {
    const page = listen(port, (s) => s.includes("event: point"));
    await page.opened;
    assert.equal(await pointMain(["watcher", "the", "Watcher's", "page", "--port", String(port)]), 0);
    assert.match(await page.done, /"id":"entity:watcher","note":"the Watcher's page"/);
    assert.match(logs.at(-1), /On her screen/);

    await request(port, "POST", "/api/viewing", { body: { id: "chapter:chapter-02" }, origin: `http://localhost:${port}` });
    assert.equal(await pointMain(["--what", "--port", String(port)]), 0);
    assert.match(logs.at(-1), /No timeline page is open/, "with no page connected, nothing is being looked at");

    assert.equal(await pointMain(["--link", "chapter-02", "--port", String(port)]), 0);
    assert.equal(logs.at(-1), `http://localhost:${port}/#chapter%3Achapter-02`);

    assert.equal(await pointMain(["not-a-thing-at-all", "--port", String(port)]), 1);
    assert.match(logs.at(-1), /Canon has nothing called "not-a-thing-at-all"/);
  } finally {
    console.log = original;
    await t.close();
  }
  console.log = (...a) => logs.push(a.join(" "));
  try {
    assert.equal(await pointMain(["chapter-02", "--port", String(port)]), 1, "the server has stopped");
    assert.match(logs.at(-1), /isn't running[\s\S]*The link, for when it is: http:\/\/localhost:\d+\/#chapter%3Achapter-02/);
  } finally {
    console.log = original;
  }
});
