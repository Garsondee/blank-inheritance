// The reading budget (D187; research/ORGANISATION.md, practice 3): the pages every writer reads before the story keep to
// a size, so that a new rule comes in only by merging or retiring another. Models follow fewer instructions as more are
// given, and Claude Code's guidance keeps an instruction file short (code.claude.com/docs/en/memory). Words are counted
// as `wc -w` counts them: runs of non-space characters.
//
// The trades' knowledge lives in .claude/rules/, each file loaded only when its trade's files are read or edited. A rule
// file without `paths:` would load in every session, so each must carry it, and stay under the 40,000 characters
// Claude Code reads of an on-demand rule on its smallest context window.

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const words = (text) => text.split(/\s+/).filter(Boolean).length;
const read = (rel) => readFileSync(path.join(repo, rel), "utf8");

/** HOW-WE-WRITE.md's ceiling (TEAM.md, "Keeping the house in order"). */
export const HOW_WE_WRITE_MAX = 2500;
/** The project CLAUDE.md was 1,604 words on 25 November 2026; it may grow by a tenth at most. */
export const CLAUDE_MD_BASE = 1604;
export const CLAUDE_MD_MAX = Math.floor(CLAUDE_MD_BASE * 1.1);
const RULE_CHAR_MAX = 40000;

test("words are counted as wc -w counts them", () => {
  assert.equal(words("  one two\tthree\nfour  "), 4);
  assert.equal(words(""), 0);
});

test(`HOW-WE-WRITE.md stays under ${HOW_WE_WRITE_MAX} words`, () => {
  const n = words(read("reviews/plot-2.0/HOW-WE-WRITE.md"));
  assert.ok(n <= HOW_WE_WRITE_MAX, `HOW-WE-WRITE.md is ${n} words, over its budget of ${HOW_WE_WRITE_MAX}: merge or retire a rule to make room`);
});

test(`the project CLAUDE.md stays under ${CLAUDE_MD_MAX} words`, () => {
  const n = words(read("CLAUDE.md"));
  assert.ok(n <= CLAUDE_MD_MAX, `CLAUDE.md is ${n} words, over its budget of ${CLAUDE_MD_MAX} (${CLAUDE_MD_BASE} and a tenth): move what one trade needs into .claude/rules/`);
});

test("every rule in .claude/rules loads only with its trade's files, and fits what Claude Code reads", () => {
  const dir = path.join(repo, ".claude", "rules");
  if (!existsSync(dir)) return;
  const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith(".md"));
  for (const f of files) {
    const text = readFileSync(path.join(dir, f), "utf8").replace(/\r\n/g, "\n");
    const front = text.match(/^---\n([\s\S]*?)\n---\n/);
    assert.ok(front && /^paths:\s*\n(\s+- .+\n?)+/m.test(front[1] + "\n"), `.claude/rules/${f} has no paths: list, so it would load in every session`);
    assert.ok(text.length <= RULE_CHAR_MAX, `.claude/rules/${f} is ${text.length} characters; Claude Code reads only the first ${RULE_CHAR_MAX}`);
  }
});
