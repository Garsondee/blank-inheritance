// The trades' rule files (D187; research/ORGANISATION.md, practice 3). The trades' knowledge lives in .claude/rules/, each
// file loaded only when its trade's files are read or edited. A rule file without `paths:` would load in every session, so
// each must carry it, and stay under the 40,000 characters Claude Code reads of an on-demand rule on its smallest context
// window (code.claude.com/docs/en/memory).
//
// The word caps on HOW-WE-WRITE.md and the project CLAUDE.md were removed on 28 November 2026, at Ingram's word (C155).

import "./setup.mjs";

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RULE_CHAR_MAX = 40000;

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
