// Tier 3 — the Codex against what Foundry itself will do with it (D098, design/linked-story.md).
//
// Foundry cleans every HTML field on the server (common/constants.mjs ALLOWED_HTML_TAGS / ALLOWED_HTML_ATTRIBUTES) and silently
// drops a tag or attribute it does not allow. Every page of the real Codex is rendered exactly as the sync writes it and every
// tag and attribute is checked against the real allowlist read out of the local Foundry source; the journal and page data are
// checked against Foundry's real JournalEntry and JournalEntryPage field names, and the `@UUID` links against the pattern its
// text enricher uses (client/applications/ux/text-editor.mjs).
import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildCodexSource } from "../module/blank-inheritance/scripts/core/codex.mjs";
import { loadModel } from "../tools/story/lib.mjs";
import { codexFile } from "../tools/story/codex.mjs";
import { buildJournalEntryData } from "../module/blank-inheritance/scripts/core/generators/journal.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const APP = path.join(repoRoot, "foundryvtt", "Foundry Virtual Tabletop", "resources", "app");
const FOUNDRY_CONSTANTS = path.join(APP, "common", "constants.mjs");
// the whole canon Codex, built in memory: the shipped file is empty since the old plot left (D154, tools/story/codex.mjs#shippedCodex),
// and these are checks of how ANY Codex renders, so they run on the biggest one there is
const codex = codexFile(loadModel());

function startTags(html) {
  const tags = [];
  for (const m of html.matchAll(/<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>/]+(?:\s*=\s*"[^"]*")?)*)\s*\/?>/g)) {
    tags.push({ tag: m[1].toLowerCase(), attrs: [...m[2].matchAll(/([^\s=]+)(?:\s*=\s*"[^"]*")?/g)].map((a) => a[1]) });
  }
  return tags;
}

function foundryAllowlists() {
  const source = readFileSync(FOUNDRY_CONSTANTS, "utf8");
  const tagsText = source.match(/export const ALLOWED_HTML_TAGS = Object\.freeze\((\[[\s\S]*?\])\);/);
  const attrsText = source.match(/export const ALLOWED_HTML_ATTRIBUTES = deepFreeze\((\{[\s\S]*?\n\})\);/);
  assert.ok(tagsText && attrsText, "could not find Foundry's HTML allowlists in common/constants.mjs; has the file moved?");
  return { tags: new Set(Function(`"use strict"; return (${tagsText[1]});`)()), attrs: Function(`"use strict"; return (${attrsText[1]});`)() };
}

test("every page of the Codex uses only tags and attributes Foundry's server sanitiser keeps", async (t) => {
  if (!existsSync(FOUNDRY_CONSTANTS)) { t.skip("foundryvtt/ source tree absent (gitignored); cannot read the real allowlist. Skipping loudly."); return; }
  const { tags, attrs } = foundryAllowlists();
  const data = await buildJournalEntryData(await buildCodexSource(codex));
  const seen = new Set();
  for (const page of data.pages) {
    for (const { tag, attrs: used } of startTags(page.text.content)) {
      seen.add(tag);
      assert.ok(tags.has(tag), `<${tag}> on "${page.name}" is not an allowed Foundry tag: the server would strip it`);
      for (const a of used) assert.ok((attrs["*"] || []).includes(a) || (attrs[tag] || []).includes(a), `${a} on <${tag}> in "${page.name}" is not allowed`);
    }
  }
  assert.ok(["p", "h3", "ul", "li", "strong", "em"].every((x) => seen.has(x)), `the Codex uses ${[...seen].join(", ")}`);
});

test("the journal and its pages carry the fields Foundry's own JournalEntry and JournalEntryPage define", async (t) => {
  const schema = path.join(APP, "common", "documents", "journal-entry-page.mjs");
  if (!existsSync(schema)) { t.skip("foundryvtt/ source tree absent (gitignored). Skipping loudly."); return; }
  const source = readFileSync(schema, "utf8");
  for (const field of ["name", "type", "text", "sort", "title"]) assert.ok(new RegExp(`\\b${field}:`).test(source), `JournalEntryPage defines ${field}`);
  const data = await buildJournalEntryData(await buildCodexSource(codex));
  assert.ok(data._id && data.name && Array.isArray(data.pages));
  for (const p of data.pages.slice(0, 20)) {
    assert.equal(p.type, "text");
    assert.equal(typeof p.text.content, "string");
    assert.equal(p.text.format, 1, "HTML");
    assert.ok(Number.isInteger(p.sort));
  }
});

test("the links on a page match the pattern Foundry's text enricher resolves", async (t) => {
  const editor = path.join(APP, "client", "applications", "ux", "text-editor.mjs");
  if (!existsSync(editor)) { t.skip("foundryvtt/ client source absent (gitignored). Skipping loudly."); return; }
  const source = readFileSync(editor, "utf8");
  assert.match(source, /Convert text of the form @UUID\[uuid\]\{name\} to anchor elements/, "the enricher recognises @UUID[uuid]{name}");
  assert.match(source, /concat\(\["Compendium", "UUID"\]\)/, "UUID is one of the link types it resolves");
  const data = await buildJournalEntryData(await buildCodexSource(codex));
  const enricher = /@UUID\[([^\]]+)\](?:\{([^}]+)\})?/g;
  let n = 0;
  for (const p of data.pages) for (const m of p.text.content.matchAll(enricher)) {
    n++;
    assert.match(m[1], /^JournalEntry\.[A-Za-z0-9]{16}\.JournalEntryPage\.[A-Za-z0-9]{16}$/);
    assert.ok(m[2] && m[2].length > 0, "every link has a label");
  }
  assert.ok(n > 500);
});
