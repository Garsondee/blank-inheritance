#!/usr/bin/env node
/**
 * PreToolUse hook (Edit, Write, MultiEdit): the house's edit guard.
 *
 * Until 26 November 2026 this was the old story store's guard, tools/story/pre-edit.mjs, which kept canon/README.md's filing
 * rules where Claude writes. The canon cut (D189) retired canon/ and its tools, and this is what of the guard is still live:
 *
 *   - the attic (D189) is read-only, all but its index, attic/README.md: what left the house is kept as it was, under its old
 *     path, so that it can be found again;
 *   - quarantine/ (D154) joined the attic on 26 November 2026, so the attic's rule covers it; a quarantine/ that reappears at
 *     the top (an outside tool once moved old files back) is refused all the same;
 *   - a write where story tends to creep in (a design document, CLAUDE.md or AGENTS.md, a memory file) that names one of the
 *     story's people, places, groups or things (their cards, story/ledger/cards.md) gets a reminder: the plot's one home is
 *     story/DEPTH.md, which the Plot Agent alone writes, with its ledger beside it (D124, D183). A reminder, never a refusal.
 *
 * Gone with canon: its re-read stop (a file she had changed on the plot timeline), the one-writer rules for her timeline day
 * records, Claude's merge records and the timeline's notes file, and filing rule 2's ban on new files under ideas/story/
 * (ideas/ is in the attic). Everything else passes straight through: nothing heavier than reading stdin runs for any other file.
 *
 * It reads nothing of canon/, tools/story/ or tools/timeline/, so it keeps working when they go to the attic.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
// The real repo, unless a test runs this hook against a scratch copy.
const repoRoot = process.env.BI_HOUSE_ROOT || path.resolve(here, "..", "..");

function answer({ deny = null, context = null } = {}) {
  if (!deny && !context) return process.exit(0);
  const output = { hookSpecificOutput: { hookEventName: "PreToolUse" } };
  if (deny) {
    output.hookSpecificOutput.permissionDecision = "deny";
    output.hookSpecificOutput.permissionDecisionReason = deny;
  }
  if (context) output.hookSpecificOutput.additionalContext = context;
  process.stdout.write(JSON.stringify(output), () => process.exit(0));
}

/** The repo-relative, forward-slashed path of the file an Edit/Write names, or null. */
export function repoRelative(filePath, root = repoRoot) {
  if (typeof filePath !== "string" || !filePath) return null;
  const relative = path.relative(root, path.resolve(root, filePath));
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return null;
  return relative.split(path.sep).join("/");
}

// Where story creeps in: design documents, the agents' own instructions, and memory. The plot's home (story/), the Book's
// pages (gm-book/) and the trades' own files (data/npcs, data/locations) name the story's people by right.
const STORY_PRONE = /^(design\/.+\.md|CLAUDE\.md|AGENTS\.md)$/;
const MEMORY_FILE = /[\\/]\.claude[\\/]projects[\\/][^\\/]+[\\/]memory[\\/][^\\/]+\.md$/i;
/** The story's cards: one for each person, place, group and thing, with every name the story uses for it. */
export const CARDS = "story/ledger/cards.md";

/**
 * The proper names on the story's cards, for the reminder: each `names:` entry that starts with a capital and has four letters
 * or more, and the same without a leading "The" ("The Watcher" is also "Watcher").
 */
export function storyNames(root = repoRoot) {
  const file = path.join(root, CARDS);
  if (!fs.existsSync(file)) return [];
  const names = new Set();
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^names:\s*(.+)$/.exec(line);
    if (!m) continue;
    for (const name of m[1].split("|").map((s) => s.trim())) {
      for (const n of [name, name.replace(/^The /, "")]) if (n.length >= 4 && /^\p{Lu}/u.test(n)) names.add(n);
    }
  }
  return [...names];
}

/** Which of `names` a piece of text mentions (whole words, as written). */
export function namesIn(text, names) {
  const t = String(text || "");
  return names.filter((n) => new RegExp(`(^|[^A-Za-z])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z])`).test(t));
}

/** A reminder for a write where story creeps in that names the story's people, places, groups or things; null otherwise. */
export function strayStory({ relative, absolute, text }, root = repoRoot) {
  const memory = MEMORY_FILE.test(absolute || "");
  if (!memory && !(relative && STORY_PRONE.test(relative))) return null;
  const hits = namesIn(text, storyNames(root));
  if (!hits.length) return null;
  const where = memory ? "a memory file" : relative;
  return {
    context:
      `Story guard: this write to ${where} names ${hits.slice(0, 6).join(", ")}. ` +
      (memory ? "Memory never holds story facts: point at the DEPTH.md section or the ledger record instead. " : "It is outside the plot's home. ") +
      "If it states anything about the story (a fact, a plan, an idea, a secret), that belongs in story/DEPTH.md, the plot's one home, " +
      "which the Plot Agent alone writes (send it there), or in its ledger (story/ledger/): cite the section here. " +
      "Mechanics, tooling, process and pointers are fine.",
  };
}

/** What the hook says about one file: { deny } or null. */
export function judge(relative) {
  if (!relative) return null;
  if (relative.startsWith("attic/") && relative !== "attic/README.md") {
    return { deny: `${relative} is in the attic, which is read-only (D189): what left the house is kept as it was, under its old path, so that it can be found again. Only its index, attic/README.md, is written. Search it for how something worked; never edit it, and never copy its wording into the live house.` };
  }
  if (relative.startsWith("quarantine/")) {
    return { deny: `${relative} is in quarantine/, which is read-only (D154): search the old material for ideas, never edit it, and never copy its wording. The story is story/DEPTH.md.` };
  }
  return null;
}

async function main() {
  let input = "";
  for await (const chunk of process.stdin) input += chunk;
  let toolInput = null;
  try { toolInput = JSON.parse(input)?.tool_input ?? null; } catch { return answer(); }
  const filePath = toolInput?.file_path ?? null;
  const relative = repoRelative(filePath);
  const verdict = judge(relative);
  if (verdict?.deny) return answer(verdict);
  const text = [toolInput?.content, toolInput?.new_string, ...(toolInput?.edits || []).map((e) => e?.new_string)].filter(Boolean).join("\n");
  return answer(strayStory({ relative, absolute: typeof filePath === "string" ? path.resolve(filePath) : null, text }) || {});
}

const isMainModule = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMainModule) {
  main().catch((err) => answer({ context: `The house guard failed (${err?.message ?? err}); the edit was allowed.` }));
}
