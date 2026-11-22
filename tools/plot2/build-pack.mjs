#!/usr/bin/env node
// Plot 2.0 briefing pack (2026-11-13, Ingram's request): one file a fresh model can read to learn the whole story so far.
// Everything below the hand-written opening is canon copied word for word, or a canon tool's own output, so the only
// part a human needs to check for mistakes is the opening (OPENING below) and the research map at the end.
// Usage: node tools/plot2/build-pack.mjs [--out reviews/plot-2.0/briefing-pack.md]
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const story = (...args) => execFileSync(process.execPath, [path.join(ROOT, "tools/story/story.mjs"), ...args], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 }).replace(/\r\n/g, "\n");

/** Demote every Markdown heading by `by` levels so a copied file nests under the pack's own section heading. */
export function demote(md, by = 2) {
  return md.split("\n").map((l) => (/^#{1,6} /.test(l) ? "#".repeat(Math.min(6, l.indexOf(" ") + by)) + l.slice(l.indexOf(" ")) : l)).join("\n").trim();
}

/** Ingram's own words about Plot 2.0, taken verbatim from canon/sources/S002.md (sections dated 2026-11-13 on Fable / Plot 2.0). */
export function herWords(s002) {
  const sections = s002.split(/\n(?=## )/);
  return sections.filter((s) => /^## 2026-11-13 .*(Fable|Plot 2\.0)/.test(s)).map((s) => s.trim()).join("\n\n");
}

/** One line per person in canon/world, most plot-important first. */
export function castIndex(worldDir) {
  const rows = [];
  for (const f of fs.readdirSync(worldDir).filter((n) => n.endsWith(".md"))) {
    const t = fs.readFileSync(path.join(worldDir, f), "utf8").replace(/\r\n/g, "\n");
    if (!/^kind: person$/m.test(t)) continue;
    const title = (t.match(/^# (.+)$/m) || [, f])[1];
    const imp = Number((t.match(/^importance: (\d+)$/m) || [, 0])[1]);
    const names = (t.match(/^names: (.+)$/m) || [, ""])[1];
    rows.push({ title, imp, names, file: `canon/world/${f}` });
  }
  rows.sort((a, b) => b.imp - a.imp || a.title.localeCompare(b.title));
  return rows.map((r) => `- **${r.title}**${r.imp ? ` · importance ${r.imp}` : ""}${r.names ? ` · also called: ${r.names}` : ""} · \`${r.file}\``).join("\n");
}

const OPENING = `# Plot 2.0 · Briefing pack

Built ${new Date().toISOString().slice(0, 10)} by \`node tools/plot2/build-pack.mjs\` from canon at that moment.

## How to read this pack

This pack is a starting point, not a fence. Read it to learn the campaign; then research anything else in the
repository you want (section 10 is a map). Nothing here limits what you may propose.

Your material comes in three weights:

1. **Givens: the table and the game (section 1).** Facts about the real players, the rules system and the tools
   already built. A plan that ignores them is a plan for a different campaign. Challenge one only if you are sure,
   and say why.
2. **The Core (section 3).** Ingram's own short list of critical decisions. For this pass it is "very worth
   considering" but **not sacred**: you may change any of it. Every change you make to a Core line should be named,
   with your reason, so she can judge it.
3. **Everything else (sections 4 to 9).** Chapter plans, threads, open questions, the cast: mostly pencil, much of it
   drafted by Claude, not Ingram. Take it, merge it, expand it, improve it or replace it.

How to tell whose words are whose: \`by: ingram\` / \`status: decided\` / "ink" lines are hers or settled with her;
\`by: claude\` / \`status: sketch\` / "pencil" lines are drafts nobody has confirmed. Her raw words are in
\`canon/sources/S002.md\` (and section 2 here for this task).

## 1. Givens: the table and the game

- **The table.** Six players and one GM (Ingram). Four of the six played the original adventure, as the four
  founders; two did not and don't know its plot. All are adults and experienced role-players who know fantasy,
  science-fiction and narrative tropes well; give them credit. Sessions are online, by voice, in Foundry VTT.
  The first session of play has no fixed month yet, but will not be before February 2027 (a player is away in
  January). Before it, a Session 0 lets the players talk through who their characters are, and Ingram will invite
  each player to send ideas for what they would like their character's arc to include, to fold into the design.
- **The players' characters are theirs.** Their names, classes and backstories are made by the players at the
  induction. Plan the NPCs and the world; never write the six player characters' arcs for them, though you may
  plan hooks, pressures and choices aimed at them.
- **System.** Starfinder Second Edition (SF2E, on the Pathfinder 2E engine), heavily modified. Every player must
  have real agency over their own role and actions, and nothing should stray from what makes a good SF2E table.
  Rules text is mirrored in \`reference/srd/\`.
- **Levels.** Each player runs a pilot plus their machine (a Frame, a vehicle or both). Pilot and machine share one
  level, starting at 1 and rising by story milestone, fast at first (level 2 after Episode One's first fight,
  level 3 by the end of Episode Two). Frames and vehicles are PC-grade character sheets that amplify the pilot.
- **Words.** A *Chapter* is a span of the story; an *Episode* is a chunk of authored content; a *Session* is a
  real evening at the table (not 1:1 with episodes). Five *Books* group the chapters (section 4).
- **What is built and written.** Episode One is fully written as GM Book pages (\`canon/book/c1e1/\`); Episode Two
  is largely written (\`canon/book/c1e2/\`); twelve "haunts" (places the group returns to, run as a menu of
  regulars, events and rumours) exist (\`canon/book/haunts/\`). Ingram is happy to throw work away if something
  better is proposed. The tools the GM runs at the table already support: scenes in three parts (Open / Play /
  Land) with choices that set flags read later; group choices put to the players; objectives given by someone in
  the world; skill-check windows with several ways to solve one challenge; victory-point, influence, chase,
  infiltration and countdown trackers; per-place NPC attitudes that open and close doors and spread to factions;
  a disobeyed order leading to a hearing; theatre-of-the-mind staging; quick improvised scenes and NPCs.
- **Claude plays the Watcher** between sessions, deciding how it responds to what the table did.
- **After every evening** the session is debriefed and recorded, and the next session is prepared from it, so the
  plan must bend to what the players actually do.

## 2. What Ingram asked for (her words, verbatim)

These are her messages from the conversation where Plot 2.0 was planned; "my" in an "answering" line means Claude,
the model she was talking to.

${demote(herWords(read("canon/sources/S002.md")), 1)}
`;

const RESEARCH = `## 10. Where to research further

Everything in the repository is open to you. The most useful places:

- \`canon/\` is the one home of the story. \`canon/README.md\` explains its filing rules.
  - \`canon/world/\` · one file per person, place, group, thing and concept, with every fact and who knows it.
  - \`canon/plan/chapter-NN.md\` · the plan for each of the twenty chapters, scene by scene.
  - \`canon/threads/\`, \`canon/questions/\`, \`canon/ideas/\` · fronts and clocks, open mysteries, loose ideas.
  - \`canon/book/\` · the written scenes the GM actually runs (Episode One, Episode Two, the haunts).
  - \`canon/decisions/D*.md\` · every decision, with Ingram's words quoted.
  - \`canon/sources/S002.md\` · every message Ingram has typed in story talk, verbatim (long, the richest source of
    her taste).
- Commands (run from the repository root):
  - \`node tools/story/story.mjs context <id>\` · everything canon holds about one entity.
  - \`node tools/story/story.mjs research <id> [<id>...]\` · what an entity links to, her words naming it, what to read next.
  - \`node tools/story/story.mjs show <id>\`, \`history\`, \`horizon --full\`, \`brief <chapter|scene>\`.
- Craft: \`design/craft-library.md\` indexes sixteen craft documents on narrative, agency, TTRPG campaign design,
  quests, mysteries, pacing and dialogue. \`design/research/giant-robo/\` and \`design/research/evangelion/\` are
  close readings of two source works (the tone follows Giant Robo; read the Evangelion shelf's
  \`tone-guardrail.md\` first).
- Design principles: \`design/campaign-arc.md\`, \`design/haunts.md\`, \`design/directorate-discipline.md\`,
  \`design/objectives.md\`, \`design/npc-social-intel.md\`.
- Rules: \`reference/srd/\` (SF2E rules text), \`reference/tables/\`.
- Anything outside \`canon/\` that tells story is older material: fine to mine for ideas, but canon is newer.
`;

export function buildPack() {
  const parts = [
    OPENING,
    "## 3. The Core (Ingram's critical decisions; not sacred in this pass)\n\nCopied word for word. Read it as her taste and her best current ideas, not as limits: only the original adventure (which ended in First Impact) is fixed, and everything else may be changed and improved, with every change named for her to judge.\n\n" + demote(read("canon/core.md")),
    "## 4. The five Books\n\n" + demote(read("canon/plan/books.md")),
    "## 5. The history, in one version (everything before Episode One)\n\n" + demote(story("history")),
    "## 6. The story near, middle and far (the canon tool's own digest)\n\n" + demote(story("horizon", "--full")),
    "## 7. Threads (fronts and their clocks)\n\n" + fs.readdirSync(path.join(ROOT, "canon/threads")).filter((f) => f.endsWith(".md") && f !== "README.md").map((f) => demote(read(`canon/threads/${f}`))).join("\n\n"),
    "## 8. Open questions (mysteries the story has not answered)\n\n" + fs.readdirSync(path.join(ROOT, "canon/questions")).filter((f) => f.endsWith(".md") && f !== "README.md").map((f) => demote(read(`canon/questions/${f}`))).join("\n\n"),
    "## 9. The cast (people in canon, most plot-important first)\n\nImportance is Ingram's 1-10 rating where she has given one. Each file has the full public and private sides.\n\n" + castIndex(path.join(ROOT, "canon/world")),
    RESEARCH,
  ];
  return parts.join("\n\n") + "\n";
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--out");
  const out = path.join(ROOT, i > 0 ? process.argv[i + 1] : "reviews/plot-2.0/briefing-pack.md");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const md = buildPack();
  fs.writeFileSync(out, md);
  console.log(`Wrote ${path.relative(ROOT, out)} (${(md.length / 1024).toFixed(0)} KB)`);
}
