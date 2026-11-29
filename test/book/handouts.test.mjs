// 2.0's handouts live in the GM Book (bd bi-a67.19): gm-book/<episode>/handouts/<id>.md, their words from DEPTH.md's
// gallery, compiled into the episode and given from a Give card (`handout: <id>`). Foundry's server keeps only the HTML on
// its allowlist (common/constants.mjs) and publishes the rest bare, so every paper is checked against the real list.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildBook, readBook, readHandout } from "../../tools/book/build.mjs";
import { planHandout } from "../../module/blank-inheritance/scripts/core/handouts.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const FOUNDRY_CONSTANTS = path.join(REPO, "foundryvtt", "Foundry Virtual Tabletop", "resources", "app", "common", "constants.mjs");
const PLAYERS = [
  { id: "u1", name: "Kim", characterName: "Aiko Mori", active: true },
  { id: "u2", name: "Sam", characterName: null, active: true }
];

const { books } = await readBook();
const handouts = books.flatMap((b) => (b.handouts ?? []).map((h) => ({ episode: b.episode.id, handout: h })));
const pagesOf = (handout) => planHandout(handout, { audience: "table", players: PLAYERS }).pages.filter((p) => p.type === "text");

function startTags(html) {
  const tags = [];
  for (const m of html.matchAll(/<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>/]+(?:\s*=\s*"[^"]*")?)*)\s*\/?>/g)) {
    tags.push({ tag: m[1].toLowerCase(), attrs: [...m[2].matchAll(/([^\s=]+)(?:\s*=\s*"([^"]*)")?/g)].map((a) => a[1]) });
  }
  return tags;
}

test("every paper says which gallery entry of DEPTH.md its words come from", () => {
  for (const { handout } of handouts) assert.match(handout.from, /^DEPTH\.md, the gallery, Handout · /, `${handout.id} says which gallery entry its words come from`);
});

test("every paper renders to tags and attributes Foundry's server keeps", (t) => {
  if (!existsSync(FOUNDRY_CONSTANTS)) return t.skip("foundryvtt/ source tree absent (gitignored); cannot read the real allowlist.");
  const source = readFileSync(FOUNDRY_CONSTANTS, "utf8");
  const tags = new Set(Function(`"use strict"; return (${source.match(/export const ALLOWED_HTML_TAGS = Object\.freeze\((\[[\s\S]*?\])\);/)[1]});`)());
  const attrs = Function(`"use strict"; return (${source.match(/export const ALLOWED_HTML_ATTRIBUTES = deepFreeze\((\{[\s\S]*?\n\})\);/)[1]});`)();
  const allowed = (tag, name) => [...(attrs["*"] ?? []), ...(attrs[tag] ?? [])].some((a) => (a.endsWith("*") ? name.startsWith(a.slice(0, -1)) : a === name));
  for (const { handout } of handouts) {
    for (const page of pagesOf(handout)) {
      assert.doesNotMatch(page.content, /<\/?(typed|redact|trig)\b/i, `${handout.id}: a campaign tag survived into the filed page`);
      for (const { tag, attrs: present } of startTags(page.content)) {
        assert.ok(tags.has(tag), `${handout.id}: <${tag}> is not in Foundry's ALLOWED_HTML_TAGS`);
        for (const name of present) assert.ok(allowed(tag, name), `${handout.id}: <${tag} ${name}> would be stripped`);
      }
    }
  }
});

test("the letter is each player's own, with their recruit's name typed in, or a fallback", () => {
  const letter = handouts.find((h) => h.handout.id === "the-letter").handout;
  const plan = planHandout(letter, { audience: "table", players: PLAYERS });
  assert.equal(plan.pages.length, 2, "a copy for each player");
  assert.match(plan.pages[0].content, /Aiko Mori/);
  assert.match(plan.pages[1].content, /the recruit/, "a player with no recruit yet gets the fallback");
  assert.deepEqual(plan.pages[0].ownership, { default: 0, u1: 2 }, "only that player reads their copy");
});

test("a paper for one player alone reaches that player and nobody else", () => {
  const lines = handouts.find((h) => h.handout.id === "steves-five-lines").handout;
  const plan = planHandout(lines, { audience: ["u2"], players: PLAYERS });
  assert.equal(plan.toTable, false);
  assert.deepEqual(plan.recipients, ["u2"]);
  assert.deepEqual(plan.entry.grants, { u2: 2 }, "the table is never granted it");
  assert.equal(plan.pages.length, 1);
  assert.equal(plan.pages[0].ownership, null, "the page inherits the entry, which only that player can see");
  assert.match(plan.pages[0].content, /Put it in your coat\./);
  const paper = (...front) => ["---", ...front, "---", "<p>x</p>"].join("\n");
  assert.equal(readHandout(paper("id: x", "to: one player")).to, "one");
  assert.throws(() => readHandout(paper("id: x", "to: Steve")), /to: one player/);
  assert.throws(() => readHandout(paper("id: x", "to: one player", "personal: yes")), /drop personal/);
});

test("the Give button asks whose a one-player paper is, and gives the rest to the table", () => {
  const src = readFileSync(path.join(REPO, "module", "blank-inheritance", "scripts", "foundry", "book.mjs"), "utf8");
  assert.ok(src.includes('handout.to === "one" ? await pickHandoutPlayer('), "a one-player paper asks whose it is");
  assert.ok(src.includes("if (!audience) return;"), "closing the picker gives nothing");
  // QA C2: the card itself says it is for one player, never "Give it to the table".
  assert.ok(src.includes('h.to === "one"') && src.includes("l.handoutToOne ="), "the lever view knows a one-player paper");
  const hbs = readFileSync(path.join(REPO, "module", "blank-inheritance", "templates", "book", "book.hbs"), "utf8");
  assert.match(hbs, /\{\{#if handoutToOne\}\}[^]*?Press again: choose whose it is[^]*?Give it to one player[^]*?\{\{else\}\}[^]*?Give it to the table/);
  const lang = JSON.parse(readFileSync(path.join(REPO, "module", "blank-inheritance", "lang", "en.json"), "utf8"));
  assert.ok(lang.BLANKINHERITANCE.Runner.GiveToOne && lang.BLANKINHERITANCE.Runner.GiveToOneHint);
});

test("a broken paper stops the build, and a Give card must name one that exists", async () => {
  assert.throws(() => readHandout("no front matter"), /front matter/);
  assert.throws(() => readHandout("---\ntitle: x\n---\nbody"), /needs an id/);
  assert.throws(() => readHandout("---\nid: x\ncolour: red\n---\nbody"), /"colour" is not a front matter field/);
  const root = mkdtempSync(path.join(os.tmpdir(), "book-handouts-"));
  try {
    const put = (rel, text) => {
      mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      writeFileSync(path.join(root, rel), text);
    };
    put("index.json", JSON.stringify({ episodes: ["t1"] }));
    put("t1/_episode.md", "---\nid: t1\ntitle: T\n---\n\nThe point: A test.\n");
    put("t1/handouts/bad.md", '---\nid: bad\ntitle: Bad\n---\n<p><typed field="nobody"/></p>');
    put("t1/01-page.md", "---\nid: t1-page\ntitle: P\nshape: talk\n---\n\nThe point: A page.\n\n## Open\n> A room.\n\n### Then say\n- Take it.\n\n## Levers\n### Give · A paper {#a-paper}\nhandout: missing\n\n## Landings\n### A {#a}\ntold: Done.\n\n### B {#b}\ntold: Not done.\n");
    const { findings, failed } = await buildBook({ dir: root, write: false, known: {} });
    assert.equal(failed, true);
    assert.ok(findings.some((f) => /handout "bad" does not render/.test(f.message)), "a paper whose tags cannot render");
    assert.ok(findings.some((f) => /handout "missing" is not one of the Book's/.test(f.message)), "a Give card naming no paper");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the Book gives its own paper from the compiled episodes; an old brief's went with the old plot (the UI/UX audit of 2026-11-29, §2.9)", async () => {
  const src = readFileSync(path.join(REPO, "module", "blank-inheritance", "scripts", "foundry", "book.mjs"), "utf8");
  assert.ok(src.includes("handout = (await loadEpisode(e.id))?.handouts?.find((h) => h.id === lever.handout.handoutId) ?? null;"));
  assert.ok(!src.includes("data/campaign/scene-briefs/"), "no old brief is read any more");
  const { parseScene } = await import("../../module/blank-inheritance/scripts/core/book/parse.mjs");
  assert.throws(() => parseScene("---\nid: x\ntitle: X\n---\nThe point: p.\n\n## Levers\n### Give · A paper {#p}\nhandout: old-brief/paper\n"), /an old brief's handout went with the old plot/);
  assert.throws(() => parseScene("---\nid: x\ntitle: X\n---\nThe point: p.\n\n## Levers\n### Do · Go {#go}\ndeparture: old-brief\n"), /Let them choose/);
});
